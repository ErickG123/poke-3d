import { z } from "zod";
import {
  createDoubles,
  resolveDoubles,
  DOUBLES_RULES_VERSION,
} from "../../doubles/src/index";
import type { Doubles, DoubleChoice } from "../../doubles/src/index";
import { digest } from "./digest";

const choice = z
  .union([
    z.object({
      move: z.string().max(40),
      target: z.union([z.literal(0), z.literal(1), z.literal("ally")]),
    }),
    z.object({ switchTo: z.number().int().min(0).max(5) }),
    z.object({ item: z.literal(true) }),
  ])
  .nullable();
const pair = z.tuple([choice, choice]);
export const DoublesReplaySchema = z.object({
  format: z.literal("doubles"),
  version: z.literal(1),
  rules: z.literal(DOUBLES_RULES_VERSION),
  seed: z.number().int().min(0).max(4294967295),
  arena: z.enum(["forest", "crater", "coast", "ice", "stadium"]),
  teams: z.tuple([
    z.array(z.string()).min(2).max(6),
    z.array(z.string()).min(2).max(6),
  ]),
  choices: z.array(z.tuple([pair, pair])).max(500),
  timeoutWinner: z
    .union([z.literal(-1), z.literal(0), z.literal(1)])
    .optional(),
  digest: z.string().length(8),
});
export type DoublesReplay = z.infer<typeof DoublesReplaySchema>;
export type DoublesTurn = [
  [DoubleChoice | null, DoubleChoice | null],
  [DoubleChoice | null, DoubleChoice | null],
];
type Turn = DoublesTurn;
export function makeDoublesReplay(
  seed: number,
  arena: DoublesReplay["arena"],
  teams: [string[], string[]],
  choices: Turn[],
  final: Doubles,
  timeoutWinner?: -1 | 0 | 1,
): DoublesReplay {
  return {
    format: "doubles",
    version: 1,
    rules: DOUBLES_RULES_VERSION,
    seed,
    arena,
    teams,
    choices,
    ...(timeoutWinner === undefined ? {} : { timeoutWinner }),
    digest: digest(final),
  };
}
export function doublesReplayFrames(input: unknown): Doubles[] {
  const replay = DoublesReplaySchema.parse(input);
  const frames = [createDoubles(replay.teams, replay.seed)];
  for (const turn of replay.choices)
    frames.push(resolveDoubles(frames[frames.length - 1], turn));
  if (replay.timeoutWinner !== undefined) {
    const last = frames[frames.length - 1];
    if (last.winner !== null) throw Error("Timeout após encerramento");
    frames.push({
      ...last,
      winner: replay.timeoutWinner,
      log: [...last.log, "Tempo esgotado"],
    });
  }
  if (digest(frames[frames.length - 1]) !== replay.digest)
    throw Error("Integridade do replay de duplas inválida");
  return frames;
}
