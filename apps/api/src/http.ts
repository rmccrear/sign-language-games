export type BodyRead = { ok: true; text: string } | { ok: false; status: 413 };

/**
 * Reads a request body as text, giving up as soon as it passes `maxBytes`.
 * A body sent without Content-Length is counted as it streams in, so an
 * oversized upload is never held in memory.
 */
export async function readBodyText(request: Request, maxBytes: number): Promise<BodyRead> {
  const declared = request.headers.get("Content-Length");
  if (declared !== null && Number(declared) > maxBytes) return { ok: false, status: 413 };
  if (!request.body) return { ok: true, text: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return { ok: false, status: 413 };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(bytes) };
}

/** True when a Content-Type header names JSON, with or without parameters. */
export function isJsonContentType(header: string | null | undefined): boolean {
  return (header ?? "").split(";")[0]!.trim().toLowerCase() === "application/json";
}

/** Splits the comma-separated ALLOWED_ORIGINS variable. */
export function parseAllowedOrigins(raw: string): string[] {
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/** Preview deployments of the Pages project that serves sign.robertm.cc. */
const PAGES_PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.sign-language-games\.pages\.dev$/;

/** True for a listed web origin or one of the project's own preview deployments. */
export function isOriginAllowed(origin: string, allowed: readonly string[]): boolean {
  return allowed.includes(origin) || PAGES_PREVIEW_ORIGIN.test(origin);
}
