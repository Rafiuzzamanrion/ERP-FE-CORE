# ERP-FE-CORE

Next.js frontend for the ERP. It currently holds only the reusable UI kit and app shell: there are no business features and no authentication yet.

## Setup

```bash
yarn install
cp .env.example .env.local
yarn dev
```

- App: http://localhost:3000
- Component showcase: http://localhost:3000/dev/ui (development only; production shows the Not Found page)

## Checks

```bash
yarn lint
yarn typecheck
yarn build
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for the folder structure.
