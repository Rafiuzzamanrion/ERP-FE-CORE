import { zodResolver } from "@hookform/resolvers/zod";
import { screen, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { renderWithProviders } from "@/test/render";

import { FormAlert } from "../form/form-alert";
import { FormCheckbox } from "../form/form-checkbox";
import { FormCode } from "../form/form-code";
import { FormDatePicker } from "../form/form-date-picker";
import { FormInput } from "../form/form-input";
import { FormPhone } from "../form/form-phone";
import { FormSelect } from "../form/form-select";
import { FormSwitch } from "../form/form-switch";
import { FormTextarea } from "../form/form-textarea";

const schema = z.object({
  name: z.string().min(1, { error: "Fill this in" }),
  secret: z.string(),
  about: z.string(),
  team: z.string().min(1, { error: "Choose one" }),
  phone: z.string(),
  joined: z.string(),
  code: z.string(),
  terms: z.boolean(),
  alerts: z.boolean(),
});
type Values = z.infer<typeof schema>;

const empty: Values = {
  name: "",
  secret: "",
  about: "",
  team: "",
  phone: "",
  joined: "",
  code: "",
  terms: false,
  alerts: false,
};

function Example({
  onSave,
  defaults,
}: {
  onSave: (values: Values) => void;
  defaults?: Partial<Values>;
}) {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { ...empty, ...defaults },
  });
  return (
    <form onSubmit={handleSubmit((values) => onSave(values))} noValidate>
      <FormInput
        control={control}
        name="name"
        label="Name"
        hint="As in your passport"
        required
      />
      <FormInput
        control={control}
        name="secret"
        type="password"
        label="Secret"
      />
      <FormTextarea control={control} name="about" label="About" />
      <FormSelect
        control={control}
        name="team"
        label="Team"
        options={[{ value: "hr", label: "Human resources" }]}
      />
      <FormPhone control={control} name="phone" label="Phone" />
      <FormDatePicker control={control} name="joined" label="Joined" />
      <FormCode control={control} name="code" label="Code" />
      <FormCheckbox control={control} name="terms" label="Terms" />
      <FormSwitch control={control} name="alerts" label="Alerts" />
      <Button type="submit">Save</Button>
    </form>
  );
}

describe("form fields", () => {
  it("collect what the person enters", async () => {
    const onSave = vi.fn();
    const { user } = renderWithProviders(<Example onSave={onSave} />);
    await user.type(screen.getByLabelText(/^Name/), "Rahim");
    await user.type(screen.getByLabelText("Secret"), "abc");
    await user.type(screen.getByLabelText("About"), "Hello");
    await user.click(screen.getByRole("combobox", { name: "Team" }));
    await user.click(screen.getByRole("option", { name: "Human resources" }));
    await user.type(screen.getByLabelText("Phone"), "1712345678");
    await user.type(screen.getByLabelText("Code"), "123456");
    await user.click(screen.getByRole("checkbox", { name: "Terms" }));
    await user.click(screen.getByRole("switch", { name: "Alerts" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        name: "Rahim",
        secret: "abc",
        about: "Hello",
        team: "hr",
        phone: "1712345678",
        joined: "",
        code: "123456",
        terms: true,
        alerts: true,
      })
    );
  });

  it("link the error and the hint to the field, and focus the first one", async () => {
    const onSave = vi.fn();
    const { user } = renderWithProviders(<Example onSave={onSave} />);
    const name = screen.getByLabelText(/^Name/);
    expect(name).toHaveAccessibleDescription("As in your passport");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Fill this in");
    expect(name).toBeInvalid();
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription(
      "As in your passport Fill this in"
    );
    expect(screen.getByRole("combobox", { name: "Team" })).toBeInvalid();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("can show the password", async () => {
    const { user } = renderWithProviders(<Example onSave={() => {}} />);
    const secret = screen.getByLabelText("Secret");
    expect(secret).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(secret).toHaveAttribute("type", "text");
  });

  it("show +880 until the number has its own country code", async () => {
    const { user } = renderWithProviders(<Example onSave={() => {}} />);
    expect(screen.getByText("+880")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Phone"), "+44");
    expect(screen.queryByText("+880")).toBeNull();
  });

  it("keep a calendar date as it is, in any time zone", async () => {
    const onSave = vi.fn();
    const { user } = renderWithProviders(
      <Example
        onSave={onSave}
        defaults={{ joined: "2026-12-22", name: "a", team: "hr" }}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Joined" }));
    await user.click(
      await screen.findByRole("button", { name: /24(th)?,? /i })
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ joined: "2026-12-24" })
      )
    );
  });
});

it("FormAlert speaks up only when there is a message", () => {
  const { rerender } = renderWithProviders(<FormAlert message={null} />);
  expect(screen.queryByRole("alert")).toBeNull();
  rerender(<FormAlert message="Wrong" />);
  expect(screen.getByRole("alert")).toHaveTextContent("Wrong");
});
