import type { Profile } from "@/features/users/types/users.types";
import type { Permissions } from "@/types/roles";

export interface TokenPair {
  status: "signed_in";
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
}

export interface Challenge {
  status: "two_factor_required";
  challenge_id: string;
  email_hint: string;
  expires_at: string;
}

export interface TenantOption {
  id: string;
  name: string;
  slug: string;
  suspended: boolean;
}

export interface Me {
  user: Profile;
  tenants: TenantOption[];
  platform_permissions: string[];
  tenant_id: string | null;
  permissions: Permissions;
  modules: string[];
  /** One of their roles asks for a code at every sign-in. */
  two_factor_required: boolean;
}

export interface ActiveSession {
  id: string;
  started_at: string;
  last_seen_at: string;
  ip: string | null;
  user_agent: string | null;
  current: boolean;
}

export interface RegisterInput {
  company_name: string;
  name: string;
  email: string;
  phone?: string;
  password: string;
  accept_terms: true;
}
