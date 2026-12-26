import { test, expect } from "@playwright/test";

test("catálogo demonstrativo joga até o fim e oferece AR", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Fluxo completo no desktop");
  test.setTimeout(180000);
  await page.goto("/");
  await page.getByRole("button", { name: "Pacotes de criaturas" }).click();
  await page.screenshot({ path: info.outputPath("catalog-selector.png") });
  await page.getByLabel("Experiência").selectOption("rift-demo@1.0.0");
  await page
    .getByRole("group", { name: /Equipe 1/ })
    .getByLabel(/Cindervolt/)
    .check();
  await page
    .getByRole("group", { name: /Equipe 2/ })
    .getByLabel(/Geodraco/)
    .check();
  await page.screenshot({ path: info.outputPath("catalog-teams.png") });
  await page.getByRole("button", { name: "Iniciar batalha do pacote" }).click();
  await expect(page.getByText(/Turno 1/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("catalog-battle.png") });
  await page.getByRole("button", { name: "AR marcador" }).click();
  await expect(
    page.getByRole("button", { name: "Ativar câmera" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Arena 3D" }).click();
  const finished = page.getByRole("heading", { name: /Partida encerrada/ });
  for (let turn = 0; turn < 150 && !(await finished.isVisible()); turn++)
    await page
      .getByRole("button", {
        name: /Faísca Solar|Erupção Rubra|Pulso Térmico|Investida/,
      })
      .first()
      .click();
  await expect(finished).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Exportar replay" }),
  ).toBeVisible();
});

test("salas usam o catálogo selecionado", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "Três clientes no desktop");
  test.setTimeout(120000);
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [a, b, spectator] = await Promise.all(
      contexts.map((c) => c.newPage()),
    );
    for (const page of [a, b, spectator]) {
      await page.goto("/");
      await page.getByRole("button", { name: "Pacotes de criaturas" }).click();
      await page.getByLabel("Experiência").selectOption("rift-demo@1.0.0");
    }
    for (const page of [a, b, spectator]) {
      await page
        .getByRole("group", { name: /Equipe 1/ })
        .getByLabel(/Cindervolt/)
        .check();
      await page.getByLabel("Formato").selectOption("online");
      await page
        .getByRole("button", { name: "Abrir multiplayer do pacote" })
        .click();
    }
    await a.getByRole("button", { name: "Criar sala do catálogo" }).click();
    const heading = a.getByRole("heading", { name: /Sala \d{6}/ });
    await expect(heading).toBeVisible();
    const code = (await heading.innerText()).match(/\d{6}/)![0];
    await b.getByLabel("Código da sala").fill(code);
    await b.getByRole("button", { name: "Entrar na sala" }).click();
    await expect(b.getByText(/Turno 1/)).toBeVisible({ timeout: 15000 });
    await spectator.getByLabel("Código da sala").fill(code);
    await spectator.getByRole("button", { name: "Assistir" }).click();
    await expect(
      spectator.getByText("Modo espectador · somente leitura"),
    ).toBeVisible({ timeout: 15000 });
    await a.getByRole("button", { name: /Faísca Solar/ }).click();
    await b.getByRole("button", { name: /Faísca Solar/ }).click();
    for (const page of [a, b, spectator])
      await expect(page.getByText(/Turno 2/)).toBeVisible({ timeout: 15000 });
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});
