import { describe, expect, test } from "bun:test";
import app from "./index";
import type { Bindings } from "./bindings";

function setup(allowed = true) {
  const saved: unknown[][] = [];
  const env = {
    FEEDBACK_LIMITER: { limit: async () => ({ success: allowed }) },
    DB: { prepare: () => ({ bind: (...row: unknown[]) => ({ run: async () => saved.push(row) }) }) },
  } as unknown as Bindings;
  const post = (body: string) => app.request("/feedback", { method: "POST", body }, env);
  return { saved, post };
}

describe("POST /feedback", () => {
  test("saves the trimmed message and page", async () => {
    const { saved, post } = setup();
    const res = await post(JSON.stringify({ message: "  Love it!  ", page: "/story" }));
    expect(res.status).toBe(201);
    expect(saved).toHaveLength(1);
    expect(saved[0]!.slice(2)).toEqual(["Love it!", "/story"]);
  });

  test("rejects empty, oversized and malformed messages", async () => {
    const { saved, post } = setup();
    for (const body of ["nope", "null", "{}", '{"message":"  "}', JSON.stringify({ message: "a".repeat(2001) })]) {
      expect((await post(body)).status).toBe(400);
    }
    expect((await post("a".repeat(20_000))).status).toBe(413);
    expect(saved).toHaveLength(0);
  });

  test("is rate limited", async () => {
    const { saved, post } = setup(false);
    expect((await post('{"message":"hi"}')).status).toBe(429);
    expect(saved).toHaveLength(0);
  });
});
