import path from 'node:path';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const root = path.resolve(import.meta.dirname, '../../../../../public/cqc');
const modulePath = process.env.CQC_PLAYWRIGHT_MODULE || 'playwright';
const { chromium } = await import(path.isAbsolute(modulePath) ? pathToFileURL(modulePath).href : modulePath);
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.json':'application/json', '.png':'image/png', '.webp':'image/webp' };
const server = createServer(async (req,res) => {
  try {
    const target = new URL(req.url, 'http://localhost').pathname;
    const file = path.resolve(root, '.' + decodeURIComponent(target));
    if (!file.startsWith(root + path.sep)) throw Error('outside public/cqc');
    res.setHeader('content-type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});
export {chromium, server};
