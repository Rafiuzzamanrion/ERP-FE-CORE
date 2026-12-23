import type { Me } from "@/features/auth/types/auth.types";
import type { AppSession } from "@/lib/auth-client";

export const sessionFixture = (
  extra: Partial<AppSession> = {}
): AppSession => ({
  expires: "2099-01-01T00:00:00.000Z",
  user: { id: "u1" },
  tenantId: "t1",
  tenants: [
    { id: "t1", name: "First Company", slug: "first", suspended: false },
    { id: "t2", name: "Second Company", slug: "second", suspended: false },
  ],
  platformPermissions: [],
  permissions: { "users.user.read": "all" },
  modules: ["hrm"],
  accessToken: "access",
  ...extra,
});

export const meFixture = (extra: Partial<Me> = {}): Me => ({
  user: {
    id: "u1",
    email: "rahim@example.com",
    phone: null,
    name: "Rahim Uddin",
    timezone: "Asia/Dhaka",
    locale: "en",
    avatar_url: null,
  },
  tenants: sessionFixture().tenants,
  platform_permissions: [],
  tenant_id: "t1",
  permissions: { "users.user.read": "all" },
  modules: ["hrm"],
  two_factor_required: false,
  ...extra,
});
