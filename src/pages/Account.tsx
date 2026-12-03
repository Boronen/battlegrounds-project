import { Link, useLocation, useNavigate } from "react-router";
import { api, type Account } from "../api";
import { useSession } from "./Layout";
import { Field, Form } from "./forms";
import { ProfileHeader, ImageUpload } from "./ProfileMedia";

export function AuthPage({ register = false }: { register?: boolean }) {
  const { setUser } = useSession(),
    navigate = useNavigate(),
    location = useLocation();
  return (
    <main className="site-page auth-page">
      <aside className="auth-art" aria-hidden="true">
        <img src="/art/classroom-pixel.webp" alt="" />
      </aside>
      <div className="auth-fields">
        <h1>{register ? "Regisztráció" : "Belépés"}</h1>
        <Form
          key={register ? "register" : "login"}
          label={register ? "Fiók létrehozása" : "Belépés"}
          submit={async (values) => {
            const account = await api<Account>(
              register ? "register" : "login",
              "POST",
              values,
            );
            setUser(account);
            navigate(
              location.state?.from ||
                (account.hero_id ? "/hosmuhely" : "/profil"),
              { replace: true },
            );
          }}
        >
          {register && <Field name="name" label="Felhasználónév" />}
          <Field name="email" label="E-mail" type="email" />
          <Field
            name="password"
            label="Jelszó"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
          />
          {register && (
            <Field
              name="password_confirmation"
              label="Jelszó ismét"
              type="password"
            />
          )}
        </Form>
        <p className="auth-switch">
          {register ? "Már van fiókod?" : "Új játékos vagy?"}{" "}
          <Link
            state={location.state}
            to={register ? "/belepes" : "/regisztracio"}
          >
            {register ? "Belépés" : "Regisztráció"}
          </Link>
        </p>
        {!register && (
          <Link to="/hos-aktivalas">Hősfiók aktiválása meghívókóddal</Link>
        )}
      </div>
    </main>
  );
}
export function OwnProfile() {
  const { user, setUser } = useSession();
  if (!user) return null;
  return (
    <main className="site-page profile-page">
      <ProfileHeader player={user.profile} own />
      <nav aria-label="Profilmenü">
        <Link to="/baratok">Barátok és üzenetek</Link>
        {user.hero_id && <Link to="/hosmuhely">Saját hősműhely</Link>}
        <Link to={"/profil/" + user.name}>
          Nyilvános profil és meccselőzmények
        </Link>
      </nav>
      <div className="profile-uploads">
        {(["avatar", "banner"] as const).map((kind) => (
          <ImageUpload
            key={kind}
            kind={kind}
            saved={async () => setUser(await api<Account>("me"))}
          />
        ))}
      </div>
      <h2>Játékosadatok</h2>
      <Form
        label="Profil mentése"
        submit={async (values) =>
          setUser(await api<Account>("me/profile", "PATCH", values))
        }
      >
        <Field
          name="display_name"
          label="Megjelenő név"
          value={user.profile.display_name}
        />
        <label>
          Bemutatkozás
          <textarea
            name="bio"
            maxLength={500}
            defaultValue={user.profile.bio || ""}
          />
        </label>
        <label>
          Avatár
          <select name="avatar_key" defaultValue={user.profile.avatar_key}>
            <option value="default_01">Kard</option>
            <option value="default_02">Pajzs</option>
            <option value="default_03">Korona</option>
          </select>
        </label>
      </Form>
      <h2>Jelszó módosítása</h2>
      <Form
        label="Jelszó mentése"
        submit={(v) => api("me/password", "PATCH", v)}
      >
        <Field
          name="current_password"
          label="Jelenlegi jelszó"
          type="password"
        />
        <Field name="password" label="Új jelszó" type="password" />
        <Field
          name="password_confirmation"
          label="Új jelszó ismét"
          type="password"
        />
      </Form>
      <section>
        <h2>Fiók törlése</h2>
        {user.deletion_due_at ? (
          <>
            <p>
              Az automatikus törlés ideje{" "}
              {new Date(user.deletion_due_at).toLocaleString("hu-HU")}. Eddig
              visszavonhatod a kérelmet.
            </p>
            <Form
              label="Törlés visszavonása"
              submit={async () =>
                setUser(await api<Account>("me/deletion", "DELETE"))
              }
            >
              {null}
            </Form>
          </>
        ) : (
          <>
            <p>
              A kérelem után 72 óráig visszavonhatod a törlést. Ezután a fiókod,
              feltöltéseid és beszélgetéseid törlődnek.
            </p>
            <Form
              label="Fióktörlés kérése"
              submit={async (values) =>
                setUser(await api<Account>("me/deletion", "POST", values))
              }
            >
              <Field
                name="current_password"
                label="Jelszó a törlés kéréséhez"
                type="password"
              />
            </Form>
          </>
        )}
      </section>
    </main>
  );
}
