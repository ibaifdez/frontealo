// Portadas reales y novedades de tus artistas, con los datos públicos de Deezer. Solo se le envían títulos y artistas; de allí no sale ningún audio.
import { S, lista, pista, pistas, guardar } from './store.js';
import { cancion } from './importar.js';
import { mismoTitulo, llano, ponEnLista, descargada } from './descargas.js';
export const NOVEDADES = 'novedades';
const DIA = 864e5, espera = ms => new Promise(r => setTimeout(r, ms));

// Deezer responde con código, así que se carga en un marco aislado: no puede ver ni la clave ni los datos de la app.
const DENTRO = `<script>onmessage=e=>{const{n,u}=e.data,s=document.createElement('script');self['c'+n]=d=>{parent.postMessage({n,d},'*');s.remove();delete self['c'+n]};s.onerror=()=>{parent.postMessage({n},'*');s.remove()};s.src=u+'&output=jsonp&callback=c'+n;document.head.append(s)}<\/script>`;
let marco, num = 0, turno = Promise.resolve(); const esperan = new Map();
addEventListener('message', ev => { if (marco && ev.source === marco.contentWindow && esperan.has(ev.data?.n)) { esperan.get(ev.data.n)(ev.data.d); esperan.delete(ev.data.n); } });
const abre = () => marco?.lista || (marco = document.createElement('iframe'), marco.hidden = true, marco.title = 'Catálogo', marco.setAttribute('sandbox', 'allow-scripts'), marco.srcdoc = DENTRO,
  marco.lista = new Promise(ok => { marco.onload = ok; }), document.body.append(marco), marco.lista);
async function una(ruta, p) {
  await abre(); await espera(120); // Deezer admite 50 consultas cada 5 segundos
  const n = ++num, d = await new Promise(ok => { esperan.set(n, ok); setTimeout(() => { esperan.delete(n); ok(); }, 12000); marco.contentWindow.postMessage({ n, u: 'https://api.deezer.com/' + ruta + '?' + new URLSearchParams(p) }, '*'); });
  if (!d || d.error) throw new Error('Sin respuesta del catálogo'); return d;
}
const pide = (ruta, p = {}) => { const r = turno.then(() => una(ruta, p)); turno = r.catch(() => {}); return r; };

