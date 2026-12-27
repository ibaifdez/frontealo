import { ponLista } from './listas.js'; import { encuadra } from './encuadre.js'; import { portadas, novedades, parecidas } from './catalogo.js';
import * as D from './store.js'; import * as F from './sources.js'; import * as R from './player.js'; import * as C from './cuenta.js'; import { importarListas, resolver } from './importar.js'; import * as X from './descargas.js'; import * as G from './drive.js'; import { descarga } from './bajador.js';
const { P } = R, $ = s => document.querySelector(s), view = $('#view');
const S = new Proxy({}, { get: (_, k) => D.S[k], set: (_, k, v) => { D.S[k] = v; return true; } });
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const enc = encodeURIComponent;
const hms = s => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, 0) : m) + ':' + String(s % 60).padStart(2, 0); };
const largo = s => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + m % 60 + ' min'; };
const nC = n => n + (n === 1 ? ' canción' : ' canciones');
const I = { inicio: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>', biblio: '<path d="M4 4v16M9 4v16M14 5l5 15"/>', onda: '<path d="M4 10v4M8 7v10M12 3v18M16 8v8M20 10v4"/>', ajustes: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>',
  play: '<path class="lleno" d="M7 4.500v15l12-7.500z"/>', pausa: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', sig: '<path class="lleno" d="M5 5v14l10-7z"/><path d="M19 5v14"/>', ant: '<path class="lleno" d="M19 5v14L9 12z"/><path d="M5 5v14"/>',
  cor: '<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0112 7a4.200 4.200 0 018 2.200C20 15 12 20 12 20z"/>', corl: '<path class="lleno" d="M12 20S4 15 4 9.200A4.200 4.200 0 0112 7a4.200 4.200 0 018 2.200C20 15 12 20 12 20z"/>', mas: '<path d="M12 5v14M5 12h14"/>', pts: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>',
  alea: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>', rep: '<path d="M4 11V9a3 3 0 013-3h12M16 3l3 3-3 3M20 13v2a3 3 0 01-3 3H5M8 21l-3-3 3-3"/>', luna: '<path d="M19 14.500A8 8 0 019.500 5 8 8 0 1019 14.500z"/>', vol: '<path d="M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 010 6"/>', mudo: '<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>',
  baja: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>', hecho: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  fila: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', vara: '<path d="M4 20L14 10M16 3v4M14 5h4M20 10v3M18.500 11.500h3M7 4v3M5.500 5.500h3"/>', aire: '<path d="M7 17H4V5h16v12h-3"/><path class="lleno" d="M12 15l5 6H7z"/>', letra: '<path d="M4 5h16v11h-8l-4 4v-4H4zM8 9h8M8 12h5"/>',
  pip: '<path d="M21 11V5H3v14h7"/><path class="lleno" d="M13 14h8v6h-8z"/>',
  arr: '<path d="M6 15l6-6 6 6"/>', aba: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', carp: '<path d="M3 6h6l2 3h10v10H3z"/>', disco: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const bi = (act, n, txt, on, x = '') => `<button class="ic ${on ? 'on' : ''}" data-act="${act}" title="${e(txt)}" aria-label="${e(txt)}" ${on == null ? '' : `aria-pressed="${!!on}"`} ${x}>${ic(n)}</button>`;
let trayendo = false, mirado = 0, tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('ve'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('ve'), 3200); };

