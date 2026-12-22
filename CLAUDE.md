# ERP-FE-CORE

Next.js web app. Read the workspace `../CLAUDE.md` first.

## RULE #1: shadcn and shared components only

This beats every other frontend rule.

- **No raw HTML for UI.** Never write `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<dialog>` or `<label>` outside `src/components/ui`. ESLint fails on them. Plain layout and text tags are fine.
- **Missing a primitive?** Add it with `yarn dlx shadcn@4.24.1 add <name>`. Then change `from "cn"` to `from "@/lib/utils"`, and undo what it did to `package.json`: it adds `cn` and `date-fns`, and loosens pinned versions.
- **Reuse before you build.** Look in `components/shared`, `components/layout` and the feature's `components` first. Extend with a prop instead of copying markup.
- **Used twice means shared.** Every shared component has typed props, takes `className`, works in light and dark, is on `/dev/ui`, and has a test.
- `components/ui` gets only token and variant changes, never business logic.

The look is described in `../docs/DESIGN_SYSTEM.md`.

## Commands

```bash
corepack enable        # once; Yarn's version comes from package.json
yarn install
yarn dev               # http://localhost:3000, UI kit at /dev/ui
yarn lint
yarn typecheck
yarn test
yarn check:colors
yarn build
yarn test:e2e          # local only: needs the whole local backend and its dev accounts
```

Before the first e2e run: `yarn playwright install --only-shell chromium`. The tests delete what they create. Phone screenshots go to `e2e/screenshots/`. The tests use whatever runs on port 3000. On a slow PC, start the production build there and add `--grep-invert "UI kit"`: that page exists only in development.

Start the server in its own window, so that it keeps running after the agent stops. See `../CLAUDE.md`.

## Tree

```
messages/en.json          all text that people see
e2e/                      Playwright
scripts/check-colors.mjs  fails on a colour outside globals.css
src/
├── app/                  (auth), (app)/app, (platform)/platform, api/auth, dev/ui, globals.css
├── components/
│   ├── ui/               shadcn primitives
│   ├── shared/           reusable pieces: data-table/, form/, upload/, motion/, …
│   ├── layout/           sidebar, topbar, shell
│   └── providers/        root, auth (signed out), app (signed in)
├── features/<module>/    mirrors the backend's modules
│   ├── <module>.api.ts   the module's only RTK Query file
│   └── components/ hooks/ schemas/ types/ __tests__/
├── redux/                store, base-api (token, 401 handling), slices (UI state only)
├── lib/                  auth, env, date, money, phone, socket, toast, error-messages, …
├── config/               site.ts, nav.ts (menu and route guards)
├── types/                api.ts and roles.ts mirror the API
├── i18n/                 next-intl settings
├── test/                 setup, renderWithProviders, theme contrast test
└── proxy.ts              runs before every page: session and route guards
```

Files are kebab-case, components PascalCase. Names end in `.api.ts`, `.schema.ts`, `.types.ts`, `.slice.ts` or `.test.ts(x)`.

## Rules

- **Text:** always from `messages/en.json`, through next-intl. `/dev/ui` is the only exception.
- **Colours:** only tokens, and only `src/app/globals.css` defines them. A new token needs a value in both themes. The contrast test then checks it.
- **API data:** only through the module's `<module>.api.ts`. Never `fetch` in a component. Types keep the API's snake_case.
- **Errors:** act on `code`, never on `message`. `applyApiError` puts errors on form fields. Add the text of a new code to `errors` in the messages.
- **Forms:** React Hook Form, a zod schema in `schemas/`, and the shared `Form…` components. Field errors go under the field, never in a toast.
- **Lists:** `DataTable` with `useTableParams`. The server sorts, filters and pages. The address holds the choices.
- **A new page:** add it to `config/nav.ts` with its permission and module. The menu and the guard in `proxy.ts` both read that file. The backend still checks everything itself.
- **Auth.js:** only `lib/auth.ts` and `lib/auth-client.ts` import it.
- **Dates and money:** only through `lib/date.ts` and `lib/money.ts`, or `<DateTime>` and `<Money>`. Money is whole poisha.
- **Banned:** axios, zustand, moment, luxon, date-fns, sonner, highcharts, lucide outside `components/ui`, `any`, inline styles.
- **Env:** never edit `.env.local`. Put new variables in `lib/env.ts` and `.env.example`.
- Never commit.
