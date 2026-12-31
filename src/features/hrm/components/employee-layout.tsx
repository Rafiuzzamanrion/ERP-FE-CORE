"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { LuChevronDown, LuTrash2 } from "react-icons/lu";

import { PictureAvatar } from "@/components/shared/avatar-with-name";
import { Code } from "@/components/shared/code";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Modal } from "@/components/shared/modal";
import { NavTabs } from "@/components/shared/nav-tabs";
import { PageHeader } from "@/components/shared/page-header";
import { ImageUpload } from "@/components/shared/upload/image-upload";
import { useConfirm } from "@/components/shared/use-confirm";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";

import {
  useDeleteEmployeeMutation,
  useGetEmployeeQuery,
  useSetPhotoMutation,
} from "../hrm.api";
import { typesFor } from "../schemas/lifecycle.schema";
import {
  EMPLOYEE_TABS,
  type Employee,
  type EmployeeTab,
  type LifecycleType,
} from "../types/hrm.types";
import { employeeHref } from "./employees-screen";
import { LifecycleModal } from "./lifecycle-modal";
import { EmployeeStatusBadge } from "./status";

/** Tabs that need more than seeing the employee. */
const NEEDS: Partial<Record<EmployeeTab, string>> = {
  documents: "hrm.document.read",
  changes: "hrm.lifecycle.read",
};

/** What the person may ask for, for this employee. */
function LifecycleMenu({ employee }: { employee: Employee }) {
  const t = useTranslations("hrm.lifecycle");
  const [type, setType] = useState<LifecycleType | null>(null);
  const types = typesFor(employee);
  if (!useCan()("hrm.lifecycle.request") || types.length === 0) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>
            {t("actions")}
            <LuChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {types.map((name) => (
            <DropdownMenuItem key={name} onSelect={() => setType(name)}>
              {t(`types.${name}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {type ? (
        <LifecycleModal
          employeeId={employee.id}
          type={type}
          onClose={() => setType(null)}
        />
      ) : null}
    </>
  );
}

function PhotoModal({
  employee,
  onClose,
}: {
  employee: Employee;
  onClose: () => void;
}) {
  const t = useTranslations("hrm.employee");
  const act = useApiAction();
  const [setPhoto] = useSetPhotoMutation();
  const save = (file: File | null) =>
    act(
      setPhoto({ id: employee.id, file }),
      t(file ? "photoSaved" : "photoRemoved")
    );
  return (
    <Modal
      open
      onOpenChange={onClose}
      title={t("changePhoto")}
      description={t("photoHint")}
    >
      <ImageUpload
        label={t("photo")}
        hasImage={employee.photo_url !== null}
        preview={
          <PictureAvatar name={employee.name} imageUrl={employee.photo_url} />
        }
        onSave={save}
        onRemove={() => save(null)}
      />
    </Modal>
  );
}

function EmployeeHeader({ employee }: { employee: Employee }) {
  const t = useTranslations("hrm.employee");
  const router = useRouter();
  const can = useCan();
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [remove] = useDeleteEmployeeMutation();
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const { id, name } = employee;

  const askToDelete = () =>
    ask({
      title: t("deleteTitle", { name }),
      description: t("deleteHint"),
      confirmLabel: t("delete"),
      isDestructive: true,
      run: async () => {
        if (await act(remove(id), t("deleted", { name }))) {
          router.push("/app/hrm/employees");
        }
      },
    });

  return (
    <div className="flex items-start gap-4">
      <PictureAvatar name={name} imageUrl={employee.photo_url} />
      <PageHeader
        className="min-w-0 flex-1"
        title={name}
        description={`${employee.job.designation.name} · ${employee.job.department.name}`}
        status={<EmployeeStatusBadge status={employee.status} />}
        meta={<Code>{employee.employee_code}</Code>}
        actions={
          <>
            {can("hrm.employee.update") ? (
              <Button variant="outline" onClick={() => setIsPhotoOpen(true)}>
                {t("changePhoto")}
              </Button>
            ) : null}
            {employee.can_delete && can("hrm.employee.create") ? (
              <Button variant="outline" onClick={askToDelete}>
                <LuTrash2 aria-hidden />
                {t("delete")}
              </Button>
            ) : null}
            <LifecycleMenu employee={employee} />
          </>
        }
      />
      {isPhotoOpen ? (
        <PhotoModal employee={employee} onClose={() => setIsPhotoOpen(false)} />
      ) : null}
      {dialog}
    </div>
  );
}

/** The header and the tabs around every page of one employee. */
export function EmployeeLayout({
  employeeId,
  children,
}: {
  employeeId: string;
  children: ReactNode;
}) {
  const t = useTranslations("hrm");
  const can = useCan();
  const { data, isLoading } = useGetEmployeeQuery(employeeId);
  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!data) {
    return (
      <ErrorState
        title={t("employee.notFound")}
        description=""
        action={
          <Button variant="outline" asChild>
            <Link href="/app/hrm/employees">{t("employees.backToList")}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <>
      <EmployeeHeader employee={data} />
      <NavTabs
        label={t("employee.tabs")}
        tabs={EMPLOYEE_TABS.filter((tab) =>
          can(NEEDS[tab] ?? "hrm.employee.read")
        ).map((tab) => ({
          href: employeeHref(employeeId, tab),
          label: t(`employee.${tab}`),
        }))}
      />
      {children}
    </>
  );
}
