"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { LuCalendarClock, LuHistory, LuPlus, LuUsers } from "react-icons/lu";

import { AvatarWithName } from "@/components/shared/avatar-with-name";
import { DateTime } from "@/components/shared/date-time";
import { DetailsList } from "@/components/shared/details-list";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { MaskedValue } from "@/components/shared/masked-value";
import { RowMenu } from "@/components/shared/row-menu";
import { SectionCard } from "@/components/shared/section-card";
import { Timeline } from "@/components/shared/timeline";
import { useConfirm } from "@/components/shared/use-confirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { formatCalendarDate } from "@/lib/date";

import {
  useCancelJobMutation,
  useClearNumberMutation,
  useDeleteContactMutation,
  useGetEmployeeQuery,
  useListContactsQuery,
  useListCustomFieldsQuery,
  useListJobHistoryQuery,
  useRevealNumberMutation,
} from "../hrm.api";
import {
  PERSONAL_NUMBERS,
  type Contact,
  type Employee,
  type EmployeeTab as TabName,
  type Job,
  type JobRow,
  type PersonalNumber,
} from "../types/hrm.types";
import { useReveal } from "../hooks/use-reveal";
import { addressText } from "./address-fields";
import { ChangesTab } from "./changes-tab";
import { DocumentsTab } from "./documents-tab";
import {
  ContactModal,
  CustomModal,
  JobChangeModal,
  PersonalModal,
  ReachModal,
  WorkModal,
} from "./employee-modals";

interface TabProps {
  employee: Employee;
}

const dayOf = (value: string | null) =>
  value ? formatCalendarDate(value) : "–";

/** A card with an Edit button for the people who may change it. */
function EditableCard({
  title,
  description,
  editLabel,
  modal,
  children,
}: {
  title: string;
  description?: string;
  editLabel: string;
  modal: (onClose: () => void) => ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("hrm");
  const canEdit = useCan()("hrm.employee.update");
  const [isOpen, setIsOpen] = useState(false);
  return (
    <SectionCard
      title={title}
      description={description}
      actions={
        canEdit ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={editLabel}
            onClick={() => setIsOpen(true)}
          >
            {t("edit")}
          </Button>
        ) : null
      }
    >
      {children}
      {isOpen ? modal(() => setIsOpen(false)) : null}
    </SectionCard>
  );
}

function JobDetails({ job }: { job: Job }) {
  const t = useTranslations("hrm");
  return (
    <DetailsList
      items={[
        { label: t("fields.designation_id"), value: job.designation.name },
        { label: t("fields.department_id"), value: job.department.name },
        { label: t("fields.branch_id"), value: job.branch.name },
        { label: t("fields.legal_entity_id"), value: job.legal_entity.name },
        {
          label: t("fields.manager_employee_id"),
          value: job.manager ? (
            <AvatarWithName
              name={job.manager.name}
              detail={job.manager.employee_code}
              imageUrl={job.manager.photo_url ?? undefined}
            />
          ) : (
            "–"
          ),
        },
        {
          label: t("fields.employment_type"),
          value: t(`types.${job.employment_type}`),
        },
        { label: t("fields.grade_id"), value: job.grade?.name ?? "–" },
        {
          label: t("fields.cost_centre_id"),
          value: job.cost_centre?.name ?? "–",
        },
      ]}
    />
  );
}

function OverviewTab({ employee }: TabProps) {
  const t = useTranslations("hrm");
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <SectionCard title={t("employee.current")}>
        <JobDetails job={employee.job} />
      </SectionCard>
      <EditableCard
        title={t("employee.work")}
        editLabel={t("employee.editWork")}
        modal={(onClose) => <WorkModal employee={employee} onClose={onClose} />}
      >
        <DetailsList
          items={[
            {
              label: t("fields.join_date"),
              value: dayOf(employee.join_date),
            },
            {
              label: t("fields.status"),
              value: t(`status_values.${employee.status}`),
            },
            {
              label: t("fields.contract_end_date"),
              value: dayOf(employee.contract_end_date),
            },
            {
              label: t("employee.account"),
              value: t(
                employee.user_id ? "employee.linked" : "employee.notLinked"
              ),
            },
            {
              label: t("fields.work_email"),
              value: employee.work_email ?? "–",
            },
            { label: t("fields.phone"), value: employee.phone ?? "–" },
          ]}
        />
      </EditableCard>
    </div>
  );
}

