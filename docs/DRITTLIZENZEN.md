# Drittlizenzen

> Erzeugt von `scripts/test/lizenzen.py` aus `config/lizenzen/`. Nicht von Hand ändern.

Alle Bestandteile Dritter, die mit Arasul kommen, mit ihrer Lizenz, gemessen an den
Abbildern. Versionen stehen in `config/lizenzen/drittlizenzen.json`. Die CI prüft jedes
gebaute Abbild gegen diese Liste und lehnt AGPL, SSPL und unbekannte Lizenzen ab.

## Offene Befunde

- **Weboberfläche von OpenCloud** (AGPL-3.0-only) im Abbild `opencloud`: Im Firmenordner-Dienst des Herstellers fest eingebaut, unverändert und nur mit dem Profil `firmenordner` dabei. Das Gerät lädt das Abbild beim Hersteller.

## Abbilder

| Abbild | Quelle | Pakete | Wann dabei |
| --- | --- | --- | --- |
| backup-service | `services/backup-service/Dockerfile` | 122 | Immer |
| cloudflared | `cloudflare/cloudflared:2025.2.1` | 76 | Nur von Hand eingerichtet |
| dashboard-backend | `apps/dashboard-backend/Dockerfile` | 442 | Immer |
| dashboard-frontend | `apps/dashboard-frontend/Dockerfile` | 68 | Immer |
| docker-socket-proxy | `tecnativa/docker-socket-proxy:0.3.0` | 18 | Immer |
| document-indexer | `services/document-indexer/Dockerfile` | 204 | Immer |
| egress-proxy | `services/egress-proxy/Dockerfile` | 195 | Immer |
| embedding-service | `services/embedding-service/Dockerfile` | 898 | Nur mit KI auf dem Gerät (Jetson) |
| embedding-service-spark | `services/embedding-service/Dockerfile.spark` | 190 | Nur mit KI auf dem Gerät (DGX Spark) |
| llm-service | `services/llm-service/Dockerfile` | 221 | Nur mit KI auf dem Gerät (Jetson) |
| llm-service-spark | `services/llm-service/Dockerfile.spark` | 242 | Nur mit KI auf dem Gerät (DGX Spark) |
| metrics-collector | `services/metrics-collector/Dockerfile` | 203 | Immer |
| opencloud | `opencloudeu/opencloud-rolling:8.0.1` | 463 | Nur mit Firmenordner |
| postgres | `postgres:16-alpine` | 50 | Immer |
| self-healing-agent | `services/self-healing-agent/Dockerfile` | 223 | Immer |
| terminal | `services/terminal/Dockerfile` | 101 | Nur mit Terminal |
| traefik | `traefik:v2.11` | 419 | Immer |

## Programme und Beigaben

Was in den Abbildern liegt und kein Paket einer Paketverwaltung ist.

| Bestandteil | Lizenz | Abbild | Beleg |
| --- | --- | --- | --- |
| Weboberfläche von OpenCloud | AGPL-3.0-only | opencloud | https://github.com/opencloud-eu/web, im Programm `opencloud` enthalten |
| ttyd | MIT | terminal | https://github.com/tsl0922/ttyd |
| Bibliotheken in ttyd: libwebsockets, libuv, json-c, zlib, OpenSSL | MIT AND Zlib AND Apache-2.0 | terminal | scripts/cross-build.sh von ttyd |
| llama.cpp und ggml | MIT | llm-service | https://github.com/ggml-org/llama.cpp |
| llama.cpp und ggml | MIT | llm-service-spark | https://github.com/ggml-org/llama.cpp |
| CUDA-Bibliotheken in Ollama | LicenseRef-NVIDIA | llm-service | CUDA EULA, Anhang A (weitergabefähige Bibliotheken) |
| CUDA-Bibliotheken in Ollama | LicenseRef-NVIDIA | llm-service-spark | CUDA EULA, Anhang A (weitergabefähige Bibliotheken) |
| Schrift Inter | OFL-1.1 | dashboard-frontend | https://github.com/rsms/inter |
| PDF.js: Schriften Foxit | BSD-3-Clause | dashboard-frontend | packages/marken/browser/pdf-dateien/standard_fonts |
| PDF.js: Schriften Liberation | GPL-2.0-only WITH Font-exception-2.0 | dashboard-frontend | packages/marken/browser/pdf-dateien/standard_fonts |
| PDF.js: OpenJPEG | BSD-2-Clause | dashboard-frontend | packages/marken/browser/pdf-dateien/wasm |
| PDF.js: JBIG2 aus PDFium | BSD-3-Clause | dashboard-frontend | packages/marken/browser/pdf-dateien/wasm |
| PDF.js: QCMS | MIT | dashboard-frontend | packages/marken/browser/pdf-dateien/wasm |
| PDF.js: QuickJS | MIT | dashboard-frontend | https://github.com/mozilla/pdf.js.quickjs |
| PDF.js: Farbprofil CGATS001 | CC0-1.0 | dashboard-frontend | packages/marken/browser/pdf-dateien/iccs/LICENSE |

## Oberfläche und Server (npm)

Aus `package-lock.json`, ohne Bau- und Testwerkzeug.

- **MIT** (422): @colors/colors, @dabh/diagnostics, @date-fns/tz, @emnapi/core, @emnapi/runtime, @emnapi/wasi-threads, @esbuild/aix-ppc64, @esbuild/android-arm, @esbuild/android-arm64, @esbuild/android-x64, @esbuild/darwin-arm64, @esbuild/darwin-x64, @esbuild/freebsd-arm64, @esbuild/freebsd-x64, @esbuild/linux-arm, @esbuild/linux-arm64, @esbuild/linux-ia32, @esbuild/linux-loong64, @esbuild/linux-mips64el, @esbuild/linux-ppc64, @esbuild/linux-riscv64, @esbuild/linux-s390x, @esbuild/linux-x64, @esbuild/netbsd-arm64, @esbuild/netbsd-x64, @esbuild/openbsd-arm64, @esbuild/openbsd-x64, @esbuild/openharmony-arm64, @esbuild/sunos-x64, @esbuild/win32-arm64, @esbuild/win32-ia32, @esbuild/win32-x64, @floating-ui/core, @floating-ui/dom, @floating-ui/react-dom, @floating-ui/utils, @hookform/resolvers, @jridgewell/gen-mapping, @jridgewell/remapping, @jridgewell/resolve-uri, @jridgewell/sourcemap-codec, @jridgewell/trace-mapping, @js-sdsl/ordered-map, @napi-rs/canvas, @napi-rs/canvas-android-arm64, @napi-rs/canvas-darwin-arm64, @napi-rs/canvas-darwin-x64, @napi-rs/canvas-linux-arm-gnueabihf, @napi-rs/canvas-linux-arm64-gnu, @napi-rs/canvas-linux-arm64-musl, @napi-rs/canvas-linux-riscv64-gnu, @napi-rs/canvas-linux-x64-gnu, @napi-rs/canvas-linux-x64-musl, @napi-rs/canvas-win32-arm64-msvc, @napi-rs/canvas-win32-x64-msvc, @napi-rs/wasm-runtime, @noble/ciphers, @noble/hashes, @radix-ui/number, @radix-ui/primitive, @radix-ui/react-accessible-icon, @radix-ui/react-accordion, @radix-ui/react-alert-dialog, @radix-ui/react-arrow, @radix-ui/react-aspect-ratio, @radix-ui/react-avatar, @radix-ui/react-checkbox, @radix-ui/react-collapsible, @radix-ui/react-collection, @radix-ui/react-compose-refs, @radix-ui/react-context, @radix-ui/react-context-menu, @radix-ui/react-dialog, @radix-ui/react-direction, @radix-ui/react-dismissable-layer, @radix-ui/react-dropdown-menu, @radix-ui/react-focus-guards, @radix-ui/react-focus-scope, @radix-ui/react-form, @radix-ui/react-hover-card, @radix-ui/react-id, @radix-ui/react-label, @radix-ui/react-menu, @radix-ui/react-menubar, @radix-ui/react-navigation-menu, @radix-ui/react-one-time-password-field, @radix-ui/react-password-toggle-field, @radix-ui/react-popover, @radix-ui/react-popper, @radix-ui/react-portal, @radix-ui/react-presence, @radix-ui/react-primitive, @radix-ui/react-progress, @radix-ui/react-radio-group, @radix-ui/react-roving-focus, @radix-ui/react-scroll-area, @radix-ui/react-select, @radix-ui/react-separator, @radix-ui/react-slider, @radix-ui/react-slot, @radix-ui/react-switch, @radix-ui/react-tabs, @radix-ui/react-toast, @radix-ui/react-toggle, @radix-ui/react-toggle-group, @radix-ui/react-toolbar, @radix-ui/react-tooltip, @radix-ui/react-use-callback-ref, @radix-ui/react-use-controllable-state, @radix-ui/react-use-effect-event, @radix-ui/react-use-escape-keydown, @radix-ui/react-use-is-hydrated, @radix-ui/react-use-layout-effect, @radix-ui/react-use-previous, @radix-ui/react-use-rect, @radix-ui/react-use-size, @radix-ui/react-visually-hidden, @radix-ui/rect, @reduxjs/toolkit, @rollup/rollup-android-arm-eabi, @rollup/rollup-android-arm64, @rollup/rollup-darwin-arm64, @rollup/rollup-darwin-x64, @rollup/rollup-freebsd-arm64, @rollup/rollup-freebsd-x64, @rollup/rollup-linux-arm-gnueabihf, @rollup/rollup-linux-arm-musleabihf, @rollup/rollup-linux-arm64-gnu, @rollup/rollup-linux-arm64-musl, @rollup/rollup-linux-loong64-gnu, @rollup/rollup-linux-loong64-musl, @rollup/rollup-linux-ppc64-gnu, @rollup/rollup-linux-ppc64-musl, @rollup/rollup-linux-riscv64-gnu, @rollup/rollup-linux-riscv64-musl, @rollup/rollup-linux-s390x-gnu, @rollup/rollup-linux-x64-gnu, @rollup/rollup-linux-x64-musl, @rollup/rollup-openbsd-x64, @rollup/rollup-openharmony-arm64, @rollup/rollup-win32-arm64-msvc, @rollup/rollup-win32-ia32-msvc, @rollup/rollup-win32-x64-gnu, @rollup/rollup-win32-x64-msvc, @so-ric/colorspace, @standard-schema/spec, @standard-schema/utils, @tailwindcss/node, @tailwindcss/oxide, @tailwindcss/oxide-android-arm64, @tailwindcss/oxide-darwin-arm64, @tailwindcss/oxide-darwin-x64, @tailwindcss/oxide-freebsd-x64, @tailwindcss/oxide-linux-arm-gnueabihf, @tailwindcss/oxide-linux-arm64-gnu, @tailwindcss/oxide-linux-arm64-musl, @tailwindcss/oxide-linux-x64-gnu, @tailwindcss/oxide-linux-x64-musl, @tailwindcss/oxide-wasm32-wasi, @tailwindcss/oxide-win32-arm64-msvc, @tailwindcss/oxide-win32-x64-msvc, @tailwindcss/vite, @tanstack/query-core, @tanstack/react-query, @tybys/wasm-util, @types/d3-array, @types/d3-color, @types/d3-ease, @types/d3-interpolate, @types/d3-path, @types/d3-scale, @types/d3-shape, @types/d3-time, @types/d3-timer, @types/estree, @types/node, @types/triple-beam, @types/use-sync-external-store, accepts, agent-base, ansi-regex, ansi-styles, append-field, aria-hidden, array-flatten, asn1, async, asynckit, axios, base64-js, bcrypt, bl, body-parser, brotli, browserify-zlib, buffer, buffer-from, buildcheck, busboy, bytes, call-bind-apply-helpers, call-bound, clone, clsx, cmdk, color, color-convert, color-name, color-string, combined-stream, concat-stream, content-disposition, content-type, cookie, cookie-parser, cookie-signature, core-util-is, cors, cpu-features, date-fns, debug, decimal.js-light, delayed-stream, depd, destroy, detect-node-es, dfa, docx, dunder-proto, ee-first, embla-carousel, embla-carousel-react, embla-carousel-reactive-utils, emoji-regex, enabled, encodeurl, end-of-stream, enhanced-resolve, es-define-property, es-errors, es-object-atoms, es-set-tostringtag, es-toolkit, esbuild, escalade, escape-html, etag, eventemitter3, express, express-rate-limit, fast-deep-equal, fdir, fecha, finalhandler, fn.name, follow-redirects, fontkit, form-data, forwarded, fresh, fs-constants, fsevents, function-bind, get-intrinsic, get-nonce, get-proto, gopd, has-symbols, has-tostringtag, hash.js, hasown, helmet, http-errors, https-proxy-agent, iconv-lite, immediate, immer, input-otp, ip-address, ipaddr.js, is-fullwidth-code-point, is-stream, isarray, jiti, js-md5, js-yaml, jsonwebtoken, jwa, jws, kuler, lie, linebreak, lodash.camelcase, lodash.includes, lodash.isboolean, lodash.isinteger, lodash.isnumber, lodash.isplainobject, lodash.isstring, lodash.once, logform, magic-string, math-intrinsics, media-typer, merge-descriptors, methods, mime, mime-db, mime-types, minizlib, mkdirp-classic, modern-screenshot, ms, multer, nan, nanoid, negotiator, node-addon-api, node-gyp-build, object-assign, object-inspect, on-finished, one-time, parseurl, path-to-regexp, pdfkit, pg, pg-cloudflare, pg-connection-string, pg-pool, pg-protocol, pg-types, pgpass, picomatch, png-js, postcss, postgres-array, postgres-bytea, postgres-date, postgres-interval, process-nextick-args, proxy-addr, proxy-from-env, pump, radix-ui, range-parser, raw-body, react, react-day-picker, react-dom, react-hook-form, react-is, react-redux, react-remove-scroll, react-remove-scroll-bar, react-resizable-panels, react-router, react-router-dom, react-style-singleton, readable-stream, recharts, redux, redux-thunk, require-directory, reselect, restructure, rollup, safe-buffer, safe-stable-stringify, safer-buffer, scheduler, send, serve-static, set-cookie-parser, setimmediate, side-channel, side-channel-list, side-channel-map, side-channel-weakmap, ssh2, stack-trace, statuses, streamsearch, string-width, string_decoder, strip-ansi, swagger-ui-express, tailwind-merge, tailwindcss, tapable, tar-fs, tar-stream, text-hex, tiny-inflate, tiny-invariant, tinyglobby, toidentifier, triple-beam, tw-animate-css, type-is, typedarray, undici-types, unicode-properties, unicode-trie, unpipe, uqr, use-callback-ref, use-sidecar, use-sync-external-store, util-deprecate, utils-merge, vary, vite, winston, winston-transport, wrap-ansi, xml, xml-js, xtend, yargs, zod, zustand
- **ISC** (29): @isaacs/fs-minipass, cliui, d3-array, d3-color, d3-format, d3-interpolate, d3-path, d3-scale, d3-shape, d3-time, d3-time-format, d3-timer, get-caller-file, graceful-fs, inherits, internmap, lucide-react, minimalistic-assert, once, pg-int8, picocolors, sax, semver, setprototypeof, split-ca, split2, wrappy, y18n, yargs-parser
- **BSD-3-Clause** (17): @protobufjs/aspromise, @protobufjs/base64, @protobufjs/codegen, @protobufjs/eventemitter, @protobufjs/fetch, @protobufjs/float, @protobufjs/inquire, @protobufjs/path, @protobufjs/pool, @protobufjs/utf8, bcrypt-pbkdf, buffer-equal-constant-time, d3-ease, ieee754, protobufjs, qs, source-map-js
- **Apache-2.0** (13): @balena/dockerignore, @grpc/grpc-js, @grpc/proto-loader, @scarf/scarf, @swc/helpers, class-variance-authority, detect-libc, docker-modem, dockerode, ecdsa-sig-formatter, long, pdfjs-dist, swagger-ui-dist
- **MPL-2.0** (12): lightningcss, lightningcss-android-arm64, lightningcss-darwin-arm64, lightningcss-darwin-x64, lightningcss-freebsd-x64, lightningcss-linux-arm-gnueabihf, lightningcss-linux-arm64-gnu, lightningcss-linux-arm64-musl, lightningcss-linux-x64-gnu, lightningcss-linux-x64-musl, lightningcss-win32-arm64-msvc, lightningcss-win32-x64-msvc
- **BlueOak-1.0.0** (3): minipass, tar, yallist
- **(MIT AND MIT AND Zlib)** (1): pako
- **(MIT OR GPL-3.0-or-later)** (1): jszip
- **0BSD** (1): tslib
- **BSD-2-Clause** (1): dotenv
- **BlueOak-1.0.0 AND ISC** (1): chownr
- **MIT AND ISC** (1): victory-vendor
- **Python-2.0** (1): argparse
- **Unlicense** (1): tweetnacl

## Abbild backup-service

Basis: `alpine:3.19`

### backup-service: Alpine-Pakete

- **MIT** (9): alpine-keys, brotli-libs, c-ares, jq, libpsl, musl, nghttp2-libs, popt, postgresql-common
- **GPL-2.0-only** (7): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, busybox-binsh, scanelf, ssl_client
- **GPL-3.0-or-later** (5): bash, findutils, gzip, rsync, tar
- **Apache-2.0** (4): docker-cli, libcrypto3, libssl3, openssl
- **LGPL-2.1-or-later** (4): libblkid, libfdisk, libmount, libsmartcols
- **BSD-2-Clause** (3): libxxhash, oniguruma, restic
- **SSH-OpenSSH** (3): openssh-client-common, openssh-client-default, openssh-keygen
- **BSD-3-Clause** (2): libedit, libuuid
- **GPL-2.0-or-later AND LGPL-2.1-or-later AND BSD-3-Clause AND LicenseRef-Public-Domain** (2): setarch, util-linux-misc
- **GPL-2.0-or-later OR LGPL-3.0-or-later** (2): libidn2, libunistring
- **MPL-2.0 AND MIT** (2): ca-certificates, ca-certificates-bundle
- **PostgreSQL** (2): libpq, postgresql16-client
- **X11** (2): libncursesw, ncurses-terminfo-base
- **curl** (2): curl, libcurl
- **BSD-2-Clause AND BSD-3-Clause** (1): libc-utils
- **BSD-2-Clause AND GPL-2.0-only** (1): lz4-libs
- **BSD-3-Clause OR GPL-2.0-or-later** (1): zstd-libs
- **GPL-2.0-or-later** (1): readline
- **GPL-3.0-or-later OR BSD-2-Clause** (1): less
- **LGPL-2.1-or-later AND GPL-2.0-or-later** (1): libacl
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **Zlib** (1): zlib

### backup-service: Go-Module

- **Apache-2.0** (20): cloud.google.com/go/compute/metadata, cloud.google.com/go/iam, cloud.google.com/go/storage, github.com/Backblaze/blazer, github.com/docker/cli/cmd/docker, github.com/golang/groupcache, github.com/google/s2a-go, github.com/googleapis/enterprise-certificate-proxy, github.com/kylelemons/godebug, github.com/minio/minio-go/v7, github.com/minio/sha256-simd, github.com/modern-go/concurrent, github.com/modern-go/reflect2, github.com/spf13/cobra, go.opencensus.io, google.golang.org/genproto, google.golang.org/genproto/googleapis/api, google.golang.org/genproto/googleapis/rpc, google.golang.org/grpc, gopkg.in/ini.v1
- **BSD-3-Clause** (17): github.com/golang/protobuf, github.com/google/uuid, github.com/googleapis/gax-go/v2, github.com/kr/fs, github.com/spf13/pflag, golang.org/x/crypto, golang.org/x/net, golang.org/x/oauth2, golang.org/x/sync, golang.org/x/sys, golang.org/x/term, golang.org/x/text, golang.org/x/time, golang.org/x/xerrors, google.golang.org/api, google.golang.org/protobuf, stdlib
- **MIT** (15): github.com/Azure/azure-sdk-for-go/sdk/azcore, github.com/Azure/azure-sdk-for-go/sdk/azidentity, github.com/Azure/azure-sdk-for-go/sdk/internal, github.com/Azure/azure-sdk-for-go/sdk/storage/azblob, github.com/AzureAD/microsoft-authentication-library-for-go, github.com/cenkalti/backoff/v4, github.com/cespare/xxhash/v2, github.com/cpuguy83/go-md2man/v2, github.com/elithrar/simple-scrypt, github.com/golang-jwt/jwt/v5, github.com/json-iterator/go, github.com/klauspost/cpuid/v2, github.com/ncw/swift/v2, github.com/rs/xid, go.uber.org/automaxprocs
- **BSD-2-Clause** (7): github.com/pkg/browser, github.com/pkg/errors, github.com/pkg/sftp, github.com/pkg/xattr, github.com/restic/chunker, github.com/restic/restic, github.com/russross/blackfriday/v2
- **Apache-2.0 AND BSD-3-Clause** (2): cloud.google.com/go, github.com/minio/md5-simd
- **Apache-2.0 AND BSD-3-Clause AND MIT** (1): github.com/klauspost/compress
- **Apache-2.0 AND MIT** (1): gopkg.in/yaml.v3
- **BSD-2-Clause AND BSD-3-Clause AND HPND** (1): github.com/anacrolix/fuse
- **BSD-3-Clause AND MPL-2.0** (1): github.com/hashicorp/golang-lru/v2

## Abbild cloudflared

Basis: `cloudflare/cloudflared:2025.2.1`

### cloudflared: Debian- und Ubuntu-Pakete

- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (1): libssl3
- **GPL-2.0-only** (1): netbase
- **GPL-2.0-or-later** (1): base-files
- **LGPL-2.1-or-later** (1): libc6
- **LicenseRef-Public-Domain** (1): tzdata

### cloudflared: Go-Module

