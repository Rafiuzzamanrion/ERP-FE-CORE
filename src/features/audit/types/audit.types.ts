import type { ListQuery } from "@/types/api";

export interface AuditLog {
  id: string;
  tenant_id: string | null;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  changes: Record<string, unknown>;
  ip: string | null;
  request_id: string;
  created_at: string;
}

export interface AuditLogListQuery extends ListQuery {
  action?: string;
  entity_type?: string;
  entity_id?: string;
}
