// Importa las listas y los me gusta del archivo que Spotify entrega a cada usuario con sus datos.
// Solo trae nombres: cada canción se busca en YouTube la primera vez que se reproduce.
import { S, uid, guardar, guardarYa } from './store.js';
import { ytBuscar, hayClave } from './sources.js';
const txt = x => typeof x === 'string' ? x.trim().slice(0, 300) : '';
const clave = s => { let a = 5381, b = 52711; for (const c of s.toLowerCase()) { const n = c.codePointAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 31 ^ n) >>> 0; } return a.toString(36) + b.toString(36); };
export function cancion(title, artist, album, dur = 0) {
  title = txt(title); artist = txt(artist); if (!title) return null;
  const id = 'im:' + clave(title + '|' + artist);
  // Si ya se encontró antes, se aprovecha.
  const ya = Object.values(S.tracks).find(t => t.im === id); if (ya) return ya.id;
  S.tracks[id] ||= { id, title, artist, album: txt(album), art: '', dur }; return id;
}
export async function importarListas(archivos) {
  let listas = 0, gustas = 0, vale = false;
  for (const f of archivos) {
    let d; try { d = JSON.parse(await f.text()); } catch { continue; }
    if (Array.isArray(d?.playlists)) for (const p of d.playlists) {
      if (!p || !Array.isArray(p.items)) continue; vale = true;
      const ids = [...new Set(p.items.map(i => i?.track && cancion(i.track.trackName, i.track.artistName, i.track.albumName)).filter(Boolean))]; if (!ids.length) continue;
      const name = txt(p.name).slice(0, 100) || 'Lista importada', y = S.playlists.find(x => x.importada && x.name === name);
      if (y) y.tracks = [...new Set([...y.tracks, ...ids])]; else S.playlists.push({ id: uid(), name, desc: txt(p.description), cover: '', folder: '', tracks: ids, at: Date.now(), importada: true });
      listas++;
    }
    if (Array.isArray(d?.tracks)) { vale = true; const ids = d.tracks.map(t => cancion(t?.track, t?.artist, t?.album)).filter(i => i && !S.likes.includes(i)); S.likes = [...new Set([...S.likes, ...ids])]; gustas += ids.length; }
  }
  if (!vale) throw new Error('No encuentro listas ahí. Elige los archivos Playlist1.json y YourLibrary.json');
  guardar(); await guardarYa(); return { listas, gustas };
}
// Cambia la canción importada por su vídeo de YouTube en todas partes.
export async function resolver(t) {
  if (!hayClave()) throw new Error('Para escuchar canciones importadas necesitas tu clave de YouTube (Ajustes)');
  const r = (await ytBuscar(`${t.artist} ${t.title}`))[0]; if (!r) throw new Error('No encuentro esta canción en YouTube');
  const cambia = a => [...new Set(a.map(i => i === t.id ? r.id : i))];
  S.tracks[r.id] = { ...S.tracks[r.id], ...r, im: t.id, ...(t.port && { port: t.port, art: t.port, dz: t.dz }) };
  S.likes = cambia(S.likes); for (const p of S.playlists) if (p.tracks.includes(t.id)) p.tracks = cambia(p.tracks);
  for (const x of S.queue.items) if (x.id === t.id) x.id = r.id;
  delete S.tracks[t.id]; guardar(); return S.tracks[r.id];
}