- **Apache-2.0** (25): github.com/cloudflare/cloudflared, github.com/coredns/caddy, github.com/coredns/coredns, github.com/coreos/go-oidc/v3, github.com/coreos/go-systemd/v22, github.com/flynn/go-shlex, github.com/go-logr/logr, github.com/go-logr/stdr, github.com/modern-go/concurrent, github.com/modern-go/reflect2, github.com/opentracing/opentracing-go, github.com/prometheus/client_golang, github.com/prometheus/client_model, github.com/prometheus/common, github.com/prometheus/procfs, go.opentelemetry.io/contrib/propagators, go.opentelemetry.io/otel, go.opentelemetry.io/otel/exporters/otlp/otlptrace, go.opentelemetry.io/otel/metric, go.opentelemetry.io/otel/sdk, go.opentelemetry.io/otel/trace, go.opentelemetry.io/proto/otlp, google.golang.org/genproto/googleapis/api, google.golang.org/genproto/googleapis/rpc, google.golang.org/grpc
- **MIT** (22): github.com/apparentlymart/go-cidr, github.com/beorn7/perks, github.com/BurntSushi/toml, github.com/cespare/xxhash/v2, github.com/chungthuang/quic-go, github.com/cpuguy83/go-md2man/v2, github.com/facebookgo/grace, github.com/go-chi/chi/v5, github.com/go-chi/cors, github.com/gobwas/httphead, github.com/gobwas/pool, github.com/gobwas/ws, github.com/ipostelnik/cli/v2, github.com/json-iterator/go, github.com/mattn/go-colorable, github.com/mattn/go-isatty, github.com/mitchellh/go-homedir, github.com/rs/zerolog, go.uber.org/automaxprocs, gopkg.in/natefinch/lumberjack.v2, nhooyr.io/websocket, zombiezen.com/go/capnproto2
- **BSD-3-Clause** (16): github.com/fsnotify/fsnotify, github.com/google/gopacket, github.com/google/uuid, github.com/grpc-ecosystem/grpc-gateway/v2, github.com/grpc-ecosystem/grpc-opentracing, github.com/miekg/dns, golang.org/x/crypto, golang.org/x/exp, golang.org/x/net, golang.org/x/oauth2, golang.org/x/sync, golang.org/x/sys, golang.org/x/term, golang.org/x/text, google.golang.org/protobuf, stdlib
- **BSD-2-Clause** (4): github.com/getsentry/sentry-go, github.com/gorilla/websocket, github.com/pkg/errors, github.com/russross/blackfriday/v2
- **Apache-2.0 AND MIT** (2): gopkg.in/yaml.v2, gopkg.in/yaml.v3
- **Apache-2.0 AND BSD-3-Clause** (1): github.com/go-jose/go-jose/v4
- **Apache-2.0 AND BSD-3-Clause AND MIT** (1): github.com/klauspost/compress

## Abbild dashboard-backend

Basis: `node:22-alpine`

### dashboard-backend: Alpine-Pakete

- **GPL-2.0-only** (10): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, busybox-binsh, git, git-init-template, libapk, scanelf, ssl_client
- **MIT** (8): alpine-keys, alpine-release, brotli-libs, c-ares, libexpat, libpsl, musl, nghttp2-libs
- **GPL-2.0-or-later AND LGPL-2.1-or-later** (3): libatomic, libgcc, libstdc++
- **Apache-2.0** (2): libcrypto3, libssl3
- **GPL-2.0-or-later OR LGPL-3.0-or-later** (2): libidn2, libunistring
- **BSD-3-Clause** (1): pcre2
- **BSD-3-Clause OR GPL-2.0-or-later** (1): zstd-libs
- **LicenseRef-Public-Domain** (1): tzdata
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **MPL-2.0 AND MIT** (1): ca-certificates-bundle
- **Zlib** (1): zlib
- **curl** (1): libcurl

### dashboard-backend: Programme ohne Paket

- **MIT** (2): node, pagent

### dashboard-backend: npm

- **MIT** (250): @colors/colors, @dabh/diagnostics, @jridgewell/gen-mapping, @jridgewell/remapping, @jridgewell/resolve-uri, @jridgewell/sourcemap-codec, @jridgewell/trace-mapping, @js-sdsl/ordered-map, @noble/ciphers, @noble/hashes, @pkgjs/parseargs, @sinclair/typebox, @so-ric/colorspace, @tufjs/canonical-json, @tufjs/models, @types/node, @types/triple-beam, accepts, agent-base, ajv, ansi-regex, ansi-styles, append-field, archy, array-flatten, asn1, async, asynckit, axios, balanced-match, base64-js, bcrypt, binary-extensions, bl, body-parser, brace-expansion, brotli, browserify-zlib, buffer, buffer-from, busboy, bytes, call-bind-apply-helpers, call-bound, chalk, ci-info, cli-columns, clone, color, color-convert, color-name, color-string, combined-stream, concat-stream, content-disposition, content-type, cookie, cookie-parser, cookie-signature, core-util-is, corepack, cors, cross-spawn, cssesc, debug, delayed-stream, depd, destroy, dfa, docx, dunder-proto, eastasianwidth, ee-first, emoji-regex, enabled, encodeurl, encoding, end-of-stream, env-paths, err-code, es-define-property, es-errors, es-object-atoms, es-set-tostringtag, escalade, escape-html, etag, eventemitter3, express, express-rate-limit, fast-deep-equal, fast-json-stable-stringify, fastest-levenshtein, fdir, fecha, finalhandler, fn.name, follow-redirects, fontkit, form-data, forwarded, fresh, fs-constants, function-bind, get-intrinsic, get-proto, gopd, has-symbols, has-tostringtag, hash.js, hasown, helmet, http-errors, http-proxy-agent, https-proxy-agent, iconv-lite, immediate, imurmurhash, ip-address, ip-regex, ipaddr.js, is-fullwidth-code-point, is-stream, isarray, js-md5, js-yaml, json-parse-even-better-errors, json-schema-traverse, jsonparse, jsonwebtoken, just-diff, just-diff-apply, jwa, jws, kuler, lie, linebreak, lodash.camelcase, lodash.includes, lodash.isboolean, lodash.isinteger, lodash.isnumber, lodash.isplainobject, lodash.isstring, lodash.once, logform, math-intrinsics, media-typer, merge-descriptors, methods, mime, mime-db, mime-types, minipass-fetch, minizlib, mkdirp-classic, ms, multer, nanoid, negotiator, node-addon-api, node-gyp, node-gyp-build, object-assign, object-inspect, on-finished, one-time, p-map, parseurl, path-key, path-to-regexp, pdfkit, pg, pg-cloudflare, pg-connection-string, pg-pool, pg-protocol, pg-types, pgpass, picomatch, png-js, postcss-selector-parser, postgres-array, postgres-bytea, postgres-date, postgres-interval, process-nextick-args, promise-retry, proxy-addr, proxy-from-env, pump, punycode, range-parser, raw-body, readable-stream, require-directory, restructure, retry, safe-buffer, safe-stable-stringify, safer-buffer, send, serve-static, setimmediate, shebang-command, shebang-regex, side-channel, side-channel-list, side-channel-map, side-channel-weakmap, smart-buffer, socks, socks-proxy-agent, spdx-expression-parse, ssh2, stack-trace, statuses, streamsearch, string-width, string_decoder, strip-ansi, supports-color, swagger-ui-express, tar-fs, tar-stream, text-hex, text-table, tiny-inflate, tiny-relative-date, tinyglobby, toidentifier, triple-beam, tuf-js, type-is, typedarray, undici-types, unicode-properties, unicode-trie, unpipe, util-deprecate, utils-merge, vary, winston, winston-transport, wrap-ansi, xml, xml-js, xtend, yargs, zod
- **ISC** (96): @isaacs/cliui, @isaacs/fs-minipass, @isaacs/string-locale-compare, @npmcli/agent, @npmcli/arborist, @npmcli/config, @npmcli/fs, @npmcli/git, @npmcli/installed-package-contents, @npmcli/map-workspaces, @npmcli/metavuln-calculator, @npmcli/name-from-folder, @npmcli/node-gyp, @npmcli/package-json, @npmcli/promise-spawn, @npmcli/query, @npmcli/redact, @npmcli/run-script, abbrev, aproba, bin-links, cacache, cliui, cmd-shim, common-ancestor-path, foreground-child, fs-minipass, get-caller-file, glob, graceful-fs, hosted-git-info, ignore-walk, inherits, ini, init-package-json, json-stringify-nice, libnpmaccess, libnpmdiff, libnpmexec, libnpmfund, libnpmhook, libnpmorg, libnpmpack, libnpmpublish, libnpmsearch, libnpmteam, libnpmversion, lru-cache, make-fetch-happen, minimalistic-assert, minimatch, minipass-collect, minipass-flush, minipass-pipeline, minipass-sized, mute-stream, nopt, npm-audit-report, npm-bundled, npm-normalize-package-bin, npm-package-arg, npm-packlist, npm-pick-manifest, npm-profile, npm-registry-fetch, once, pacote, parse-conflict-json, pg-int8, picocolors, proc-log, proggy, promise-all-reject-late, promise-call-limit, promzard, read, read-cmd-shim, read-package-json-fast, sax, semver, setprototypeof, signal-exit, split-ca, split2, ssri, treeverse, unique-filename, unique-slug, validate-npm-package-name, walk-up-path, which, wrappy, write-file-atomic, y18n, yaml, yargs-parser
- **Apache-2.0** (21): @balena/dockerignore, @grpc/grpc-js, @grpc/proto-loader, @scarf/scarf, @sigstore/bundle, @sigstore/core, @sigstore/protobuf-specs, @sigstore/sign, @sigstore/tuf, @sigstore/verify, @swc/helpers, docker-modem, dockerode, ecdsa-sig-formatter, exponential-backoff, long, qrcode-terminal, sigstore, spdx-correct, swagger-ui-dist, validate-npm-package-license
- **BSD-3-Clause** (16): @protobufjs/aspromise, @protobufjs/base64, @protobufjs/codegen, @protobufjs/eventemitter, @protobufjs/fetch, @protobufjs/float, @protobufjs/inquire, @protobufjs/path, @protobufjs/pool, @protobufjs/utf8, bcrypt-pbkdf, buffer-equal-constant-time, diff, ieee754, protobufjs, qs
- **BSD-2-Clause** (9): cidr-regex, dotenv, http-cache-semantics, is-cidr, normalize-package-data, npm-install-checks, npm-user-validate, uri-js, yarn
- **BlueOak-1.0.0** (4): jackspeak, package-json-from-dist, path-scurry, tar
- **BlueOak-1.0.0 AND ISC** (4): chownr, isexe, minipass, yallist
- **(MIT AND MIT AND Zlib)** (1): pako
- **(MIT OR GPL-3.0-or-later)** (1): jszip
- **0BSD** (1): tslib
- **Artistic-2.0** (1): npm
- **CC-BY-3.0** (1): spdx-exceptions
- **CC0-1.0** (1): spdx-license-ids
- **Python-2.0** (1): argparse
- **Unlicense** (1): tweetnacl

## Abbild dashboard-frontend

Basis: `nginx:1.27-alpine`, `node:22-alpine`

### dashboard-frontend: Alpine-Pakete

- **MIT** (16): alpine-keys, alpine-release, brotli-libs, c-ares, fontconfig, libexpat, libpsl, libsm, libxau, libxcb, libxdmcp, libxext, libxml2, libxt, musl, nghttp2-libs
- **BSD-2-Clause** (8): aom-libs, libavif, libdav1d, nginx, nginx-module-geoip, nginx-module-image-filter, nginx-module-njs, nginx-module-xslt
- **GPL-2.0-only** (7): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, busybox-binsh, scanelf, ssl_client
- **BSD-3-Clause** (6): libbsd, libedit, libsharpyuv, libuuid, libwebp, pcre2
- **X11** (6): libice, libncursesw, libx11, libxpm, libxslt, ncurses-terminfo-base
- **Apache-2.0** (2): libcrypto3, libssl3
- **GPL-2.0-or-later OR LGPL-3.0-or-later** (2): libidn2, libunistring
- **LGPL-2.1-or-later** (2): geoip, libintl
- **MPL-2.0 AND MIT** (2): ca-certificates, ca-certificates-bundle
- **curl** (2): curl, libcurl
- **0BSD AND LicenseRef-Public-Domain AND LGPL-2.1-or-later AND GPL-2.0-or-later** (1): xz-libs
- **BSD-3-Clause AND BSD-2-Clause AND ISC AND Beerware AND LicenseRef-Public-Domain** (1): libmd
- **BSD-3-Clause AND IJG AND Zlib** (1): libjpeg-turbo
- **BSD-3-Clause OR GPL-2.0-or-later** (1): zstd-libs
- **FTL OR GPL-2.0-or-later** (1): freetype
- **GD** (1): libgd
- **GPL-2.0-or-later AND LGPL-2.1-or-later** (1): libgpg-error
- **GPL-3.0-or-later AND LGPL-2.1-or-later AND MIT** (1): gettext-envsubst
- **LGPL-2.1-or-later AND GPL-2.0-or-later** (1): libgcrypt
- **Libpng** (1): libpng
- **LicenseRef-Public-Domain** (1): tzdata
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **Zlib** (1): zlib
- **bzip2-1.0.6** (1): libbz2
- **libtiff** (1): tiff

## Abbild docker-socket-proxy

Basis: `tecnativa/docker-socket-proxy:0.3.0`

### docker-socket-proxy: Alpine-Pakete

- **GPL-2.0-only** (6): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, scanelf, ssl_client
- **MIT** (3): alpine-keys, lua5.3-libs, musl
- **MPL-2.0 AND MIT** (2): ca-certificates, ca-certificates-bundle
- **OpenSSL** (2): libcrypto1.1, libssl1.1
- **BSD-2-Clause AND BSD-3-Clause** (1): libc-utils
- **BSD-3-Clause** (1): pcre2
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **Zlib** (1): zlib

### docker-socket-proxy: Programme ohne Paket

- **GPL-2.0-or-later** (1): haproxy

## Abbild document-indexer

Basis: `python:3.11.12-slim`

### document-indexer: Programme ohne Paket

- **MIT** (8): cli, cli-32, cli-64, cli-arm64, gui, gui-32, gui-64, gui-arm64
- **PSF-2.0** (2): python, Simple Launcher

### document-indexer: Debian- und Ubuntu-Pakete

- **LGPL-2.1-or-later** (11): libc-bin, libc6, libcairo2, libcrypt1, libgcrypt20, libgnutls30, librtmp1, libselinux1, libsemanage-common, libsemanage2, libtasn1-6
- **MIT** (11): libbrotli1, libdeflate0, libexpat1, libgssapi-krb5-2, libk5crypto3, libkrb5-3, libkrb5support0, libpixman-1-0, libxcb-render0, libxcb-shm0, libxcb1
- **BSD-3-Clause, BSD-4-Clause, BSLA, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (8): bsdutils, libblkid1, libmount1, libsmartcols1, libuuid1, mount, util-linux, util-linux-extra
- **Apache-2.0** (6): liblerc4, libtesseract5, tesseract-ocr, tesseract-ocr-deu, tesseract-ocr-eng, tesseract-ocr-osd
- **Apache-2.0, BSD-3-Clause, GPL, GPL-2.0-only, GPL-2.0-or-later, ISC, Kazlib, Latex2e, LGPL-2.0-only** (5): e2fsprogs, libcom-err2, libext2fs2, libss2, logsave
- **BSD-3-Clause, MIT, X11** (4): libncursesw6, libtinfo6, ncurses-base, ncurses-bin
- **Beerware, BSD-3-Clause, BSD-tcp_wrappers, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LicenseRef-Public-Domain** (4): libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g
- **GPL-3.0-or-later WITH GCC-exception-3.1** (4): gcc-12-base, libgcc-s1, libgomp1, libstdc++6
- **HPND-sell-variant** (4): fontconfig, fontconfig-config, libfontconfig1, libxrender1
- **Apache-2.0, Bitstream-Vera, CC0-1.0, Chromium-BSD-style, Example, GPL-2.0-only, GPL-2.0-or-later, ICU, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, OFL-1.1, TCL, Unicode** (3): libpango-1.0-0, libpangocairo-1.0-0, libpangoft2-1.0-0
- **BSD-3-Clause** (3): libssh2-1, libwebp7, libwebpmux3
- **GPL-2.0-only, GPL-2.0-or-later** (3): adduser, libjbig0, usr-is-merged
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (3): libdatrie1, libthai-data, libthai0
- **X11** (3): libxau6, libxdmcp6, libxext6
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (2): libssl3, openssl
- **Apache-2.0, GPL-2.0-only, GPL-3.0-only** (2): libpoppler126, poppler-utils
- **BSD-1-Clause, HPND, HPND-sell-variant, MIT** (2): libx11-6, libx11-data
- **BSD-2-Clause** (2): debconf, liblept5
- **BSD-2-Clause, BSD-2.2-clause, BSD-3-Clause, BSD-3-clause-JANET, BSD-3-clause-PADL, BSD-4-Clause, BSD-4-clause-KTH, BSD-4-Clause-UC, FSFULLR, GPL-3.0-only, GPL-3.0-or-later, IBM-as-is, MIT-CMU, MIT-Export, MIT-OpenVision, OpenLDAP, OpenSSL, RSA-MD, SSLeay** (2): libsasl2-2, libsasl2-modules-db
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): libdebconfclient0, liblz4-1
- **BSD-3-Clause, BSD-4-Clause-UC, curl, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, ISC, OLDAP-2.8, X11** (2): curl, libcurl4
- **BSD-3-Clause, GPL-1.0-only, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (2): login, passwd
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): init-system-helpers, libcap2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): apt, libapt-pkg6.0
- **BSD-3-Clause, GPL-2.0-only, LGPL-2.1-only** (2): libtirpc-common, libtirpc3
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (2): libsystemd0, libudev1
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6, libnettle8
- **GFDL, GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC-no-attribution** (2): libreadline8, readline-common
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only** (2): hostname, netbase
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (2): libgmp10, tar
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **AFL-2.0, Apache-2.0, BSD-3-clause-pcre, bzip2-1.0.6, CC-BY-SA-3.0, CC0-1.0, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, Iconv-PD, Janik-permissive, Kuchling-PD, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Mingw-PD, MIT, Old-GLib-Tests-permissive, Plumb-PD, Unicode-DFS-2016** (1): libglib2.0-0
- **Apache-2.0, BSD-1-clause-UCB, BSD-124-clause-UCB, BSD-2-Clause, BSD-3-clause-UCB, BSD-4-clause-UCB, CC0-1.0, MIT, OpenSSL+SSLeay, PD** (1): libarchive13
- **Apache-2.0, BSD-3-Clause, BSD-like-with-advertising-clause, GPL-2.0-only, GPL-2.0-or-later, Libpng, MIT** (1): libpng16-16
- **Apache-2.0, BSD-3-Clause, ISC, ISC+IBM, LGPL-2.1-only, LGPL-2.1-or-later, permissive-like-automake-output, same-as-rest-of-p11kit** (1): libp11-kit0
- **Apache-2.0, CC0-1.0, FSFAP, FSFUL, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-2.1-only, LGPL-2.1-or-later, MIT, Monotype, OFL-1.1, UFL-1.0, Unicode** (1): libharfbuzz0b
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, HSIEH-BSD, HSIEH-DERIVATIVE, LGPL-2.1-only, MIT, REGCOMP, RRA-KEEP-THIS-NOTICE, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (1): perl-base
- **Artistic, BSD-3-Clause, BSD-3-clause-fjord, GPL, GPL-3.0-only, MIT-old, MS-PL, Sleepycat, TCL-like, X11, Zlib** (1): libdb5.3
- **Artistic, custom-sil-open-font-license, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MPL-1.1** (1): libgraphite2-3
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (1): liblzma5
- **BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Cambridge, LicenseRef-Public-Domain, X11** (1): libpcre2-8-0
- **BSD-2-Clause, BSD-3-Clause, Libpng, libtiff, LIBTIFF-GLARSON, LIBTIFF-PIXAR, LicenseRef-Public-Domain, MIT, Zlib** (1): libopenjp2-7
- **BSD-2-Clause, GPL-2.0-only** (1): libxxhash0
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, public-domain-s-s-d** (1): dpkg
- **BSD-3-Clause, BSD-BY-LC-NE, MIT, NTP, Zlib** (1): libjpeg62-turbo
- **BSD-3-Clause, BSL-1.0, FSFAP, FTL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, OpenGroup-BSD-like, Zlib** (1): libfreetype6
- **BSD-3-Clause, CC0-1.0, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (1): gpgv
- **BSD-3-Clause, FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3+, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): findutils
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2+-libtool-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (1): libnsl2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): dash
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, LicenseRef-Public-Domain, MPL-2.0, Zlib** (1): libnss3
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-4-Clause-UC, BSL-1.0, GFDL-1.3-only, GFDL-NIV-1.3+, GPL-3.0-only, GPL-3.0-or-later, ISC, pcre, X11** (1): sed
- **BSD-4-Clause-UC, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-3.0-only, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-4-Clause-UC, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, Latex2e, MIT-like, permissive** (1): bash
- **BSD-variant, GPL-2.0-only** (1): libbz2-1.0
- **Beerware, BSD-2-Clause, BSD-2-clause-author, BSD-2-clause-verbatim, BSD-3-Clause, BSD-3-clause-author, BSD-3-clause-John-Birrell, BSD-3-clause-Regents, BSD-4-clause-Niels-Provos, ISC, ISC-Original, libutil-David-Nugent, LicenseRef-Public-Domain, MIT** (1): libbsd0
- **Beerware, BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Aaron-D-Gifford, ISC, public-domain-md4, public-domain-md5, public-domain-sha1** (1): libmd0
- **Beerware, BSD-3-Clause, BSD-3-clause-California, BSD-3-clause-variant, BSD-4-clause-California, Expat-ISC, Expat-UNM, F5, FSF-unlimited, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, JCG, LicenseRef-Public-Domain, MIT, MIT-XC, NeoSoft-permissive, OpenLDAP-2.8, UMich** (1): libldap-2.5-0
- **Bitstream-Vera, GPL-2.0-only, GPL-2.0-or-later** (1): fonts-dejavu-core
- **CC-BY-3.0, GPL-2.0-only, X11** (1): mawk
- **Chromium, gnulib, MIT** (1): libpsl5
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): diffutils
- **FreeSoftware, GFDL-1.2-only, GFDL-1.2-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libunistring2
- **GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later** (1): libgdbm6
- **GPL, GPL-2.0-or-later, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, MPL-1.1, X11** (1): libffi8
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only** (1): sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, IJG, MIT** (1): liblcms2-2
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later** (1): libcap-ng0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (1): libkeyutils1
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, Zlib** (1): libsepol2
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): libsqlite3-0
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, SMAIL-GPL** (1): debianutils
- **GPL-2.0-only, GPL-2.0-or-later, MPL-2.0** (1): ca-certificates
- **GPL-2.0-only, LicenseRef-Public-Domain** (1): base-passwd
- **GPL-2.0-or-later** (1): base-files
- **GPL-3.0-only, GPL-3.0-or-later** (1): grep
- **GPL-3.0-only, MIT** (1): libicu72
- **GPL-3.0-or-later** (1): debian-archive-keyring
- **ISC, MIT** (1): libgif7
- **ISC, MIT-1** (1): libxml2
- **LGPL-2.1-only** (1): libseccomp2
- **LGPL-2.1-only, LGPL-2.1-or-later** (1): libfribidi0
- **LicenseRef-Public-Domain** (1): tzdata
- **MPL-2.0** (1): libnspr4
- **Zlib** (1): zlib1g
- **all-permissive, BSD-2-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libnghttp2-14
- **libtiff** (1): libtiff6

