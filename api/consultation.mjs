import { readFile } from "node:fs/promises";
import { answerConsultation, unavailableForQuestion } from "../lib/consultation-service.mjs";

export async function POST(request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "허용되지 않은 요청입니다." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 500) {
    return Response.json({ error: "질문은 500자 이내로 입력해 주세요." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.Ge_Key;
  if (!apiKey) {
    return Response.json({ answer: unavailableForQuestion(question), code: "KEY_NOT_CONFIGURED" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const knowledge = await readFile(new URL("../content/상담 자료.md", import.meta.url), "utf8");
    const answer = await answerConsultation({ question, knowledge, apiKey });
    return Response.json({ answer }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof Error && /^GEMINI_HTTP_\d+$/.test(error.message)
      ? error.message
      : error instanceof Error && error.name === "TimeoutError"
        ? "GEMINI_TIMEOUT"
        : "CONSULTATION_UNAVAILABLE";
    return Response.json({ answer: unavailableForQuestion(question), code }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
