import { useEffect, useRef, useState } from "react";
import { hero } from "../shared/catalog";
import "./hero-pick.css";

const picks: Record<string, string> = {
  "original-1": "gergo",
  "original-2": "david",
  "original-3": "vera",
};

export function pickMedia(id: string) {
  const name = picks[id] || "placeholder";
  return {
    card: `/hero-picks/${name}.webp`,
    video: `/hero-picks/${name}.mp4`,
    placeholder: !picks[id],
  };
}

export function HeroPick({
  id,
  close,
  inMatch = false,
}: {
  id: string;
  close: () => void;
  inMatch?: boolean;
}) {
  const media = pickMedia(id);
  const name = hero(id)?.name || "Hős";
  const dialog = useRef<HTMLDialogElement>(null);
  const [still, setStill] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [failed, setFailed] = useState(false);
  const onClose = useRef(close);
  onClose.current = close;
  useEffect(() => {
    if (!inMatch || (!still && !failed)) return;
    const timer = setTimeout(() => onClose.current(), 1100);
    return () => clearTimeout(timer);
  }, [inMatch, still, failed]);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="pick-theater"
      aria-label={name + " hősválasztása"}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      {still || failed ? (
        <img src={media.card} alt={name + " hőskártyája"} />
      ) : (
        <video
          src={media.video}
          poster={media.card}
          autoPlay
          muted
          playsInline
          controls={!inMatch}
          onError={() => setFailed(true)}
          onEnded={() => (inMatch ? close() : setStill(true))}
        />
      )}
      <div className="pick-controls">
        <strong>
          {name}
          {media.placeholder && " · Helyőrző"}
        </strong>
        {still && !failed && (
          <button onClick={() => setStill(false)}>Lejátszás</button>
        )}
        <button autoFocus onClick={close}>
          {inMatch ? "Tovább a játékhoz" : "Bezárás"}
        </button>
      </div>
      {failed && (
        <small role="status">A videó helyett a zárókártya látható.</small>
      )}
    </dialog>
  );
}
