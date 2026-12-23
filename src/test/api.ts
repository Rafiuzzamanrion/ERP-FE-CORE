import { http, HttpResponse, type JsonBodyType } from "msw";

import { server } from "./server";

const API = process.env.NEXT_PUBLIC_API_URL;
type Method = "get" | "post" | "put" | "patch" | "delete";

export interface Call {
  /** Such as "POST /users/invite". */
  route: string;
  query: Record<string, string>;
  body: unknown;
}

/** One page of a list, as the API sends it. */
export const pageOf = <T>(rows: T[]) => ({
  data: rows,
  meta: { page: 1, limit: 20, total: rows.length, total_pages: 1 },
});

export const failure = (code: string, status = 409) =>
  HttpResponse.json(
    { success: false, code, message: "From the API", request_id: "r" },
    { status }
  );

/**
 * Answers each route with its data, and returns the calls that change something or read
 * a list. A value with `data` and `meta` is a page. A Response is sent as it is.
 */
export function mockApi(
  routes: Record<string, unknown>
): Call[] & { of: (route: string) => Call[] } {
  const calls: Call[] = [];
  for (const [route, answer] of Object.entries(routes)) {
    const [method = "", path = ""] = route.split(" ");
    server.use(
      http[method.toLowerCase() as Method](
        `${API}${path}`,
        async ({ request }) => {
          const type = request.headers.get("content-type") ?? "";
          calls.push({
            route,
            query: Object.fromEntries(new URL(request.url).searchParams),
            body: type.includes("json")
              ? await request.json()
              : type.includes("form-data")
                ? "a file"
                : null,
          });
          if (answer instanceof Response) return answer.clone();
          const isPage =
            typeof answer === "object" && answer !== null && "meta" in answer;
          return HttpResponse.json({
            success: true,
            message: "",
            ...(isPage ? answer : { data: answer as JsonBodyType }),
          });
        }
      )
    );
  }
  return Object.assign(calls, {
    of: (route: string) => calls.filter((call) => call.route === route),
  });
}
