import { cp, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");

for (const entry of await readdir(dist, { withFileTypes: true })) {
  await cp(path.join(dist, entry.name), path.join(root, entry.name), {
    recursive: entry.isDirectory(),
    force: true,
  });
}

console.log("Synced dist/ to the GitHub Pages root.");
