#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
region=asia-east2
service=szb-replay
project="${1:-$(gcloud config get-value project 2>/dev/null || true)}"
if [[ -z "$project" || "$project" == "(unset)" ]]; then
  gcloud projects list --format='table(projectId,name)'
  read -r -p '请输入已关联结算账号的项目 ID：' project
fi
[[ "$project" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || { echo '项目 ID 无效'; exit 1; }
gcloud projects describe "$project" --format='table(projectId,name)'
echo "将向上述项目的香港区域部署公开服务 $service，最小 0、最大 3 个实例。使用 Cloud Shell 的 Docker 和 Artifact Registry，可能消耗赠金或产生费用。不修改 VPN、虚拟机或防火墙。"
read -r -p '确认部署请输入 y，其余退出：' answer
[[ "$answer" == y || "$answer" == Y ]] || exit 0
docker info >/dev/null
gcloud services enable run.googleapis.com artifactregistry.googleapis.com iam.googleapis.com --project="$project"
services="$(gcloud run services list --region="$region" --project="$project" --format='value(metadata.name)')"

sa="szb-viewer-runtime@$project.iam.gserviceaccount.com"
if grep -Fxq "$service" <<<"$services"; then
  status="$(gcloud run services describe "$service" --project="$project" --region="$region" --format='value(status.latestReadyRevisionName)')"
  owner="$(gcloud run services describe "$service" --project="$project" --region="$region" --format='value(spec.template.spec.serviceAccountName)')"
  if [[ -n "$status" || "$owner" != "$sa" ]]; then echo '已有服务，未覆盖。'; exit 1; fi
fi
if ! gcloud iam service-accounts describe "$sa" --project="$project" >/dev/null 2>&1; then
  gcloud iam service-accounts create szb-viewer-runtime --display-name="SZB replay runtime" --project="$project"
  sleep 10
fi
src="$(mktemp -d)"
trap 'rm -rf -- "$src"' EXIT
mkdir -p "$src/app"
cp -r public cloud-run.mjs Dockerfile .dockerignore "$src/"
cp -r app/replay "$src/app/"
registry="$region-docker.pkg.dev"
repo=cloud-run-source-deploy
if ! gcloud artifacts repositories describe "$repo" --location="$region" --project="$project" >/dev/null 2>&1; then
  gcloud artifacts repositories create "$repo" --repository-format=docker --location="$region" --project="$project"
fi
export DOCKER_CONFIG="$(mktemp -d)"
trap 'rm -rf -- "$src" "$DOCKER_CONFIG"' EXIT
printf '{"credHelpers":{"%s":"gcloud"}}\n' "$registry" > "$DOCKER_CONFIG/config.json"
image="$registry/$project/$repo/$service:release-$(date -u +%Y%m%d%H%M%S)"
docker build --platform linux/amd64 -t "$image" "$src"
docker push "$image"
gcloud run deploy "$service" --project="$project" --region="$region" --image="$image" \
  --service-account="$sa" --cpu=1 --memory=512Mi --min=0 --max=3 --concurrency=20 \
  --ingress=all --allow-unauthenticated --port=8080 --timeout=30s --quiet
url="$(gcloud run services describe "$service" --project="$project" --region="$region" --format='value(status.url)')"
echo "服务地址 $url"
curl -fsSL --retry 3 --max-time 40 "$url/viewer" -o "$src/test.html"
grep -q '载入回放' "$src/test.html"
curl -fsSL --retry 2 --max-time 40 "$url/replay/44c08e86-41b9-400a-8477-65b48a4d1a10" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["gameId"]=="44c08e86-41b9-400a-8477-65b48a4d1a10" and d["replayFrames"];print("回放帧数",len(d["replayFrames"]))'
echo "网页和回放接口检查通过，可分享 $url"
