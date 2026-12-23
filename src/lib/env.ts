import { z } from "zod";

const DEV_SECRET = "dev-only-secret-dev-only-secret-dev-only";

const publicSchema = z.object({
  NEXT_PUBLIC_API_URL: z.url(),
  NEXT_PUBLIC_SOCKET_URL: z.url(),
});

const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const serverSchema = z
  .object({
    AUTH_SECRET: z.string().min(32),
    AUTH_URL: z.url(),
    AUTH_GOOGLE_ID: optional,
    AUTH_GOOGLE_SECRET: optional,
    /** Where this server reaches the API, if not at the public address. */
    API_INTERNAL_URL: optional.pipe(z.url().optional()),
  })
  .refine(
    (env) =>
      !(env.AUTH_URL.startsWith("https:") && env.AUTH_SECRET === DEV_SECRET),
    { path: ["AUTH_SECRET"], error: "Replace the example value" }
  )
  .refine((env) => !env.AUTH_GOOGLE_ID === !env.AUTH_GOOGLE_SECRET, {
    path: ["AUTH_GOOGLE_SECRET"],
    error: "Set both Google variables, or neither",
  });

export type PublicEnv = z.output<typeof publicSchema>;
export type ServerEnv = z.output<typeof serverSchema>;

type Source = Record<string, string | undefined>;

function parse<T extends z.ZodType>(schema: T, source: Source): z.output<T> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `  ${issue.path.join(".")}: ${issue.message}`
  );
  throw new Error(
    `Invalid environment variables. See .env.example.\n${problems.join("\n")}`
  );
}

export const parsePublicEnv = (source: Source) => parse(publicSchema, source);
export const parseServerEnv = (source: Source) => parse(serverSchema, source);

/** Safe in the browser. Each name is written out, so that Next.js can inline it. */
export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_SOCKET_URL: process.env.NEXT_PUBLIC_SOCKET_URL,
});

let cached: ServerEnv | undefined;

/** Server only. Read when first needed, so an image can be built without secrets. */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
