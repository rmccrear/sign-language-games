import { describe, expect, test } from "bun:test";
import { isJsonContentType, isOriginAllowed, parseAllowedOrigins, readBodyText } from "./http";

const post = (body: BodyInit | null, headers?: Record<string, string>) =>
  new Request("https://api.test/", { method: "POST", body, headers, duplex: "half" } as RequestInit);

/** A body sent in chunks, so the request carries no Content-Length. */
const streamed = (chunks: number, chunkBytes: number) => {
  let sent = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent++ < chunks) controller.enqueue(new Uint8Array(chunkBytes).fill(97));
      else controller.close();
    },
  });
};

describe("readBodyText", () => {
  test("returns a small body, multi-byte characters included", async () => {
    expect(await readBodyText(post("héllo 👋"), 100)).toEqual({ ok: true, text: "héllo 👋" });
  });

  test("returns an empty string when there is no body", async () => {
    expect(await readBodyText(post(null), 100)).toEqual({ ok: true, text: "" });
  });

  test("accepts a body exactly at the limit and rejects one byte more", async () => {
    expect((await readBodyText(post("a".repeat(100)), 100)).ok).toBe(true);
    expect(await readBodyText(post("a".repeat(101)), 100)).toEqual({ ok: false, status: 413 });
  });

  test("rejects on a declared length without reading the body", async () => {
    const request = post("tiny", { "Content-Length": "5000" });
    expect(await readBodyText(request, 100)).toEqual({ ok: false, status: 413 });
    expect(request.bodyUsed).toBe(false);
  });

  test("stops reading a streamed body once it passes the limit", async () => {
    const request = post(streamed(1000, 1024));
    expect(request.headers.get("Content-Length")).toBeNull();
    expect(await readBodyText(request, 4096)).toEqual({ ok: false, status: 413 });
  });

  test("reads a streamed body that fits", async () => {
    const result = await readBodyText(post(streamed(3, 10)), 4096);
    expect(result).toEqual({ ok: true, text: "a".repeat(30) });
  });
});

describe("isJsonContentType", () => {
  test("accepts JSON with or without parameters", () => {
    for (const header of ["application/json", "application/json; charset=utf-8", "Application/JSON"]) {
      expect(isJsonContentType(header)).toBe(true);
    }
  });

  test("rejects everything a plain HTML form can send", () => {
    for (const header of ["text/plain", "", null, undefined, "application/jsonp", "text/plain; application/json"]) {
      expect(isJsonContentType(header)).toBe(false);
    }
  });
});

describe("allowed origins", () => {
  const allowed = parseAllowedOrigins(" https://sign.robertm.cc, http://localhost:24680 ,,");

  test("parses the comma-separated list", () => {
    expect(allowed).toEqual(["https://sign.robertm.cc", "http://localhost:24680"]);
  });

  test("allows listed origins and the project's preview deployments", () => {
    expect(isOriginAllowed("https://sign.robertm.cc", allowed)).toBe(true);
    expect(isOriginAllowed("https://abc123.sign-language-games.pages.dev", allowed)).toBe(true);
  });

  test("rejects other origins, lookalikes included", () => {
    for (const origin of [
      "https://evil.example",
      "http://sign.robertm.cc",
      "https://evil.example/.sign-language-games.pages.dev",
      "https://x.sign-language-games.pages.dev.evil.com",
      "null",
    ]) {
      expect(isOriginAllowed(origin, allowed)).toBe(false);
    }
  });
});
