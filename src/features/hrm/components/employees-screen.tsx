"use client";

import type { Route } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { LuDownload, LuPlus, LuUpload } from "react-icons/lu";

import { AvatarWithName } from "@/components/shared/avatar-with-name";
import { Code } from "@/components/shared/code";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  toListQuery,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { LoadingButton } from "@/components/shared/loading-button";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { formatCalendarDate } from "@/lib/date";

import { useChoices } from "../hooks/use-choices";
import { useOrgOptions } from "../hooks/use-org-options";
import { useExportEmployeesMutation, useListEmployeesQuery } from "../hrm.api";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  type EmployeeFilter,
  type EmployeeListItem,
} from "../types/hrm.types";
import { EmployeeStatusBadge } from "./status";

const KNOWN = {
  filters: {
    search: filterRules.search,
    department_id: filterRules.id,
    branch_id: filterRules.id,
    legal_entity_id: filterRules.id,
    status: filterRules.oneOf(EMPLOYEE_STATUSES),
    employment_type: filterRules.oneOf(EMPLOYMENT_TYPES),
  },
  sorts: ["name", "employee_code", "join_date"],
};
const HIDDEN = ["work_email", "phone", "legal_entity", "manager"];

export const employeeHref = (id: string, tab = "overview") =>
  `/app/hrm/employees/${id}/${tab}` as Route;

function useColumns() {
  const t = useTranslations("hrm");
  return useMemo((): DataTableColumn<EmployeeListItem>[] => {
    const text = (
      id: "department" | "designation" | "branch" | "legal_entity" | "manager"
    ): DataTableColumn<EmployeeListItem> => ({
      id,
      header: t(`employees.columns.${id}`),
      cell: ({ row: { original } }) => original.job[id]?.name ?? "–",
    });
    return [
      {
        id: "name",
        header: t("employees.columns.name"),
        enableSorting: true,
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <Button
            variant="link"
            className="h-auto justify-start p-0 text-left whitespace-normal"
            asChild
          >
            <Link href={employeeHref(original.id)}>
              <AvatarWithName
                name={original.name}
                imageUrl={original.photo_url ?? undefined}
              />
            </Link>
          </Button>
        ),
      },
      {
        id: "employee_code",
        header: t("employees.columns.employee_code"),
        enableSorting: true,
        cell: ({ row: { original } }) => <Code>{original.employee_code}</Code>,
      },
      text("department"),
      text("designation"),
      text("branch"),
      {
        id: "status",
        header: t("employees.columns.status"),
        cell: ({ row: { original } }) => (
          <EmployeeStatusBadge status={original.status} />
        ),
      },
      {
        id: "employment_type",
        header: t("employees.columns.employment_type"),
        cell: ({ row: { original } }) =>
          t(`types.${original.job.employment_type}`),
      },
      {
        id: "join_date",
        header: t("employees.columns.join_date"),
        enableSorting: true,
        cell: ({ row: { original } }) => formatCalendarDate(original.join_date),
      },
      {
        id: "work_email",
        header: t("employees.columns.work_email"),
        cell: ({ row: { original } }) => original.work_email ?? "–",
      },
      {
        id: "phone",
        header: t("employees.columns.phone"),
        cell: ({ row: { original } }) => original.phone ?? "–",
      },
      text("legal_entity"),
      text("manager"),
    ];
  }, [t]);
}

/** Only for people who may see the organisation: the others cannot read its lists. */
function OrgFilterBar({ others }: { others: FilterDef[] }) {
  const t = useTranslations("hrm");
  const params = useTableParams(KNOWN);
  const canSeeNumbers = useCan()("hrm.employee.sensitive.read");
  const departments = useOrgOptions("departments");
  const branches = useOrgOptions("branches");
  const entities = useOrgOptions("legal-entities");
  return (
    <FilterBar
      values={params.filters}
      onChange={params.setFilters}
      searchLabel={t(
        canSeeNumbers ? "employees.searchAll" : "employees.search"
      )}
      filters={[
        {
          key: "department_id",
          label: t("employees.columns.department"),
          options: departments,
        },
        {
          key: "branch_id",
          label: t("employees.columns.branch"),
          options: branches,
        },
        ...others,
        {
          key: "legal_entity_id",
          label: t("employees.columns.legal_entity"),
          options: entities,
        },
      ]}
    />
  );
}

export function EmployeesScreen() {
  const t = useTranslations("hrm");
  const tp = useTranslations("pages.employees");
  const can = useCan();
  const act = useApiAction();
  const choices = useChoices();
  const params = useTableParams(KNOWN);
  const query = toListQuery(params);
  const filter: EmployeeFilter = { ...params.filters, sort: query.sort };
  const list = useListEmployeesQuery({ ...query, ...filter });
  const [exportList, exporting] = useExportEmployeesMutation();
  const columns = useColumns();
  const filters: FilterDef[] = [
    {
      key: "status",
      label: t("employees.columns.status"),
      options: choices("status_values", EMPLOYEE_STATUSES),
    },
    {
      key: "employment_type",
      label: t("employees.columns.employment_type"),
      options: choices("types", EMPLOYMENT_TYPES),
    },
  ];
  return (
    <>
      <PageHeader
        title={tp("title")}
        description={tp("description")}
        actions={
          <>
            {can("hrm.employee.import") ? (
              <Button variant="outline" asChild>
                <Link href="/app/hrm/employees/import">
                  <LuUpload aria-hidden />
                  {t("import.open")}
                </Link>
              </Button>
            ) : null}
            {can("hrm.employee.create") ? (
              <Button asChild>
                <Link href="/app/hrm/employees/new">
                  <LuPlus aria-hidden />
                  {t("employees.add")}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />
      <DataTable
        label={tp("title")}
        columns={columns}
        initiallyHidden={HIDDEN}
        data={list.data?.data}
        meta={list.data?.meta}
        params={params}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        error={list.error}
        onRefresh={list.refetch}
        toolbar={
          can("hrm.org.read") ? (
            <OrgFilterBar others={filters} />
          ) : (
            <FilterBar
              values={params.filters}
              onChange={params.setFilters}
              searchLabel={t("employees.search")}
              filters={filters}
            />
          )
        }
        actions={(shown) => (
          <LoadingButton
            variant="outline"
            isLoading={exporting.isLoading}
            onClick={() =>
              void act(
                exportList({ filter, columns: shown }),
                t("employees.exported")
              )
            }
          >
            <LuDownload aria-hidden />
            {t("employees.export")}
          </LoadingButton>
        )}
      />
    </>
  );
}
