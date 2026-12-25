import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";
const cwd = mkdtempSync(join(tmpdir(), "clap-"));
const server = spawn(process.execPath, [resolve("server.mjs")], {
  cwd,
  env: { ...process.env, PORT: "5198", HOST: "127.0.0.1" },
});
let browser;
try {
  const url = String((await once(server.stdout, "data"))[0])
    .trim()
    .split(/\s/)[0]
    .replace(/http:\/\/[^:]+/, "http://127.0.0.1");
  browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({ viewport: { width: 375, height: 812 } });
  p.on("pageerror", (e) => console.log(e.message));
  p.setDefaultTimeout(15000);
  await p.goto(url, { waitUntil: "domcontentloaded" });
  await p.getByText("Noter le film", { exact: false }).click();
  await p.locator("form input").fill("Test");
  await p.locator("form button").click();
  await p.getByLabel("8 sur 10", { exact: true }).click();
  await p.locator("textarea").fill("Super");
  await p.getByText("Enregistrer").click();
  await p.locator("dialog").waitFor({ state: "hidden" });
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.getByText("Mon cinéma").click();
  await p.locator("em").first().waitFor();
  assert.equal(await p.locator("em").first().innerText(), "★ 8/10");
  await p.getByText("Accueil").click();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 1366, height: 900 });
  await p.locator("header input").fill("Matrix");
  await p.locator(".grid b").first().waitFor();
  console.log(await p.locator(".grid b").first().innerText());
} finally {
  await browser?.close();
  server.kill();
  if (server.exitCode === null && server.signalCode === null)
    await once(server, "exit");
  rmSync(cwd, { recursive: true, force: true });
}
