import { screen, within } from "@testing-library/react";
import { LuPhone } from "react-icons/lu";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/render";

import { ChecklistCard } from "../checklist-card";
import { IconButton } from "../icon-button";
import { ProgressSteps } from "../progress-steps";
import { SegmentedControl } from "../segmented-control";

describe("ProgressSteps", () => {
  const steps = [
    { label: "Draft", detail: "Prepared" },
    { label: "Review" },
    { label: "Paid" },
  ];

  it("says what is done and where it is now", () => {
    renderWithProviders(
      <ProgressSteps label="Payroll" steps={steps} current={1} />
    );
    const list = screen.getByRole("list", { name: "Payroll" });
    const [draft, review, paid] = within(list).getAllByRole("listitem");
    expect(draft).toHaveTextContent("Draft (done)Prepared");
    expect(draft).not.toHaveAttribute("aria-current");
    expect(review).toHaveAttribute("aria-current", "step");
    expect(paid).toHaveTextContent("3Paid");
    expect(paid).not.toHaveAttribute("aria-current");
  });

  it("has no current step when everything is done", () => {
    renderWithProviders(
      <ProgressSteps label="Payroll" steps={steps} current={3} />
    );
    expect(screen.getAllByText("(done)")).toHaveLength(3);
    for (const item of screen.getAllByRole("listitem")) {
      expect(item).not.toHaveAttribute("aria-current");
    }
  });
});

describe("SegmentedControl", () => {
  const options = [
    { value: "hrm", label: "HRM" },
    { value: "crm", label: "CRM" },
    { value: "pos", label: "POS", unavailable: "Not in your plan" },
  ];

  it("changes to another choice, and never to none", async () => {
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <SegmentedControl
        label="Modules"
        options={options}
        value="hrm"
        onChange={onChange}
      />
    );
    expect(
      screen.getByRole("radiogroup", { name: "Modules" })
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "HRM" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "HRM" }));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "CRM" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("crm");
  });

  it("explains a choice that is switched off, to the keyboard too", async () => {
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <SegmentedControl
        label="Modules"
        options={options}
        value="hrm"
        onChange={onChange}
      />
    );
    const pos = screen.getByRole("radio", { name: "POS" });
    expect(pos).toHaveAttribute("aria-disabled", "true");
    await user.tab();
    await user.keyboard("{ArrowLeft}");
    expect(pos).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Not in your plan"
    );
    await user.click(pos);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("ChecklistCard", () => {
  const items = [
    {
      id: "a",
      title: "Raise",
      detail: "Rahim",
      icon: LuPhone,
      tone: "warning" as const,
      isDone: true,
    },
    {
      id: "b",
      title: "New number",
      icon: LuPhone,
      tone: "info" as const,
      isDone: false,
    },
  ];

  it("counts, ticks and opens", async () => {
    const onToggle = vi.fn();
    const onOpen = vi.fn();
    const { user } = renderWithProviders(
      <ChecklistCard
        title="Flags"
        items={items}
        onToggle={onToggle}
        onOpen={onOpen}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 of 2");
    expect(screen.getByRole("checkbox", { name: "Raise" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "New number" }));
    expect(onToggle).toHaveBeenCalledWith("b", true);
    await user.click(screen.getByRole("button", { name: "Done: Raise" }));
    expect(onOpen).toHaveBeenCalledWith("a");
  });

  it("has no links when nothing opens", () => {
    renderWithProviders(
      <ChecklistCard title="Flags" items={items} onToggle={() => {}} />
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("IconButton", () => {
  it("can carry a dot", () => {
    renderWithProviders(
      <IconButton label="Notifications, 1 new" hasDot>
        <LuPhone />
      </IconButton>
    );
    const button = screen.getByRole("button", { name: "Notifications, 1 new" });
    expect(button.querySelector("[data-slot=dot]")).not.toBeNull();
  });
});
