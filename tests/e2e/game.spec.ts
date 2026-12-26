import { test, expect } from "@playwright/test";
test("navegação e batalha local", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Arena de batalha" }),
  ).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.getByRole("button", { name: /Faísca Solar/ }).click();
  await expect(page.getByText("Turno 2")).toBeVisible();
  await page.getByRole("button", { name: "Configurar partida" }).click();
  await page.getByLabel("Modo").selectOption("local");
  await page.getByRole("button", { name: "Nova partida" }).click();
  await page.getByRole("button", { name: /Faísca Solar/ }).click();
  await expect(page.getByText("Vez do segundo jogador")).toBeVisible();
  expect(errors).toEqual([]);
});
test("catálogo e laboratório", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Codex", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Cindervolt" })).toBeVisible();
  await page.getByRole("button", { name: "Laboratório AR" }).click();
  await expect(
    page.getByRole("button", { name: "Ativar câmera" }),
  ).toBeVisible();
});
