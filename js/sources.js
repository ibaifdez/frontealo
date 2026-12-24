import { S, clave, guardar } from './store.js';

// ---- caché de peticiones (la búsqueda de YouTube gasta cuota)
const cache = (() => { try { return JSON.parse(localStorage.getItem('cache')) || {}; } catch { return {}; } })();
async function conCache(k, horas, f) {
  const c = cache[k]; if (c && Date.now() - c.at < horas * 36e5) return c.v;
  const v = await f(); cache[k] = { at: Date.now(), v };
  const ks = Object.keys(cache).sort((a, b) => cache[b].at - cache[a].at);
  for (const x of ks.slice(60)) delete cache[x];
  try { localStorage.setItem('cache', JSON.stringify(cache)); } catch {}
  return v;
}
async function json(u) {
  let r; try { r = await fetch(u); } catch { throw new Error('No hay conexión con el servidor de música'); }
  const d = await r.json().catch(() => null);
  if (!r.ok) { const e = new Error(d?.error?.message || 'Error ' + r.status); e.motivo = d?.error?.errors?.[0]?.reason; e.status = r.status; throw e; }
  return d;
}

// ================= YouTube =================
const YT = 'https://www.googleapis.com/youtube/v3/';
export const hayClave = () => !!clave.get();
async function yt(ruta, p) {
  try { return await json(YT + ruta + '?' + new URLSearchParams({ ...p, key: clave.get() })); }
  catch (e) {
    if (/quota|rateLimit/i.test(e.motivo || '')) throw new Error('Has llegado al límite de búsquedas de YouTube por hoy. Se renueva cada día; mientras tanto puedes usar la música libre.');
    if (e.status === 400 || e.status === 403) throw new Error('YouTube ha rechazado la clave. Revísala en Ajustes. (' + e.message.replace(/<[^>]*>/g, '') + ')');
    throw e;
  }
}
const dec = s => new DOMParser().parseFromString(s || '', 'text/html').documentElement.textContent;
const iso = s => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const deVideo = v => ({ id: 'yt:' + v.id, title: dec(v.snippet.title), artist: dec(v.snippet.channelTitle).replace(/ - Topic$/, ''), artistId: v.snippet.channelId,
  art: (v.snippet.thumbnails.medium || v.snippet.thumbnails.default)?.url || '', dur: iso(v.contentDetails?.duration), at: Date.now() });
