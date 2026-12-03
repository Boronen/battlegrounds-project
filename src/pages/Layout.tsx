import { createContext, useContext, useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router";
import { api, ApiError, type Account } from "../api";
import "./pages.css";
import { GameIcon } from "../GameIcon";

const Session = createContext<{
  user: Account | null;
  setUser: (user: Account | null) => void;
  loading: boolean;
}>({ user: null, setUser: () => {}, loading: true });
export const useSession = () => useContext(Session);
export function Layout() {
  const [user, setUser] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    api<Account>("me")
      .then(setUser)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401))
          setError("A fiókszolgáltatás nem elérhető.");
      })
      .finally(() => setLoading(false));
  }, []);
  const game =
    location.pathname.startsWith("/jatek/") ||
    location.pathname === "/gyakorlas";
  return (
    <Session.Provider value={{ user, setUser, loading }}>
      <div className={game ? undefined : "portal"}>
      {!game && (
        <nav className="site-nav" aria-label="Fő navigáció">
          <NavLink to="/" end className="portal-brand brand-link">
            <GameIcon name="flag" size={28} />
            Csatatér
          </NavLink>
          <button type="button" className="mobile-menu" aria-expanded={menuOpen} aria-controls="portal-links" onClick={() => setMenuOpen(!menuOpen)}>Menü</button>
          <div className={"nav-links" + (menuOpen ? " open" : "")} id="portal-links">
          <NavLink to="/hosok">Hősalbum</NavLink>
          <NavLink to="/arena">Aréna</NavLink>
          <NavLink to="/gyakorlas">Gyakorlás</NavLink>
          <NavLink to="/lobbi">Online játék</NavLink>
          <NavLink to="/ranglista">Ranglista</NavLink>
          {user ? (
            <>
              <NavLink to="/profil">Saját profil</NavLink>
              <NavLink to="/baratok">Barátok</NavLink>
              {user.hero_id && <NavLink to="/hosmuhely">Hősműhely</NavLink>}
              {user.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
              <button
                onClick={() =>
                  api("logout", "POST")
                    .then(() => setUser(null))
                    .catch((e) => setError(e.message))
                }
              >
                Kilépés
              </button>
            </>
          ) : (
            <>
              <NavLink to="/belepes">Belépés</NavLink>
              <NavLink className="join-link" to="/regisztracio">Regisztráció</NavLink>
            </>
          )}
          </div>
        </nav>
      )}
      {error && !game && (
        <p className="site-notice" role="status">
          {error}
        </p>
      )}
      <Outlet />
      {!game && <footer className="portal-footer">
        <p>Kovács Kevin és Csillag Gergő Zsolt játéka</p>
        <a href="mailto:boronengames.support@gmail.com">boronengames.support@gmail.com</a>
        <a href="https://github.com/Boronen/battlegrounds-project">GitHub</a>
      </footer>}
      </div>
    </Session.Provider>
  );
}
export function RequireAccount({ admin = false }: { admin?: boolean }) {
  const { user, loading } = useSession();
  const location = useLocation();
  if (loading) return <p>Betöltés…</p>;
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
