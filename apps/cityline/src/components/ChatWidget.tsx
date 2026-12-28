"use client";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  findPhone,
  linkOnWhite,
  textOn,
  type Chip,
  type Reply,
  type WidgetConfig,
} from "../../../../modules/chatbot/shared";
interface Message {
  from: "bot" | "user";
  text: string;
  reply?: Reply;
}
const storageKey = "cityline-chat";
async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
function CallbackForm({
  reply,
  phone,
  onSent,
}: {
  reply: Reply;
  phone: string;
  onSent: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await post("/api/chat/callback", { ...data, topic: reply.id });
      onSent();
    } catch (e) {
      setError((e as Error).message || "Göndərilmədi. Yenidən cəhd edin.");
      setBusy(false);
    }
  }
  return (
    <form className="cl-chat-form" onSubmit={submit}>
      <label>
        Ad
        <input name="name" autoComplete="name" maxLength={80} required />
      </label>
      <label>
        Telefon
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="050 123 45 67"
          defaultValue={phone}
          maxLength={30}
          required
        />
      </label>
      {reply.callback?.needsAddress ? (
        <label>
          Ünvan
          <input
            name="address"
            autoComplete="street-address"
            placeholder="Rayon, küçə, ev"
            maxLength={200}
          />
        </label>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      <button disabled={busy}>{busy ? "Göndərilir…" : "Geri zəng istə"}</button>
    </form>
  );
}
export function ChatWidget({
  locale,
  config,
}: {
  locale: string;
  config: WidgetConfig;
}) {
  const first: Message = {
    from: "bot",
    text: config.greeting,
    reply: { id: "START", text: "", chips: config.startChips },
  };
  const colors = {
    "--chat-header": config.headerColor,
    "--chat-header-text": textOn(config.headerColor),
    "--chat-link": linkOnWhite(config.headerColor),
    "--chat-button": config.buttonColor,
    "--chat-button-text": textOn(config.buttonColor),
    "--chat-bot": config.botBubbleColor,
    "--chat-bot-text": textOn(config.botBubbleColor),
    "--chat-user": config.userBubbleColor,
    "--chat-user-text": textOn(config.userBubbleColor),
  } as CSSProperties;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([first]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      if (Array.isArray(saved?.messages) && saved.messages.length > 1) {
        setMessages(saved.messages);
        setOpen(Boolean(saved.open));
      }
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ open, messages: messages.slice(-40) }),
        );
      } catch {}
    // Long answers start at their first line instead of being scrolled past.
    const box = log.current;
    const last = box?.lastElementChild as HTMLElement | null;
    if (box && last) box.scrollTop = last.offsetTop - 12;
  }, [messages, open, loaded]);
  const add = (...items: Message[]) => setMessages((m) => [...m, ...items]);
  async function ask(text: string, body: unknown) {
    if (busy) return;
    add({ from: "user", text });
    setBusy(true);
    try {
      const reply = (await post("/api/chat", body)) as Reply;
      add({ from: "bot", text: reply.text, reply });
    } catch (e) {
      add({
        from: "bot",
        text: (e as Error).message || "Cavab alınmadı. Yenidən cəhd edin.",
      });
    }
    setBusy(false);
  }
  function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    void ask(text, { message: text });
  }
  function close() {
    setOpen(false);
    toggle.current?.focus();
  }
  const lastUser = messages.findLast((m) => m.from === "user")?.text ?? "";
  return (
    <div className={"cl-chat" + (config.leftSide ? " is-left" : "")} style={colors} lang="az">
      {open ? (
        <section
          className="cl-chat-panel"
          aria-label={config.name}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <header>
            <div>
              <strong>{config.name}</strong>
              <small>{config.subtitle}</small>
            </div>
            <button type="button" onClick={close} aria-label="Çatı bağla">
              ×
            </button>
          </header>
          <div className="cl-chat-log" ref={log} role="log" aria-live="polite" tabIndex={0}>
            {messages.map((m, i) => {
              const last = i === messages.length - 1;
              return (
                <div className={`cl-chat-message is-${m.from}`} key={i}>
                  <p>{m.text}</p>
                  {m.reply?.link ? (
                    <a href={`/${locale}${m.reply.link.href}`}>
                      {m.reply.link.label} ↗
                    </a>
                  ) : null}
                  {last && m.reply?.callback ? (
                    <CallbackForm
                      key={i}
                      reply={m.reply}
                      phone={findPhone(lastUser) ?? ""}
                      onSent={() =>
                        add({
                          from: "bot",
                          text: config.callbackSuccess,
                          reply: { id: "SENT", text: "", chips: config.startChips },
                        })
                      }
                    />
                  ) : null}
                  {last && m.reply?.chips ? (
                    <div className="cl-chat-chips">
                      {m.reply.chips.map((c: Chip) => (
                        <button
                          type="button"
                          key={c.id}
                          disabled={busy}
                          onClick={() => ask(c.label, { id: c.id })}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <form className="cl-chat-input" onSubmit={send}>
            <input
              ref={input}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={500}
              aria-label="Sualınız"
              placeholder="Sualınızı yazın"
              autoComplete="off"
            />
            <button disabled={busy || !draft.trim()}>Göndər</button>
          </form>
        </section>
      ) : null}
      <button
        type="button"
        ref={toggle}
        className="cl-chat-toggle"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          if (!open) setTimeout(() => input.current?.focus(), 0);
        }}
      >
        {open ? "Bağla" : config.buttonLabel}
      </button>
    </div>
  );
}
