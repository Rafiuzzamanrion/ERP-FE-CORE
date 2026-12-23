import type { ListQuery } from "@/types/api";

export interface AuditChange {
  before?: unknown;
  after?: unknown;
}

/** Whose log: that of the current company, or that of every company. */
export type AuditArea = "tenant" | "platform";

export interface AuditLog {
  id: string;
  tenant_id: string | null;
  /** Only in the platform's log. */
  tenant_name: string | null;
  actor_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  /** Only when the entry is about an account. */
  entity_name: string | null;
  entity_email: string | null;
  changes: Record<string, AuditChange>;
  ip: string | null;
  request_id: string;
  created_at: string;
}

export interface AuditLogFilter {
  search?: string;
  /** One code, or a beginning that ends in a dot, such as "auth.". */
  action?: string;
  entity_type?: string;
  /** Moments in ISO 8601. The end is not included. */
  created_from?: string;
  created_to?: string;
  sort?: string;
}

export interface AuditLogListQuery extends ListQuery, AuditLogFilter {}
