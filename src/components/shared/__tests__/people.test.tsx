import { screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { DataTable, type DataTableColumn } from "../data-table/data-table";
import { useTableParams } from "../data-table/use-table-params";
import { EmployeePicker, type PickablePerson } from "../employee-picker";
import { FormFile } from "../form/form-file";
import { FormSelect } from "../form/form-select";
import { MaskedValue } from "../masked-value";
import { OrgTree, type OrgTreeNode } from "../org-tree";
import { SimpleTable } from "../simple-table";
import { Timeline } from "../timeline";

vi.mock("next/navigation", () => import("@/test/navigation"));

beforeEach(() => setAddress("/"));

describe("MaskedValue", () => {
  it("shows the number only after asking for it, and hides it again", async () => {
    const reveal = vi.fn(async () => "1234567890");
    const { user } = renderWithProviders(
      <MaskedValue label="NID" value="•••• 7890" onReveal={reveal} />
    );
    expect(screen.queryByText("1234567890")).toBeNull();
    expect(reveal).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Show NID" }));
    expect(await screen.findByText("1234567890")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Hide NID" }));
    expect(screen.getByText("•••• 7890")).toBeVisible();
    // Showing it again is another look, so it is asked for again.
    await user.click(screen.getByRole("button", { name: "Show NID" }));
    expect(reveal).toHaveBeenCalledTimes(2);
  });

  it("stays hidden when it is refused", async () => {
    const { user } = renderWithProviders(
      <MaskedValue label="NID" value="•••• 7890" onReveal={async () => null} />
    );
    await user.click(screen.getByRole("button", { name: "Show NID" }));
    expect(await screen.findByText("•••• 7890")).toBeVisible();
    expect(screen.getByRole("button", { name: "Show NID" })).toBeEnabled();
  });

  it("offers to clear only what is saved", async () => {
    const onClear = vi.fn();
    const { user } = renderWithProviders(
      <>
        <MaskedValue label="NID" value="•••• 7890" onClear={onClear} />
        <MaskedValue label="TIN" value={null} onClear={onClear} />
      </>
    );
    expect(screen.queryByRole("button", { name: "Clear TIN" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Clear NID" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("has no button without the right, and none for nothing", () => {
    renderWithProviders(
      <>
        <MaskedValue label="NID" value="•••• 7890" />
        <MaskedValue label="TIN" value={null} onReveal={async () => "x"} />
      </>
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("–")).toBeVisible();
  });
});

describe("Timeline", () => {
  it("is a list that says in words what is now and what is planned", () => {
    renderWithProviders(
      <Timeline
        label="Job history"
        items={[
          { id: "3", state: "planned", title: "QA", when: "01 Feb 2027" },
          { id: "2", state: "current", title: "Engineering", when: "2026" },
          { id: "1", state: "past", title: "Sales", when: "2025" },
        ]}
      />
    );
    const items = within(
      screen.getByRole("list", { name: "Job history" })
    ).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Planned");
    expect(items[1]).toHaveTextContent("Now");
    expect(items[1]).toHaveAttribute("aria-current", "true");
    expect(items[2]).not.toHaveTextContent(/Now|Planned/);
  });
});

const nodes: OrgTreeNode[] = [
  { id: "a", parentId: null, name: "Asha" },
  { id: "b", parentId: "a", name: "Babul" },
  { id: "c", parentId: "b", name: "Chameli", keywords: "Engineering" },
  { id: "d", parentId: "gone", name: "Dipu" },
];

describe("OrgTree", () => {
  const show = () =>
    renderWithProviders(<OrgTree label="People" nodes={nodes} />);

  it("opens and closes a branch", async () => {
    const { user } = show();
    expect(screen.getByText("Babul")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close Asha" }));
    expect(screen.queryByText("Babul")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open Asha" }));
    expect(screen.getByText("Babul")).toBeVisible();
  });

  it("shows somebody whose manager is missing at the top", () => {
    show();
    expect(screen.getByText("Dipu")).toBeVisible();
  });

  it("finds somebody deep down, with everybody above them", async () => {
    const { user } = show();
    await user.click(screen.getByRole("button", { name: "Close Asha" }));
    await user.type(screen.getByRole("searchbox"), "engineering");
    expect(await screen.findByText("Chameli")).toBeVisible();
    expect(screen.getByText("Asha")).toBeVisible();
    expect(screen.queryByText("Dipu")).toBeNull();
  });

  it("survives a loop in the data", () => {
    renderWithProviders(
      <OrgTree
        label="People"
        nodes={[
          { id: "x", parentId: "y", name: "Xavi" },
          { id: "y", parentId: "x", name: "Yusuf" },
        ]}
      />
    );
    expect(screen.getByText("Xavi")).toBeVisible();
    expect(screen.getByText("Yusuf")).toBeVisible();
  });
});

const people: PickablePerson[] = [
  { id: "1", name: "Rahim Uddin", detail: "EMP-0001", imageUrl: null },
  { id: "2", name: "Fatema Akter", detail: "EMP-0002", imageUrl: null },
];

describe("EmployeePicker", () => {
  function Picker({ onSearch }: { onSearch: (text: string) => void }) {
    const [value, setValue] = useState<PickablePerson | null>(null);
    return (
      <EmployeePicker
        aria-label="Manager"
        searchLabel="Search employees"
        value={value}
        onChange={setValue}
        people={people}
        onSearch={onSearch}
      />
    );
  }

  it("asks the server while typing, picks and clears", async () => {
    const onSearch = vi.fn();
    const { user } = renderWithProviders(<Picker onSearch={onSearch} />);
    const field = screen.getByRole("combobox", { name: "Manager" });
    await user.click(field);
    await user.type(screen.getByPlaceholderText("Search employees"), "zz");
    await waitFor(() => expect(onSearch).toHaveBeenLastCalledWith("zz"));
    // The server decides what matches, not the list itself.
    await user.click(screen.getByRole("option", { name: /Fatema Akter/ }));
    expect(field).toHaveTextContent("Fatema Akter");
    await user.click(field);
    await user.click(screen.getByRole("option", { name: "Nobody" }));
    expect(field).not.toHaveTextContent("Fatema Akter");
  });
});

describe("FormFile", () => {
  function Form() {
    const { control } = useForm<{ file: File | null }>({
      defaultValues: { file: null },
    });
    return (
      <FormFile
        control={control}
        name="file"
        label="File"
        accept={{ "application/pdf": [".pdf"] }}
        maxSizeMb={1}
      />
    );
  }

  it("says under the field why a file is refused", async () => {
    const { user } = renderWithProviders(<Form />);
    const input = screen.getByLabelText("File", { selector: "input" });
    const big = new File([new Uint8Array(1_000_001)], "big.pdf", {
      type: "application/pdf",
    });
    await user.upload(input, big);
    expect(
      await screen.findByText("This file is larger than 1 MB")
    ).toBeVisible();
    await user.upload(input, new File(["x"], "ok.pdf", { type: big.type }));
    expect(await screen.findByText("ok.pdf")).toBeVisible();
    expect(screen.queryByText("This file is larger than 1 MB")).toBeNull();
  });
});

describe("FormSelect", () => {
  function Form() {
    const { control, watch } = useForm({ defaultValues: { grade: "g1" } });
    return (
      <>
        <FormSelect
          control={control}
          name="grade"
          label="Grade"
          options={[{ value: "g1", label: "Officer" }]}
          emptyLabel="None"
        />
        <output>{`value:${watch("grade")}`}</output>
      </>
    );
  }

  it("can go back to nothing", async () => {
    const { user } = renderWithProviders(<Form />);
    await user.click(screen.getByRole("combobox", { name: "Grade" }));
    await user.click(screen.getByRole("option", { name: "None" }));
    expect(screen.getByRole("status")).toHaveTextContent(/^value:$/);
  });
});

describe("DataTable", () => {
  const columns: DataTableColumn<{ id: string; name: string }>[] = [
    { accessorKey: "name", header: "Name" },
    { id: "phone", header: "Phone", cell: () => "017" },
  ];
  function Table() {
    return (
      <DataTable
        label="People"
        columns={columns}
        data={[{ id: "1", name: "Rahim" }]}
        meta={undefined}
        params={useTableParams()}
        initiallyHidden={["phone"]}
        actions={(visible) => <output>{visible.join(",")}</output>}
      />
    );
  }

  it("tells its buttons which columns are shown", async () => {
    const { user } = renderWithProviders(<Table />);
    expect(screen.getByRole("status")).toHaveTextContent(/^name$/);
    await user.click(screen.getByRole("button", { name: "Columns" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Phone" }));
    // The open menu hides the page from screen readers.
    await user.keyboard("{Escape}");
    expect(screen.getByRole("status")).toHaveTextContent(/^name,phone$/);
  });
});

it("SimpleTable gives each row its cells and its own menu", async () => {
  const onSelect = vi.fn();
  const { user } = renderWithProviders(
    <SimpleTable
      label="Types"
      heads={["Name", "Needs a number"]}
      rows={[
        { id: "a", name: "Passport" },
        { id: "b", name: "Contract" },
      ]}
      cells={(row) => [row.name, "Yes"]}
      actions={[{ label: "Edit", onSelect }]}
      menuLabel={(row) => `Actions for ${row.name}`}
    />
  );
  expect(screen.getByRole("table", { name: "Types" })).toBeVisible();
  expect(screen.getAllByRole("row")).toHaveLength(3);
  await user.click(
    screen.getByRole("button", { name: "Actions for Contract" })
  );
  await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
  expect(onSelect).toHaveBeenCalledWith({ id: "b", name: "Contract" });
});
