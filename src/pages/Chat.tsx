import {
  useState,
  useCallback,
  useEffect,
  useRef,
  type FormEvent,
} from "react";
import { api } from "../api";

type Message = {
  id: number;
  sender_id: number;
  body: string;
  created_at: string;
};
export function Chat({
  friend,
  me,
  close,
}: {
  friend: { id: number; display_name: string };
  me: number;
  close: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [ready, setReady] = useState(false);
  const [older, setOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [pollError, setPollError] = useState("");
  const [actionError, setActionError] = useState("");
  const history = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const previousHeight = useRef<number | null>(null);
  const path = "friends/" + friend.id + "/messages";
  const merge = useCallback((incoming: Message[]) => {
    if (!incoming.length) return;
    setMessages((existing) => {
      const byId = new Map(existing.map((message) => [message.id, message]));
      for (const message of incoming) byId.set(message.id, message);
      return [...byId.values()].sort((a, b) => a.id - b.id);
    });
  }, []);
  useEffect(() => {
    let active = true,
      cursor: number | undefined,
      timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const page = await api<Message[]>(
          cursor === undefined ? path : path + "?after=" + cursor,
        );
        if (!active) return;
        if (cursor === undefined) setOlder(page.length === 50);
        cursor = page.at(-1)?.id ?? cursor ?? 0;
        merge(page);
        setReady(true);
        setPollError("");
      } catch (e) {
        if (active) setPollError((e as Error).message);
      } finally {
        if (active) timer = setTimeout(poll, 1800);
      }
    }
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [merge, path]);
  useEffect(() => {
    const node = history.current;
    if (!node) return;
    if (previousHeight.current !== null) {
      node.scrollTop += node.scrollHeight - previousHeight.current;
      previousHeight.current = null;
    } else if (follow.current) node.scrollTop = node.scrollHeight;
  }, [messages]);
  async function earlier() {
    setLoadingOlder(true);
    try {
      const batch = await api<Message[]>(path + "?before=" + messages[0].id);
      if (batch.length)
        previousHeight.current = history.current?.scrollHeight ?? null;
      merge(batch);
      setOlder(batch.length === 50);
      setActionError("");
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setLoadingOlder(false);
    }
  }
  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending || !draft.trim()) return;
    setSending(true);
    setActionError("");
    try {
      const message = await api<Message>(path, "POST", { body: draft.trim() });
      follow.current = true;
      merge([message]);
      setDraft("");
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="chat-window" aria-label="Privát beszélgetés">
      <header>
        <h2>{friend.display_name}</h2>
        <button onClick={close}>Bezárás</button>
      </header>
      {older && (
        <button disabled={loadingOlder} onClick={earlier}>
          Korábbi üzenetek
        </button>
      )}
      <div
        className="chat-history"
        role="log"
        aria-label="Üzenetek"
        ref={history}
        onScroll={(e) => {
          const node = e.currentTarget;
          follow.current =
            node.scrollHeight - node.clientHeight - node.scrollTop < 50;
        }}
      >
        {!messages.length && (
          <p>{ready ? "Írd meg az első üzenetet." : "Üzenetek betöltése…"}</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.sender_id === me ? "mine" : "theirs"}>
            <small>{m.sender_id === me ? "Te" : friend.display_name}</small>
            <p>{m.body}</p>
          </div>
        ))}
      </div>
      <form onSubmit={send}>
        <label>
          Üzenet
          <input
            value={draft}
            maxLength={2000}
            disabled={sending}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <button disabled={sending || !draft.trim()}>Küldés</button>
      </form>
      <span role="status">{actionError || pollError}</span>
    </section>
  );
}
