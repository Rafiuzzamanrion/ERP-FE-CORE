import { NextResponse } from "next/server";

// TODO(auth): Auth.js v5 replaces this pass-through with real session checks.
// Until then every route is public.
export default function proxy() {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons.svg).*)"],
};
