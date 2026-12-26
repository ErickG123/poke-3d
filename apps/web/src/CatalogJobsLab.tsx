import { useEffect, useState } from "react";

type Operation = "inspect" | "normalize" | "preview";
interface Job {
  id: string;
  operation: Operation;
  state: "queued" | "running" | "succeeded" | "failed" | "canceled";
  log: string;
  result?: { creatures?: number; moves?: number; previews?: string[] };
}
export function CatalogJobsLab({
  onInstalled,
}: {
  onInstalled: () => Promise<void>;
}) {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  async function request(path: string, method = "GET") {
    const r = await fetch("/api/catalog-jobs/" + path, { method });
    const data = await r.json();
    if (!r.ok) throw Error(data.error ?? "Falha no job");
    return data;
  }
  async function start(operation: Operation) {
    try {
      setError("");
      setJob(await request(operation, "POST"));
    } catch (e) {
      setError(String(e));
    }
  }
  useEffect(() => {
    if (!job || !["queued", "running"].includes(job.state)) return;
    let stopped = false;
    const timer = setInterval(() => {
      void request(job.id)
        .then((next) => {
          if (!stopped) setJob(next);
        })
        .catch((e) => {
          if (!stopped) {
            setError(String(e));
            clearInterval(timer);
          }
        });
    }, 1000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [job?.id, job?.state]);
  const busy = !!job && ["queued", "running"].includes(job.state);
  return (
    <section className="studio-panel">
      <h2>Produção de pacotes</h2>
      <p>Entrada local · data/catalog-inbox ou data/catalog-inbox.zip</p>
      {(
        [
          ["inspect", "Validar"],
          ["normalize", "Normalizar e gerar previews"],
          ["preview", "Gerar previews"],
        ] as const
      ).map(([op, label]) => (
        <button key={op} disabled={busy} onClick={() => void start(op)}>
          {label}
        </button>
      ))}
      {job && (
        <>
          <p role="status">
            {job.operation} · {job.state}
          </p>
          {job.log && <pre>{job.log}</pre>}
          {busy && (
            <button
              onClick={async () => {
                try {
                  setJob(await request(job.id + "/cancel", "POST"));
                } catch (e) {
                  setError(String(e));
                }
              }}
            >
              Cancelar job
            </button>
          )}
          {job.state === "succeeded" && (
            <>
              <p>
                {job.result?.creatures ?? 0} criaturas
                {job.result?.moves
                  ? " · " + job.result.moves + " movimentos"
                  : ""}
              </p>
              <div className="catalog-previews">
                {job.result?.previews?.slice(0, 24).map((id) => (
                  <img
                    key={id}
                    alt={"Previa " + id}
                    loading="lazy"
                    src={
                      "/api/catalog-jobs/" + job.id + "/preview/" + id + ".png"
                    }
                  />
                ))}
              </div>
              {job.operation === "normalize" && (
                <button
                  onClick={async () => {
                    try {
                      await request(job.id + "/promote", "POST");
                      await onInstalled();
                    } catch (e) {
                      setError(String(e));
                    }
                  }}
                >
                  Promover versão validada
                </button>
              )}
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
