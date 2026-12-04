import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { hero } from "../shared/catalog";
import type { Hero, Snapshot } from "../shared/types";

const ROOT = "/art/between-battles/";
const FRAMES = 66;
const FPS = 30;
const SWAP = 30;
type Sheet = { w: number; h: number; cols: number; per: number; frames: number[]; files: string[] };
type Atlas = Sheet & { images: HTMLImageElement[] };
type Pair = { key: string; left: Hero; right: Hero; outgoing: Snapshot };
type Art = { field: Atlas; mask: Atlas };
let art: Promise<Art> | undefined;
const images = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string) {
  let pending = images.get(src);
  if (!pending) {
    const img = new Image();
    img.src = src;
    pending = img.decode().then(() => img).catch((err) => { images.delete(src); throw err; });
    images.set(src, pending);
  }
  return pending;
}
function loadArt() {
  if (!art) art = (async () => {
    const response = await fetch(ROOT + "frames.json");
    if (!response.ok) throw new Error("Missing battle transition");
    const manifest: { field: Sheet; mask: Sheet } = await response.json();
    const sheet = async (s: Sheet): Promise<Atlas> => ({
      ...s, images: await Promise.all(s.files.map(file => loadImage(ROOT + file))),
    });
    const [field, mask] = await Promise.all([sheet(manifest.field), sheet(manifest.mask)]);
    return { field, mask };
  })().catch((err) => { art = undefined; throw err; });
  return art;
}

