import type { ListQuery } from "@/types/api";
import type { Permissions, Scope } from "@/types/roles";

export interface RoleSummary {
  id: string;
  code: string;
  name: string;
}

export interface Role extends RoleSummary {
  description: string;
  member_count: number;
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
  /** Only the system role of the owner may have it (ADR-020). */
  owner_only: boolean;
}

export interface RoleInput {
  name: string;
  description: string;
  permissions: Permissions;
  requires_two_factor: boolean;
}

export const PLATFORM_ROLES = [
  "platform_owner",
  "platform_support",
  "platform_billing",
] as const;

export type PlatformRole = (typeof PLATFORM_ROLES)[number];

/** `id` is the user's id: a person has one platform role at most. */
export interface StaffMember {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: PlatformRole;
}

export interface StaffListQuery extends ListQuery {
  search?: string;
  role?: string;
}

export interface StaffInput {
  email: string;
  role: PlatformRole;
}
