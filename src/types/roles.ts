export type Scope = "own" | "team" | "all";

/** What one person may do in one tenant: permission code to scope. */
export type Permissions = Record<string, Scope>;

export type ModuleCode = "hrm" | "crm" | "lms" | "tasks" | "pos";
