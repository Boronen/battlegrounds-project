import type { ReactNode } from "react";
import { ArenaDisplay } from "./pages/ArenaDisplay";

interface LobbyProps {
  seed: string;
  setSeed: (value: string) => void;
  mode: "manual" | "timed";
  setMode: (value: "manual" | "timed") => void;
  connected: boolean;
  start: () => void;
  online: ReactNode;
}

export function Lobby({
  seed,
  setSeed,
  mode,
  setMode,
  connected,
  start,
  online,
}: LobbyProps) {
  return (
    <section className="practice-hall" aria-labelledby="lobby-title">
      <div className="practice-cover">
        <div>
          <h1 id="lobby-title">
            Gyakorló<span>asztal.</span>
          </h1>
          <p>
            Hét bot ül veled szemben. Próbálj ki egy hőst, vagy kísérletezz új
            felállással.
          </p>
          <button
            className="club-cta start-button"
            onClick={start}
            disabled={!connected}
          >
            Mérkőzés indítása ↗
          </button>
          <small className="practice-connection" role="status">
            {connected ? "Szerver online" : "Kapcsolódás a játékszerverhez…"}
          </small>
          <details className="practice-options">
            <summary>Gyakorlómérkőzés beállításai</summary>
            <label>
              Játékmód
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as LobbyProps["mode"])}
              >
                <option value="manual">Kézi körök</option>
                <option value="timed">Időzített körök</option>
              </select>
            </label>
            <label>
              Kezdőérték (opcionális)
              <input
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
                placeholder="Véletlen"
                inputMode="numeric"
              />
            </label>
          </details>
        </div>
        <img
          src="/art/iskolaudvar.webp"
          alt="A gyakorlópálya az iskola udvarán."
        />
      </div>
      <div className="practice-explore">
        <ArenaDisplay />
        {online}
      </div>
    </section>
  );
}
