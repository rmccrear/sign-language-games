import { Hono, type Context, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { GENRES, SAMPLE_LIMITS, isGenreId, isRecord, parseFeedback, validateSampleTake } from "@sign-language-games/shared";
import type { AppEnv, Bindings, RateLimiter } from "./bindings";
import { generateStoryScene, parseStorySoFar } from "./fireworks";
import { isJsonContentType, isOriginAllowed, parseAllowedOrigins, readBodyText } from "./http";

const app = new Hono<AppEnv>();

const allowedOrigins = (env: Bindings): string[] => parseAllowedOrigins(env.ALLOWED_ORIGINS ?? "");

// Every response is JSON for fetch(): nothing here should render, frame or be sniffed.
app.use(
  "*",
  secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    crossOriginResourcePolicy: "cross-origin",
    referrerPolicy: "no-referrer",
  }),
);

const corsMiddleware = cors({
  origin: (origin, c) => (isOriginAllowed(origin, allowedOrigins(c.env as Bindings)) ? origin : ""),
  allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: ["Content-Type"],
  maxAge: 600,
});

/**
 * CORS only stops a page from reading the reply. Without this, any website
 * could still make its visitors' browsers POST here (a form or a text/plain
 * fetch needs no preflight), each from a fresh IP the rate limiter has not
 * seen. So a browser must come from an allowed origin, and every POST must be
 * JSON, which a cross-site page cannot send without passing the preflight.
 */
const guardPosts: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.req.method !== "POST") return next();
  const origin = c.req.header("Origin");
  if (origin !== undefined && !isOriginAllowed(origin, allowedOrigins(c.env))) {
    return c.json({ error: "Origin not allowed" }, 403);
  }
  if (!isJsonContentType(c.req.header("Content-Type"))) {
    return c.json({ error: "Content-Type must be application/json" }, 415);
  }
  return next();
};

for (const path of ["/story/*", "/feedback", "/samples", "/samples/*"]) {
  app.use(path, corsMiddleware);
  app.use(path, guardPosts);
}

/** Room for the previous scene and MAX_SEEN_OPTIONS earlier options, several times over. */
const STORY_MAX_BODY_BYTES = 32_000;

type JsonBody = { ok: true; body: unknown } | { ok: false; response: Response };

/**
 * The start of every POST route: count the request against its rate limiter,
 * read at most `maxBytes` of body, parse it as JSON. The limiter runs first,
 * so refused requests count too.
 */
async function readJsonBody(
  c: Context<AppEnv>,
  limiter: RateLimiter,
  maxBytes: number,
  messages: { limited: string; tooLarge: string },
): Promise<JsonBody> {
  const { success } = await limiter.limit({ key: c.req.header("CF-Connecting-IP") ?? "anon" });
  if (!success) return { ok: false, response: c.json({ error: messages.limited }, 429) };

  const raw = await readBodyText(c.req.raw, maxBytes);
  if (!raw.ok) return { ok: false, response: c.json({ error: messages.tooLarge }, 413) };

  try {
    return { ok: true, body: JSON.parse(raw.text) as unknown };
  } catch {
    return { ok: false, response: c.json({ error: "Invalid JSON body" }, 400) };
  }
}

app.get("/health", (c) => c.json({ ok: true }));

app.post("/story/generate", async (c) => {
  const request = await readJsonBody(c, c.env.STORY_LIMITER, STORY_MAX_BODY_BYTES, {
    limited: "Too many requests, try again in a minute",
    tooLarge: "Request too large",
  });
  if (!request.ok) return request.response;
  const { body } = request;

  // Web builds from before genres send no `genre`; they only had the cafe story.
  const genre = (isRecord(body) ? body.genre : undefined) ?? "everyday";
  if (!isGenreId(genre)) {
    const known = GENRES.map((entry) => entry.id).join(", ");
    return c.json({ error: "Invalid request", errors: [`genre must be one of ${known}`] }, 400);
  }

  const result = await generateStoryScene(c.env, genre, parseStorySoFar(body));

  if (!result.ok) {
    // The details name the upstream service and echo model output: log them, don't send them.
    console.error("Story generation failed", result.status, result.errors);
    return c.json({ error: result.status === 422 ? "Invalid scene" : "Upstream error" }, result.status);
  }

  return c.json({ scene: result.scene });
});

/** Room for the longest message in multi-byte characters, plus the JSON around it. */
const FEEDBACK_MAX_BODY_BYTES = 10_000;

app.post("/feedback", async (c) => {
  const request = await readJsonBody(c, c.env.FEEDBACK_LIMITER, FEEDBACK_MAX_BODY_BYTES, {
    limited: "Too many messages, try again in a minute",
    tooLarge: "Message too long",
  });
  if (!request.ok) return request.response;

  const feedback = parseFeedback(request.body);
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
  const request = await readJsonBody(c, c.env.SAMPLE_LIMITER, SAMPLE_LIMITS.maxBodyBytes, {
    limited: "Too many uploads, try again in a minute",
    tooLarge: "Take too large",
  });
  if (!request.ok) return request.response;

  const result = validateSampleTake(request.body);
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

    // Counts change slowly: let the edge and the browser answer repeat requests.
    c.header("Cache-Control", "public, max-age=60");
    return c.json({ total, byLetter });
  } catch (err) {
    console.error("Failed to load sample stats", err);
    return c.json({ error: "Could not load stats" }, 500);
  }
});

export default app;