### document-indexer: Python

- **MIT** (11): blinker, charset-normalizer, flask-cors, pdf2image, pdfminer-six, pdfplumber, pip, python-docx, pyyaml, setuptools, wheel
- **BSD-3-Clause** (8): click, flask, itsdangerous, jinja2, lxml, markupsafe, pycparser, werkzeug
- **Apache-2.0** (1): pytesseract
- **Apache-2.0 OR BSD-2-Clause** (1): packaging
- **Apache-2.0 OR BSD-3-Clause** (1): cryptography
- **BSD-3-Clause AND Apache-2.0** (1): pypdfium2
- **HPND** (1): pillow
- **MIT-0** (1): cffi
- **PSF-2.0** (1): typing-extensions

## Abbild egress-proxy

Basis: `node:22-alpine`

### egress-proxy: Alpine-Pakete

- **GPL-2.0-only** (8): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, busybox-binsh, libapk, scanelf, ssl_client
- **GPL-2.0-or-later AND LGPL-2.1-or-later** (3): libatomic, libgcc, libstdc++
- **MIT** (3): alpine-keys, alpine-release, musl
- **Apache-2.0** (2): libcrypto3, libssl3
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **MPL-2.0 AND MIT** (1): ca-certificates-bundle
- **Zlib** (1): zlib

### egress-proxy: Programme ohne Paket

- **MIT** (1): node

### egress-proxy: npm

- **ISC** (81): @isaacs/cliui, @isaacs/fs-minipass, @isaacs/string-locale-compare, @npmcli/agent, @npmcli/arborist, @npmcli/config, @npmcli/fs, @npmcli/git, @npmcli/installed-package-contents, @npmcli/map-workspaces, @npmcli/metavuln-calculator, @npmcli/name-from-folder, @npmcli/node-gyp, @npmcli/package-json, @npmcli/promise-spawn, @npmcli/query, @npmcli/redact, @npmcli/run-script, abbrev, aproba, bin-links, cacache, cmd-shim, common-ancestor-path, foreground-child, fs-minipass, glob, graceful-fs, hosted-git-info, ignore-walk, ini, init-package-json, json-stringify-nice, libnpmaccess, libnpmdiff, libnpmexec, libnpmfund, libnpmhook, libnpmorg, libnpmpack, libnpmpublish, libnpmsearch, libnpmteam, libnpmversion, lru-cache, make-fetch-happen, minimatch, minipass-collect, minipass-flush, minipass-pipeline, minipass-sized, mute-stream, nopt, npm-audit-report, npm-bundled, npm-normalize-package-bin, npm-package-arg, npm-packlist, npm-pick-manifest, npm-profile, npm-registry-fetch, pacote, parse-conflict-json, proc-log, proggy, promise-all-reject-late, promise-call-limit, promzard, read, read-cmd-shim, read-package-json-fast, semver, signal-exit, ssri, treeverse, unique-filename, unique-slug, validate-npm-package-name, walk-up-path, which, write-file-atomic
- **MIT** (64): @pkgjs/parseargs, @tufjs/canonical-json, @tufjs/models, agent-base, ansi-regex, ansi-styles, archy, balanced-match, binary-extensions, brace-expansion, chalk, ci-info, cli-columns, color-convert, color-name, corepack, cross-spawn, cssesc, debug, eastasianwidth, emoji-regex, encoding, env-paths, err-code, fastest-levenshtein, fdir, http-proxy-agent, https-proxy-agent, iconv-lite, imurmurhash, ip-address, ip-regex, is-fullwidth-code-point, json-parse-even-better-errors, jsonparse, just-diff, just-diff-apply, minipass-fetch, minizlib, ms, negotiator, node-gyp, p-map, path-key, picomatch, postcss-selector-parser, promise-retry, retry, safer-buffer, shebang-command, shebang-regex, smart-buffer, socks, socks-proxy-agent, spdx-expression-parse, string-width, strip-ansi, supports-color, text-table, tiny-relative-date, tinyglobby, tuf-js, util-deprecate, wrap-ansi
- **Apache-2.0** (11): @sigstore/bundle, @sigstore/core, @sigstore/protobuf-specs, @sigstore/sign, @sigstore/tuf, @sigstore/verify, exponential-backoff, qrcode-terminal, sigstore, spdx-correct, validate-npm-package-license
- **BSD-2-Clause** (7): cidr-regex, http-cache-semantics, is-cidr, normalize-package-data, npm-install-checks, npm-user-validate, yarn
- **BlueOak-1.0.0** (5): chownr, jackspeak, package-json-from-dist, path-scurry, tar
- **BlueOak-1.0.0 AND ISC** (3): isexe, minipass, yallist
- **Artistic-2.0** (1): npm
- **BSD-3-Clause** (1): diff
- **CC-BY-3.0** (1): spdx-exceptions
- **CC0-1.0** (1): spdx-license-ids

## Abbild embedding-service

Basis: `dustynv/l4t-pytorch:r36.4.0`

### embedding-service: Programme ohne Paket

- **MIT** (8): cli, cli-32, cli-64, cli-arm64, gui, gui-32, gui-64, gui-arm64
- **PSF-2.0** (1): Simple Launcher

### embedding-service: Debian- und Ubuntu-Pakete

