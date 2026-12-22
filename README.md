# ERP-FE-CORE

The web app of ERP-SoftQare: Next.js, React, Tailwind and shadcn/ui. It has sign-in, company registration, the app shell and the UI kit. Business modules come next.

## Setup

You need Node (the version is in `.nvmrc`) and the local backend, see `ERP-BE-CORE`.

```bash
corepack enable
yarn install
cp .env.example .env.local
yarn dev
```

- App: http://localhost:3000
- UI kit: http://localhost:3000/dev/ui (development only)

## Checks

```bash
yarn lint
yarn typecheck
yarn test
yarn check:colors
yarn build
yarn test:e2e   # needs the local backend
```

Rules and folder structure: [CLAUDE.md](CLAUDE.md).

## Docker

`NEXT_PUBLIC_*` values become part of the build, so each environment needs its own image:

```bash
docker build -t erp-web \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/api/v1 \
  --build-arg NEXT_PUBLIC_SOCKET_URL=https://api.example.com .
```

At run time the container needs `AUTH_SECRET` and `AUTH_URL`.
