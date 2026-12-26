import { test, expect } from "@playwright/test";

test("duplas locais aceita o segundo alvo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Batalha em duplas" }).click();
  await page
    .getByLabel(/Alvo de /)
    .first()
    .selectOption("1");
  await page.getByRole("button", { name: "Resolver turno" }).click();
  await expect(page.getByText("Duplas · turno 2")).toBeVisible();
  await expect(
    page.getByText("Escolha inválida. Confira alvos e trocas."),
  ).toHaveCount(0);
});

test("sala de duplas sincroniza dois jogadores", async ({ browser }) => {
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [a, b] = await Promise.all(contexts.map((c) => c.newPage()));
    for (const page of [a, b]) {
      await page.goto("/");
      await page.getByRole("button", { name: "Batalha em duplas" }).click();
      await page.getByRole("button", { name: "Duplas online" }).click();
    }
    await a.getByRole("button", { name: "Criar sala de duplas" }).click();
    const heading = a.getByRole("heading", { name: /Sala \d{6}/ });
    await expect(heading).toBeVisible();
    const code = (await heading.innerText()).match(/\d{6}/)![0];
    await b.getByLabel("Código", { exact: true }).fill(code);
    await b.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(a.getByLabel(/Ação /).first()).toBeVisible();
    await expect(b.getByLabel(/Ação /).first()).toBeVisible();
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});

test("criação de torneio online pela interface", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Competição" }).click();
  await page.getByRole("button", { name: "Criar torneio online" }).click();
  await expect(page.getByText(/Código \d{6}/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Iniciar torneio" }),
  ).toBeDisabled();
});
