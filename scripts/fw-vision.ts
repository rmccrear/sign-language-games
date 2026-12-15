#!/usr/bin/env bun
/**
 * fw-vision: send an image + prompt to Fireworks (Nexus auto) and print the reply.
 * Tests whether Nexus routes image input to a vision-capable model.
 *
 *   bun scripts/fw-vision.ts path/to/image.png "prompt" [--json] [--max-tokens N]
 */
const [img, prompt, ...flags] = process.argv.slice(2);
if (!img || !prompt) {
  console.error('usage: bun scripts/fw-vision.ts <image> "<prompt>" [--json] [--max-tokens N]');
  process.exit(2);
}
const json = flags.includes("--json");
const mi = flags.indexOf("--max-tokens");
const maxTokens = mi >= 0 ? Number(flags[mi + 1]) : 8000;

let key = process.env.FIREWORKS_API_KEY ?? "";
if (!key && process.platform === "darwin") {
  const p = Bun.spawnSync(["security", "find-generic-password", "-s", "FireworksAI", "-a", "fireworks-api-key", "-w"]);
  key = p.stdout.toString().trim();
}
if (!key) { console.error("fw-vision: no key (nexus login)"); process.exit(2); }

const bytes = await Bun.file(img).arrayBuffer();
const mime = img.endsWith(".jpg") || img.endsWith(".jpeg") ? "image/jpeg" : "image/png";
const dataUrl = `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;

const t0 = performance.now();
const res = await fetch("https://api.fireworks.ai/inference/v1/chat/completions", {
  method: "POST",
  headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    model: process.env.FIREWORKS_MODEL ?? "auto",
    max_tokens: maxTokens,
    ...(json ? { response_format: { type: "json_object" } } : {}),
    messages: [{ role: "user", content: [{ type: "image_url", image_url: { url: dataUrl } }, { type: "text", text: prompt }] }],
  }),
});
const served = res.headers.get("x-firerouter-served-model");
if (!res.ok) {
  console.error(`fw-vision: HTTP ${res.status} (served=${served}): ${(await res.text()).slice(0, 800)}`);
  process.exit(1);
}
const data: any = await res.json();
console.log(data.choices?.[0]?.message?.content ?? "");
const u = data.usage ?? {};
console.error(`[fw-vision] model=${data.model ?? served} in=${u.prompt_tokens} out=${u.completion_tokens} ${((performance.now() - t0) / 1000).toFixed(1)}s finish=${data.choices?.[0]?.finish_reason}`);
