import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../api/consultation.mjs";
import { answerConsultation, FALLBACK_MODEL, languageForQuestion, MODEL, UNAVAILABLE_BY_LANGUAGE, UNKNOWN_BY_LANGUAGE } from "../lib/consultation-service.mjs";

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
    assert.match(body.system_instruction, /질문의 언어를 스스로 판단/);
    assert.deepEqual(body.response_format.schema.required, ["answer", "evidence", "language"]);
    return { ok: true, json: async () => ({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ answer: "판매 중인 제품은 없습니다.", evidence: "판매 중인 제품 없음", language: "ko" }) }] }] }) };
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

test("keeps a valid translated answer and localizes an unsupported answer", async () => {
  const knowledge = "아직 판매 중인 제품이 없어 주문을 받지 않습니다.";
  const fetcher = (result) => async () => ({
    ok: true,
    json: async () => ({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(result) }] }] }),
  });
  const answer = await answerConsultation({
    question: "Can I order now?", knowledge, apiKey: "test-key",
    fetcher: fetcher({ answer: "We are not taking orders yet.", evidence: knowledge, language: "en" }),
  });
  assert.equal(answer, "We are not taking orders yet.");
  const unknown = await answerConsultation({
    question: "Какая у вас электронная почта?", knowledge, apiKey: "test-key",
    fetcher: fetcher({ answer: "", evidence: "", language: "ru" }),
  });
  assert.equal(unknown, UNKNOWN_BY_LANGUAGE.ru);
  const englishUnknown = await answerConsultation({
    question: "who are your customers?", knowledge, apiKey: "test-key",
    fetcher: fetcher({ answer: "", evidence: "", language: "ko" }),
  });
  assert.equal(englishUnknown, UNKNOWN_BY_LANGUAGE.en);
});

test("chooses the requested language when Gemini cannot answer", () => {
  assert.equal(languageForQuestion("who are your customers?"), "en");
  assert.equal(languageForQuestion("say it in english"), "en");
  assert.equal(languageForQuestion("Какие у вас клиенты?"), "ru");
  assert.equal(languageForQuestion("Qui sont vos clients ?"), "fr");
  assert.equal(languageForQuestion("¿Quiénes son sus clientes?"), "es");
});

test("returns an English outage message for the reported 503 case", async () => {
  const originalKey = process.env.Ge_Key;
  const originalFetch = globalThis.fetch;
  process.env.Ge_Key = "test-key";
  globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({ error: { status: "UNAVAILABLE" } }) });
  try {
    const response = await POST(request("who are your customers?"));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { answer: UNAVAILABLE_BY_LANGUAGE.en, code: "GEMINI_HTTP_503" });
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.Ge_Key; else process.env.Ge_Key = originalKey;
  }
});

test("tries the other free model when Gemini reports temporary unavailability", async () => {
  const knowledge = "아직 판매 중인 제품이 없어 주문을 받지 않습니다.";
  const models = [];
  const answer = await answerConsultation({
    question: "Can I order now?", knowledge, apiKey: "test-key",
    fetcher: async (_url, options) => {
      models.push(JSON.parse(options.body).model);
      if (models.length === 1) return { ok: false, status: 503 };
      return { ok: true, json: async () => ({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ answer: "We are not taking orders yet.", evidence: knowledge, language: "en" }) }] }] }) };
    },
  });
  assert.deepEqual(models, [MODEL, FALLBACK_MODEL]);
  assert.equal(answer, "We are not taking orders yet.");
});

test("retries the primary model once after two temporary failures", async () => {
  const knowledge = "아직 판매 중인 제품이 없어 주문을 받지 않습니다.";
  const models = [];
  const answer = await answerConsultation({
    question: "Can I order now?", knowledge, apiKey: "test-key",
    fetcher: async (_url, options) => {
      models.push(JSON.parse(options.body).model);
      if (models.length < 3) return { ok: false, status: 503, json: async () => ({ error: { status: "UNAVAILABLE" } }) };
      return { ok: true, json: async () => ({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ answer: "We are not taking orders yet.", evidence: knowledge, language: "en" }) }] }] }) };
    },
  });
  assert.deepEqual(models, [MODEL, FALLBACK_MODEL, MODEL]);
  assert.equal(answer, "We are not taking orders yet.");
});
