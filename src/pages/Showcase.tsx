import { useState } from "react";
import { Link } from "react-router";
import { HEROES } from "../../shared/catalog";
import { POWER_DEFS } from "../../shared/hero-powers";
import { HeroPick, pickMedia } from "../HeroPick";

export function DeckHome() {
  return <main className="showcase deck-home">
    <section className="deck-cover">
      <div className="cover-copy">
        <p className="game-format">Stratégiai kártyajáték</p>
        <h1>Utolsó pad<span>.</span></h1>
        <p>Válassz hőst, toborozz a fogadóban, és maradj talpon az utolsó párbajig.</p>
        <Link className="play-link" to="/gyakorlas">Játék indítása <span aria-hidden="true">↗</span></Link>
      </div>
      <Link to="/hosok" className="deck-fan" aria-label="Gergő, Vera és Dávid kártyája. Hősalbum megnyitása">
        {["original-2", "original-3", "original-1"].map(id =>
          <img key={id} src={pickMedia(id).card} alt="" width="630" height="1120" />)}
      </Link>
    </section>
    <div className="deck-index">
      <Link to="/arena"><small>Játékmenet</small><strong>A fogadótól a csatáig <span aria-hidden="true">↗</span></strong></Link>
      <Link to="/hosok"><small>{HEROES.length} választható hős</small><strong>Hősalbum <span aria-hidden="true">↗</span></strong></Link>
    </div>
  </main>;
}

export function ArenaGuide() {
  const tactics = [
    ["Toborzás", "A fogadóban aranyból vásárolsz. A megvett egységet a kezedből teheted a táblára."],
    ["Felállás", "Rendezd sorba a csapatod. Három azonos egység aranykártyává egyesül, kijátszásakor magasabb szintről választhatsz jutalmat."],
    ["Párbaj", "A csapatok automatikusan harcolnak. Két csata között újra a fogadóban alakíthatod a következő kör felállását."],
  ];
  return <main className="showcase arena-guide">
    <header><h1>A csatatér</h1><p>Nyolc hely az arénában. A csapatodról a fogadóban döntesz.</p>
      <Link className="play-link" to="/gyakorlas">Játék indítása <span aria-hidden="true">↗</span></Link></header>
    <figure><img src="/hero-picks/arena.webp" alt="Játéktábla a toborzási szakaszban, felül a fogadóval és alul a saját csapattal" /></figure>
    <section className="tactics" aria-label="Egy kör menete">{tactics.map(([name, text]) =>
      <article key={name}><h2>{name}</h2><p>{text}</p></article>)}</section>
  </main>;
}

export function HeroAlbum() {
  const [id, setId] = useState("original-3");
  const [preview, setPreview] = useState(false);
  const selected = HEROES.find(item => item.id === id)!;
  const power = POWER_DEFS[id];
  const media = pickMedia(id);
  return <main className="showcase hero-album">
    <header><h1>Hősalbum</h1><p>A hősöd képessége már az első körben alakíthatja a taktikádat.</p></header>
    <section className="album-card" aria-label="Választott hős">
      <div className="album-art"><img key={id} src={media.card} alt={media.placeholder ? "Iránytűs helyőrző kártya" : selected.name + " renderelt kártyája"} /></div>
      <div className="album-notes">
        <label>Hős kiválasztása<select value={id} onChange={e => setId(e.target.value)}>
          {HEROES.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <div key={id} className="album-power" aria-live="polite">
          <h2>{selected.name}</h2><h3>{power?.name || "Hősképesség"}</h3>
          <p>{power?.text || selected.text}</p>
          {power && <small>{power.passive ? "Passzív képesség" : power.cost + " arany"}</small>}
        </div>
        <button className="play-link" onClick={() => setPreview(true)}>Pick előnézete <span aria-hidden="true">▷</span></button>
        {media.placeholder && <small>Ehhez a hőshöz egyelőre a helyőrző animáció tartozik.</small>}
      </div>
    </section>
    {preview && <HeroPick id={id} close={() => setPreview(false)} />}
  </main>;
}