function JobTab({ employee }: TabProps) {
  const t = useTranslations("hrm.job");
  const canEdit = useCan()("hrm.employee.update");
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [cancel] = useCancelJobMutation();
  const [changing, setChanging] = useState<"plan" | "correct" | null>(null);
  const { data, isLoading, error, refetch } = useListJobHistoryQuery(
    employee.id
  );

  const askToCancel = (row: JobRow) =>
    ask({
      title: t("cancelTitle"),
      description: t("cancelHint"),
      confirmLabel: t("cancel"),
      isDestructive: true,
      run: () =>
        act(cancel({ id: employee.id, jobId: row.id }), t("cancelled")),
    });

  const periodOf = ({ effective_from, effective_to, state }: JobRow) => {
    const from = formatCalendarDate(effective_from);
    if (effective_to) {
      return t("period", { from, to: formatCalendarDate(effective_to) });
    }
    return t(state === "planned" ? "from" : "since", { from });
  };

  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!data) return <ErrorState error={error} onRetry={refetch} />;
  const newestFirst = data.toSorted((a, b) =>
    b.effective_from.localeCompare(a.effective_from)
  );
  return (
    <>
      <SectionCard
        title={t("history")}
        actions={
          canEdit ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setChanging("correct")}
              >
                <LuHistory aria-hidden />
                {t("correct")}
              </Button>
              <Button size="sm" onClick={() => setChanging("plan")}>
                <LuCalendarClock aria-hidden />
                {t("plan")}
              </Button>
            </>
          ) : null
        }
      >
        <Timeline
          label={t("history")}
          items={newestFirst.map((row) => ({
            id: row.id,
            state: row.state,
            title: `${row.designation.name} · ${row.department.name}`,
            when: periodOf(row),
            actions:
              canEdit && row.can_cancel ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => askToCancel(row)}
                >
                  {t("cancel")}
                </Button>
              ) : undefined,
            children: (
              <div className="space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{t(`reasons.${row.reason}`)}</Badge>
                  <DateTime value={row.created_at} format="date" />
                  {row.created_by ? (
                    <span>{t("by", { name: row.created_by })}</span>
                  ) : null}
                </p>
                {row.note ? <p className="text-sm">{row.note}</p> : null}
                <JobDetails job={row} />
              </div>
            ),
          }))}
        />
      </SectionCard>
      {changing ? (
        <JobChangeModal
          employee={employee}
          job={employee.job}
          isPlan={changing === "plan"}
          onClose={() => setChanging(null)}
        />
      ) : null}
      {dialog}
    </>
  );
}

function PersonalTab({ employee }: TabProps) {
  const t = useTranslations("hrm");
  const can = useCan();
  const canSeeNumbers = can("hrm.employee.sensitive.read");
  const canClear = canSeeNumbers && can("hrm.employee.update");
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [reveal] = useRevealNumberMutation();
  const [clear] = useClearNumberMutation();
  const show = useReveal();
  const number = (field: PersonalNumber) => ({
    label: t(`fields.${field}`),
    value: (
      <MaskedValue
        // Another employee's number must not stay on the page.
        key={`${employee.id}-${employee[field]}`}
        label={t(`fields.${field}`)}
        value={employee[field]}
        onReveal={
          canSeeNumbers
            ? () => show(reveal({ id: employee.id, field }))
            : undefined
        }
        onClear={
          canClear
            ? () => {
                const label = t(`fields.${field}`);
                ask({
                  title: t("clearNumber.title", { label }),
                  description: t("clearNumber.description"),
                  confirmLabel: t("clearNumber.confirm"),
                  isDestructive: true,
                  run: () =>
                    act(
                      clear({ id: employee.id, field }),
                      t("clearNumber.done", { label })
                    ),
                });
              }
            : undefined
        }
      />
    ),
  });
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <EditableCard
        title={t("employee.personal")}
        editLabel={t("employee.editPersonal")}
        modal={(onClose) => (
          <PersonalModal employee={employee} onClose={onClose} />
        )}
      >
        <DetailsList
          items={[
            { label: t("fields.first_name"), value: employee.first_name },
            { label: t("fields.last_name"), value: employee.last_name || "–" },
            { label: t("fields.name_bn"), value: employee.name_bn ?? "–" },
            {
              label: t("fields.date_of_birth"),
              value: dayOf(employee.date_of_birth),
            },
            {
              label: t("fields.gender"),
              value: employee.gender ? t(`genders.${employee.gender}`) : "–",
            },
            {
              label: t("fields.marital_status"),
              value: employee.marital_status
                ? t(`maritals.${employee.marital_status}`)
                : "–",
            },
            {
              label: t("fields.blood_group"),
              value: employee.blood_group ?? "–",
            },
            {
              label: t("fields.festival_group"),
              value: employee.festival_group
                ? t(`festivals.${employee.festival_group}`)
                : "–",
            },
          ]}
        />
      </EditableCard>
      <SectionCard
        title={t("employee.numbers")}
        description={canSeeNumbers ? t("employee.numbersHint") : undefined}
      >
        <DetailsList items={PERSONAL_NUMBERS.map(number)} />
      </SectionCard>
      {dialog}
    </div>
  );
}

