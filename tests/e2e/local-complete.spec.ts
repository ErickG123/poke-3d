import { test, expect } from "@playwright/test";

test("pass-and-play conclui partida sem revelar a primeira escolha", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Fluxo longo executado no desktop",
  );
  test.setTimeout(240000);
  await page.goto("/");
  await page.getByRole("button", { name: "Configurar partida" }).click();
  await page.getByLabel("Modo").selectOption("local");
  await page.getByRole("button", { name: "Nova partida" }).click();
  const finished = page.getByRole("heading", { name: "Partida encerrada" });
  for (let turn = 0; turn < 150 && !(await finished.isVisible()); turn++) {
    const moves = page.locator("button.move:not(:disabled)");
    if (await moves.count()) await moves.first().click();
    else await page.getByRole("button", { name: "Investida" }).click();
    if (await finished.isVisible()) break;
    await expect(
      page.getByText("A primeira escolha está oculta.", { exact: false }),
    ).toBeVisible();
    if (await moves.count()) await moves.first().click();
    else await page.getByRole("button", { name: "Investida" }).click();
  }
  await expect(finished).toBeVisible();
  await page.getByRole("button", { name: "Revanche" }).click();
  await expect(page.getByText("Turno 1")).toBeVisible();
});
