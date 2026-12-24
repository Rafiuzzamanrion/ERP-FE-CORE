import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";
import { renderWithProviders } from "@/test/render";

import { DataTable, type DataTableColumn } from "../data-table/data-table";
import {
  changeTableParams,
  readTableParams,
  useTableParams,
} from "../data-table/use-table-params";

const navigation = vi.hoisted(() => ({ query: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/app/users",
  useRouter: () => ({ replace: navigation.replace }),
  useSearchParams: () => new URLSearchParams(navigation.query),
}));

interface Row {
  id: string;
  name: string;
  city: string;
}
const rows: Row[] = [
  { id: "1", name: "Rahim", city: "Dhaka" },
  { id: "2", name: "Fatema", city: "Sylhet" },
];
const columns: DataTableColumn<Row>[] = [
  { accessorKey: "name", header: "Name", enableSorting: true },
  { accessorKey: "city", header: "City" },
];
const meta = { page: 1, limit: 20, total: 45, total_pages: 3 };

type Props = Partial<Parameters<typeof DataTable<Row>>[0]>;

function People(props: Props) {
  const params = useTableParams();
  return (
    <DataTable
      label="People"
      columns={columns}
      data={rows}
      meta={meta}
      params={params}
      {...props}
    />
  );
}

const show = (props: Props = {}, query = "") => {
  navigation.query = query;
  return renderWithProviders(<People {...props} />);
};
const lastUrl = () => navigation.replace.mock.lastCall?.[0] as string;

beforeEach(() => navigation.replace.mockClear());

describe("table params", () => {
  it("reads the address, and distrusts it", () => {
    const read = (query: string) => readTableParams(new URLSearchParams(query));
    expect(read("page=3&limit=50&sort=-name&status=active")).toEqual({
      page: 3,
      limit: 50,
      sort: { id: "name", desc: true },
      filters: { status: "active" },
    });
    expect(read("page=-1&limit=9999&sort=&status=")).toEqual({
      page: 1,
      limit: 20,
      sort: null,
      filters: {},
    });
  });

  it("goes back to page 1 when anything else changes", () => {
    const params = new URLSearchParams("page=3&status=active");
    const change = (changes: Parameters<typeof changeTableParams>[1]) =>
      changeTableParams(params, changes).toString();
    expect(change({ status: null })).toBe("");
    expect(change({ search: "a" })).toBe("status=active&search=a");
    expect(change({ page: 4 })).toBe("page=4&status=active");
    expect(change({ page: 1 })).toBe("status=active");
  });
});

describe("DataTable", () => {
  it("shows the rows and the range", () => {
    show();
    const table = screen.getByRole("table", { name: "People" });
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(within(table).getByText("Sylhet")).toBeInTheDocument();
    expect(screen.getByText("1–20 of 45")).toBeInTheDocument();
  });

  it("lets the keyboard scroll a wide table", async () => {
    show();
    const area = screen.getByRole("region", { name: "People" });
    expect(area).toHaveAttribute("tabindex", "0");
    expect(area).toContainElement(screen.getByRole("table"));
  });

  it("sorts through the address: up, then down", async () => {
    const { user, unmount } = show();
    const sort = () => screen.getByRole("button", { name: "Sort by Name" });
    await user.click(sort());
    expect(lastUrl()).toBe("/app/users?sort=name");
    unmount();
    const again = show({}, "sort=name");
    expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveAttribute(
      "aria-sort",
      "ascending"
    );
    await again.user.click(sort());
    expect(lastUrl()).toBe("/app/users?sort=-name");
  });

  it("does not offer sorting that the API lacks", () => {
    show();
    expect(screen.queryByRole("button", { name: "Sort by City" })).toBeNull();
  });

  it("changes the page through the address", async () => {
    const { user } = show({}, "status=active");
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(lastUrl()).toBe("/app/users?status=active&page=2");
  });

  it("tells an empty list from an empty search", () => {
    const { unmount } = show({ data: [], emptyTitle: "No people yet" });
    expect(screen.getByText("No people yet")).toBeInTheDocument();
    unmount();
    show({ data: [], emptyTitle: "No people yet" }, "search=x");
    expect(screen.getByText("No results")).toBeInTheDocument();
  });

  it("shows loading and errors in place", async () => {
    const onRefresh = vi.fn();
    const { unmount } = show({ data: undefined, isLoading: true });
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Nothing here yet")).toBeNull();
    unmount();
    const { user } = show({ data: undefined, isError: true, onRefresh });
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("selects rows for a bulk action", async () => {
    const onExport = vi.fn();
    const { user } = show({
      bulkActions: (selected) => (
        <Button onClick={() => onExport(selected.map((row) => row.id))}>
          Export
        </Button>
      ),
    });
    expect(screen.queryByRole("button", { name: "Export" })).toBeNull();
    const boxes = screen.getAllByRole("checkbox", { name: "Select row" });
    await user.click(boxes[1] as HTMLElement);
    expect(screen.getByRole("status")).toHaveTextContent("1 selected");
    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(onExport).toHaveBeenLastCalledWith(["2"]);
    await user.click(screen.getByRole("checkbox", { name: /Select all/ }));
    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(onExport).toHaveBeenLastCalledWith(["1", "2"]);
  });

  it("offers each row only its own actions", async () => {
    const onSelect = vi.fn();
    const { user } = show({
      rowActions: [
        { label: "Open", onSelect },
        {
          label: "Remove",
          onSelect,
          isHidden: (row) => row.name === "Rahim",
        },
      ],
    });
    const buttons = screen.getAllByRole("button", { name: "Actions" });
    await user.click(buttons[0] as HTMLElement);
    expect(screen.queryByRole("menuitem", { name: "Remove" })).toBeNull();
    await user.click(screen.getByRole("menuitem", { name: "Open" }));
    expect(onSelect).toHaveBeenCalledWith(rows[0]);
    // The menus sit at the edge of the table.
    for (const cell of document.querySelectorAll("tbody td:last-child"))
      expect(cell).toHaveClass("text-end");
  });

  it("keeps a row's menu open while the page updates", async () => {
    const rowActions = () => [{ label: "Open", onSelect: vi.fn() }];
    const { user, rerender } = show({ rowActions: rowActions() });
    const [button] = screen.getAllByRole("button", { name: "Actions" });
    await user.click(button as HTMLElement);
    rerender(<People rowActions={rowActions()} />);
    expect(screen.getByRole("menuitem", { name: "Open" })).toBeVisible();
  });

  it("hides a column", async () => {
    const { user } = show();
    await user.click(screen.getByRole("button", { name: "Columns" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "City" }));
    expect(screen.queryByText("Sylhet")).toBeNull();
    expect(screen.getByText("Fatema")).toBeInTheDocument();
  });
});
