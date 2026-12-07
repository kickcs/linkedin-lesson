import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { page, shot } from "./helpers.mjs";
import { look } from "../skills/linkedin-lesson/recipe/bin/kit.mjs";

const POSTER = look("poster");
const kit = (p) => join(POSTER.kit, p);

const engine = await page("/poster-engine.html", "poster");
test("engine: page reported", () => assert.ok(engine.results.length > 0));
for (const x of engine.results) test(`engine: ${x.name}`, () => assert.ok(x.ok, x.error));

// the skeleton with the DUR it is built for
const tmp = mkdtempSync(join(tmpdir(), "poster-"));
const src = "/layouts/columns.html", dur = POSTER.layouts.columns;
const r = await page(`/poster-layout.html?src=${src}`, "poster");
test("columns: page reported", () => assert.ok(r.results.length > 0));
for (const x of r.results) test(`columns: ${x.name}`, () => assert.ok(x.ok, x.error));
test(`columns: the timeline is DUR ${dur}`, () => assert.equal(Math.round(r.dur * 100) / 100, dur));
test("columns: loop without a seam — the end matches frame 0", async () => {
  const a = join(tmp, "columns-0.png"), b = join(tmp, "columns-end.png");
  await shot(`/poster-layout.html?src=${src}&t=0`, a, "poster");
  await shot(`/poster-layout.html?src=${src}&t=end`, b, "poster");
  assert.ok(readFileSync(a).equals(readFileSync(b)), `frames differ: ${a} and ${b}`);
});

// hyperframes 0.9.x check fails on Math.random in composition code
test("poster.js without Math.random, Date.now or performance.now", () => assert.doesNotMatch(readFileSync(kit("poster.js"), "utf8"), /Math\.random|Date\.now|performance\.now/));
test("poster fonts and their licenses are in place", () => {
  for (const f of ["fonts/archivo.woff2", "fonts/OFL-Archivo.txt", "fonts/jetbrains-mono.woff2", "fonts/OFL-JetBrainsMono.txt"]) assert.ok(existsSync(kit(f)), f);
  const lic = readFileSync(kit("LICENSES.md"), "utf8");
  for (const name of ["Archivo", "JetBrains Mono", "Lucide", "GSAP"]) assert.match(lic, new RegExp(name));
});
test("skeleton and preview load only fonts that exist in kit", () => {
  const pages = [[join(POSTER.layoutDir, "columns.html"), /url\("assets\/kit\/(fonts\/[^"]+)"\)/g], [kit("preview.html"), /url\("(fonts\/[^"]+)"\)/g]];
  for (const [file, re] of pages) {
    const found = [...readFileSync(file, "utf8").matchAll(re)].map((m) => m[1]);
    for (const role of ["archivo", "jetbrains-mono"]) assert.ok(found.some((f) => f.includes(role)), `${file}: no ${role}`);
    for (const f of found) assert.ok(existsSync(kit(f)), `${file}: ${f}`);
  }
});
test("index.html loads GSAP, icons.js, then poster.js from assets/kit", () => {
  const html = readFileSync(join(POSTER.layoutDir, "index.html"), "utf8");
  const [a, b, c] = ["gsap.min.js", "icons.js", "poster.js"].map((f) => html.indexOf(`assets/kit/${f}`));
  assert.ok(a > 0 && b > a && c > b, "gsap.min.js, icons.js, poster.js");
});
test("the icons of every look are one file", () => assert.ok(readFileSync(kit("icons.js")).equals(readFileSync(join(look("board").kit, "icons.js")))));
test("the icons the engine and the skeleton call are in icons.js", () => {
  const ctx = {};
  vm.runInNewContext(readFileSync(kit("icons.js"), "utf8"), ctx);
  const used = [kit("poster.js"), join(POSTER.layoutDir, "columns.html")].flatMap((f) => [...readFileSync(f, "utf8").matchAll(/icon\("([a-z0-9-]+)"/g)].map((m) => m[1]));
  assert.ok(used.length > 0);
  for (const n of used) assert.ok(ctx.ICONS[n], n);
});

// every engine paces the steps and times the conclusion by the same formula, so pace.mjs reads them alike
test("Poster.pace and Scene.pace give the same steps, Poster.timing the same FADE and DUR", () => {
  const ctx = {};
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ["board/kit/theme.js", "board/kit/rough.js", "board/kit/icons.js", "board/kit/sketch.js", "board/kit/scene.js", "poster/kit/poster.js"]) {
    vm.runInContext(readFileSync(new URL(`../skills/linkedin-lesson/recipe/looks/${f}`, import.meta.url), "utf8"), ctx);
  }
  const steps = [{ text: ["Anna", "Ben", "a longer caption of the first step"], motion: 0.5, lead: 0.1 }, { text: ["x"], motion: 2.4 }, { text: ["two", "lines of text"], motion: 1, lead: 0.3 }];
  const strip = (r) => JSON.stringify(r);
  assert.equal(strip(ctx.Poster.pace(steps, 0.2, 16.5)), strip(ctx.Scene.pace(steps, 0.2, 16.5)));
  const end = 9.5, text = "Never *wait*|without a limit.", chars = "Never wait without a limit.".length;
  const t = ctx.Poster.timing(end, text);
  assert.equal(t.FADE, Math.round((end + chars / 16.5 + 1) * 100) / 100);
  assert.equal(t.DUR, Math.round((t.FADE + 0.7) * 100) / 100);
});
