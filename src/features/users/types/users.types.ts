import type { RoleSummary } from "@/features/rbac/types/rbac.types";
import type { ListQuery } from "@/types/api";

export interface Profile {
  id: string;
  email: string;
  phone: string | null;
  name: string;
  timezone: string;
  locale: string;
}

export type MembershipStatus = "invited" | "active" | "deactivated";

/** A user as their tenant sees them. `id` is the membership's id. */
export interface Member {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  status: MembershipStatus;
  joined_at: string | null;
  roles: RoleSummary[];
}

export interface UserListQuery extends ListQuery {
  search?: string;
  status?: MembershipStatus;
}
