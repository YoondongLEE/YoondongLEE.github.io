import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

// Review and update the version and digest together. A changed download fails closed.
const url = 'https://unpkg.com/decap-cms@3.8.3/dist/decap-cms.js';
const expected = 'zQmFlOQ/XomwFYm/TxeQ5kACvVVgZ/QRhxcvWOYmR2S1ruSgHYPc/XJYllIrLyIB';
const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
if (!response.ok) throw new Error('CMS download failed');
const bytes = Buffer.from(await response.arrayBuffer());
if (createHash('sha384').update(bytes).digest('base64') !== expected) {
  throw new Error('CMS integrity check failed; refusing to build');
}
await mkdir('public/admin/vendor', { recursive: true });
await writeFile('public/admin/vendor/decap-cms.js', bytes);
console.log('CMS bundle integrity verified.');
