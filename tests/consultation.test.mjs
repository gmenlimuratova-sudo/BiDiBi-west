import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../api/consultation.mjs";

const request = (question) => new Request("https://bidibi-bio.vercel.app/api/consultation", {
  method: "POST", headers: { "Content-Type": "application/json", Origin: "https://bidibi-bio.vercel.app" },
  body: JSON.stringify({ question }),
});

test("uses the existing Ge_Key variable on the server", async () => {
  const originalKey = process.env.Ge_Key;
  const originalGemini = process.env.GEMINI_API_KEY;
  const originalFetch = globalThis.fetch;
  delete process.env.GEMINI_API_KEY;
  process.env.Ge_Key = "test-key";
  globalThis.fetch = async (_url, options) => {
    assert.equal(_url, "https://generativelanguage.googleapis.com/v1beta/interactions");
    assert.equal(options.headers["x-goog-api-key"], "test-key");
    const body = JSON.parse(options.body);
    assert.equal(body.model, "gemini-3.1-flash-lite");
    assert.equal(body.store, false);
    return { ok: true, json: async () => ({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ answer: "판매 중인 제품은 없습니다.", evidence: "판매 중인 제품 없음" }) }] }] }) };
  };
  try {
    const response = await POST(request("지금 주문할 수 있나요?"));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).answer, "판매 중인 제품은 없습니다.");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.Ge_Key; else process.env.Ge_Key = originalKey;
    if (originalGemini === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = originalGemini;
  }
});

test("rejects oversized questions before calling Gemini", async () => {
  const response = await POST(request("가".repeat(501)));
  assert.equal(response.status, 400);
});
