import type { ListQuery } from "@/types/api";

export type TenantStatus = "active" | "suspended";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  suspended_at: string | null;
  suspension_reason: string | null;
  timezone: string;
  currency: string;
  locale: string;
  logo_url: string | null;
  created_at: string;
}

export interface TenantListItem extends Tenant {
  plan: { code: string; name: string };
}

export interface TenantModule {
  module_code: string;
  status: "active" | "revoked";
  valid_until: string | null;
}

export interface TenantDetail extends TenantListItem {
  subscription: {
    status: "trialing" | "active" | "past_due" | "cancelled";
    period_start: string;
    period_end: string;
  };
  modules: TenantModule[];
}

export interface PlatformTenantDetail extends TenantDetail {
  /** Active and invited people: what counts towards the plan's limit. */
  member_count: number;
}

export interface TenantInput {
  name?: string;
  timezone?: string;
  locale?: string;
}

export interface Plan {
  code: string;
  name: string;
  price_minor: number | null;
  currency: string;
  period_days: number;
  module_codes: string[];
  max_users: number | null;
}

export type PlanInput = Partial<
  Pick<
    Plan,
    "name" | "price_minor" | "period_days" | "max_users" | "module_codes"
  >
>;

export interface TenantListQuery extends ListQuery {
  search?: string;
  status?: string;
  plan?: string;
  sort?: string;
}