// ---------- piezas
let ctxs = [], cartas = [];
const img = (u, c = '') => u ? `<img class="${c}" src="${e(u)}" alt="" loading="lazy">` : `<div class="${c} mos">${ic('disco')}</div>`;
const enlaceArt = t => t.artistId ? `#/canal/${enc(t.artistId)}/${enc(t.artist)}` : t.id.startsWith('ia:') ? `#/artista/${enc(t.artist)}` : '';
const bajando = new Set();
function botonBaja(t) {
  if (!t.id.startsWith('ia:')) return ''; const ya = X.descargada(t.id), b = bajando.has(t.id);
  return bi('bajafila', ya ? 'hecho' : 'baja', b ? 'Descargando' : ya ? 'Descargada. Quitar descarga' : 'Descargar').replace('class="ic', `class="bj ${ya ? 'ya' : ''} ${b ? 'carga' : ''} ic`);
}
// Botón grande de la pantalla de la canción.
function bajaGrande() {
  const t = R.actual(), c = $('#bajar'), f = t?.id.slice(0, 2); if (!t || f === 'im') return c.innerHTML = '';
  const ya = X.descargada(t.id), b = bajando.has(t.id);
  c.innerHTML = f === 'yt' ? `<button class="btn" data-act="musicactual">${R.esIOS ? ic('sig') + 'Seguir con el móvil bloqueado' : ic('baja') + 'Descargar en YouTube Music'}</button>` : `<button class="btn ${ya ? 'ya' : 'pri'}" data-act="bajaactual" ${b ? 'disabled' : ''}>${ic(ya ? 'hecho' : 'baja')}${b ? 'Descargando…' : ya ? 'Descargada' : 'Descargar canción'}</button>`;
}
function pintaBaja(t) { bajaGrande(); document.querySelectorAll('#view .t').forEach(l => { if (l.dataset.id === t.id) { const x = l.querySelector('.bj'); if (x) x.outerHTML = botonBaja(t); } }); }
function pideBajar(t) {
  if (bajando.has(t.id)) return toast('Ya se está descargando');
  dialogo('¿Quieres descargar esta canción?', `<p class="mu">«${e(t.title)}» se guardará en este dispositivo, en Biblioteca, carpeta «Descargadas».</p>`, 'Descargar', async () => {
    bajando.add(t.id); pintaBaja(t); toast('Descargando…'); let m;
    try { await X.descargar(t); m = 'Descargada: ' + t.title; } catch (x) { m = x.message; }
    bajando.delete(t.id); pintaBaja(t); toast(m); if (/^#\/(descargadas|biblioteca)/.test(location.hash) && !dlg.open) repinta();
  });
}
function pideQuitar(t) {
  const mio = t.id.startsWith('mp:');
  confirma(mio ? '¿Borrar este MP3?' : '¿Quitar la descarga?', mio ? 'Se borrará de FRONTEALO y de tus listas. El archivo original no se toca.' : 'Podrás seguir escuchándola con conexión.', mio ? 'Borrar' : 'Quitar', async () => { await X.quitar(t.id); bajaGrande(); repinta(); });
}
function filas(ts, x = {}) {
  const c = ctxs.push({ ts, ...x }) - 1;
  return `<ul class="lista">${ts.map((t, i) => { const a = enlaceArt(t); return `<li class="t" data-id="${e(t.id)}" data-c="${c}" data-i="${i}">
<button class="pt" data-act="tocar" aria-label="Reproducir ${e(t.title)}"><img src="${e(t.art || 'icons/marca.png')}" alt="" loading="lazy">${ic('play')}</button>
<div class="tx"><b title="${e(t.title)}">${e(t.title)}</b><span>${a ? `<a href="${e(a)}">${e(t.artist)}</a>` : e(t.artist)}</span></div>
<span class="fu">${X.descargada(t.id) && t.id.startsWith('ia:') ? 'Descargada' : { yt: 'YouTube', ia: 'Libre', mp: 'Tu MP3' }[t.id.slice(0, 2)] || 'Importada'}</span><time>${t.dur ? hms(t.dur) : ''}</time>
<span class="fila" style="gap:0;flex-wrap:nowrap">${botonBaja(t)}${bi('gusta', D.gusta(t.id) ? 'corl' : 'cor', 'Me gusta', D.gusta(t.id))}${bi('menu', 'pts', 'Más opciones')}</span></li>`; }).join('')}</ul>`;
}
const carta = c => { const k = cartas.push(c) - 1; const cu = `<div class="pw">${img(c.art, 'port')}`; const pl = `<button class="play" data-act="cartaplay" data-k="${k}" aria-label="Reproducir ${e(c.title)}">${ic('play')}</button>`;
  return `<div class="card">${c.href ? `<a href="${e(c.href)}">${cu}</div><b>${e(c.title)}</b><span>${e(c.sub)}</span></a>` : `<button class="abre" data-act="cartaplay" data-k="${k}">${cu}</div><b>${e(c.title)}</b><span>${e(c.sub)}</span></button>`}${c.play ? pl.replace('class="play"', 'class="play" style="bottom:52px;top:auto"') : ''}</div>`; };
const deAlbum = a => ({ art: a.art, title: a.title, sub: a.artist, href: '#/disco/' + enc(a.id), play: async () => (await F.iaAlbum(a.id)).tracks });
const deLista = p => ({ art: p.cover || D.pistas(p.tracks)[0]?.art, title: p.name, sub: nC(p.tracks.length), href: '#/lista/' + p.id, play: () => D.pistas(p.tracks) });
const tira = cs => `<div class="tira">${cs.map(carta).join('')}</div>${cs.length > 6 ? '<button class="btn vermas" data-act="vermas">Mostrar más</button>' : ''}`, rejilla = cs => `<div class="grid">${cs.map(carta).join('')}</div>`;
const vacio = (t, p, b = '') => `<div class="vacio"><b>${t}</b><p>${p}</p>${b}</div>`;
const CARGA = '<div class="cargando" role="status" aria-label="Cargando"></div>';
const avisoClave = () => vacio('Falta tu clave de YouTube', 'Es gratuita y solo se configura una vez. Mientras tanto puedes pegar enlaces de YouTube en el buscador y escuchar la música libre.', '<a class="btn pri" href="#/ajustes" style="display:inline-block">Configurar clave</a>');
const mal = x => `<div class="aviso"><b>No se ha podido cargar</b><p>${e(x.message)}</p><button class="btn" data-act="recargar">Reintentar</button></div>`;
let turno = 0;
// Rellena un hueco cuando llegan los datos, si seguimos en la misma pantalla.
async function hueco(id, f) { const mio = turno; let h; try { h = await f(); } catch (x) { h = mal(x); } if (mio === turno && $('#' + id)) { $('#' + id).innerHTML = h; marcar(); } }

// ---------- gustos y recomendaciones
function gustos() {
  const p = {}, art = {}, tag = {}, ahora = Date.now();
  for (const h of S.history) p[h.id] = (p[h.id] || 0) + Math.pow(.5, (ahora - h.at) / (30 * 864e5));
  for (const id of S.likes) p[id] = (p[id] || 0) + 3;
  for (const l of S.playlists) for (const id of l.tracks) p[id] = (p[id] || 0) + 1;
  for (const [id, v] of Object.entries(p)) { const t = D.pista(id); if (!t) continue; const k = t.id.slice(0, 2) + '|' + t.artist; (art[k] ||= { v: 0, t }).v += v; for (const g of t.tags || []) tag[g] = (tag[g] || 0) + v; }
  return { p, art: Object.values(art).sort((a, b) => b.v - a.v), tag: Object.entries(tag).sort((a, b) => b[1] - a[1]).map(x => x[0]) };
}
function mezclaMia() {
  const { p } = gustos(); return D.pistas(Object.keys(p)).map(t => [t, Math.random() ** (1 / (p[t.id] + .1))]).sort((a, b) => b[1] - a[1]).slice(0, 40).map(x => x[0]);
}
const recientes = n => D.pistas([...new Set(S.history.map(h => h.id).reverse())].slice(0, n));

// ---------- pantallas
const V = {};
V[''] = () => {
  const h = new Date().getHours(), rec = recientes(12), g = gustos(), n = Object.keys(g.p).length;
  const yt = g.art.find(a => a.t.artistId), ia = g.art.find(a => a.t.id.startsWith('ia:')), dia = Math.floor(Date.now() / 864e5);
  const gen = F.GENEROS.find(([k]) => g.tag.includes(k)) || F.GENEROS[dia % F.GENEROS.length], gen2 = F.GENEROS[(F.GENEROS.indexOf(gen) + 1 + dia % 5) % F.GENEROS.length];
  view.innerHTML = `<h1>${h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'}</h1>
${n >= 5 ? `<h2>Hecho para ti</h2>${tira([{ title: 'Tu mezcla', sub: 'Lo que más te gusta, barajado', play: mezclaMia }, ...(S.likes.length ? [{ title: 'Me gusta', sub: nC(S.likes.length), href: '#/megusta', play: () => D.pistas(S.likes) }] : []), ...S.playlists.slice(0, 6).map(deLista)])}` : ''}
${rec.length ? `<h2>Seguir escuchando</h2>${tira(rec.map((t, i) => ({ art: t.art, title: t.title, sub: t.artist, play: () => rec, i })))}` : ''}
${yt && F.hayClave() ? `<h2>Más de ${e(yt.t.artist)}</h2><div id="h1">${CARGA}</div>` : ''}
${ia ? `<h2>Porque escuchas ${e(ia.t.artist)}</h2><div id="h2">${CARGA}</div>` : ''}
<h2>Éxitos en YouTube</h2><div id="h3">${F.hayClave() ? CARGA : avisoClave()}</div>
<h2>${gen[1]} libre <a class="peq mu" href="#/genero/${enc(gen[0])}">Ver más</a></h2><div id="h4">${CARGA}</div>
<h2>${gen2[1]} libre <a class="peq mu" href="#/genero/${enc(gen2[0])}">Ver más</a></h2><div id="h5">${CARGA}</div>`;
  const deTs = ts => tira(ts.map((t, i) => ({ art: t.art, title: t.title, sub: t.artist, play: () => ts, i })));
  if (yt && F.hayClave()) hueco('h1', async () => deTs((await F.ytCanal(yt.t.artistId)).slice(0, 15)));
  if (ia) hueco('h2', async () => { const tg = ia.t.tags?.[0]; const as = tg ? await F.iaGenero(tg) : await F.iaArtista(ia.t.artist); return as.length ? tira(as.slice(0, 15).map(deAlbum)) : '<p class="mu">Todavía no hay nada parecido.</p>'; });
  if (F.hayClave()) hueco('h3', async () => deTs(await F.ytExitos()));
  hueco('h4', async () => tira((await F.iaGenero(gen[0])).slice(0, 15).map(deAlbum))); hueco('h5', async () => tira((await F.iaGenero(gen2[0])).slice(0, 15).map(deAlbum)));
};
let fuente = 'yt';
V.buscar = q => {
  view.innerHTML = `<h1>Buscar</h1><form class="busca" data-form="buscar"><input type="search" id="q" name="q" value="${e(q)}" placeholder="Canción, artista o enlace" aria-label="Buscar música" autocomplete="off"><button class="btn pri">Buscar</button></form>
<div class="tabs">${[['yt', 'YouTube'], ['ia', 'Música libre'], ['mia', 'Mi biblioteca']].map(([k, n]) => `<button data-act="fuente" data-f="${k}" aria-pressed="${fuente === k}">${n}</button>`).join('')}</div><div id="res" style="margin-top:18px"></div>`;
  if (!q) { $('#res').innerHTML = `${fuente === 'yt' && !F.hayClave() ? avisoClave() : ''}<h2>Géneros de música libre</h2><div class="fila">${F.GENEROS.map(([k, n]) => `<a class="chip" href="#/genero/${enc(k)}">${n}</a>`).join('')}</div>`; if (matchMedia('(hover:hover)').matches) $('#q').focus(); return; }
  $('#res').innerHTML = CARGA; const nada = vacio('Sin resultados', 'Prueba con menos palabras o cambia de fuente.');
  hueco('res', async () => {
    const li = F.ytListaEnlace(q); if (li) {
      if (!F.hayClave()) return avisoClave(); const { name, ts } = await F.ytLista(li); if (!ts.length) return vacio('Lista vacía', 'Sus vídeos no se pueden reproducir fuera de YouTube.');
      return `<h2>${e(name)}</h2><p class="mu" style="margin-bottom:14px">${nC(ts.length)} de YouTube</p>${acciones(`<button class="btn" data-act="guardaryl" data-n="${e(name)}">Guardar en Biblioteca</button>`)}${filas(ts)}`;
    }
    const v = F.ytEnlace(q); if (v) { const ts = await F.ytPorId(v); return ts.length ? filas(ts) : nada; }
    if (fuente === 'yt') { if (!F.hayClave()) return avisoClave(); const ts = await F.ytBuscar(q); return ts.length ? filas(ts) : nada; }
    if (fuente === 'ia') { const as = await F.iaBuscar(q); return as.length ? rejilla(as.map(deAlbum)) : nada; }
    const n = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), k = n(q), en = new Set([...S.likes, ...S.playlists.flatMap(p => p.tracks), ...S.history.map(h => h.id)]);
    const ts = D.pistas([...en]).filter(t => n(t.title + ' ' + t.artist + ' ' + (t.album || '')).includes(k)); return ts.length ? filas(ts) : nada;
  });
};
V.genero = g => { const n = F.GENEROS.find(x => x[0] === g)?.[1] || g; view.innerHTML = `<h1>${e(n)}</h1><p class="mu">Discos con licencia Creative Commons</p><div id="res" style="margin-top:20px">${CARGA}</div><p style="margin-top:24px"><button class="btn" data-act="masgen" data-g="${e(g)}" data-p="2">Cargar más</button></p>`; hueco('res', async () => rejilla((await F.iaGenero(g)).map(deAlbum))); };
V.artista = a => { view.innerHTML = `<h1>${e(a)}</h1><h2>Discos</h2><div id="res">${CARGA}</div>`; hueco('res', async () => { const x = await F.iaArtista(a); return x.length ? rejilla(x.map(deAlbum)) : vacio('Sin más discos', 'Este artista aparece solo en recopilatorios.'); }); };
V.canal = (id, n) => { view.innerHTML = `<h1>${e(n)}</h1><h2>Últimos vídeos</h2><div id="res">${CARGA}</div>`; hueco('res', async () => { if (!F.hayClave()) return avisoClave(); const ts = await F.ytCanal(id); return acciones() + filas(ts); }); };
const acciones = (x = '') => `<div class="fila" style="margin-bottom:14px"><button class="btn pri" data-act="todo">Reproducir</button><button class="btn" data-act="barajar">Aleatorio</button>${x}</div>`;
V.disco = id => { view.innerHTML = `<div id="res">${CARGA}</div>`; hueco('res', async () => { const a = await F.iaAlbum(id), g = S.albums.some(x => x.id === id), s = a.tracks.reduce((n, t) => n + t.dur, 0);
  return `<div class="cab">${img(a.art, 'port')}<div><span class="mu">Disco${a.year ? ' · ' + e(a.year) : ''}</span><h1>${e(a.title)}</h1><p><a href="#/artista/${enc(a.artist)}">${e(a.artist)}</a> <span class="mu">· ${nC(a.tracks.length)} · ${largo(s)}</span></p></div></div>${acciones(`<button class="btn" data-act="guardaralbum" data-id="${e(id)}">${g ? 'Quitar de la biblioteca' : 'Guardar disco'}</button><button class="btn" data-act="bajardisco" data-id="${e(id)}">Descargar disco</button>`)}${filas(a.tracks)}
<p class="mu peq" style="margin-top:20px">${a.license ? `<a class="lk" href="${e(a.license)}" target="_blank" rel="noopener">Licencia Creative Commons</a> · ` : ''}<a class="lk" href="https://archive.org/details/${enc(id)}" target="_blank" rel="noopener">Ver en Internet Archive</a></p>`; }); };
V.megusta = () => { const ts = D.pistas(S.likes); view.innerHTML = `<h1>Me gusta</h1><p class="mu" style="margin:6px 0 18px">${nC(ts.length)}</p>${ts.length ? acciones() + filas(ts) : vacio('Aún no hay canciones', 'Toca el corazón de una canción y aparecerá aquí.')}`; };
const megas = n => n < 1e6 ? Math.ceil(n / 1e3) + ' KB' : n < 1e9 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : (n / 1e9).toFixed(2).replace('.', ',') + ' GB';
V.descargadas = () => { const ts = D.pistas(X.ids()); view.innerHTML = `<h1>Descargadas</h1><p class="mu" style="margin:6px 0 18px">${nC(ts.length)} · ${megas(X.ocupado())} en este dispositivo. Suenan sin conexión y con la pantalla apagada.</p>${ts.length ? acciones('<button class="btn" data-act="mismp3">Añadir mis MP3</button>') + filas(ts) : vacio('Aún no hay descargas', 'Pulsa la flecha azul de cualquier canción de música libre, o añade los MP3 que ya tengas.', '<button class="btn pri" data-act="mismp3">Añadir mis MP3</button>')}`; };
V.biblioteca = (fid = '') => {
  const f = S.folders.find(x => x.id === fid), ls = S.playlists.filter(p => (p.folder || '') === (f ? fid : '') || (!f && !S.folders.some(x => x.id === p.folder)));
  view.innerHTML = `${f ? '<a class="mu" href="#/biblioteca">Biblioteca</a>' : ''}<h1>${f ? e(f.name) : 'Biblioteca'}</h1><div class="fila" style="margin:16px 0 22px"><button class="btn pri" data-act="nuevalista" data-f="${e(fid)}">Nueva lista</button>${f ? `<button class="btn" data-act="editcarpeta" data-id="${e(fid)}">Cambiar nombre</button><button class="btn mal" data-act="borrarcarpeta" data-id="${e(fid)}">Eliminar carpeta</button>` : '<button class="btn" data-act="nuevacarpeta">Nueva carpeta</button><button class="btn" data-act="traeryl">Traer de YouTube</button>'}</div>
${!f && S.folders.length ? `<div class="fila" style="margin-bottom:22px">${S.folders.map(x => `<a class="btn fila" href="#/biblioteca/${e(x.id)}">${ic('carp')}${e(x.name)} <span class="mu">${S.playlists.filter(p => p.folder === x.id).length}</span></a>`).join('')}</div>` : ''}
${rejilla([...(f ? [] : [{ title: 'Me gusta', sub: nC(S.likes.length), href: '#/megusta', play: () => D.pistas(S.likes) }, { title: 'Descargadas', sub: nC(X.ids().length), href: '#/descargadas', play: () => D.pistas(X.ids()) }]), ...ls.map(deLista)])}${f && !ls.length ? vacio('Carpeta vacía', 'Crea una lista aquí o mueve una desde «Editar».') : ''}
${!f && S.albums.length ? `<h2>Discos guardados</h2>${rejilla(S.albums.map(deAlbum))}` : ''}`;
};
V.lista = id => { const p = D.lista(id); if (!p) return location.hash = '#/biblioteca'; if (id === G.FAMOSA && G.conectado() && Date.now() - mirado > 60000) setTimeout(traeDrive, 0, true); const ts = D.pistas(p.tracks), c = deLista(p);
  view.innerHTML = `<div class="cab"><button class="cpor" data-act="tocaportada" data-id="${id}" aria-label="Cambiar portada">${img(c.art, 'port')}<span>Cambiar</span></button><div><span class="mu">Lista</span><h1>${e(p.name)}</h1>${p.desc ? `<p>${e(p.desc)}</p>` : ''}<p class="mu">${nC(ts.length)} · ${largo(ts.reduce((n, t) => n + (t.dur || 0), 0))}</p></div></div>
${ts.length ? acciones(`${id === G.FAMOSA && G.hayDrive ? '<button class="btn" data-act="traerdrive">Traer de Drive</button>' : ''}<button class="btn" data-act="bajarlista" data-id="${id}">Descargar lista</button><button class="btn" data-act="editlista" data-id="${id}">Editar</button>`) + filas(ts, { lista: id }) : `<div class="fila"><button class="btn" data-act="editlista" data-id="${id}">Editar</button></div>` + vacio('Lista vacía', id === G.FAMOSA ? 'Mete tus MP3 en la carpeta FRONTEALO de tu Drive y pulsa «Traer de Drive»: entrarán solas.' : 'Busca canciones y añádelas desde el botón de los tres puntos.', id === G.FAMOSA && G.hayDrive ? '<button class="btn pri" data-act="traerdrive">Traer de Drive</button>' : '<a class="btn pri" style="display:inline-block" href="#/buscar">Buscar música</a>')}`; };

