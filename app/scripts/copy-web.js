import fs from 'node:fs';
fs.cpSync(new URL('../web/dist', import.meta.url), new URL('../dist', import.meta.url), { recursive: true });
console.log('copied web/dist -> dist');