- **MIT** (73): gir1.2-harfbuzz-0.0, libbrotli-dev, libbrotli1, libdeflate-dev, libdeflate0, libdrm-amdgpu1, libdrm-common, libdrm-dev, libdrm-etnaviv1, libdrm-freedreno1, libdrm-nouveau2, libdrm-radeon1, libdrm-tegra0, libdrm2, libepoxy-dev, libepoxy0, libexpat1, libexpat1-dev, libffi-dev, libffi8, libgssapi-krb5-2, libharfbuzz-dev, libharfbuzz-gobject0, libharfbuzz-icu0, libharfbuzz0b, libjs-jquery, libjson-c5, libk5crypto3, libkrb5-3, libkrb5support0, libmtdev1, libpciaccess-dev, libpciaccess0, libpixman-1-0, libpixman-1-dev, libpthread-stubs0-dev, libwayland-bin, libwayland-client0, libwayland-cursor0, libwayland-dev, libwayland-egl1, libwayland-server0, libxcb-dri2-0, libxcb-dri3-0, libxcb-glx0, libxcb-present0, libxcb-randr0, libxcb-render0, libxcb-render0-dev, libxcb-shape0, libxcb-shm0, libxcb-shm0-dev, libxcb-sync1, libxcb-xfixes0, libxcb-xinerama0, libxcb-xinput0, libxcb-xkb1, libxcb1, libxcb1-dev, libxinerama-dev, libxinerama1, libxkbcommon-dev, libxkbcommon-x11-0, libxkbcommon0, libxxf86vm1, python3-cffi-backend, python3-jeepney, python3-jwt, python3-more-itertools, python3-six, python3-zipp, wayland-protocols, xkb-data
- **LicenseRef-NVIDIA** (59): cuda-cccl-12-6, cuda-command-line-tools-12-6, cuda-compiler-12-6, cuda-crt-12-6, cuda-cudart-12-6, cuda-cudart-dev-12-6, cuda-cuobjdump-12-6, cuda-cupti-12-6, cuda-cupti-dev-12-6, cuda-cuxxfilt-12-6, cuda-documentation-12-6, cuda-driver-dev-12-6, cuda-gdb-12-6, cuda-libraries-12-6, cuda-libraries-dev-12-6, cuda-nsight-compute-12-6, cuda-nvcc-12-6, cuda-nvdisasm-12-6, cuda-nvml-dev-12-6, cuda-nvprune-12-6, cuda-nvrtc-12-6, cuda-nvrtc-dev-12-6, cuda-nvtx-12-6, cuda-nvvm-12-6, cuda-profiler-api-12-6, cuda-sanitizer-12-6, cuda-toolkit, cuda-toolkit-12, cuda-toolkit-12-6, cuda-toolkit-12-6-config-common, cuda-toolkit-12-config-common, cuda-toolkit-config-common, cuda-tools-12-6, cuda-visual-tools-12-6, gds-tools-12-6, libcublas-12-6, libcublas-dev-12-6, libcudla-12-6, libcudla-dev-12-6, libcudnn9-cuda-12, libcudnn9-dev-cuda-12, libcudnn9-samples, libcufft-12-6, libcufft-dev-12-6, libcufile-12-6, libcufile-dev-12-6, libcurand-12-6, libcurand-dev-12-6, libcusolver-12-6, libcusolver-dev-12-6, libcusparse-12-6, libcusparse-dev-12-6, libnpp-12-6, libnpp-dev-12-6, libnvfatbin-12-6, libnvfatbin-dev-12-6, libnvjitlink-12-6, libnvjitlink-dev-12-6, nsight-compute-2024.3.1
- **LGPL-2.1-or-later** (56): gir1.2-gst-plugins-base-1.0, gir1.2-gstreamer-1.0, libavahi-client3, libavahi-common-data, libavahi-common3, libc-bin, libc-dev-bin, libc6, libc6-dev, libcairo-gobject2, libcairo-script-interpreter2, libcairo2, libcairo2-dev, libcanberra-gtk3-0, libcanberra-gtk3-module, libcanberra0, libcrypt-dev, libcrypt1, libgcrypt20, libglib2.0-0, libglib2.0-bin, libglib2.0-data, libglib2.0-dev, libglib2.0-dev-bin, libgnutls30, libgstreamer-gl1.0-0, libgstreamer-plugins-base1.0-0, libgstreamer-plugins-base1.0-dev, libgstreamer-plugins-good1.0-0, libgstreamer-plugins-good1.0-dev, libgstreamer1.0-0, libgstreamer1.0-dev, libltdl-dev, libltdl7, libnl-3-200, libnl-3-dev, libnl-route-3-200, libnl-route-3-dev, libnuma-dev, libnuma1, librtmp1, libselinux1, libselinux1-dev, libsemanage-common, libsemanage2, libsepol-dev, libsepol2, libtasn1-6, libv4l-0, libv4l-dev, libv4l2rds0, libv4lconvert0, locales, locales-all, qv4l2, v4l-utils
- **BSD-3-Clause** (45): libdouble-conversion3, libedit2, libhwloc-dev, libhwloc-plugins, libhwloc15, libjpeg-dev, libjpeg-turbo8, libjpeg-turbo8-dev, libjpeg8, libjpeg8-dev, libogg0, libopenmpi-dev, libopenmpi3, libopus0, libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g, libpcre16-3, libpcre2-16-0, libpcre2-32-0, libpcre2-8-0, libpcre2-dev, libpcre2-posix3, libpcre3, libpcre3-dev, libpcre32-3, libpcrecpp0v5, libpmix-dev, libpmix2, libsnappy1v5, libspeex1, libstemmer0d, libtheora0, libwebp7, libwebpmux3, login, openmpi-bin, openmpi-common, passwd, python3-numpy, python3-oauthlib, python3-secretstorage, unzip, zip
- **GPL-2.0-or-later** (26): adduser, apt, apt-transport-https, autotools-dev, base-files, build-essential, debianutils, e2fsprogs, emacsen-common, findutils, humanity-icon-theme, libapt-pkg6.0, libcap-ng0, libcom-err2, libext2fs2, libkmod2, libsensors-config, libsensors5, libss2, logsave, mawk, patch, pkg-config, shared-mime-info, usrmerge, wget
- **GPL-3.0-or-later WITH GCC-exception-3.1** (21): cpp-11, g++-11, gcc-11, gcc-11-base, gcc-12-base, gfortran-11, libasan6, libatomic1, libcc1-0, libgcc-11-dev, libgcc-s1, libgfortran-11-dev, libgfortran5, libgomp1, libhwasan0, libitm1, liblsan0, libstdc++-11-dev, libstdc++6, libtsan0, libubsan1
- **GPL-3.0-or-later** (20): bash, binutils, binutils-aarch64-linux-gnu, binutils-common, diffutils, libbinutils, libctf-nobfd0, libctf0, libdebuginfod-common, libdebuginfod1, libdw-dev, libdw1, libelf-dev, libelf1, libreadline8, m4, readline-common, sed, tar, ubuntu-keyring
- **X11** (20): libice-dev, libice6, libsm-dev, libsm6, libxau-dev, libxau6, libxdmcp-dev, libxdmcp6, libxext-dev, libxext6, libxi-dev, libxi6, libxmu-dev, libxmu-headers, libxmu6, libxt-dev, libxt6, libxtst-dev, libxtst6, x11-common
- **HPND-sell-variant** (16): fontconfig, fontconfig-config, libfontconfig-dev, libfontconfig1, libfontconfig1-dev, libxcursor-dev, libxcursor1, libxdamage-dev, libxdamage1, libxft-dev, libxft2, libxrandr-dev, libxrandr2, libxrender-dev, libxrender1, libxshmfence1
- **Apache-2.0, BSD-1-Clause, GPL, GPL-3.0-only, GPL-3.0-or-later, MIT** (14): libegl-dev, libegl1, libgl-dev, libgl1, libgles-dev, libgles1, libgles2, libglvnd-core-dev, libglvnd-dev, libglvnd0, libglx-dev, libglx0, libopengl-dev, libopengl0
- **PSF-2.0** (14): libpython3-dev, libpython3-stdlib, libpython3.10, libpython3.10-dev, libpython3.10-minimal, libpython3.10-stdlib, python3, python3-dev, python3-distutils, python3-lib2to3, python3-minimal, python3.10, python3.10-dev, python3.10-minimal
- **BSD-1-Clause, BSD-2-Clause, BSD-3-Clause, BSL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, IJG, ISC, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, man-page, MIT, Sundry, Zlib** (12): libavcodec-dev, libavcodec58, libavformat-dev, libavformat58, libavutil-dev, libavutil56, libpostproc-dev, libpostproc55, libswresample-dev, libswresample3, libswscale-dev, libswscale5
- **BSD-3-Clause, CC0-1.0, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (11): dirmngr, gnupg, gnupg-l10n, gnupg-utils, gpg, gpg-agent, gpg-wks-client, gpg-wks-server, gpgconf, gpgsm, gpgv
- **BSD-2-Clause, BSD-3-Clause, BSD-4-Clause, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (10): bsdutils, libblkid-dev, libblkid1, libmount-dev, libmount1, libsmartcols1, libuuid1, mount, util-linux, uuid-dev
- **LGPL-2.0-or-later** (10): gir1.2-atk-1.0, gir1.2-gtk-2.0, libatk1.0-0, libatk1.0-data, libatk1.0-dev, libgtk2.0-0, libgtk2.0-common, libgtk2.0-dev, libgtkglext1, libgtkglext1-dev
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (9): gir1.2-packagekitglib-1.0, libdatrie-dev, libdatrie1, libpackagekit-glib2-18, libthai-data, libthai-dev, libthai0, libudfread0, packagekit
- **Apache-2.0, BSD-2-Clause, BSD-3-google, BSL, GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, Khronos, MIT, MLAA, SGI** (7): libegl-mesa0, libegl1-mesa-dev, libgbm-dev, libgbm1, libgl1-mesa-dri, libglapi-mesa, libglx-mesa0
- **Apache-2.0, Bitstream-Vera, CC-BY-SA-3.0, CC0-1.0, Chromium-BSD-style, Example, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ICU, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, MIT, MPL-1.1, OFL-1.1, TCL, Unicode** (7): gir1.2-pango-1.0, libpango-1.0-0, libpango1.0-dev, libpangocairo-1.0-0, libpangoft2-1.0-0, libpangoxft-1.0-0, pango1.0-tools
- **GPL-2.0-only, GPL-2.0-or-later** (7): hicolor-icon-theme, libjbig-dev, libjbig0, liblzo2-2, lto-disabled-list, sshpass, sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, MIT** (7): libunwind-dev, libunwind8, libxcb-icccm4, libxcb-image0, libxcb-keysyms1, libxcb-render-util0, libxcb-util1
- **Apache-2.0, Bitstream, brg-endian, BSD-2-Clause, BSD-3-Clause, CC0-1.0, FTL, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, Harfbuzz, Hybrid-BSD, ICC, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, libjpeg, Libpng, LicenseRef-Public-Domain, MIT, MPL-2.0, Unicode, W3C, Zlib** (6): libqt5core5a, libqt5dbus5, libqt5gui5, libqt5network5, libqt5opengl5, libqt5widgets5
- **BSD-2-Clause, BSD-3-Clause, BSD-3-Clause~Kitware, BSL, curl, FSFUL, FSFULLR, FSFULLR-No-Warranty, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, MIT** (6): libevent-2.1-7, libevent-core-2.1-7, libevent-dev, libevent-extra-2.1-7, libevent-openssl-2.1-7, libevent-pthreads-2.1-7
- **BSD-3-Clause, BSD-3-clause-intel** (6): liblapack-dev, liblapack3, liblapacke, liblapacke-dev, libtmglib-dev, libtmglib3
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (6): libpam-systemd, libsystemd0, libudev-dev, libudev1, systemd, systemd-sysv
- **Apache-2.0** (5): libtbb2, libtesseract-dev, libtesseract4, python3-distro, python3-importlib-metadata
- **Apache-2.0, LGPL-2.0-only, LGPL-2.0-or-later** (5): libpolkit-agent-1-0, libpolkit-gobject-1-0, pkexec, policykit-1, polkitd
- **Apache-2.0, check-gdk-cairo-permissive, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, MIT, other, SWL, X11R5-permissive, ZPL-2.1** (5): gir1.2-gtk-3.0, gtk-update-icon-cache, libgtk-3-0, libgtk-3-common, libgtk-3-dev
- **BSD-1-Clause, HPND, HPND-sell-variant, MIT** (5): libx11-6, libx11-data, libx11-dev, libx11-xcb-dev, libx11-xcb1
- **BSD-2-Clause** (5): debconf, libdebconfclient0, liblept5, libleptonica-dev, ocl-icd-libopencl1
- **BSD-3-Clause, MIT, X11** (5): libncurses6, libncursesw6, libtinfo6, ncurses-base, ncurses-bin
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (5): gir1.2-gdkpixbuf-2.0, libgdk-pixbuf-2.0-0, libgdk-pixbuf-2.0-dev, libgdk-pixbuf2.0-bin, libgdk-pixbuf2.0-common
- **HPND-sell-variant, MIT** (5): libxcomposite-dev, libxcomposite1, libxfixes-dev, libxfixes3, xorg-sgml-doctools
- **LGPL-3.0-or-later** (5): adwaita-icon-theme, libgmp10, libksba8, libmpc3, libmpfr6
- **AFL-2.1, BSD-3-Clause, BSD-3-clause-generic, g10-permissive, GPL-2.0-only, GPL-2.0-or-later, MIT, Tcl-BSDish** (4): dbus, dbus-user-session, libdbus-1-3, libdbus-1-dev
- **APACHE-2-LLVM-EXCEPTIONS, Apache-2.0, BSD-3-Clause, MIT, Python, solar-public-domain** (4): libllvm14, libllvm15, libomp-14-dev, libomp5-14
- **Apache-2.0, BSD-2-Clause, BSD-2-clause-texas, BSD-3-Clause, LicenseRef-Public-Domain** (4): libopenblas-dev, libopenblas-pthread-dev, libopenblas0, libopenblas0-pthread
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, HSIEH-BSD, HSIEH-DERIVATIVE, LGPL-2.1-only, MIT, REGCOMP, RRA-KEEP-THIS-NOTICE, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (4): libperl5.34, perl, perl-base, perl-modules-5.34
- **BSD-2-Clause, BSD-3-Clause, BSD-MIT, CC0, CPL-1.0, GPL-2.0-only, GPL-2.0-or-later, MIT** (4): ibverbs-providers, libibverbs-dev, libibverbs1, librdmacm1
- **BSD-4-Clause, GPL-2.0-or-later** (4): cpp, g++, gcc, gfortran
- **GPL-3.0-only, MIT** (4): icu-devtools, libicu-dev, libicu70, python3-wheel
- **LGPL-2.0-only, LGPL-2.0-or-later** (4): gir1.2-gudev-1.0, libgudev-1.0-0, libgudev-1.0-dev, libtwolame0
- **LGPL-2.1-only, LGPL-2.1-or-later** (4): iso-codes, libfribidi-dev, libfribidi0, libnpth0
- **AFL-2.1, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LicenseRef-Public-Domain** (3): gir1.2-atspi-2.0, libatspi2.0-0, libatspi2.0-dev
- **Apache-2.0, BSD-3-Clause, BSD-like-bzip2, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, MIT** (3): libtbb-dev, libtbb12, libtbbmalloc2
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (3): liblzma-dev, liblzma5, xz-utils
- **BSD-2-Clause, BSD-2-Clause-alike, BSD-2-Clause-regents, LicenseRef-Public-Domain, MIT-Old-Style-with-legal-disclaimer-2** (3): file, libmagic-mgc, libmagic1
- **BSD-2-Clause, BSD-3-Clause** (3): liborc-0.4-0, liborc-0.4-dev, liborc-0.4-dev-bin
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, MIT** (3): gir1.2-freedesktop, gir1.2-glib-2.0, libgirepository-1.0-1
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, public-domain-md5, public-domain-s-s-d** (3): dpkg, dpkg-dev, libdpkg-perl
- **BSD-3-Clause, BSD-4-Clause, curl, ISC, LicenseRef-Public-Domain, other** (3): curl, libcurl3-gnutls, libcurl4
- **BSD-3-Clause, BSL-1.0, FSFAP, FTL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, OpenGroup-BSD-like, Zlib** (3): libfreetype-dev, libfreetype6, libfreetype6-dev
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (3): init-system-helpers, libcap2, libcap2-bin
- **BSD-3-Clause, GPL-2.0-only, LGPL-2.1-only** (3): libtirpc-common, libtirpc-dev, libtirpc3
- **BSD-3-Clause, RFC-special** (3): libvorbis0a, libvorbisenc2, libvorbisfile3
- **Expat-advertising, GPL-2.0-only, GPL-2.0-or-later, MIT, other** (3): libva-drm2, libva-x11-2, libva2
- **GPL-2.0-only** (3): hostname, linux-libc-dev, ucf
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (3): libkeyutils1, libxvidcore-dev, libxvidcore4
- **GPL-3.0-only, LGPL-2.0-or-later** (3): dconf-gsettings-backend, dconf-service, libdconf1
- **MIT, permissive** (3): libwacom-common, libwacom9, libyaml-0-2
- **libtiff** (3): libtiff-dev, libtiff5, libtiffxx5
- **Apache-2.0, Artistic, Boost, dlmalloc, EDL-1.0, GPL, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, mingw-runtime, MIT** (2): git, git-man
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (2): libssl3, openssl
- **Apache-2.0, BSD-0-Clause, BSD-2-Clause, BSD-3-Clause, BSD-4-Clause, GPL-2+with_exception, GPL-2.0-only, GPL-3+with_exception, GPL-3.0-only, ISC, MIT, Zlib** (2): cmake, cmake-data
- **Apache-2.0, BSD-1-clause-UCB, BSD-124-clause-UCB, BSD-2-Clause, BSD-3-clause-UCB, BSD-4-clause-UCB, MIT, PD** (2): libarchive-dev, libarchive13
- **Apache-2.0, BSD-3-Clause, BSD-like-with-advertising-clause, GPL-2.0-only, GPL-2.0-or-later, Libpng, MIT** (2): libpng-dev, libpng16-16
- **Apache-2.0, BSD-3-Clause, MIT** (2): python3-pkg-resources, python3-setuptools
- **Apache-2.0, MIT** (2): libcbor0.8, python3-cryptography
- **Artistic, custom-sil-open-font-license, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MPL-1.1** (2): libgraphite2-3, libgraphite2-dev
- **BSD-2-Clause, BSD-2.2-clause, BSD-3-Clause, BSD-3-clause-JANET, BSD-3-clause-PADL, BSD-4-Clause, BSD-4-Clause-UC, FSFULLR, GPL-3.0-only, GPL-3.0-or-later, IBM-as-is, MIT-CMU, MIT-Export, MIT-OpenVision, OpenLDAP, OpenSSL, RSA-MD, SSLeay** (2): libsasl2-2, libsasl2-modules-db
- **BSD-2-Clause, BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, MIT** (2): libzvbi-common, libzvbi0
- **BSD-2-Clause, BSD-3-Clause, LGPL-2.1+~OpenSSL, LGPL-2.1-only, LicenseRef-Public-Domain** (2): libssh-4, libssh-gcrypt-4
- **BSD-2-Clause, ISC, LicenseRef-Public-Domain** (2): libdav1d5, libfido2-1
- **BSD-3-Clause, BSD-3-clause-ATLAS, GPL-2-modified, GPL-2.0-only, LicenseRef-Public-Domain** (2): libatlas-base-dev, libatlas3-base
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2+-libtool-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (2): libnsl-dev, libnsl2
- **BSD-3-Clause, GPL-2.0-only** (2): lsb-base, lsb-release
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, ISC, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (2): libx264-163, libx264-dev
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, Mesa, MIT** (2): libglew-dev, libglew2.2
- **BSD-3-Clause, custom, GPL-2.0-only, GPL-2.0-or-later, ISC, LGPL-2.1-only, LGPL-2.1-or-later, MIT** (2): libxine2-bin, libxine2-dev
- **BSD-variant, GPL-2.0-only** (2): bzip2, libbz2-1.0
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6, libnettle8
- **GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later** (2): libgdbm-compat4, libgdbm6
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-3.0-only** (2): python3-software-properties, software-properties-common
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (2): libprocps8, procps
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **GPL-2.0-only, GPL-2.0-or-later, Permissive** (2): python-apt-common, python3-apt
- **GPL-2.0-only, LGPL-2.0-only, LGPL-2.0-or-later** (2): libatk-bridge2.0-0, libatk-bridge2.0-dev
- **GPL-2.0-only, MIT** (2): libinput-bin, libinput10
- **GPL-2.0-only, SGI-1.1, SGI-2** (2): libglu1-mesa, libglu1-mesa-dev
- **GPL-3.0-only, GPL-3.0-or-later** (2): grep, make
- **GPL-3.0-only, GPL-3.0-or-later, MIT** (2): libsource-highlight-common, libsource-highlight4v5
- **ISC, MIT-1** (2): libxml2, libxml2-utils
- **LGPL-2.1-only** (2): libmpg123-0, libseccomp2
- **LGPL-2.1-only, LPGL-2.1+** (2): libasound2, libasound2-data
- **LGPL-3.0-only** (2): python3-lazr.uri, python3-wadllib
- **LGPL-3.0-only, LGPL-3.0-or-later** (2): python3-launchpadlib, python3-lazr.restfulclient
- **LicenseRef-Public-Domain** (2): media-types, tzdata
- **Zlib** (2): zlib1g, zlib1g-dev
- **0BSD** (1): librhash0
- **0BSD, Apache-2.0, Boost-1.0, BSD-2-Clause, BSD-3-Clause, CC-BY-3.0, CC-zero-waive-1.0-us, FSFAP, LGPL-2.0-only, LGPL-2.0-or-later, MIT, MPL-2.0, OFL-1.1, Sun-permissive, Unlicense, Zlib** (1): librsvg2-2
- **AFL-2.1, GPL-2.0-only, GPL-2.0-or-later, MIT** (1): python3-dbus
- **All-permissive, configure, GPL-2.0-only, GPL-2.0-or-later, installsh** (1): sensible-utils
- **Apache-2.0 WITH LLVM-exception** (1): libomp-dev
- **Apache-2.0, Apache-2.0-with-GPL2-LGPL2-Exception, BSD-2-Clause, FSFUL, Zlib** (1): libcups2
- **Apache-2.0, BSD-1-Clause, BSD-2-Clause, BSD-3-Clause, CC-BY-4.0, GPL-3.0-or-later, ISC, MIT** (1): libuv1
- **Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, LGPL-2.1-only, LGPL-2.1-or-later, MIT, MPL-2.0, Python** (1): python3-pip
- **Apache-2.0, BSD-3-Clause, FSFAP, GPL-2.0-only, GPL-2.0-or-later, gsm, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, sun** (1): libsndfile1
- **Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (1): libevdev2
- **Apache-2.0, BSD-3-Clause, ISC, ISC+IBM, LGPL-2.1-only, LGPL-2.1-or-later, permissive-like-automake-output, same-as-rest-of-p11kit** (1): libp11-kit0
- **Apache-2.0, BSD2, BSD3_DEShaw, BSD3_Google, BSL-1.0, Caramel, CrystalClear, HP, Jam, Kempf, MIT, NIST, OldBoost1, OldBoost2, OldBoost3, Python, SGI, Spencer, Zlib** (1): libboost-regex1.74.0
- **Apache-2.0, CC0** (1): libargon2-1
- **Apache-2.0, CC0, CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain** (1): libcryptsetup12
- **Artistic, GPL-1.0-only, GPL-1.0-or-later, MIT** (1): liberror-perl
- **Artistic, custom, GPL-2.0-only, GPL-2.0-or-later** (1): libip4tc2
- **BSD, GPL-2.0-only, GPL-2.0-or-later** (1): libmpdec3
- **BSD-2-Clause, BSD-3-Clause, BSD-4-Clause-UC, NRL-2-clause, NRL-3-clause** (1): libnorm1
- **BSD-2-Clause, BSD-3-Clause, Expat-with-advertising-restriction, LicenseRef-Public-Domain, Mazieres-BSD-style, OpenSSH, Powell-BSD-style** (1): openssh-client
- **BSD-2-Clause, BSD-3-Clause, ISC, MIT, public-domain-md5** (1): libaom3
- **BSD-2-Clause, BSD-3-Clause, Libpng, libtiff, LIBTIFF-GLARSON, LIBTIFF-PIXAR, LicenseRef-Public-Domain, MIT, Zlib** (1): libopenjp2-7
- **BSD-2-Clause, BSD-3-Clause, LicenseRef-Public-Domain, MIT, PSF-2.0** (1): libjs-sphinxdoc
- **BSD-2-Clause, BSD-3-Clause, MIT** (1): python3-blinker
- **BSD-2-Clause, BSD-3-Clause, ellis-and-grant, GPL-2.0-only, GPL-3.0-only, MIT, salvolainen** (1): python3-pyparsing
- **BSD-2-Clause, CC-BY-SA-4.0, LicenseRef-Public-Domain, MIT** (1): libmd4c0
- **BSD-2-Clause, CC0, CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, ISC, LicenseRef-Public-Domain, MIT** (1): libsodium23
- **BSD-2-Clause, GPL-2.0-only** (1): libxxhash0
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (1): liblz4-1
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.1-only** (1): libdevmapper1.02.1
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (1): libfabric1
- **BSD-2-Clause-Views, LGPL-2.0-or-later, LGPL-2.1-or-later, MIT** (1): libisl23
- **BSD-3-Clause, BSL-1.0, GNU-All-Permissive-License, GNU-All-Permissive-License-FSF, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, X11** (1): libopenmpt0
- **BSD-3-Clause, FSF-Free, Google-3-BSD, LicenseRef-Public-Domain** (1): libucx0
- **BSD-3-Clause, FSFUL, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, MIT** (1): dash
- **BSD-3-Clause, GFDL-1.1-or-later, GFDL-1.2-only, GPL-2.0-only, GPL-2.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain** (1): libflac8
- **BSD-3-Clause, GFDL-1.2-no-invariants-or-later, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-3-Clause, GPL-1.0-only, GPL-1.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, zlib/libpng** (1): libmp3lame0
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (1): rpcsvc-proto
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): gdb
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, MIT, MPL-1.1** (1): python3-httplib2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libapparmor1
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-3.0-only, LGPL-3.0-or-later, PostgreSQL** (1): libtdb1
- **BSD-3-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libjs-underscore
- **BSD-3-Clause, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only** (1): libpgm-5.3-0
- **BSD-3-Clause, ISC, LicenseRef-Public-Domain** (1): libvpx7
- **BSD-3-Clause, LGPL-2.1-only, LGPL-2.1-or-later, MIT** (1): libchromaprint1
- **BSD-3-Clause, LGPL-2.1-only, LGPL-2.1-or-later, MPL-2.0** (1): libeigen3-dev
- **BSD-3-Clause, LGPL-2.1-only, LGPL-2.1-or-later, MPL-2.0, Unlicense, Zlib** (1): libsrt1.4-gnutls
- **BSD-3-Clause, custom, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, MPL-1.0** (1): libbluray2
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-Author, MIT** (1): librabbitmq4
- **Beerware, BSD-2-Clause, BSD-2-clause-author, BSD-2-clause-verbatim, BSD-3-Clause, BSD-3-clause-author, BSD-3-clause-John-Birrell, BSD-3-clause-Regents, BSD-4-clause-Christopher-G-Demetriou, BSD-4-clause-Niels-Provos, BSD-5-clause-Peter-Wemm, ISC, ISC-Original, LicenseRef-Public-Domain, MIT** (1): libbsd0
- **Beerware, BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Aaron-D-Gifford, ISC, public-domain-md4, public-domain-md5, public-domain-sha1** (1): libmd0
- **Bitstream-Vera, GPL-2.0-only, GPL-2.0-or-later** (1): fonts-dejavu-core
- **CC-BY-3.0, CC-BY-SA-3.0, GPL-2.0-only, GPL-2.0-or-later** (1): sound-theme-freedesktop
- **CC-BY-SA-3.0, CC0, GPL-2.0-only, MIT** (1): libjs-jquery-ui
- **CC-BY-SA-3.0, GPL-3.0-only** (1): ubuntu-mono
- **CC0, GFDL-NIV, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-or-later** (1): libcolord2
- **CC0, GPL-3.0-only, GPL-3.0-or-later** (1): dh-elpa-helper
- **CC0-1.0, LGPL-2.1-only, LGPL-2.1-or-later** (1): libxmlb2
- **Chromium, MIT** (1): libpsl5
- **Expat-NVIDIA, Expat-Precision, Expat-RedHat, GPL-2.0-only, MIT, other-Metrolink, other-MetroLink, other-XFree** (1): libxnvctrl0
- **Expat_or_PublicDomain_or_DualExpatPD, GPL-3.0-only, GPL-3.0-or-later** (1): libjsoncpp25
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FSFAP, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, SIL-1.1** (1): libappstream4
- **FreeSoftware, GFDL-1.2-only, GFDL-1.2-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libunistring2
- **GAP, GAP~FSF, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (1): libassuan0
- **GFDL-1.2-only, GFDL-NIV+, GPL-3.0-only, GPL-3.0-or-later** (1): nano
- **GFDL-1.3-only, GFDL-1.3-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, MIT-X-Consortium, no-modification, other, permissive, permissive-long-disclaimer, permissive-short-disclaimer, permissive-without-disclaimer, permissive-without-notices-or-disclaimer** (1): autoconf
- **GFDL-1.3-only, GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, permissive** (1): automake
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, MIT** (1): liblcms2-2
- **GPL-2.0-only, GPL-2.0-or-later, ISC, LGPL-2.1-only, LGPL-2.1-or-later, MIT** (1): libx265-199
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only** (1): libshine3
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, X11** (1): pinentry-curses
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): libsqlite3-0
- **GPL-2.0-only, GPL-2.0-or-later, MPL-2.0** (1): ca-certificates
- **GPL-2.0-only, GPL-2.0-or-later, permissive-fsf, permissive-other** (1): libsigsegv2
- **GPL-2.0-only, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, MIT** (1): libbabeltrace1
- **GPL-2.0-only, LicenseRef-Public-Domain** (1): base-passwd
- **GPL-3.0-only, MIT, PSF-2.0** (1): python3-keyring
- **HPND, HPND-sell-variant, MIT** (1): xtrans-dev
- **ISC** (1): distro-info-data
- **ISC, MIT** (1): libgif7
- **JMVBSD, KISSFFTBSD, LGPL-2.0-only, LGPL-2.1-only** (1): libcodec2-1.0
- **LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libzmq5
- **LGPL-2.0-only, LGPL-2.1-or-later, MIT** (1): python3-gi
- **LGPL-2.1-only, LGPL-2.1-or-later, permissive1, permissive2, Spherepack** (1): libsoxr0
- **LGPL-2.1-or-later, MIT** (1): libgme0
- **MIT, SGI** (1): x11proto-dev
- **MIT, other** (1): libvdpau1
- **OLDAP-2.8** (1): libldap-2.5-0
- **Sleepycat** (1): libdb5.3
- **TU-Berlin-2.0** (1): libgsm1
- **all-permissive, BSD-2-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT, SIL-OFL-1.1** (1): libnghttp2-14
- **freely-redistributable, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later** (1): time

### embedding-service: Python

- **MIT** (42): backports-tarfile, blinker, cffi, charset-normalizer, coloredlogs, dbus-python, einops, gunicorn, httplib2, humanfriendly, inflect, jaraco-collections, jaraco-context, jaraco-functools, jaraco-text, jeepney, keyring, llama-cpp-python, mako, markdown-it-py, mdurl, more-itertools, my-test-package, nh3, onnxruntime, pip, pkginfo, platformdirs, pycuda, pyjwt, pyparsing, pytools, pyyaml, rich, setuptools, six, tomli, torch2trt, typeguard, urllib3, wheel, zipp
- **Apache-2.0** (25): cmake, cython, diskcache, distro, flashrank, flatbuffers, hf-xet, huggingface-hub, importlib-metadata, importlib-resources, ninja, nltk, onnx, onnx-graphsurgeon, opencv-contrib-python, readme-renderer, requests, requests-toolbelt, rfc3986, safetensors, sentence-transformers, sentencepiece, tokenizers, transformers, twine
- **BSD-3-Clause** (24): click, flask, fsspec, idna, itsdangerous, jinja2, joblib, markupsafe, mpmath, networkx, numpy, oauthlib, protobuf, psutil, pycparser, pysoundfile, scikit-learn, scipy, secretstorage, sympy, threadpoolctl, torch, torchvision, werkzeug
- **LGPL-3.0-only** (5): autocommand, launchpadlib, lazr-restfulclient, lazr-uri, wadllib
- **BSD-2-Clause** (2): pygments, torchaudio
- **LicenseRef-NVIDIA** (2): nvidia-pyindex, tensorrt
- **PSF-2.0** (2): defusedxml, typing-extensions
- **Apache-2.0 AND CNRI-Python** (1): regex
- **Apache-2.0 OR BSD-2-Clause** (1): packaging
- **BSD-2-Clause-Views AND MIT** (1): scikit-build
- **BSD-3-Clause OR Apache-2.0** (1): cryptography
- **GPL-2.0-or-later** (1): python-apt
- **HPND AND MIT-CMU** (1): pillow
- **LGPL-2.1-or-later** (1): pygobject
- **LicenseRef-Public-Domain AND PSF-2.0 AND BSD-2-Clause AND GPL-3.0-or-later** (1): docutils
- **MIT AND Unlicense** (1): filelock
- **MPL-2.0** (1): certifi
- **MPL-2.0 AND MIT** (1): tqdm

## Abbild embedding-service-spark

Basis: `python:3.11.12-slim`

### embedding-service-spark: Programme ohne Paket

- **MIT** (8): cli, cli-32, cli-64, cli-arm64, gui, gui-32, gui-64, gui-arm64
- **PSF-2.0** (2): python, Simple Launcher

### embedding-service-spark: Debian- und Ubuntu-Pakete

