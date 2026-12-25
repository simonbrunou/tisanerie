# syntax=docker/dockerfile:1.29

FROM node:26-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Retire this build when stock Caddy links x/net v0.64.0 and
# klauspost/compress v1.20.2 or newer. Check both with caddy build-info.
FROM caddy:2-builder-alpine AS caddy-builder
WORKDIR /src
COPY <<'EOF' main.go
package main

import (
	caddycmd "github.com/caddyserver/caddy/v2/cmd"

	_ "github.com/caddyserver/caddy/v2/modules/standard"
)

func main() { caddycmd.Main() }
EOF
RUN go mod init caddy \
  && go mod edit -require=github.com/caddyserver/caddy/v2@${CADDY_VERSION} \
       -require=golang.org/x/net@v0.64.0 -require=github.com/klauspost/compress@v1.20.2 \
  && go mod tidy \
  && CGO_ENABLED=0 go build -trimpath -ldflags '-w -s' -tags nobadger,nomysql,nopgx -o /caddy . \
  && setcap cap_net_bind_service=+p /caddy

FROM caddy:2-alpine AS runner
# Remove once the base includes the BusyBox and OpenSSL fixes from #173.
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client libcrypto3 libssl3
COPY --from=caddy-builder /caddy /usr/bin/caddy
RUN test "$(caddy version | cut -d" " -f1)" = "$CADDY_VERSION"
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/dist /srv

EXPOSE 80
