"use client";

import type { Route } from "next";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LuPlus } from "react-icons/lu";

import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { NavTabs } from "@/components/shared/nav-tabs";
import { OrgTree } from "@/components/shared/org-tree";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { useCan } from "@/hooks/use-can";

import { useGetOrgChartQuery } from "../hrm.api";
import {
  ORG_CHART,
  ORG_KINDS,
  type OrgKind,
  type OrgTab,
} from "../types/hrm.types";
import { DepartmentTree, ORG_PARAMS, OrgTable } from "./org-list";
import { OrgUnitModal } from "./org-unit-modal";

/** Who reports to whom today. */
function OrgChart() {
  const t = useTranslations("hrm.org");
  const { data, isLoading, error, refetch } = useGetOrgChartQuery();
  const nodes = useMemo(
    () =>
      data?.map((person) => ({
        id: person.id,
        parentId: person.manager_id,
        name: person.name,
        detail: `${person.designation} · ${person.department}`,
        imageUrl: person.photo_url,
        keywords: person.employee_code,
      })),
    [data]
  );
  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!nodes) return <ErrorState error={error} onRetry={refetch} />;
  return (
    <OrgTree label={t("chart")} nodes={nodes} searchLabel={t("chartSearch")} />
  );
}

function OrgContent({ kind }: { kind: OrgKind }) {
  const { state } = useTableParams(ORG_PARAMS).filters;
  // A tree of archived departments would miss the ones above them.
  return kind === "departments" && !state ? (
    <DepartmentTree />
  ) : (
    <OrgTable kind={kind} />
  );
}

export function OrganizationScreen({ tab }: { tab: OrgTab }) {
  const t = useTranslations("hrm");
  const tp = useTranslations("pages.organization");
  const canManage = useCan()("hrm.org.manage");
  const [isAdding, setIsAdding] = useState(false);
  return (
    <>
      <PageHeader
        title={tp("title")}
        description={tp("description")}
        actions={
          canManage && tab !== ORG_CHART ? (
            <Button onClick={() => setIsAdding(true)}>
              <LuPlus aria-hidden />
              {t(`kinds.${tab}.add`)}
            </Button>
          ) : null
        }
      />
      <NavTabs
        label={t("org.tabs")}
        tabs={[
          ...ORG_KINDS.map((kind) => ({
            href: `/app/hrm/organization/${kind}` as Route,
            label: t(`kinds.${kind}.tab`),
          })),
          {
            href: `/app/hrm/organization/${ORG_CHART}` as Route,
            label: t("org.chart"),
          },
        ]}
      />
      {tab === ORG_CHART ? <OrgChart /> : <OrgContent key={tab} kind={tab} />}
      {isAdding && tab !== ORG_CHART ? (
        <OrgUnitModal kind={tab} onClose={() => setIsAdding(false)} />
      ) : null}
    </>
  );
}
