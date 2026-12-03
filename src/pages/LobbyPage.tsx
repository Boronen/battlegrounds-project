import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../api";
import { useSession } from "./Layout";
import { Field, Form } from "./forms";

interface Room {
  id: number;
  code: string;
  mode: string;
  status: string;
  members: { user_id: number; name: string; ready: boolean }[];
}
export function LobbyPage() {
  const { user, showFriends } = useSession(),
    navigate = useNavigate();
  const [room, setRoom] = useState<Room | null>(),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true,
      timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const data = await api<Room | null>("lobbies/current");
        if (active) {
          setRoom(data);
          setError("");
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        if (active) timer = setTimeout(refresh, 1500);
      }
    }
    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    if (room?.status === "running")
      navigate("/jatek/" + room.id, { replace: true });
  }, [room, navigate]);
  const act = async (path: string, body?: unknown) =>
    setRoom(await api<Room | null>(path, "POST", body));
  const mine = room?.members.find((m) => m.user_id === user?.id);
  return (
    <main className="site-page online-hall">
      <header className="room-header">
        <h1>Online játék</h1>
        <p>
          {room
            ? "Az asztalod játékosai és a meccs beállításai."
            : "Ülj a barátaid mellé, vagy keress ellenfeleket a rangsorolt várólistán."}
        </p>
      </header>
      <p role="status">{error}</p>
      {room === undefined ? (
        <p>Szoba keresése…</p>
      ) : room ? (
        <>
          <h2>
            {room.mode === "ranked"
              ? "Rangsorolt várólista"
              : "Szobakód: " + room.code}
          </h2>
          <p>{room.members.length} / 8 játékos</p>
          <ul className="room-seats">
            {room.members.map((m) => (
              <li key={m.user_id}>
                {m.name} {m.ready ? "· Kész" : ""}
              </li>
            ))}
          </ul>
          {room.mode === "private" && (
            <>
              <button onClick={showFriends}>Barát meghívása</button>
              <Form
                label={mine?.ready ? "Mégsem állok készen" : "Készen állok"}
                submit={() =>
                  act("lobbies/" + room.id + "/ready", { ready: !mine?.ready })
                }
              >
                {null}
              </Form>
              {room.members[0]?.user_id === user?.id && (
                <Form
                  label="Meccs indítása"
                  submit={() => act("lobbies/" + room.id + "/start")}
                >
                  {null}
                </Form>
              )}
            </>
          )}
          <Form
            label="Kilépés"
            submit={() => act("lobbies/" + room.id + "/leave")}
          >
            {null}
          </Form>
        </>
      ) : (
        <div className="room-options">
          <section>
            <h2>Rangsorolt</h2>
            <p>Nyolc játékos. A helyezésedért rangpont jár.</p>
            <Form
              label="Rangsorolt várólistára lépek"
              submit={() => act("queue")}
            >
              {null}
            </Form>
          </section>
          <section>
            <h2>Privát asztal</h2>
            <p>Nyiss szobát a barátaidnak, vagy csatlakozz meghívókóddal.</p>
            <Form
              label="Privát szoba létrehozása"
              submit={() => act("lobbies")}
            >
              {null}
            </Form>
            <Form
              label="Csatlakozás"
              submit={(values) => act("lobbies/join", values)}
            >
              <Field name="code" label="Meghívókód" />
            </Form>
          </section>
        </div>
      )}
    </main>
  );
}
