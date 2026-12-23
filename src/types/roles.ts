export type Scope = "own" | "team" | "all";

/** What one person may do in one tenant: permission code to scope. */
export type Permissions = Record<string, Scope>;

/** Every module that can be sold. The backend has the same list. */
export const MODULE_CODES = ["hrm", "crm", "lms", "tasks", "pos"] as const;

export type ModuleCode = (typeof MODULE_CODES)[number];