// ---------- estadísticas
let periodo = '30';
function cuenta(hs) { const t = {}, a = {}; let s = 0; for (const h of hs) { const x = D.pista(h.id); if (!x) continue; s += h.s; (t[h.id] ||= { n: 0, s: 0, x }).n++; t[h.id].s += h.s; (a[x.artist] ||= { n: 0, s: 0 }).n++; a[x.artist].s += h.s; }
  return { s, n: hs.length, t: Object.values(t).sort((a, b) => b.n - a.n || b.s - a.s), a: Object.entries(a).map(([k, v]) => ({ k, ...v })).sort((a, b) => b.s - a.s) }; }
V.onda = () => {
  const hoy = new Date(), y = hoy.getFullYear(), d0 = new Date(y, hoy.getMonth(), hoy.getDate()), desde = periodo === 'año' ? new Date(y, 0, 1) : new Date(y, hoy.getMonth(), hoy.getDate() - (+periodo - 1));
  const hs = S.history.filter(h => h.at >= desde), c = cuenta(hs), cub = [];
  if (periodo === 'año') for (let m = 0; m <= hoy.getMonth(); m++) cub.push({ n: new Date(y, m, 1).toLocaleDateString('es', { month: 'long' }), a: +new Date(y, m, 1), b: +new Date(y, m + 1, 1) });
  else for (const d = new Date(desde); d <= d0; d.setDate(d.getDate() + 1)) cub.push({ n: d.toLocaleDateString('es', { day: 'numeric', month: 'short' }), a: +d, b: +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) });
  for (const b of cub) b.v = hs.filter(h => h.at >= b.a && h.at < b.b).reduce((n, h) => n + h.s, 0) / 60; const mx = Math.max(1, ...cub.map(b => b.v)), f = v => (v < 10 ? v.toFixed(1) : Math.round(v)).toString().replace('.', ',') + ' min';
  const an = cuenta(S.history.filter(h => h.at >= new Date(y, 0, 1))), rank = (xs, f) => `<ol class="rank">${xs.slice(0, 10).map((x, i) => `<li><span>${i + 1}</span>${f(x)}</li>`).join('')}</ol>`;
  view.innerHTML = `<h1>Tu onda</h1><div class="tabs" style="margin-top:16px">${[['7', '7 días'], ['30', '30 días'], ['año', 'Este año']].map(([k, n]) => `<button data-act="periodo" data-p="${k}" aria-pressed="${periodo === k}">${n}</button>`).join('')}</div>
${!c.n ? vacio('Aún no hay datos', 'Una canción cuenta cuando la escuchas 30 segundos o la mitad de su duración.') : `<div class="cifras"><div><b>${largo(c.s)}</b><span>de música</span></div><div><b>${c.n}</b><span>reproducciones</span></div><div><b>${c.a.length}</b><span>artistas distintos</span></div></div>
<h2>Minutos por ${periodo === 'año' ? 'mes' : 'día'}</h2><div class="dato" id="dato">Máximo: ${f(mx)}</div><div class="graf">${cub.map(b => `<button data-dato="${e(b.n)}: ${f(b.v)}" aria-label="${e(b.n)}: ${f(b.v)}"><i style="height:${b.v ? Math.max(2, b.v / mx * 100) : 0}%"></i></button>`).join('')}</div><div class="ejes"><span>${e(cub[0].n)}</span><span>${e(cub.at(-1).n)}</span></div>
<details><summary>Ver como tabla</summary><table><tr><th>${periodo === 'año' ? 'Mes' : 'Día'}</th><th>Minutos</th></tr>${cub.map(b => `<tr><td>${e(b.n)}</td><td>${f(b.v)}</td></tr>`).join('')}</table></details>
<div class="dos"><section><h2>Canciones más escuchadas</h2>${rank(c.t, x => `<b title="${e(x.x.title)}">${e(x.x.title)}</b><span>${x.n} ${x.n === 1 ? 'vez' : 'veces'}</span>`)}</section><section><h2>Artistas más escuchados</h2>${rank(c.a, x => `<b>${e(x.k)}</b><span>${largo(x.s)}</span>`)}</section></div>`}
${an.n ? `<div class="resumen"><h2>Tu ${y} en FRONTEALO</h2><p>Has escuchado <b>${largo(an.s)}</b> de música.</p><p>Tu artista del año: <b>${e(an.a[0].k)}</b></p><p>Tu canción del año: <b>${e(an.t[0].x.title)}</b>, ${an.t[0].n} ${an.t[0].n === 1 ? 'vez' : 'veces'}</p><button class="btn" style="margin-top:12px" data-act="topanual">Escuchar tu top del año</button></div>` : ''}`;
};
V.ajustes = () => { view.innerHTML = `<div class="aj"><h1>Ajustes</h1>
${C.usuario ? `<section><h2>Cuenta</h2><p>${e(C.usuario.email)} · correo verificado<br><span id="sinc">${sinc()}</span></p><div class="fila"><button class="btn" data-act="sincronizar">Sincronizar ahora</button><button class="btn" data-act="salir">Cerrar sesión</button><button class="btn mal" data-act="borrarcuenta">Borrar cuenta</button></div><details><summary>Privacidad</summary><p>${C.PRIVACIDAD}</p></details></section>` : ''}
<section><h2>Descargador</h2><p>Pega un enlace y su audio se guarda en Descargadas, para oírlo sin conexión. Si es una carpeta, se guardan todos los audios que tenga dentro. Funciona con enlaces a archivos MP3, M4A, WAV, FLAC u OGG, carpetas de Google Drive y música libre de Internet Archive. No funciona con YouTube ni Spotify.</p><form class="copia" data-form="bajador"><input type="text" name="u" placeholder="https://…" aria-label="Enlace del audio o de la carpeta" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url"><button class="btn pri">Descargar</button></form><p id="baj-m" role="status" style="margin:10px 0 0"></p></section>
<section><h2>Que la música siga sola</h2><p>Al llegar a la última canción se añaden otras parecidas. Con el móvil bloqueado, sigue con tus MP3. Cada canción nueva de YouTube gasta una de tus búsquedas del día (unas 100).</p><button class="btn" data-act="seguir" aria-pressed="${S.settings.seguir !== false}">${S.settings.seguir !== false ? 'Activado · desactivar' : 'Desactivado · activar'}</button></section>
<section><h2>¿Dónde prefieres la música?</h2><p>Para las canciones de YouTube. La música libre y tus MP3 siempre suenan en FRONTEALO.</p><div class="destinos">${[['youtube', 'YouTube', 'Suena aquí, con el vídeo a la vista. Se para al bloquear el móvil.'], R.esIOS ? ['music', 'YouTube Music (app)', 'Se abre en la app y, con tu Premium, sigue con el móvil bloqueado. Para poner otra, vuelve aquí.'] : ['music', 'YouTube Music (web)', 'Se abre en su página. La primera vez, inicia sesión allí para usar tu Premium.']].map(([k, n, d]) => `<button data-act="destino" data-d="${k}" aria-pressed="${(S.settings.destino || 'youtube') === k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div></section>
<section><h2>Clave de YouTube</h2><p>${F.hayClave() ? 'Hay una clave guardada en este dispositivo.' : 'Hace falta para buscar en YouTube. Es gratis.'}</p>
<ol class="pasos"><li>Abre esta página con tu cuenta de Google, ponle un nombre al proyecto (por ejemplo, Frontealo) y pulsa «Crear».${copia('https://console.cloud.google.com/projectcreate', 1)}</li><li>Abre esta otra, comprueba que arriba sale tu proyecto y pulsa «Habilitar».${copia('https://console.cloud.google.com/apis/library/youtube.googleapis.com', 1)}</li><li>Abre «Credenciales», pulsa «Crear credenciales» y elige «Clave de API».${copia('https://console.cloud.google.com/apis/credentials', 1)}</li><li>En las restricciones de la clave, elige «Sitios web» y añade estas dos direcciones:${copia('https://ibaifdez.github.io/*')}${copia('http://localhost:5173/*')}</li><li>En «Restricciones de API», marca solo esta y guarda:${copia('YouTube Data API v3')}</li><li>Copia la clave que te da Google (empieza por «AIza») y pégala aquí abajo. Puede tardar unos minutos en funcionar.</li></ol>
<form data-form="clave" class="busca"><input type="password" name="k" autocomplete="off" aria-label="Clave de API de YouTube" placeholder="${F.hayClave() ? 'Pega otra para cambiarla' : 'Pega aquí tu clave'}"><button class="btn pri">Guardar</button></form>${F.hayClave() ? '<button class="btn mal" data-act="quitarclave">Quitar clave</button>' : ''}</section>
<section><h2>Servidor de audio en segundo plano</h2><p>Pega aquí la dirección de tu servidor puente (<code>https://onrender.com</code>) para escuchar YouTube con el móvil bloqueado.</p><form data-form="puente" class="busca"><input type="url" name="u" value="${e(S.settings.puenteYT || '')}" placeholder="https://…"><button class="btn pri">Guardar</button></form></section>
<section><h2>País de los éxitos</h2><select id="region" aria-label="País">${[['ES', 'España'], ['MX', 'México'], ['AR', 'Argentina'], ['CO', 'Colombia'], ['CL', 'Chile'], ['PE', 'Perú'], ['US', 'Estados Unidos'], ['GB', 'Reino Unido'], ['FR', 'Francia'], ['IT', 'Italia']].map(([k, n]) => `<option value="${k}" ${S.settings.region === k ? 'selected' : ''}>${n}</option>`).join('')}</select></section>
<section><h2>Copia de seguridad</h2><p>${C.usuario ? 'Tu cuenta ya se sincroniza sola; esto es una copia extra en un archivo.' : 'Pasa tus listas, me gusta y estadísticas a otro dispositivo.'} Al importar se suman a lo que ya tengas. La clave de YouTube no se incluye.</p><div class="fila"><button class="btn" data-act="exportar">Exportar copia</button><button class="btn" data-act="importar">Importar copia</button></div></section>
${G.hayDrive ? `<section><h2>Tu carpeta de Google Drive</h2><p>Mete tus MP3 en la carpeta FRONTEALO de tu Drive y aparecerán en la playlist FAMOSA, en este dispositivo y sin conexión. Google te pedirá permiso para ver tu Drive: la app solo lee esa carpeta (y las que pegues en el Descargador) y no puede cambiar ni borrar nada. De momento solo puede entrar la cuenta autorizada.</p><button class="btn pri" data-act="traerdrive">${D.lista(G.FAMOSA) ? 'Traer de Drive' : 'Conectar Drive'}</button></section>` : ''}
<section><h2>Traer tus listas de Spotify</h2><p>Spotify ya no deja ver las listas de una cuenta escribiendo su nombre, ni conectar su cuenta a una app que mezcla otras fuentes. Lo que sí te da es un archivo con todas tus listas. Trae los nombres de tus canciones, no el sonido: cada una se busca en YouTube la primera vez que la pones.</p><ol class="pasos"><li>Abre esta página, entra en tu cuenta y pide los «Datos de la cuenta». Tardan unos días en llegar a tu correo.${copia('https://www.spotify.com/account/privacy/', 1)}</li><li>Descarga el archivo y descomprímelo.</li><li>Elige aquí los archivos <kbd>Playlist1.json</kbd> y <kbd>YourLibrary.json</kbd>.</li></ol><button class="btn pri" data-act="traerlistas">Elegir archivos</button></section>
<section><h2>Instalar</h2><p>En el PC, usa el icono de instalar de la barra de direcciones. En Android, menú del navegador e «Instalar aplicación». En iPhone, Compartir y «Añadir a pantalla de inicio».</p></section>
<section><h2>Atajos de teclado</h2><p>${ATAJOS.map(([k, n]) => `<kbd>${k}</kbd> ${n}`).join(' &nbsp; ')}</p></section>
<section><h2>Con la pantalla apagada</h2><p>La música libre sigue sonando al bloquear el móvil o salir de la app, con controles en la pantalla de bloqueo. Los vídeos de YouTube se paran, porque YouTube no permite reproducirlos en segundo plano. Si se corta en Android, quita la restricción de batería a FRONTEALO o a Chrome.</p></section>
<section><h2>Sobre la música</h2><p>FRONTEALO no pone anuncios ni cobra. Los vídeos usan el reproductor oficial de YouTube, que puede mostrar los suyos. Al usarlo se aplican los <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">términos de YouTube</a> y la <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">privacidad de Google</a>.</p></section>
<section><h2>Versión</h2><p>FRONTEALO 27 · se actualiza sola.</p><p>Portadas y novedades: datos de <a href="https://www.deezer.com/" target="_blank" rel="noopener">Deezer</a>. Solo se le envían los títulos y los artistas de tus canciones.</p><p>Portada de la pantera: foto «Watching» de <a href="https://commons.wikimedia.org/wiki/File:Watching_(5312049029).jpg" target="_blank" rel="noopener">Becker1999</a>, <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>, recortada y pasada a blanco y negro.</p></section>
<section><h2>Borrar todo</h2><p>Elimina tus listas, descargas, me gusta, estadísticas y clave${C.usuario ? ', también en tus otros dispositivos' : ' de este dispositivo'}.</p><button class="btn mal" data-act="borrartodo">Borrar mis datos</button></section></div>`; };
const sinc = () => ({ bien: 'Sincronizado a las ' + new Date(C.sync.hora).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }), 'en curso': 'Sincronizando…', 'sin red': 'Sin conexión. Se sincronizará al volver.', mal: 'No se ha podido sincronizar. Lo volveré a intentar.', grande: 'Tu biblioteca es demasiado grande para sincronizarla.' })[C.sync.estado] || '';
const copia = (t, abre) => `<span class="copia"><input type="text" readonly value="${e(t)}" aria-label="Texto para copiar"><button type="button" class="btn" data-act="copiar">Copiar</button>${abre ? `<a class="btn" href="${e(t)}" target="_blank" rel="noopener">Abrir</a>` : ''}</span>`;
const ATAJOS = [['Espacio', 'reproducir'], ['← →', '10 segundos'], ['Mayús + ← →', 'cambiar canción'], ['↑ ↓', 'volumen'], ['M', 'silencio'], ['L', 'me gusta'], ['S', 'aleatorio'], ['R', 'repetir'], ['/', 'buscar']];

// ---------- navegación
const NAV = [['', 'inicio', 'Inicio'], ['buscar', 'buscar', 'Buscar'], ['biblioteca', 'biblio', 'Biblioteca'], ['onda', 'onda', 'Tu onda'], ['ajustes', 'ajustes', 'Ajustes']];
function pinta(sube = true) {
  turno++; ctxs = []; cartas = []; cierraMenu(); let a; try { a = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); } catch { a = ['']; }
  const [r, ...x] = a, z = ['lista', 'megusta', 'descargadas', 'disco'].includes(r) ? 'biblioteca' : ['genero', 'artista', 'canal'].includes(r) ? 'buscar' : r;
  $('#nav').innerHTML = `<a class="logo" href="#/" aria-label="FRONTEALO, inicio"><img src="icons/marca.png" alt="FRONTEALO"></a>` + NAV.map(([h, i, n]) => `<a href="#/${h}" ${h === z ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>`).join('');
  (Object.hasOwn(V, r) ? V[r] : V[''])(...x); if (sube) view.scrollTop = 0; marcar();
}
const repinta = () => { const y = view.scrollTop; pinta(false); view.scrollTop = y; };
addEventListener('hashchange', () => { $('#stage').classList.remove('exp'); pinta(); });
function marcar() { const id = R.actual()?.id; document.querySelectorAll('#view .t').forEach(l => l.classList.toggle('son', l.dataset.id === id)); }

// ---------- reproductor
let barras = [];
function ondaDe(id) { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; barras = Array.from({ length: 56 }, (_, i) => { h = (h * 1664525 + 1013904223) >>> 0; const env = .35 + .65 * Math.sin(Math.PI * (i + .5) / 56); return Math.max(.1, env * (.3 + .7 * h / 4294967296)); }); }
function dibuja() {
  const c = $('#onda'), r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  const g = c.getContext('2d'), p = P.dur ? P.time / P.dur : 0, n = barras.length, s = w / n; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  barras.forEach((b, i) => { g.fillStyle = (i + .5) / n <= p ? '#00e5ff' : '#33444c'; const bh = b * (h - 4); g.beginPath(); g.roundRect(i * s + s * .2, (h - bh) / 2, s * .6, bh, 2); g.fill(); });
}
function tiempo() { $('#t-now').textContent = hms(P.time); $('#t-dur').textContent = hms(P.dur); const k = $('#seek'); k.value = P.dur ? P.time / P.dur * 1000 : 0; k.setAttribute('aria-valuetext', `${hms(P.time)} de ${hms(P.dur)}`); dibuja(); }
function controles() {
  const q = R.Q(), t = R.actual();
  $('#ctl').innerHTML = bi('aleatorio', 'alea', 'Aleatorio', q.shuffle) + bi('anterior', 'ant', 'Anterior') + `<button class="gr ${P.cargando ? 'carga' : ''}" data-act="alternar" aria-label="${P.playing ? 'Pausar' : 'Reproducir'}">${ic(P.playing ? 'pausa' : 'play')}</button>` + bi('siguiente', 'sig', 'Siguiente').replace('class="ic', 'class="sig ic') + bi('repetir', 'rep', { off: 'Repetir', all: 'Repitiendo todo', one: 'Repitiendo esta canción' }[q.repeat], q.repeat !== 'off').replace('</button>', q.repeat === 'one' ? '<small style="position:absolute;margin:22px 0 0 22px;font-size:10px">1</small></button>' : '</button>');
  $('#t-acc').innerHTML = t ? bi('gustaactual', D.gusta(t.id) ? 'corl' : 'cor', 'Me gusta', D.gusta(t.id)) : '';
}
function extra() { const v = S.settings.volume, r = P.timer; $('#extra').innerHTML = bi('silencio', v ? 'vol' : 'mudo', v ? 'Silenciar' : 'Activar sonido') + `<input id="vol" type="range" min="0" max="1" step="0.02" value="${v}" aria-label="Volumen">` + bi('timer', 'luna', 'Temporizador', !!r) + `<span class="peq mu" id="tr"></span>` + (R.actual() ? bi('addactual', 'mas', 'Añadir a una lista') : ''); restante(); }
// Botones de abajo: cola, canciones parecidas, otro altavoz y letra.
function barra() { const t = R.actual(); $('#barra').innerHTML = !t ? '' : bi('vercola', 'fila', 'Ver la cola', $('#stage').classList.contains('concola')).replace('class="ic', 'class="solo-m ic') + bi('parecidas', 'vara', 'Añadir canciones parecidas') + (/^(yt|im):/.test(t.id) && !R.enMusic() ? bi('flotante', 'pip', R.flotando() ? 'Cerrar la ventana flotante' : 'Ventana flotante', R.flotando() || R.modoPip()) : '') + (R.hayAirplay() ? bi('airplay', 'aire', 'Elegir altavoz') : '') + bi('letra', 'letra', 'Buscar la letra'); }
// Cuando empieza la última de la cola, añade canciones parecidas para que la música no se pare.
let buscandoP = false, sinSeguir = null;
async function sigueSola(aMano) {
  const t = R.actual(), q = R.Q(); if (!t || buscandoP) return;
  if (!aMano && (S.settings.seguir === false || q.repeat !== 'off' || q.idx < q.items.length - 1 || sinSeguir === t.id || (document.hidden && !R.flotando()) || !navigator.onLine || (!t.id.startsWith('mp:') && (R.enMusic() || !F.hayClave())))) return;
  buscandoP = true; const it = q.items[q.idx]; if (aMano) toast('Buscando canciones parecidas…');
  try {
    const ts = await parecidas(t, D.pistas(q.items.map(x => x.id)));
    if (q.items[q.idx] === it && (aMano || q.idx === q.items.length - 1)) { R.encolar(ts, aMano); if (aMano) toast(`${nC(ts.length)} parecidas a continuación`); }
  } catch (x) { sinSeguir = t.id; if (aMano) toast(x.message); } finally { buscandoP = false; }
}
function restante() { const r = P.timer; if ($('#tr')) $('#tr').textContent = !r ? '' : r.fin ? 'al acabar' : hms(Math.max(0, r.hasta - Date.now()) / 1000); }
function cola() {
  const q = R.Q(), d = q.idx + 1, s = q.items.slice(d, d + 60);
  $('#cola').innerHTML = `<h2>A continuación ${s.length ? '<button class="peq mu" data-act="vaciar">Vaciar</button>' : ''}</h2>${s.length ? '<ul class="lista">' + s.map((x, i) => { const t = D.pista(x.id); if (!t) return ''; i += d; return `<li class="t"><button class="pt" data-act="saltar" data-i="${i}" aria-label="Reproducir ${e(t.title)}"><img src="${e(t.art || 'icons/marca.png')}" alt="" loading="lazy">${ic('play')}</button><div class="tx"><b>${e(t.title)}</b><span>${e(t.artist)}</span></div><span class="ops">${bi('subir', 'arr', 'Subir', null, `data-i="${i}"`)}${bi('bajar', 'aba', 'Bajar', null, `data-i="${i}"`)}${bi('quitarcola', 'x', 'Quitar de la cola', null, `data-i="${i}"`)}</span></li>`; }).join('') + '</ul>' : '<p class="mu peq" style="padding:0 8px">La cola está vacía.</p>'}`;
}
// YouTube solo permite reproducir con el vídeo a la vista: ocultarlo pausa y mostrarlo continúa.
let oculto = false;
function pestana() {
  const y = !!R.actual()?.id.startsWith('yt:') && !R.enMusic() && !R.puenteYT(), st = $('#stage'), b = $('#vidtab');
  b.innerHTML = `<i>${ic(oculto ? 'arr' : 'aba')}</i>` + (oculto ? 'Mostrar vídeo y seguir' : 'Ocultar vídeo y pausar'); b.setAttribute('aria-expanded', !oculto);
}
function escena() {
  const t = R.actual(), st = $('#stage'); st.classList.toggle('nada', !t); st.classList.toggle('enmusic', !!t && R.enMusic() && !/^(ia|mp):/.test(t.id)); oculto = false; pestana();
  $('#t-tit').textContent = t?.title || 'Nada sonando'; $('#t-art').textContent = t?.artist || 'Elige una canción para empezar'; $('#art').src = R.grande(t?.art) || 'icons/icon-512.png'; $('#fondo').src = t?.art || 'icons/icon-512.png'; $('#fuente').textContent = !t ? '' : t.id.startsWith('mp:') ? 'Tu MP3' : t.id.startsWith('ia:') ? 'Música libre' : R.enMusic() ? 'YouTube Music' : 'YouTube'; ondaDe(t?.id || 'frontealo');
  document.title = t ? `${t.title} · FRONTEALO` : 'FRONTEALO'; controles(); extra(); bajaGrande(); barra(); cola(); tiempo(); marcar();
}
// Solo se puede abrir otra app justo después de un toque; si no lo hay, se avisa.
// En el iPhone, desde la pantalla de inicio un enlace web se queda en una página: se llama a la app por su nombre.
const enlaceApp = t => 'youtubemusic://watch?v=' + t.id.slice(3);
function ofreceMusic(t, tit, txt) {
  dialogo(tit, `<p class="mu">${txt}</p><a class="btn pri" style="display:block;text-align:center;margin-top:14px" href="${e(enlaceApp(t))}">Abrir en YouTube Music</a><p class="mu peq" style="margin-top:14px">¿No se abre? <a class="lk" href="https://apps.apple.com/app/youtube-music/id1017492454" target="_blank" rel="noopener">Instala YouTube Music</a> y entra con tu cuenta de Premium, o <a class="lk" href="https://music.youtube.com/watch?v=${enc(t.id.slice(3))}" target="_blank" rel="noopener">usa la web</a>.</p>`);
}
async function abreAppMusic(t) {
  if (t.id.startsWith('im:')) {
    // Aún no se sabe qué vídeo es: se busca, y se abre con otro toque porque el iPhone lo exige.
    toast('Buscando la canción…'); try { t = await resolver(t); repinta(); cola(); } catch (x) { return toast(x.message); }
    return ofreceMusic(t, e(t.title), 'Lista. Al abrirla allí seguirá sonando con el móvil bloqueado.');
  }
  if (navigator.userActivation && !navigator.userActivation.isActive) return toast('Pulsa reproducir para abrirla en YouTube Music');
  location.href = enlaceApp(t); setTimeout(() => { if (!document.hidden && document.hasFocus() && !dlg.open) ofreceMusic(t, '¿No se ha abierto?', 'Prueba otra vez con este botón.'); }, 2500);
}
function abreMusic(t, app) {
  if (R.esIOS) return abreAppMusic(t);
  if (navigator.userActivation && !navigator.userActivation.isActive) return toast('Pulsa reproducir para abrirla en YouTube Music');
  const a = document.createElement('a'); a.target = '_blank'; a.rel = 'noopener';
  const yt = t.id.startsWith('yt:'), v = t.id.slice(3), q = enc(t.artist + ' ' + t.title);
  a.href = app ? 'https://music.youtube.com/' + (yt ? 'watch?v=' + v : 'search?q=' + q) : 'abrir.html#' + (yt ? 'v=' + v : 'q=' + q);
  a.click(); toast(app ? 'Abriendo la app de YouTube Music…' : 'Abriendo la web de YouTube Music…');
}
R.alPlayer((k, x) => { if (k === 'flotante') { oculto = false; pestana(); barra(); } else if (k === 'pista') { escena(); setTimeout(sigueSola, 1200); } else if (k === 'music') abreMusic(x); else if (k === 'resuelta') repinta(); else if (k === 'toca') { if (!oculto) toast('Toca el vídeo para empezar'); } else if (k === 'tiempo') tiempo(); else if (k === 'estado') { if (P.playing && oculto) { oculto = false; pestana(); } controles(); tiempo(); } else if (k === 'cola') { controles(); cola(); } else if (k === 'error') toast(x); else if (k === 'volumen') { const v = $('#vol'); if (v && document.activeElement !== v) extra(); } else if (k === 'timer') { P.timer && $('#tr')?.textContent ? restante() : extra(); } });
new ResizeObserver(dibuja).observe($('#onda'));

// ---------- diálogos y menú
const dlg = $('#dlg'); let alEnviar = null;
function dialogo(tit, cuerpo, ok, f, peligro) { alEnviar = f; dlg.innerHTML = `<form method="dialog" data-form="dlg"><h2>${tit}</h2>${cuerpo}<div class="fila"><button type="button" class="btn" data-act="cerrardlg">${ok ? 'Cancelar' : 'Cerrar'}</button>${ok ? `<button class="btn ${peligro ? 'mal' : 'pri'}">${ok}</button>` : ''}</div></form>`; if (!dlg.open) dlg.showModal(); dlg.querySelector('input[type=text]')?.select(); }
const campo = (n, l, v = '') => `<label for="d-${n}">${l}</label><input type="text" id="d-${n}" name="${n}" value="${e(v)}" maxlength="200">`;
const selCarpeta = v => S.folders.length ? `<label for="d-f">Carpeta</label><select id="d-f" name="folder"><option value="">Ninguna</option>${S.folders.map(f => `<option value="${e(f.id)}" ${f.id === v ? 'selected' : ''}>${e(f.name)}</option>`).join('')}</select>` : '';
const confirma = (t, p, ok, f) => dialogo(t, `<p class="mu">${p}</p>`, ok, f, true);
let paraAnadir = [];
function anadirA(ts) { paraAnadir = ts; dialogo('Añadir a una lista', `<button type="button" class="op" data-act="listanueva">${'＋ Nueva lista'}</button>${S.playlists.map(p => `<button type="button" class="op" data-act="meter" data-id="${e(p.id)}">${e(p.name)} <span class="mu peq">${p.tracks.length}</span></button>`).join('')}`); }
const cierraMenu = () => { $('#menu').hidden = true; };
let mt = null;
function menu(btn, t, ctx, i) {
  mt = { t, ctx, i }; const m = $('#menu'), o = [['m-sig', 'Reproducir a continuación'], ['m-cola', 'Añadir a la cola'], ['m-lista', 'Añadir a una lista']];
  if (ctx?.lista) { if (i > 0) o.push(['m-sube', 'Mover hacia arriba']); if (i < ctx.ts.length - 1) o.push(['m-baja', 'Mover hacia abajo']); o.push(['m-quita', 'Quitar de esta lista']); }
  if (t.albumId) o.push(['m-disco', 'Ir al disco']); if (X.descargada(t.id)) o.push(['m-quitadesc', t.id.startsWith('mp:') ? 'Borrar este MP3' : 'Quitar descarga']); else if (t.id.startsWith('ia:')) o.push(['m-baja-audio', 'Descargar']);
  if (/^(yt|im):/.test(t.id)) o.push(['m-ytm', 'Abrir en la app de YouTube Music']);
  if (!/^(im|mp):/.test(t.id)) o.push(['m-copia', 'Copiar enlace']);
  m.innerHTML = o.map(([a, n]) => `<button class="op" role="menuitem" data-act="${a}">${n}</button>`).join(''); m.hidden = false; const b = btn.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(b.right - m.offsetWidth, innerWidth - m.offsetWidth - 8)) + 'px'; m.style.top = Math.max(8, b.bottom + m.offsetHeight > innerHeight ? b.top - m.offsetHeight : b.bottom) + 'px'; m.firstElementChild.focus();
}
function pideArchivo(accept, varios) { return new Promise(ok => { const f = $('#file'); f.multiple = !!varios; f.accept = accept; f.value = ''; f.onchange = () => { ok(varios ? [...f.files] : f.files[0]); f.multiple = false; }; f.click(); }); }
let cover;
// Trae lo que falte de la carpeta de Drive. Con «solo», sin avisar si no hay nada nuevo.
async function traeDrive(solo) {
  if (trayendo) return solo || toast('Ya se está trayendo tu música'); trayendo = true; mirado = Date.now(); if (!solo) toast('Mirando tu carpeta de Drive…');
  const alDia = () => { if (/^#\/lista\//.test(location.hash) && !$('dialog[open]') && !document.activeElement?.matches('input')) repinta(); };
  // Las de FAMOSA ocupan también su sitio en las demás listas, aunque la vez anterior se cortara a medias.
  const casa = () => { const ids = D.lista(G.FAMOSA)?.tracks.filter(X.descargada) || []; for (const p of S.playlists) if (p.id !== G.FAMOSA) X.ponEnLista(p, ids, id => D.pistas([id])[0], true); };
  try {
    const r = await G.nuevas(), ids = []; let mal = 0;
    if (!r.faltan.length) { casa(); if (!solo) { alDia(); toast(r.total ? 'FAMOSA está al día' : 'Tu carpeta FRONTEALO aún no tiene música'); } return; }
    for (const f of r.faltan) { toast(`Trayendo ${ids.length + mal + 1} de ${r.faltan.length}. Deja la app abierta…`); const id = await G.trae(f); if (id) { ids.push(id); alDia(); } else mal++; }
    casa();
    alDia(); toast(`${nC(ids.length)} en FAMOSA${mal ? `. ${mal} no se ${mal === 1 ? 'puede' : 'pueden'} abrir` : ''}`);
  } catch (x) { alDia(); toast(x.message); } finally { trayendo = false; }
}
const mueve = d => { const p = D.lista(mt.ctx.lista), a = p.tracks, i = a.indexOf(mt.t.id), j = a.indexOf(mt.ctx.ts[mt.i + d].id); [a[i], a[j]] = [a[j], a[i]]; D.guardar(); repinta(); };

// Pantalla de la canción en el móvil: se cierra con el botón, deslizando hacia abajo o con «atrás».
const movil = matchMedia('(max-width:1020px)');
function abreCancion() {
  const s = $('#stage'); if (!R.actual() || !movil.matches || s.classList.contains('exp')) return;
  s.classList.add('exp'); history.pushState({ cancion: 1 }, ''); dibuja(); $('#cerrar').focus({ preventScroll: true });
}
function cierraCancion() { const s = $('#stage'); if (!s.classList.contains('exp')) return; s.classList.remove('exp'); if (history.state?.cancion) history.back(); }
addEventListener('popstate', () => { if (!history.state?.cancion) $('#stage').classList.remove('exp'); });
{
  const s = $('#stage'); let y0 = null, t0 = 0, dy = 0;
  s.addEventListener('touchstart', ev => { y0 = s.classList.contains('exp') && ev.touches.length === 1 && ev.target.closest('#cerrar,.media,.info') ? ev.touches[0].clientY : null; t0 = ev.timeStamp; dy = 0; }, { passive: true });
  s.addEventListener('touchmove', ev => { if (y0 == null) return; dy = Math.max(0, ev.touches[0].clientY - y0); if (dy > 6) { s.style.transition = 'none'; s.style.transform = `translateY(${dy}px)`; if (ev.cancelable) ev.preventDefault(); } }, { passive: false });
  const suelta = ev => {
    if (y0 == null) return; y0 = null; const cierra = ev.type === 'touchend' && (dy > 120 || (dy > 30 && dy / (ev.timeStamp - t0) > .5));
    if (dy <= 6) return; if (ev.cancelable) ev.preventDefault();
    s.style.transition = 'transform .22s cubic-bezier(.23,1,.32,1)'; s.style.transform = cierra ? 'translateY(100%)' : 'translateY(0)';
    setTimeout(() => { s.style.transition = s.style.transform = ''; if (cierra) cierraCancion(); }, 230);
  };
  s.addEventListener('touchend', suelta); s.addEventListener('touchcancel', suelta);
}
const A = {
  tocar: (b, l) => { const c = ctxs[l.dataset.c], i = +l.dataset.i; R.actual()?.id === c.ts[i].id ? R.alternar() : R.tocar(c.ts, i); },
  gusta: (b, l) => { const t = ctxs[l.dataset.c].ts[l.dataset.i], g = D.alternarGusta(t); b.outerHTML = bi('gusta', g ? 'corl' : 'cor', 'Me gusta', g); controles(); toast(g ? 'Añadida a Me gusta' : 'Quitada de Me gusta'); },
  gustaactual: () => { const t = R.actual(); if (!t) return; const g = D.alternarGusta(t); controles(); document.querySelectorAll('#view .t').forEach(l => { if (l.dataset.id === t.id) l.querySelector('[data-act=gusta]').outerHTML = bi('gusta', g ? 'corl' : 'cor', 'Me gusta', g); }); toast(g ? 'Añadida a Me gusta' : 'Quitada de Me gusta'); },
  menu: (b, l) => { const c = ctxs[l.dataset.c]; menu(b, c.ts[l.dataset.i], c, +l.dataset.i); },
  cartaplay: async b => { const c = cartas[b.dataset.k]; try { const ts = await c.play(); ts.length ? R.tocar(ts, c.i || 0) : toast('Aquí no hay canciones todavía'); } catch (x) { toast(x.message); } },
  todo: () => { R.Q().shuffle = false; R.tocar(ctxs[0].ts); }, barajar: () => { const ts = ctxs[0].ts; R.Q().shuffle = true; R.tocar(ts, Math.floor(Math.random() * ts.length)); },
  video: () => { oculto = !oculto; if (oculto) R.pausar(); pestana(); if (!oculto && !P.playing) R.alternar(); },
  alternar: () => R.alternar(), siguiente: () => R.siguiente(), anterior: () => R.anterior(), aleatorio: () => R.aleatorio(), repetir: () => R.repetir(), silencio: () => { R.silencio(); extra(); },
  saltar: b => R.saltarA(+b.dataset.i), subir: b => R.moverCola(+b.dataset.i, -1), bajar: b => R.moverCola(+b.dataset.i, 1), quitarcola: b => R.quitarCola(+b.dataset.i), vaciar: () => { sinSeguir = R.actual()?.id; R.vaciarCola(); },
  vercola: () => { const s = $('#stage'), v = s.classList.toggle('concola'); barra(); dibuja(); if (v) $('#cola').scrollTop = 0; }, parecidas: () => sigueSola(true), airplay: () => R.airplay(),
  flotante: () => {
    if (R.hayFlotante() && !movil.matches) return R.flotante().catch(() => toast('El navegador no ha dejado abrir la ventana flotante'));
    if (R.modoPip()) return R.ponPip(false).then(() => toast('Ventana flotante desactivada'));
    if (R.esIOS) return dialogo('Ventana flotante (PiP)', '<p class="mu">Las canciones de YouTube se abrirán en el reproductor del iPhone:</p><ol class="mu" style="padding-left:20px"><li>Toca el vídeo: se abre a pantalla completa.</li><li>Sal a la pantalla de inicio, o pulsa el botón de los dos rectángulos, y se queda flotando.</li></ol><p class="mu peq">Para que salte solo al salir, activa en el iPhone Ajustes → General → Imagen dentro de imagen → Iniciar PIP automáticamente.</p>', 'Activar', () => R.ponPip(true).then(() => toast('Activada. Toca el vídeo para empezar')).catch(x => toast(x.message)));
    dialogo('Ventana flotante', '<p class="mu">En el móvil la abre el propio vídeo de YouTube: ponlo a pantalla completa y sal a la pantalla de inicio.</p><p class="mu peq">Si no se queda flotando, YouTube no lo permite en ese vídeo o en tu móvil.</p>');
  },
  letra: () => { const t = R.actual(); if (t) window.open('https://www.google.com/search?q=' + enc(`letra ${t.artist} ${t.title}`), '_blank', 'noopener'); },
  seguir: () => { S.settings.seguir = S.settings.seguir === false; D.guardar(); repinta(); },
  traeryl: () => dialogo('Traer una lista de YouTube', campo('u', 'Enlace de la lista (YouTube o YouTube Music)') + '<p class="mu peq" style="margin-top:10px">En YouTube: Compartir → Copiar enlace. La lista tiene que ser pública u oculta, no privada.</p>', 'Traer', d => { const u = d.u.trim(); if (!F.ytListaEnlace(u)) return toast('Ese enlace no es de una lista que se pueda traer'); irBuscar(u); }),
  guardaryl: b => { const p = D.crearLista(b.dataset.n || 'Lista de YouTube'); D.meterEnLista(p, ctxs[0].ts); toast('Guardada en tu Biblioteca'); location.hash = '#/lista/' + p.id; },
  expandir: abreCancion, contraer: () => cierraCancion(), addactual: () => anadirA([R.actual()]),
  timer: () => dialogo('Apagar la música', [15, 30, 45, 60, 90].map(m => `<button type="button" class="op" data-act="ptimer" data-m="${m}">En ${m} minutos</button>`).join('') + '<button type="button" class="op" data-act="ptimer" data-m="fin">Al acabar esta canción</button>' + (P.timer ? '<button type="button" class="op" data-act="qtimer">Quitar temporizador</button>' : '')),
  ptimer: b => { R.ponerTimer(b.dataset.m === 'fin' ? 'fin' : +b.dataset.m); extra(); dlg.close(); }, qtimer: () => { R.quitarTimer(); dlg.close(); },
  vermas: b => { b.previousElementSibling.classList.add('toda'); b.remove(); },
  sincronizar: () => C.sincronizar(),
  salir: async b => { b.disabled = true; b.textContent = 'Guardando…'; if (!await C.salir()) { b.disabled = false; b.textContent = 'Cerrar sesión'; confirma('No se han podido guardar los últimos cambios', 'Si sales ahora, se perderá lo que aún no se ha sincronizado.', 'Salir igualmente', () => C.salir(true)); } },
  borrarcuenta: () => dialogo('¿Borrar tu cuenta?', '<p class="mu">Se eliminan tu cuenta, tus listas y tus estadísticas en todos los dispositivos. No se puede deshacer.</p><label for="d-k">Escribe tu contraseña</label><input id="d-k" type="password" name="k" autocomplete="current-password">', 'Borrar cuenta', async d => { try { R.pausar(); await C.borrarCuenta(d.k); } catch (x) { toast(x.message); } }, true),
  copiar: async b => { const i = b.parentElement.querySelector('input'); i.select(); i.setSelectionRange(0, 999); let ok; try { await navigator.clipboard.writeText(i.value); ok = true; } catch { ok = document.execCommand('copy'); } b.textContent = ok ? 'Copiado ✓' : 'Copiar'; toast(ok ? 'Copiado' : 'Mantén pulsado el texto para copiarlo'); setTimeout(() => { b.textContent = 'Copiar'; }, 2000); },
  traerlistas: async () => { const fs = await pideArchivo('.json,application/json', true); if (!fs.length) return; try { const r = await importarListas(fs); toast(`Importado: ${r.listas} ${r.listas === 1 ? 'lista' : 'listas'} y ${r.gustas} me gusta`); location.hash = '#/biblioteca'; } catch (x) { toast(x.message); } },
  traerdrive: () => G.conectado() ? traeDrive() : G.conectar(),
  bajarlista: b => {
    const id = b.dataset.id, ts = D.pistas(D.lista(id).tracks), hay = ts.filter(t => X.descargada(t.id)).length, libres = ts.filter(t => t.id.startsWith('ia:') && !X.descargada(t.id)), resto = ts.length - hay - libres.length;
    dialogo('Descargar lista', `<p>${hay} de ${nC(ts.length)} ya ${hay === 1 ? 'está' : 'están'} en este dispositivo.</p>${libres.length ? `<p class="mu">Se guardarán ${nC(libres.length)} de música libre.</p>` : ''}${resto ? `<p class="mu">${nC(resto)} ${resto === 1 ? 'viene' : 'vienen'} de YouTube, que no deja guardar el audio. Si tienes sus MP3, añádelos: ocuparán su sitio en la lista y sonarán sin conexión.</p>` : ''}<p style="margin-top:14px"><button type="button" class="btn" data-act="mp3lista" data-id="${e(id)}">Añadir mis MP3</button></p>`, libres.length ? 'Descargar' : '', async () => {
      b.disabled = true; let n = 0;
      for (const t of libres) { b.textContent = `Descargando ${n + 1} de ${libres.length}`; try { await X.descargar(t); n++; pintaBaja(t); } catch (x) { toast(x.message); break; } }
      b.disabled = false; b.textContent = 'Descargar lista'; if (n === libres.length) toast(`${n === 1 ? 'Descargada' : 'Descargadas'} ${nC(n)}`); if (b.isConnected && !dlg.open) repinta();
    });
  },
  mp3lista: async b => { const p = D.lista(b.dataset.id), fs = await pideArchivo('audio/*,.mp3,.m4a', true); if (!fs.length) return; dlg.close(); toast('Añadiendo…'); try { const r = await X.anadirMios(fs), c = X.ponEnLista(p, r.ids, id => D.pistas([id])[0]); toast(`${nC(r.ids.length)} en la lista${c ? `, ${c} en su sitio` : ''}${r.mal ? `. ${r.mal} no se ${r.mal === 1 ? 'puede' : 'pueden'} abrir` : ''}`); } catch (x) { toast(x.message); } repinta(); },
  mismp3: async () => { const fs = await pideArchivo('audio/*,.mp3,.m4a', true); if (!fs.length) return; toast('Añadiendo…'); try { const r = await X.anadirMios(fs); toast(`${r.n === 1 ? 'Añadida' : 'Añadidas'} ${nC(r.n)}${r.mal ? `. ${r.mal} no se ${r.mal === 1 ? 'puede' : 'pueden'} abrir` : ''}`); } catch (x) { toast(x.message); } repinta(); },
  bajardisco: async b => { const ts = (await F.iaAlbum(b.dataset.id)).tracks.filter(t => !X.descargada(t.id)); if (!ts.length) return toast('Ya está descargado'); dialogo('¿Quieres descargar este disco?', `<p class="mu">Se guardarán ${nC(ts.length)} en este dispositivo, en Biblioteca, carpeta «Descargadas».</p>`, 'Descargar', async () => { b.disabled = true; let n = 0; for (const t of ts) { b.textContent = `Descargando ${n + 1} de ${ts.length}`; try { await X.descargar(t); n++; pintaBaja(t); } catch (x) { toast(x.message); break; } } b.disabled = false; b.textContent = 'Descargar disco'; if (n === ts.length) toast('Disco descargado'); if (b.isConnected) repinta(); }); },
  'm-baja-audio': () => pideBajar(mt.t),
  'm-quitadesc': () => pideQuitar(mt.t),
  bajafila: (b, l) => { const t = ctxs[l.dataset.c].ts[l.dataset.i]; X.descargada(t.id) ? pideQuitar(t) : pideBajar(t); },
  bajaactual: () => { const t = R.actual(); if (!t) return; X.descargada(t.id) ? pideQuitar(t) : pideBajar(t); },
  musicactual: () => { R.pausar(); abreMusic(R.actual(), true); },
  'm-ytm': () => { R.pausar(); abreMusic(mt.t, true); },
  destino: b => { R.pausar(); S.settings.destino = b.dataset.d; D.guardar(); escena(); repinta(); toast(b.dataset.d === 'music' ? `Las canciones se abrirán en ${R.esIOS ? 'la app' : 'la web'} de YouTube Music` : 'Las canciones sonarán en FRONTEALO'); },
  cerrardlg: () => dlg.close(), recargar: () => pinta(),
  fuente: b => { fuente = b.dataset.f; const v = $('#q').value.trim(); irBuscar(v); }, periodo: b => { periodo = b.dataset.p; repinta(); },
  masgen: async b => { b.disabled = true; try { const p = +b.dataset.p, as = await F.iaGenero(b.dataset.g, p); $('#res .grid')?.insertAdjacentHTML('beforeend', as.map(x => carta(deAlbum(x))).join('')); b.dataset.p = p + 1; b.disabled = false; if (!as.length) b.remove(); } catch (x) { b.disabled = false; toast(x.message); } },
  guardaralbum: async b => { const id = b.dataset.id, g = S.albums.some(x => x.id === id); if (g) S.albums = S.albums.filter(x => x.id !== id); else { const { title, artist, art } = await F.iaAlbum(id); S.albums = [{ id, title, artist, art }, ...S.albums]; } D.guardar(); b.textContent = g ? 'Guardar disco' : 'Quitar de la biblioteca'; },
  nuevalista: b => dialogo('Nueva lista', campo('name', 'Nombre', 'Mi lista') + selCarpeta(b.dataset.f), 'Crear', d => { const p = D.crearLista(d.name.trim() || 'Mi lista', d.folder || ''); location.hash = '#/lista/' + p.id; }),
  listanueva: () => { const ts = paraAnadir; dialogo('Nueva lista', campo('name', 'Nombre', 'Mi lista') + selCarpeta(), 'Crear', d => { const p = D.crearLista(d.name.trim() || 'Mi lista', d.folder || ''); D.meterEnLista(p, ts); toast('Añadida a ' + p.name); }); },
  meter: b => { const p = D.lista(b.dataset.id), n = D.meterEnLista(p, paraAnadir); dlg.close(); toast(n ? 'Añadida a ' + p.name : 'Ya estaba en ' + p.name); },
  editlista: b => { const p = D.lista(b.dataset.id); cover = p.cover; dialogo('Editar lista', campo('name', 'Nombre', p.name) + campo('desc', 'Descripción', p.desc) + selCarpeta(p.folder) + `<label>Portada</label><button type="button" class="btn" data-act="eligeportada">${p.cover ? 'Cambiar imagen' : 'Elegir imagen'}</button> <button type="button" class="btn" data-act="eligeportada" data-gris="1">Elegir en blanco y negro</button> ${p.cover ? '<button type="button" class="btn" data-act="quitaportada">Quitar</button>' : ''}<p style="margin-top:18px"><button type="button" class="btn mal" data-act="borrarlista" data-id="${e(p.id)}">Eliminar lista</button></p>`, 'Guardar', d => { p.name = d.name.trim() || p.name; p.desc = d.desc.trim(); if ('folder' in d) p.folder = d.folder; p.cover = cover; D.guardar(); repinta(); }); },
  tocaportada: async b => { const f = await pideArchivo('image/*'); if (!f) return; try { const c = await encuadra(f); if (!c) return; D.lista(b.dataset.id).cover = c; D.guardar(); toast('Portada cambiada'); repinta(); } catch { toast('No puedo abrir esa imagen'); } },
  eligeportada: async b => { const f = await pideArchivo('image/*'); if (!f) return; try { const c = await encuadra(f, b.dataset.gris); if (!c) return; cover = c; b.textContent = 'Imagen elegida ✓'; } catch { toast('No puedo abrir esa imagen'); } }, quitaportada: b => { cover = ''; b.textContent = 'Se quitará al guardar'; },
  borrarlista: b => { const id = b.dataset.id; confirma('¿Eliminar la lista?', 'Las canciones que tengas en Me gusta no se borran.', 'Eliminar', () => { S.playlists = S.playlists.filter(p => p.id !== id); D.guardar(); location.hash = '#/biblioteca'; }); },
  nuevacarpeta: () => dialogo('Nueva carpeta', campo('name', 'Nombre', 'Mi carpeta'), 'Crear', d => { S.folders.push({ id: D.uid(), name: d.name.trim() || 'Mi carpeta' }); D.guardar(); repinta(); }),
  editcarpeta: b => { const f = S.folders.find(x => x.id === b.dataset.id); dialogo('Cambiar nombre', campo('name', 'Nombre', f.name), 'Guardar', d => { f.name = d.name.trim() || f.name; D.guardar(); repinta(); }); },
  borrarcarpeta: b => { const id = b.dataset.id; confirma('¿Eliminar la carpeta?', 'Sus listas se conservan y pasan a la biblioteca.', 'Eliminar', () => { S.folders = S.folders.filter(f => f.id !== id); S.playlists.forEach(p => { if (p.folder === id) p.folder = ''; }); D.guardar(); location.hash = '#/biblioteca'; }); },
  topanual: () => { const y = new Date().getFullYear(); R.tocar(cuenta(S.history.filter(h => h.at >= new Date(y, 0, 1))).t.slice(0, 50).map(x => x.x)); },
  quitarclave: () => { D.clave.set(''); pinta(); toast('Clave eliminada'); },
  exportar: () => { const u = URL.createObjectURL(new Blob([D.exportar()], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `frontealo-copia-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
  importar: async () => { const f = await pideArchivo('.json,application/json'); if (!f) return; try { await D.importar(await f.text()); toast('Copia importada'); location.hash = '#/biblioteca'; } catch (x) { toast(x instanceof SyntaxError ? 'Ese archivo no es una copia de FRONTEALO' : x.message); } },
  borrartodo: () => confirma('¿Borrar todos tus datos?', 'No se puede deshacer. Exporta antes una copia si quieres conservarlos.', 'Borrar todo', async () => { R.pausar(); await X.vaciar(); await D.borrarTodo(); if (C.usuario) await C.sincronizar(); location.hash = '#/'; location.reload(); }),
  'm-sig': () => { R.encolar([mt.t], true); toast('Sonará a continuación'); }, 'm-cola': () => { R.encolar([mt.t]); toast('Añadida a la cola'); }, 'm-lista': () => anadirA([mt.t]), 'm-disco': () => { location.hash = '#/disco/' + enc(mt.t.albumId); },
  'm-quita': () => { const p = D.lista(mt.ctx.lista); p.tracks = p.tracks.filter(x => x !== mt.t.id); D.guardar(); repinta(); }, 'm-sube': () => mueve(-1), 'm-baja': () => mueve(1),
  'm-copia': async () => { const t = mt.t; try { await navigator.clipboard.writeText(t.id.startsWith('yt:') ? 'https://www.youtube.com/watch?v=' + t.id.slice(3) : 'https://archive.org/details/' + enc(t.albumId)); toast('Enlace copiado'); } catch { toast('El navegador no deja copiar'); } }
};
async function bajaEnlace(f, u) {
  const b = f.querySelector('button'), di = m => { const p = $('#baj-m'); if (p) p.textContent = m; }; if (!u || bajaEnlace.ya) return; bajaEnlace.ya = b.disabled = true; di('Mirando el enlace…');
  try { const r = await descarga(u, di); di(`${nC(r.ids.length)} en Descargadas.${r.mal ? ` ${r.mal} no se ${r.mal === 1 ? 'ha' : 'han'} podido descargar.` : ''}${r.corta ? ' Se bajan 200 como máximo de cada vez.' : ''}`); toast(`${nC(r.ids.length)} en Descargadas`); if (f.isConnected) f.reset(); }
  catch (x) { di(x.message + (x.drive ? ': en esta misma página, en «Tu carpeta de Google Drive», y vuelve a pegar el enlace.' : '')); } finally { bajaEnlace.ya = b.disabled = false; }
}
const irBuscar = q => { const h = '#/buscar' + (q ? '/' + enc(q) : ''); location.hash === h ? pinta() : location.hash = h; };
document.addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (!ev.target.closest('#menu') || b) { if (b?.dataset.act !== 'menu') cierraMenu(); } if (b) A[b.dataset.act]?.(b, b.closest('.t')); });
view.addEventListener('dblclick', ev => { const l = ev.target.closest('.t'); if (l && !ev.target.closest('button,a')) A.tocar(null, l); });
view.addEventListener('click', ev => { const l = ev.target.closest('.t'); if (l && matchMedia('(hover:none)').matches && !ev.target.closest('button,a')) A.tocar(null, l); });
for (const k of ['pointerover', 'focusin']) view.addEventListener(k, ev => { const b = ev.target.closest('[data-dato]'); if (b) $('#dato').textContent = b.dataset.dato; });
document.addEventListener('submit', ev => { const f = ev.target, k = f.dataset.form, d = Object.fromEntries(new FormData(f));
  if (k === 'dlg') { const g = alEnviar; ev.preventDefault(); dlg.close(); g?.(d); }
  else {
    ev.preventDefault();
    if (k === 'buscar') irBuscar(d.q.trim());
    if (k === 'bajador') bajaEnlace(ev.target, d.u.trim());
    if (k === 'clave' && d.k.trim()) { D.clave.set(d.k.trim()); pinta(); toast('Clave guardada en este dispositivo'); }
    if (k === 'puente') { S.settings.puenteYT = d.u.trim(); D.guardar(); R.pausar(); escena(); pinta(); toast('Servidor de audio guardado'); }
  }
});
document.addEventListener('input', ev => { if (ev.target.id === 'vol') R.volumen(+ev.target.value); if (ev.target.id === 'seek') R.irA(ev.target.value / 1000 * P.dur); if (ev.target.id === 'region') { S.settings.region = ev.target.value; D.guardar(); } });
document.addEventListener('keydown', ev => {

  if (ev.key === 'Escape' && !dlg.open) { cierraMenu(); cierraCancion(); }
  if (document.body.classList.contains('cerrado') || dlg.open || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.matches('input,textarea,select')) return;
  const k = ev.key.toLowerCase(); if (k === ' ' && ev.target.closest('button,a,summary')) return;
  const f = { ' ': () => R.alternar(), arrowright: () => ev.shiftKey ? R.siguiente() : R.irA(P.time + 10), arrowleft: () => ev.shiftKey ? R.anterior() : R.irA(P.time - 10), arrowup: () => { R.volumen(Math.min(1, S.settings.volume + .05)); extra(); }, arrowdown: () => { R.volumen(Math.max(0, S.settings.volume - .05)); extra(); }, m: A.silencio, l: A.gustaactual, s: () => R.aleatorio(), r: () => R.repetir(), '/': () => { location.hash = '#/buscar'; setTimeout(() => $('#q')?.focus(), 50); } }[k];
  if (f) { ev.preventDefault(); f(); }
});

