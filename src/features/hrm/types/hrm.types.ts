import type { ListQuery } from "@/types/api";

/** What an organisation is made of. The value is also the last part of the address. */
export const ORG_KINDS = [
  "legal-entities",
  "branches",
  "departments",
  "designations",
  "grades",
  "cost-centres",
] as const;
export type OrgKind = (typeof ORG_KINDS)[number];

export const RECORD_STATES = ["active", "archived", "all"] as const;
export type RecordState = (typeof RECORD_STATES)[number];

export interface Ref {
  id: string;
  name: string;
}

export interface PersonRef extends Ref {
  employee_code: string;
  photo_url: string | null;
}

export interface Address {
  line: string | null;
  area: string | null;
  upazila: string | null;
  district: string | null;
  postcode: string | null;
}

/** One record of any kind. Which of the optional fields it has depends on the kind. */
export interface OrgUnit extends Ref {
  archived_at: string | null;
  employee_count: number;
  code?: string;
  short_name?: string | null;
  /** Masked. */
  tin?: string | null;
  /** Masked. */
  bin?: string | null;
  address?: Address | null;
  logo_url?: string | null;
  is_default?: boolean;
  legal_entity?: Ref;
  phone?: string | null;
  timezone?: string;
  parent?: Ref | null;
  head?: PersonRef | null;
  cost_centre?: Ref | null;
  grade?: Ref | null;
  rank?: number;
  salary_min?: number | null;
  salary_max?: number | null;
}

export type OrgInput = Record<string, unknown>;

export interface OrgListQuery extends ListQuery {
  search?: string;
  sort?: string;
  state?: RecordState;
}

export interface DepartmentNode extends Ref {
  code: string;
  parent_id: string | null;
  head: PersonRef | null;
  employee_count: number;
}

export interface OrgChartPerson {
  id: string;
  manager_id: string | null;
  name: string;
  employee_code: string;
  photo_url: string | null;
  designation: string;
  department: string;
}

export const EMPLOYEE_STATUSES = [
  "onboarding",
  "probation",
  "active",
  "notice",
  "separated",
] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];
/** The other two come with the lifecycle actions. */
export const SETTABLE_STATUSES = ["onboarding", "probation", "active"] as const;

