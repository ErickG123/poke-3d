import { z } from "zod";
export const elements = ["brasa", "maré", "flora", "mineral"] as const;
export type Element = (typeof elements)[number];
export const MoveSchema = z.object({
  id: z.string(),
  name: z.string(),
  element: z.enum(elements),
  power: z.number().int().min(0).max(100),
  accuracy: z.number().min(0).max(1),
  uses: z.number().int().positive(),
  priority: z.number().int(),
  effect: z.enum(["damage", "heal", "guard"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  status: z.enum(["scorch", "chill"]).optional(),
});
export type Move = z.infer<typeof MoveSchema>;
const make = (
  id: string,
  name: string,
  element: Element,
  power: number,
  accuracy: number,
  effect: Move["effect"] = "damage",
  priority = 0,
): Move => ({
  id,
  name,
  element,
  power,
  accuracy,
  effect,
  priority,
  uses: 12,
  color: colors[element],
});
export const colors: Record<Element, string> = {
  brasa: "#ff8857",
  maré: "#55d9ed",
  flora: "#a2e36b",
  mineral: "#c3a0ff",
};
export const moves: Move[] = [
  make("spark", "Faísca Solar", "brasa", 38, 0.95),
  make("flare", "Erupção Rubra", "brasa", 57, 0.8),
  make("ash", "Véu de Cinzas", "brasa", 0, 1, "guard", 2),
  make("pulse", "Pulso Térmico", "brasa", 30, 1, "damage", 1),
  make("jet", "Jato Prismático", "maré", 38, 0.95),
  make("tide", "Maré Crescente", "maré", 56, 0.8),
  make("mist", "Névoa Vital", "maré", 0, 1, "heal"),
  make("drop", "Gota Ágil", "maré", 28, 1, "damage", 1),
  make("leaf", "Lâmina Foliar", "flora", 40, 0.95),
  make("bloom", "Flor da Aurora", "flora", 53, 0.85),
  make("root", "Raiz Guardiã", "flora", 0, 1, "guard", 2),
  make("dew", "Seiva Clara", "flora", 0, 1, "heal"),
  make("stone", "Estilhaço", "mineral", 40, 0.95),
  make("quake", "Ruptura Sísmica", "mineral", 58, 0.8),
  make("shell", "Casca Geódica", "mineral", 0, 1, "guard", 2),
  make("shard", "Fragmento Veloz", "mineral", 30, 1, "damage", 1),
];
moves.push(
  make("kiln", "Sopro de Fornalha", "brasa", 49, 0.9),
  make("sunring", "Anel Solar", "brasa", 42, 0.95),
  make("cauter", "Brasa Serena", "brasa", 0, 1, "heal"),
  make("cinderstep", "Passo Ardente", "brasa", 31, 1, "damage", 1),
  make("undertow", "Corrente Abissal", "maré", 51, 0.9),
  make("foam", "Espuma Cintilante", "maré", 37, 1),
  make("reef", "Recife Protetor", "maré", 0, 1, "guard", 2),
  make("rain", "Chuva de Pérolas", "maré", 45, 0.95),
  make("pollen", "Nuvem de Pólen", "flora", 45, 0.95),
  make("vine", "Laço de Cipó", "flora", 48, 0.9),
  make("canopy", "Manto de Copa", "flora", 0, 1, "guard", 2),
  make("sap", "Néctar Vivo", "flora", 0, 1, "heal"),
  make("slate", "Placa Partida", "mineral", 47, 0.9),
  make("prism", "Refração Prisma", "mineral", 43, 0.95),
  make("fault", "Falha Profunda", "mineral", 55, 0.8),
  make("grit", "Areia Rápida", "mineral", 29, 1, "damage", 1),
);
export const moveById = Object.fromEntries(
  moves.map((m) => [m.id, m]),
) as Record<string, Move>;
export interface Creature {
  id: string;
  name: string;
  element: Element;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  moves: string[];
  body:
    | "biped"
    | "quad"
    | "fly"
    | "amphibian"
    | "rock"
    | "plant"
    | "serpent"
    | "tortoise"
    | "moth"
    | "stag"
    | "jelly"
    | "burrower";
  color: string;
  accent: string;
  description: string;
}
export const creatures: Creature[] = [
  {
    id: "cinder",
    name: "Cindervolt",
    element: "brasa",
    hp: 110,
    attack: 34,
    defense: 23,
    speed: 30,
    moves: ["spark", "flare", "ash", "pulse"],
    body: "biped",
    color: "#e76539",
    accent: "#ffd36c",
    description: "Um guardião de brasas com uma crista de cobre.",
  },
  {
    id: "tidefin",
    name: "Nacarim",
    element: "maré",
    hp: 120,
    attack: 29,
    defense: 28,
    speed: 23,
    moves: ["jet", "tide", "mist", "drop"],
    body: "amphibian",
    color: "#288fae",
    accent: "#75f0dc",
    description: "Um anfíbio de carapaça translúcida das costas ventosas.",
  },
  {
    id: "bramble",
    name: "Silvafim",
    element: "flora",
    hp: 105,
    attack: 30,
    defense: 24,
    speed: 34,
    moves: ["leaf", "bloom", "root", "dew"],
    body: "quad",
    color: "#529e55",
    accent: "#c4ee72",
    description: "Um corredor de quatro patas que brota entre raízes.",
  },
  {
    id: "geode",
    name: "Geodraco",
    element: "mineral",
    hp: 135,
    attack: 32,
    defense: 35,
    speed: 17,
    moves: ["stone", "quake", "shell", "shard"],
    body: "rock",
    color: "#76619e",
    accent: "#d5adff",
    description: "Um colosso mineral de placas cristalinas.",
  },
  {
    id: "zephyr",
    name: "Alavento",
    element: "flora",
    hp: 100,
    attack: 31,
    defense: 22,
    speed: 38,
    moves: ["leaf", "bloom", "dew", "drop"],
    body: "fly",
    color: "#45a98b",
    accent: "#e1ee87",
    description: "Uma criatura alada que percorre as correntes verdes.",
  },
  {
    id: "emberling",
    name: "Fagulume",
    element: "brasa",
    hp: 108,
    attack: 32,
    defense: 25,
    speed: 32,
    moves: ["spark", "pulse", "ash", "stone"],
    body: "plant",
    color: "#c44c52",
    accent: "#ffb76c",
    description: "Um broto incandescente protegido por pétalas rígidas.",
  },
  {
    id: "coil",
    name: "Serpiral",
    element: "maré",
    hp: 115,
    attack: 32,
    defense: 24,
    speed: 35,
    moves: ["undertow", "foam", "reef", "rain"],
    body: "serpent",
    color: "#258eb0",
    accent: "#85efd5",
    description: "Um serpenteante das correntes profundas.",
  },
  {
    id: "basalt",
    name: "Basaltouro",
    element: "mineral",
    hp: 145,
    attack: 29,
    defense: 37,
    speed: 15,
    moves: ["slate", "prism", "grit", "fault"],
    body: "tortoise",
    color: "#645b80",
    accent: "#cba5e5",
    description: "Uma tartaruga de placas vulcânicas.",
  },
  {
    id: "moth",
    name: "Auramorfa",
    element: "flora",
    hp: 98,
    attack: 33,
    defense: 22,
    speed: 39,
    moves: ["pollen", "vine", "canopy", "sap"],
    body: "moth",
    color: "#689b66",
    accent: "#f3d48a",
    description: "Uma mariposa de asas com padrões luminosos.",
  },
  {
    id: "stag",
    name: "Ramistelo",
    element: "flora",
    hp: 116,
    attack: 30,
    defense: 28,
    speed: 29,
    moves: ["vine", "pollen", "root", "dew"],
    body: "stag",
    color: "#817646",
    accent: "#a8e58d",
    description: "Um cervídeo de galhadas ramificadas.",
  },
  {
    id: "jelly",
    name: "Lumipólio",
    element: "maré",
    hp: 106,
    attack: 35,
    defense: 21,
    speed: 34,
    moves: ["rain", "undertow", "mist", "foam"],
    body: "jelly",
    color: "#397ca7",
    accent: "#a1dcff",
    description: "Uma criatura suspensa por uma cúpula pulsante.",
  },
  {
    id: "burrow",
    name: "Ferrujim",
    element: "brasa",
    hp: 122,
    attack: 34,
    defense: 29,
    speed: 23,
    moves: ["kiln", "sunring", "cauter", "cinderstep"],
    body: "burrower",
    color: "#a44f36",
    accent: "#ffbf77",
    description: "Um escavador de focinho blindado e garras largas.",
  },
];
export const creatureById = Object.fromEntries(
  creatures.map((c) => [c.id, c]),
) as Record<string, Creature>;
export const arenas = [
  {
    id: "forest",
    name: "Bosque Luminoso",
    description: "Floresta de névoa verde",
    color: "#70cf9d",
  },
  {
    id: "crater",
    name: "Cratera Celeste",
    description: "Rochas e cristais violetas",
    color: "#b59aff",
  },
  {
    id: "coast",
    name: "Costa dos Ventos",
    description: "Areia e águas turquesa",
    color: "#6edce0",
  },
  {
    id: "ice",
    name: "Geleira Boreal",
    description: "Gelo azul e pilares glaciais",
    color: "#9adbf3",
  },
  {
    id: "stadium",
    name: "Estádio das Fendas",
    description: "Ruínas de pedra e arquibancadas",
    color: "#d7ab83",
  },
] as const;
export type ArenaId = (typeof arenas)[number]["id"];
export const multiplier: Record<Element, Record<Element, number>> = {
  brasa: { brasa: 0.75, maré: 0.75, flora: 1.5, mineral: 1 },
  maré: { brasa: 1.5, maré: 0.75, flora: 0.75, mineral: 1.25 },
  flora: { brasa: 0.75, maré: 1.25, flora: 0.75, mineral: 1.5 },
  mineral: { brasa: 1.25, maré: 1, flora: 0.75, mineral: 0.75 },
};

export const CatalogRefSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,15}$/),
  version: z.string().regex(/^\d{1,3}\.\d{1,3}\.\d{1,3}$/),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
});
export type CatalogRef = z.infer<typeof CatalogRefSchema>;
export const OriginalCatalog: CatalogRef = {
  id: "original",
  version: "1.0.0",
  hash: "0".repeat(64),
};
const localId = z.string().regex(/^[a-z][a-z0-9-]{0,15}$/);
const creatureBody = z.enum([
  "biped",
  "quad",
  "fly",
  "amphibian",
  "rock",
  "plant",
  "serpent",
  "tortoise",
  "moth",
  "stag",
  "jelly",
  "burrower",
]);
export const CatalogManifestSchema = z.object({
  format: z.literal(1),
  id: localId,
  version: CatalogRefSchema.shape.version,
  name: z.string().min(1).max(100),
  author: z.string().min(1).max(200),
  authorization: z.string().min(1).max(500),
  distribution: z.enum(["local-only", "redistributable"]),
  rules: z.literal("1.2.0"),
  moves: z
    .array(MoveSchema.extend({ id: localId }))
    .min(1)
    .max(512),
  creatures: z
    .array(
      z.object({
        id: localId,
        name: z.string().min(1).max(100),
        element: z.enum(elements),
        hp: z.number().int().min(1).max(500),
        attack: z.number().int().min(1).max(200),
        defense: z.number().int().min(1).max(200),
        speed: z.number().int().min(1).max(200),
        moves: z.array(localId).min(1).max(4),
        body: creatureBody,
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        description: z.string().max(300),
        sprite: z.string().regex(/^[a-z][a-z0-9-]*\.png$/),
        framing: z
          .object({
            pivotX: z.number().min(0).max(96),
            pivotY: z.number().min(0).max(96),
            zoom: z.number().min(0.5).max(2),
          })
          .optional(),
        timings: z
          .array(z.number().int().min(16).max(5000))
          .length(168)
          .optional(),
      }),
    )
    .min(1)
    .max(1024),
  files: z
    .array(
      z.object({
        path: z.string().regex(/^[a-z][a-z0-9-]*\.png$/),
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
        authorization: z.string().min(1).max(500),
        sourceHash: z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .optional(),
        metadataHash: z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .optional(),
        metadataAuthorization: z.string().min(1).max(500).optional(),
      }),
    )
    .min(1)
    .max(1024),
});
export type CatalogManifest = z.infer<typeof CatalogManifestSchema>;
export interface InstalledCatalog {
  ref: CatalogRef;
  manifest: CatalogManifest;
  active?: boolean;
}
const installed = new Map<string, InstalledCatalog>();
const creatureCatalog = new Map<string, CatalogRef>();
const spriteUrls = new Map<string, string>();
const importedFraming = new Map<
  string,
  { pivotX: number; pivotY: number; zoom: number }
