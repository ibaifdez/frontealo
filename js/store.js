// Datos del usuario: se guardan solo en este dispositivo (IndexedDB).
const DB = 'frontealo', KEY = 'estado';
const vacio = () => ({ v: 1, tracks: {}, likes: [], playlists: [], folders: [], albums: [], history: [],
  settings: { volume: 0.8, region: 'ES' }, queue: { items: [], idx: -1, shuffle: false, repeat: 'off' } });
export let S = vacio();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

let dbp;
const db = () => dbp ||= new Promise((ok, ko) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
const tx = async (modo, f) => { const d = await db(); return new Promise((ok, ko) => {
  const t = d.transaction('kv', modo), q = f(t.objectStore('kv'));
  t.oncomplete = () => ok(q.result); t.onerror = () => ko(t.error); }); };

const canal = 'BroadcastChannel' in self ? new BroadcastChannel('frontealo') : null;
export async function cargar() {
  const d = await tx('readonly', s => s.get(KEY));
  const b = vacio();
  if (d) S = { ...b, ...d, settings: { ...b.settings, ...d.settings }, queue: { ...b.queue, ...d.queue } };
  navigator.storage?.persist?.();
}
export const alCambiarFuera = f => { if (canal) canal.onmessage = async () => { const q = S.queue; await cargar(); S.queue = q; f(); }; };
let pend, falla = () => {};
export const alFallar = f => { falla = f; };
export async function guardarYa() {
  if (!pend) return; clearTimeout(pend); pend = null;
  try { await tx('readwrite', s => s.put(JSON.parse(JSON.stringify(S)), KEY)); canal?.postMessage(1); }
  catch (e) { falla(e); }
}
export const guardar = () => { clearTimeout(pend); pend = setTimeout(guardarYa, 300); };
addEventListener('pagehide', guardarYa);
document.addEventListener('visibilitychange', () => document.hidden && guardarYa());

// La clave de YouTube va aparte para que nunca acabe en una copia exportada.
export const clave = { get: () => localStorage.getItem('yt_key') || '', set: v => v ? localStorage.setItem('yt_key', v) : localStorage.removeItem('yt_key') };

export const recordar = t => { S.tracks[t.id] = { ...S.tracks[t.id], ...t }; return S.tracks[t.id]; };
export const pista = id => S.tracks[id];
export const pistas = ids => ids.map(pista).filter(Boolean);
export const gusta = id => S.likes.includes(id);
export function alternarGusta(t) {
  recordar(t);
  S.likes = gusta(t.id) ? S.likes.filter(x => x !== t.id) : [t.id, ...S.likes];
  guardar(); return gusta(t.id);
}
export const lista = id => S.playlists.find(p => p.id === id);
export function crearLista(name, folder = '') { const p = { id: uid(), name, desc: '', cover: '', folder, tracks: [], at: Date.now() }; S.playlists.unshift(p); guardar(); return p; }
export function meterEnLista(p, ts) { let n = 0; for (const t of ts) if (!p.tracks.includes(t.id)) { recordar(t); p.tracks.push(t.id); n++; } guardar(); return n; }

// ---- copia de seguridad
export function exportar() {
  const { queue, ...d } = S;
  return JSON.stringify({ app: 'frontealo', fecha: new Date().toISOString(), ...d });
}
const str = (x, n = 300) => typeof x === 'string' ? x.slice(0, n) : '';
const url = x => /^https:\/\//.test(x) ? str(x, 600) : '';
const ID = /^(yt:[\w-]{11}|ia:[^\s/]+\/.+)$/;
export function importar(texto) {
  const d = JSON.parse(texto);
  if (d?.app !== 'frontealo' || typeof d.tracks !== 'object') throw new Error('Ese archivo no es una copia de FRONTEALO');
  const arr = x => Array.isArray(x) ? x : [];
  for (const t of Object.values(d.tracks)) if (t && ID.test(t.id) && !S.tracks[t.id])
    S.tracks[t.id] = { id: t.id, title: str(t.title), artist: str(t.artist), artistId: str(t.artistId, 60), album: str(t.album), albumId: str(t.albumId, 200), art: url(t.art), dur: +t.dur || 0, license: url(t.license), tags: arr(t.tags).map(x => str(x, 40)).slice(0, 8), at: +t.at || 0 };
  const ids = x => arr(x).filter(i => S.tracks[i]);
  S.likes = [...new Set([...S.likes, ...ids(d.likes)])];
  for (const f of arr(d.folders)) if (f?.id && !S.folders.some(x => x.id === f.id)) S.folders.push({ id: str(f.id, 40), name: str(f.name, 80) });
  for (const p of arr(d.playlists)) {
    if (!p?.id) continue; const y = lista(p.id);
    if (y) y.tracks = [...new Set([...y.tracks, ...ids(p.tracks)])];
    else S.playlists.push({ id: str(p.id, 40), name: str(p.name, 100), desc: str(p.desc), folder: str(p.folder, 40), at: +p.at || 0, tracks: ids(p.tracks),
      cover: /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(p.cover) ? p.cover : '' });
  }
  for (const a of arr(d.albums)) if (a?.id && !S.albums.some(x => x.id === a.id)) S.albums.push({ id: str(a.id, 200), title: str(a.title), artist: str(a.artist), art: url(a.art) });
  const ya = new Set(S.history.map(h => h.id + h.at));
  for (const h of arr(d.history)) if (h && S.tracks[h.id] && +h.at && !ya.has(h.id + h.at)) S.history.push({ id: h.id, at: +h.at, s: +h.s || 0 });
  S.history.sort((a, b) => a.at - b.at);
  pend = 1; return guardarYa();
}
export async function borrarTodo() { S = vacio(); clave.set(''); localStorage.removeItem('cache'); pend = 1; await guardarYa(); }
