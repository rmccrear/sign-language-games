import { describe, expect, test } from "bun:test";
import app from "./index";
import type { Bindings } from "./bindings";

function setup(allowed = true) {
  const saved: unknown[][] = [];
  const env = {
    ALLOWED_ORIGINS: "https://sign.robertm.cc",
    FEEDBACK_LIMITER: { limit: async () => ({ success: allowed }) },
    DB: { prepare: () => ({ bind: (...row: unknown[]) => ({ run: async () => saved.push(row) }) }) },
  } as unknown as Bindings;
  const post = (body: string, headers: Record<string, string> = {}) =>
    app.request("/feedback", { method: "POST", body, headers: { "Content-Type": "application/json", ...headers } }, env);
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

  test("strips control characters and drops a page that is not a path", async () => {
    const { saved, post } = setup();
    const res = await post(JSON.stringify({ message: "nice\u001b[2J\u0007 game\nreally", page: "javascript:alert(1)" }));
    expect(res.status).toBe(201);
    expect(saved[0]!.slice(2)).toEqual(["nice[2J game\nreally", ""]);
  });

  test("refuses browsers from other sites and bodies that are not JSON", async () => {
    const { saved, post } = setup();
    const body = '{"message":"hi"}';
    expect((await post(body, { Origin: "https://evil.example" })).status).toBe(403);
    expect((await post(body, { "Content-Type": "text/plain" })).status).toBe(415);
    expect((await post(body, { Origin: "https://sign.robertm.cc" })).status).toBe(201);
    expect(saved).toHaveLength(1);
  });

  test("sends security headers", async () => {
    const res = await setup().post('{"message":"hi"}');
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
  });

  test("is rate limited", async () => {
    const { saved, post } = setup(false);
    expect((await post('{"message":"hi"}')).status).toBe(429);
    expect(saved).toHaveLength(0);
  });
});
