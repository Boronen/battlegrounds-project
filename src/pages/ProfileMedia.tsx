import { useId, useState, type FormEvent } from "react";
import { api, type Player } from "../api";
import { GameIcon, type IconName } from "../GameIcon";

const avatarIcons: Record<string, IconName> = {
  default_01: "swords",
  default_02: "shield",
  default_03: "crown",
};
export function ProfileHeader({
  player,
  own,
}: {
  player: Player;
  own?: boolean;
}) {
  const { avatar, banner } = player.images || {};
  return (
    <header className="profile-header">
      <img
        className="profile-banner"
        src={banner ? "/api/images/" + banner : "/art/iskolaudvar.webp"}
        alt=""
      />
      <div className="profile-identity">
        <div className="avatar-ring">
          {avatar ? (
            <img
              className="profile-face"
              src={"/api/images/" + avatar}
              alt=""
            />
          ) : (
            <GameIcon
              name={avatarIcons[player.avatar_key] || "swords"}
              size={48}
            />
          )}
        </div>
        <div>
          {own && <small>Saját profil</small>}
          <h1>{player.display_name}</h1>
          <span>{player.rating} rangpont</span>
        </div>
      </div>
      {player.bio && <p className="profile-bio">{player.bio}</p>}
    </header>
  );
}

const labels = {
  avatar: "Profilkép",
  banner: "Borítókép",
  reference: "Saját referenciafotó",
};
export function ImageUpload({
  kind,
  saved,
}: {
  kind: keyof typeof labels;
  saved: (version: string) => void | Promise<void>;
}) {
  const hint = useId();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("image");
    if (!(file instanceof File) || file.size > 2 * 1024 * 1024) {
      setMessage("Legfeljebb 2 MB méretű képet válassz.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = await api<{ version: string }>(
        "me/images/" + kind,
        "POST",
        data,
      );
      await saved(result.version);
      form.reset();
      setMessage("A kép feltöltve.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>
          {labels[kind]}
          <input
            required
            type="file"
            name="image"
            aria-describedby={hint}
            accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
          />
        </label>
        <small id={hint}>
          JPG, PNG, WebP vagy GIF. Legfeljebb 2 MB, oldalanként 6000 pixel.
        </small>
        <button>{labels[kind]} feltöltése</button>
        <span role="status">{message}</span>
      </fieldset>
    </form>
  );
}
