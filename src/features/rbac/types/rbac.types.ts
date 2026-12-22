import type { Permissions, Scope } from "@/types/roles";

export interface RoleSummary {
  id: string;
  code: string;
  name: string;
}

export interface Role extends RoleSummary {
  description: string;
  module: string | null;
  is_system: boolean;
  requires_two_factor: boolean;
  permissions: Permissions;
}

export interface PermissionInfo {
  code: string;
  module: string;
  description: string;
  scopes: Scope[];
}
