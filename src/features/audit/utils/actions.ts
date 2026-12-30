/** What each kind of HRM record can go through. */
const lifeOf = (...kinds: string[]) =>
  kinds.flatMap((kind) =>
    ["create", "update", "archive", "restore"].map(
      (action) => `hrm.${kind}.${action}`
    )
  );

/** What the API can record, from the services in ERP-BE-CORE. Add new codes here. */
export const AUDIT_ACTIONS: string[] = [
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
  ...lifeOf("legal_entity", "branch", "department", "designation", "grade"),
  ...lifeOf("cost_centre", "custom_field", "document_type", "document"),
  ...["hrm.employee.create", "hrm.employee.update", "hrm.employee.delete"],
  ...["hrm.employee.export", "hrm.employee.reveal"],
  ...["hrm.employee.job.correct", "hrm.employee.job.plan"],
  ...["hrm.employee.job.cancel", "hrm.employee.contact.create"],
  ...["hrm.employee.contact.update", "hrm.employee.contact.delete"],
  ...["hrm.document.view", "hrm.document.download", "hrm.document.reveal"],
  ...["hrm.document.replace", "hrm.settings.update"],
].filter((code) => code !== "hrm.document.update");
