"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Send, Sparkles, X } from "lucide-react";
import { useT } from "@/frontend/i18n/useT";
import type { ChatMessage } from "@/shared/ai/AiTypes";

const QUICK_PROMPTS = [
  "Đánh giá CV hiện tại của tôi",
  "Tôi nên học kỹ năng nào tiếp theo?",
  "Gợi ý cách viết mục dự án trong CV",
] as const;

export function AiAssistantWidget() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, pending, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function sendMessage(rawText: string) {
    const content = rawText.trim();
    if (!content || pending) return;

    const history = messages.slice(-8);
    const nextUserMessage: ChatMessage = { role: "user", content };
    setMessages((current) => [...current, nextUserMessage]);
    setInput("");
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, history }),
      });
      const data: { reply?: string; error?: string } = await response.json();
      if (!response.ok || !data.reply) {
        setError(data.error ?? "Chưa nhận được phản hồi từ trợ lý AI. Vui lòng thử lại.");
        return;
      }
      setMessages((current) => [...current, { role: "assistant", content: data.reply! }]);
    } catch {
      setError("Chưa thể kết nối tới trợ lý AI. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <>
      {open && (
        <section
          className="ai-drawer"
          role="dialog"
          aria-modal="false"
          aria-label={t("Trợ lý AI Michii")}
        >
          <header className="ai-drawer-header">
            <div className="ai-drawer-title">
              <Sparkles size={20} aria-hidden="true" />
              <div>
                <strong>{t("Trợ lý AI Michii")}</strong>
                <small>{t("Tư vấn dựa trên hồ sơ & mục tiêu của bạn")}</small>
              </div>
            </div>
            <button
              type="button"
              className="ai-drawer-close"
              aria-label={t("Đóng trợ lý AI")}
              onClick={() => setOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div className="ai-drawer-messages" ref={listRef}>
            <div className="ai-bubble ai-bubble-assistant">
              {t("Chào bạn! Mình là Michii AI. Mình có thể hỗ trợ rà soát CV, gợi ý kỹ năng nên học tiếp theo hoặc cách chuẩn bị phỏng vấn dựa trên hồ sơ của bạn.")}
            </div>

            {messages.length === 0 && (
              <div className="ai-quick-prompts">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="ai-quick-prompt"
                    disabled={pending}
                    onClick={() => void sendMessage(t(prompt))}
                  >
                    {t(prompt)}
                  </button>
                ))}
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.role === "user"
                    ? "ai-bubble ai-bubble-user"
                    : "ai-bubble ai-bubble-assistant"
                }
              >
                {message.content}
              </div>
            ))}

            {pending && (
              <div className="ai-bubble ai-bubble-assistant ai-loading" role="status">
                <LoaderCircle size={15} className="ai-spin" aria-hidden="true" />
                {t("Đang suy nghĩ…")}
              </div>
            )}
          </div>

          {error && (
            <p className="ai-drawer-error" role="alert">
              {t(error)}
            </p>
          )}

          <form className="ai-drawer-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              maxLength={1500}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t("Hỏi Michii AI về CV, kỹ năng, JD…")}
              aria-label={t("Câu hỏi cho trợ lý AI")}
              disabled={pending}
            />
            <button
              type="submit"
              className="ai-drawer-send"
              disabled={pending || !input.trim()}
              aria-label={t("Gửi câu hỏi")}
            >
              <Send size={17} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="ai-fab"
        aria-expanded={open}
        aria-label={t(open ? "Đóng trợ lý AI Michii" : "Mở trợ lý AI Michii")}
        onClick={() => setOpen((current) => !current)}
      >
        <Sparkles size={18} aria-hidden="true" />
        <span>{t("Hỏi AI")}</span>
      </button>
    </>
  );
}
