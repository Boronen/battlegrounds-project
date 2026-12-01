import { useLayoutEffect, useRef } from "react";
import { heroSignatures, sprite } from "./BoardEffects";
import type { CombatBeat } from "./combat-presentation";

export function CombatPlayback({
  beat,
  speed,
  onImpact,
  beatKey,
  ownHeroId,
  enemyHeroId,
}: {
  beat: CombatBeat;
  speed: number;
  onImpact: (key: string) => void;
  beatKey: string;
  ownHeroId?: string | null;
  enemyHeroId?: string | null;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const arena = anchor.current?.closest(".arena");
    if (!arena) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const unit = (id?: string) =>
      id
        ? arena.querySelector<HTMLElement>(
            '[data-unit-id="' + CSS.escape(id) + '"]',
          )
        : null;
    const attack = beat.events.find((event) => event.type === "attack");
    const actor = unit(attack?.actor);
    const defender = unit(attack?.target);
    let animation: Animation | undefined;
    let flight: HTMLSpanElement | undefined;
    const ownSide = actor?.matches(".board, .player-hero") || actor?.closest(".player-hero");
    const signature = heroSignatures[(ownSide ? ownHeroId : enemyHeroId) || ""];
    if (signature && actor && defender) {
      const field = arena.getBoundingClientRect();
      const from = (reduced ? defender : actor).getBoundingClientRect();
      const to = defender.getBoundingClientRect();
      flight = document.createElement("span");
      flight.className = "fx-strip signature-flight";
      flight.setAttribute("aria-hidden", "true");
      flight.dataset.target = attack?.target;
      flight.style.backgroundImage = sprite(signature[0]);
      flight.style.animationDuration = (420 / speed) + "ms";
      flight.style.left = (from.left + from.width / 2 - field.left - arena.clientLeft) + "px";
      flight.style.top = (from.top + from.height / 2 - field.top - arena.clientTop) + "px";
      arena.append(flight);
      if (!reduced) {
        const dx = to.left - from.left + (to.width - from.width) / 2;
        const dy = to.top - from.top + (to.height - from.height) / 2;
        flight.animate([{transform:"none"}, {transform:`translate(${dx}px,${dy}px)`}], {
          duration:275 / speed, fill:"forwards", easing:"ease-in",
        });
      }
    }
    if (!reduced && actor && defender) {
      const start = actor.getBoundingClientRect();
      const end = defender.getBoundingClientRect();
      const x = end.x - start.x + (end.width - start.width) / 2;
      const y = end.y - start.y + (end.height - start.height) / 2;
      actor.classList.add("combat-striker");
      animation = actor.animate(
        [
          { transform: "none" },
          { transform: "translate(" + x + "px," + y + "px)", offset: 0.55 },
          { transform: "none" },
        ],
        { duration: 500 / speed, easing: "ease-in-out" },
      );
    }
    const images: HTMLImageElement[] = [];
    const targets = new Set(
      beat.events
        .filter(
          (event) =>
            event.type === "damage" ||
            (event.type === "shield" && !event.actor),
        )
        .map((event) => event.target),
    );
    const timer = setTimeout(
      () => {
        onImpact(beatKey);
        for (const id of targets) {
          const target = unit(id);
          if (!target) continue;
          const image = document.createElement("img");
          image.className = "card-hit";
          image.alt = "";
          image.src = reduced ? "/art/hit-still.png" : "/art/hit.png";
          target.append(image);
          images.push(image);
        }
      },
      animation ? 275 / speed : 0,
    );
    return () => {
      clearTimeout(timer);
      flight?.remove();
      animation?.cancel();
      actor?.classList.remove("combat-striker");
      images.forEach((image) => image.remove());
    };
  }, [beat, speed, onImpact, beatKey, ownHeroId, enemyHeroId]);
  return <span ref={anchor} hidden />;
}
