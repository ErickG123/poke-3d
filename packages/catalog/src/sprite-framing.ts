// Shared by atlas generation and runtime. Wide wings need additional margin.
export function spriteFraming(id: string) {
  const zoom = id === "zephyr" ? 1.5 : id === "moth" ? 1.35 : 1.25;
  return { zoom, pivotY: Math.round(48 + 26 / zoom) };
}