// ---- portadas
const nombres = a => (a || '').split(/,|&/).map(x => x.trim()).filter(Boolean);
export function elige(t, ds) {
  const todo = ` ${llano(t.artist)} ${llano(t.title.replace(/[()[\]]/g, ' '))} `;
  let mejor = null, max = 0;
  for (const d of ds) {
    const a = llano(d.artist?.name); if (!a || !todo.includes(` ${a} `) || !d.album?.cover_medium) continue;
    const n = Math.max(mismoTitulo(t.title, d.title), mismoTitulo(d.title, t.title)); if (!n) continue;
    const p = n + (t.dur && Math.abs(t.dur - d.duration) < 8 ? .5 : 0); if (p > max) { max = p; mejor = d; }
  }
  return mejor;
}
async function busca(t) {
  const tit = t.title.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\.{3,}|…/g, ' ').replace(/[|"]/g, ' ').replace(/\s+/g, ' ').trim(), a = nombres(t.artist)[0] || '';
  const d = elige(t, (await pide('search', { q: `${a} ${tit}`.slice(0, 150), limit: 15 })).data || []); if (d) return d;
  // Con texto de más («Álbum | Canción») se prueba por trozos.
  for (const x of tit.split(/\s+-\s+/).length > 1 ? tit.split(/\s+-\s+/) : []) { const y = elige(t, (await pide('search', { q: `${a} ${x}`.slice(0, 150), limit: 15 })).data || []); if (y) return y; }
  // En YouTube el canal puede no ser el artista («BeatCloud · La Pantera - ONDE MI»): se busca solo por el título.
  return t.id.startsWith('yt:') ? elige(t, (await pide('search', { q: tit.slice(0, 150), limit: 15 })).data || []) : null;
}
const faltan = () => {
  const ids = [S.queue.items[S.queue.idx]?.id, ...S.playlists.flatMap(p => p.tracks), ...S.likes, ...S.queue.items.map(x => x.id), ...S.history.slice(-100).map(h => h.id)];
  return pistas([...new Set(ids)]).filter(t => !t.id.startsWith('ia:') && !t.port && Date.now() - (t.sinp || 0) > 3 * DIA);
};
let ocupada = false;
// Busca las portadas que falten y avisa de cada una. Si no hay conexión, lo deja para la próxima.
export async function portadas(avisa) {
  if (ocupada || !navigator.onLine) return; ocupada = true; let n = 0;
  try {
    for (const { id } of faltan()) {
      if (document.hidden) break; const t = pista(id); if (!t) continue; const d = await busca(t), x = pista(id); if (!x) continue;
      if (d) { x.port = x.art = d.album.cover_medium; x.dz = d.artist.id; x.dal = d.album.id; if (!x.album) x.album = d.album.title || ''; avisa(x); n++; } else x.sinp = Date.now();
      guardar(true);
    }
  } catch { /* se reintenta después */ } finally { ocupada = false; if (n) guardar(); }
}

// ---- canciones parecidas (la varita y la cola que sigue sola)
export async function parecidas(t, fuera = [], n = 15) {
  if (!navigator.onLine) throw new Error('Sin conexión no puedo buscar canciones parecidas');
  let a = t.dz;
  if (!a) { const d = await busca(t); if (!d) throw new Error('No encuentro canciones parecidas a esta'); a = d.artist.id; const x = pista(t.id); if (x) { x.dz = a; if (!x.port) { x.port = x.art = d.album.cover_medium; x.dal = d.album.id; } } }
  const ds = (await pide(`artist/${a}/radio`, { limit: 40 })).data || [], cuantas = {}, ids = [], ya = [t, ...fuera].map(x => ` ${llano(x.artist)} ${llano(x.title)} `);
  for (const d of ds) {
    const k = d.artist?.id; if (ids.length >= n || (cuantas[k] || 0) >= 3) continue;
    if (ya.some(x => x.includes(` ${llano(d.artist.name)} `) && x.includes(` ${llano(d.title_short || d.title)} `))) continue;
    const id = cancion(d.title, d.artist.name, d.album?.title, d.duration), x = pista(id); if (!x || ids.includes(id)) continue;
    if (!x.port && d.album?.cover_medium) { x.port = x.art = d.album.cover_medium; x.dz = k; x.dal = d.album.id; }
    cuantas[k] = (cuantas[k] || 0) + 1; ids.push(id);
  }
  if (!ids.length) throw new Error('No encuentro canciones parecidas a esta');
  const q = { tracks: ids }; ponEnLista(q, Object.keys(S.tracks).filter(i => i.startsWith('mp:') && descargada(i)), pista, true);
  return pistas(q.tracks);
}

// ---- novedades
let mirando = false;
export async function novedades() {
  const at = +localStorage.getItem('nov:at') || 0; if (mirando || !navigator.onLine || document.hidden || Date.now() - at < 18e5) return null;
  const ya = lista(NOVEDADES); if (!ya && localStorage.getItem('lista:' + NOVEDADES)) return null; // la borró: no vuelve
  const veces = {}, mios = new Set(); for (const t of pistas([...S.playlists.filter(p => p.id !== NOVEDADES).flatMap(p => p.tracks), ...S.likes])) if (t.dz) { veces[t.dz] = (veces[t.dz] || 0) + 1; mios.add(t.dal); }
  const art = Object.keys(veces).sort((a, b) => veces[b] - veces[a]).slice(0, 30); if (!art.length) return null;
  mirando = true;
  try {
    const hoy = new Date().toISOString().slice(0, 10), desde = new Date(Date.now() - 60 * DIA).toISOString().slice(0, 10), discos = new Map();
    // El catálogo mezcla artistas que se llaman igual. Vale un disco si su género es de los que más escucha, o si ya tiene algo de ese artista en ese género.
    const todos = new Map(), cuenta = {}; for (const a of art) todos.set(a, (await pide(`artist/${a}/albums`, { limit: 100 })).data || []);
    const suyos = [...new Map([...todos.values()].flat().filter(x => mios.has(x.id) && x.genre_id > 0).map(x => [x.id, x])).values()]; for (const x of suyos) cuenta[x.genre_id] = (cuenta[x.genre_id] || 0) + 1;
    for (const xs of todos.values()) {
      const de = new Set(xs.filter(x => mios.has(x.id)).map(x => x.genre_id));
      for (const x of xs) if (x.release_date >= desde && x.release_date <= hoy && x.genre_id > 0 && (de.has(x.genre_id) || cuenta[x.genre_id] >= suyos.length * .15)) discos.set(x.id, x);
    }
    const orden = [...discos.values()].sort((a, b) => b.release_date.localeCompare(a.release_date)).slice(0, 30); if (!orden.length) return null;
    const ids = [], vistos = new Set(); let memo = {}; try { memo = JSON.parse(localStorage.getItem('nov:discos')) || {}; } catch {}
    const nuevo = {};
    for (const x of orden) {
      let ts = memo[x.id]; if (!ts?.every(i => pista(i))) {
        const d = await pide('album/' + x.id);
        ts = (d.tracks?.data || []).slice(0, 6).map(s => { const id = cancion(s.title, [...new Set([d.artist.name, s.artist.name, ...(d.tracks.data.length === 1 ? (d.contributors || []).map(c => c.name) : [])])].join(', '), d.title, s.duration), t = pista(id); if (t && !t.port) { t.port = t.art = x.cover_medium; t.dz = d.artist.id; t.dal = x.id; } return id; }).filter(Boolean);
      }
      nuevo[x.id] = ts; for (const i of ts) { const k = llano(pista(i).title) + '|' + pista(i).dz; if (!vistos.has(k)) { vistos.add(k); ids.push(i); } }
    }
    const p = lista(NOVEDADES) || (S.playlists.push({ id: NOVEDADES, name: 'Novedades', desc: 'Lo último de tus artistas · se renueva sola', cover: '', folder: '', tracks: [], at: Date.now() }), lista(NOVEDADES));
    const antes = new Set(p.tracks.flatMap(i => [i, pista(i)?.im])), q = { tracks: ids.slice(0, 60) };
    ponEnLista(q, Object.keys(S.tracks).filter(i => i.startsWith('mp:') && descargada(i)), pista, true);
    const mas = antes.size ? q.tracks.filter(i => !antes.has(i) && !antes.has(pista(i)?.im)).length : q.tracks.length, cambia = q.tracks.join() !== p.tracks.join();
    p.tracks = q.tracks; localStorage.setItem('nov:discos', JSON.stringify(nuevo)); localStorage.setItem('lista:' + NOVEDADES, '1'); localStorage.setItem('nov:at', Date.now()); guardar(!cambia);
    return cambia ? mas : null;
  } catch { return null; } finally { mirando = false; }
}
