// Audio guardado en este dispositivo: música libre (Creative Commons) y los MP3 del usuario.
import { S, recordar, guardar } from './store.js';
import { iaAudio } from './sources.js';
let dbp; const db = () => dbp ||= new Promise((ok, ko) => { const r = indexedDB.open('frontealo-audio', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const tx = async (m, f) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction('a', m), q = f(t.objectStore('a')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error); }); };
const hay = new Map(); // id -> { size, at }
export const descargada = id => hay.has(id);
export const ids = () => [...hay].sort((a, b) => b[1].at - a[1].at).map(x => x[0]);
export const ocupado = () => [...hay.values()].reduce((n, x) => n + x.size, 0);
export async function iniciar() {
  const d = await db(); await new Promise((ok, ko) => { const q = d.transaction('a').objectStore('a').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return ok(); hay.set(c.key, { size: c.value.blob.size, at: c.value.at }); c.continue(); }; q.onerror = () => ko(q.error); });
}
async function mete(id, blob) {
  const at = Date.now();
  try { await tx('readwrite', s => s.put({ blob, at }, id)); } catch (e) { throw new Error(e?.name === 'QuotaExceededError' ? 'No queda espacio en este dispositivo' : 'No se ha podido guardar el audio'); }
  hay.set(id, { size: blob.size, at });
}
export const audioDe = async id => (await tx('readonly', s => s.get(id)))?.blob;
const encurso = new Map();
export function descargar(t) {
  if (!t.id.startsWith('ia:')) return Promise.reject(new Error('Solo se puede descargar la música libre'));
  if (hay.has(t.id)) return Promise.resolve();
  if (!encurso.has(t.id)) encurso.set(t.id, (async () => {
    let b; try { const r = await fetch(iaAudio(t)); if (!r.ok) throw 0; b = await r.blob(); } catch { throw new Error('No se ha podido descargar «' + t.title + '»'); }
    if (b.size < 1000) throw new Error('La descarga ha llegado vacía');
    recordar(t); await mete(t.id, new Blob([b], { type: 'audio/mpeg' })); guardar();
  })().finally(() => encurso.delete(t.id)));
  return encurso.get(t.id);
}
export async function quitar(id) {
  await tx('readwrite', s => s.delete(id)); hay.delete(id);
  if (id.startsWith('mp:')) { S.likes = S.likes.filter(x => x !== id); for (const p of S.playlists) p.tracks = p.tracks.filter(x => x !== id); }
  guardar();
}
export async function vaciar() { await tx('readwrite', s => s.clear()); hay.clear(); }

// ---- MP3 propios: título y artista salen de sus etiquetas o del nombre del archivo
async function etiquetas(f) {
  const o = {}, c = new Uint8Array(await f.slice(0, 10).arrayBuffer()); if (String.fromCharCode(...c.slice(0, 3)) !== 'ID3') return o;
  const v = c[3], sync = (b, i) => b[i] << 21 | b[i + 1] << 14 | b[i + 2] << 7 | b[i + 3], fin = sync(c, 6), b = new Uint8Array(await f.slice(10, 10 + Math.min(fin, 262144)).arrayBuffer());
  const campo = v === 2 ? { TT2: 'title', TP1: 'artist', TAL: 'album' } : { TIT2: 'title', TPE1: 'artist', TALB: 'album' }, L = v === 2 ? 3 : 4, H = v === 2 ? 6 : 10;
  for (let i = 0; i + H < b.length;) {
    const k = String.fromCharCode(...b.slice(i, i + L)); if (!/^[A-Z0-9]+$/.test(k)) break;
    const n = v === 2 ? b[i + 3] << 16 | b[i + 4] << 8 | b[i + 5] : v === 4 ? sync(b, i + 4) : (b[i + 4] << 24 | b[i + 5] << 16 | b[i + 6] << 8 | b[i + 7]) >>> 0; if (!n) break;
    if (campo[k] && i + H + n <= b.length) { const e = b[i + H], d = b.slice(i + H + 1, i + H + n); o[campo[k]] = new TextDecoder(['windows-1252', d[0] === 0xFE ? 'utf-16be' : 'utf-16le', 'utf-16be', 'utf-8'][e] || 'utf-8').decode(d).replace(/^\uFEFF/, '').split('\0')[0].trim().slice(0, 300); }
    i += H + n;
  }
  return o;
}
const duracion = f => new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(f), x = d => { clearTimeout(t); URL.revokeObjectURL(u); ok(d); }, t = setTimeout(x, 6000, 0); a.preload = 'metadata'; a.onloadedmetadata = () => x(isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => x(-1); a.src = u; });
export async function anadirMios(fs) {
  let n = 0, mal = 0; const ids = [];
  for (const f of fs) {
    const dur = await duracion(f); if (dur < 0) { mal++; continue; }
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer())), id = 'mp:' + [...h.slice(0, 10)].map(x => x.toString(16).padStart(2, '0')).join('');
    ids.push(id); if (hay.has(id)) continue;
    const e = await etiquetas(f).catch(() => ({})), nom = f.name.replace(/\.\w+$/, '').replace(/_/g, ' '), [a, ...r] = nom.split(' - ');
    await mete(id, f.slice(0, f.size, f.type || 'audio/mpeg')); recordar({ id, title: e.title || (r.length ? r.join(' - ') : nom), artist: e.artist || (r.length ? a : 'Tu música'), album: e.album || '', art: '', dur }); n++;
  }
  guardar(); return { n, mal, ids };
}
// Pone los MP3 del usuario en una lista: ocupan el sitio de la misma canción o, si no está, van al final (salvo con «soloCasan»).
export const llano = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// ¿Es el título del MP3 el de esta canción? Vale con texto de más («Álbum | Canción», «Canción - Hosted by…») o cortado con «...», pero no otra versión.
const OTRA = /\b(remix|rmx|live|directo|acoustic|acustico|acustica|instrumental|karaoke|slowed|sped|speed|nightcore|cover|edit|mix)\b/;
export function mismoTitulo(mp3, tema) {
  const a = llano(mp3), b = llano(tema); if (!a || !b) return 0; if (a === b) return 2;
  const corte = mp3.match(/^(.*?)\s*(?:\.{3,}|…)\s*$/); if (corte) { const c = llano(corte[1]); return c.length > 5 && b.startsWith(c) ? 1 : 0; }
  if (OTRA.test(a) && !OTRA.test(b)) return 0;
  return mp3.split(/\s+[-–—|]\s+/).some(x => llano(x) === b) ? 1 : 0;
}
export function ponEnLista(p, ids, pista, soloCasan) {
  let casan = 0;
  for (const id of ids) {
    if (p.tracks.includes(id)) continue;
    const m = pista(id), todo = ` ${llano(m.artist)} ${llano(m.title)} `;
    // Primero el título exacto; si no lo hay, el que encaje en parte.
    const casa = n => p.tracks.findIndex(x => { if (x.startsWith('mp:')) return false; const t = pista(x); return t && mismoTitulo(m.title, t.title) >= n && t.artist.split(/,|&/).some(a => llano(a) && todo.includes(` ${llano(a)} `)); });
    let i = casa(2); if (i < 0) i = casa(1);
    if (i < 0) { if (!soloCasan) p.tracks.push(id); } else { p.tracks[i] = id; casan++; }
  }
  guardar(); return casan;
}
