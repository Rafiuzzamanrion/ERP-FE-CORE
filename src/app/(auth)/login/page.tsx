import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/login-form";
import { TextLink } from "@/features/auth/components/text-link";
import { isGoogleEnabled } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.login");
  return { title: t("title") };
}

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [t, params] = await Promise.all([
    getTranslations("auth.login"),
    searchParams,
  ]);
  return (
    <AuthCard
      title={t("title")}
      description={t("description")}
      footer={
        <>
          {t("noAccount")} <TextLink href="/register">{t("register")}</TextLink>
        </>
      }
    >
      <LoginForm
        next={first(params.next) ?? null}
        isGoogleEnabled={isGoogleEnabled()}
        initialError={first(params.code) ?? first(params.error)}
      />
    </AuthCard>
  );
}
