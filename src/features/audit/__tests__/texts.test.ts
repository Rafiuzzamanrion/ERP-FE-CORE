import { expect, it } from "vitest";

import messages from "../../../../messages/en.json";

/** What the API can record, from the services in ERP-BE-CORE. Add new codes here. */
const RECORDED = [
  ...["audit.log.export", "auth.password.change", "platform.audit.export"],
  ...["auth.login.success", "auth.login.failure", "auth.code.failure"],
  ...["auth.code.lockout", "auth.session.logout", "auth.session.end"],
  ...["auth.session.reuse", "auth.tenant.switch"],
  ...["platform.module.grant", "platform.module.revoke", "platform.plan.edit"],
  ...["platform.staff.remove", "platform.staff.set"],
  ...["platform.tenant.change_plan", "platform.tenant.create"],
  ...["platform.tenant.resume", "platform.tenant.suspend"],
  ...["rbac.role.create", "rbac.role.delete", "rbac.role.update"],
  ...["tenants.tenant.register", "tenants.tenant.update"],
  ...["users.invite.accept", "users.invite.cancel", "users.invite.expire"],
  ...["users.user.deactivate", "users.user.invite", "users.user.reactivate"],
  ...["users.user.set_roles", "users.user.update"],
];

it("every recorded action has a text", () => {
  expect(Object.keys(messages.labels.auditActions).sort()).toEqual(
    RECORDED.map((code) => code.replaceAll(".", "_")).sort()
  );
});
