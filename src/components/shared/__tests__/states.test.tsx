import { screen, within } from "@testing-library/react";
import { Toaster } from "react-hot-toast";
import { LuDownload } from "react-icons/lu";
import { describe, expect, it, vi } from "vitest";

import { toast } from "@/lib/toast";
import { renderWithProviders } from "@/test/render";

import { DetailsList } from "../details-list";
import { FormError } from "../form/form-field";
import { LoadingButton } from "../loading-button";
import { PageHeader } from "../page-header";
import { Pagination } from "../pagination";
import { SegmentedControl } from "../segmented-control";

describe("LoadingButton", () => {
  it("puts the spinner where the icon was, and keeps the label", () => {
    const button = (isLoading: boolean) => (
      <LoadingButton isLoading={isLoading}>
        <LuDownload data-testid="icon" />
        Export
      </LoadingButton>
    );
    const { rerender } = renderWithProviders(button(false));
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    rerender(button(true));
    const loading = screen.getByRole("button", { name: "Export" });
    expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
    expect(loading.querySelectorAll("svg")).toHaveLength(1);
    expect(loading).toHaveAttribute("aria-busy", "true");
  });

  it("keeps a label that is an element", () => {
    renderWithProviders(
      <LoadingButton isLoading>
        <span>Save</span>
      </LoadingButton>
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});

it("PageHeader keeps the title and the actions in one row", () => {
  renderWithProviders(
    <PageHeader
      title="Users"
      description="Everyone"
      actions={<LoadingButton>Invite user</LoadingButton>}
    />
  );
  const row = screen.getByRole("heading", { level: 1 }).parentElement!;
  expect(
    within(row).getByRole("button", { name: "Invite user" })
  ).toBeVisible();
  expect(within(row).queryByText("Everyone")).not.toBeInTheDocument();
});

it("DetailsList pairs names with values, and shows a dash for nothing", () => {
  renderWithProviders(
    <DetailsList
      items={[
        { label: "Plan", value: "Trial" },
        { label: "Phone", value: null },
      ]}
    />
  );
  expect(screen.getAllByRole("term").map((x) => x.textContent)).toEqual([
    "Plan",
    "Phone",
  ]);
  expect(screen.getAllByRole("definition").map((x) => x.textContent)).toEqual([
    "Trial",
    "–",
  ]);
});

describe("FormError", () => {
  it("has an icon next to the message", () => {
    renderWithProviders(<FormError id="e" message="Fill this in" />);
    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent("Fill this in");
    expect(error).toHaveAttribute("id", "e");
    expect(error.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("is not there without a message", () => {
    renderWithProviders(<FormError />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

it("Pagination makes the current page stand out", () => {
  renderWithProviders(
    <Pagination
      meta={{ page: 2, limit: 20, total: 60, total_pages: 3 }}
      onPageChange={vi.fn()}
      onLimitChange={vi.fn()}
    />
  );
  const current = document.querySelector('[aria-current="page"]');
  expect(current).toHaveTextContent("2");
  expect(current).toHaveClass(
    "bg-brand-soft",
    "text-brand-soft-foreground",
    "font-semibold"
  );
});

it("SegmentedControl shows the choice on a card, in every variant", () => {
  for (const variant of ["default", "sidebar"] as const) {
    const { unmount } = renderWithProviders(
      <SegmentedControl
        label="View"
        variant={variant}
        value="list"
        onChange={vi.fn()}
        options={[
          { value: "list", label: "List" },
          { value: "board", label: "Board" },
        ]}
      />
    );
    const chosen = screen.getByRole("radio", { name: "List" });
    expect(chosen).toBeChecked();
    expect(chosen).toHaveClass(
      "data-[state=on]:bg-card",
      "data-[state=on]:shadow-card",
      "data-[state=on]:font-semibold"
    );
    unmount();
  }
});

it("an info toast has an icon like the others", async () => {
  renderWithProviders(<Toaster />);
  toast.info("Refreshed");
  const message = await screen.findByText("Refreshed");
  expect(message.parentElement?.querySelector("svg")).toBeInTheDocument();
});
