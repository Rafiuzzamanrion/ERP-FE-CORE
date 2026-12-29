import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as authClient from "@/lib/auth-client";
import { renderWithProviders } from "@/test/render";
import { server } from "@/test/server";

import { AcceptInviteForm } from "../components/accept-invite-form";
import { ForgotPasswordForm } from "../components/forgot-password-form";
import { LoginForm } from "../components/login-form";
import { RegisterForm } from "../components/register-form";
import { ResetPasswordForm } from "../components/reset-password-form";
import { TwoFactorForm } from "../components/two-factor-form";
import { parseChallenge, saveChallenge } from "../hooks/use-pending-challenge";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/auth-client", { spy: true });

const API = process.env.NEXT_PUBLIC_API_URL;
const challenge = { id: "c1", emailHint: "r***@example.com" };
const refuse = (path: string, status: number, code: string) =>
  server.use(
    http.post(`${API}${path}`, () =>
      HttpResponse.json(
        { success: false, message: "x", code, request_id: "r" },
        { status }
      )
    )
  );

/** Answers with 200 and collects what was sent. */
function accept(path: string, data: object | null = null) {
  const sent: unknown[] = [];
  server.use(
    http.post(`${API}${path}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ success: true, message: "ok", data });
    })
  );
  return sent;
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  sessionStorage.clear();
  window.location.hash = "";
});

describe("LoginForm", () => {
  const login = async (next: string | null = null) => {
    const { user } = renderWithProviders(
      <LoginForm next={next} isGoogleEnabled={false} />
    );
    await user.type(screen.getByLabelText(/^Email or phone/), "a@example.com");
    await user.type(screen.getByLabelText(/^Password/), "example-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
  };

  it("goes to where the person wanted to be", async () => {
    vi.mocked(authClient.signInWithPassword).mockResolvedValue({
      status: "signed_in",
    });
    await login("/app/users");
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/app/users")
    );
  });

  it("never leaves the app", async () => {
    vi.mocked(authClient.signInWithPassword).mockResolvedValue({
      status: "signed_in",
    });
    await login("//evil.example");
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
  });

  it("continues with the code when one is needed", async () => {
    vi.mocked(authClient.signInWithPassword).mockResolvedValue({
      status: "two_factor",
      challenge,
    });
    await login("/app/users");
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/two-factor")
    );
    expect(parseChallenge(sessionStorage.getItem("erp.challenge"))).toEqual({
      ...challenge,
      next: "/app/users",
    });
  });

  it("explains a refusal and empties the password", async () => {
    vi.mocked(authClient.signInWithPassword).mockResolvedValue({
      status: "refused",
      code: "INVALID_CREDENTIALS",
    });
    await login();
    expect(await screen.findByRole("alert")).toHaveTextContent("not correct");
    expect(screen.getByLabelText(/^Password/)).toHaveValue("");
  });

  it("shows Google only when it is on", () => {
    const { rerender } = renderWithProviders(
      <LoginForm next={null} isGoogleEnabled={false} />
    );
    expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
    rerender(<LoginForm next={null} isGoogleEnabled />);
    expect(screen.getByRole("button", { name: /Google/ })).toBeInTheDocument();
  });
});

describe("TwoFactorForm", () => {
  it("asks to sign in first when there is no challenge", () => {
    renderWithProviders(<TwoFactorForm />);
    expect(
      screen.getByRole("link", { name: "Back to sign in" })
    ).toHaveAttribute("href", "/login");
  });

  it("signs in as soon as the code is complete", async () => {
    saveChallenge({ ...challenge, next: null });
    const verify = vi
      .mocked(authClient.signInWithCode)
      .mockResolvedValue({ status: "signed_in" });
    const { user } = renderWithProviders(<TwoFactorForm />);
    await user.type(screen.getByLabelText(/6-digit code/), "123456");
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(verify).toHaveBeenCalledWith("c1", "123456");
    expect(sessionStorage.getItem("erp.challenge")).toBeNull();
  });

  it("puts a wrong code on the field, and empties it", async () => {
    saveChallenge({ ...challenge, next: null });
    vi.mocked(authClient.signInWithCode).mockResolvedValue({
      status: "refused",
      code: "INVALID_CODE",
    });
    const { user } = renderWithProviders(<TwoFactorForm />);
    const field = screen.getByLabelText(/6-digit code/);
    await user.type(field, "000000");
    expect(await screen.findByText("The code is not correct.")).toBeVisible();
    expect(field).toHaveValue("");
    expect(field).toBeInvalid();
  });

  it("locks the code while it is checked, and gives the focus back", async () => {
    saveChallenge({ ...challenge, next: null });
    let refuseCode = () => {};
    vi.mocked(authClient.signInWithCode).mockReturnValue(
      new Promise((resolve) => {
        refuseCode = () => resolve({ status: "refused", code: "INVALID_CODE" });
      })
    );
    const { user } = renderWithProviders(<TwoFactorForm />);
    const field = screen.getByLabelText(/6-digit code/);
    await user.type(field, "000000");
    await waitFor(() => expect(field).toBeDisabled());
    expect(field).toHaveValue("000000");
    refuseCode();
    await waitFor(() => expect(field).toBeEnabled());
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toHaveValue("");
  });

  it("sends a new code", async () => {
    saveChallenge({ ...challenge, next: null });
    const sent = accept("/auth/2fa/resend");
    const { user } = renderWithProviders(<TwoFactorForm />);
    await user.click(screen.getByRole("button", { name: "Send a new code" }));
    await waitFor(() => expect(sent).toEqual([{ challenge_id: "c1" }]));
  });
});

describe("RegisterForm", () => {
  const fill = async (phone = "01712345678") => {
    const { user } = renderWithProviders(<RegisterForm />);
    await user.type(screen.getByLabelText(/^Company name/), "Acme");
    await user.type(screen.getByLabelText(/^Your name/), "Rahim");
    await user.type(screen.getByLabelText(/^Email/), "r@example.com");
    if (phone) await user.type(screen.getByLabelText(/^Phone/), phone);
    await user.type(screen.getByLabelText(/^Password/), "example-pass");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Create company" }));
  };

  it("creates the company and continues with the code", async () => {
    const sent = accept("/auth/register", {
      status: "two_factor_required",
      challenge_id: "c9",
      email_hint: "r***@example.com",
      expires_at: "2099-01-01T00:00:00Z",
    });
    await fill();
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/two-factor")
    );
    expect(sent).toEqual([
      {
        company_name: "Acme",
        name: "Rahim",
        email: "r@example.com",
        phone: "+8801712345678",
        password: "example-pass",
        accept_terms: true,
      },
    ]);
  });

  it("puts a taken email on the email field", async () => {
    refuse("/auth/register", 409, "EMAIL_TAKEN");
    await fill("");
    expect(
      await screen.findByText("An account with this email already exists.")
    ).toBeVisible();
    expect(screen.getByLabelText(/^Email/)).toBeInvalid();
    expect(screen.queryByRole("alert", { name: /./ })).toBeNull();
  });

  it("checks the fields before it sends anything", async () => {
    const { user } = renderWithProviders(<RegisterForm />);
    await user.type(screen.getByLabelText(/^Phone/), "123");
    await user.type(screen.getByLabelText(/^Password/), "short");
    await user.click(screen.getByRole("button", { name: "Create company" }));
    expect(await screen.findByText("Enter a valid phone number")).toBeVisible();
    expect(screen.getByText("Use at least 10 characters")).toBeVisible();
    expect(screen.getByText("Accept the terms to continue")).toBeVisible();
  });
});

it("ForgotPasswordForm does not tell whether the account exists", async () => {
  const sent = accept("/auth/password/forgot");
  const { user } = renderWithProviders(<ForgotPasswordForm />);
  await user.type(screen.getByLabelText(/^Email/), "who@example.com");
  await user.click(screen.getByRole("button", { name: "Send link" }));
  expect(await screen.findByText(/If this account exists/)).toBeVisible();
  expect(sent).toEqual([{ email: "who@example.com" }]);
});

describe("emailed links", () => {
  it("says so when the link has no token", () => {
    renderWithProviders(<ResetPasswordForm />);
    expect(screen.getByText("This link does not work")).toBeVisible();
  });

  it("changes the password with the token", async () => {
    window.location.hash = "#token=abc";
    const sent = accept("/auth/password/reset");
    const { user } = renderWithProviders(<ResetPasswordForm />);
    await user.type(screen.getByLabelText(/^New password/), "example-pass");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
    expect(sent).toEqual([{ token: "abc", password: "example-pass" }]);
  });

  it("accepts an invitation without a password", async () => {
    window.location.hash = "#token=inv";
    const sent = accept("/auth/invites/accept");
    const { user } = renderWithProviders(<AcceptInviteForm />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Join company" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
    expect(sent).toEqual([{ token: "inv", accept_terms: true }]);
  });

  it("asks for a password when the account is new", async () => {
    window.location.hash = "#token=inv";
    refuse("/auth/invites/accept", 422, "PASSWORD_REQUIRED");
    const { user } = renderWithProviders(<AcceptInviteForm />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Join company" }));
    expect(
      await screen.findByText("Choose a password to finish.")
    ).toBeVisible();
    expect(screen.getByLabelText(/^Password/)).toBeInvalid();
  });
});
