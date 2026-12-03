import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link } from "react-router";
import { api } from "../api";
import { Field, Form } from "./forms";
import { useSession } from "./Layout";

type Friend = {
  id: number;
  name: string;
  display_name: string;
  status: "accepted" | "incoming" | "outgoing";
};
type Message = {
  id: number;
  sender_id: number;
  body: string;
  created_at: string;
};

export function Friends() {
  const { user } = useSession();
  const [friends, setFriends] = useState<Friend[]>();
  const [selected, setSelected] = useState<number>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((value) => value + 1);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const list = await api<Friend[]>("friends");
        if (active) {
          setFriends(list);
          setError("");
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        if (active) timer = setTimeout(read, 5000);
      }
    }
    void read();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [version, user?.id]);
  const current = friends?.find(
    (f) => f.id === selected && f.status === "accepted",
  );
  async function respond(id: number, action: string) {
    try {
      await api("friends/" + id, "PATCH", { action });
      refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <main className="site-page">
      <h1>Barátok</h1>
      <div className="friends-layout">
        <aside>
          <Form
            label="Meghívó küldése"
            submit={async (values) => {
              await api("friends", "POST", values);
              refresh();
            }}
          >
            <Field name="name" label="Játékos felhasználóneve" />
          </Form>
          <Link to="/ranglista">Játékos keresése a ranglistán</Link>
          <p role="status">{error}</p>
          {!friends && !error && <p>Barátlista betöltése…</p>}
          {friends && (
            <>
              <h2>Meghívók</h2>
              {!friends.some((f) => f.status !== "accepted") && (
                <p>Nincs függő meghívó.</p>
              )}
              {friends
                .filter((f) => f.status !== "accepted")
                .map((f) => (
                  <div className="friend-row" key={f.id}>
                    <Link to={"/profil/" + f.name}>{f.display_name}</Link>
                    <small>
                      {f.status === "incoming"
                        ? "Beérkezett meghívó"
                        : "Elküldött meghívó"}
                    </small>
                    <div>
                      {f.status === "incoming" && (
                        <button onClick={() => respond(f.id, "accept")}>
                          Elfogadás
                        </button>
                      )}
                      <button onClick={() => respond(f.id, "remove")}>
                        {f.status === "incoming" ? "Elutasítás" : "Visszavonás"}
                      </button>
                    </div>
                  </div>
                ))}
              <h2>Beszélgetések</h2>
              {!friends.some((f) => f.status === "accepted") && (
                <p>Elfogadott meghívó után itt nyithatsz chatet.</p>
              )}
              {friends
                .filter((f) => f.status === "accepted")
                .map((f) => (
                  <button
                    key={f.id}
                    className="friend-choice"
                    aria-pressed={selected === f.id}
                    onClick={() => setSelected(f.id)}
                  >
                    {f.display_name}
                  </button>
                ))}
            </>
          )}
        </aside>
        {current && user ? (
          <Chat
            key={current.id}
            friend={current}
            me={user.id}
            close={() => setSelected(undefined)}
          />
        ) : (
          <div className="chat-empty">
            <h2>Üzenetek</h2>
            <p>Válassz egy barátot a beszélgetés megnyitásához.</p>
          </div>
        )}
      </div>
    </main>
  );
}

function Chat({
  friend,
  me,
  close,
}: {
  friend: Friend;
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
