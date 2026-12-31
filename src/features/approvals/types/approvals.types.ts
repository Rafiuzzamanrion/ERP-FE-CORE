import type { ListQuery } from "@/types/api";

export interface PersonName {
  id: string;
  name: string;
}

/** What can need approval, such as "hrm.lifecycle.promotion". Modules register these. */
export interface SubjectType {
  code: string;
  name: string;
  module: string;
}

export const APPROVER_KINDS = [
  "line_manager",
  "department_head",
  "role",
  "user",
] as const;
export type ApproverKind = (typeof APPROVER_KINDS)[number];

export const STEP_MODES = ["any_one", "all"] as const;
export type StepMode = (typeof STEP_MODES)[number];

export const ESCALATE_TO = ["role", "user"] as const;
export type EscalateTo = (typeof ESCALATE_TO)[number];

export const MAX_LINE_LEVEL = 3;
export const MAX_STEPS = 10;

export interface Conditions {
  department_ids: string[];
  branch_ids: string[];
  legal_entity_ids: string[];
  subtypes: string[];
  /** In poisha. */
  amount_min: number | null;
  amount_max: number | null;
}

export interface StepInput {
  approver_kind: ApproverKind;
  line_level: number | null;
  approver_ref: string | null;
  mode: StepMode;
  escalate_after_hours: number | null;
  escalate_to: EscalateTo | null;
  escalate_to_ref: string | null;
}

export interface WorkflowStep extends StepInput {
  position: number;
  approver_name: string | null;
  escalate_to_name: string | null;
}

export interface WorkflowInput {
  name: string;
  active: boolean;
  priority: number;
  conditions: Conditions;
  steps: StepInput[];
}

export interface Workflow extends Omit<WorkflowInput, "steps"> {
  id: string;
  subject_type: string;
  is_default: boolean;
  steps: WorkflowStep[];
}

export interface PreviewInput {
  subject_type: string;
  employee_id: string;
  amount: number | null;
}

export interface Preview {
  workflow_id: string;
  workflow_name: string;
  steps: { position: number; mode: StepMode; people: PersonName[] }[];
}

export interface ApprovalSettings {
  reminder_hours: number;
  escalation_hours: number;
  email_notifications: boolean;
}

export const REQUEST_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "withdrawn",
  "cancelled",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface ApprovalRequest {
  id: string;
  subject_type: string;
  subject_name: string;
  subject_id: string;
  summary: string;
  status: RequestStatus;
  requested_by: PersonName;
  current_position: number;
  step_count: number;
  created_at: string;
  decided_at: string | null;
}

export interface ApprovalTask {
  id: string;
  request: ApprovalRequest;
  on_behalf_of: PersonName | null;
  is_escalated: boolean;
  created_at: string;
}

export interface Decision {
  person: PersonName;
  on_behalf_of: PersonName | null;
  status: "open" | "approved" | "rejected" | "skipped" | "expired";
  comment: string;
  decided_at: string | null;
}

export interface RequestStep {
  position: number;
  approver_kind: ApproverKind;
  line_level: number | null;
  role_name: string | null;
  mode: StepMode;
  state: "done" | "current" | "upcoming" | "rejected" | "stopped";
  decisions: Decision[];
}

export interface Fact {
  key: string;
  kind: string;
  value: string | null;
  before: string | null;
}

export interface RequestDetail extends ApprovalRequest {
  employee_id: string | null;
  facts: Fact[];
  steps: RequestStep[];
  /** Set when the person who asks can decide now. */
  my_task_id: string | null;
  can_withdraw: boolean;
}

export interface SearchQuery extends ListQuery {
  search?: string;
}

export interface RequestListQuery extends SearchQuery {
  status?: RequestStatus;
}

export interface DelegationInput {
  /** Null means the person who asks. */
  user_id: string | null;
  delegate_user_id: string;
  starts_on: string;
  ends_on: string;
  subject_types: string[];
  reason: string;
}

export interface Delegation {
  id: string;
  user: PersonName;
  delegate: PersonName;
  starts_on: string;
  ends_on: string;
  /** None means all of them. */
  subject_types: string[];
  reason: string;
  is_active: boolean;
}

/** The last part of the address is the tab. The first one has none. */
export const APPROVAL_TABS = ["requested", "delegations"] as const;
export type ApprovalTab = (typeof APPROVAL_TABS)[number];
