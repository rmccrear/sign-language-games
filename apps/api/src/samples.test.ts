import { describe, expect, test } from "bun:test";
import { SAMPLE_LIMITS, type SampleTake } from "@sign-language-games/shared";
import app from "./index";
import type { Bindings } from "./bindings";

type CountRow = { letter: string; label: string; n: number };

function setup({ allowed = true, counts = [] as CountRow[], dbFails = false } = {}) {
  const saved: unknown[][] = [];
  const fail = async () => {
    throw new Error("D1 is down");
  };
  const env = {
    ALLOWED_ORIGINS: "https://sign.robertm.cc",
    SAMPLE_LIMITER: { limit: async () => ({ success: allowed }) },
    DB: {
      prepare: () => ({
        bind: (...row: unknown[]) => ({ run: dbFails ? fail : async () => saved.push(row) }),
        all: dbFails ? fail : async () => ({ results: counts }),
      }),
    },
  } as unknown as Bindings;
  const post = (body: string, headers: Record<string, string> = {}) =>
    app.request("/samples", { method: "POST", body, headers: { "Content-Type": "application/json", ...headers } }, env);
  const stats = () => app.request("/samples/stats", {}, env);
  return { saved, post, stats };
}

function take(overrides: Partial<SampleTake> = {}): SampleTake {
  const frames = Array.from({ length: SAMPLE_LIMITS.minFrames }, (_, i) => ({
    t: i * 33,
    handedness: "Right" as const,
    landmarks: Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 })),
    scores: [],
  }));
  return { v: 1, letter: "A", label: "good", source: "camera", startedAt: "2026-12-24T00:00:00.000Z", frames, ...overrides };
}

describe("POST /samples", () => {
  test("stores a valid take, one column per field", async () => {
    const { saved, post } = setup();
    const sent = take({ signerId: "sg_abc123", fluency: "learning", dominantHand: "left" });
    const res = await post(JSON.stringify(sent));
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };

    expect(saved).toHaveLength(1);
    const [rowId, createdAt, letter, label, source, signerId, fluency, hand, frameCount, json] = saved[0]!;
    expect(rowId).toBe(id);
    expect(Number.isNaN(Date.parse(String(createdAt)))).toBe(false);
    expect([letter, label, source, signerId, fluency, hand]).toEqual(["A", "good", "camera", "sg_abc123", "learning", "left"]);
    expect(frameCount).toBe(sent.frames.length);
    expect(JSON.parse(String(json))).toEqual(sent);
  });

  test("stores null for the optional fields a take leaves out", async () => {
    const { saved, post } = setup();
    expect((await post(JSON.stringify(take()))).status).toBe(201);
    expect(saved[0]!.slice(5, 8)).toEqual([null, null, null]);
  });

  test("rejects an invalid take and lists at most 20 errors", async () => {
    const { saved, post } = setup();
    const res = await post(JSON.stringify({ ...take(), letter: "?", frames: Array(50).fill({}) }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; errors: string[] };
    expect(body.error).toBe("Invalid take");
    expect(body.errors.length).toBeGreaterThan(0);
    expect(body.errors.length).toBeLessThanOrEqual(20);
    expect(saved).toHaveLength(0);
  });

  test("rejects malformed JSON, oversized bodies and other origins", async () => {
    const { saved, post } = setup();
    expect((await post("{nope")).status).toBe(400);
    expect((await post("a".repeat(SAMPLE_LIMITS.maxBodyBytes + 1))).status).toBe(413);
    expect((await post(JSON.stringify(take()), { Origin: "https://evil.example" })).status).toBe(403);
    expect((await post(JSON.stringify(take()), { "Content-Type": "text/plain" })).status).toBe(415);
    expect(saved).toHaveLength(0);
  });

  test("is rate limited", async () => {
    const { saved, post } = setup({ allowed: false });
    expect((await post(JSON.stringify(take()))).status).toBe(429);
    expect(saved).toHaveLength(0);
  });

  test("answers 500 when the database fails", async () => {
    const res = await setup({ dbFails: true }).post(JSON.stringify(take()));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Could not save take" });
  });
});

describe("GET /samples/stats", () => {
  test("adds up the counts by letter and label", async () => {
    const { stats } = setup({
      counts: [
        { letter: "A", label: "good", n: 3 },
        { letter: "A", label: "mistake", n: 1 },
        { letter: "A", label: "not-sign", n: 2 },
        { letter: "B", label: "good", n: 5 },
      ],
    });
    const res = await stats();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=60");
    expect(await res.json()).toEqual({
      total: 11,
      byLetter: { A: { good: 3, mistake: 1, notSign: 2 }, B: { good: 5, mistake: 0, notSign: 0 } },
    });
  });

  test("answers 500 when the database fails", async () => {
    expect((await setup({ dbFails: true }).stats()).status).toBe(500);
  });
});
