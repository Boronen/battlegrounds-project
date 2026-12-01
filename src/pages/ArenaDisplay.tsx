import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { ARENAS } from "../arenas";

const names: Record<string, string> = {
  pirate: "Rézkikötő", beasts: "Cédrusliget", dragons: "Parázsfészek",
  naga: "Gyöngyszentély", undead: "Néma halmok", demon: "Hamukapu",
  murlocs: "Nádaspiac", quilboar: "Tövispalánk", elementals: "Prizmakohó",
  aberration: "Lila csillagvizsgáló",
};

function ArenaPicture({ id, thumbnail = false }: { id: string; thumbnail?: boolean }) {
  const path = "/boards/tribes/" + id + ".webp";
  return (
    <picture>
      {id === "pirate" && <source media="(prefers-reduced-motion: reduce)" srcSet="/boards/quay-preview.webp" />}
      <img src={thumbnail && id === "pirate" ? "/boards/quay-preview.webp" : path}
        alt={thumbnail ? "" : names[id] + " játéktáblája"} width="1536" height="864" />
    </picture>
  );
}

export function ArenaDisplay() {
  const [index, setIndex] = useState(ARENAS.findIndex(a => a.id === "pirate"));
  const [direction, setDirection] = useState(1);
  const reduceMotion = useReducedMotion();
  const arena = ARENAS[index];
  function choose(next: number, direction: number) {
    setDirection(direction);
    setIndex((next + ARENAS.length) % ARENAS.length);
  }
  return (
    <LazyMotion features={domAnimation}>
      <figure className="arena-display" aria-label="Arénák előnézete">
        <div className="arena-window">
          <m.div key={arena.id} initial={reduceMotion ? false : { opacity: 0.65, x: direction * 10 }}
            animate={{ opacity: 1, x: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}>
            <ArenaPicture id={arena.id} />
          </m.div>
        </div>
        <figcaption>
          <span aria-live="polite"><small>Arénaelőnézet</small><strong>{names[arena.id]}</strong></span>
          <button type="button" aria-label="Előző aréna" onClick={() => choose(index - 1, -1)}>‹</button>
          <button type="button" aria-label="Következő aréna" onClick={() => choose(index + 1, 1)}>›</button>
        </figcaption>
        <Dialog.Root>
          <Dialog.Trigger className="atlas-trigger">Összes aréna</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="atlas-shade" />
            <Dialog.Content className="atlas-panel" aria-describedby={undefined}>
              <header><Dialog.Title>Arénák</Dialog.Title><Dialog.Close aria-label="Bezárás">×</Dialog.Close></header>
              <div className="atlas-grid">
                {ARENAS.map((item, i) => (
                  <Dialog.Close key={item.id} asChild>
                    <button className="atlas-option" aria-pressed={i === index}
                      onClick={() => choose(i, Math.sign(i - index))}>
                      <ArenaPicture id={item.id} thumbnail /><span>{names[item.id]}</span>
                    </button>
                  </Dialog.Close>
                ))}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </figure>
    </LazyMotion>
  );
}
