import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { toast } from "@/lib/toast";
import { renderWithProviders } from "@/test/render";

import { ConfirmDialog } from "../confirm-dialog";
import { FilterBar } from "../filter-bar";
import { Modal } from "../modal";
import { NavTabs } from "../nav-tabs";
import { pageList, Pagination } from "../pagination";
import { SearchInput } from "../search-input";
import { FileDropzone } from "../upload/file-dropzone";

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/settings/users/42",
}));

describe("Modal", () => {
  it("has a title and a description, and closes with Escape", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderWithProviders(
      <Modal
        open
        onOpenChange={onOpenChange}
        title="Edit"
        description="Change it"
        footer={<b>foot</b>}
      >
        body
      </Modal>
    );
    const dialog = screen.getByRole("dialog", { name: "Edit" });
    expect(dialog).toHaveAccessibleDescription("Change it");
    expect(within(dialog).getByText("body")).toBeInTheDocument();
    expect(within(dialog).getByText("foot")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("ConfirmDialog", () => {
  const props = { open: true, title: "Remove?", description: "It is gone" };

  it("does the work only after a yes", async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    const { user } = renderWithProviders(
      <ConfirmDialog
        {...props}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        confirmLabel="Remove"
      />
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("stays open and locked while it works", () => {
    renderWithProviders(
      <ConfirmDialog
        {...props}
        isLoading
        onOpenChange={() => {}}
        onConfirm={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
  });
});

describe("SearchInput", () => {
  it("searches once, after the typing stops", async () => {
    const onSearch = vi.fn();
    const { user } = renderWithProviders(
      <SearchInput value="" onSearch={onSearch} delay={50} />
    );
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "rahim");
    await waitFor(() => expect(onSearch).toHaveBeenCalledWith("rahim"));
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("clears at once, and follows a value from outside", async () => {
    const onSearch = vi.fn();
    const { user, rerender } = renderWithProviders(
      <SearchInput value="old" onSearch={onSearch} />
    );
    rerender(<SearchInput value="new" onSearch={onSearch} />);
    expect(screen.getByRole("searchbox")).toHaveValue("new");
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onSearch).toHaveBeenCalledWith("");
  });
});

describe("FilterBar", () => {
  const filters = [
    {
      key: "status",
      label: "Status",
      options: [{ value: "active", label: "Active" }],
    },
  ];

  it("reports a choice, and null for all", async () => {
    const onChange = vi.fn();
    const { user, rerender } = renderWithProviders(
      <FilterBar filters={filters} values={{}} onChange={onChange} />
    );
    await user.click(screen.getByRole("combobox", { name: "Status" }));
    await user.click(screen.getByRole("option", { name: "Active" }));
    expect(onChange).toHaveBeenCalledWith({ status: "active" });
    rerender(
      <FilterBar
        filters={filters}
        values={{ status: "active" }}
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Status" }));
    await user.click(screen.getByRole("option", { name: "All" }));
    expect(onChange).toHaveBeenLastCalledWith({ status: null });
  });

  it("offers to clear only when something is set", async () => {
    const onChange = vi.fn();
    const { user, rerender } = renderWithProviders(
      <FilterBar filters={filters} values={{}} onChange={onChange} />
    );
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    rerender(
      <FilterBar
        filters={filters}
        values={{ search: "x" }}
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onChange).toHaveBeenCalledWith({ search: null, status: null });
  });
});

describe("Pagination", () => {
  it.each([
    [1, 1, [1]],
    [1, 5, [1, 2, null, 5]],
    [3, 5, [1, 2, 3, 4, 5]],
    [6, 12, [1, null, 5, 6, 7, null, 12]],
    [12, 12, [1, null, 11, 12]],
  ])("page %d of %d", (page, total, expected) => {
    expect(pageList(page, total)).toEqual(expected);
  });

  it("shows the range and moves between pages", async () => {
    const onPageChange = vi.fn();
    const meta = { page: 2, limit: 20, total: 45, total_pages: 3 };
    const { user } = renderWithProviders(
      <Pagination meta={meta} onPageChange={onPageChange} />
    );
    expect(screen.getByText("21–40 of 45")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Go to page 2" })
    ).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await user.click(screen.getByRole("button", { name: "Previous page" }));
    await user.click(screen.getByRole("button", { name: "Go to page 3" }));
    expect(onPageChange.mock.calls).toEqual([[3], [1], [3]]);
  });

  it("changes the number of rows", async () => {
    const onLimitChange = vi.fn();
    const { user } = renderWithProviders(
      <Pagination
        meta={{ page: 1, limit: 20, total: 0, total_pages: 0 }}
        onPageChange={() => {}}
        onLimitChange={onLimitChange}
      />
    );
    expect(screen.getByText("No entries")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "Rows per page" }));
    await user.click(screen.getByRole("option", { name: "50" }));
    expect(onLimitChange).toHaveBeenCalledWith(50);
  });
});

it("NavTabs marks the tab that the page is under", () => {
  renderWithProviders(
    <NavTabs
      label="People"
      tabs={[
        { href: "/app", label: "Home" },
        { href: "/app/settings/users", label: "Users" },
      ]}
    />
  );
  const tab = screen.getByRole("tab", { name: "Users" });
  expect(tab).toHaveAttribute("aria-selected", "true");
  expect(tab).toHaveAttribute("href", "/app/settings/users");
  expect(screen.getByRole("tab", { name: "Home" })).toHaveAttribute(
    "aria-selected",
    "false"
  );
});

describe("FileDropzone", () => {
  const photo = new File(["x"], "photo.png", { type: "image/png" });

  function setup(props: Partial<Parameters<typeof FileDropzone>[0]> = {}) {
    vi.stubGlobal(
      "URL",
      Object.assign(URL, {
        createObjectURL: () => "blob:photo",
        revokeObjectURL: () => {},
      })
    );
    const onChange = vi.fn();
    const error = vi.spyOn(toast, "error").mockReturnValue("");
    const view = renderWithProviders(
      <FileDropzone label="Photo" value={null} onChange={onChange} {...props} />
    );
    const input = view.container.querySelector("input");
    return { ...view, onChange, error, input: input as HTMLInputElement };
  }

  it("takes a file", async () => {
    const { user, input, onChange } = setup();
    await user.upload(input, photo);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(photo));
  });

  it("explains why a file is refused", async () => {
    const { user, input, onChange, error } = setup({ maxSizeMb: 0.000001 });
    await user.upload(
      input,
      new File(["too much"], "a.png", { type: "image/png" })
    );
    await waitFor(() =>
      expect(error).toHaveBeenCalledWith(expect.stringContaining("larger"))
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows the chosen file and removes it", async () => {
    const { user, onChange } = setup({ value: photo });
    expect(screen.getByText("photo.png")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove file" }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("shows progress, and cannot be changed meanwhile", () => {
    setup({ value: photo, progress: 40 });
    expect(screen.getByRole("progressbar")).toHaveAccessibleName(
      "Uploading 40%"
    );
    expect(screen.getByRole("button", { name: "Remove file" })).toBeDisabled();
  });
});
