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
  created_at: string;
}

export interface TenantDetail extends Tenant {
  subscription: {
    status: "trialing" | "active" | "past_due" | "cancelled";
    period_start: string;
    period_end: string;
  };
  modules: {
    module_code: string;
    status: "active" | "revoked";
    valid_until: string | null;
  }[];
}

export interface TenantListQuery extends ListQuery {
  search?: string;
  status?: TenantStatus;
}
