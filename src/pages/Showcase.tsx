import { useState } from "react";
import { Link } from "react-router";
import { HEROES } from "../../shared/catalog";
import { POWER_DEFS } from "../../shared/hero-powers";
import { HeroPick, pickMedia } from "../HeroPick";
import { ARENAS } from "../arenas";
import { ArenaDisplay } from "./ArenaDisplay";

const featured = ["original-3", "original-1", "original-2"];
const heroes = featured.map((id) => HEROES.find((hero) => hero.id === id)!);

export function DeckHome() {
  const [film, setFilm] = useState<string>();
  return (
    <main className="club-home">
      <section className="tin-cover">
        <div className="cover-title">
          <h1 aria-label="Csatatér.">
            Csata<span>tér.</span>
          </h1>
          <p>
            Az osztály egy pakliban. Válassz hőst, rakd össze a csapatod, és
            maradj talpon az utolsó párbajig.
          </p>
          <Link to="/gyakorlas" className="club-cta">
            Játék indítása <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <picture>
          <source media="(max-width: 640px)" srcSet="/art/asztali-arena-mobile.webp" />
          <img
            className="tin-art"
            src="/art/asztali-arena.webp"
            alt="Nyitott tolltartóból épült pixelaréna, apró figurákkal és Vera, illetve Gergő kártyájával."
            width="1200"
            height="800"
            fetchPriority="high"
          />
        </picture>
      </section>
      <div className="game-facts" aria-label="A játék számokban">
        <span>
          <b>8</b> játékos egy asztalnál
        </span>
        <Link to="/hosok">
          <b>{HEROES.length}</b> választható hős&nbsp;↗
        </Link>
        <Link to="/arena">
          <b>{ARENAS.length}</b> különböző aréna&nbsp;↗
        </Link>
      </div>
      <section className="cast-section">
        <header>
          <h2>
            Az osztályból
            <br />
            az arénába.
          </h2>
          <Link to="/hosok">Teljes hősalbum ↗</Link>
        </header>
        <div className="cast-line">
          {heroes.map((hero) => (
            <article key={hero.id} data-person={hero.id}>
              <button
                className="cast-film"
                onClick={() => setFilm(hero.id)}
                aria-label={hero.name + " kisfilmje"}
              >
                <img loading="lazy" src={pickMedia(hero.id).card} width="540" height="960" alt="" />
                <span aria-hidden="true">▶</span>
              </button>
              <div>
                <h3>{hero.name}</h3>
                <span>{POWER_DEFS[hero.id]?.name}</span>
                <span className="cast-watch" aria-hidden="true">▶ Kisfilm</span>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="school-story">
        <picture>
          <source media="(max-width: 640px)" srcSet="/art/iskolaudvar-mobile.webp" />
          <img
            src="/art/iskolaudvar.webp"
            alt="Napsütötte iskolaudvar röplabdapályával, pixelrajzon."
            loading="lazy"
            width="1440"
            height="600"
          />
        </picture>
        <div>
          <h2>
            Hívd ki
            <br />a többieket.
          </h2>
          <p>
            Nyiss egy privát asztalt, hívd meg a barátaidat, és indítsátok
            együtt a meccset.
          </p>
          <Link className="club-cta" to="/lobbi">
            Online játék <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
      {film && <HeroPick id={film} close={() => setFilm(undefined)} />}
    </main>
  );
}

export function ArenaGuide() {
  return (
    <main className="arena-book">
      <header className="book-head">
        <h1>A csatatér</h1>
        <p>Tíz helyszín, ugyanaz a tét. Lapozd végig a játéktáblákat!</p>
      </header>
      <ArenaDisplay />
      <section className="round-guide">
        <h2>Egy kör menete</h2>
        <dl>
          <div>
            <dt>Toborzás</dt>
            <dd>
              A fogadóban aranyért veszel egységeket. A kezedből játszhatod ki
              őket.
            </dd>
          </div>
          <div>
            <dt>Felállás</dt>
            <dd>
              A helyük számít. Rendezd sorba a csapatod, vagy gyűjts három
              egyforma lapot egy aranykártyához.
            </dd>
          </div>
          <div>
            <dt>Párbaj</dt>
            <dd>
              A csapatok automatikusan harcolnak. Utána újra a fogadóban döntesz
              a folytatásról.
            </dd>
          </div>
        </dl>
        <Link className="club-cta" to="/gyakorlas">
          Kipróbálom ↗
        </Link>
      </section>
    </main>
  );
}

export function HeroAlbum() {
  const [id, setId] = useState("original-3");
  const [film, setFilm] = useState(false);
  const hero = HEROES.find((item) => item.id === id)!;
  const power = POWER_DEFS[id],
    media = pickMedia(id);
  return (
    <main className="album-book">
      <header className="book-head">
        <h1>Hősalbum</h1>
        <p>
          Válassz az osztály {HEROES.length} hőse közül. Melyik képesség köré
          építenél csapatot?
        </p>
      </header>
      <section className="album-spread" data-person={id}>
        <nav className="album-index" aria-label="Hősök saját kisfilmmel">
          {heroes.map((item) => (
            <button
              key={item.id}
              aria-pressed={id === item.id}
              onClick={() => setId(item.id)}
            >
              <img src={pickMedia(item.id).card} alt="" />
              <span>{item.name}</span>
              {id === item.id && <b aria-hidden="true">✓</b>}
            </button>
          ))}
          <label>
            Hős kiválasztása
            <select value={id} onChange={(e) => setId(e.target.value)}>
              {HEROES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </nav>
        <figure>
          <img
            key={id}
            src={media.card}
            alt={
              media.placeholder
                ? "Iránytűs helyőrző"
                : hero.name + " hőskártyája"
            }
          />
        </figure>
        <div className="hero-entry" aria-live="polite">
          <h2>{hero.name}</h2>
          <h3>{power?.name || "Hősképesség"}</h3>
          <p>{power?.text || hero.text}</p>
          {power && (
            <strong>
              {power.passive ? "Passzív képesség" : power.cost + " arany"}
            </strong>
          )}
          <button className="club-cta" onClick={() => setFilm(true)}>
            Pick előnézete ▷
          </button>
          {media.placeholder && (
            <small>A saját kisfilm elkészültéig a helyőrző látható.</small>
          )}
        </div>
      </section>
      {film && <HeroPick id={id} close={() => setFilm(false)} />}
    </main>
  );
}
