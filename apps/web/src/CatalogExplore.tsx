import { useEffect, useRef, useState } from "react";
import { ArenaScene } from "./scene";
import { catalogCreatures } from "../../../packages/catalog/src/index";
import type { CatalogRef } from "../../../packages/catalog/src/index";

export function CatalogExplore({ catalog }: { catalog: CatalogRef }) {
  const creatures = catalogCreatures(catalog);
  const [id, setId] = useState(creatures[0].id);
  const [other, setOther] = useState(creatures[1]?.id ?? creatures[0].id);
  const [world, setWorld] = useState<"village" | "woodland" | "ruins">(
    "village",
  );
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!host.current) return;
    try {
      const scene = new ArenaScene(host.current, {
        arena: "forest",
        left: id,
        right: other,
        diorama: world,
        explore: true,
        quality: "low",
        reduced: false,
      });
      return () => scene.dispose();
    } catch {
      setError("WebGL indisponível.");
    }
  }, [id, other, world]);
  return (
    <section className="studio-panel">
      <h2>Exploração do pacote</h2>
      <label>
        Diorama{" "}
        <select
          value={world}
          onChange={(e) => setWorld(e.target.value as typeof world)}
        >
          <option value="village">Vila das Brisas</option>
          <option value="woodland">Bosque das Trilhas</option>
          <option value="ruins">Ruínas Minerais</option>
        </select>
      </label>
      {[
        { value: id, change: setId },
        { value: other, change: setOther },
      ].map((item, i) => (
        <label key={i}>
          Criatura {i + 1}{" "}
          <select
            value={item.value}
            onChange={(e) => item.change(e.target.value)}
          >
            {creatures.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="mini-stage" ref={host} />
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
