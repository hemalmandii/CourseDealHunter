// The original store screenshots predate the Git checkout. Keep existing files
// and restore missing ones from the current public site before a fresh build.
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const screens = {
  "app-explore.jpg": "f2f947cc780364bce5a05b5b555c4a48875edf0e8cf13e57958b4659d1ebcbf2",
  "app-home.jpg": "31dd9ac25c6c2f5aff8af65d6527df0c37e6a555810fb04c9d7dc0ab8a4f79ff",
  "app-saved.jpg": "19ffd2d9f4ba166e473291e61abfca8e0a53d81bb9bdbb7c353d294b4619792d"
};

await Promise.all(Object.entries(screens).map(async ([name, expected]) => {
  const target = new URL('../public/' + name, import.meta.url);
  if (existsSync(target)) return;
  const response = await fetch('https://skillloot.tech/' + name, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('Missing screenshot ' + name);
  const data = Buffer.from(await response.arrayBuffer());
  if (createHash('sha256').update(data).digest('hex') !== expected) {
    throw new Error('Unexpected screenshot version for ' + name);
  }
  await writeFile(target, data, { flag: 'wx' });
}));