export function useBattleTransition(live: Snapshot | null) {
  const prepared = useRef<Snapshot | null>(null);
  const started = useRef("");
  const [playing, setPlaying] = useState<Pair | null>(null);
  const [swapped, setSwapped] = useState("");
  const battle = live?.phase === "combat" ? live.battle : null;
  const key = battle && live ? JSON.stringify([live.matchId, live.round, battle.leftId, battle.rightId]) : "";
  let pair = playing && playing.key === key ? playing : null;
  if (!pair && key && started.current !== key && live && live.round > 1 && battle && prepared.current?.matchId === live.matchId &&
      prepared.current.round === live.round && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const enemy = battle.leftId === live.you.id ? battle.rightId : battle.leftId;
    const left = hero(live.you.heroId);
    const right = hero(live.standings.find(player => player.id === enemy)?.heroId ??
      (live.opponent?.id === enemy ? live.opponent.heroId : null));
    if (left && right) pair = { key, left, right, outgoing: prepared.current };
  }
  useLayoutEffect(() => {
    if (live?.phase === "recruit") {
      prepared.current = live;
      started.current = "";
    } else if (live?.phase !== "combat") {
      prepared.current = null;
    }
    if (!key && playing) setPlaying(null);
    if (pair && pair.key !== started.current) {
      started.current = pair.key;
      setSwapped("");
      setPlaying(pair);
    }
  }, [live, key, playing, pair]);
  useEffect(() => {
    if (!live || live.phase !== "recruit" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void loadArt().catch(() => undefined);
    for (const player of live.standings) {
      const portrait = hero(player.heroId)?.portrait;
      if (portrait) void loadImage(portrait).catch(() => undefined);
    }
  }, [live?.matchId, live?.phase, live?.round]);
  const swap = useCallback((id: string) => setSwapped(id), []);
  const finish = useCallback((id: string) => setPlaying(prev => prev?.key === id ? null : prev), []);
  return { pair, state: pair && swapped !== pair.key ? pair.outgoing : live, swap, finish };
}

function drawFrame(ctx: CanvasRenderingContext2D, atlas: Atlas, frame: number, x: number, y: number, w: number, h: number) {
  const index = atlas.frames[frame - 1], tile = index % atlas.per;
  ctx.drawImage(atlas.images[Math.floor(index / atlas.per)], (tile % atlas.cols) * atlas.w,
    Math.floor(tile / atlas.cols) * atlas.h, atlas.w, atlas.h, x, y, w, h);
}

function drawPortrait(ctx: CanvasRenderingContext2D, cx: number, img: HTMLImageElement, name: string, right: boolean) {
  const w = 508, h = 518, cut = 46, x = cx - w / 2, y = 430 - h / 2;
  ctx.save();
  ctx.beginPath();
  const corners = [[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],
    [x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut],[x,y+cut]];
  corners.forEach(([px,py],i) => i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
  ctx.closePath(); ctx.clip();
  ctx.translate(cx, 430); ctx.scale(right ? -1 : 1, 1);
  ctx.drawImage(img,-w/2,-h/2,w,h);
  ctx.globalCompositeOperation="multiply";
  ctx.fillStyle=right ? "#dfeae5" : "#efe7d6"; ctx.fillRect(-w/2,-h/2,w,h);
  ctx.restore();
  ctx.fillStyle="#f2dfb6"; ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.font="bold 65px Georgia, serif";
  ctx.fillText(name.toLocaleUpperCase("hu-HU"),cx,788,700);
}

export function BattleTransition({ pair, swap, finish }: {
  pair: Pair; swap: (id: string) => void; finish: (id: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) { finish(pair.key); return; }
    let cancelled = false, raf = 0, didSwap = false;
    const timeout = window.setTimeout(() => finish(pair.key), 1000);
    const start = async () => {
      const [atlas,left,right] = await Promise.all([loadArt(), loadImage(pair.left.portrait),loadImage(pair.right.portrait)]);
      if (cancelled) return;
      clearTimeout(timeout);
      const artwork=document.createElement("canvas");
      artwork.width=1920; artwork.height=1080;
      const paint=artwork.getContext("2d")!;
      drawPortrait(paint,516,left,pair.left.name,false);
      drawPortrait(paint,1404,right,pair.right.name,true);
      const masked=document.createElement("canvas");
      masked.width=1920; masked.height=1080;
      const composite=masked.getContext("2d")!;
      // Extend the neutral screen ink into any letterbox area. Faces keep their original aspect ratio.
      const surface=document.createElement("canvas"); surface.width=atlas.field.w; surface.height=atlas.field.h;
      const field=surface.getContext("2d")!;
      const t0=performance.now();
      let previous=0;
      const tick=(now:number) => {
        if(cancelled)return;
        const frame=Math.min(FRAMES,1+Math.floor((now-t0)*FPS/1000));
        if(frame!==previous) {
          previous=frame; el.dataset.frame=String(frame);
          const dpr=Math.min(window.devicePixelRatio || 1,2);
          const width=Math.max(1,Math.round(el.clientWidth*dpr)), height=Math.max(1,Math.round(el.clientHeight*dpr));
          if(el.width!==width||el.height!==height){el.width=width;el.height=height;}
          const scale=Math.min(width/1920,height/1080);
          const w=1920*scale,h=1080*scale,x=(width-w)/2,y=(height-h)/2;
          ctx.clearRect(0,0,width,height);
          field.clearRect(0,0,surface.width,surface.height);
          drawFrame(field,atlas.field,frame,0,0,surface.width,surface.height);
          const sw=surface.width,sh=surface.height;
          if(y>.01) {
            ctx.drawImage(surface,0,0,sw,1,0,0,width,y+1);
            ctx.drawImage(surface,0,sh-1,sw,1,0,y+h-1,width,height-y-h+1);
          }
          if(x>.01) {
            ctx.drawImage(surface,0,0,1,sh,0,0,x+1,height);
            ctx.drawImage(surface,sw-1,0,1,sh,x+w-1,0,width-x-w+1,height);
          }
          ctx.drawImage(surface,x,y,w,h);
          if(frame>=14 && frame<66) {
            composite.globalCompositeOperation="copy";composite.drawImage(artwork,0,0);
            composite.globalCompositeOperation="destination-in";
            drawFrame(composite,atlas.mask,frame,0,0,1920,1080);
            ctx.drawImage(masked,x,y,w,h);
          }
          if(frame>=SWAP&&!didSwap){didSwap=true;swap(pair.key);}
        }
        if(now-t0>=FRAMES*1000/FPS){finish(pair.key);return;}
        raf=requestAnimationFrame(tick);
      };
      raf=requestAnimationFrame(tick);
    };
    void start().catch(()=>{if(!cancelled)finish(pair.key);});
    return ()=>{cancelled=true;cancelAnimationFrame(raf);clearTimeout(timeout);};
  }, [pair, swap, finish]);
  return <canvas ref={canvas} role="img" aria-label={pair.left.name+" és "+pair.right.name+" párharca"}
    style={{position:"fixed",inset:0,width:"100%",height:"100%",zIndex:10000,pointerEvents:"auto"}}/>;
}
