import { afterEach, describe, expect, test } from "bun:test";
import { planTurn, startChatty, type ChattyState } from "@sign-language-games/shared/chatty";
import app from "./index";
import { chattyMessages, writeChattyScene } from "./chatty";
import type { Bindings } from "./bindings";

const env = {
  FIREWORKS_BASE_URL: "https://fireworks.test",
  FIREWORKS_MODEL: "test",
  FIREWORKS_API_KEY: "test",
  CHATTY_LIMITER: { limit: async () => ({ success: true }) },
} as unknown as Bindings;

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const good = {
  prompt: 'The kitten blinks. "Mrrp?" it says.',
  choices: [
    { text: "Ask it where it lives.", result: "It points at a star." },
    { text: "Bring it some warm milk.", result: "It drinks it all." },
    { text: "Check the blinking parcel.", result: "It blinks back." },
    { text: "Drift over to the next moon.", result: "The Pip hums along." },
  ],
  remember: ["A kitten is on board."],
};
const reply = (content: unknown) =>
  Response.json({ choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }] });

/** Answers each call in turn; the last answer repeats. Returns the request bodies. */
function stub(...answers: (() => Response | Promise<Response>)[]): string[] {
  const sent: string[] = [];
  globalThis.fetch = ((_url: unknown, init?: RequestInit) => {
    const answer = answers[Math.min(sent.length, answers.length - 1)]!;
    sent.push(String(init?.body));
    return new Promise<Response>((resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      void Promise.resolve(answer()).then(resolve, reject);
    });
  }) as unknown as typeof fetch;
  return sent;
}
const never = () => new Promise<Response>(() => {});
const state: ChattyState = {
  ...startChatty("space", "middle", () => 0.3),
  facts: ["Zib owes you a song."],
  last: { prompt: "Crumbs lead to the cupboard.", choice: "Whisper hello.", result: "It wakes up.", move: "plot" },
};
const post = (body: unknown, e = env) =>
  app.request("/chatty/turn", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, e);

describe("chattyMessages", () => {
  const text = chattyMessages(state).map((m) => m.content).join("\n");
  const plan = planTurn(state);

  test("sends the chosen slice, the memory and the four jobs", () => {
    for (const line of plan.material) expect(text).toContain(line);
    for (const choice of plan.choices) expect(text).toContain(choice.brief);
    expect(text).toContain("Zib owes you a song.");
    expect(text).toContain("Whisper hello.");
    expect(text).toContain("It wakes up.");
    expect(text).toContain("middle");
  });

  test("never sends what comes later", () => {
    expect(text).not.toContain(plan.place.lore.end);
    expect(text).not.toContain(plan.character.lore.end);
  });
});

describe("writeChattyScene", () => {
  test("returns a live scene", async () => {
    const sent = stub(() => reply(good));
    const result = await writeChattyScene(env, state);
    expect(result.ok && result.scene.source).toBe("live");
    expect(sent).toHaveLength(1);
  });

  test("tries once more, saying what was wrong", async () => {
    const sent = stub(() => reply({ ...good, choices: [] }), () => reply(good));
    expect((await writeChattyScene(env, state)).ok).toBe(true);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toContain("4 choices");
  });

  test("gives up after two attempts", async () => {
    const sent = stub(() => reply("not json"));
    expect(await writeChattyScene(env, state)).toMatchObject({ ok: false, status: 502 });
    expect(sent).toHaveLength(2);
  });

  test("a slow call is cut off and tried again, within the total", async () => {
    const sent = stub(never, () => reply(good));
    const started = Date.now();
    expect((await writeChattyScene(env, state, { attemptMs: 40, totalMs: 200 })).ok).toBe(true);
    expect(sent).toHaveLength(2);
    expect(Date.now() - started).toBeLessThan(180);

    stub(never);
    const again = Date.now();
    expect((await writeChattyScene(env, state, { attemptMs: 80, totalMs: 100 })).ok).toBe(false);
    expect(Date.now() - again).toBeLessThan(180);
  });
});

describe("POST /chatty/turn", () => {
  test("writes the next scene", async () => {
    stub(() => reply(good));
    const res = await post({ state });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { scene: { choices: unknown[]; source: string } };
    expect(body.scene.source).toBe("live");
    expect(body.scene.choices).toHaveLength(4);
  });

  test("refuses a state that is not ours, without calling the model", async () => {
    const sent = stub(() => reply(good));
    for (const body of [{}, { state: { ...state, plot: "nope" } }, { state: { ...state, beat: 4 } }, null]) {
      expect((await post(body)).status).toBe(400);
    }
    expect(sent).toHaveLength(0);
  });

  test("is rate limited", async () => {
    const full = { ...env, CHATTY_LIMITER: { limit: async () => ({ success: false }) } } as unknown as Bindings;
    expect((await post({ state }, full)).status).toBe(429);
  });

  test("reports a model failure", async () => {
    stub(() => new Response("no", { status: 500 }));
    expect((await post({ state })).status).toBe(502);
  });
});