- **LGPL-2.1-or-later** (10): libc-bin, libc6, libcrypt1, libgcrypt20, libgnutls30, librtmp1, libselinux1, libsemanage-common, libsemanage2, libtasn1-6
- **BSD-3-Clause, BSD-4-Clause, BSLA, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (8): bsdutils, libblkid1, libmount1, libsmartcols1, libuuid1, mount, util-linux, util-linux-extra
- **Apache-2.0, BSD-3-Clause, GPL, GPL-2.0-only, GPL-2.0-or-later, ISC, Kazlib, Latex2e, LGPL-2.0-only** (5): e2fsprogs, libcom-err2, libext2fs2, libss2, logsave
- **MIT** (5): libbrotli1, libgssapi-krb5-2, libk5crypto3, libkrb5-3, libkrb5support0
- **BSD-3-Clause, MIT, X11** (4): libncursesw6, libtinfo6, ncurses-base, ncurses-bin
- **Beerware, BSD-3-Clause, BSD-tcp_wrappers, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LicenseRef-Public-Domain** (4): libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g
- **GPL-3.0-or-later WITH GCC-exception-3.1** (3): gcc-12-base, libgcc-s1, libstdc++6
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (2): libssl3, openssl
- **BSD-2-Clause, BSD-2.2-clause, BSD-3-Clause, BSD-3-clause-JANET, BSD-3-clause-PADL, BSD-4-Clause, BSD-4-clause-KTH, BSD-4-Clause-UC, FSFULLR, GPL-3.0-only, GPL-3.0-or-later, IBM-as-is, MIT-CMU, MIT-Export, MIT-OpenVision, OpenLDAP, OpenSSL, RSA-MD, SSLeay** (2): libsasl2-2, libsasl2-modules-db
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): libdebconfclient0, liblz4-1
- **BSD-3-Clause, BSD-4-Clause-UC, curl, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, ISC, OLDAP-2.8, X11** (2): curl, libcurl4
- **BSD-3-Clause, GPL-1.0-only, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (2): login, passwd
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): init-system-helpers, libcap2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): apt, libapt-pkg6.0
- **BSD-3-Clause, GPL-2.0-only, LGPL-2.1-only** (2): libtirpc-common, libtirpc3
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (2): libsystemd0, libudev1
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6, libnettle8
- **GFDL, GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC-no-attribution** (2): libreadline8, readline-common
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only** (2): hostname, netbase
- **GPL-2.0-only, GPL-2.0-or-later** (2): adduser, usr-is-merged
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (2): libgmp10, tar
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **Apache-2.0, BSD-3-Clause, ISC, ISC+IBM, LGPL-2.1-only, LGPL-2.1-or-later, permissive-like-automake-output, same-as-rest-of-p11kit** (1): libp11-kit0
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, HSIEH-BSD, HSIEH-DERIVATIVE, LGPL-2.1-only, MIT, REGCOMP, RRA-KEEP-THIS-NOTICE, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (1): perl-base
- **Artistic, BSD-3-Clause, BSD-3-clause-fjord, GPL, GPL-3.0-only, MIT-old, MS-PL, Sleepycat, TCL-like, X11, Zlib** (1): libdb5.3
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (1): liblzma5
- **BSD-2-Clause** (1): debconf
- **BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Cambridge, LicenseRef-Public-Domain, X11** (1): libpcre2-8-0
- **BSD-2-Clause, GPL-2.0-only** (1): libxxhash0
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, public-domain-s-s-d** (1): dpkg
- **BSD-3-Clause** (1): libssh2-1
- **BSD-3-Clause, CC0-1.0, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (1): gpgv
- **BSD-3-Clause, FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3+, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): findutils
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2+-libtool-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (1): libnsl2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): dash
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-4-Clause-UC, BSL-1.0, GFDL-1.3-only, GFDL-NIV-1.3+, GPL-3.0-only, GPL-3.0-or-later, ISC, pcre, X11** (1): sed
- **BSD-4-Clause-UC, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-3.0-only, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-4-Clause-UC, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, Latex2e, MIT-like, permissive** (1): bash
- **BSD-variant, GPL-2.0-only** (1): libbz2-1.0
- **Beerware, BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Aaron-D-Gifford, ISC, public-domain-md4, public-domain-md5, public-domain-sha1** (1): libmd0
- **Beerware, BSD-3-Clause, BSD-3-clause-California, BSD-3-clause-variant, BSD-4-clause-California, Expat-ISC, Expat-UNM, F5, FSF-unlimited, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, JCG, LicenseRef-Public-Domain, MIT, MIT-XC, NeoSoft-permissive, OpenLDAP-2.8, UMich** (1): libldap-2.5-0
- **CC-BY-3.0, GPL-2.0-only, X11** (1): mawk
- **Chromium, gnulib, MIT** (1): libpsl5
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): diffutils
- **FreeSoftware, GFDL-1.2-only, GFDL-1.2-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libunistring2
- **GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later** (1): libgdbm6
- **GPL, GPL-2.0-or-later, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, MPL-1.1, X11** (1): libffi8
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only** (1): sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later** (1): libcap-ng0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (1): libkeyutils1
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, Zlib** (1): libsepol2
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): libsqlite3-0
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, SMAIL-GPL** (1): debianutils
- **GPL-2.0-only, GPL-2.0-or-later, MPL-2.0** (1): ca-certificates
- **GPL-2.0-only, LicenseRef-Public-Domain** (1): base-passwd
- **GPL-2.0-or-later** (1): base-files
- **GPL-3.0-only, GPL-3.0-or-later** (1): grep
- **GPL-3.0-or-later** (1): debian-archive-keyring
- **LGPL-2.1-only** (1): libseccomp2
- **LicenseRef-Public-Domain** (1): tzdata
- **Zlib** (1): zlib1g
- **all-permissive, BSD-2-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libnghttp2-14

### embedding-service-spark: Python

- **BSD-3-Clause** (19): click, cloudpickle, flask, fsspec, idna, itsdangerous, jinja2, joblib, markupsafe, mpmath, networkx, numpy, protobuf, scikit-learn, scipy, sympy, threadpoolctl, torch, werkzeug
- **LicenseRef-NVIDIA** (15): nvidia-cublas, nvidia-cuda-cupti, nvidia-cuda-nvrtc, nvidia-cuda-runtime, nvidia-cudnn-cu13, nvidia-cufft, nvidia-cufile, nvidia-curand, nvidia-cusolver, nvidia-cusparse, nvidia-cusparselt-cu13, nvidia-nccl-cu13, nvidia-nvjitlink, nvidia-nvshmem-cu13, nvidia-nvtx
- **MIT** (13): blinker, charset-normalizer, einops, filelock, gunicorn, narwhals, onnxruntime, pip, pyyaml, setuptools, triton, urllib3, wheel
- **Apache-2.0** (11): flashrank, flatbuffers, hf-xet, huggingface-hub, nltk, requests, safetensors, sentence-transformers, sentencepiece, tokenizers, transformers
- **PSF-2.0** (2): defusedxml, typing-extensions
- **Apache-2.0 AND CNRI-Python** (1): regex
- **Apache-2.0 OR BSD-2-Clause** (1): packaging
- **MIT-CMU** (1): pillow
- **MPL-2.0** (1): certifi
- **MPL-2.0 AND MIT** (1): tqdm

## Abbild llm-service

Basis: `ollama/ollama:0.32.12`, `ubuntu:22.04`

### llm-service: Debian- und Ubuntu-Pakete

- **GPL-2.0-or-later** (14): adduser, apt, base-files, debianutils, e2fsprogs, findutils, libapt-pkg6.0, libcap-ng0, libcom-err2, libext2fs2, libss2, logsave, mawk, usrmerge
- **LGPL-2.1-or-later** (11): libc-bin, libc6, libcrypt1, libgcrypt20, libgnutls30, librtmp1, libselinux1, libsemanage-common, libsemanage2, libsepol2, libtasn1-6
- **PSF-2.0** (9): libpython3-stdlib, libpython3.10-minimal, libpython3.10-stdlib, python3, python3-distutils, python3-lib2to3, python3-minimal, python3.10, python3.10-minimal
- **BSD-3-Clause** (8): libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g, libpcre2-8-0, libpcre3, login, passwd
- **BSD-2-Clause, BSD-3-Clause, BSD-4-Clause, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (7): bsdutils, libblkid1, libmount1, libsmartcols1, libuuid1, mount, util-linux
- **GPL-3.0-or-later** (7): bash, diffutils, libreadline8, readline-common, sed, tar, ubuntu-keyring
- **MIT** (7): libbrotli1, libexpat1, libffi8, libgssapi-krb5-2, libk5crypto3, libkrb5-3, libkrb5support0
- **BSD-3-Clause, MIT, X11** (5): libncurses6, libncursesw6, libtinfo6, ncurses-base, ncurses-bin
- **GPL-3.0-or-later WITH GCC-exception-3.1** (3): gcc-12-base, libgcc-s1, libstdc++6
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (2): libssl3, openssl
- **Apache-2.0, BSD-3-Clause, MIT** (2): python3-pkg-resources, python3-setuptools
- **BSD-2-Clause** (2): debconf, libdebconfclient0
- **BSD-2-Clause, BSD-2.2-clause, BSD-3-Clause, BSD-3-clause-JANET, BSD-3-clause-PADL, BSD-4-Clause, BSD-4-Clause-UC, FSFULLR, GPL-3.0-only, GPL-3.0-or-later, IBM-as-is, MIT-CMU, MIT-Export, MIT-OpenVision, OpenLDAP, OpenSSL, RSA-MD, SSLeay** (2): libsasl2-2, libsasl2-modules-db
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): liblz4-1, libonig5
- **BSD-3-Clause, BSD-4-Clause, curl, ISC, LicenseRef-Public-Domain, other** (2): curl, libcurl4
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): init-system-helpers, libcap2
- **BSD-3-Clause, GPL-2.0-only, LGPL-2.1-only** (2): libtirpc-common, libtirpc3
- **CC-BY-3.0, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): jq, libjq1
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (2): libsystemd0, libudev1
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6, libnettle8
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (2): libprocps8, procps
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **All-permissive, configure, GPL-2.0-only, GPL-2.0-or-later, installsh** (1): sensible-utils
- **Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, LGPL-2.1-only, LGPL-2.1-or-later, MIT, MPL-2.0, Python** (1): python3-pip
- **Apache-2.0, BSD-3-Clause, ISC, ISC+IBM, LGPL-2.1-only, LGPL-2.1-or-later, permissive-like-automake-output, same-as-rest-of-p11kit** (1): libp11-kit0
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, HSIEH-BSD, HSIEH-DERIVATIVE, LGPL-2.1-only, MIT, REGCOMP, RRA-KEEP-THIS-NOTICE, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (1): perl-base
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (1): liblzma5
- **BSD, GPL-2.0-only, GPL-2.0-or-later** (1): libmpdec3
- **BSD-2-Clause, BSD-3-Clause, LGPL-2.1+~OpenSSL, LGPL-2.1-only, LicenseRef-Public-Domain** (1): libssh-4
- **BSD-2-Clause, GPL-2.0-only** (1): libxxhash0
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, public-domain-md5, public-domain-s-s-d** (1): dpkg
- **BSD-3-Clause, CC0-1.0, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (1): gpgv
- **BSD-3-Clause, FSFUL, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, MIT** (1): dash
- **BSD-3-Clause, GFDL-1.2-no-invariants-or-later, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2+-libtool-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (1): libnsl2
- **BSD-3-Clause, GPL-2.0-only** (1): lsb-base
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-variant, GPL-2.0-only** (1): libbz2-1.0
- **Chromium, MIT** (1): libpsl5
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FreeSoftware, GFDL-1.2-only, GFDL-1.2-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libunistring2
- **GPL-2.0-only** (1): hostname
- **GPL-2.0-only, GPL-2.0-or-later** (1): sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (1): libkeyutils1
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): libsqlite3-0
- **GPL-2.0-only, GPL-2.0-or-later, MPL-2.0** (1): ca-certificates
- **GPL-2.0-only, LicenseRef-Public-Domain** (1): base-passwd
- **GPL-3.0-only, GPL-3.0-or-later** (1): grep
- **GPL-3.0-only, MIT** (1): python3-wheel
- **LGPL-2.1-only** (1): libseccomp2
- **LGPL-3.0-or-later** (1): libgmp10
- **LicenseRef-Public-Domain** (1): media-types
- **OLDAP-2.8** (1): libldap-2.5-0
- **Sleepycat** (1): libdb5.3
- **Zlib** (1): zlib1g
- **all-permissive, BSD-2-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT, SIL-OFL-1.1** (1): libnghttp2-14

### llm-service: Go-Module

- **MIT** (36): github.com/agnivade/levenshtein, github.com/aymanbagabas/go-osc52/v2, github.com/buger/jsonparser, github.com/charmbracelet/bubbletea, github.com/charmbracelet/colorprofile, github.com/charmbracelet/lipgloss, github.com/charmbracelet/x/ansi, github.com/charmbracelet/x/cellbuf, github.com/charmbracelet/x/term, github.com/chewxy/hm, github.com/d4l3k/go-bfloat16, github.com/gabriel-vasile/mimetype, github.com/gin-contrib/cors, github.com/gin-contrib/sse, github.com/gin-gonic/gin, github.com/go-playground/locales, github.com/go-playground/universal-translator, github.com/go-playground/validator/v10, github.com/leodido/go-urn, github.com/lucasb-eyer/go-colorful, github.com/mailru/easyjson, github.com/mattn/go-isatty, github.com/mattn/go-runewidth, github.com/mattn/go-sqlite3, github.com/muesli/ansi, github.com/muesli/cancelreader, github.com/muesli/termenv, github.com/olekukonko/tablewriter, github.com/ollama/ollama, github.com/pelletier/go-toml/v2, github.com/rivo/uniseg, github.com/ugorji/go/codec, github.com/x448/float16, github.com/xo/terminfo, gorgonia.org/vecf32, gorgonia.org/vecf64
- **BSD-3-Clause** (19): github.com/bahlo/generic-list-go, github.com/gogo/protobuf, github.com/golang/protobuf, github.com/google/uuid, github.com/spf13/pflag, go4.org/unsafe/assume-no-moving-gc, golang.org/x/crypto, golang.org/x/exp, golang.org/x/image, golang.org/x/mod, golang.org/x/net, golang.org/x/sync, golang.org/x/sys, golang.org/x/term, golang.org/x/text, golang.org/x/xerrors, gonum.org/v1/gonum, google.golang.org/protobuf, stdlib
- **Apache-2.0** (5): github.com/containerd/console, github.com/google/flatbuffers, github.com/pdevine/tensor, github.com/spf13/cobra, github.com/wk8/go-ordered-map/v2
- **BSD-2-Clause** (5): github.com/chewxy/math32, github.com/nlpodyssey/gopickle, github.com/pkg/browser, github.com/pkg/errors, github.com/xtgo/set
- **Apache-2.0 AND BSD-2-Clause AND BSD-3-Clause AND BSL-1.0 AND CC-BY-3.0 AND CC0-1.0 AND HPND AND MIT AND NCSA AND OpenSSL AND Zlib** (1): github.com/apache/arrow/go/arrow
- **Apache-2.0 AND BSD-3-Clause AND MIT** (1): github.com/klauspost/compress
- **Apache-2.0 AND MIT** (1): gopkg.in/yaml.v3
- **BSD-2-Clause AND ISC** (1): github.com/emirpasic/gods/v2

### llm-service: Python

- **BSD-3-Clause** (8): click, flask, idna, itsdangerous, jinja2, markupsafe, psutil, werkzeug
- **MIT** (7): blinker, charset-normalizer, flask-cors, pip, setuptools, urllib3, wheel
- **Apache-2.0** (1): requests
- **MPL-2.0** (1): certifi

## Abbild llm-service-spark

Basis: `ollama/ollama:0.32.12`

### llm-service-spark: Debian- und Ubuntu-Pakete

- **MIT** (17): libbrotli1, libdrm-amdgpu1, libdrm-common, libdrm2, libexpat1, libgssapi-krb5-2, libk5crypto3, libkrb5-3, libkrb5support0, libwayland-client0, libxcb-dri3-0, libxcb-present0, libxcb-randr0, libxcb-shm0, libxcb-sync1, libxcb-xfixes0, libxcb1
- **PSF-2.0** (9): libpython3-stdlib, libpython3.12-minimal, libpython3.12-stdlib, python3, python3-minimal, python3-venv, python3.12, python3.12-minimal, python3.12-venv
- **BSD-3-Clause, BSD-4-Clause, BSLA, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (7): bsdutils, libblkid1, libmount1, libsmartcols1, libuuid1, mount, util-linux
- **LGPL-2.1-or-later** (7): libc-bin, libc6, libcrypt1, libgcrypt20, libgnutls30t64, librtmp1, libtasn1-6
- **Apache-2.0, BSD-3-Clause, GPL, GPL-2.0-only, GPL-2.0-or-later, ISC, Kazlib, Latex2e, LGPL-2.0-only** (5): e2fsprogs, libcom-err2, libext2fs2t64, libss2, logsave
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (4): libdebconfclient0, liblz4-1, libonig5, libxxhash0
- **BSD-3-Clause, MIT, X11** (4): libncursesw6, libtinfo6, ncurses-base, ncurses-bin
- **Beerware, BSD-3-Clause, BSD-tcp_wrappers, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LicenseRef-Public-Domain** (4): libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g
- **GPL-3.0-or-later WITH GCC-exception-3.1** (4): gcc-14-base, libgcc-s1, libgfortran5, libstdc++6
- **BSD-1-Clause, HPND, HPND-sell-variant, MIT** (3): libx11-6, libx11-data, libx11-xcb1
- **Apache-2.0, BSD-2-Clause, BSD-2-clause-texas, BSD-3-Clause, LicenseRef-Public-Domain** (2): libopenblas0, libopenblas0-pthread
- **BSD-2-Clause, BSD-2.2-clause, BSD-3-Clause, BSD-3-Clause-Attribution, BSD-3-clause-JANET, BSD-3-clause-PADL, BSD-4-Clause-UC, FSFULLR, GPL-3.0-only, GPL-3.0-or-later, IBM-as-is, MIT-CMU, MIT-Export, MIT-OpenVision, OpenLDAP, RSA-MD** (2): libsasl2-2, libsasl2-modules-db
- **BSD-3-Clause, BSD-4-Clause-UC, curl, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, ISC, OLDAP-2.8, X11** (2): curl, libcurl4t64
- **BSD-3-Clause, GPL-1.0-only, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (2): login, passwd
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): init-system-helpers, libcap2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): apt, libapt-pkg6.0t64
- **CC-BY-3.0, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): jq, libjq1
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (2): libsystemd0, libudev1
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6t64, libnettle8t64
- **GFDL, GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC-no-attribution** (2): libreadline8t64, readline-common
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only** (2): hostname, netbase
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later** (2): libcap-ng0, sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (2): libproc2-0, procps
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **GPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later** (2): libsemanage-common, libsemanage2
- **GPL-2.0-only, LicenseRef-Public-Domain** (2): base-passwd, libselinux1
- **X11** (2): libxau6, libxdmcp6
- **(MIT, Apache-2.0, BSD-2-Clause, BSD-3-google, BSL, GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, Khronos, MIT, MLAA, SGI, Unicode-DFS-2016** (1): mesa-vulkan-drivers
- **APACHE-2-LLVM-EXCEPTIONS, Apache-2.0, BSD-3-Clause, MIT, Python, solar-public-domain** (1): libllvm20
- **All-permissive, BSD-2-Clause, configure, GPL-2.0-only, GPL-2.0-or-later, installsh** (1): sensible-utils
- **Apache-2.0** (1): openssl
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (1): libssl3t64
- **Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, LGPL-2.1-only, LGPL-2.1-or-later, MIT, MPL-2.0, Python** (1): python3-pip-whl
- **Apache-2.0, BSD-3-Clause, MIT** (1): python3-setuptools-whl
- **Apache-2.0, BSD-3-Clause, customFSFUL, customFSFULLRWD, FSFAP, FSFULLR, GPL-2.0-or-later, GPL-3.0-or-later, ISC, LGPL-2.1-only, LGPL-2.1-or-later, X11** (1): libp11-kit0
- **Apache-2.0, MIT** (1): libvulkan1
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, FSFAP, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, LGPL-2.1-only, MIT, REGCOMP, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (1): perl-base
- **Artistic, BSD-3-Clause, BSD-3-clause-fjord, GPL, GPL-3.0-only, MIT-old, MS-PL, Sleepycat, TCL-like, X11, Zlib** (1): libdb5.3t64
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (1): liblzma5
- **BSD-2-Clause** (1): debconf
- **BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Cambridge, LicenseRef-Public-Domain, X11** (1): libpcre2-8-0
- **BSD-2-Clause, BSD-3-Clause, LGPL-2.1+~OpenSSL, LGPL-2.1-only, LicenseRef-Public-Domain** (1): libssh-4
- **BSD-2-Clause, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (1): libelf1t64
- **BSD-3-Clause** (1): libedit2
- **BSD-3-Clause, CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (1): gpgv
- **BSD-3-Clause, FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3+, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): findutils
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): dash
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-4-Clause-UC, BSL-1.0, GFDL-1.3-only, GFDL-NIV-1.3+, GPL-3.0-only, GPL-3.0-or-later, ISC, pcre, X11** (1): sed
- **BSD-4-Clause-UC, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-3.0-only, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-4-Clause-UC, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, Latex2e, MIT-like, permissive** (1): bash
- **BSD-variant, GPL-2.0-only** (1): libbz2-1.0
- **Beerware, BSD-2-Clause, BSD-2-clause-author, BSD-2-clause-verbatim, BSD-3-Clause, BSD-3-clause-author, BSD-3-clause-John-Birrell, BSD-3-clause-Regents, BSD-5-clause-Peter-Wemm, ISC, ISC-Original, LicenseRef-Public-Domain, MIT** (1): libbsd0
- **Beerware, BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Aaron-D-Gifford, ISC, public-domain-md4, public-domain-md5, public-domain-sha1** (1): libmd0
- **Beerware, BSD-3-Clause, BSD-3-clause-California, BSD-3-clause-variant, BSD-4-clause-California, Expat-ISC, Expat-UNM, F5, FSF-unlimited, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, JCG, LicenseRef-Public-Domain, MIT, MIT-XC, NeoSoft-permissive, OpenLDAP-2.8, UMich** (1): libldap2
- **CC-BY-3.0, GPL-2.0-only, X11** (1): mawk
- **Chromium, gnulib, MIT** (1): libpsl5t64
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): diffutils
- **FreeSoftware, GFDL-1.2-only, GFDL-NIV-1.2+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, X11** (1): libunistring5
- **GAP, GAP~FSF, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (1): libassuan0
- **GPL, GPL-2.0-or-later, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, MPL-1.1, X11** (1): libffi8
- **GPL-2.0-only, GPL-2.0-or-later** (1): unminimize
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (1): tar
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (1): libgmp10
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (1): libkeyutils1
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, Zlib** (1): libsepol2
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): libsqlite3-0
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, SMAIL-GPL** (1): debianutils
- **GPL-2.0-only, GPL-2.0-or-later, MPL-2.0** (1): ca-certificates
- **GPL-2.0-only, GPL-2.0-or-later, public-domain-s-s-d** (1): dpkg
- **GPL-2.0-or-later** (1): base-files
- **GPL-3.0-only, GPL-3.0-or-later** (1): grep
- **GPL-3.0-only, MIT** (1): libicu74
- **GPL-3.0-or-later** (1): ubuntu-keyring
- **HPND-sell-variant** (1): libxshmfence1
- **ICU, LicenseRef-Public-Domain** (1): tzdata
- **ISC, MIT-1** (1): libxml2
- **LGPL-2.1-only** (1): libseccomp2
- **LGPL-2.1-only, LGPL-2.1-or-later** (1): libnpth0t64
- **LicenseRef-Public-Domain** (1): media-types
- **Zlib** (1): zlib1g
- **all-permissive, BSD-2-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libnghttp2-14

### llm-service-spark: Go-Module

