import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { createApp } from "../server/index";
import { makeUnit } from "../shared/engine";
import { fight } from "../shared/combat";
import { ARENAS, arenaForMatch } from "../src/arenas";

const server = await createApp(true);
await new Promise<void>(resolve => server.http.listen(0, "127.0.0.1", resolve));
const {port} = server.http.address() as {port:number};
const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"});
try {
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  const errors:string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/#/gyakorlas`);
  await page.getByRole("button",{name:"Mérkőzés indítása"}).click();
  await page.locator(".hero-offer").first().waitFor();
  const session = [...server.sessions.values()][0];
  const m = session.match;
  for (const offers of [["original-2","original-12","original-26"],["original-4","original-1","original-3"]]) {
    m.players[0].heroOffers=offers;
    server.io.to(session.token).emit("snapshot", session.snapshot());
    await expect(page.locator(".hero-offer").first()).toHaveAttribute("data-hero-id", offers[0]);
    await expect(page.locator(".hero-fx-label")).toHaveCount(offers.includes("original-3") ? 2 : 3);
  }
  await page.locator(".hero-offer").first().click();
  await page.locator(".shop .unit").first().click();
  await page.locator(".hand .unit").first().click();
  await page.locator(".board .arrival-fx .fx-strip").first().waitFor();
  await page.locator(".board .arrival-fx").waitFor({state:"detached"});
  session.paused = true;
  let boardSlot: {x:number;y:number;width:number;height:number} | null = null;
  for (const arena of ARENAS) {
    let n=0;
    while (arenaForMatch("fx-"+n).id !== arena.id) n++;
    m.id="fx-"+n;
    await page.reload();
    const prop = page.locator(`[data-arena="${arena.id}"] .arena-prop`);
    await prop.waitFor();
    const slot = await page.locator(".board .unit").first().boundingBox();
    assert.ok(slot);
    if (boardSlot) assert.deepEqual(slot, boardSlot);
    boardSlot = slot;
    await prop.hover();
    assert.match(await prop.locator(".idle").evaluate(el=>getComputedStyle(el).filter), /drop-shadow/);
    await prop.click();
    assert.match(await prop.locator(".activated").evaluate(el=>getComputedStyle(el).backgroundImage),new RegExp("activate-"+arena.id));
  }
  for (const [id,sprite] of [["original-2","skid"],["original-12","arc"],["original-26","flare"],["original-4","echo"],["original-1","clock"]]) {
    const player=m.players[0], enemy=m.players[1];
    player.heroId=id;
    player.board=[makeUnit(m,35),makeUnit(m,35)];
    enemy.board=[{...makeUnit(m,35),health:40}];
    const events=fight(player.board,enemy.board,42).events;
    m.phase="combat";
    m.battles=[{leftId:player.id,rightId:enemy.id,ghost:false,events,winner:null,damage:0}];
    await page.reload();
    await page.locator(".combat-entrance .entrance-signature").waitFor();
    assert.match(await page.locator(".entrance-signature").getAttribute("style") || "",new RegExp(sprite));
    await page.locator(".tools-toggle").click();
    const step=page.getByRole("button",{name:"Esemény léptetése"});
    for(let i=0;i<events.length && !await page.locator(".signature-flight").count();i++) await step.click();
    const flight=page.locator(".signature-flight");
    assert.equal(await flight.getAttribute("data-target"),enemy.board[0].uid);
    assert.match(await flight.getAttribute("style") || "",new RegExp(sprite));
  }
  assert.deepEqual(errors,[]);
  console.log("10 arena interactions, hand placement and 5 targeted signature attacks passed");
} finally {
  await browser.close();
  await server.close();
}