>();
const importedTimings = new Map<string, number[]>();
export function catalogKey(ref: Pick<CatalogRef, "id" | "version">) {
  return ref.id + "@" + ref.version;
}
export function qualifiedId(
  ref: Pick<CatalogRef, "id" | "version">,
  id: string,
) {
  return catalogKey(ref) + ":" + id;
}
export function validateCatalog(input: unknown): CatalogManifest {
  const m = CatalogManifestSchema.parse(input);
  if (m.id === "original") throw Error("Namespace reservado");
  const unique = (ids: string[]) => new Set(ids).size === ids.length;
  if (
    !unique(m.moves.map((x) => x.id)) ||
    !unique(m.creatures.map((x) => x.id)) ||
    !unique(m.files.map((x) => x.path))
  )
    throw Error("ID ou arquivo duplicado");
  const moves = new Set(m.moves.map((x) => x.id));
  const files = new Set(m.files.map((x) => x.path));
  for (const c of m.creatures)
    if (
      !unique(c.moves) ||
      c.moves.some((x) => !moves.has(x)) ||
      !files.has(c.sprite)
    )
      throw Error("Referência inválida: " + c.id);
  return m;
}
export function registerCatalog(
  input: InstalledCatalog,
  assetBase: string,
): InstalledCatalog {
  const ref = CatalogRefSchema.parse(input.ref);
  const manifest = validateCatalog(input.manifest);
  if (
    ref.id !== manifest.id ||
    ref.version !== manifest.version ||
    !assetBase.startsWith("/")
  )
    throw Error("Referência de catálogo inválida");
  const key = catalogKey(ref);
  const old = installed.get(key);
  if (old) {
    if (old.ref.hash !== ref.hash)
      throw Error("Versão com conteúdo conflitante");
    return structuredClone(old);
  }
  const entry = structuredClone({ ref, manifest });
  for (const m of manifest.moves) {
    const id = qualifiedId(ref, m.id);
    moveById[id] = { ...m, id };
  }
  for (const c of manifest.creatures) {
    const id = qualifiedId(ref, c.id);
    creatureById[id] = {
      ...c,
      id,
      moves: c.moves.map((m) => qualifiedId(ref, m)),
    };
    creatureCatalog.set(id, { ...ref });
    spriteUrls.set(id, assetBase.replace(/\/$/, "") + "/" + c.sprite);
    if (c.framing) importedFraming.set(id, { ...c.framing });
    if (c.timings) importedTimings.set(id, [...c.timings]);
  }
  installed.set(key, entry);
  return structuredClone(entry);
}
export function catalogOf(id: string): CatalogRef {
  if (creatureCatalog.has(id)) return { ...creatureCatalog.get(id)! };
  if (creatures.some((c) => c.id === id)) return { ...OriginalCatalog };
  throw Error("Criatura desconhecida");
}
export function sameCatalog(a: CatalogRef, b: CatalogRef) {
  return a.id === b.id && a.version === b.version && a.hash === b.hash;
}
export function catalogCreatures(ref: CatalogRef): Creature[] {
  if (sameCatalog(ref, OriginalCatalog)) return creatures;
  const entry = installed.get(catalogKey(ref));
  if (!entry || !sameCatalog(entry.ref, ref))
    throw Error("Catálogo indisponível");
  return entry.manifest.creatures.map(
    (c) => creatureById[qualifiedId(ref, c.id)],
  );
}
export function spriteUrl(id: string): string {
  return spriteUrls.get(id) ?? "/generated/sprites/" + id + ".png";
}
export function catalogFraming(id: string) {
  return importedFraming.get(id);
}
export function animationFrame(
  id: string,
  action: number,
  direction: number,
  milliseconds: number,
): number | undefined {
  const timings = importedTimings.get(id);
  if (!timings) return undefined;
  const start = (action * 8 + direction) * 3;
  const durations = timings.slice(start, start + 3);
  let t = milliseconds % durations.reduce((a, b) => a + b, 0);
  for (let i = 0; i < durations.length; i++) {
    if (t < durations[i]) return i;
    t -= durations[i];
  }
  return 0;
}
export const TeamBundleSchema = z.object({
  format: z.literal("rift-teams-1"),
  catalog: CatalogRefSchema,
  teams: z.tuple([z.array(z.string()).max(3), z.array(z.string()).max(3)]),
});
export function validateTeamBundle(input: unknown, catalog: CatalogRef) {
  const bundle = TeamBundleSchema.parse(input);
  if (!sameCatalog(bundle.catalog, catalog))
    throw Error("Catálogo incompatível");
  const ids = new Set(catalogCreatures(catalog).map((c) => c.id));
  if (
    !bundle.teams[0].length ||
    bundle.teams.some(
      (team) =>
        new Set(team).size !== team.length || team.some((id) => !ids.has(id)),
    )
  )
    throw Error("Equipe inválida");
  return bundle;
}
