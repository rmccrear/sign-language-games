import { Hono } from "hono";
import { cors } from "hono/cors";
import { GENRES, SAMPLE_LIMITS, isGenreId, parseFeedback, validateSampleTake } from "@sign-language-games/shared";
import { normalizeChattyState } from "@sign-language-games/shared/chatty";
import type { AppEnv, Bindings } from "./bindings";
import { writeChattyScene } from "./chatty";
import { generateStoryScene, parseStorySoFar } from "./fireworks";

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
app.use("/chatty/*", corsMiddleware);
app.use("/feedback", corsMiddleware);
app.use("/samples", corsMiddleware);
app.use("/samples/*", corsMiddleware);

app.get("/health", (c) => c.json({ ok: true }));

app.post("/story/generate", async (c) => {
  const ip = c.req.header("CF-Connecting-IP") ?? "anon";
  const { success } = await c.env.STORY_LIMITER.limit({ key: ip });
  if (!success) {
    return c.json({ error: "Too many requests, try again in a minute" }, 429);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  // Web builds from before genres send no `genre`; they only had the cafe story.
  const genre = (body as { genre?: unknown } | null)?.genre ?? "everyday";
  if (!isGenreId(genre)) {
    const known = GENRES.map((entry) => entry.id).join(", ");
    return c.json({ error: "Invalid request", errors: [`genre must be one of ${known}`] }, 400);
  }

  const result = await generateStoryScene(c.env, genre, parseStorySoFar(body));

  if (!result.ok) {
    return c.json({ error: result.status === 422 ? "Invalid scene" : "Upstream error", errors: result.errors }, result.status);
  }

  return c.json({ scene: result.scene });
});

app.post("/chatty/turn", async (c) => {
  const ip = c.req.header("CF-Connecting-IP") ?? "anon";
  const { success } = await c.env.CHATTY_LIMITER.limit({ key: ip });
  if (!success) {
    return c.json({ error: "Too many requests, try again in a minute" }, 429);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const state = normalizeChattyState((body as { state?: unknown } | null)?.state);
  if (!state || state.beat >= 4) {
    return c.json(
      { error: "Invalid request", errors: ["state must be a saved Chatty Stories game that is not over"] },
      400,
    );
  }

  const result = await writeChattyScene(c.env, state);

  if (!result.ok) {
    return c.json({ error: result.status === 422 ? "Invalid scene" : "Upstream error", errors: result.errors }, result.status);
  }

  return c.json({ scene: result.scene });
});

/** Room for the longest message in multi-byte characters, plus the JSON around it. */
const FEEDBACK_MAX_BODY_BYTES = 10_000;

app.post("/feedback", async (c) => {
  const ip = c.req.header("CF-Connecting-IP") ?? "anon";
  const { success } = await c.env.FEEDBACK_LIMITER.limit({ key: ip });
  if (!success) {
    return c.json({ error: "Too many messages, try again in a minute" }, 429);
  }

  const raw = await c.req.text();
  if (new TextEncoder().encode(raw).byteLength > FEEDBACK_MAX_BODY_BYTES) {
    return c.json({ error: "Message too long" }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const feedback = parseFeedback(body);
  if (!feedback) return c.json({ error: "Invalid message" }, 400);

  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare(
      "INSERT INTO feedback (id, created_at, message, page) VALUES (?, ?, ?, ?)",
    )
      .bind(id, new Date().toISOString(), feedback.message, feedback.page)
      .run();
  } catch (err) {
    console.error("Failed to save feedback", err);
    return c.json({ error: "Could not save message" }, 500);
  }

  return c.json({ id }, 201);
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
