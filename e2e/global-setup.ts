/** The development server compiles a route on its first visit. That is not what we test. */
export default async function warmUp() {
  // The tests get this too. See removeGuests().
  process.env.E2E_STARTED_AT = new Date().toISOString();
  for (const path of [
    "/api/auth/providers",
    "/login",
    "/register",
    "/two-factor",
    "/forgot-password",
    "/reset-password",
    "/accept-invite",
    "/dev/ui",
  ]) {
    await fetch(`http://localhost:3010${path}`);
  }
}