- **MIT** (36): github.com/agnivade/levenshtein, github.com/aymanbagabas/go-osc52/v2, github.com/buger/jsonparser, github.com/charmbracelet/bubbletea, github.com/charmbracelet/colorprofile, github.com/charmbracelet/lipgloss, github.com/charmbracelet/x/ansi, github.com/charmbracelet/x/cellbuf, github.com/charmbracelet/x/term, github.com/chewxy/hm, github.com/d4l3k/go-bfloat16, github.com/gabriel-vasile/mimetype, github.com/gin-contrib/cors, github.com/gin-contrib/sse, github.com/gin-gonic/gin, github.com/go-playground/locales, github.com/go-playground/universal-translator, github.com/go-playground/validator/v10, github.com/leodido/go-urn, github.com/lucasb-eyer/go-colorful, github.com/mailru/easyjson, github.com/mattn/go-isatty, github.com/mattn/go-runewidth, github.com/mattn/go-sqlite3, github.com/muesli/ansi, github.com/muesli/cancelreader, github.com/muesli/termenv, github.com/olekukonko/tablewriter, github.com/ollama/ollama, github.com/pelletier/go-toml/v2, github.com/rivo/uniseg, github.com/ugorji/go/codec, github.com/x448/float16, github.com/xo/terminfo, gorgonia.org/vecf32, gorgonia.org/vecf64
- **BSD-3-Clause** (19): github.com/bahlo/generic-list-go, github.com/gogo/protobuf, github.com/golang/protobuf, github.com/google/uuid, github.com/spf13/pflag, go4.org/unsafe/assume-no-moving-gc, golang.org/x/crypto, golang.org/x/exp, golang.org/x/image, golang.org/x/mod, golang.org/x/net, golang.org/x/sync, golang.org/x/sys, golang.org/x/term, golang.org/x/text, golang.org/x/xerrors, gonum.org/v1/gonum, google.golang.org/protobuf, stdlib
- **Apache-2.0** (5): github.com/containerd/console, github.com/google/flatbuffers, github.com/pdevine/tensor, github.com/spf13/cobra, github.com/wk8/go-ordered-map/v2
- **BSD-2-Clause** (5): github.com/chewxy/math32, github.com/nlpodyssey/gopickle, github.com/pkg/browser, github.com/pkg/errors, github.com/xtgo/set
- **Apache-2.0 AND BSD-2-Clause AND BSD-3-Clause AND BSL-1.0 AND CC-BY-3.0 AND CC0-1.0 AND HPND AND MIT AND NCSA AND OpenSSL AND Zlib** (1): github.com/apache/arrow/go/arrow
- **Apache-2.0 AND BSD-3-Clause AND MIT** (1): github.com/klauspost/compress
- **Apache-2.0 AND MIT** (1): gopkg.in/yaml.v3
- **BSD-2-Clause AND ISC** (1): github.com/emirpasic/gods/v2

### llm-service-spark: Python

- **BSD-3-Clause** (8): click, flask, idna, itsdangerous, jinja2, markupsafe, psutil, werkzeug
- **MIT** (5): blinker, charset-normalizer, flask-cors, pip, urllib3
- **Apache-2.0** (1): requests
- **MPL-2.0** (1): certifi

## Abbild metrics-collector

Basis: `python:3.11.12-slim`

### metrics-collector: Programme ohne Paket

- **MIT** (8): cli, cli-32, cli-64, cli-arm64, gui, gui-32, gui-64, gui-arm64
- **PSF-2.0** (2): python, Simple Launcher

### metrics-collector: Debian- und Ubuntu-Pakete

- **GPL-3.0-or-later WITH GCC-exception-3.1** (16): cpp-12, gcc-12, gcc-12-base, libasan8, libatomic1, libcc1-0, libgcc-12-dev, libgcc-s1, libgomp1, libhwasan0, libitm1, liblsan0, libquadmath0, libstdc++6, libtsan2, libubsan1
- **PSF-2.0** (14): libpython3-dev, libpython3-stdlib, libpython3.11, libpython3.11-dev, libpython3.11-minimal, libpython3.11-stdlib, python3, python3-dev, python3-distutils, python3-lib2to3, python3-minimal, python3.11, python3.11-dev, python3.11-minimal
- **LGPL-2.1-or-later** (13): libc-bin, libc-dev-bin, libc6, libc6-dev, libcrypt-dev, libcrypt1, libgcrypt20, libgnutls30, librtmp1, libselinux1, libsemanage-common, libsemanage2, libtasn1-6
- **MIT** (10): libbrotli1, libexpat1, libexpat1-dev, libgssapi-krb5-2, libjansson4, libjs-jquery, libjson-c5, libk5crypto3, libkrb5-3, libkrb5support0
- **BSD-3-Clause, BSD-4-Clause, BSLA, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (9): bsdutils, libblkid1, libmount1, libsmartcols1, libuuid1, mount, util-linux, util-linux-extra, uuid-runtime
- **GPL-3.0-or-later** (9): binutils, binutils-aarch64-linux-gnu, binutils-common, binutils-x86-64-linux-gnu, debian-archive-keyring, libbinutils, libctf-nobfd0, libctf0, libgprofng0
- **Apache-2.0, BSD-3-Clause, GPL, GPL-2.0-only, GPL-2.0-or-later, ISC, Kazlib, Latex2e, LGPL-2.0-only** (5): e2fsprogs, libcom-err2, libext2fs2, libss2, logsave
- **BSD-3-Clause, MIT, X11** (4): libncursesw6, libtinfo6, ncurses-base, ncurses-bin
- **Beerware, BSD-3-Clause, BSD-tcp_wrappers, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LicenseRef-Public-Domain** (4): libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g
- **BSD-3-Clause, GPL-2.0-only, LGPL-2.1-only** (3): libtirpc-common, libtirpc-dev, libtirpc3
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (2): libssl3, openssl
- **BSD-2-Clause, BSD-2.2-clause, BSD-3-Clause, BSD-3-clause-JANET, BSD-3-clause-PADL, BSD-4-Clause, BSD-4-clause-KTH, BSD-4-Clause-UC, FSFULLR, GPL-3.0-only, GPL-3.0-or-later, IBM-as-is, MIT-CMU, MIT-Export, MIT-OpenVision, OpenLDAP, OpenSSL, RSA-MD, SSLeay** (2): libsasl2-2, libsasl2-modules-db
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): libdebconfclient0, liblz4-1
- **BSD-3-Clause, BSD-4-Clause-UC, curl, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, ISC, OLDAP-2.8, X11** (2): curl, libcurl4
- **BSD-3-Clause, GPL-1.0-only, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (2): login, passwd
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2+-libtool-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (2): libnsl-dev, libnsl2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): init-system-helpers, libcap2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): apt, libapt-pkg6.0
- **BSD-4-Clause, GPL-2.0-or-later** (2): cpp, gcc
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (2): libsystemd0, libudev1
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6, libnettle8
- **GFDL, GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC-no-attribution** (2): libreadline8, readline-common
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only** (2): hostname, netbase
- **GPL-2.0-only, GPL-2.0-or-later** (2): adduser, usr-is-merged
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (2): libgmp10, tar
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **LGPL-3.0-or-later** (2): libmpc3, libmpfr6
- **LicenseRef-Public-Domain** (2): media-types, tzdata
- **Zlib** (2): zlib1g, zlib1g-dev
- **AFL-2.1, autoconf-archive-permissive, BSD-3-Clause, BSD-3-clause-generic, FSF-unlimited-permission, g10-permissive, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, MIT, Tcl-BSDish** (1): libdbus-1-3
- **Apache-2.0, BSD-3-Clause, ISC, ISC+IBM, LGPL-2.1-only, LGPL-2.1-or-later, permissive-like-automake-output, same-as-rest-of-p11kit** (1): libp11-kit0
- **Apache-2.0, CC0, GPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, MIT** (1): libnvme1
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, HSIEH-BSD, HSIEH-DERIVATIVE, LGPL-2.1-only, MIT, REGCOMP, RRA-KEEP-THIS-NOTICE, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (1): perl-base
- **Artistic, BSD-3-Clause, BSD-3-clause-fjord, GPL, GPL-3.0-only, MIT-old, MS-PL, Sleepycat, TCL-like, X11, Zlib** (1): libdb5.3
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (1): liblzma5
- **BSD-2-Clause** (1): debconf
- **BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Cambridge, LicenseRef-Public-Domain, X11** (1): libpcre2-8-0
- **BSD-2-Clause, BSD-3-Clause, MIT** (1): libjs-sphinxdoc
- **BSD-2-Clause, CRYPTOGAMS, GPL-2+-or-X11, GPL-2.0-only, LGPL-2.1-only, Unicode-data, Xen-interface** (1): linux-libc-dev
- **BSD-2-Clause, Expat-like, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): smartmontools
- **BSD-2-Clause, GPL-2.0-only** (1): libxxhash0
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, public-domain-s-s-d** (1): dpkg
- **BSD-2-Clause-Views, LGPL-2.0-or-later, LGPL-2.1-or-later, MIT** (1): libisl23
- **BSD-3-Clause** (1): libssh2-1
- **BSD-3-Clause, CC0-1.0, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (1): gpgv
- **BSD-3-Clause, FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3+, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): findutils
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (1): rpcsvc-proto
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): dash
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libjs-underscore
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-4-Clause-UC, BSL-1.0, GFDL-1.3-only, GFDL-NIV-1.3+, GPL-3.0-only, GPL-3.0-or-later, ISC, pcre, X11** (1): sed
- **BSD-4-Clause-UC, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-3.0-only, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-4-Clause-UC, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, Latex2e, MIT-like, permissive** (1): bash
- **BSD-variant, GPL-2.0-only** (1): libbz2-1.0
- **Beerware, BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Aaron-D-Gifford, ISC, public-domain-md4, public-domain-md5, public-domain-sha1** (1): libmd0
- **Beerware, BSD-3-Clause, BSD-3-clause-California, BSD-3-clause-variant, BSD-4-clause-California, Expat-ISC, Expat-UNM, F5, FSF-unlimited, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, JCG, LicenseRef-Public-Domain, MIT, MIT-XC, NeoSoft-permissive, OpenLDAP-2.8, UMich** (1): libldap-2.5-0
- **CC-BY-3.0, GPL-2.0-only, X11** (1): mawk
- **Chromium, gnulib, MIT** (1): libpsl5
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): diffutils
- **FreeSoftware, GFDL-1.2-only, GFDL-1.2-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libunistring2
- **GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later** (1): libgdbm6
- **GPL, GPL-2.0-or-later, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, MPL-1.1, X11** (1): libffi8
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only** (1): sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later** (1): libcap-ng0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (1): libkeyutils1
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): nvme-cli
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, Zlib** (1): libsepol2
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): libsqlite3-0
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, SMAIL-GPL** (1): debianutils
- **GPL-2.0-only, GPL-2.0-or-later, MPL-2.0** (1): ca-certificates
- **GPL-2.0-only, LicenseRef-Public-Domain** (1): base-passwd
- **GPL-2.0-or-later** (1): base-files
- **GPL-3.0-only, GPL-3.0-or-later** (1): grep
- **LGPL-2.1-only** (1): libseccomp2
- **all-permissive, BSD-2-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libnghttp2-14

### metrics-collector: Python

- **Apache-2.0** (5): aiosignal, frozenlist, multidict, propcache, yarl
- **BSD-3-Clause** (4): idna, psutil, pynvml, python-dotenv
- **MIT** (4): attrs, pip, setuptools, wheel
- **PSF-2.0** (2): aiohappyeyeballs, typing-extensions
- **Apache-2.0 AND MIT** (1): aiohttp
- **LGPL-3.0-or-later** (1): psycopg2-binary

## Abbild opencloud

Basis: `opencloudeu/opencloud-rolling:8.0.1`

### opencloud: Alpine-Pakete

- **MIT** (24): alpine-keys, alpine-release, brotli-libs, c-ares, cgif, fontconfig, harfbuzz, lcms2, libdeflate, libeconf, libexpat, libffi, libpsl, libraqm, libxau, libxcb, libxdmcp, libxext, libxft, libxml2, libxrender, musl, nghttp2-libs, pixman
- **LGPL-2.1-or-later** (14): attr, bubblewrap, fribidi, gdk-pixbuf, glib, libattr, libblkid, libintl, libmount, librsvg, libseccomp, pango, vips, vips-magick
- **BSD-3-Clause** (11): imath, libbsd, libsharpyuv, libwebp, libwebpdemux, libwebpmux, openexr-libiex, openexr-libilmthread, openexr-libopenexr, openexr-libopenexrcore, pcre2
- **GPL-2.0-only** (10): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, busybox-binsh, inotify-tools, inotify-tools-libs, libapk, scanelf, ssl_client
- **ImageMagick** (9): imagemagick, imagemagick-jp2, imagemagick-jpeg, imagemagick-libs, imagemagick-openexr, imagemagick-pango, imagemagick-svg, imagemagick-tiff, imagemagick-webp
- **GPL-2.0-or-later** (4): fftw-double-libs, musl-obstack, shared-mime-info, tree
- **GPL-3.0-or-later** (4): bash, libimagequant, patch, readline
- **Apache-2.0** (3): libcrypto3, libhwy, libssl3
- **GPL-2.0-or-later AND LGPL-2.1-or-later** (3): libgcc, libgomp, libstdc++
- **MPL-2.0 OR LGPL-2.0-or-later** (3): glycin-image-rs, glycin-svg, libglycin
- **X11** (3): libncursesw, libx11, ncurses-terminfo-base
- **BSD-2-Clause** (2): libdav1d, openjpeg
- **GPL-2.0-or-later OR LGPL-3.0-or-later** (2): libidn2, libunistring
- **ISC** (2): libucontext, pkgconf
- **LGPL-2.1-or-later OR MPL-1.1** (2): cairo, graphite2
- **MPL-2.0 AND MIT** (2): ca-certificates, ca-certificates-bundle
- **curl** (2): curl, libcurl
- **0BSD AND LicenseRef-Public-Domain AND LGPL-2.1-or-later AND GPL-2.0-or-later** (1): xz-libs
- **BSD-2-Clause AND BSD-3-Clause AND LicenseRef-Public-Domain** (1): libarchive
- **BSD-2-Clause AND GPL-2.0-or-later** (1): lz4-libs
- **BSD-3-Clause AND BSD-2-Clause AND ISC AND Beerware AND LicenseRef-Public-Domain** (1): libmd
- **BSD-3-Clause AND IJG AND Zlib** (1): libjpeg-turbo
- **BSD-3-Clause OR GPL-2.0-only** (1): libcap2
- **BSD-3-Clause OR GPL-2.0-or-later** (1): zstd-libs
- **CFITSIO** (1): cfitsio
- **FTL OR GPL-2.0-or-later** (1): freetype
- **LGPL-2.0-or-later** (1): libexif
- **LGPL-2.0-or-later AND GPL-2.0-or-later** (1): libltdl
- **LGPL-2.1-or-later AND GPL-2.0-or-later** (1): acl-libs
- **Libpng** (1): libpng
- **LicenseRef-Public-Domain AND MIT** (1): mailcap
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **NCSA** (1): gcompat
- **Zlib** (1): zlib
- **bzip2-1.0.6** (1): libbz2
- **libtiff** (1): tiff

### opencloud: Go-Module

- **MIT** (135): github.com/agnivade/levenshtein, github.com/alexedwards/argon2id, github.com/antithesishq/antithesis-sdk-go, github.com/armon/go-radix, github.com/asaskevich/govalidator, github.com/Azure/go-ntlmssp, github.com/beorn7/perks, github.com/bitly/go-simplejson, github.com/blevesearch/go-porterstemmer, github.com/blevesearch/gtreap, github.com/bluele/gcache, github.com/bombsimon/logrusr/v3, github.com/BurntSushi/toml, github.com/cenkalti/backoff, github.com/cenkalti/backoff/v5, github.com/cespare/xxhash/v2, github.com/cevaris/ordered_map, github.com/CiscoM31/godata, github.com/clipperhouse/displaywidth, github.com/clipperhouse/uax29/v2, github.com/cpuguy83/go-md2man/v2, github.com/davidbyttow/govips/v2, github.com/deckarep/golang-set, github.com/desertbit/timer, github.com/dgryski/go-rendezvous, github.com/dlclark/regexp2, github.com/dustin/go-humanize, github.com/dutchcoders/go-clamd, github.com/emvi/iso-639-1, github.com/fatih/color, github.com/felixge/httpsnoop, github.com/gabriel-vasile/mimetype, github.com/ggwhite/go-masker, github.com/go-acme/lego/v4, github.com/go-asn1-ber/asn1-ber, github.com/go-chi/chi/v5, github.com/go-chi/render, github.com/go-kit/log, github.com/go-ldap/ldap/v3, github.com/go-ldap/ldif, github.com/go-logfmt/logfmt, github.com/go-playground/locales, github.com/go-playground/universal-translator, github.com/go-playground/validator/v10, github.com/go-resty/resty/v2, github.com/go-viper/mapstructure/v2, github.com/gobwas/glob, github.com/gobwas/httphead, github.com/gobwas/pool, github.com/gobwas/ws, github.com/goccy/go-yaml, github.com/golang-jwt/jwt/v4, github.com/golang-jwt/jwt/v5, github.com/gookit/config/v2, github.com/gookit/goutil, github.com/hashicorp/go-hclog, github.com/huandu/xstrings, github.com/iancoleman/strcase, github.com/invopop/validation, github.com/jbenet/go-context, github.com/jellydator/ttlcache/v2, github.com/jellydator/ttlcache/v3, github.com/jinzhu/now, github.com/json-iterator/go, github.com/juliangruber/go-intersect, github.com/justinas/alice, github.com/kevinburke/ssh_config, github.com/KimMachineGun/automemlimit, github.com/klauspost/cpuid/v2, github.com/leodido/go-urn, github.com/lestrrat-go/blackmagic, github.com/lestrrat-go/dsig, github.com/lestrrat-go/httpcc, github.com/lestrrat-go/httprc/v3, github.com/lestrrat-go/jwx/v3, github.com/lestrrat-go/option/v2, github.com/longsleep/rndm, github.com/Masterminds/semver, github.com/Masterminds/sprig, github.com/mattn/go-colorable, github.com/mattn/go-isatty, github.com/mattn/go-runewidth, github.com/mattn/go-sqlite3, github.com/mileusna/useragent, github.com/mitchellh/copystructure, github.com/mitchellh/reflectwalk, github.com/mohae/deepcopy, github.com/nxadm/tail, github.com/olekukonko/cat, github.com/olekukonko/errors, github.com/olekukonko/ll, github.com/olekukonko/tablewriter, github.com/opencloud-eu/secure, github.com/orcaman/concurrent-map, github.com/pablodz/inotifywaitgo, github.com/patrickmn/go-cache, github.com/pelletier/go-toml/v2, github.com/philhofer/fwd, github.com/rs/cors, github.com/rs/xid, github.com/rs/zerolog, github.com/sagikazarmark/locafero, github.com/samber/lo, github.com/samber/slog-common, github.com/samber/slog-zerolog/v2, github.com/segmentio/kafka-go, github.com/segmentio/ksuid, github.com/sergi/go-diff, github.com/sethvargo/go-diceware, github.com/sethvargo/go-password, github.com/shamaton/msgpack/v2, github.com/sirupsen/logrus, github.com/sourcegraph/conc, github.com/spacewander/go-suffix-tree, github.com/spf13/cast, github.com/spf13/viper, github.com/subosito/gotenv, github.com/tchap/go-patricia/v2, github.com/thejerf/suture/v4, github.com/tidwall/gjson, github.com/tidwall/match, github.com/tidwall/pretty, github.com/tinylib/msgp, github.com/toorop/go-dkim, github.com/trustelem/zxcvbn, github.com/tus/tusd/v2, github.com/urfave/cli/v2, github.com/valyala/fastjson, github.com/xhit/go-simple-mail/v2, github.com/xrash/smetrics, go.etcd.io/bbolt, go.uber.org/multierr, go.uber.org/zap, gopkg.in/cenkalti/backoff.v1, stash.kopano.io/kgol/rndm
- **Apache-2.0** (96): contrib.go.opencensus.io/exporter/prometheus, github.com/blevesearch/bleve/v2, github.com/blevesearch/bleve_index_api, github.com/blevesearch/geo, github.com/blevesearch/scorch_segment_api/v2, github.com/blevesearch/segment, github.com/blevesearch/upsidedown_store_api, github.com/blevesearch/vellum, github.com/blevesearch/zapx/v11, github.com/blevesearch/zapx/v12, github.com/blevesearch/zapx/v13, github.com/blevesearch/zapx/v14, github.com/blevesearch/zapx/v15, github.com/blevesearch/zapx/v16, github.com/blevesearch/zapx/v17, github.com/butonic/go-micro/v4, github.com/coreos/go-oidc/v3, github.com/coreos/go-semver, github.com/coreos/go-systemd/v22, github.com/cornelk/hashmap, github.com/cs3org/go-cs3apis, github.com/go-git/go-billy/v5, github.com/go-git/go-git/v5, github.com/go-logr/logr, github.com/go-logr/stdr, github.com/go-micro/plugins/v4/client/grpc, github.com/go-micro/plugins/v4/events/natsjs, github.com/go-micro/plugins/v4/logger/zerolog, github.com/go-micro/plugins/v4/registry/memory, github.com/go-micro/plugins/v4/server/grpc, github.com/go-micro/plugins/v4/server/http, github.com/go-micro/plugins/v4/store/nats-js, github.com/go-micro/plugins/v4/store/redis, github.com/go-micro/plugins/v4/wrapper/monitoring/prometheus, github.com/go-micro/plugins/v4/wrapper/trace/opentelemetry, github.com/golang/groupcache, github.com/google/go-tika, github.com/google/renameio/v2, github.com/grpc-ecosystem/go-grpc-middleware, github.com/jonboulle/clockwork, github.com/libregraph/lico, github.com/libregraph/oidc-go, github.com/Masterminds/goutils, github.com/mattermost/xml-roundtrip-validator, github.com/MicahParks/keyfunc/v2, github.com/minio/crc64nvme, github.com/minio/highwayhash, github.com/minio/md5-simd, github.com/minio/minio-go/v7, github.com/modern-go/concurrent, github.com/modern-go/reflect2, github.com/mschoch/smat, github.com/nats-io/jwt/v2, github.com/nats-io/nats.go, github.com/nats-io/nkeys, github.com/nats-io/nuid, github.com/Nerzal/gocloak/v13, github.com/oklog/run, github.com/opencloud-eu/go-micro-plugins/v4/store/nats-js-kv, github.com/opencloud-eu/icap-client, github.com/opencloud-eu/libre-graph-api-go, github.com/opencloud-eu/opencloud, github.com/opencloud-eu/reva/v2, github.com/opensearch-project/opensearch-go/v4, github.com/opentracing/opentracing-go, github.com/oxtoacart/bpool, github.com/pjbgf/sha1cd, github.com/pquerna/cachecontrol, github.com/prometheus/client_model, github.com/prometheus/common, github.com/prometheus/procfs, github.com/prometheus/statsd_exporter, github.com/riandyrn/otelchi, github.com/russellhaering/goxmldsig, github.com/sercand/kuberesolver/v5, github.com/skeema/knownhosts, github.com/spf13/afero, github.com/spf13/cobra, github.com/wk8/go-ordered-map, github.com/xanzy/ssh-agent, github.com/xeipuuv/gojsonpointer, github.com/xeipuuv/gojsonreference, github.com/yashtewari/glob-intersection, go.etcd.io/etcd/api/v3, go.etcd.io/etcd/client/pkg/v3, go.etcd.io/etcd/client/v3, go.opencensus.io, go.opentelemetry.io/auto/sdk, go.opentelemetry.io/proto/otlp, go.yaml.in/yaml/v2, google.golang.org/genproto, google.golang.org/genproto/googleapis/api, google.golang.org/genproto/googleapis/rpc, google.golang.org/grpc, gopkg.in/ini.v1, gopkg.in/yaml.v2
- **BSD-3-Clause** (47): dario.cat/mergo, filippo.io/edwards25519, github.com/ajg/form, github.com/bits-and-blooms/bitset, github.com/blevesearch/mmap-go, github.com/blevesearch/snowballstem, github.com/cloudflare/circl, github.com/egirna/icap, github.com/evanphx/json-patch/v5, github.com/fsnotify/fsnotify, github.com/gdexlab/go-render, github.com/go-git/gcfg, github.com/gofrs/flock, github.com/gogo/protobuf, github.com/golang/protobuf, github.com/golang/snappy, github.com/google/go-querystring, github.com/google/uuid, github.com/gorilla/mux, github.com/gorilla/schema, github.com/grpc-ecosystem/grpc-gateway/v2, github.com/imdario/mergo, github.com/klauspost/crc32, github.com/kobergj/gowebdav, github.com/kovidgoyal/go-parallel, github.com/kovidgoyal/go-shm, github.com/longsleep/go-metrics, github.com/miekg/dns, github.com/munnerz/goautoneg, github.com/pbnjay/memory, github.com/pierrec/lz4/v4, github.com/ProtonMail/go-crypto, github.com/rogpeppe/go-internal, github.com/spf13/pflag, golang.org/x/crypto, golang.org/x/exp, golang.org/x/image, golang.org/x/net, golang.org/x/oauth2, golang.org/x/sync, golang.org/x/sys, golang.org/x/term, golang.org/x/text, golang.org/x/time, google.golang.org/protobuf, gopkg.in/tomb.v1, stdlib
- **Apache-2.0 AND BSD-3-Clause** (17): github.com/go-jose/go-jose/v3, github.com/go-jose/go-jose/v4, github.com/libregraph/idm, github.com/nats-io/nats-server/v2, github.com/open-policy-agent/opa, github.com/prometheus/client_golang, github.com/RoaringBitmap/roaring/v2, go.opentelemetry.io/contrib/instrumentation/google.golang.org/grpc/otelgrpc, go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp, go.opentelemetry.io/contrib/zpages, go.opentelemetry.io/otel, go.opentelemetry.io/otel/exporters/otlp/otlptrace, go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc, go.opentelemetry.io/otel/exporters/stdout/stdouttrace, go.opentelemetry.io/otel/metric, go.opentelemetry.io/otel/sdk, go.opentelemetry.io/otel/trace
- **BSD-2-Clause** (16): github.com/bbalet/stopwords, github.com/beevik/etree, github.com/crewjam/httperr, github.com/crewjam/saml, github.com/dhowden/tag, github.com/go-redis/redis/v8, github.com/gorilla/handlers, github.com/mendsley/gojwk, github.com/pkg/errors, github.com/pkg/xattr, github.com/russross/blackfriday/v2, github.com/rwcarlsen/goexif, github.com/vmihailenco/msgpack/v5, github.com/vmihailenco/tagparser/v2, github.com/zeebo/xxh3, gopkg.in/warnings.v0
- **MPL-2.0** (5): github.com/go-sql-driver/mysql, github.com/hashicorp/go-plugin, github.com/hashicorp/golang-lru/v2, github.com/hashicorp/yamux, github.com/r3labs/sse/v2
- **BSD-3-Clause AND MIT** (3): github.com/kovidgoyal/imaging, github.com/leonelquinteros/gotext, github.com/vektah/gqlparser/v2
- **Apache-2.0 AND BSD-3-Clause AND MIT** (2): github.com/klauspost/compress, sigs.k8s.io/yaml
- **Apache-2.0 AND MIT** (2): go.yaml.in/yaml/v3, gopkg.in/yaml.v3
- **BSD-2-Clause AND ISC** (1): github.com/emirpasic/gods
- **BSD-2-Clause-Views** (1): github.com/rcrowley/go-metrics
- **BSD-3-Clause AND MPL-2.0** (1): github.com/cyphar/filepath-securejoin