export const EMPLOYMENT_TYPES = [
  "permanent",
  "probation",
  "contract",
  "intern",
  "part_time",
  "daily_wage",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const GENDERS = ["female", "male", "other", "undisclosed"] as const;
export const MARITAL_STATUSES = [
  "single",
  "married",
  "divorced",
  "widowed",
] as const;
export const BLOOD_GROUPS = [
  ...["A+", "A-", "B+", "B-"],
  ...["AB+", "AB-", "O+", "O-"],
];
export const FESTIVAL_GROUPS = [
  "eid",
  "puja",
  "christmas",
  "buddha_purnima",
  "other",
] as const;

/** Changes that need approval. A pay rise comes with payroll. */
export const LIFECYCLE_TYPES = [
  "confirmation",
  "probation_extension",
  "promotion",
  "transfer",
  "grade_change",
  "employment_type_change",
  "contract_renewal",
] as const;
export type LifecycleType = (typeof LIFECYCLE_TYPES)[number];

export type LifecycleStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "rejected"
  | "cancelled"
  | "applied";

export interface Job {
  id: string;
  effective_from: string;
  effective_to: string | null;
  legal_entity: Ref;
  branch: Ref;
  department: Ref;
  designation: Ref;
  grade: Ref | null;
  cost_centre: Ref | null;
  manager: PersonRef | null;
  employment_type: EmploymentType;
  reason: "hire" | "correction" | "change" | LifecycleType;
  note: string;
}

export interface JobRow extends Job {
  state: "past" | "current" | "planned";
  can_cancel: boolean;
  created_at: string;
  created_by: string | null;
}

export interface JobInput {
  legal_entity_id: string;
  branch_id: string;
  department_id: string;
  designation_id: string;
  grade_id: string | null;
  cost_centre_id: string | null;
  manager_employee_id: string | null;
  employment_type: string;
}

export interface EmployeeListItem extends PersonRef {
  work_email: string | null;
  phone: string | null;
  status: EmployeeStatus;
  join_date: string;
  /** Today's, or the first one if that is later. */
  job: Job;
}

export type CustomValue = string | number | boolean;

export const PERSONAL_NUMBERS = ["nid", "tin", "passport_number"] as const;
export type PersonalNumber = (typeof PERSONAL_NUMBERS)[number];

/** The personal numbers are masked. */
export interface Employee
  extends EmployeeListItem, Record<PersonalNumber, string | null> {
  user_id: string | null;
  first_name: string;
  last_name: string;
  name_bn: string | null;
  personal_email: string | null;
  alternate_phone: string | null;
  date_of_birth: string | null;
  gender: (typeof GENDERS)[number] | null;
  marital_status: (typeof MARITAL_STATUSES)[number] | null;
  blood_group: string | null;
  festival_group: (typeof FESTIVAL_GROUPS)[number] | null;
  present_address: Address | null;
  permanent_address: Address | null;
  contract_end_date: string | null;
  probation_end_date: string | null;
  custom: Record<string, CustomValue>;
  can_delete: boolean;
  created_at: string;
}

export interface EmployeeFilter {
  search?: string;
  department_id?: string;
  branch_id?: string;
  legal_entity_id?: string;
  status?: string;
  employment_type?: string;
  sort?: string;
}

export interface EmployeeListQuery extends ListQuery, EmployeeFilter {}

export interface ContactInput {
  name: string;
  relation: string;
  phone: string;
  address: string | null;
}

export interface Contact extends ContactInput {
  id: string;
}

export type ExpiryState = "none" | "valid" | "expiring" | "expired";

export interface EmployeeDocument {
  id: string;
  employee_id: string;
  type: Ref;
  title: string;
  /** Masked. */
  number: string | null;
  issued_on: string | null;
  expires_on: string | null;
  expiry: ExpiryState;
  days_left: number | null;
  version: number;
  file_name: string;
  content_type: string;
  size: number;
  can_preview: boolean;
  uploaded_by: string | null;
  created_at: string;
  archived_at: string | null;
}

export interface DocumentInput {
  file: File;
  document_type_id: string;
  title: string;
  number: string | null;
  issued_on: string | null;
  expires_on: string | null;
}

export interface HrmSettings {
  employee_code_pattern: string;
  email_document_reminders: boolean;
  next_employee_code: string;
  document_max_bytes: number;
  probation_months: number;
  probation_extension_months: number;
  confirmation_reminder_days: number[];
  contract_reminder_days: number[];
}

export type HrmSettingsInput = Omit<
  HrmSettings,
  "next_employee_code" | "document_max_bytes"
>;

export interface LifecycleChange {
  /** Such as "designation". */
  key: string;
  kind: "text" | "date" | "employment_type";
  before: string | null;
  value: string | null;
}

export interface LifecycleAction {
  id: string;
  employee: PersonRef;
  type: LifecycleType;
  status: LifecycleStatus;
  effective_from: string;
  is_back_dated: boolean;
  changes: LifecycleChange[];
  reason: string;
  note: string;
  document_id: string | null;
  approval_request_id: string | null;
  applied_at: string | null;
  /** Why it could not be applied on its day: the code of an error. */
  problem: string | null;
  created_at: string;
  created_by: string | null;
  can_cancel: boolean;
}

export interface LifecycleInput {
  type: LifecycleType;
  effective_from: string;
  /** Only what changes. */
  changes: Record<string, string | null>;
  reason: string;
  note: string;
  document_id: string | null;
}

export interface LifecycleListQuery extends ListQuery {
  status?: LifecycleStatus;
  type?: LifecycleType;
  department_id?: string;
  search?: string;
  sort?: string;
}

export const DUE_KINDS = ["confirmation", "contract"] as const;
export type DueKind = (typeof DUE_KINDS)[number];

/** Somebody whose probation or contract ends soon. */
export interface DueRow {
  employee: PersonRef;
  kind: DueKind;
  due_on: string;
  days_left: number;
  department: string;
  is_requested: boolean;
}

export interface DueListQuery extends ListQuery {
  kind?: DueKind;
  department_id?: string;
  search?: string;
}

export interface EmployeeImport {
  id: string;
  file_name: string;
  status: "uploaded" | "validated" | "importing" | "done" | "failed";
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  warning_rows: number;
  checked_at: string | null;
  /** The code of an error. */
  problem: string | null;
  has_file: boolean;
  can_start: boolean;
  created_at: string;
  created_by: string | null;
  finished_at: string | null;
}

export const IMPORT_LEVELS = ["error", "warning"] as const;
export type ImportLevel = (typeof IMPORT_LEVELS)[number];

export interface ImportRow {
  row: number;
  employee_code: string | null;
  messages: { level: ImportLevel; column: string; message: string }[];
}

/** Sent while a file is being imported. */
export interface ImportProgress {
  import_id: string;
  done: number;
  total: number;
  status: EmployeeImport["status"];
}

export const CUSTOM_FIELD_TYPES = [
  "text",
  "number",
  "date",
  "select",
  "boolean",
] as const;
export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[number];

export interface CustomFieldInput {
  label: string;
  type: CustomFieldType;
  options: string[];
  required: boolean;
  section: string;
  sort: number;
}

export interface CustomField extends CustomFieldInput {
  id: string;
  key: string;
  archived_at: string | null;
}

export interface DocumentTypeInput {
  name: string;
  requires_number: boolean;
  requires_expiry: boolean;
  reminder_days: number[];
}

export interface DocumentType extends DocumentTypeInput {
  id: string;
  archived_at: string | null;
}

// --- Pages: the last part of the address is the tab -------------------------------

export const ORG_CHART = "org-chart";
export type OrgTab = OrgKind | typeof ORG_CHART;

export const EMPLOYEE_TABS = [
  "overview",
  "job",
  "personal",
  "contacts",
  "documents",
  "changes",
  "custom",
] as const;
export type EmployeeTab = (typeof EMPLOYEE_TABS)[number];

export const HRM_SETTINGS_TABS = [
  { slug: "employee-code", label: "code" },
  { slug: "probation", label: "probation" },
  { slug: "custom-fields", label: "fields" },
  { slug: "document-types", label: "types" },
] as const;
export type HrmSettingsTab = (typeof HRM_SETTINGS_TABS)[number]["slug"];

export const LIFECYCLE_TABS = [
  "due",
  "pending",
  "scheduled",
  "applied",
] as const;
export type LifecycleTab = (typeof LIFECYCLE_TABS)[number];
