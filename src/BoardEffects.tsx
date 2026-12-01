import { useEffect, useRef, useState } from "react";
import type { Character } from "../shared/types";
import { tribeFor } from "../shared/tribes";
import "./board-effects.css";

export const signatures: Record<number, [string, string]> = {
  35: ["skid", "Időcsík"], 36: ["arc", "Villámív"],
  392: ["flare", "Reflektorfény"], 393: ["echo", "Visszhanggyűrű"], 394: ["clock", "Óramű"],
};
const props: Record<string, string> = {
  aberration: "Forgasd meg a csillagórát", beasts: "Érintsd meg a levelet",
  naga: "Ébreszd fel a gyöngyöt", dragons: "Lobbantsd fel a parazsat",
  undead: "Gyújtsd meg a léleklámpást", demon: "Ébreszd fel az obszidiánt",
  murlocs: "Riaszd meg a halat", pirate: "Forgasd meg a hajókormányt",
  quilboar: "Koccints az agyarakra", elementals: "Szólaltasd meg a kristályt",
};
export const sprite = (id: string) => 'url("/art/board-fx/' + id + '.webp")';

export function ArenaProp({id}: {id: string}) {
  const [burst, setBurst] = useState(0);
  const serial = useRef(0);
  useEffect(() => {
    if (!burst) return;
    const timer = setTimeout(() => setBurst(0), 800);
    return () => clearTimeout(timer);
  }, [burst]);
  return <button type="button" className="arena-prop" title={props[id]} aria-label={props[id]} onClick={() => setBurst(++serial.current)}>
    <span key={burst} aria-hidden="true" className={'fx-strip prop-art ' + (burst ? 'activated' : 'idle')} style={{backgroundImage:sprite((burst ? 'activate-' : 'idle-') + id)}}/>
  </button>;
}

export function MinionFrame({card}: {card: Character}) {
  return <span aria-hidden="true" className="minion-frame" style={{backgroundImage:[sprite('frame-'+card.ability.trigger),sprite('frame-'+tribeFor(card))].join(',')}}/>;
}

export function Arrival({card}: {card:Character}) {
  return <span className="arrival-fx" aria-hidden="true">{[tribeFor(card),card.ability.trigger].map(id =>
    <span key={id} className="fx-strip" style={{backgroundImage:sprite('arrival-'+id)}}/>
  )}</span>;
}

export function CombatEntrance() {
  const [visible,setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 720);
    return () => clearTimeout(timer);
  }, []);
  return visible ? <div className="combat-entrance"><span aria-hidden="true" className="fx-strip" style={{backgroundImage:sprite("combat")}}/><strong>Harc kezdődik</strong></div> : null;
}