### opencloud: Rust

- **(Apache-2.0 OR MIT)** (13): arrayvec, bitflags, cfg-if, crossbeam-deque, crossbeam-epoch, crossbeam-utils, either, libc, once_cell, rayon, rayon-core, scopeguard, thread_local
- **GPL-3.0-or-later** (2): imagequant, imagequant-sys
- **MIT** (2): memoffset, rgb
- **(Apache-2.0 OR MIT OR Zlib)** (1): bytemuck

## Abbild postgres

Basis: `postgres:16-alpine`

### postgres: Alpine-Pakete

- **GPL-2.0-only** (8): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, busybox-binsh, libapk, scanelf, ssl_client
- **MIT** (8): alpine-keys, alpine-release, krb5-conf, krb5-libs, libffi, libverto, libxml2, musl
- **Apache-2.0** (4): libcrypto3, libssl3, llvm21-libs, llvm22-libs
- **BSD-3-Clause** (3): libedit, libuuid, nss_wrapper
- **GPL-3.0-or-later** (3): bash, gdbm, readline
- **X11** (3): libncursesw, libxslt, ncurses-terminfo-base
- **BSD-3-Clause OR GPL-2.0-or-later** (2): zstd, zstd-libs
- **GPL-2.0-or-later AND LGPL-2.1-or-later** (2): libgcc, libstdc++
- **ICU** (2): icu-data-full, icu-libs
- **0BSD AND LicenseRef-Public-Domain AND LGPL-2.1-or-later AND GPL-2.0-or-later** (1): xz-libs
- **BSD-2-Clause AND GPL-2.0-or-later** (1): lz4-libs
- **BSD-3-Clause-Attribution AND BSD-4-Clause** (1): libsasl
- **GPL-2.0-or-later AND LGPL-2.0-or-later** (1): keyutils-libs
- **GPL-2.0-or-later AND LGPL-2.0-or-later AND BSD-3-Clause AND MIT** (1): libcom_err
- **LicenseRef-Public-Domain** (1): tzdata
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **MPL-2.0 AND MIT** (1): ca-certificates-bundle
- **OLDAP-2.8** (1): libldap
- **Zlib** (1): zlib

### postgres: Programme ohne Paket

- **PostgreSQL** (1): postgresql

### postgres: Go-Module

- **Apache-2.0** (2): github.com/moby/sys/user, github.com/tianon/gosu
- **BSD-3-Clause** (2): golang.org/x/sys, stdlib

## Abbild self-healing-agent

Basis: `python:3.11.12-slim`

### self-healing-agent: Programme ohne Paket

- **MIT** (8): cli, cli-32, cli-64, cli-arm64, gui, gui-32, gui-64, gui-arm64
- **PSF-2.0** (2): python, Simple Launcher

### self-healing-agent: Debian- und Ubuntu-Pakete

- **GPL-3.0-or-later WITH GCC-exception-3.1** (16): cpp-12, gcc-12, gcc-12-base, libasan8, libatomic1, libcc1-0, libgcc-12-dev, libgcc-s1, libgomp1, libhwasan0, libitm1, liblsan0, libquadmath0, libstdc++6, libtsan2, libubsan1
- **PSF-2.0** (14): libpython3-dev, libpython3-stdlib, libpython3.11, libpython3.11-dev, libpython3.11-minimal, libpython3.11-stdlib, python3, python3-dev, python3-distutils, python3-lib2to3, python3-minimal, python3.11, python3.11-dev, python3.11-minimal
- **LGPL-2.1-or-later** (13): libc-bin, libc-dev-bin, libc6, libc6-dev, libcrypt-dev, libcrypt1, libgcrypt20, libgnutls30, librtmp1, libselinux1, libsemanage-common, libsemanage2, libtasn1-6
- **MIT** (10): libbrotli1, libexpat1, libexpat1-dev, libgssapi-krb5-2, libjansson4, libjs-jquery, libk5crypto3, libkrb5-3, libkrb5support0, tini
- **GPL-3.0-or-later** (9): binutils, binutils-aarch64-linux-gnu, binutils-common, binutils-x86-64-linux-gnu, debian-archive-keyring, libbinutils, libctf-nobfd0, libctf0, libgprofng0
- **BSD-3-Clause, BSD-4-Clause, BSLA, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (8): bsdutils, libblkid1, libmount1, libsmartcols1, libuuid1, mount, util-linux, util-linux-extra
- **Apache-2.0, BSD-3-Clause, GPL, GPL-2.0-only, GPL-2.0-or-later, ISC, Kazlib, Latex2e, LGPL-2.0-only** (5): e2fsprogs, libcom-err2, libext2fs2, libss2, logsave
- **GPL-2.0-only, GPL-2.0-or-later** (5): adduser, libnetfilter-conntrack3, libnfnetlink0, libnftnl11, usr-is-merged
- **Artistic, custom, GPL-2.0-only, GPL-2.0-or-later** (4): iptables, libip4tc2, libip6tc2, libxtables12
- **BSD-3-Clause, MIT, X11** (4): libncursesw6, libtinfo6, ncurses-base, ncurses-bin
- **Beerware, BSD-3-Clause, BSD-tcp_wrappers, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LicenseRef-Public-Domain** (4): libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g
- **BSD-3-Clause, GPL-2.0-only, LGPL-2.1-only** (3): libtirpc-common, libtirpc-dev, libtirpc3
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (3): libsystemd0, libudev1, udev
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (2): libssl3, openssl
- **BSD-2-Clause, BSD-2.2-clause, BSD-3-Clause, BSD-3-clause-JANET, BSD-3-clause-PADL, BSD-4-Clause, BSD-4-clause-KTH, BSD-4-Clause-UC, FSFULLR, GPL-3.0-only, GPL-3.0-or-later, IBM-as-is, MIT-CMU, MIT-Export, MIT-OpenVision, OpenLDAP, OpenSSL, RSA-MD, SSLeay** (2): libsasl2-2, libsasl2-modules-db
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): libdebconfclient0, liblz4-1
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.1-only** (2): dmsetup, libdevmapper1.02.1
- **BSD-3-Clause, BSD-4-Clause-UC, curl, FSFULLR, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, ISC, OLDAP-2.8, X11** (2): curl, libcurl4
- **BSD-3-Clause, GPL-1.0-only, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (2): login, passwd
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2+-libtool-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (2): libnsl-dev, libnsl2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): init-system-helpers, libcap2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): apt, libapt-pkg6.0
- **BSD-4-Clause, GPL-2.0-or-later** (2): cpp, gcc
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6, libnettle8
- **GFDL, GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC-no-attribution** (2): libreadline8, readline-common
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only** (2): hostname, netbase
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (2): libgmp10, tar
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (2): libproc2-0, procps
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **LGPL-3.0-or-later** (2): libmpc3, libmpfr6
- **LicenseRef-Public-Domain** (2): media-types, tzdata
- **Zlib** (2): zlib1g, zlib1g-dev
- **Apache-2.0, BSD-2-Clause, CC-BY-SA-4.0, Go** (1): containerd
- **Apache-2.0, BSD-3-Clause, ISC, ISC+IBM, LGPL-2.1-only, LGPL-2.1-or-later, permissive-like-automake-output, same-as-rest-of-p11kit** (1): libp11-kit0
- **Apache-2.0, BSD-3-clause-Generic, BSD-3-clause-Google, GPL-2.0-only, MIT** (1): docker.io
- **Apache-2.0, GPL-3.0-only, GPL-3.0-or-later** (1): runc
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, HSIEH-BSD, HSIEH-DERIVATIVE, LGPL-2.1-only, MIT, REGCOMP, RRA-KEEP-THIS-NOTICE, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (1): perl-base
- **Artistic, BSD-3-Clause, BSD-3-clause-fjord, GPL, GPL-3.0-only, MIT-old, MS-PL, Sleepycat, TCL-like, X11, Zlib** (1): libdb5.3
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (1): liblzma5
- **BSD-2-Clause** (1): debconf
- **BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Cambridge, LicenseRef-Public-Domain, X11** (1): libpcre2-8-0
- **BSD-2-Clause, BSD-3-Clause, ISC, LicenseRef-Public-Domain, other, Zlib** (1): sudo
- **BSD-2-Clause, BSD-3-Clause, MIT** (1): libjs-sphinxdoc
- **BSD-2-Clause, CRYPTOGAMS, GPL-2+-or-X11, GPL-2.0-only, LGPL-2.1-only, Unicode-data, Xen-interface** (1): linux-libc-dev
- **BSD-2-Clause, GPL-2.0-only** (1): libxxhash0
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, public-domain-s-s-d** (1): dpkg
- **BSD-2-Clause-Views, LGPL-2.0-or-later, LGPL-2.1-or-later, MIT** (1): libisl23
- **BSD-3-Clause** (1): libssh2-1
- **BSD-3-Clause, CC0-1.0, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (1): gpgv
- **BSD-3-Clause, FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3+, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): findutils
- **BSD-3-Clause, GPL-2+-autoconf-exception, GPL-2.0-only, GPL-3+-autoconf-exception, GPL-3.0-only, MIT, permissive-autoconf-m4, permissive-autoconf-m4-no-warranty, permissive-configure, permissive-fsf, permissive-makefile-in** (1): rpcsvc-proto
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): dash
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libjs-underscore
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-4-Clause-UC, BSL-1.0, GFDL-1.3-only, GFDL-NIV-1.3+, GPL-3.0-only, GPL-3.0-or-later, ISC, pcre, X11** (1): sed
- **BSD-4-Clause-UC, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-3.0-only, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-4-Clause-UC, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, Latex2e, MIT-like, permissive** (1): bash
- **BSD-variant, GPL-2.0-only** (1): libbz2-1.0
- **Beerware, BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Aaron-D-Gifford, ISC, public-domain-md4, public-domain-md5, public-domain-sha1** (1): libmd0
- **Beerware, BSD-3-Clause, BSD-3-clause-California, BSD-3-clause-variant, BSD-4-clause-California, Expat-ISC, Expat-UNM, F5, FSF-unlimited, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, JCG, LicenseRef-Public-Domain, MIT, MIT-XC, NeoSoft-permissive, OpenLDAP-2.8, UMich** (1): libldap-2.5-0
- **CC-BY-3.0, GPL-2.0-only, X11** (1): mawk
- **Chromium, gnulib, MIT** (1): libpsl5
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): diffutils
- **FreeSoftware, GFDL-1.2-only, GFDL-1.2-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libunistring2
- **GFDL-NIV-1.3+, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later** (1): libgdbm6
- **GPL, GPL-2.0-or-later, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, MPL-1.1, X11** (1): libffi8
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only** (1): sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later** (1): libcap-ng0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (1): libkeyutils1
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only** (1): libmnl0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libkmod2
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, Zlib** (1): libsepol2
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): libsqlite3-0
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, SMAIL-GPL** (1): debianutils
- **GPL-2.0-only, GPL-2.0-or-later, MPL-2.0** (1): ca-certificates
- **GPL-2.0-only, LicenseRef-Public-Domain** (1): base-passwd
- **GPL-2.0-or-later** (1): base-files
- **GPL-3.0-only, GPL-3.0-or-later** (1): grep
- **LGPL-2.1-only** (1): libseccomp2
- **all-permissive, BSD-2-Clause, GPL-3.0-only, GPL-3.0-or-later, MIT** (1): libnghttp2-14

### self-healing-agent: Go-Module

- **Apache-2.0** (11): github.com/containerd/containerd/cmd/containerd, github.com/containerd/containerd/cmd/containerd-shim, github.com/containerd/containerd/cmd/containerd-shim-runc-v1, github.com/containerd/containerd/cmd/containerd-shim-runc-v2, github.com/containerd/containerd/cmd/ctr, github.com/docker/cli/cmd/docker, github.com/docker/docker/cmd/dockerd, github.com/docker/libnetwork/cmd/dnet, github.com/docker/libnetwork/cmd/ovrouter, github.com/docker/libnetwork/cmd/proxy, github.com/opencontainers/runc
- **BSD-3-Clause** (1): stdlib

### self-healing-agent: Python

- **MIT** (5): charset-normalizer, pip, setuptools, urllib3, wheel
- **BSD-3-Clause** (3): idna, psutil, python-dotenv
- **Apache-2.0** (2): docker, requests
- **LGPL-3.0-or-later** (1): psycopg2-binary
- **MPL-2.0** (1): certifi

## Abbild terminal

Basis: `debian:bookworm-slim`

### terminal: Debian- und Ubuntu-Pakete

