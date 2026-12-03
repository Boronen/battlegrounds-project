import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { hero } from "../../shared/catalog";
import { HeroPick, pickMedia } from "../HeroPick";
import { api, useResource, type Account } from "../api";
import { useSession } from "./Layout";
import { Field, Form } from "./forms";
import { ImageUpload } from "./ProfileMedia";

export function HeroActivation() {
  const { setUser } = useSession();
  const navigate = useNavigate();
  return (
    <main className="site-page">
      <h1>Hősfiók aktiválása</h1>
      <p>
        Az admintól kapott kóddal állíthatod be a hősödhöz tartozó belépést.
      </p>
      <Form
        label="Fiók aktiválása"
        submit={async (values) => {
          await api("hero-activation", "POST", values);
          setUser(await api<Account>("me"));
          navigate("/hosmuhely", { replace: true });
        }}
      >
        <Field name="code" label="Egyszer használható meghívókód" />
        <Field name="email" label="Saját e-mail-cím" type="email" />
        <Field name="password" label="Jelszó" type="password" />
        <Field
          name="password_confirmation"
          label="Jelszó ismét"
          type="password"
        />
      </Form>
    </main>
  );
}

export function HeroStudio() {
  const { user } = useSession();
  if (!user?.hero_id)
    return (
      <main className="site-page">
        <h1>Hősműhely</h1>
        <p>Ez a felület a hős saját fiókjával érhető el.</p>
        <Link to="/profil">Saját profil</Link>
      </main>
    );
  return <PrivateStudio key={user.id} />;
}

function PrivateStudio() {
  const { data, error } = useResource<{
    hero_id: string;
    brief: string | null;
    reference: string | null;
  }>("me/studio");
  const [preview, setPreview] = useState(false);
  const [uploadedReference, setUploadedReference] = useState<string>();
  if (!data)
    return (
      <main className="site-page">
        <p role="status">{error || "Hősműhely betöltése…"}</p>
      </main>
    );
  const name = hero(data.hero_id)?.name;
  const media = pickMedia(data.hero_id);
  const reference = uploadedReference ?? data.reference;
  return (
    <main className="site-page studio">
      <h1>{name} hősműhelye</h1>
      <section className="studio-grid">
        <img
          className="studio-poster"
          src={media.card}
          alt={name + " renderelt kártyája"}
        />
        <div>
          <h2>Hősválasztás</h2>
          <p>
            {media.placeholder
              ? "A saját render elkészültéig az iránytűs helyőrző jelenik meg."
              : "A meccsben ugyanez a kisfilm kíséri a választásodat."}
          </p>
          <button onClick={() => setPreview(true)}>Pick előnézete</button>
          <p>
            <a href={media.video}>Renderelt videó megnyitása</a>
          </p>
          <a href={media.card}>Kártyakép megnyitása</a>
        </div>
      </section>
      <section>
        <h2>Renderkérés</h2>
        <p>
          Írd le a jelenetet, a mozdulatot és azt, mit szeretnél látni a
          zárókártyán.
        </p>
        <Form
          label="Leírás mentése"
          submit={async (values) => {
            await api("me/studio", "PATCH", values);
          }}
        >
          <label>
            Jelenetleírás
            <textarea
              name="brief"
              maxLength={4000}
              defaultValue={data.brief || ""}
            />
          </label>
        </Form>
        {reference && (
          <img
            className="studio-reference"
            src={"/api/me/reference/" + reference}
            alt="Saját, privát referenciafotó"
          />
        )}
        <ImageUpload kind="reference" saved={setUploadedReference} />
      </section>
      {preview && (
        <HeroPick id={data.hero_id} close={() => setPreview(false)} />
      )}
    </main>
  );
}

export function HeroInvites() {
  const { data, error } =
    useResource<
      { hero_id: string; display_name: string; claimed_at: string | null }[]
    >("admin/heroes");
  const [selected, setSelected] = useState("");
  const [code, setCode] = useState("");
  return (
    <section>
      <h2>Hősfiókok</h2>
      <p>
        Az első belépéshez add át a hős tulajdonosának a 24 óráig érvényes
        kódot. Új kód kiadása felülírja a korábbit.
      </p>
      {error && <p role="alert">{error}</p>}
      {data && (
        <Form
          label="Meghívókód kiadása"
          submit={async () => {
            setCode("");
            const result = await api<{ code: string }>(
              "admin/heroes/" + selected + "/invite",
              "POST",
            );
            setCode(result.code);
          }}
        >
          <label>
            Hős
            <select
              required
              value={selected}
              onChange={(event) => {
                setSelected(event.target.value);
                setCode("");
              }}
            >
              <option value="">Válassz hőst</option>
              {data.map((h) => (
                <option
                  key={h.hero_id}
                  value={h.hero_id}
                  disabled={!!h.claimed_at}
                >
                  {h.display_name}
                  {h.claimed_at && " (aktiválva)"}
                </option>
              ))}
            </select>
          </label>
        </Form>
      )}
      {code && (
        <p role="status">
          A kiválasztott hős meghívókódja <code>{code}</code>
        </p>
      )}
      <Link to="/hos-aktivalas">Aktiválási oldal</Link>
    </section>
  );
}
