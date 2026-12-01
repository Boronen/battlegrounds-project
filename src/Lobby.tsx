import { lazy, Suspense, type ReactNode } from "react";
import { GameIcon } from "./GameIcon";

const ArenaDisplay = lazy(() => import("./pages/ArenaDisplay").then(module => ({ default: module.ArenaDisplay })));

interface LobbyProps {
  seed: string;
  setSeed: (value: string) => void;
  mode: "manual" | "timed";
  setMode: (value: "manual" | "timed") => void;
  connected: boolean;
  start: () => void;
  online: ReactNode;
}

export function Lobby({ seed, setSeed, mode, setMode, connected, start, online }: LobbyProps) {
  return (
    <section className="entry-lobby portal-lobby" aria-labelledby="lobby-title">
      <div className="entry-content">
        <div className="opening-hand">
          <div className="opening-copy">
            <h1 id="lobby-title">Csatatér</h1>
            <p>Válassz hőst, toborozz csapatot, és játssz hét ellenféllel az arénában.</p>
            <button type="button" className="primary start-button" onClick={start} disabled={!connected}>Mérkőzés indítása</button>
            <details className="match-options">
              <summary>Gyakorlómérkőzés beállításai</summary>
              <div className="entry-fields">
                <label>Játékmód<select value={mode} onChange={event => setMode(event.target.value as LobbyProps["mode"])}><option value="manual">Kézi körök</option><option value="timed">Időzített körök</option></select></label>
                <label>Kezdőérték (opcionális)<input value={seed} onChange={event => setSeed(event.target.value)} placeholder="Véletlen" inputMode="numeric" /></label>
              </div>
            </details>
            <span role="status" className="lobby-connection">{connected ? "Szerver online" : "Kapcsolódás a játékszerverhez…"}</span>
          </div>
          <div className="portrait-hand" aria-hidden="true">
            {[{ id: 5, icon: "swords" }, { id: 15, icon: "spark" }, { id: 1, icon: "shield" }].map(({ id, icon }) =>
              <div className="portrait-leaf" key={id}><img src={'/portraits/sketch/' + id + '.png'} alt="" /><span><GameIcon name={icon as "swords" | "spark" | "shield"} size={24} /></span></div>
            )}
          </div>
        </div>
        <div className="lobby-shelf">
          <Suspense fallback={<div className="arena-display" aria-busy="true">Arénák betöltése…</div>}><ArenaDisplay /></Suspense>
          {online}
        </div>
      </div>
    </section>
  );
}
