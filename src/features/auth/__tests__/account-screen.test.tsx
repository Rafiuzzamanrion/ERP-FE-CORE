import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import * as authClient from "@/lib/auth-client";
import { failure, mockApi } from "@/test/api";
import { meFixture, sessionFixture } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";

import { AccountScreen } from "../components/account-screen";
import type { ActiveSession } from "../types/auth.types";

vi.mock("@/lib/auth-client", { spy: true });

const at = "2026-12-22T09:00:00Z";
const sessions: ActiveSession[] = [
  {
    id: "s1",
    started_at: at,
    last_seen_at: at,
    ip: "203.0.113.9",
    user_agent: "Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36",
    current: true,
  },
  {
    id: "s2",
    started_at: at,
    last_seen_at: at,
    ip: null,
    user_agent: null,
    current: false,
  },
];

const setup = async (routes = {}, me = meFixture()) => {
  const api = mockApi({
    "GET /auth/me": me,
    "GET /auth/sessions": sessions,
    ...routes,
  });
  const view = renderWithProviders(<AccountScreen />, {
    session: sessionFixture(),
  });
  await screen.findByRole("heading", { level: 1, name: "My account" });
  return { api, ...view };
};

describe("AccountScreen", () => {
  it("saves the profile, with the phone number as the API stores it", async () => {
    const { api, user } = await setup({ "PATCH /users/me": meFixture().user });
    const phone = screen.getByLabelText("Phone number");
    await user.type(phone, "123");
    const [save] = screen.getAllByRole("button", { name: "Save" });
    await user.click(save as HTMLElement);
    expect(await screen.findByText("Enter a valid phone number")).toBeVisible();
    await user.clear(phone);
    await user.type(phone, "1712 345678");
    await user.click(save as HTMLElement);
    await waitFor(() =>
      expect(api.of("PATCH /users/me")[0]?.body).toEqual({
        name: "Rahim Uddin",
        phone: "+8801712345678",
        timezone: "Asia/Dhaka",
      })
    );
  });

  it("removes the phone number when the field is empty", async () => {
    const me = meFixture();
    const { api, user } = await setup(
      { "PATCH /users/me": me.user },
      { ...me, user: { ...me.user, phone: "+8801712345678" } }
    );
    const phone = screen.getByLabelText("Phone number");
    expect(phone).toHaveValue("1712345678");
    await user.clear(phone);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(api.of("PATCH /users/me")[0]?.body).toMatchObject({ phone: null })
    );
  });

  it("changes the password and renews the session at once", async () => {
    const renew = vi
      .mocked(authClient.changeSession)
      .mockResolvedValue(sessionFixture());
    const { api, user } = await setup({ "POST /auth/password/change": null });
    const current = screen.getByLabelText(/^Current password/);
    const next = screen.getByLabelText(/^New password/);
    await user.type(current, "the old password");
    await user.type(next, "the new password");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() =>
      expect(renew).toHaveBeenCalledWith({ action: "refresh" })
    );
    expect(api.of("POST /auth/password/change")[0]?.body).toEqual({
      current_password: "the old password",
      new_password: "the new password",
    });
    expect(current).toHaveValue("");
    await waitFor(() => expect(api.of("GET /auth/sessions")).toHaveLength(2));
  });

  it("shows a wrong current password on its field", async () => {
    const { user } = await setup({
      "POST /auth/password/change": failure("INVALID_CURRENT_PASSWORD", 400),
    });
    const current = screen.getByLabelText(/^Current password/);
    await user.type(current, "wrong");
    await user.type(screen.getByLabelText(/^New password/), "long enough 1");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() =>
      expect(current).toHaveAccessibleDescription(
        "This is not your current password."
      )
    );
  });

  it("ends another session, never this one", async () => {
    const { api, user } = await setup({ "DELETE /auth/sessions/s2": null });
    expect(await screen.findByText("Chrome · Windows")).toBeVisible();
    expect(screen.getByText("This device")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Sign out: Unknown device" })
    );
    const question = within(await screen.findByRole("alertdialog"));
    await user.click(question.getByRole("button", { name: "Sign out" }));
    await waitFor(() =>
      expect(api.of("DELETE /auth/sessions/s2")).toHaveLength(1)
    );
  });

  it.each([
    [true, "On"],
    [false, "Off"],
  ])("says whether two-step sign-in is on: %s", async (isOn, text) => {
    await setup({}, meFixture({ two_factor_required: isOn }));
    expect(screen.getByText(text)).toBeVisible();
  });
});