D.alFallar(() => toast('No se han podido guardar los cambios en este dispositivo'));
const uid = await C.iniciar();
await X.iniciar().catch(() => {});
try { await D.abrir(uid); } catch { toast('Este navegador no permite guardar datos'); }
const deDrive = G.recoge(); C.abrirPuerta(); D.alCambiarFuera(repinta); escena(); pinta();
C.empezarSync(q => { if (q === 'sync') { const s = $('#sinc'); if (s) s.textContent = sinc(); } else if (!dlg.open && !document.activeElement?.matches('input')) { repinta(); cola(); controles(); } }, () => [...R.Q().items.map(x => x.id), ...X.ids()]);
 F.refrescarYT().catch(() => {});
if (deDrive) deDrive.ok ? A.traerdrive() : toast(deDrive.error);
ponLista().then(si => { if (si) { if (!dlg.open && !document.activeElement?.matches('input')) repinta(); toast('Hay música nueva en tu Biblioteca'); } }).catch(() => {});
// Una portada que no carga (sin conexión, por ejemplo) se cambia por el logo.
document.addEventListener('error', ev => { const i = ev.target; if (i.tagName === 'IMG' && !i.src.includes('/icons/')) i.src = i.id === 'art' ? 'icons/icon-512.png' : 'icons/marca.png'; }, true);
// Portadas y novedades: se miran al abrir, al volver a la app y cada poco mientras está a la vista.
{
  const libre = () => !$('dialog[open]') && !document.activeElement?.matches('input'); let hechas = 0;
  const cambia = t => { document.querySelectorAll(`.t[data-id="${CSS.escape(t.id)}"] .pt img`).forEach(i => { i.src = t.art; }); if (R.actual()?.id === t.id) $('#art').src = R.grande(t.art); hechas++; };
  const mira = async () => {
    if (document.hidden) return; hechas = 0; await portadas(cambia); if (hechas && libre()) { repinta(); cola(); }
    const n = await novedades(); if (n !== null && libre()) repinta(); if (n) toast(`${n} ${n === 1 ? 'novedad' : 'novedades'} de tus artistas en Biblioteca`);
  };
  setTimeout(mira, 1500); setInterval(mira, 30000); addEventListener('online', mira); document.addEventListener('visibilitychange', mira);
}
// Actualización automática: si hay versión nueva y no suena nada, se recarga sola; si no, al pausar.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker; let nueva = false, habia = !!sw.controller;
  const aplica = () => { if (nueva && !P.playing && !P.cargando && !$('dialog[open]') && !document.activeElement?.matches('input')) { nueva = false; D.guardarYa().finally(() => location.reload()); } };
  sw.addEventListener('controllerchange', () => { if (habia) { nueva = true; aplica(); } habia = true; });
  R.alPlayer(k => k === 'estado' && setTimeout(aplica, 1500));
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { const mira = () => { if (!document.hidden) { r.update().catch(() => {}); aplica(); } }; document.addEventListener('visibilitychange', mira); setInterval(mira, 1800000); }).catch(() => {});
}
