# --- Build stage: compile client (Vite) + server (tsup) ---
FROM node:22-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm ci

COPY shared ./shared
COPY server ./server
COPY client ./client
RUN npm run build

# --- Runtime stage: node + ffmpeg + yt-dlp ---
FROM node:22-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && curl -fL --retry 3 \
      "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux" \
      -o /usr/local/bin/yt-dlp \
    && chmod +x /usr/local/bin/yt-dlp \
    && yt-dlp --version

WORKDIR /app
ENV NODE_ENV=production \
    YTDLP_PATH=/usr/local/bin/yt-dlp \
    FFPROBE_PATH=ffprobe \
    FFMPEG_PATH=ffmpeg \
    DATA_DIR=/app/storage

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/client/dist ./client/dist

RUN mkdir -p /app/storage
EXPOSE 3000

CMD ["node", "server/dist/index.js"]
