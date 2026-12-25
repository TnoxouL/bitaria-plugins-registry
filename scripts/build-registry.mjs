import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PLUGINS_DIR = path.join(ROOT, "plugins");
const OUT_FILE = path.join(ROOT, "registry.json");
const CHECK_ONLY = process.argv.includes("--check");

const ID_RE = /^[a-z0-9][a-z0-9._-]{2,63}$/;
const UNSAFE_CSS_RE = /@import|javascript:|expression\(|url\(\s*['"]?https?:/i;

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(PLUGINS_DIR)) {
  fail("plugins directory does not exist");
}

const dirs = fs
  .readdirSync(PLUGINS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const seenIds = new Set();
const plugins = [];

for (const dir of dirs) {
  const manifestPath = path.join(PLUGINS_DIR, dir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    fail(`missing manifest.json in plugins/${dir}`);
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (err) {
    fail(`invalid JSON in plugins/${dir}/manifest.json: ${String(err)}`);
  }

  if (typeof manifest.id !== "string" || !ID_RE.test(manifest.id)) {
    fail(`invalid plugin id in plugins/${dir}: ${String(manifest.id)}`);
  }
  if (manifest.id !== dir) {
    fail(`directory name "${dir}" must match manifest.id "${manifest.id}"`);
  }
  if (seenIds.has(manifest.id)) {
    fail(`duplicate plugin id: ${manifest.id}`);
  }
  seenIds.add(manifest.id);

  if (manifest.apiVersion !== "1") {
    fail(`${manifest.id}: unsupported apiVersion "${String(manifest.apiVersion)}"`);
  }
  const allowedKinds = new Set(["theme", "slot", "feature", "provider"]);
  if (!allowedKinds.has(manifest.kind)) {
    fail(`${manifest.id}: kind must be one of theme, slot, feature, provider`);
  }
  if (typeof manifest.name !== "string" || manifest.name.trim() === "") {
    fail(`${manifest.id}: name is required`);
  }
  if (typeof manifest.author !== "string" || manifest.author.trim() === "") {
    fail(`${manifest.id}: author is required`);
  }
  if (typeof manifest.version !== "string" || manifest.version.trim() === "") {
    fail(`${manifest.id}: version is required`);
  }
  if (typeof manifest.customCss === "string" && UNSAFE_CSS_RE.test(manifest.customCss)) {
    fail(`${manifest.id}: customCss contains forbidden external import or script expression`);
  }
  plugins.push(manifest);
}

const registry = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  count: plugins.length,
  plugins,
};

if (!CHECK_ONLY) {
  fs.writeFileSync(OUT_FILE, `${JSON.stringify(registry, null, 2)}\n`, "utf8");
}

console.log(`Validated ${plugins.length} BitAria plugins${CHECK_ONLY ? " (check only)" : " -> registry.json"}`);
