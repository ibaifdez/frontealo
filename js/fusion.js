// Fusión a tres bandas: base = lo último sincronizado, l = este dispositivo, r = la nube.
// Así se conservan los cambios de ambos lados y lo borrado no reaparece.
export const canon = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
const igual = (a, b) => canon(a) === canon(b);
export function conj(b = [], l = [], r = []) {
  const B = new Set(b), L = new Set(l), R = new Set(r), vale = x => (L.has(x) && R.has(x)) || !B.has(x);
  const [uno, otro] = igual(l, b) ? [r, l] : [l, r];
  return [...new Set([...uno, ...otro])].filter(vale);
}
const mapa = (xs, k) => new Map((xs || []).map(x => [k(x), x]));
function objs(b, l, r, k, une) {
  const B = mapa(b, k), L = mapa(l, k), R = mapa(r, k);
  return conj([...B.keys()], [...L.keys()], [...R.keys()]).map(i => { const x = L.get(i), y = R.get(i); return !x ? y : !y ? x : Object.assign(x, une(B.get(i), x, y)); });
}
const campos = (b, l, r) => { const o = {}; for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) o[k] = b && !igual(l[k], b[k]) ? l[k] : (k in r ? r[k] : l[k]); return o; };
const id = x => x.id;
export const datosDe = s => ({ v: 1, tracks: s.tracks, likes: s.likes, playlists: s.playlists, folders: s.folders, albums: s.albums, history: s.history, region: s.settings.region });
export function fusionar(b, l, r, extra = []) {
  b ||= {};
  const o = { v: 1, likes: conj(b.likes, l.likes, r.likes), folders: objs(b.folders, l.folders, r.folders, id, campos), albums: objs(b.albums, l.albums, r.albums, id, campos),
    playlists: objs(b.playlists, l.playlists, r.playlists, id, (x, y, z) => ({ ...campos(x, y, z), tracks: conj(x?.tracks, y.tracks, z.tracks) })),
    history: objs(b.history, l.history, r.history, h => h.id + '|' + h.at, (x, y, z) => ({ s: Math.max(y.s, z.s) })).sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1)),
    region: b.region && l.region !== b.region ? l.region : r.region || l.region, tracks: {} };
  // Solo se guardan las canciones que se usan en algún sitio.
  for (const i of new Set([...o.likes, ...o.playlists.flatMap(p => p.tracks), ...o.history.map(id), ...extra])) {
    const x = l.tracks[i], y = r.tracks?.[i]; if (x || y) o.tracks[i] = x && y ? campos(b.tracks?.[i], x, y) : x || y;
  }
  return o;
}
