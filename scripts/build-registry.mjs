import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PLUGINS_DIR = path.join(ROOT, "plugins");
const OUT_FILE = path.join(ROOT, "registry.json");
const CHECK_ONLY = process.argv.includes("--check");

const ID_RE = /^[a-z0-9][a-z0-9._-]{2,63}$/;
const UNSAFE_CSS_RE = /@import|javascript:|expression\(|url\(\s*['"]?https?:/i;
const OFFICIAL_REPO = "https://github.com/TnoxouL/bitaria-official-plugins";
const OFFICIAL_URL_PREFIXES = [
  "https://github.com/TnoxouL/bitaria-official-plugins/",
  "https://raw.githubusercontent.com/TnoxouL/bitaria-official-plugins/",
];
const RESERVED_PREFIXES = ["bitaria.", "core.", "builtin.", "system."];
const IMPERSONATE_AUTHOR_RE = /bitaria|official|官方/i;
const IMPERSONATE_NAME_RE = /official|官方/i;

function isOfficialAssetUrl(url) {
  return typeof url === "string" && OFFICIAL_URL_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function collectDownloadUrls(manifest) {
  const urls = [];
  if (typeof manifest.downloadUrl === "string" && manifest.downloadUrl.trim() !== "") {
    urls.push(manifest.downloadUrl.trim());
  }
  if (manifest.downloads && typeof manifest.downloads === "object") {
    for (const val of Object.values(manifest.downloads)) {
      if (typeof val === "string" && val.trim() !== "") {
        urls.push(val.trim());
      }
    }
  }
  return urls;
}

function validateNamespaceAndOwnership(manifest) {
  const id = manifest.id;
  const isOfficial = id.startsWith("official.");
  const downloadUrls = collectDownloadUrls(manifest);

  for (const url of downloadUrls) {
    if (!url.startsWith("https://")) {
      fail(`${id}: download URL must use https:// (${url})`);
    }
  }
  if (typeof manifest.cover === "string" && manifest.cover.trim() !== "") {
    if (!manifest.cover.trim().startsWith("https://")) {
      fail(`${id}: cover URL must use https://`);
    }
  }

  if (isOfficial) {
    if (manifest.repo !== OFFICIAL_REPO) {
      fail(`${id}: official plugin repo must be ${OFFICIAL_REPO}`);
    }
    if (manifest.author !== "BitAria Official") {
      fail(`${id}: official plugin author must be "BitAria Official"`);
    }
    for (const url of downloadUrls) {
      if (!isOfficialAssetUrl(url)) {
        fail(`${id}: official plugin download URL must point to official repository (${url})`);
      }
    }
    if (typeof manifest.cover === "string" && manifest.cover.trim() !== "") {
      if (!isOfficialAssetUrl(manifest.cover.trim())) {
        fail(`${id}: official plugin cover must point to official repository`);
      }
    }
    return;
  }

  for (const prefix of RESERVED_PREFIXES) {
    if (id.startsWith(prefix)) {
      fail(`${id}: reserved prefix "${prefix}" is not allowed for community plugins`);
    }
  }
  if (IMPERSONATE_AUTHOR_RE.test(manifest.author)) {
    fail(`${id}: community plugin author "${manifest.author}" must not impersonate BitAria Official`);
  }
  if (IMPERSONATE_NAME_RE.test(manifest.name)) {
    fail(`${id}: community plugin name "${manifest.name}" must not claim official status`);
  }
  if (manifest.repo === OFFICIAL_REPO) {
    fail(`${id}: community plugin must not use official repository URL`);
  }
  for (const url of downloadUrls) {
    if (isOfficialAssetUrl(url)) {
      fail(`${id}: community plugin must not reference official download URLs`);
    }
  }
}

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
  validateNamespaceAndOwnership(manifest);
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
