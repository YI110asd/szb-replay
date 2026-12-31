FROM node:24-bookworm-slim
WORKDIR /srv
ENV NODE_ENV=production
COPY public/ ./public/
COPY app/replay/ ./app/replay/
COPY cloud-run.mjs ./
USER node
EXPOSE 8080
CMD ["node","cloud-run.mjs"]
