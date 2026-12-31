import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Route } from "next";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { renderWithProviders } from "@/test/render";

import { FormMultiSelect } from "../form/form-multi-select";
import { FormPerson } from "../form/form-person";
import { SchemaModal } from "../form/schema-modal";
import { NavTabs } from "../nav-tabs";
import { ProgressSteps } from "../progress-steps";

vi.mock("@/lib/toast", { spy: true });
vi.mock("next/navigation", () => import("@/test/navigation"));

describe("ProgressSteps, one below the other", () => {
  it("says which step was refused and shows what belongs to a step", () => {
    renderWithProviders(
      <ProgressSteps
        orientation="vertical"
        label="Approval"
        current={1}
        steps={[
          { label: "Manager", content: <p>Looks right</p> },
          { label: "HR", state: "failed" },
          { label: "Owner", state: "skipped" },
        ]}
      />
    );
    const [first, second, third] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Manager (done)");
    expect(first).toHaveTextContent("Looks right");
    expect(second).toHaveTextContent("HR (refused)");
    expect(third).toHaveTextContent("Owner (not needed)");
    expect(second).not.toHaveAttribute("aria-current");
  });
});

describe("NavTabs", () => {
  it("shows a count, and none for zero", () => {
    renderWithProviders(
      <NavTabs
        label="Approvals"
        tabs={[
          { href: "/a" as Route, label: "Waiting", count: 3 },
          { href: "/b" as Route, label: "Mine", count: 0 },
        ]}
      />
    );
    expect(screen.getByRole("tab", { name: "Waiting 3" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Mine" })).toBeVisible();
  });
});

function Choices({ onSubmit }: { onSubmit: (values: unknown) => void }) {
  const { control, handleSubmit } = useForm({
    defaultValues: { units: ["b"], person: "" },
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FormMultiSelect
        control={control}
        name="units"
        label="Branches"
        emptyLabel="All branches"
        options={[
          { value: "a", label: "Dhaka" },
          { value: "b", label: "Khulna" },
        ]}
      />
      <FormPerson
        control={control}
        name="person"
        label="Colleague"
        people={[{ id: "u2", name: "Karim" }]}
        isLoading={false}
        onSearch={() => undefined}
        searchLabel="Search people"
      />
      <Button type="submit">Send</Button>
    </form>
  );
}

describe("FormMultiSelect and FormPerson", () => {
  it("keeps the chosen values in the form", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<Choices onSubmit={onSubmit} />);
    const units = screen.getByRole("combobox", { name: "Branches" });
    expect(units).toHaveTextContent("Khulna");
    await user.click(units);
    await user.click(screen.getByRole("option", { name: "Khulna" }));
    expect(units).toHaveTextContent("All branches");
    await user.click(screen.getByRole("option", { name: "Dhaka" }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("combobox", { name: "Colleague" }));
    await user.click(screen.getByRole("option", { name: "Karim" }));
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({
      units: ["a"],
      person: "u2",
    });
  });
});

describe("SchemaModal", () => {
  it("puts an error of the API under its field, without the prefix", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderWithProviders(
      <SchemaModal
        title="Change"
        schema={z.object({ end: z.string() })}
        values={{ end: "x" }}
        prefix="changes."
        isLoading={false}
        saved={() => "Saved"}
        onClose={onClose}
        save={async () => ({
          error: {
            status: 422,
            data: {
              code: "VALIDATION_ERROR",
              errors: [{ field: "changes.end", message: "Choose a later day" }],
            },
          },
        })}
      >
        {(control) => (
          <FormMultiSelect
            control={control as never}
            name={"end" as never}
            label="End"
            options={[]}
          />
        )}
      </SchemaModal>
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Choose a later day")).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
  });
});
