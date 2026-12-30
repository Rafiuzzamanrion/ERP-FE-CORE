"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";

import { PictureAvatar } from "@/components/shared/avatar-with-name";
import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { FormPhone } from "@/components/shared/form/form-phone";
import { FormSwitch } from "@/components/shared/form/form-switch";
import { FormTimezone } from "@/components/shared/form/form-timezone";
import { ImageUpload } from "@/components/shared/upload/image-upload";
import { useApiAction } from "@/hooks/use-api-action";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { useSaveOrgMutation, useSetEntityLogoMutation } from "../hrm.api";
import {
  hasField,
  orgBody,
  orgSchema,
  orgValues,
  type OrgValues,
} from "../schemas/organization.schema";
import type { OrgKind, OrgUnit } from "../types/hrm.types";
import { AddressFields } from "./address-fields";
import { FormOrgUnit } from "./form-org-unit";
import { FormEmployee, toPerson } from "./form-person";

const FIELD_NAMES = Object.keys(orgValues()) as FieldPath<OrgValues>[];

function EntityLogo({ row }: { row: OrgUnit }) {
  const t = useTranslations("hrm.org");
  const act = useApiAction();
  const [setLogo] = useSetEntityLogoMutation();
  // The row is from before the dialog opened.
  const [hasLogo, setHasLogo] = useState(Boolean(row.logo_url));
  const save = async (file: File | null) => {
    const isDone = await act(
      setLogo({ id: row.id, file }),
      t(file ? "logoSaved" : "logoRemoved")
    );
    if (isDone) setHasLogo(file !== null);
    return isDone;
  };
  return (
    <ImageUpload
      label={t("logo")}
      hasImage={hasLogo}
      preview={
        <PictureAvatar
          name={row.name}
          imageUrl={hasLogo ? (row.logo_url ?? null) : null}
        />
      }
      onSave={save}
      onRemove={() => save(null)}
    />
  );
}

interface OrgUnitModalProps {
  kind: OrgKind;
  /** What to change. Without it, the form adds one. */
  row?: OrgUnit;
  onClose: () => void;
}

export function OrgUnitModal({ kind, row, onClose }: OrgUnitModalProps) {
  const t = useTranslations("hrm");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [save, { isLoading }] = useSaveOrgMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(orgSchema(kind, tv)),
    defaultValues: orgValues(row),
  });
  const has = (name: string) => hasField(kind, name);

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { data, error } = await save({
      kind,
      id: row?.id,
      body: orgBody(kind, values),
    });
    if (error) {
      setAlert(applyApiError(error, { fields: FIELD_NAMES, setError, t: te }));
      return;
    }
    toast.success(t(row ? "org.updated" : "org.created", { name: data.name }));
    onClose();
  });

  const savedHint = (value: string | null | undefined) =>
    value ? t("org.keepNumber", { value }) : undefined;

  return (
    <FormModal
      title={t(row ? `kinds.${kind}.edit` : `kinds.${kind}.add`)}
      submitLabel={t(row ? "save" : "add")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      {kind === "legal-entities" && row ? <EntityLogo row={row} /> : null}
      <FormInput
        control={control}
        name="name"
        label={t("org.fields.name")}
        autoComplete="off"
        required
      />
      {has("short_name") ? (
        <FormInput
          control={control}
          name="short_name"
          label={t("org.fields.short_name")}
          autoComplete="off"
        />
      ) : null}
      {has("code") ? (
        <FormInput
          control={control}
          name="code"
          label={t("org.fields.code")}
          autoComplete="off"
          required
        />
      ) : null}
      {has("tin") ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput
            control={control}
            name="tin"
            label={t("org.fields.tin")}
            hint={savedHint(row?.tin)}
            inputMode="numeric"
            autoComplete="off"
          />
          <FormInput
            control={control}
            name="bin"
            label={t("org.fields.bin")}
            hint={savedHint(row?.bin)}
            inputMode="numeric"
            autoComplete="off"
          />
        </div>
      ) : null}
      {has("legal_entity_id") ? (
        <FormOrgUnit
          control={control}
          name="legal_entity_id"
          kind="legal-entities"
          current={row?.legal_entity}
          label={t("org.fields.legal_entity_id")}
          required
        />
      ) : null}
      {has("phone") ? (
        <FormPhone
          control={control}
          name="phone"
          label={t("org.fields.phone")}
        />
      ) : null}
      {has("timezone") ? (
        <FormTimezone
          control={control}
          name="timezone"
          label={t("org.fields.timezone")}
          required
        />
      ) : null}
      {has("parent_id") ? (
        <FormOrgUnit
          control={control}
          name="parent_id"
          kind="departments"
          current={row?.parent}
          except={row?.id}
          label={t("org.fields.parent_id")}
        />
      ) : null}
      {has("head_employee_id") ? (
        <FormEmployee
          control={control}
          name="head_employee_id"
          current={row?.head && toPerson(row.head)}
          label={t("org.fields.head_employee_id")}
        />
      ) : null}
      {has("cost_centre_id") ? (
        <FormOrgUnit
          control={control}
          name="cost_centre_id"
          kind="cost-centres"
          current={row?.cost_centre}
          label={t("org.fields.cost_centre_id")}
        />
      ) : null}
      {has("grade_id") ? (
        <FormOrgUnit
          control={control}
          name="grade_id"
          kind="grades"
          current={row?.grade}
          label={t("org.fields.grade_id")}
        />
      ) : null}
      {has("rank") ? (
        <>
          <FormInput
            control={control}
            name="rank"
            label={t("org.fields.rank")}
            hint={t("org.rankHint")}
            inputMode="numeric"
            autoComplete="off"
            required
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormInput
              control={control}
              name="salary_min"
              label={t("org.fields.salary_min")}
              hint={t("org.taka")}
              inputMode="decimal"
              autoComplete="off"
            />
            <FormInput
              control={control}
              name="salary_max"
              label={t("org.fields.salary_max")}
              hint={t("org.taka")}
              inputMode="decimal"
              autoComplete="off"
            />
          </div>
        </>
      ) : null}
      {has("address") ? (
        <AddressFields
          control={control}
          name="address"
          legend={t("address.title")}
        />
      ) : null}
      {has("is_default") ? (
        <FormSwitch
          control={control}
          name="is_default"
          label={t("org.makeDefault")}
          disabled={row?.is_default}
        />
      ) : null}
    </FormModal>
  );
}
