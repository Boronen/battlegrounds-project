import type { Hero } from "./types";
import roster from "./hero-roster.json";

export const ORIGINAL_HEROES: Hero[] = roster.map(({ id, name, tags }) => ({
  id, name, tags,
  title: "Az eredeti csapat",
  armor: 0,
  cost: 0,
  power: null,
  text: "A hősképesség később érkezik.",
  portrait: `/portraits/sketch/${id.slice("original-".length)}.png`,
}));
