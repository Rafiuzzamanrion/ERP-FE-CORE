import { screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { sessionFixture } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";

import { ModuleGate } from "../module-gate";

const show = (modules: string[]) =>
  renderWithProviders(<ModuleGate module="hrm">The page</ModuleGate>, {
    session: sessionFixture({ modules }),
  });

it("shows the page to a company that has the module", () => {
  show(["hrm"]);
  expect(screen.getByText("The page")).toBeVisible();
});

it("says that it is not in the plan, and keeps the page away", () => {
  show(["crm"]);
  expect(
    screen.getByRole("heading", { name: "Not in your plan" })
  ).toBeVisible();
  expect(screen.queryByText("The page")).toBeNull();
});
