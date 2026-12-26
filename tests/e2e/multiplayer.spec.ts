import { test, expect } from "@playwright/test";
test("dois jogadores e espectador sincronizam um turno", async ({
  browser,
}) => {
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [a, b, s] = await Promise.all(contexts.map((c) => c.newPage()));
    await a.goto("/");
    await a.getByRole("button", { name: "Multiplayer" }).click();
    await a.getByRole("button", { name: "Criar sala privada" }).click();
    const heading = a.getByRole("heading", { name: /Sala \d{6}/ });
    await expect(heading).toBeVisible();
    const code = (await heading.innerText()).match(/\d{6}/)![0];
    await b.goto("/");
    await b.getByRole("button", { name: "Multiplayer" }).click();
    await b.getByLabel("Código da sala").fill(code);
    await b.getByRole("button", { name: "Entrar na sala" }).click();
    await expect(a.getByText("Turno 1")).toBeVisible();
    await expect(b.getByText("Turno 1")).toBeVisible();
    await s.goto("/");
    await s.getByRole("button", { name: "Multiplayer" }).click();
    await s.getByLabel("Código da sala").fill(code);
    await s.getByRole("button", { name: "Assistir" }).click();
    await expect(s.getByText("Modo espectador · somente leitura")).toBeVisible({
      timeout: 15000,
    });
    await a.getByRole("button", { name: /Faísca Solar/ }).click();
    await expect(a.getByText("Aguardando o outro jogador.")).toBeVisible();
    await b.getByRole("button", { name: /Faísca Solar/ }).click();
    for (const p of [a, b, s])
      await expect(p.getByText("Turno 2")).toBeVisible();
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});
