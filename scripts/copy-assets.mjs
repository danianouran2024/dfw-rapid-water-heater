import { cp, promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const siteDir = join(__filename, '..', '..');  // scripts/.. = site folder
const publicDir = join(siteDir, 'public');
const dist = join(siteDir, 'dist', 'design');

// Create the design directory in dist
await fs.mkdir(dist, { recursive: true });

// Copy all files from public/design to dist/design
const files = await fs.readdir(join(publicDir, 'design'));
for (const file of files) {
  const srcPath = join(publicDir, 'design', file);
  const destPath = join(dist, file);
  const stat = await fs.stat(srcPath);
  if (stat.isFile()) {
    await cp(srcPath, destPath);
  } else {
    // Create directory if it doesn't exist
    await fs.mkdir(destPath, { recursive: true });
  }
}

console.log('Copied design images to dist');
