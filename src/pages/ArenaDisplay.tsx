import { useId, useRef, useState } from "react";
import { ARENAS } from "../arenas";

const names: Record<string, string> = {
  pirate: "Rézkikötő",
  beasts: "Cédrusliget",
  dragons: "Parázsfészek",
  naga: "Gyöngyszentély",
  undead: "Néma halmok",
  demon: "Hamukapu",
  murlocs: "Nádaspiac",
  quilboar: "Tövispalánk",
  elementals: "Prizmakohó",
  aberration: "Lila csillagvizsgáló",
};

function ArenaPicture({
  id,
  thumbnail = false,
}: {
  id: string;
  thumbnail?: boolean;
}) {
  const still = "/boards/quay-preview.webp";
  return (
    <picture>
      {id === "pirate" && (
        <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
      )}
      <img
        src={
          thumbnail && id === "pirate"
            ? still
            : "/boards/tribes/" + id + ".webp"
        }
        loading={thumbnail ? "lazy" : "eager"}
        alt={thumbnail ? "" : names[id] + " játéktáblája"}
        width="1536"
        height="864"
      />
    </picture>
  );
}

export function ArenaDisplay() {
  const [index, setIndex] = useState(
    ARENAS.findIndex((a) => a.id === "pirate"),
  );
  const atlas = useRef<HTMLDialogElement>(null),
    title = useId();
  const arena = ARENAS[index];
  function step(by: number) {
    setIndex((i) => (i + by + ARENAS.length) % ARENAS.length);
  }
  return (
    <figure className="arena-display" aria-label="Arénák előnézete">
      <div key={arena.id} className="arena-window">
        <ArenaPicture id={arena.id} />
      </div>
      <figcaption>
        <span aria-live="polite">
          <strong>{names[arena.id]}</strong>
        </span>
        <button onClick={() => step(-1)} aria-label="Előző aréna">
          ←
        </button>
        <button onClick={() => step(1)} aria-label="Következő aréna">
          →
        </button>
      </figcaption>
      <button
        className="atlas-trigger"
        aria-haspopup="dialog"
        onClick={() => atlas.current?.showModal()}
      >
        Összes aréna
      </button>
      <dialog ref={atlas} className="atlas-panel" aria-labelledby={title}>
        <header>
          <h2 id={title}>Arénák</h2>
          <button aria-label="Bezárás" onClick={() => atlas.current?.close()}>
            ×
          </button>
        </header>
        <div className="atlas-grid">
          {ARENAS.map((item, i) => (
            <button
              key={item.id}
              className="atlas-option"
              aria-pressed={i === index}
              onClick={() => {
                setIndex(i);
                atlas.current?.close();
              }}
            >
              <ArenaPicture id={item.id} thumbnail />
              <span>
                {names[item.id]} {i === index && "✓"}
              </span>
            </button>
          ))}
        </div>
      </dialog>
    </figure>
  );
}
