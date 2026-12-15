import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv, Bindings } from "./bindings";
import { generateStoryScene } from "./fireworks";

const app = new Hono<AppEnv>();

const parseAllowedOrigins = (raw: string): string[] =>
  raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

const PAGES_PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.sign-language-games\.pages\.dev$/;

const isOriginAllowed = (origin: string, allowed: string[]): boolean =>
  allowed.includes(origin) || PAGES_PREVIEW_ORIGIN.test(origin);

app.use("/story/*", (c, next) =>
  cors({
    origin: (origin) => {
      const allowed = parseAllowedOrigins(
        (c.env as Bindings).ALLOWED_ORIGINS ?? "",
      );
      return isOriginAllowed(origin, allowed) ? origin : "";
    },
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })(c, next),
);

app.get("/health", (c) => c.json({ ok: true }));

type GenerateBody = {
  setting?: unknown;
  goal?: unknown;
  knownSigns?: unknown;
};

app.post("/story/generate", async (c) => {
  const ip = c.req.header("CF-Connecting-IP") ?? "anon";
  const { success } = await c.env.STORY_LIMITER.limit({ key: ip });
  if (!success) {
    return c.json({ error: "Too many requests, try again in a minute" }, 429);
  }

  let body: GenerateBody;
  try {
    body = (await c.req.json()) as GenerateBody;
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const errors: string[] = [];
  if (typeof body.setting !== "string" || body.setting.length === 0) {
    errors.push("setting must be a non-empty string");
  }
  if (typeof body.goal !== "string" || body.goal.length === 0) {
    errors.push("goal must be a non-empty string");
  }
  if (
    !Array.isArray(body.knownSigns) ||
    !body.knownSigns.every((s) => typeof s === "string")
  ) {
    errors.push("knownSigns must be an array of strings");
  }
  if (errors.length > 0) {
    return c.json({ error: "Invalid request", errors }, 400);
  }

  const result = await generateStoryScene(c.env, {
    setting: body.setting as string,
    goal: body.goal as string,
    knownSigns: body.knownSigns as string[],
  });

  if (!result.ok) {
    return c.json({ error: result.status === 422 ? "Invalid scene" : "Upstream error", errors: result.errors }, result.status);
  }

  return c.json({ scene: result.scene });
});

export default app;
