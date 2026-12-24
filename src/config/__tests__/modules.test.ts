import { expect, it } from "vitest";

import { activeModule } from "../modules";

it("keeps the picked module only while the company has it", () => {
  expect(activeModule("crm", ["hrm", "crm"])).toBe("crm");
  expect(activeModule("crm", ["hrm"])).toBe("hrm");
  expect(activeModule(null, ["pos", "lms"])).toBe("lms");
  expect(activeModule(null, ["tasks"])).toBeNull();
});