- **LGPL-2.1-or-later** (9): libc-bin, libc6, libcrypt1, libgcrypt20, libgnutls30, libselinux1, libsemanage-common, libsemanage2, libtasn1-6
- **BSD-3-Clause, BSD-4-Clause, BSLA, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (8): bsdutils, libblkid1, libmount1, libsmartcols1, libuuid1, mount, util-linux, util-linux-extra
- **MIT** (6): libcbor0.8, libgssapi-krb5-2, libk5crypto3, libkrb5-3, libkrb5support0, tini
- **Apache-2.0, BSD-3-Clause, GPL, GPL-2.0-only, GPL-2.0-or-later, ISC, Kazlib, Latex2e, LGPL-2.0-only** (5): e2fsprogs, libcom-err2, libext2fs2, libss2, logsave
- **Beerware, BSD-3-Clause, BSD-tcp_wrappers, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LicenseRef-Public-Domain** (4): libpam-modules, libpam-modules-bin, libpam-runtime, libpam0g
- **BSD-3-Clause, MIT, X11** (3): libtinfo6, ncurses-base, ncurses-bin
- **GPL-3.0-or-later WITH GCC-exception-3.1** (3): gcc-12-base, libgcc-s1, libstdc++6
- **Apache-2.0, Artistic, GPL-1.0-only, GPL-1.0-or-later** (2): libssl3, openssl
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): libdebconfclient0, liblz4-1
- **BSD-3-Clause, GPL-1.0-only, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (2): login, passwd
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later** (2): init-system-helpers, libcap2
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, MIT** (2): apt, libapt-pkg6.0
- **CC0-1.0, GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LicenseRef-Public-Domain, MIT** (2): libsystemd0, libudev1
- **GAP, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-or-later, LGPL, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-3.0-or-later, LicenseRef-Public-Domain, MIT** (2): libhogweed6, libnettle8
- **GPL-1.0-only, GPL-2.0-only, LGPL-2.1-only** (2): libaudit-common, libaudit1
- **GPL-2.0-only, GPL-2.0-or-later** (2): adduser, usr-is-merged
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later** (2): libgmp10, tar
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-or-later, LGPL-2.1-only** (2): libacl1, libattr1
- **Apache-2.0, BSD-3-Clause, ISC, ISC+IBM, LGPL-2.1-only, LGPL-2.1-or-later, permissive-like-automake-output, same-as-rest-of-p11kit** (1): libp11-kit0
- **Artistic, Artistic-2.0, Artistic-dist, BSD-3-Clause, BSD-3-clause-GENERIC, BSD-3-clause-with-weird-numbering, BSD-4-clause-POWERDOG, BZIP, DONT-CHANGE-THE-GPL, GPL-1.0-only, GPL-1.0-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3+-WITH-BISON-EXCEPTION, HSIEH-BSD, HSIEH-DERIVATIVE, LGPL-2.1-only, MIT, REGCOMP, RRA-KEEP-THIS-NOTICE, SDBM-PUBLIC-DOMAIN, TEXT-TABS, Unicode, Zlib** (1): perl-base
- **Artistic, BSD-3-Clause, BSD-3-clause-fjord, GPL, GPL-3.0-only, MIT-old, MS-PL, Sleepycat, TCL-like, X11, Zlib** (1): libdb5.3
- **Autoconf, config-h, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.0-only, LGPL-2.1-only, LGPL-2.1-or-later, noderivs, PD, PD-debian, permissive-fsf, permissive-nowarranty, probably-PD** (1): liblzma5
- **BSD-2-Clause** (1): debconf
- **BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Cambridge, LicenseRef-Public-Domain, X11** (1): libpcre2-8-0
- **BSD-2-Clause, BSD-3-Clause, Expat-with-advertising-restriction, LicenseRef-Public-Domain, Mazieres-BSD-style, OpenSSH, Powell-BSD-style** (1): openssh-client
- **BSD-2-Clause, GPL-2.0-only** (1): libxxhash0
- **BSD-2-Clause, GPL-2.0-only, GPL-2.0-or-later, public-domain-s-s-d** (1): dpkg
- **BSD-2-Clause, ISC, LicenseRef-Public-Domain** (1): libfido2-1
- **BSD-3-Clause** (1): libedit2
- **BSD-3-Clause, CC0-1.0, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT, permissive, RFC-Reference, TinySCHEME** (1): gpgv
- **BSD-3-Clause, FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3+, GPL, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, ISC, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): findutils
- **BSD-3-Clause, GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain** (1): dash
- **BSD-3-Clause, GPL-2.0-only, MIT, Zlib** (1): libzstd1
- **BSD-3-Clause, g10-permissive, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later** (1): libgpg-error0
- **BSD-4-Clause-UC, BSL-1.0, GFDL-1.3-only, GFDL-NIV-1.3+, GPL-3.0-only, GPL-3.0-or-later, ISC, pcre, X11** (1): sed
- **BSD-4-Clause-UC, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-3.0-only, GPL-3.0-or-later, ISC** (1): coreutils
- **BSD-4-Clause-UC, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, Latex2e, MIT-like, permissive** (1): bash
- **BSD-variant, GPL-2.0-only** (1): libbz2-1.0
- **Beerware, BSD-2-Clause, BSD-2-clause-author, BSD-2-clause-verbatim, BSD-3-Clause, BSD-3-clause-author, BSD-3-clause-John-Birrell, BSD-3-clause-Regents, BSD-4-clause-Niels-Provos, ISC, ISC-Original, libutil-David-Nugent, LicenseRef-Public-Domain, MIT** (1): libbsd0
- **Beerware, BSD-2-Clause, BSD-3-Clause, BSD-3-clause-Aaron-D-Gifford, ISC, public-domain-md4, public-domain-md5, public-domain-sha1** (1): libmd0
- **CC-BY-3.0, GPL-2.0-only, X11** (1): mawk
- **FSF-manpages, GFDL-1.3+-no-invariant, GFDL-3, GPL-3.0-only, GPL-3.0-or-later** (1): gzip
- **FSFAP, FSFULLR, GFDL-1.3-only, GFDL-NIV-1.3, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later, LicenseRef-Public-Domain, X11** (1): diffutils
- **FreeSoftware, GFDL-1.2-only, GFDL-1.2-or-later, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, MIT** (1): libunistring2
- **GPL, GPL-2.0-or-later, GPL-3.0-or-later, LicenseRef-Public-Domain, MIT, MPL-1.1, X11** (1): libffi8
- **GPL-2.0-only** (1): hostname
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only** (1): sysvinit-utils
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later, LGPL-3.0-only, LGPL-3.0-or-later, Unicode** (1): libidn2-0
- **GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, LGPL-2.1-only, LGPL-2.1-or-later** (1): libcap-ng0
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.0-only, LGPL-2.0-or-later** (1): libkeyutils1
- **GPL-2.0-only, GPL-2.0-or-later, LGPL-2.1-only, LGPL-2.1-or-later, Zlib** (1): libsepol2
- **GPL-2.0-only, GPL-2.0-or-later, LicenseRef-Public-Domain, SMAIL-GPL** (1): debianutils
- **GPL-2.0-only, LicenseRef-Public-Domain** (1): base-passwd
- **GPL-2.0-or-later** (1): base-files
- **GPL-3.0-only, GPL-3.0-or-later** (1): grep
- **GPL-3.0-or-later** (1): debian-archive-keyring
- **LGPL-2.1-only** (1): libseccomp2
- **LicenseRef-Public-Domain** (1): tzdata
- **Zlib** (1): zlib1g

## Abbild traefik

Basis: `traefik:v2.11`

### traefik: Alpine-Pakete

- **GPL-2.0-only** (8): alpine-baselayout, alpine-baselayout-data, apk-tools, busybox, busybox-binsh, libapk, scanelf, ssl_client
- **MIT** (3): alpine-keys, alpine-release, musl
- **Apache-2.0** (2): libcrypto3, libssl3
- **MPL-2.0 AND MIT** (2): ca-certificates, ca-certificates-bundle
- **LicenseRef-Public-Domain** (1): tzdata
- **MIT AND BSD-2-Clause AND GPL-2.0-or-later** (1): musl-utils
- **Zlib** (1): zlib

### traefik: Programme ohne Paket

- **MIT** (1): traefik

### traefik: Go-Module

- **Apache-2.0** (178): cloud.google.com/go/auth, cloud.google.com/go/auth/oauth2adapt, cloud.google.com/go/compute/metadata, github.com/akamai/AkamaiOPEN-edgegrid-golang/v13, github.com/akamai/AkamaiOPEN-edgegrid-golang/v14, github.com/alibabacloud-go/alibabacloud-gateway-pop, github.com/alibabacloud-go/alibabacloud-gateway-spi, github.com/alibabacloud-go/darabonba-array, github.com/alibabacloud-go/darabonba-encode-util, github.com/alibabacloud-go/darabonba-map, github.com/alibabacloud-go/darabonba-openapi/v2, github.com/alibabacloud-go/darabonba-signature-util, github.com/alibabacloud-go/darabonba-string, github.com/alibabacloud-go/debug, github.com/alibabacloud-go/endpoint-util, github.com/alibabacloud-go/openapi-util, github.com/alibabacloud-go/tea, github.com/alibabacloud-go/tea-utils/v2, github.com/aliyun/credentials-go, github.com/aws/aws-sdk-go-v2/config, github.com/aws/aws-sdk-go-v2/credentials, github.com/aws/aws-sdk-go-v2/feature/ec2/imds, github.com/aws/aws-sdk-go-v2/internal/configsources, github.com/aws/aws-sdk-go-v2/internal/endpoints/v2, github.com/aws/aws-sdk-go-v2/internal/v4a, github.com/aws/aws-sdk-go-v2/service/ec2, github.com/aws/aws-sdk-go-v2/service/ecs, github.com/aws/aws-sdk-go-v2/service/internal/accept-encoding, github.com/aws/aws-sdk-go-v2/service/internal/presigned-url, github.com/aws/aws-sdk-go-v2/service/lightsail, github.com/aws/aws-sdk-go-v2/service/route53, github.com/aws/aws-sdk-go-v2/service/signin, github.com/aws/aws-sdk-go-v2/service/ssm, github.com/aws/aws-sdk-go-v2/service/sso, github.com/aws/aws-sdk-go-v2/service/ssooidc, github.com/aws/aws-sdk-go-v2/service/sts, github.com/baidubce/bce-sdk-go, github.com/containerd/errdefs, github.com/containerd/errdefs/pkg, github.com/containous/go-http-auth, github.com/containous/minheap, github.com/coreos/go-semver, github.com/coreos/go-systemd/v22, github.com/DataDog/datadog-agent/comp/core/tagger/origindetection, github.com/DataDog/datadog-agent/pkg/obfuscate, github.com/DataDog/datadog-agent/pkg/opentelemetry-mapping-go/otlp/attributes, github.com/DataDog/datadog-agent/pkg/proto, github.com/DataDog/datadog-agent/pkg/remoteconfig/state, github.com/DataDog/datadog-agent/pkg/trace, github.com/DataDog/datadog-agent/pkg/trace/log, github.com/DataDog/datadog-agent/pkg/trace/otel, github.com/DataDog/datadog-agent/pkg/trace/stats, github.com/DataDog/datadog-agent/pkg/trace/traceutil, github.com/DataDog/datadog-agent/pkg/util/log, github.com/DataDog/datadog-agent/pkg/util/scrubber, github.com/DataDog/datadog-agent/pkg/version, github.com/DataDog/go-libddwaf/v4, github.com/DataDog/go-runtime-metrics-internal, github.com/DataDog/sketches-go, github.com/deepmap/oapi-codegen, github.com/distribution/reference, github.com/docker/go-connections, github.com/docker/go-units, github.com/donovanhide/eventsource, github.com/elastic/go-sysinfo, github.com/exoscale/egoscale/v3, github.com/ExpediaDotCom/haystack-client-go, github.com/gambol99/go-marathon, github.com/go-acme/alidns-20150109/v5, github.com/go-acme/esa-20240910/v3, github.com/go-acme/jdcloud-sdk-go, github.com/go-acme/tencentclouddnspod, github.com/go-acme/tencentedgdeone, github.com/go-logr/logr, github.com/go-logr/stdr, github.com/go-openapi/jsonpointer, github.com/go-openapi/jsonreference, github.com/go-openapi/swag, github.com/google/gnostic-models, github.com/google/s2a-go, github.com/googleapis/enterprise-certificate-proxy, github.com/gophercloud/gophercloud, github.com/gophercloud/gophercloud/v2, github.com/gophercloud/utils, github.com/gophercloud/utils/v2, github.com/gravitational/trace, github.com/hashicorp/cronexpr, github.com/infobloxopen/infoblox-go-client/v2, github.com/jcmturner/aescts/v2, github.com/jcmturner/dnsutils/v2, github.com/jcmturner/goidentity/v6, github.com/jcmturner/gokrb5/v8, github.com/jcmturner/rpc/v2, github.com/jonboulle/clockwork, github.com/kvtools/consul, github.com/kvtools/etcdv3, github.com/kvtools/redis, github.com/kvtools/valkeyrie, github.com/kvtools/zookeeper, github.com/kylelemons/godebug, github.com/liquidweb/liquidweb-cli, github.com/liquidweb/liquidweb-go, github.com/looplab/fsm, github.com/mailgun/multibuf, github.com/mailgun/timetools, github.com/mailgun/ttlmap, github.com/Masterminds/goutils, github.com/minio/simdjson-go, github.com/moby/docker-image-spec, github.com/moby/moby/api, github.com/moby/moby/client, github.com/modern-go/concurrent, github.com/modern-go/reflect2, github.com/nrdcg/vegadns, github.com/opencontainers/image-spec, github.com/opentracing-contrib/go-observer, github.com/opentracing/opentracing-go, github.com/openzipkin-contrib/zipkin-go-opentracing, github.com/openzipkin/zipkin-go, github.com/pires/go-proxyproto, github.com/pquerna/otp, github.com/prometheus/client_model, github.com/prometheus/common, github.com/prometheus/procfs, github.com/puzpuzpuz/xsync/v3, github.com/rancher/go-rancher-metadata, github.com/sacloud/api-client-go, github.com/sacloud/go-http, github.com/sacloud/iaas-api-go, github.com/sacloud/packages-go, github.com/sacloud/saclient-go, github.com/sacloud/sacloud-sdk-go, github.com/scaleway/scaleway-sdk-go, github.com/selectel/domains-go, github.com/selectel/go-selvpcclient/v4, github.com/selectel/go-selvpcclient/v5, github.com/softlayer/softlayer-go, github.com/spf13/afero, github.com/tencentcloud/tencentcloud-sdk-go/tencentcloud/common, github.com/tjfoc/gmsm, github.com/tklauser/numcpus, github.com/traefik/paerser, github.com/traefik/yaegi, github.com/uber/jaeger-client-go, github.com/uber/jaeger-lib, github.com/ucloud/ucloud-sdk-go, github.com/ultradns/ultradns-go-sdk, github.com/vinyldns/go-vinyldns, github.com/volcengine/volc-sdk-golang, github.com/vulcand/oxy/v2, github.com/vulcand/predicate, go.elastic.co/apm/module/apmhttp/v2, go.elastic.co/apm/module/apmot/v2, go.elastic.co/apm/v2, go.etcd.io/etcd/api/v3, go.etcd.io/etcd/client/pkg/v3, go.etcd.io/etcd/client/v3, go.mongodb.org/mongo-driver, go.mongodb.org/mongo-driver/v2, go.opentelemetry.io/auto/sdk, go.opentelemetry.io/collector/component, go.opentelemetry.io/collector/featuregate, go.opentelemetry.io/collector/pdata, go.opentelemetry.io/collector/pdata/pprofile, go.opentelemetry.io/proto/otlp, go.yaml.in/yaml/v2, google.golang.org/genproto/googleapis/api, google.golang.org/genproto/googleapis/rpc, google.golang.org/grpc, gopkg.in/ini.v1, gopkg.in/ns1/ns1-go.v2, gopkg.in/yaml.v2, k8s.io/api, k8s.io/apiextensions-apiserver, k8s.io/klog/v2, sigs.k8s.io/gateway-api, sigs.k8s.io/randfill, sigs.k8s.io/structured-merge-diff/v6
- **MIT** (120): github.com/AdamSLevy/jsonrpc2/v14, github.com/armon/go-metrics, github.com/armon/go-radix, github.com/aziontech/azionapi-go-sdk, github.com/Azure/azure-sdk-for-go/sdk/azcore, github.com/Azure/azure-sdk-for-go/sdk/azidentity, github.com/Azure/azure-sdk-for-go/sdk/internal, github.com/Azure/azure-sdk-for-go/sdk/resourcemanager/dns/armdns, github.com/Azure/azure-sdk-for-go/sdk/resourcemanager/privatedns/armprivatedns, github.com/Azure/azure-sdk-for-go/sdk/resourcemanager/privatedns/armprivatedns/v2, github.com/Azure/azure-sdk-for-go/sdk/resourcemanager/resourcegraph/armresourcegraph, github.com/AzureAD/microsoft-authentication-library-for-go, github.com/benbjohnson/clock, github.com/beorn7/perks, github.com/boombuler/barcode, github.com/BurntSushi/toml, github.com/cenkalti/backoff/v4, github.com/cenkalti/backoff/v5, github.com/cespare/xxhash/v2, github.com/containous/alice, github.com/DataDog/datadog-go/v5, github.com/DataDog/go-sqllexer, github.com/dgryski/go-rendezvous, github.com/dnsimple/dnsimple-go/v10, github.com/dnsimple/dnsimple-go/v9, github.com/dustin/go-humanize, github.com/emicklei/go-restful/v3, github.com/fatih/color, github.com/fatih/structs, github.com/felixge/httpsnoop, github.com/fxamacker/cbor/v2, github.com/gabriel-vasile/mimetype, github.com/go-acme/lego/v5, github.com/go-errors/errors, github.com/go-kit/kit, github.com/go-kit/log, github.com/go-logfmt/logfmt, github.com/go-ozzo/ozzo-validation/v4, github.com/go-playground/locales, github.com/go-playground/universal-translator, github.com/go-playground/validator/v10, github.com/go-resty/resty/v2, github.com/go-viper/mapstructure/v2, github.com/goccy/go-yaml, github.com/gofrs/uuid, github.com/gofrs/uuid/v5, github.com/golang-jwt/jwt/v4, github.com/golang-jwt/jwt/v5, github.com/hashicorp/go-hclog, github.com/HdrHistogram/hdrhistogram-go, github.com/huandu/xstrings, github.com/influxdata/influxdb-client-go/v2, github.com/influxdata/influxdb1-client, github.com/influxdata/line-protocol, github.com/instana/go-sensor, github.com/joeshaw/multierror, github.com/josharian/intern, github.com/json-iterator/go, github.com/k0kubun/go-ansi, github.com/klauspost/cpuid/v2, github.com/kolo/xmlrpc, github.com/labbsr0x/bindman-dns-webhook, github.com/labbsr0x/goh, github.com/leodido/go-urn, github.com/linode/linodego, github.com/linode/linodego/v2, github.com/mailru/easyjson, github.com/Masterminds/semver/v3, github.com/Masterminds/sprig/v3, github.com/mattn/go-colorable, github.com/mattn/go-isatty, github.com/mimuret/golang-iij-dpf, github.com/mitchellh/copystructure, github.com/mitchellh/go-homedir, github.com/mitchellh/hashstructure, github.com/mitchellh/mapstructure, github.com/mitchellh/reflectwalk, github.com/Myra-Security-GmbH/myrasec-go/v2, github.com/Myra-Security-GmbH/signature, github.com/namedotcom/go/v4, github.com/nrdcg/bunny-go, github.com/nrdcg/goacmedns, github.com/nrdcg/goinwx, github.com/nzdjb/go-metaname, github.com/patrickmn/go-cache, github.com/pelletier/go-toml/v2, github.com/peterhellberg/link, github.com/philhofer/fwd, github.com/quic-go/qpack, github.com/quic-go/quic-go, github.com/regfish/regfish-dnsapi-go, github.com/samber/lo, github.com/samber/slog-common, github.com/samber/slog-logrus/v2, github.com/secure-systems-lab/go-securesystemslib, github.com/segmentio/fasthash, github.com/shopspring/decimal, github.com/sirupsen/logrus, github.com/softlayer/xmlrpc, github.com/sony/gobreaker/v2, github.com/spf13/cast, github.com/spf13/viper, github.com/stretchr/objx, github.com/subosito/gotenv, github.com/tinylib/msgp, github.com/trailofbits/go-mutexasserts, github.com/transip/gotransip/v6, github.com/unrolled/render, github.com/unrolled/secure, github.com/VividCortex/gohistogram, github.com/vultr/govultr/v3, github.com/x448/float16, github.com/yandex-cloud/go-genproto, github.com/yandex-cloud/go-sdk/services/dns, github.com/yandex-cloud/go-sdk/v2, github.com/youmark/pkcs8, go.uber.org/atomic, go.uber.org/multierr, go.uber.org/ratelimit, go.uber.org/zap
- **BSD-3-Clause** (42): github.com/bodgit/gssapi, github.com/bodgit/tsig, github.com/cihub/seelog, github.com/containous/mux, github.com/DataDog/go-tuf, github.com/fsnotify/fsnotify, github.com/go-zookeeper/zk, github.com/gofrs/flock, github.com/gogo/protobuf, github.com/golang/protobuf, github.com/google/go-github/v90, github.com/google/go-querystring, github.com/google/uuid, github.com/googleapis/gax-go/v2, github.com/imdario/mergo, github.com/jcmturner/gofork, github.com/miekg/dns, github.com/munnerz/goautoneg, github.com/ovh/go-ovh, github.com/pmezard/go-difflib, github.com/sagikazarmark/slog-shim, github.com/shirou/gopsutil/v4, github.com/spf13/pflag, github.com/tklauser/go-sysconf, golang.org/x/crypto, golang.org/x/exp, golang.org/x/mod, golang.org/x/net, golang.org/x/oauth2, golang.org/x/sync, golang.org/x/sys, golang.org/x/term, golang.org/x/text, golang.org/x/time, golang.org/x/xerrors, google.golang.org/api, google.golang.org/protobuf, gopkg.in/evanphx/json-patch.v4, gopkg.in/inf.v0, mvdan.cc/xurls/v2, software.sslmate.com/src/go-pkcs12, stdlib
- **MPL-2.0** (20): github.com/hashicorp/consul/api, github.com/hashicorp/errwrap, github.com/hashicorp/go-cleanhttp, github.com/hashicorp/go-immutable-radix, github.com/hashicorp/go-multierror, github.com/hashicorp/go-retryablehttp, github.com/hashicorp/go-rootcerts, github.com/hashicorp/go-uuid, github.com/hashicorp/go-version, github.com/hashicorp/golang-lru, github.com/hashicorp/hcl, github.com/hashicorp/nomad/api, github.com/hashicorp/serf, github.com/nrdcg/auroradns, github.com/nrdcg/desec, github.com/nrdcg/freemyip, github.com/nrdcg/mailinabox, github.com/nrdcg/namesilo, github.com/nrdcg/nodion, github.com/nrdcg/porkbun
- **Apache-2.0 AND BSD-3-Clause** (16): github.com/aws/aws-sdk-go-v2, github.com/aws/smithy-go, github.com/DataDog/dd-trace-go/v2, github.com/docker/cli, github.com/go-jose/go-jose/v4, github.com/prometheus/client_golang, go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp, go.opentelemetry.io/otel, go.opentelemetry.io/otel/log, go.opentelemetry.io/otel/metric, go.opentelemetry.io/otel/trace, gopkg.in/DataDog/dd-trace-go.v1, k8s.io/apimachinery, k8s.io/client-go, k8s.io/utils, sigs.k8s.io/json
- **BSD-2-Clause** (5): github.com/gorilla/websocket, github.com/magiconair/properties, github.com/pkg/browser, github.com/pkg/errors, github.com/redis/go-redis/v9
- **Apache-2.0 AND MIT** (4): github.com/outcaste-io/ristretto, go.elastic.co/fastjson, go.yaml.in/yaml/v3, gopkg.in/yaml.v3
- **BSD-3-Clause AND MIT** (4): github.com/clbanning/mxj/v2, github.com/ghodss/yaml, github.com/planetscale/vtprotobuf, github.com/traefik/traefik/v2
- **Apache-2.0 AND BSD-3-Clause AND MIT** (3): github.com/klauspost/compress, k8s.io/kube-openapi, sigs.k8s.io/yaml
- **Apache-2.0 AND BSD-2-Clause AND BSD-3-Clause** (2): github.com/go-acme/huaweicloudv3dns, github.com/huaweicloud/huaweicloud-sdk-go-v3
- **Apache-2.0 AND UPL-1.0** (2): github.com/nrdcg/oci-go-sdk/common/v1065, github.com/nrdcg/oci-go-sdk/dns/v1065
- **Apache-2.0 AND CC-BY-SA-4.0** (1): github.com/opencontainers/go-digest
- **BSD-2-Clause-Views AND BSD-3-Clause** (1): howett.net/plist
- **BSD-3-Clause AND ISC AND MIT** (1): github.com/stretchr/testify
- **ISC** (1): github.com/davecgh/go-spew
