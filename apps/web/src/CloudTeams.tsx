import { useState } from "react";
import {
  catalogCreatures,
  sameCatalog,
  type CatalogRef,
} from "../../../packages/catalog/src/index";
import { cloudProfile, cloudRequest } from "./cloud-online";

interface Saved {
  id: string;
  catalog: CatalogRef;
  data: { name: string; ids: string[] };
}
export function CloudTeams({
  catalog,
  team,
  load,
}: {
  catalog: CatalogRef;
  team: string[];
  load: (ids: string[]) => void;
}) {
  const [saved, setSaved] = useState<Saved[]>([]);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("Formação");
  async function refresh() {
    try {
      const rows = (await cloudRequest(
        "/api/teams",
        await cloudProfile(),
      )) as Saved[];
      setSaved(rows.filter((r) => sameCatalog(r.catalog, catalog)));
      setMessage("Equipes online atualizadas.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falha online");
    }
  }
  async function save() {
    try {
      await cloudRequest("/api/teams", await cloudProfile(), {
        id: crypto.randomUUID(),
        catalog,
        name,
        team,
      });
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falha ao salvar");
    }
  }
  async function remove(id: string) {
    try {
      const r = await fetch("/api/teams?id=" + id, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + (await cloudProfile()) },
      });
      if (!r.ok) throw Error("Falha ao remover");
      await refresh();
    } catch (e) {
      setMessage(String(e));
    }
  }
  return (
    <section className="studio-panel">
      <h2>Equipes online</h2>
      <label>
        Nome{" "}
        <input
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <button
        disabled={!name.trim() || !team.length}
        onClick={() => void save()}
      >
        Salvar na conta online
      </button>
      <button onClick={() => void refresh()}>Consultar equipes online</button>
      {saved.map((s) => (
        <p key={s.id}>
          {s.data.name}{" "}
          <button
            onClick={() => {
              const ids = new Set(catalogCreatures(catalog).map((c) => c.id));
              if (s.data.ids.every((id) => ids.has(id))) load(s.data.ids);
            }}
          >
            Carregar
          </button>{" "}
          <button onClick={() => void remove(s.id)}>Remover</button>
        </p>
      ))}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
