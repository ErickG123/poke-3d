import { cloudProfile, cloudRequest } from "./cloud-online";

// Adapta o transporte HTTP à interface usada pelo laboratório local.
export class CloudDoublesSocket {
  readyState = 0;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  private token = "";
  private code = "";
  private timer: ReturnType<typeof setTimeout> | undefined;
  private queue = Promise.resolve();
  constructor() {
    setTimeout(() => {
      if (this.readyState !== 0) return;
      this.readyState = 1;
      this.onopen?.();
    }, 0);
  }
  private emit(value: unknown) {
    if (this.readyState === 1)
      this.onmessage?.({ data: JSON.stringify(value) });
  }
  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    if (this.readyState !== 1 || !this.code) return;
    this.timer = setTimeout(
      async () => {
        try {
          this.emit(
            await cloudRequest("/api/doubles?code=" + this.code, this.token),
          );
        } catch {
          /* A próxima consulta tenta recuperar a sessão. */
        }
        this.schedule();
      },
      document.hidden ? 20000 : 6000,
    );
  }
  send(raw: string) {
    this.queue = this.queue
      .then(async () => {
        if (this.readyState !== 1) return;
        const m = JSON.parse(raw) as {
          type: string;
          code?: string;
          token?: string;
        };
        this.token =
          m.type === "d-resume" && m.token ? m.token : await cloudProfile();
        if (m.type === "d-leave") {
          this.code = "";
          return;
        }
        if (m.type === "d-replay") {
          this.emit({
            type: "d-replay",
            record: await cloudRequest(
              "/api/doubles-replay?code=" + this.code,
              this.token,
            ),
          });
          return;
        }
        let snapshot;
        if (m.type === "d-watch" || m.type === "d-resume")
          snapshot = await cloudRequest(
            "/api/doubles?code=" + m.code,
            this.token,
          );
        else {
          const payload = {
            ...m,
            ...(this.code && m.type === "d-choice" ? { code: this.code } : {}),
          };
          try {
            snapshot = await cloudRequest("/api/doubles", this.token, payload);
          } catch (e) {
            if (e instanceof TypeError)
              snapshot = await cloudRequest(
                "/api/doubles",
                this.token,
                payload,
              );
            else throw e;
          }
        }
        this.code = snapshot.code;
        if (m.type !== "d-watch")
          this.emit({ type: "d-session", code: this.code, token: this.token });
        this.emit(snapshot);
        this.schedule();
      })
      .catch((e) =>
        this.emit({
          type: "error",
          message: e instanceof Error ? e.message : "Falha online",
        }),
      );
  }
  close() {
    this.readyState = 3;
    if (this.timer) clearTimeout(this.timer);
    this.onclose?.();
  }
}
