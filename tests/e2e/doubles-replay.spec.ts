import { test, expect } from "@playwright/test";
import {
  createDoubles,
  doubleBot,
  resolveDoubles,
} from "../../packages/doubles/src/index";
import { makeDoublesReplay } from "../../packages/replay/src/index";
import type { DoublesTurn } from "../../packages/replay/src/index";

test("importa e navega replay de duplas", async ({ page }) => {
  const teams: [string[], string[]] = [
    ["cinder", "bramble"],
    ["geode", "tidefin"],
  ];
  let battle = createDoubles(teams, 23);
  const turns: DoublesTurn[] = [];
  while (battle.winner === null && turns.length < 200) {
    const turn: DoublesTurn = [doubleBot(battle, 0), doubleBot(battle, 1)];
    turns.push(turn);
    battle = resolveDoubles(battle, turn);
  }
  const record = makeDoublesReplay(23, "forest", teams, turns, battle);
  await page.goto("/");
  await page.getByRole("button", { name: "Replays", exact: true }).click();
  await page.getByLabel("Importar replay de duplas").setInputFiles({
    name: "duplas.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(record)),
  });
  await expect(
    page.getByRole("heading", { name: "Duplas · turno 1" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Próximo duplas" }).click();
  await expect(
    page.getByRole("heading", { name: "Duplas · turno 2" }),
  ).toBeVisible();
});
