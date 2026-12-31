import {createServer} from 'node:http';
import {readFileSync, readdirSync} from 'node:fs';
import {extname} from 'node:path';
import {gzipSync} from 'node:zlib';
import {GET} from './app/replay/[id]/route.ts';

const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
const root = new URL('./public/', import.meta.url);
const assets = new Map();
for (const file of readdirSync(root, {recursive:true})) {
  const type = types[extname(file)];
  if (!type) continue;
  const bytes = readFileSync(new URL(file, root));
  assets.set('/'+file, {type,bytes,gzip:type.startsWith('text/') ? gzipSync(bytes) : null});
}
if (!assets.has('/viewer.html')) throw Error('Missing viewer');
const server = createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  const send = (status, body='', headers={}) => {
    res.writeHead(status,headers);
    res.end(req.method==='HEAD' ? undefined : body);
  };
  if (!['GET','HEAD'].includes(req.method)) return send(405,'',{Allow:'GET, HEAD'});
  const path = req.url.split('?')[0];
  if (path==='/healthz') return send(200,'ok');
  const asset = assets.get(['/', '/viewer', '/viewer/'].includes(path) ? '/viewer.html' : path);
  if (asset) {
    const gz = asset.gzip && /\bgzip\b/.test(req.headers['accept-encoding']||'');
    return send(200,gz ? asset.gzip : asset.bytes,{
      'Content-Type':asset.type, 'Cache-Control':asset.type.startsWith('image/')?'public, max-age=86400':'no-cache',
      Vary:'Accept-Encoding', ...(gz ? {'Content-Encoding':'gzip'} : {})
    });
  }
  if (!path.startsWith('/replay/')) return send(404);
  if (!/^\/replay\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(path)) return send(400);
  try {
    const response = await GET(new Request('https://localhost'+path));
    if (!response.ok) return send(response.status);
    const data=Buffer.from(await response.arrayBuffer());
    const gz=/\bgzip\b/.test(req.headers['accept-encoding']||'');
    return send(200,gz?gzipSync(data):data,{'Content-Type':'application/json',
      'Cache-Control':'private, max-age=30',Vary:'Accept-Encoding',...(gz?{'Content-Encoding':'gzip'}:{})});
  } catch {return send(503)}
});
server.listen(Number(process.env.PORT||8080),'0.0.0.0');
process.on('SIGTERM',()=>server.close());
