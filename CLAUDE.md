# ERP-FE-CORE

Next.js frontend. Read the workspace `../CLAUDE.md` first.

## Commands

```bash
yarn install
yarn lint
yarn typecheck
yarn build
```

There is no test runner yet. The tests in `components/shared/__tests__` need Vitest, which the next prompt adds.

## Run locally

Start the server in its own terminal window, so it keeps running after the agent stops:

```powershell
Start-Process powershell -WorkingDirectory . -ArgumentList '-NoExit','-Command','yarn dev'
```

- App: http://localhost:3000
- Component showcase (dev only): http://localhost:3000/dev/ui

## Rules

- Reuse `components/shared` and `components/ui` before building anything new. Anything used twice becomes shared.
- Add every new shared component to `/dev/ui`.
- No raw interactive HTML outside `components/ui`.
- Add endpoints with `apiSlice.injectEndpoints()`. Never create a second API slice.
- Never edit `.env.local`. Document new variables in `.env.example`.
- Never commit.
