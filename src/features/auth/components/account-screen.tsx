"use client";

import { useTranslations } from "next-intl";
import { LuShieldCheck, LuShieldOff } from "react-icons/lu";

import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { ProfileSection } from "@/features/users/components/profile-section";

import { useGetMeQuery } from "../auth.api";
import { PasswordForm } from "./password-form";
import { SessionsList } from "./sessions-list";

/** The same page for everyone, in both areas. It needs no permission. */
export function AccountScreen() {
  const t = useTranslations("account");
  const tp = useTranslations("pages.account");
  const { data: me, isLoading, error, refetch } = useGetMeQuery();

  if (isLoading) return <LoadingSkeleton variant="page" />;
  if (!me) return <ErrorState error={error} onRetry={refetch} />;

  const isOn = me.two_factor_required;
  const Icon = isOn ? LuShieldCheck : LuShieldOff;
  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SectionCard title={t("profile")}>
          <ProfileSection profile={me.user} />
        </SectionCard>
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <SectionCard title={t("password")} description={t("passwordHint")}>
            <PasswordForm />
          </SectionCard>
          <SectionCard
            title={t("twoFactor")}
            actions={
              <StatusBadge tone={isOn ? "success" : "neutral"}>
                {t(isOn ? "on" : "off")}
              </StatusBadge>
            }
          >
            <p className="flex gap-3 text-sm text-muted-foreground">
              <Icon className="size-5 shrink-0" aria-hidden />
              {t(isOn ? "twoFactorOn" : "twoFactorOff")}
            </p>
          </SectionCard>
        </div>
        <SectionCard
          title={t("sessions")}
          description={t("sessionsHint")}
          className="lg:col-span-2"
        >
          <SessionsList />
        </SectionCard>
      </div>
    </>
  );
}
