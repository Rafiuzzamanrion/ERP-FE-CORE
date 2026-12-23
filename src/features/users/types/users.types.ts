import type { RoleSummary } from "@/features/rbac/types/rbac.types";
import type { ListQuery } from "@/types/api";

export interface Profile {
  id: string;
  email: string;
  phone: string | null;
  name: string;
  timezone: string;
  locale: string;
  avatar_url: string | null;
}

export interface ProfileInput {
  name?: string;
  /** Null removes it. */
  phone?: string | null;
  timezone?: string;
}

export type MembershipStatus = "invited" | "active" | "deactivated";

/** A user as their tenant sees them. `id` is the membership's id. */
export interface Member {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  status: MembershipStatus;
  joined_at: string | null;
  roles: RoleSummary[];
}

export interface UserListQuery extends ListQuery {
  search?: string;
  status?: string;
  role_id?: string;
  sort?: string;
}

export interface InviteInput {
  email: string;
  name: string;
  role_ids: string[];
}
