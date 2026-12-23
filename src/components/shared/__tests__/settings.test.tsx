import { screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";
import { renderWithProviders } from "@/test/render";

import { DatePicker } from "../date-picker";
import { DetailsList } from "../details-list";
import { FilterBar } from "../filter-bar";
import { FormCheckboxGroup } from "../form/form-checkbox-group";
import { FormCombobox } from "../form/form-combobox";
import { FormInput } from "../form/form-input";
import { FormModal } from "../form/form-modal";
import { FormTimezone } from "../form/form-timezone";
import { SectionCard } from "../section-card";
import { ImageUpload } from "../upload/image-upload";
import { useConfirm } from "../use-confirm";

interface Values {
  city: string;
  zone: string;
  roles: string[];
}

function Example({ onSave }: { onSave: (values: Values) => void }) {
  const { control, handleSubmit } = useForm<Values>({
    defaultValues: { city: "dhk", zone: "Asia/Dhaka", roles: ["b"] },
  });
  return (
    <form onSubmit={handleSubmit((values) => onSave(values))}>
      <FormCombobox
        control={control}
        name="city"
        label="City"
        options={[
          { value: "dhk", label: "Dhaka" },
          { value: "ctg", label: "Chattogram" },
        ]}
      />
      <FormTimezone control={control} name="zone" label="Time zone" />
      <FormCheckboxGroup
        control={control}
        name="roles"
        label="Roles"
        hint="Choose some"
        options={[
          { value: "a", label: "Admin", hint: "Does everything" },
          { value: "b", label: "Buyer" },
          { value: "c", label: "Closed", disabled: true },
        ]}
      />
      <Button type="submit">Save</Button>
    </form>
  );
}

describe("FormCombobox, FormTimezone and FormCheckboxGroup", () => {
  it("searches, chooses and saves", async () => {
    const onSave = vi.fn();
    const { user } = renderWithProviders(<Example onSave={onSave} />);
    const city = screen.getByRole("combobox", { name: "City" });
    expect(city).toHaveTextContent("Dhaka");
    await user.click(city);
    const search = screen.getByPlaceholderText("Search");
    await user.type(search, "zzz");
    expect(screen.getByText("No matches")).toBeVisible();
    await user.clear(search);
    await user.type(search, "chat");
    await user.click(screen.getByRole("option", { name: "Chattogram" }));
    expect(city).toHaveTextContent("Chattogram");

    const roles = screen.getByRole("group", { name: "Roles" });
    const admin = within(roles).getByRole("checkbox", { name: "Admin" });
    expect(admin).toHaveAccessibleDescription("Does everything");
    await user.click(admin);
    await user.click(within(roles).getByRole("checkbox", { name: "Buyer" }));
    expect(
      within(roles).getByRole("checkbox", { name: "Closed" })
    ).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        city: "ctg",
        zone: "Asia/Dhaka",
        roles: ["a"],
      })
    );
  });
});

describe("DatePicker", () => {
  function Dates() {
    const [value, setValue] = useState("2026-12-10");
    return <DatePicker aria-label="Day" value={value} onChange={setValue} />;
  }

  it("clears the date when it is chosen again", async () => {
    const { user } = renderWithProviders(<Dates />);
    const day = screen.getByRole("combobox", { name: "Day" });
    expect(day).toHaveTextContent("10 Dec 2026");
    await user.click(day);
    await user.click(screen.getByRole("button", { name: /December 10th/ }));
    expect(day).toHaveTextContent("Pick a date");
  });
});

describe("FilterBar with a date and without search", () => {
  it("names the chosen date, and clears it", async () => {
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <FilterBar
        hasSearch={false}
        filters={[{ key: "from", label: "From" }]}
        values={{ from: "2026-12-10" }}
        onChange={onChange}
      />
    );
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(
      screen.getByRole("combobox", { name: "From: 10 Dec 2026" })
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onChange).toHaveBeenCalledWith({ search: null, from: null });
  });
});

describe("FormModal", () => {
  function Dialog(props: {
    isLoading: boolean;
    onClose: () => void;
    onSave: () => void;
  }) {
    const { control, handleSubmit } = useForm({ defaultValues: { name: "x" } });
    return (
      <FormModal
        title="Edit"
        submitLabel="Save"
        alert="It did not work"
        onSubmit={handleSubmit(props.onSave)}
        {...props}
      >
        <FormInput control={control} name="name" label="Name" />
      </FormModal>
    );
  }

  it("sends the form from the button in the footer, and with Enter", async () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    const { user } = renderWithProviders(
      <Dialog isLoading={false} onClose={onClose} onSave={onSave} />
    );
    expect(screen.getByRole("dialog", { name: "Edit" })).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("It did not work");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.type(screen.getByLabelText("Name"), "{Enter}");
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open while it saves", async () => {
    const onClose = vi.fn();
    const { user } = renderWithProviders(
      <Dialog isLoading onClose={onClose} onSave={vi.fn()} />
    );
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});

describe("useConfirm", () => {
  function Remove({ run }: { run: () => Promise<void> }) {
    const { ask, dialog } = useConfirm();
    return (
      <>
        <Button
          onClick={() =>
            ask({
              title: "Sure?",
              description: "Really",
              run,
              confirmLabel: "Yes",
            })
          }
        >
          Remove
        </Button>
        {dialog}
      </>
    );
  }

  it("runs the action once it is confirmed, and closes after it", async () => {
    let finish = () => {};
    const run = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { user } = renderWithProviders(<Remove run={run} />);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(run).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Yes" }));
    expect(screen.getByRole("button", { name: "Yes" })).toBeDisabled();
    finish();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("ImageUpload", () => {
  const picture = new File(["x"], "logo.png", { type: "image/png" });
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: () => "blob:preview",
      revokeObjectURL: () => {},
    })
  );

  it("keeps the file when saving fails, and drops it when it works", async () => {
    const onSave = vi.fn(async () => false);
    const { user } = renderWithProviders(
      <ImageUpload
        label="Logo"
        preview={null}
        hasImage={false}
        onSave={onSave}
        onRemove={vi.fn()}
      />
    );
    expect(screen.queryByRole("button", { name: /picture/ })).toBeNull();
    await user.upload(screen.getByLabelText("Logo"), picture);
    const save = await screen.findByRole("button", { name: "Save picture" });
    await user.click(save);
    expect(onSave).toHaveBeenCalledWith(picture);
    expect(screen.getByText("logo.png")).toBeVisible();
    onSave.mockResolvedValue(true);
    await user.click(save);
    await waitFor(() => expect(screen.queryByText("logo.png")).toBeNull());
  });

  it("removes the current picture", async () => {
    const onRemove = vi.fn(async () => true);
    const { user } = renderWithProviders(
      <ImageUpload
        label="Logo"
        preview={null}
        hasImage
        onSave={vi.fn()}
        onRemove={onRemove}
      />
    );
    await user.click(screen.getByRole("button", { name: "Remove picture" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

describe("SectionCard and DetailsList", () => {
  it("shows a dash for what is empty", () => {
    renderWithProviders(
      <SectionCard title="Details" actions={<Button>Edit</Button>}>
        <DetailsList
          items={[
            { label: "Phone", value: null },
            { label: "Name", value: "Rahim" },
          ]}
        />
      </SectionCard>
    );
    expect(screen.getByRole("heading", { name: "Details" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Edit" })).toBeVisible();
    expect(screen.getAllByRole("definition").map((d) => d.textContent)).toEqual(
      ["–", "Rahim"]
    );
  });
});
