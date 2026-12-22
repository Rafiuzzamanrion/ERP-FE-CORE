import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export function TextLink({
  href,
  children,
}: {
  href: Route;
  children: ReactNode;
}) {
  return (
    <Button asChild variant="link" className="h-auto p-0 underline">
      <Link href={href}>{children}</Link>
    </Button>
  );
}