async function detalles(ids) {
  if (!ids.length) return [];
  const d = await yt('videos', { part: 'snippet,contentDetails,status', id: ids.slice(0, 50).join(',') });
  const m = new Map(d.items.filter(v => v.status?.embeddable !== false).map(v => [v.id, deVideo(v)]));
  return ids.map(i => m.get(i)).filter(Boolean);
}
export const ytBuscar = q => conCache('yb:' + q.toLowerCase(), 24, async () => {
  const d = await yt('search', { part: 'id', q, type: 'video', videoCategoryId: 10, videoEmbeddable: 'true', maxResults: 25, regionCode: S.settings.region });
  return detalles(d.items.map(i => i.id.videoId));
});
export const ytExitos = () => conCache('ye:' + S.settings.region, 12, async () => {
  const d = await yt('videos', { part: 'snippet,contentDetails,status', chart: 'mostPopular', videoCategoryId: 10, regionCode: S.settings.region, maxResults: 24 });
  return d.items.filter(v => v.status?.embeddable !== false).map(deVideo);
});
export const ytCanal = id => conCache('yc:' + id, 24, async () => {
  const d = await yt('playlistItems', { part: 'contentDetails', playlistId: 'UU' + id.slice(2), maxResults: 50 });
  return detalles(d.items.map(i => i.contentDetails.videoId));
});
export function ytEnlace(s) {
  const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(s); return m?.[1];
}
// Listas públicas de YouTube y YouTube Music. Las personales (mix, ver más tarde, me gusta) no se pueden leer desde fuera.
export function ytListaEnlace(s) { const m = /(?:youtube\.com|youtu\.be)\/\S*[?&]list=([\w-]+)/.exec(s); return m && !/^(RD|UL|WL|LL|LM)/.test(m[1]) ? m[1] : null; }
export const ytLista = id => conCache('yl:' + id, 1, async () => {
  const c = await yt('playlists', { part: 'snippet', id }), s = c.items?.[0]?.snippet; if (!s) throw new Error('No encuentro esa lista. Tiene que ser pública o tener el enlace compartido');
  const ids = []; let pageToken = '';
  do { const d = await yt('playlistItems', { part: 'contentDetails', playlistId: id, maxResults: 50, ...(pageToken && { pageToken }) }); ids.push(...d.items.map(i => i.contentDetails.videoId)); pageToken = d.nextPageToken; } while (pageToken && ids.length < 500);
  const un = [...new Set(ids)], ts = []; for (let i = 0; i < un.length; i += 50) ts.push(...await detalles(un.slice(i, i + 50)));
  return { name: dec(s.title).slice(0, 100), ts };
});
// Un enlace pegado funciona aunque no haya clave.
export async function ytPorId(v) {
  if (hayClave()) return detalles([v]);
  const d = await json('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + v)).catch(() => { throw new Error('No encuentro ese vídeo o no permite reproducirse fuera de YouTube'); });
  return [{ id: 'yt:' + v, title: d.title, artist: d.author_name.replace(/ - Topic$/, ''), artistId: '', art: `https://i.ytimg.com/vi/${v}/mqdefault.jpg`, dur: 0, at: Date.now() }];
}
// Los datos de YouTube se refrescan cada 30 días.
export async function refrescarYT() {
  if (!hayClave()) return;
  const viejos = Object.values(S.tracks).filter(t => t.id.startsWith('yt:') && Date.now() - (t.at || 0) > 30 * 864e5).slice(0, 50);
  if (!viejos.length) return;
  for (const n of await detalles(viejos.map(t => t.id.slice(3)))) { const t = Object.assign(S.tracks[n.id], n); if (t.port) t.art = t.port; }
  guardar();
}

// ================= Música libre (Internet Archive, Creative Commons) =================
const IA = 'https://archive.org/';
const uno = x => Array.isArray(x) ? x[0] : x || '';
export const iaArte = id => IA + 'services/img/' + encodeURIComponent(id);
const limpia = q => q.replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s-+|-+\s|'/g, ' ').replace(/\b(AND|OR|NOT|TO)\b/g, x => x.toLowerCase()).trim();
async function iaConsulta(q, rows = 24, page = 1) {
  const p = new URLSearchParams({ q: `collection:netlabels AND mediatype:audio AND licenseurl:*creativecommons* AND ${q}`, rows, page, output: 'json' });
  for (const f of ['identifier', 'title', 'creator', 'licenseurl']) p.append('fl[]', f);
  p.append('sort[]', 'downloads desc');
  const d = await json(IA + 'advancedsearch.php?' + p);
  if (!d.response) throw new Error('El catálogo libre no ha entendido la búsqueda');
  return d.response.docs.map(x => ({ id: x.identifier, title: uno(x.title) || x.identifier, artist: uno(x.creator) || 'Varios artistas', art: iaArte(x.identifier) }));
}
export const iaBuscar = q => { const l = limpia(q); return l ? conCache('ib:' + l.toLowerCase(), 48, () => iaConsulta(`(title:(${l}) OR creator:(${l}) OR subject:(${l}))`, 30)) : []; };
export const iaGenero = (g, page = 1) => conCache(`ig:${g}:${page}`, 72, () => iaConsulta(`subject:"${limpia(g)}"`, 24, page));
export const iaArtista = a => conCache('ia:' + a, 72, () => iaConsulta(`creator:"${a.replace(/["\\]/g, ' ')}"`, 50));

const seg = l => { if (!l) return 0; const p = String(l).split(':').map(Number); return Math.round(p.reduce((a, b) => a * 60 + b, 0)) || 0; };
const memo = new Map();
export async function iaAlbum(id) {
  if (memo.has(id)) return memo.get(id);
  const d = await json(IA + 'metadata/' + encodeURIComponent(id));
  if (!d.files) throw new Error('Este disco ya no está disponible');
  const m = d.metadata, artist = uno(m.creator) || 'Varios artistas', lic = uno(m.licenseurl).replace(/^http:/, 'https:');
  let fs = d.files.filter(f => /\.mp3$/i.test(f.name) && f.private !== 'true');
  const buenos = fs.filter(f => !/_(64kb|vbr)\.mp3$/i.test(f.name)); if (buenos.length) fs = buenos;
  const tags = [m.subject].flat().filter(Boolean).flatMap(s => s.split(/[;,]/)).map(s => s.trim().toLowerCase()).filter(s => s && s.length < 30).slice(0, 8);
  const num = f => parseInt(f.track) || 0;
  fs.sort((a, b) => num(a) - num(b) || a.name.localeCompare(b.name, undefined, { numeric: true }));
  const a = { id, title: uno(m.title) || id, artist, art: iaArte(id), license: lic, year: (uno(m.date) || uno(m.year)).slice(0, 4), tags,
    tracks: fs.map(f => ({ id: `ia:${id}/${f.name}`, title: f.title || f.name.replace(/^.*\//, '').replace(/\.mp3$/i, '').replace(/_/g, ' '), artist: f.artist || uno(f.creator) || artist, album: uno(m.title) || id, albumId: id, art: iaArte(id), dur: seg(f.length), license: lic, tags })) };
  memo.set(id, a); return a;
}
export const iaAudio = t => { const r = t.id.slice(3), i = r.indexOf('/'); return IA + 'download/' + encodeURIComponent(r.slice(0, i)) + '/' + r.slice(i + 1).split('/').map(encodeURIComponent).join('/'); };
export const GENEROS = [['electronic', 'Electrónica'], ['ambient', 'Ambient'], ['hip hop', 'Hip hop'], ['rock', 'Rock'], ['techno', 'Techno'], ['house', 'House'], ['jazz', 'Jazz'], ['chillout', 'Chill'], ['folk', 'Folk'], ['pop', 'Pop'], ['dub', 'Dub'], ['punk', 'Punk'], ['metal', 'Metal'], ['experimental', 'Experimental']];
