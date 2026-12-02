FROM node:22-alpine

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Render supplies Blueprint environment variables as build args. The rewrite
# destination is compiled by Next.js during this build.
ARG BACKEND_INTERNAL_HOSTPORT
ARG NEXT_PUBLIC_USE_SAME_ORIGIN_API=false
ARG NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES=true
ENV BACKEND_INTERNAL_HOSTPORT=${BACKEND_INTERNAL_HOSTPORT}
ENV NEXT_PUBLIC_USE_SAME_ORIGIN_API=${NEXT_PUBLIC_USE_SAME_ORIGIN_API}
ENV NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES=${NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES}
RUN npm run build

ENV NODE_ENV=production
EXPOSE 10000
CMD ["sh", "-c", "exec npm run start -- --hostname 0.0.0.0 --port ${PORT:-10000}"]
