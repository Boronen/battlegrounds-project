import { ProfileHeader } from "./ProfileMedia";
import { GameIcon } from "../GameIcon";
import { useSession } from "./Layout";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { api, useResource, type Page, type Player } from "../api";
import { Form, Pager } from "./forms";

interface Result {
  id: number;
  name: string;
  mode: string;
  place: number;
  delta: number;
}
export function Leaderboard() {
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const { data, error } = useResource<Page<Player>>(
    "leaderboard?search=" + encodeURIComponent(search) + "&page=" + page,
  );
  return (
    <main className="site-page ranking-page">
      <header className="portal-title">
        <GameIcon name="crown" size={42} />
        <h1>Ranglista</h1>
      </header>
      <label>
        Játékos keresése
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </label>
      <p role="status">{error || (!data ? "Ranglista betöltése…" : "")}</p>
      {data && (
        <>
          <ol className="ranking-list" start={(page - 1) * 20 + 1}>
            {data.data.map((p, index) => (
              <li key={p.name}>
                <span aria-label="Találat sorszáma">
                  {(page - 1) * 20 + index + 1}.
                </span>
                <Link to={"/profil/" + p.name}>{p.display_name}</Link>
                <strong>
                  {p.rating} <small>pont</small>
                </strong>
              </li>
            ))}
          </ol>
          {!data.data.length && <p>Nincs találat.</p>}
          <Pager page={page} last={data.last_page} change={setPage} />
        </>
      )}
    </main>
  );
}
export function PublicProfile() {
  const { user } = useSession();
  const { username } = useParams(),
    [page, setPage] = useState(1);
  const path = "profiles/" + encodeURIComponent(username!);
  const profile = useResource<Player & { friendship?: "accepted" | "pending" }>(
      path,
    ),
    history = useResource<Page<Result>>(path + "/matches?page=" + page);
  const p = profile.data;
  const reload = profile.reload;
  useEffect(() => {
    if (p?.friendship !== "pending") return;
    const timer = window.setTimeout(reload, 6000);
    return () => window.clearTimeout(timer);
  }, [p?.friendship, reload]);
  return (
    <main className="site-page">
      {!p && <h1>{username}</h1>}
      <p role="status">{profile.error || history.error}</p>
      {p && (
        <>
          <ProfileHeader player={p} />
          {user &&
            user.name !== p.name &&
            (p.friendship ? (
              <p>
                {p.friendship === "accepted"
                  ? "Már barátok vagytok."
                  : "Függő barátkérelem."}{" "}
                <Link to="/baratok">Barátlista ↗</Link>
              </p>
            ) : (
              <Form
                label="Barátmeghívó küldése"
                submit={async () => {
                  await api("friends", "POST", { name: p.name });
                  profile.reload();
                }}
              >
                {null}
              </Form>
            ))}
        </>
      )}
      <h2>Meccselőzmények</h2>
      {history.data && (
        <>
          {history.data.data.map((r) => (
            <p key={r.id}>
              <Link to={"/meccs/" + r.id}>{r.id}. mérkőzés</Link> · {r.place}.
              hely · {r.delta} pont
            </p>
          ))}
          {!history.data.data.length && <p>Még nincs lezárt mérkőzés.</p>}
          <Pager page={page} last={history.data.last_page} change={setPage} />
        </>
      )}
    </main>
  );
}
export function MatchSummary() {
  const { id } = useParams();
  const { data, error } = useResource<{ mode: string; players: Result[] }>(
    "matches/" + id,
  );
  return (
    <main className="site-page">
      <h1>{id}. mérkőzés</h1>
      <p role="status">{error}</p>
      {data && (
        <>
          <p>{data.mode === "ranked" ? "Rangsorolt" : "Privát"} mérkőzés</p>
          <ol>
            {data.players.map((p) => (
              <li key={p.place}>
                {p.name ? (
                  <Link to={"/profil/" + p.name}>{p.name}</Link>
                ) : (
                  "Törölt játékos"
                )}{" "}
                · {p.delta} pont
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
