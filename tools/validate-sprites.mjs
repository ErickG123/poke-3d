import { readFileSync } from "node:fs";
const ids = [
  "cinder",
  "tidefin",
  "bramble",
  "geode",
  "zephyr",
  "emberling",
  "coil",
  "basalt",
  "moth",
  "stag",
  "jelly",
  "burrow",
];
for (const id of ids) {
  const base = "apps/web/public/generated/sprites/" + id,
    meta = JSON.parse(readFileSync(base + ".json", "utf8")),
    png = readFileSync(base + ".png");
  if (
    png.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
    png.readUInt32BE(16) !== meta.width * meta.columns ||
    png.readUInt32BE(20) !== meta.height * meta.rows
  )
    throw Error("PNG inválido " + id);
  const keys = new Set(
    meta.frames.map((f) => [f.action, f.direction, f.frame].join(":")),
  );
  if (
    keys.size !== 168 ||
    meta.frames.some(
      (f) =>
        f.x < 0 ||
        f.y < 0 ||
        f.x + meta.width > png.readUInt32BE(16) ||
        f.y + meta.height > png.readUInt32BE(20),
    )
  )
    throw Error("Quadros inválidos " + id);
  process.stdout.write(id + ": " + keys.size + " quadros\n");
}
