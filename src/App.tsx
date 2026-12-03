import {
  createHashRouter,
  RouterProvider,
  Link,
  useLoaderData,
  useParams,
} from "react-router";
import { api } from "./api";
import { Layout, RequireAccount } from "./pages/Layout";
import { AuthPage, OwnProfile } from "./pages/Account";
import { Leaderboard, PublicProfile, MatchSummary } from "./pages/Community";
import { LobbyPage } from "./pages/LobbyPage";
import {
  AdminLayout,
  Overview,
  AdminUsers,
  AdminCharacters,
  AdminGames,
  AuditLog,
} from "./pages/Admin";
import { GameScreen } from "./GameScreen";
import { DeckHome, ArenaGuide, HeroAlbum } from "./pages/Showcase";
import { HeroStudio, HeroActivation, HeroInvites } from "./pages/HeroStudio";
import { Friends } from "./pages/Friends";

import "./pages/club.css";
import "./pages/social.css";

function loadMatchServer() {
  return api<{ origin: string | null }>("match-server");
}

function LiveGame() {
  const { id } = useParams();
  const { origin } = useLoaderData<typeof loadMatchServer>();
  return <GameScreen key={id} matchId={Number(id)} matchServerOrigin={origin} />;
}
const router = createHashRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <DeckHome /> },
      { path: "arena", element: <ArenaGuide /> },
      { path: "hosok", element: <HeroAlbum /> },
      { path: "hos-aktivalas", element: <HeroActivation /> },
      { path: "gyakorlas", element: <GameScreen /> },
      { path: "belepes", element: <AuthPage /> },
      { path: "regisztracio", element: <AuthPage register /> },
      { path: "ranglista", element: <Leaderboard /> },
      { path: "profil/:username", element: <PublicProfile /> },
      { path: "meccs/:id", element: <MatchSummary /> },
      {
        element: <RequireAccount />,
        children: [
          { path: "profil", element: <OwnProfile /> },
          { path: "hosmuhely", element: <HeroStudio /> },
          { path: "baratok", element: <Friends /> },
          { path: "lobbi", element: <LobbyPage /> },
          { path: "jatek/:id", loader: loadMatchServer, element: <LiveGame /> },
        ],
      },
      {
        element: <RequireAccount admin />,
        children: [
          {
            path: "admin",
            element: <AdminLayout />,
            children: [
              { index: true, element: <Overview /> },
              { path: "jatekosok", element: <AdminUsers /> },
              { path: "karakterek", element: <AdminCharacters /> },
              { path: "meccsek", element: <AdminGames /> },
              { path: "naplo", element: <AuditLog /> },
              { path: "hosfiokok", element: <HeroInvites /> },
            ],
          },
        ],
      },
      {
        path: "*",
        element: (
          <main className="site-page">
            <h1>Az oldal nem található.</h1>
            <Link to="/">Kezdőlap</Link>
          </main>
        ),
      },
    ],
  },
]);
export default function App() {
  return <RouterProvider router={router} />;
}
