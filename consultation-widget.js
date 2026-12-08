(() => {
  const root = document.createElement("div");
  root.className = "chat-widget";
  root.innerHTML = `<section class="chat-panel" aria-label="AI 상담 창" hidden>
    <header class="chat-head"><div><strong>BiDiBi AI 상담</strong><small>상담 자료에 있는 내용만 안내합니다.</small></div><button type="button" class="chat-close" aria-label="상담 창 닫기">×</button></header>
    <div class="chat-messages" role="log" aria-live="polite"><p class="chat-intro">궁금한 내용을 물어보세요. 자료에 없는 내용은 문의처를 안내해 드립니다.</p></div>
    <form class="chat-form"><label class="chat-visually-hidden" for="chat-question">질문</label><input id="chat-question" maxlength="500" placeholder="질문을 입력해 주세요" required><button type="submit">보내기</button></form>
    <p class="chat-note">질문은 Gemini로 전송됩니다. 개인정보는 입력하지 마세요. 확인이 필요하면 010-0055-6677로 문의해 주세요.</p>
  </section><button type="button" class="chat-toggle" aria-label="AI 상담 창 열기" aria-expanded="false">AI 상담</button>`;
  document.body.append(root);

  const panel = root.querySelector(".chat-panel");
  const toggle = root.querySelector(".chat-toggle");
  const close = root.querySelector(".chat-close");
  const form = root.querySelector(".chat-form");
  const input = root.querySelector("#chat-question");
  const messages = root.querySelector(".chat-messages");
  const send = form.querySelector("button");

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "닫기" : "AI 상담";
    toggle.setAttribute("aria-label", open ? "상담 창 닫기" : "AI 상담 창 열기");
    if (open) input.focus();
  }
  function addMessage(role, text) {
    const bubble = document.createElement("p");
    bubble.className = `chat-message ${role}`;
    bubble.textContent = text;
    messages.append(bubble);
    messages.scrollTop = messages.scrollHeight;
  }
  toggle.addEventListener("click", () => setOpen(panel.hidden));
  close.addEventListener("click", () => setOpen(false));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || send.disabled) return;
    addMessage("user", question);
    input.value = "";
    input.disabled = send.disabled = true;
    try {
      const response = await fetch("/api/consultation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      const data = await response.json();
      addMessage("assistant", data.answer || "답변을 받지 못했습니다. 010-0055-6677로 문의해 주세요.");
    } catch {
      addMessage("assistant", "상담 연결에 문제가 있습니다. 010-0055-6677로 문의해 주세요.");
    } finally {
      input.disabled = send.disabled = false;
      input.focus();
    }
  });
})();
