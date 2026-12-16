import { Hono } from "hono";
import { cors } from "hono/cors";
import { SAMPLE_LIMITS, validateSampleTake } from "@sign-language-games/shared";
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

const corsMiddleware = cors({
  origin: (origin, c) => {
    const allowed = parseAllowedOrigins(
      (c.env as Bindings).ALLOWED_ORIGINS ?? "",
    );
    return isOriginAllowed(origin, allowed) ? origin : "";
  },
  allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: ["Content-Type"],
});

app.use("/story/*", corsMiddleware);
app.use("/samples", corsMiddleware);
app.use("/samples/*", corsMiddleware);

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

app.post("/samples", async (c) => {
  const limiterKey = c.req.header("CF-Connecting-IP") ?? "anon";
  const { success } = await c.env.SAMPLE_LIMITER.limit({ key: limiterKey });
  if (!success) {
    return c.json({ error: "Too many uploads, try again in a minute" }, 429);
  }

  const contentLength = c.req.header("Content-Length");
  if (
    contentLength !== undefined &&
    Number(contentLength) > SAMPLE_LIMITS.maxBodyBytes
  ) {
    return c.json({ error: "Take too large" }, 413);
  }

  const text = await c.req.text();
  if (new TextEncoder().encode(text).byteLength > SAMPLE_LIMITS.maxBodyBytes) {
    return c.json({ error: "Take too large" }, 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const result = validateSampleTake(parsed);
  if (!result.ok) {
    return c.json(
      { error: "Invalid take", errors: result.errors.slice(0, 20) },
      400,
    );
  }

  const take = result.take;
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  try {
    await c.env.DB.prepare(
      "INSERT INTO samples (id, created_at, letter, label, source, signer_id, fluency, dominant_hand, frame_count, take_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(
        id,
        createdAt,
        take.letter,
        take.label,
        take.source,
        take.signerId ?? null,
        take.fluency ?? null,
        take.dominantHand ?? null,
        take.frames.length,
        JSON.stringify(take),
      )
      .run();
  } catch (err) {
    console.error("Failed to save sample take", err);
    return c.json({ error: "Could not save take" }, 500);
  }

  return c.json({ id }, 201);
});

app.get("/samples/stats", async (c) => {
  try {
    const rows = await c.env.DB.prepare(
      "SELECT letter, label, COUNT(*) AS n FROM samples GROUP BY letter, label",
    ).all<{ letter: string; label: string; n: number }>();

    const byLetter: Record<string, { good: number; mistake: number; notSign: number }> = {};
    let total = 0;

    for (const row of rows.results) {
      const n = Number(row.n);
      total += n;
      const entry = byLetter[row.letter] ?? { good: 0, mistake: 0, notSign: 0 };
      if (row.label === "good") {
        entry.good += n;
      } else if (row.label === "mistake") {
        entry.mistake += n;
      } else if (row.label === "not-sign") {
        entry.notSign += n;
      }
      byLetter[row.letter] = entry;
    }

    return c.json({ total, byLetter });
  } catch (err) {
    console.error("Failed to load sample stats", err);
    return c.json({ error: "Could not load stats" }, 500);
  }
});

export default app;
