import { redirect } from "next/navigation";

/** src/proxy.ts sends signed-in people home before this runs. */
export default function RootPage() {
  redirect("/login");
}
