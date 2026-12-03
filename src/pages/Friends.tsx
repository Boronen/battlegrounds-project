import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { api, type Account } from "../api";
import { Chat } from "./Chat";
import { Field, Form } from "./forms";
import { useSession } from "./Layout";

type Friend = {
  id: number;
  display_name: string;
  name: string;
  avatar: string | null;
  online: boolean;
  status: "accepted" | "incoming" | "outgoing";
  invite: "sent" | "received" | null;
};

function Face({ friend }: { friend: Friend }) {
  return (
    <span className="friend-face" aria-hidden="true">
      {friend.avatar ? (
        <img src={"/api/images/" + friend.avatar} alt="" />
      ) : (
        friend.display_name.slice(0, 1)
      )}
    </span>
  );
}

export function Friends() {
  const { user } = useSession();
  return (
    <main className="site-page friends-page">
      <h1>Barátok</h1>
      {user && <FriendsPanel key={user.id} user={user} />}
    </main>
  );
}

export function FriendsPanel({
  user,
  onNavigate,
}: {
  user: Account;
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const [list, setList] = useState<Friend[]>();
  const [selection, select] = useState<number>();
  const [view, setView] = useState<"actions" | "chat" | "remove">("actions");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const rows = await api<Friend[]>("friends");
        if (active) setList(rows);
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        if (active) timer = setTimeout(read, 4000);
      }
    }
    void read();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [version, user.id]);
  const friend = list?.find((f) => f.id === selection);
  function open(f: Friend) {
    select(f.id);
    setAdding(false);
    setView("actions");
    setError("");
  }
  async function act(
    f: Friend,
    action: "invite" | "join" | "remove" | "accept",
  ) {
    setBusy(true);
    setError("");
    try {
      if (action === "invite" || action === "join") {
        await api("friends/" + f.id + "/" + action, "POST");
        if (action === "join") {
          onNavigate?.();
          navigate("/lobbi");
        }
      } else {
        await api("friends/" + f.id, "PATCH", { action });
        if (action === "remove") select(undefined);
      }
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="social-desk">
      <aside className="social-list" aria-label="Barátlista">
        <button
          className="add-friend"
          onClick={() => {
            setAdding(true);
            select(undefined);
            setError("");
          }}
        >
          + Barát hozzáadása
        </button>
        {list?.map((f) => (
          <button
            key={f.id}
            className="person-row"
            aria-pressed={f.id === selection}
            onClick={() => open(f)}
          >
            <Face friend={f} />
            <span>
              <b>{f.display_name}</b>
              <small>
                {f.status === "incoming"
                  ? "Barátkérelem"
                  : f.status === "outgoing"
                    ? "Kérelem elküldve"
                    : f.invite === "received"
                      ? "Játékmeghívó"
                      : f.online
                        ? "Online"
                        : "Offline"}
              </small>
            </span>
            {f.online && <i className="online-dot" aria-hidden="true" />}
          </button>
        ))}
        {!list && !error && <p>Betöltés…</p>}
        {list?.length === 0 && <p>A barátlistád még üres.</p>}
      </aside>
      <div className="social-detail">
        {adding ? (
          <>
            <h3>Barát hozzáadása</h3>
            <Form
              label="Meghívó küldése"
              submit={async (values) => {
                await api("friends", "POST", values);
                setVersion((v) => v + 1);
              }}
            >
              <Field name="name" label="Játékos felhasználóneve" />
            </Form>
            <Link to="/ranglista" onClick={onNavigate}>
              Keresés a ranglistán ↗
            </Link>
          </>
        ) : friend ? (
          <>
            <div className="pal-head">
              <Face friend={friend} />
              <div>
                <h3>{friend.display_name}</h3>
                <small>
                  {friend.status === "accepted"
                    ? friend.online
                      ? "Online"
                      : "Offline"
                    : "Barátkérelem"}
                </small>
              </div>
            </div>
            <nav className="pal-actions" aria-label="Játékosműveletek">
              <Link
                to={"/profil/" + encodeURIComponent(friend.name)}
                onClick={onNavigate}
              >
                Profil <span>↗</span>
              </Link>
              {friend.status === "accepted" ? (
                <>
                  <button
                    disabled={busy || friend.invite === "sent"}
                    onClick={() =>
                      act(
                        friend,
                        friend.invite === "received" ? "join" : "invite",
                      )
                    }
                  >
                    {friend.invite === "received"
                      ? "Csatlakozás a játékhoz"
                      : friend.invite === "sent"
                        ? "Játékmeghívó elküldve"
                        : "Meghívás játékba"}
                  </button>
                  {friend.invite === "sent" && (
                    <Link to="/lobbi" onClick={onNavigate}>
                      Saját szobám ↗
                    </Link>
                  )}
                  <button
                    aria-pressed={view === "chat"}
                    onClick={() => setView("chat")}
                  >
                    Üzenet
                  </button>
                  <button onClick={() => setView("remove")}>Törlés</button>
                </>
              ) : (
                <>
                  {friend.status === "incoming" && (
                    <button
                      disabled={busy}
                      onClick={() => act(friend, "accept")}
                    >
                      Elfogadás
                    </button>
                  )}
                  <button disabled={busy} onClick={() => act(friend, "remove")}>
                    {friend.status === "incoming"
                      ? "Elutasítás"
                      : "Visszavonás"}
                  </button>
                </>
              )}
            </nav>
            {view === "chat" && friend.status === "accepted" && (
              <Chat
                key={friend.id}
                friend={friend}
                me={user.id}
                close={() => setView("actions")}
              />
            )}
            {view === "remove" && (
              <div className="remove-pal">
                <p>
                  Törlöd {friend.display_name} játékost a barátaid közül? A
                  közös üzenetek is törlődnek.
                </p>
                <button disabled={busy} onClick={() => act(friend, "remove")}>
                  Igen, törlöm
                </button>
                <button onClick={() => setView("actions")}>Mégsem</button>
              </div>
            )}
          </>
        ) : (
          <div className="pal-empty">
            <h3>Kivel játszol?</h3>
            <p>
              Válassz játékost a listáról a profiljához, játékmeghíváshoz vagy
              üzenethez.
            </p>
            <Link to="/profil" onClick={onNavigate}>
              Saját profil ↗
            </Link>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
