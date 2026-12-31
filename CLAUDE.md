# ERP-FE-CORE

Next.js web app. Read the workspace `../CLAUDE.md` first.

## RULE #1: shadcn and shared components only

This beats every other frontend rule.

- **No raw HTML for UI.** Never write `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<dialog>` or `<label>` outside `src/components/ui`. ESLint fails on them. Plain layout and text tags are fine.
- **Missing a primitive?** Add it with `yarn dlx shadcn@4.24.1 add <name>`. Then change `from "cn"` to `from "@/lib/utils"`, and undo what it did to `package.json`: it adds `cn` and `date-fns`, and loosens pinned versions.
- **Reuse before you build.** Look in `components/shared`, `components/layout` and the feature's `components` first. Extend with a prop instead of copying markup.
- **Used twice means shared.** Every shared component has typed props, takes `className`, works in light and dark, is on `/dev/ui`, and has a test.
- `components/ui` gets only token and variant changes, never business logic.

### Owner's UI rules, word for word

- R1. No raw UI elements. Every interactive or visual element is a shadcn/ui component from src/components/ui: Button, Input, Select, Textarea, Checkbox, RadioGroup, Switch, Table, Dialog, AlertDialog, Sheet, DropdownMenu, Popover, Tooltip, Tabs, ToggleGroup, Command, Badge, Card, Avatar, Separator, Skeleton, Progress, Label/Field, ScrollArea, Breadcrumb, Sidebar, Chart, Calendar, Pagination, Kbd. Never `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<dialog>`, `<label>`, a hand-made checkbox/switch/tooltip/menu/tab/badge/card, or a clickable `<div>`/`<span>`. Plain layout and text tags (div, section, main, nav, header, footer, aside, ul/ol/li, p, h1–h6, span) are allowed. SVG is allowed only inside Sparkline/chart/icon components.
- R2. If a shadcn component you need is missing, add it with the shadcn CLI first. Never hand-build one. components/ui files get token and variant tweaks only, no business logic.
- R3. Reuse before you build. Before writing any UI, search src/components/shared, src/components/layout and the feature's components folder. If something similar exists, use it, or extend it with a prop or a cva variant. Do not create a second version of an existing component.
- R4. Make it reusable. Anything used in 2 or more places, or obviously generic, becomes a shared component in src/components/shared (built only on shadcn primitives), with typed props, className passthrough via cn(), keyboard and screen-reader access, light + dark, an entry on /dev/ui and a Vitest test. Feature-only pieces live in src/features/<module>/components.
- R5. No copied markup between pages. Pages compose shared components; they do not restyle them inline.
- R6. The ESLint rule that forbids raw button/input/select/textarea/table/dialog outside components/ui must stay on and pass; extend it to label and to role="button"/onClick on div or span if it does not cover them yet.

The look, "Aurora mint", is described in `../docs/DESIGN_SYSTEM.md`. Its approved picture is `../docs/design/aurora-reference.html`, and `/dev/ui/reference` is the same screen made of our components.

Sizes, corners, depth and every state (focus, invalid, disabled, …) are in its section "Component sizes, shapes and states". It wins over shadcn's defaults. `/dev/ui` is the living catalogue: every component in every state, in `src/app/dev/ui/catalogue/`, one file per group. Add a new component there, and take its picture (see Commands).

- **Already shared:** `PageHeader`, `SectionHeader`, `SectionCard`, `StatCard`, `DeltaChip`, `Sparkline`, `ChartCard` (bar, line, area, donut), `ProgressSteps`, `ChecklistCard`, `SegmentedControl`, `StatusBadge`, `DataTable`, `TableFrame`, `SeriesMark`, `Code`, `AvatarWithName`, `IconButton`, `SimpleTable`, `RowMenu`, `MaskedValue`, `Timeline`, `OrgTree`, `EmployeePicker`, `FormFile`, `FormPerson`, `FormMultiSelect`, `SchemaModal`, `ListError`, and more in `components/shared`.
- **Shell:** `SidebarFrame`, `TopbarFrame`, `CompanyMenu`, `ModuleSwitcher` and `CommandSearch` in `components/layout` only draw. `AppSidebar` and `Topbar` give them their data.

## Commands

```bash
corepack enable        # once; Yarn's version comes from package.json
yarn install
yarn dev               # http://localhost:3010, UI kit at /dev/ui
yarn lint
yarn typecheck
yarn test
yarn check:colors
yarn build
yarn test:e2e          # local only: needs the whole local backend and its dev accounts
```

Before the first e2e run: `yarn playwright install --only-shell chromium`. The tests delete what they create. Phone screenshots go to `e2e/screenshots/`. The tests use whatever runs on port 3010. On a slow PC, start the production build there and add `--grep-invert "UI kit"`: that page exists only in development.

The UI kit has screenshot tests, on the development server: `yarn playwright test ui-kit`. The approved pictures are in `e2e/ui-kit.spec.ts-snapshots/`. After a wanted change, look at the difference, then run it again with `--update-snapshots`.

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
- **Colours, shadows, fonts:** only tokens, and only `src/app/globals.css` defines them. Shadows are `shadow-card`, `shadow-popover`, `shadow-dialog` and `shadow-primary`, nothing else. Fonts are Plus Jakarta Sans, JetBrains Mono (`font-mono`, for codes and IDs) and Noto Sans Bengali, loaded in `app/layout.tsx`. `primary` is the one main button. Links, ticks and charts use `brand`. A new token needs a value in both themes. The contrast test then checks it.
- **API data:** only through the module's `<module>.api.ts`. Never `fetch` in a component. Types keep the API's snake_case.
- **Errors:** act on `code`, never on `message`. `applyApiError` puts errors on form fields. Add the text of a new code to `errors` in the messages.
- **Forms:** React Hook Form, a zod schema in `schemas/`, and the shared `Form…` components. Field errors go under the field, never in a toast.
- **Lists:** `DataTable` with `useTableParams`. The server sorts, filters and pages. The address holds the choices.
- **A new page:** add it to `config/nav.ts` with its permission and module. The menu and the guard in `proxy.ts` both read that file. The backend still checks everything itself.
- **HRM:** `features/hrm`, pages in `/app/hrm`. Wrap a module's pages in `ModuleGate`. Personal numbers go through `MaskedValue`, files through a link asked for on each click, never kept.
- **Approvals:** `features/approvals`. Its parts (`RequestSteps`, `RequestSheet`) show a request of any module. A new subject type needs its texts in the messages.
- **Address parameters:** a list passes the filters and sort columns that it knows to `useTableParams`. The rest is ignored.
- **Auth.js:** only `lib/auth.ts` and `lib/auth-client.ts` import it.
- **Dates and money:** only through `lib/date.ts` and `lib/money.ts`, or `<DateTime>` and `<Money>`. Money is whole poisha.
- **Banned:** axios, zustand, moment, luxon, date-fns, sonner, highcharts, lucide outside `components/ui`, `any`, inline styles.
- **Env:** never edit `.env.local`. Put new variables in `lib/env.ts` and `.env.example`.
- Never commit.
