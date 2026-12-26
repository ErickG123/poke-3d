import { z } from "zod";
import { ChoiceSchema } from "../../battle-protocol/src/index";
import {
  createBattle,
  resolve,
  RULES_VERSION,
} from "../../battle-engine/src/index";
import type { Battle, Choice } from "../../battle-engine/src/index";
import { CatalogRefSchema, catalogCreatures } from "../../catalog/src/index";
import type { ArenaId } from "../../catalog/src/index";
import { digest } from "./digest";
export { digest } from "./digest";
export const ReplaySchema = z.object({
  version: z.literal(1),
  rules: z.literal(RULES_VERSION),
  seed: z.number().int().min(0).max(4294967295),
  arena: z.enum(["forest", "crater", "coast", "ice", "stadium"]),
  teams: z.tuple([
    z.array(z.string()).min(1).max(3),
    z.array(z.string()).min(1).max(3),
  ]),
  choices: z.array(z.tuple([ChoiceSchema, ChoiceSchema])).max(500),
  digest: z.string().length(8),
  catalog: CatalogRefSchema.optional(),
});
export type Replay = z.infer<typeof ReplaySchema>;
export * from "./doubles";
export function makeReplay(
  seed: number,
  arena: ArenaId,
  teams: [string[], string[]],
  choices: [Choice, Choice][],
  final: Battle,
): Replay {
  return {
    version: 1,
    rules: RULES_VERSION,
    seed,
    arena,
    teams,
    choices,
    digest: digest(final),
    ...(final.catalog ? { catalog: final.catalog } : {}),
  };
}
export function replayFrames(input: unknown): Battle[] {
  const r = ReplaySchema.parse(input);
  if (r.catalog) catalogCreatures(r.catalog);
  const frames = [createBattle(r.teams, r.seed)];
  if (JSON.stringify(frames[0].catalog) !== JSON.stringify(r.catalog))
    throw Error("Catálogo do replay incompatível");
  for (const pair of r.choices)
    frames.push(resolve(frames[frames.length - 1], pair));
  if (digest(frames[frames.length - 1]) !== r.digest)
    throw Error("Integridade do replay inválida");
  return frames;
}
