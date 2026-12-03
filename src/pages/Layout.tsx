import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router";
import { api, ApiError, type Account } from "../api";
import { FriendsPanel } from "./Friends";

const Session = createContext<{
  user: Account | null;
  setUser: (user: Account | null) => void;
  loading: boolean;
  showFriends: () => void;
}>({ user: null, setUser: () => {}, loading: true, showFriends: () => {} });
export const useSession = () => useContext(Session);

function Wordmark() {
  return (
    <Link className="club-wordmark" aria-label="Utolsó Pad – kezdőlap" to="/">
      UTOLSÓ
      <br />
      PAD<span>.</span>
    </Link>
  );
}

export function Layout() {
  const [user, setUser] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drawer, setDrawer] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const game = pathname === "/gyakorlas" || pathname.startsWith("/jatek/");
  useEffect(() => {
    setDrawer(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    api<Account>("me")
      .then(setUser)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401))
          setError("A fiókszolgáltatás nem elérhető.");
      })
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (drawer && user) {
      const el = dialog.current!;
      el.showModal();
      return () => el.close();
    }
  }, [drawer, user?.id]);
  useEffect(() => {
    if (!user) return;
    const heartbeat = () => {
      if (document.visibilityState === "visible")
        void fetch("/api/me/presence", {
          credentials: "same-origin",
          headers: { Accept: "application/json" },
          cache: "no-store",
        }).catch(() => {});
    };
    const timer = setInterval(heartbeat, 60000);
    document.addEventListener("visibilitychange", heartbeat);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", heartbeat);
    };
  }, [user?.id]);
  async function logout() {
    try {
      await api("logout", "POST");
      setUser(null);
      setDrawer(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <Session.Provider
      value={{ user, setUser, loading, showFriends: () => setDrawer(true) }}
    >
      <div className={game ? "game-route" : "club-site"}>
        <header className="club-header">
          <Wordmark />
          <nav className="club-nav" aria-label="Fő navigáció">
            <NavLink to="/gyakorlas">Játék</NavLink>
            <NavLink to="/hosok">Hősök</NavLink>
            <NavLink to="/arena">Arénák</NavLink>
            <NavLink to="/ranglista">Ranglista</NavLink>
          </nav>
          <div className="club-account">
            {user ? (
              <>
                <button
                  type="button"
                  className="friends-toggle"
                  onClick={() => setDrawer(true)}
                  aria-haspopup="dialog"
                >
                  Barátok
                </button>
                <details key={pathname} className="account-menu">
                  <summary aria-label="Fiókmenü">
                    {user.profile.images?.avatar ? (
                      <img
                        src={"/api/images/" + user.profile.images.avatar}
                        alt=""
                      />
                    ) : (
                      user.profile.display_name.slice(0, 1)
                    )}
                  </summary>
                  <div>
                    <NavLink to="/profil">Saját profil</NavLink>
                    <NavLink to="/lobbi">Online játék</NavLink>
                    {user.hero_id && (
                      <NavLink to="/hosmuhely">Hősműhely</NavLink>
                    )}
                    {user.role === "admin" && (
                      <NavLink to="/admin">Admin</NavLink>
                    )}
                    <button onClick={logout}>Kijelentkezés</button>
                  </div>
                </details>
              </>
            ) : (
              <>
                <NavLink className="login-link" to="/belepes">
                  Belépés
                </NavLink>
                <NavLink className="register-link" to="/regisztracio">
                  Regisztráció
                </NavLink>
              </>
            )}
          </div>
        </header>
        {error && (
          <p className="service-message" role="status">
            {error}
          </p>
        )}
        <Outlet />
        <footer className="club-footer">
          <div>
            <Wordmark />
            <p>Kovács Kevin és Csillag Gergő Zsolt játéka</p>
          </div>
          <nav aria-label="Kapcsolat">
            <a href="mailto:boronengames.support@gmail.com">
              boronengames.support@gmail.com
            </a>
            <a href="https://github.com/Boronen/battlegrounds-project">
              GitHub ↗
            </a>
          </nav>
        </footer>
      </div>
      {drawer && user && (
        <dialog
          ref={dialog}
          className="friend-drawer"
          aria-label="Barátok"
          onCancel={() => setDrawer(false)}
          onClick={(e) => {
            if (e.target === dialog.current) setDrawer(false);
          }}
        >
          <div className="drawer-paper">
            <header>
              <h2>Barátok</h2>
              <button
                autoFocus
                onClick={() => setDrawer(false)}
                aria-label="Barátpanel bezárása"
              >
                ×
              </button>
            </header>
            <FriendsPanel
              key={user.id}
              user={user}
              onNavigate={() => setDrawer(false)}
            />
          </div>
        </dialog>
      )}
    </Session.Provider>
  );
}

export function RequireAccount({ admin = false }: { admin?: boolean }) {
  const { user, loading } = useSession();
  const location = useLocation();
  if (loading)
    return (
      <main className="site-page">
        <p role="status">Betöltés…</p>
      </main>
    );
  if (!user)
    return (
      <Navigate replace to="/belepes" state={{ from: location.pathname }} />
    );
  if (admin && user.role !== "admin")
    return (
      <main className="site-page">
        <h1>Nincs adminjogosultságod.</h1>
        <Link to="/">Kezdőlap</Link>
      </main>
    );
  return <Outlet />;
}
