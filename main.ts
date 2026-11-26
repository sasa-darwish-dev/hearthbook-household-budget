// A working best-site-01 entry (Node 22, standard library only): the site is this directory's app/ folder, plain
// static files a browser opens at app/index.html (ES modules, CSS, no build step), its content held in its own files:
// nothing it runs, styles or shows loads over the network. The program hands it in: it copies app/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the summary the judge reads (your screenshots, the
// first load's files and bytes, and your source), with the vendored make.fun library. Leave vendor/makefun-frontend.ts
// as it is: the scorer requires dossier.json to be byte for byte what its own copy writes.
//
// A starting point, not a winner: a plain recipe collection, a list of recipes and a page for each. Build the site the
// brief asks for in app/ (its content, ease of use, a phone layout, its look), put 3 or 4 PNG or JPEG screenshots of
// it running in screenshots/ (the first by name is the cover; one may be a 390 x 844 phone view; shots.json says which
// views this starter's were taken of), and run it.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function isInsideDirectory(directory: string, candidate: string): boolean {
  const pathFromDirectory = relative(directory, candidate);
  return pathFromDirectory !== ''
    && pathFromDirectory !== '..'
    && !pathFromDirectory.startsWith(`..${sep}`)
    && !isAbsolute(pathFromDirectory);
}

function verifyLocalAsset(appDirectory: string, reference: string): void {
  const assetReference = reference.trim();
  // External URLs are not relative assets. Only local files belong in this check.
  if (/^[a-z][a-z\d+.-]*:/i.test(assetReference) || assetReference.startsWith('//')) {
    return;
  }

  // Queries and fragments do not form part of a file's name on disk.
  const pathname = decodeURIComponent(assetReference.split(/[?#]/)[0]).replaceAll('\\', '/');
  if (!pathname) {
    throw new Error(`An index.html asset does not name a file: "${reference}".`);
  }
  const assetPath = resolve(appDirectory, pathname.replace(/^\/+/, ''));
  if (!isInsideDirectory(appDirectory, assetPath)) {
    throw new Error(`An index.html asset points outside app/: "${reference}".`);
  }
  if (!existsSync(assetPath) || !statSync(assetPath).isFile()) {
    throw new Error(`An index.html asset is missing or is not a file: "${reference}".`);
  }
  // A symlink must not make a seemingly local reference escape the app folder.
  if (!isInsideDirectory(appDirectory, realpathSync(assetPath))) {
    throw new Error(`An index.html asset resolves outside app/: "${reference}".`);
  }
}

function verifyEntrypointAssets(appDirectory: string): void {
  const indexPath = join(appDirectory, 'index.html');
  if (!existsSync(indexPath) || !statSync(indexPath).isFile()) {
    throw new Error('Missing app/index.html. Create the website before packaging it.');
  }
  const appRoot = realpathSync(appDirectory);
  if (!isInsideDirectory(appRoot, realpathSync(indexPath))) {
    throw new Error('app/index.html must resolve to a file inside app/.');
  }
  const html = readFileSync(indexPath, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  // Read quoted or unquoted attributes, without treating data-src as src.
  for (const tag of html.matchAll(/<(script|link)\b([^>]*)>/gi)) {
    const attributePattern = tag[1].toLowerCase() === 'script'
      ? /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
      : /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;
    const attribute = tag[2].match(attributePattern);
    if (attribute) {
      verifyLocalAsset(appRoot, attribute[1] ?? attribute[2] ?? attribute[3]);
    }
  }
}

function verifyScreenshotCount(directory: string): void {
  if (!existsSync(directory) || !statSync(directory).isDirectory()) {
    throw new Error('Missing screenshots/. Run sh tools/shoot.sh to capture the four views.');
  }
  const images = readdirSync(directory, { withFileTypes: true }).filter(entry =>
    entry.isFile() && /\.(png|jpe?g)$/i.test(entry.name),
  );
  if (images.length < 3 || images.length > 4) {
    throw new Error(`screenshots/ must contain 3 or 4 PNG or JPEG images; found ${images.length}. Run sh tools/shoot.sh to refresh them.`);
  }
}

function runPreflight(): void {
  try {
    verifyEntrypointAssets(join(here, 'app'));
    verifyScreenshotCount(join(here, 'screenshots'));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Hearthbook preflight failed: ${message}`);
    process.exit(1);
  }
}

// Validate the submission before creating or copying anything into the output.
runPreflight();
mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files and directories in app/ or
// 16 MiB of app files: app/ counts beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);
