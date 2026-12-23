import { waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import * as authClient from "@/lib/auth-client";
import { mockApi } from "@/test/api";
import { meFixture, sessionFixture } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";

import { SessionSync } from "../components/session-sync";

vi.mock("@/lib/auth-client", { spy: true });

const renew = vi.mocked(authClient.changeSession);
const TWO = { "users.user.read": "all", "audit.log.read": "all" } as const;

beforeEach(() => {
  renew.mockReset().mockResolvedValue(sessionFixture());
});

const load = async (me = meFixture(), session = sessionFixture()) => {
  const api = mockApi({ "GET /auth/me": me });
  renderWithProviders(<SessionSync />, { session });
  await waitFor(() => expect(api.of("GET /auth/me")).toHaveLength(1));
  // Whatever it is going to do, it does right after the answer.
  await new Promise((resolve) => setTimeout(resolve, 50));
};

it.each([
  ["permissions", meFixture({ permissions: TWO })],
  ["modules", meFixture({ modules: ["hrm", "crm"] })],
  ["platform role", meFixture({ platform_permissions: ["platform.x"] })],
  ["companies", meFixture({ tenants: sessionFixture().tenants.slice(0, 1) })],
])("renews the session once after a change of %s", async (_, me) => {
  await load(me);
  expect(renew).toHaveBeenCalledTimes(1);
  expect(renew).toHaveBeenCalledWith({ action: "refresh" });
});

it("leaves the session alone when only the order differs", async () => {
  await load(
    meFixture({
      permissions: { "audit.log.read": "all", "users.user.read": "all" },
      modules: ["crm", "hrm"],
    }),
    sessionFixture({ permissions: TWO, modules: ["hrm", "crm"] })
  );
  expect(renew).not.toHaveBeenCalled();
});

it("does not compare two different companies", async () => {
  await load(meFixture({ tenant_id: "t2", modules: [] }));
  expect(renew).not.toHaveBeenCalled();
});
