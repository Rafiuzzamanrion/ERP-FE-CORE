import type { TenantOption } from "@/features/auth/types/auth.types";
import type { BackendSession } from "@/lib/backend-session";
import type { Permissions } from "@/types/roles";

declare module "next-auth" {
  interface User {
    backend?: BackendSession;
  }

  /** Everything the browser may see. The refresh token is not here on purpose. */
  interface Session {
    user: { id: string };
    tenantId: string | null;
    tenants: TenantOption[];
    platformPermissions: string[];
    permissions: Permissions;
    modules: string[];
    accessToken: string;
    /** Why the last change to the session was refused. */
    error?: string;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    backend?: BackendSession;
    error?: string;
  }
}
