import { z } from "zod";
import { moves, moveById } from "../../catalog/src/index";
import type { Move } from "../../catalog/src/index";
export interface Effect {
  id: string;
  version: 1;
  color: string;
  shape: "orb" | "shard" | "leaf" | "droplet";
  duration: number;
  arc: number;
  particles: number;
  pitch: number;
}
const shapes = {
  brasa: "orb",
  maré: "droplet",
  flora: "leaf",
  mineral: "shard",
} as const;
export const effects: Record<string, Effect> = Object.fromEntries(
  moves.map((m, i) => [
    m.id,
    {
      id: m.id,
      version: 1,
      color: m.color,
      shape: shapes[m.element],
      duration: 620 + (i % 4) * 65,
      arc: 0.4 + (i % 3) * 0.25,
      particles: 8 + (i % 4) * 3,
      pitch: 220 + i * 23,
    },
  ]),
);
export function effectForMove(move: Move): Effect {
  if (effects[move.id]) return effects[move.id];
  let seed = 0;
  for (const c of move.id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  return {
    id: move.id,
    version: 1,
    color: move.color,
    shape: shapes[move.element],
    duration: 620 + (seed % 4) * 65,
    arc: 0.4 + (seed % 3) * 0.25,
    particles: 8 + (seed % 4) * 3,
    pitch: 220 + (seed % 20) * 23,
  };
}
export const EffectSchema = z.object({
  id: z.string(),
  version: z.literal(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  shape: z.enum(["orb", "shard", "leaf", "droplet"]),
  duration: z.number().int().min(200).max(2500),
  arc: z.number().min(0).max(2),
  particles: z.number().int().min(1).max(24),
  pitch: z.number().min(80).max(1200),
});
export function validateEffects() {
  return moves.every((m) => {
    const e = effects[m.id];
    return !!e && e.duration > 0 && e.particles <= 24;
  });
}
export function playSound(id: string) {
  const e =
    effects[id] ?? (moveById[id] ? effectForMove(moveById[id]) : undefined);
  if (!e) return;
  const ctx = new AudioContext(),
    osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  osc.type = e.shape === "shard" ? "triangle" : "sine";
  osc.frequency.setValueAtTime(e.pitch, now);
  osc.frequency.exponentialRampToValueAtTime(e.pitch * 1.5, now + 0.12);
  gain.gain.setValueAtTime(0.035, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(now + 0.17);
  osc.onended = () => void ctx.close();
}
