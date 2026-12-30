"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormCombobox } from "@/components/shared/form/form-combobox";
import { FormModal } from "@/components/shared/form/form-modal";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { useSaveOrgMutation } from "../hrm.api";
import type { DepartmentNode, OrgUnit } from "../types/hrm.types";

/** The department itself and everything below it: none of them can be above it. */
function withAllBelow(nodes: DepartmentNode[], id: string) {
  const inside = new Set([id]);
  for (let size = 0; size < inside.size;) {
    size = inside.size;
    for (const node of nodes) {
      if (node.parent_id && inside.has(node.parent_id)) inside.add(node.id);
    }
  }
  return inside;
}

interface MoveDepartmentModalProps {
  row: OrgUnit;
  nodes: DepartmentNode[];
  onClose: () => void;
}

export function MoveDepartmentModal({
  row,
  nodes,
  onClose,
}: MoveDepartmentModalProps) {
  const t = useTranslations("hrm.org");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [save, { isLoading }] = useSaveOrgMutation();
  const { control, handleSubmit, setError } = useForm({
    defaultValues: { parent_id: row.parent?.id ?? "" },
  });
  const inside = withAllBelow(nodes, row.id);

  const submit = handleSubmit(async ({ parent_id }) => {
    setAlert(null);
    const { error } = await save({
      kind: "departments",
      id: row.id,
      body: {
        name: row.name,
        code: row.code,
        head_employee_id: row.head?.id ?? null,
        cost_centre_id: row.cost_centre?.id ?? null,
        parent_id: parent_id || null,
      },
    });
    if (error) {
      setAlert(
        applyApiError(error, { fields: ["parent_id"], setError, t: te })
      );
      return;
    }
    toast.success(t("moved", { name: row.name }));
    onClose();
  });

  return (
    <FormModal
      title={t("moveTitle", { name: row.name })}
      description={t("moveHint", { name: row.name })}
      submitLabel={t("move")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormCombobox
        control={control}
        name="parent_id"
        label={t("fields.parent_id")}
        emptyLabel={t("top")}
        options={nodes
          .filter(({ id }) => !inside.has(id))
          .map(({ id, name, code }) => ({
            value: id,
            label: `${name} (${code})`,
          }))}
      />
    </FormModal>
  );
}
