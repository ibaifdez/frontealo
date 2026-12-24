// Servidor local mínimo: solo accesible desde este ordenador.
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.dirname(fileURLToPath(import.meta.url)), puerto = 5173;
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
http.createServer(async (q, r) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(raiz, p), t = tipos[path.extname(f)];
    if (!f.startsWith(raiz + path.sep) || !t) throw 0;
    const b = await readFile(f); r.writeHead(200, { 'Content-Type': t, 'Cache-Control': 'no-cache' }); r.end(b);
  } catch { r.writeHead(404); r.end('No encontrado'); }
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? 'FRONTEALO ya estaba abierto.' : e); process.exit(1); })
  .listen(puerto, '127.0.0.1', () => console.log(`FRONTEALO: http://localhost:${puerto}  (cierra esta ventana para apagarlo)`));