function EmergencyContacts({ employeeId }: { employeeId: string }) {
  const t = useTranslations("hrm");
  const canEdit = useCan()("hrm.employee.update");
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [remove] = useDeleteContactMutation();
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const { data, isLoading, error, refetch } = useListContactsQuery(employeeId);
  const actions = [
    { label: t("edit"), onSelect: (contact: Contact) => setEditing(contact) },
    {
      label: t("employee.removeContact"),
      isDestructive: true,
      onSelect: ({ id, name }: Contact) =>
        ask({
          title: t("employee.removeContactTitle", { name }),
          description: t("employee.removeContactHint"),
          confirmLabel: t("employee.removeContact"),
          isDestructive: true,
          run: () =>
            act(
              remove({ id: employeeId, contactId: id }),
              t("employee.contactRemoved")
            ),
        }),
    },
  ];
  return (
    <SectionCard
      title={t("employee.emergency")}
      actions={
        canEdit ? (
          <Button size="sm" variant="outline" onClick={() => setEditing("new")}>
            <LuPlus aria-hidden />
            {t("employee.addContact")}
          </Button>
        ) : null
      }
    >
      {isLoading ? <LoadingSkeleton /> : null}
      {!isLoading && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : null}
      {data?.length === 0 ? (
        <EmptyState icon={LuUsers} title={t("employee.noContacts")} />
      ) : null}
      {data?.length ? (
        <ul className="divide-y">
          {data.map((contact) => (
            <li
              key={contact.id}
              className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{contact.name}</p>
                <p className="text-muted-foreground">
                  {contact.relation} · {contact.phone}
                </p>
                {contact.address ? (
                  <p className="text-muted-foreground">{contact.address}</p>
                ) : null}
              </div>
              {canEdit ? (
                <RowMenu
                  row={contact}
                  actions={actions}
                  label={t("org.menuOf", { name: contact.name })}
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {editing ? (
        <ContactModal
          employeeId={employeeId}
          contact={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {dialog}
    </SectionCard>
  );
}

function ContactsTab({ employee }: TabProps) {
  const t = useTranslations("hrm");
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <EditableCard
        title={t("employee.reach")}
        editLabel={t("employee.editContact")}
        modal={(onClose) => (
          <ReachModal employee={employee} onClose={onClose} />
        )}
      >
        <DetailsList
          items={[
            {
              label: t("fields.work_email"),
              value: employee.work_email ?? "–",
            },
            {
              label: t("fields.personal_email"),
              value: employee.personal_email ?? "–",
            },
            { label: t("fields.phone"), value: employee.phone ?? "–" },
            {
              label: t("fields.alternate_phone"),
              value: employee.alternate_phone ?? "–",
            },
            {
              label: t("address.present"),
              value: addressText(employee.present_address) || "–",
            },
            {
              label: t("address.permanent"),
              value: addressText(employee.permanent_address) || "–",
            },
          ]}
        />
      </EditableCard>
      <EmergencyContacts employeeId={employee.id} />
    </div>
  );
}

function CustomTab({ employee }: TabProps) {
  const t = useTranslations("hrm");
  const { data, isLoading, error, refetch } = useListCustomFieldsQuery();
  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!data) return <ErrorState error={error} onRetry={refetch} />;

  const valueOf = (key: string, type: string) => {
    const value = employee.custom[key];
    if (value === undefined) return "–";
    if (typeof value === "boolean") {
      return t(value ? "employee.yes" : "employee.no");
    }
    return type === "date" ? formatCalendarDate(String(value)) : String(value);
  };
  // An archived field stays where it still has a value.
  const shown = data.filter(
    ({ archived_at, key }) => archived_at === null || key in employee.custom
  );
  if (shown.length === 0) {
    return (
      <EmptyState
        title={t("employees.customEmpty")}
        description={t("employees.customEmptyHint")}
      />
    );
  }
  const sections = [...new Set(shown.map(({ section }) => section))];
  return (
    <EditableCard
      title={t("employee.custom")}
      editLabel={t("employee.editCustom")}
      modal={(onClose) => (
        <CustomModal employee={employee} fields={data} onClose={onClose} />
      )}
    >
      <div className="space-y-5">
        {sections.map((section) => (
          <section key={section} className="space-y-2">
            {section ? (
              <h3 className="text-sm font-semibold">{section}</h3>
            ) : null}
            <DetailsList
              items={shown
                .filter((field) => field.section === section)
                .map(({ key, label, type, archived_at }) => ({
                  label: archived_at
                    ? t("employee.archivedField", { label })
                    : label,
                  value: valueOf(key, type),
                }))}
            />
          </section>
        ))}
      </div>
    </EditableCard>
  );
}

const TABS: Record<TabName, (props: TabProps) => ReactNode> = {
  overview: OverviewTab,
  job: JobTab,
  personal: PersonalTab,
  contacts: ContactsTab,
  documents: ({ employee }) => <DocumentsTab employeeId={employee.id} />,
  changes: ({ employee }) => <ChangesTab employeeId={employee.id} />,
  custom: CustomTab,
};

export function EmployeeTab({
  employeeId,
  tab,
}: {
  employeeId: string;
  tab: TabName;
}) {
  // The layout has asked for it already, and shows when it is missing.
  const { data } = useGetEmployeeQuery(employeeId);
  const Tab = TABS[tab];
  return data ? <Tab employee={data} /> : null;
}
