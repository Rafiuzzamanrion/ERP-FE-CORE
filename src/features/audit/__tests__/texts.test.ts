import { expect, it } from "vitest";

import messages from "../../../../messages/en.json";
import { AUDIT_ACTIONS } from "../utils/actions";

it("every recorded action has a text", () => {
  expect(Object.keys(messages.labels.auditActions).sort()).toEqual(
    AUDIT_ACTIONS.map((code) => code.replaceAll(".", "_")).sort()
  );
});
