# Architecture

| Path | Role |
|---|---|
| `src/app/` | Root layout and providers, the `(dashboard)` group, and `/dev/ui` |
| `src/components/ui/` | shadcn primitives |
| `src/components/shared/` | Reusable composites such as DataTable, Modal and StatCard |
| `src/components/layout/` | AppShell, Sidebar, Topbar, DynamicThemeProvider |
| `src/store/` | Redux store, UI slice, and `baseApi` with no endpoints |
| `src/hooks/`, `src/lib/`, `src/types/` | Shared hooks, helpers and types |
| `src/proxy.ts` | Lets every request through until Auth.js is added |

- `AppShell` takes optional `user` and `onLogout` props, so the shell does not depend on any auth library.
- Features add endpoints to the single API slice with `apiSlice.injectEndpoints()`.
- Theme and primary colour live in the UI slice and persist in `localStorage`.
