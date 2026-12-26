import { z } from "zod";
export const PropSchema = z.object({
  id: z.string().min(1).max(50),
  type: z.enum(["rock", "crystal", "tree"]),
  x: z.number().min(-5).max(5),
  z: z.number().min(-5).max(5),
  rotation: z
    .number()
    .min(-Math.PI * 2)
    .max(Math.PI * 2),
  scale: z.number().min(0.4).max(1.8),
});
export const SceneSchema = z
  .object({
    version: z.literal(1),
    name: z.string().min(1).max(60),
    base: z.enum(["forest", "crater", "coast", "ice", "stadium"]),
    seed: z.number().int().min(0).max(4294967295),
    props: z.array(PropSchema).max(24),
  })
  .superRefine((s, ctx) => {
    const seen = new Set<string>();
    s.props.forEach((p, i) => {
      const radius = 0.28 * p.scale;
      const invalid =
        seen.has(p.id) ||
        Math.hypot(p.x, p.z) + radius > 4.9 ||
        [
          [-1.9, 1.1],
          [1.9, -1.2],
        ].some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.3 + radius);
      if (invalid)
        ctx.addIssue({
          code: "custom",
          path: ["props", i],
          message: "Prop fora dos limites ou sobre um combatente",
        });
      seen.add(p.id);
      for (let j = 0; j < i; j++) {
        const q = s.props[j];
        if (Math.hypot(p.x - q.x, p.z - q.z) < radius + 0.28 * q.scale)
          ctx.addIssue({
            code: "custom",
            path: ["props", i],
            message: "Props sobrepostos",
          });
      }
    });
  });
export type SceneDefinition = z.infer<typeof SceneSchema>;
export type SceneProp = z.infer<typeof PropSchema>;
export function emptyScene(): SceneDefinition {
  return {
    version: 1,
    name: "Minha arena",
    base: "forest",
    seed: 319,
    props: [],
  };
}
