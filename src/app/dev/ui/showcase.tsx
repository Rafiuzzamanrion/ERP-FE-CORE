"use client";

import { useTheme } from "next-themes";

import { PageHeader } from "@/components/shared/page-header";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { useIsClient } from "@/hooks/use-is-client";

import { Actions } from "./catalogue/actions";
import { Charts } from "./catalogue/charts";
import { Data } from "./catalogue/data";
import { Feedback } from "./catalogue/feedback";
import { Forms } from "./catalogue/forms";
import { Foundations } from "./catalogue/foundations";
import { Layout } from "./catalogue/shell";
import { Navigation } from "./catalogue/navigation";
import { Overlays } from "./catalogue/overlays";
import { Records } from "./catalogue/records";

const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

/** Every component in every state. The groups have screenshot tests: e2e/ui-kit.spec.ts. */
export function Showcase() {
  const { resolvedTheme, setTheme } = useTheme();
  // The server cannot know the theme.
  const isClient = useIsClient();
  const theme = themes.find(({ value }) => value === resolvedTheme)?.value;
  return (
    <main className="mx-auto max-w-6xl space-y-12 p-4 sm:p-8">
      <PageHeader
        title="UI kit"
        description="Every component in every state. Hover and focus are frozen where it says so."
      />
      <div
        data-slot="kit-bar"
        className="sticky top-0 z-20 -mx-4 flex justify-end border-b bg-background px-4 py-3 sm:-mx-8 sm:px-8"
      >
        <SegmentedControl
          label="Theme of this page"
          value={isClient ? (theme ?? null) : null}
          onChange={setTheme}
          options={[...themes]}
        />
      </div>
      <Foundations />
      <Actions />
      <Forms />
      <Feedback />
      <Overlays />
      <Navigation />
      <Data />
      <Records />
      <Charts />
      <Layout />
    </main>
  );
}
