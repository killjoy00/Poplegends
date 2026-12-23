import { cp, rm, access, readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { build } from "esbuild";
import { painted } from "../public/art/painted-manifest.mjs";
import { actorSprites } from "../public/art/actor-manifest.mjs";
import { guardianAtlas, validateAtlas } from "../public/art/painted-rigs.mjs";

// Ten Guardians, plus the Slime King for Adventures saved before the Tide Kraken.
if (Object.keys(guardianAtlas).length !== 11 || !Object.values(guardianAtlas).every(validateAtlas)) {
  throw new Error("Invalid guardian atlas manifest");
}

await rm("dist", { recursive: true, force: true });
await cp("public", "dist", { recursive: true });

const nativeHTML = await readFile("dist/index.html", "utf8");
const markers = [...nativeHTML.matchAll(/<meta name="pop-intro-preview" content="([23])">/g)];
if (markers.length !== 1) throw new Error("Missing or duplicate default intro preview marker");

const introPreview = process.env.POP_NATIVE_INTRO_PREVIEW ?? markers[0][1];
if (!["2", "3"].includes(introPreview)) {
  throw new Error("POP_NATIVE_INTRO_PREVIEW must be 2 or 3");
}

const firstExpedition = '<meta name="pop-first-expedition" content="grove">';
if (nativeHTML.split(firstExpedition).length !== 2) {
  throw Error("Missing or duplicate Grove marker");
}

// An explicit 2 or 3 requests the guided adventure instead of a first Expedition.
if (process.env.POP_NATIVE_INTRO_PREVIEW) {
  const html = nativeHTML
    .replace(firstExpedition, "")
    .replace(markers[0][0], '<meta name="pop-intro-preview" content="' + introPreview + '">');
  await writeFile("dist/index.html", html);
}

console.log(
  process.env.POP_NATIVE_INTRO_PREVIEW
    ? "Guided intro v" + introPreview
    : "First Expedition · Grove"
);

await build({
  entryPoints: ["scripts/native-haptics.mjs"],
  outfile: "dist/native-haptics.mjs",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
});

if (process.env.POP_NATIVE_COMMERCE === "1") {
  await build({
    entryPoints: ["scripts/native-commerce.mjs"],
    outfile: "dist/commerce.mjs",
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
  });
}

async function listFiles(root, current = root) {
  const entries = await readdir(current, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(current, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(root, full)));
    else files.push(relative(root, full).replaceAll("\\", "/"));
  }
  return files;
}

const requiredCore = [
  "index.html",
  "app.mjs",
  "engine.mjs",
  "profile.mjs",
  "vault.mjs",
  "progression.mjs",
  "investments.mjs",
  "first-expedition.mjs",
  "mastery.mjs",
  "intro-expedition.mjs",
  "techniques.mjs",
  "finale.mjs",
  "records.mjs",
  "privacy.mjs",
  "flow-director.mjs",
  "duels.mjs",
  "guardian-objectives.mjs",
  "polish.css",
  "visual-fx.mjs",
  "actors.mjs",
  "art/actor-manifest.mjs",
  "art/painted-manifest.mjs",
  "art/painted-rigs.mjs",
  "art/guardian-atlas-manifest.mjs",
  "art/app-icon.svg",
  "commerce.mjs",
  "native-haptics.mjs",
];

const publicFiles = await listFiles("public");
const allExpected = new Set([
  ...publicFiles,
  ...requiredCore,
  ...Object.values(guardianAtlas).map((a) => a.url),
  ...Object.values(actorSprites).map((a) => a.url),
  ...Object.values(painted),
]);

await Promise.all([...allExpected].map((p) => access("dist/" + p)));
console.log(`Offline native bundle ready (${allExpected.size} files verified)`);
