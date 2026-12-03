import { useState } from "react";
import { Link } from "react-router";
import { HEROES } from "../../shared/catalog";
import { POWER_DEFS } from "../../shared/hero-powers";
import { HeroPick, pickMedia } from "../HeroPick";

export function DeckHome() {
  return (
    <main className="showcase deck-home">
      <section className="deck-cover">
        <div className="cover-copy">
          <p className="game-format">Stratégiai kártyajáték</p>
          <h1>
            Utolsó pad<span>.</span>
          </h1>
          <p>
            Válassz hőst, toborozz a fogadóban, és maradj talpon az utolsó
            párbajig.
          </p>
          <Link className="play-link" to="/gyakorlas">
            Játék indítása <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <img
          className="pixel-cover"
          src="/art/classroom-pixel.webp"
          width="1672"
          height="941"
          fetchPriority="high"
          alt="Pixelrajzos tanterem, ahol a diákok a padra terített kártyák és egy apró vár köré gyűlnek."
        />
      </section>
      <nav className="chapter-links" aria-label="Fedezd fel a játékot">
        <Link to="/arena">
          A fogadótól a csatáig <span aria-hidden="true">↗</span>
        </Link>
        <Link to="/hosok">
          A {HEROES.length} hős albuma <span aria-hidden="true">↗</span>
        </Link>
      </nav>
      <section className="home-shelf">
        <h2>Az osztály hősei</h2>
        <HeroShelf featured />
      </section>
    </main>
  );
}

export function ArenaGuide() {
  const tactics = [
    [
      "Toborzás",
      "A fogadóban aranyból vásárolsz. A megvett egységet a kezedből teheted a táblára.",
    ],
    [
      "Felállás",
      "Rendezd sorba a csapatod. Három azonos egység aranykártyává egyesül, kijátszásakor magasabb szintről választhatsz jutalmat.",
    ],
    [
      "Párbaj",
      "A csapatok automatikusan harcolnak. Két csata között újra a fogadóban alakíthatod a következő kör felállását.",
    ],
  ];
  return (
    <main className="showcase arena-guide">
      <header>
        <h1>A csatatér</h1>
        <p>Nyolc hely az arénában. A csapatodról a fogadóban döntesz.</p>
        <Link className="play-link" to="/gyakorlas">
          Játék indítása <span aria-hidden="true">↗</span>
        </Link>
      </header>
      <figure>
        <img
          src="/hero-picks/arena.webp"
          alt="Játéktábla a toborzási szakaszban, felül a fogadóval és alul a saját csapattal"
        />
      </figure>
      <section className="tactics" aria-label="Egy kör menete">
        {tactics.map(([name, text]) => (
          <article key={name}>
            <h2>{name}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}

export function HeroAlbum() {
  return (
    <main className="showcase hero-album">
      <header>
        <h1>Hősalbum</h1>
        <p>A hősöd képessége már az első körben alakíthatja a taktikádat.</p>
      </header>
      <HeroShelf />
    </main>
  );
}

function HeroShelf({ featured = false }: { featured?: boolean }) {
  const [id, setId] = useState("original-3");
  const [preview, setPreview] = useState(false);
  const selected = HEROES.find((item) => item.id === id)!;
  const power = POWER_DEFS[id];
  const media = pickMedia(id);
  return (
    <>
      <div className="hero-variants" aria-label="Hősök saját kisfilmmel">
        {["original-3", "original-1", "original-2"].map((key) => {
          const item = HEROES.find((h) => h.id === key)!;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={key === id}
              onClick={() => setId(key)}
            >
              <img src={pickMedia(key).card} alt="" loading="lazy" />
              <span>{item.name}</span>
              {key === id && <span aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>
      <section
        className="album-card"
        aria-label="Választott hős"
        data-hero={id}
      >
        <div className="album-art">
          <img
            key={id}
            src={media.card}
            loading={featured ? "lazy" : "eager"}
            alt={
              media.placeholder
                ? "Iránytűs helyőrző kártya"
                : selected.name + " renderelt kártyája"
            }
          />
        </div>
        <div className="album-notes">
          {!featured && (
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
          )}
          <div key={id} className="album-power" aria-live="polite">
            <h2>{selected.name}</h2>
            <h3>{power?.name || "Hősképesség"}</h3>
            <p>{power?.text || selected.text}</p>
            {power && (
              <small>
                {power.passive ? "Passzív képesség" : power.cost + " arany"}
              </small>
            )}
          </div>
          <button className="play-link" onClick={() => setPreview(true)}>
            Pick előnézete <span aria-hidden="true">▷</span>
          </button>
          {media.placeholder && (
            <small>Ehhez a hőshöz egyelőre a helyőrző animáció tartozik.</small>
          )}
        </div>
      </section>
      {preview && <HeroPick id={id} close={() => setPreview(false)} />}
    </>
  );
}
