FROM node:22-alpine

WORKDIR /app

COPY apps/web/package.json apps/web/pnpm-lock.yaml* ./
RUN corepack enable && corepack prepare pnpm@latest --activate
RUN pnpm install --config.minimum-release-age=0 --ignore-scripts || (rm -f pnpm-lock.yaml && pnpm install --config.minimum-release-age=0 --ignore-scripts)

COPY apps/web/ .

EXPOSE 3000

CMD ["pnpm", "dev"]
