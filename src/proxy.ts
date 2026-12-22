import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";

import { auth } from "@/lib/auth";
import { decideRoute } from "@/lib/routing";

// Auth.js also renews the session cookie here, before a page needs it. The result is a
// promise, whatever its type says, because lib/auth.ts reads its settings late.
const guard = Promise.resolve(
  auth((request) => {
    const target = decideRoute(request.nextUrl.pathname, request.auth);
    return target
      ? NextResponse.redirect(new URL(target, request.nextUrl))
      : NextResponse.next();
  })
);

/** Runs before every page. */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const handler = await guard;
  return handler(request, event as never);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.[a-z0-9]+$).*)"],
};
