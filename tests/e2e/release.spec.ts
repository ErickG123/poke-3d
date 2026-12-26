import { test, expect } from "@playwright/test";

test("partida completa contra bot gera replay navegável", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Fluxo longo executado no desktop",
  );
  test.setTimeout(180000);
  await page.goto("/");
  await page.getByRole("button", { name: "Configurar partida" }).click();
  await page.getByRole("button", { name: "Nova partida" }).click();
  const finished = page.getByRole("heading", { name: "Partida encerrada" });
  for (let turn = 0; turn < 150 && !(await finished.isVisible()); turn++) {
    const moves = page.locator("button.move:not(:disabled)");
    if (!(await moves.count())) {
      await page.getByRole("button", { name: "Investida" }).click();
    } else {
      await moves.first().click();
    }
  }
  await expect(finished).toBeVisible();
  await page.getByRole("button", { name: "Replays", exact: true }).click();
  await page
    .getByRole("button", { name: "Abrir", exact: true })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: /Reprodução/ })).toBeVisible();
  await page.getByRole("button", { name: "Próximo" }).click();
  await expect(page.getByRole("heading", { name: /turno 2/ })).toBeVisible();
});

test("editor salva cenário validado e permite desfazer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Asset Studio" }).click();
  await page.getByRole("button", { name: "Editor", exact: true }).click();
  await page.getByRole("button", { name: "Adicionar objeto" }).click();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await page.getByRole("button", { name: "Refazer" }).click();
  await page.getByRole("button", { name: "Salvar cenário" }).click();
  await expect(
    page.getByText("Cenário salvo e disponível na configuração local."),
  ).toBeVisible();
});
