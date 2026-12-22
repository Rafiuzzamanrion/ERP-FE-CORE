import Link from "next/link";
import { useTranslations } from "next-intl";
import { LuCompass } from "react-icons/lu";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations();
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <EmptyState
        icon={LuCompass}
        title={t("states.notFoundTitle")}
        description={t("states.notFoundDescription")}
        action={
          <Button asChild>
            <Link href="/">{t("common.goHome")}</Link>
          </Button>
        }
      />
    </main>
  );
}
