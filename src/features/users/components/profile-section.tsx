"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { PictureAvatar } from "@/components/shared/avatar-with-name";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { FormPhone } from "@/components/shared/form/form-phone";
import { FormTimezone } from "@/components/shared/form/form-timezone";
import { LoadingButton } from "@/components/shared/loading-button";
import { ImageUpload } from "@/components/shared/upload/image-upload";
import { FieldGroup } from "@/components/ui/field";
import { useApiAction } from "@/hooks/use-api-action";
import { applyApiError } from "@/lib/error-messages";
import { DIAL_CODE } from "@/lib/phone";
import { toast } from "@/lib/toast";

import { profileSchema } from "../schemas/users.schema";
import type { Profile } from "../types/users.types";
import {
  useRemoveAvatarMutation,
  useSetAvatarMutation,
  useUpdateProfileMutation,
} from "../users.api";

type Schema = ReturnType<typeof profileSchema>;

/** The field shows +880 itself. */
const toLocal = (phone: string | null) =>
  phone?.startsWith(DIAL_CODE) ? phone.slice(DIAL_CODE.length) : (phone ?? "");

/** Name, picture, phone and time zone of the person who is signed in. */
export function ProfileSection({ profile }: { profile: Profile }) {
  const t = useTranslations("account");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const act = useApiAction();
  const [alert, setAlert] = useState<string | null>(null);
  const [update, { isLoading }] = useUpdateProfileMutation();
  const [setAvatar] = useSetAvatarMutation();
  const [removeAvatar] = useRemoveAvatarMutation();
  const { name, phone, timezone } = profile;
  const { control, handleSubmit, setError } = useForm<
    z.input<Schema>,
    unknown,
    z.output<Schema>
  >({
    resolver: zodResolver(profileSchema(tv)),
    values: { name, phone: toLocal(phone), timezone },
  });

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { error } = await update(values);
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["name", "phone", "timezone"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t("profileSaved"));
  });

  return (
    <div className="space-y-6">
      <ImageUpload
        label={t("picture")}
        hasImage={Boolean(profile.avatar_url)}
        preview={<PictureAvatar name={name} imageUrl={profile.avatar_url} />}
        onSave={(file) => act(setAvatar(file), t("pictureSaved"))}
        onRemove={() => act(removeAvatar(), t("pictureRemoved"))}
      />
      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-5">
          <FormAlert message={alert} />
          <FormInput
            control={control}
            name="name"
            label={t("fields.name")}
            autoComplete="name"
            required
          />
          <FormPhone control={control} name="phone" label={t("fields.phone")} />
          <FormTimezone
            control={control}
            name="timezone"
            label={t("fields.timezone")}
            hint={t("timezoneHint")}
          />
          <LoadingButton
            type="submit"
            isLoading={isLoading}
            className="self-start"
          >
            {t("save")}
          </LoadingButton>
        </FieldGroup>
      </form>
    </div>
  );
}
