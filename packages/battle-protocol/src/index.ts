import { z } from "zod";
import { CatalogRefSchema } from "../../catalog/src/index";
export const ChoiceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("attack"), move: z.string().max(64) }),
  z.object({
    kind: z.literal("switch"),
    index: z.number().int().min(0).max(2),
  }),
  z.object({ kind: z.literal("surrender") }),
  z.object({ kind: z.literal("item") }),
  z.object({ kind: z.literal("struggle") }),
]);
const base = { version: z.literal(1), id: z.string().min(1).max(80) };
export const ClientMessage = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("create"),
    team: z.array(z.string().max(64)).min(1).max(3),
    arena: z.enum(["forest", "crater", "coast", "ice", "stadium"]),
    profile: z.string().min(32).max(128).optional(),
    catalog: CatalogRefSchema.optional(),
  }),
  z.object({
    ...base,
    type: z.literal("join"),
    code: z.string().length(6),
    team: z.array(z.string().max(64)).min(1).max(3),
    profile: z.string().min(32).max(128).optional(),
    catalog: CatalogRefSchema.optional(),
  }),
  z.object({ ...base, type: z.literal("watch"), code: z.string().length(6) }),
  z.object({
    ...base,
    type: z.literal("resume"),
    code: z.string().length(6),
    token: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.object({
    ...base,
    type: z.literal("choice"),
    turn: z.number().int().positive(),
    choice: ChoiceSchema,
  }),
  z.object({ ...base, type: z.literal("leave") }),
  z.object({ ...base, type: z.literal("replay") }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;
