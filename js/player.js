import { S, pista, recordar, guardar } from './store.js';
import { iaAudio } from './sources.js';
import { resolver } from './importar.js';
import { descargada, audioDe } from './descargas.js';

const oyentes = new Set();
export const alPlayer = f => oyentes.add(f);
const avisa = (tipo, dato) => oyentes.forEach(f => f(tipo, dato));
export const P = { playing: false, time: 0, dur: 0, cargando: false, timer: null };
// Las portadas del catálogo tienen una versión más grande para el reproductor y la pantalla de bloqueo.
export const grande = u => /dzcdn\.net/.test(u || '') ? u.replace('250x250', '500x500') : u;
export const Q = () => S.queue;
export const actual = () => pista(Q().items[Q().idx]?.id);
export const enMusic = () => S.settings.destino === 'music'; // las canciones de YouTube se abren en YouTube Music
const esYT = t => !/^(ia|mp):/.test(t?.id || ''); // YouTube o importada (que se busca en YouTube)

// ---- motor de audio (música libre)
const audio = new Audio(); audio.preload = 'auto';
let local = null, motor = null, oido = 0, contada = false, ultimo = 0, errores = 0, cargada = null;
audio.ontimeupdate = () => motor === 'ia' && tick(audio.currentTime, audio.duration);
audio.onplaying = () => motor === 'ia' && estado(true);
audio.onpause = () => motor === 'ia' && !audio.ended && estado(false);
audio.onwaiting = () => { P.cargando = true; avisa('estado'); };
audio.onended = () => motor === 'ia' && fin();
audio.onerror = () => motor === 'ia' && audio.getAttribute('src') && fallo('No se ha podido cargar esta canción');

// ---- motor de YouTube (reproductor oficial, siempre visible)
let ytp, ytListo;
// En el iPhone, con «playsinline» a 0 YouTube abre el vídeo en el reproductor del sistema, que es el que tiene PiP.
export const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const modoPip = () => esIOS && localStorage.getItem('pip:iphone') === '1';
export async function ponPip(si) {
  si ? localStorage.setItem('pip:iphone', '1') : localStorage.removeItem('pip:iphone');
  if (!ytp) return avisa('flotante');
  // El reproductor se crea de nuevo, porque YouTube solo lee esa opción al empezar.
  const t = P.time, id = cargada, suyo = motor === 'yt' && id?.startsWith('yt:'); ytp.destroy(); ytp = ytListo = null; P.playing = P.cargando = false; avisa('flotante'); avisa('estado');
  const y = await youtube(); y.setVolume(S.settings.volume * 100); if (suyo && cargada === id) y.cueVideoById(id.slice(3), t);
}
const opcionesYT = alListo => ({ width: '100%', height: '100%', playerVars: { playsinline: modoPip() ? 0 : 1, rel: 0, origin: location.origin },
  events: { onReady: alListo, onStateChange: e => {
    if (motor !== 'yt' || e.target !== ytp) return;
    if (e.data === 1) estado(true); else if (e.data === 2) estado(false); else if (e.data === 0) fin();
    else if (e.data === 3) { P.cargando = true; avisa('estado'); }
  }, onError: e => motor === 'yt' && e.target === ytp && fallo('Este vídeo no permite reproducirse fuera de YouTube') } });
function youtube() {
  if (ventana) return flotaListo;
  return ytListo ||= new Promise((ok, ko) => {
    const crea = () => { ytp = new YT.Player('yt', opcionesYT(() => ok(ytp))); };
    if (window.YT?.Player) return crea();
    window.onYouTubeIframeAPIReady = crea;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ytListo = null; s.remove(); ko(new Error('No se puede conectar con YouTube')); };
    document.head.append(s);
  });
}
// Ventana flotante: el reproductor oficial, entero y a la vista, encima de las demás ventanas.
let ventana = null, flotaListo = null;
export const flotando = () => !!ventana;
export const hayFlotante = () => 'documentPictureInPicture' in window;
export async function flotante() {
  if (ventana) return ventana.close();
  if (motor !== 'yt' || !ytp || !cargada?.startsWith('yt:')) return;
  const v = await documentPictureInPicture.requestWindow({ width: 460, height: 300 }), base = ytp, id = cargada, seg = P.time, suena = P.playing || P.cargando, d = v.document;
  ventana = v; ytp = null; base.pauseVideo(); if (suena) { P.playing = false; P.cargando = true; }
  // Dentro va una página propia, para que YouTube sepa desde qué web se reproduce.
  d.title = 'FRONTEALO'; d.body.style.cssText = 'margin:0;height:100vh;background:#000;overflow:hidden'; const m = d.createElement('iframe'); m.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; m.style.cssText = 'width:100%;height:100%;border:0;display:block';
  flotaListo = new Promise((ok, ko) => {
    m.onload = () => {
      const w = m.contentWindow, s = w.document.createElement('script');
      w.onYouTubeIframeAPIReady = () => { const y = new w.YT.Player('yt', opcionesYT(() => { if (ventana !== v) return; ytp = y; y.setVolume(S.settings.volume * 100); ok(y);
        if (cargada === id) suena ? y.loadVideoById(id.slice(3), seg) : y.cueVideoById(id.slice(3), seg); })); };
      s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ko(new Error('No se puede conectar con YouTube')); v.close(); }; w.document.head.append(s);
    };
    m.src = new URL('flotante.html', location.href.split(/[?#]/)[0]).href; d.body.append(m);
  }); flotaListo.catch(() => {});
  // Al cerrarla, la canción sigue en la app por donde iba.
  v.addEventListener('pagehide', () => {
    const t = P.time, sigue = P.playing || P.cargando; ventana = flotaListo = null; ytp = base; avisa('flotante');
    if (motor === 'yt' && cargada?.startsWith('yt:')) { P.playing = false; P.cargando = sigue; const i = cargada.slice(3); volumen(S.settings.volume); sigue ? base.loadVideoById(i, t) : base.cueVideoById(i, t); avisa('estado'); }
  });
  avisa('flotante');
}
setInterval(() => { if (motor === 'yt' && P.playing && ytp?.getCurrentTime) tick(ytp.getCurrentTime(), ytp.getDuration()); }, 500);

function estado(p) { P.playing = p; P.cargando = false; if (p) errores = 0; ultimo = P.time; avisa('estado'); sesion(); }
function tick(t, d) {
  const paso = t - ultimo; ultimo = t;
  if (P.playing && paso > 0 && paso < 2.5) oido += paso;
  P.time = t; if (d && isFinite(d)) P.dur = d;
  miraTimer(); if (motor === 'ia' && P.dur && P.dur - t < 40) prepara();
  const a = actual();
  if (a && !a.dur && P.dur) { a.dur = Math.round(P.dur); guardar(); }
  if (!contada && a && (oido >= 30 || (P.dur > 5 && oido >= P.dur / 2))) { contada = true; S.history.push({ id: a.id, at: Date.now(), s: Math.round(oido) }); }
  else if (contada && Math.floor(oido) % 10 === 0) anota();
  avisa('tiempo');
}
// Con la pantalla apagada, un silencio largo entre canciones puede hacer que el móvil duerma la app:
// la siguiente se descarga antes de que acabe esta.
let previa = null, lista = null; // lista: el siguiente audio guardado en el dispositivo, ya leído
function prepara() {
  const q = Q(); if (q.repeat === 'one') return;
  const n = q.items.slice(q.idx + 1).map(x => pista(x.id)).find(t => t && !(esYT(t) && (document.hidden || enMusic()))) || (q.repeat === 'all' ? pista(q.items[0].id) : null);
  if (n && n.id !== cargada && (descargada(n.id) || n.id.startsWith('mp:'))) {
    if (lista?.id !== n.id) { const x = lista = { id: n.id, b: null }; audioDe(n.id).then(b => { x.b = b; }, () => { if (lista === x) lista = null; }); }
    return;
  }
  if (!n || esYT(n) || descargada(n.id) || n.id.startsWith('mp:') || n.id === cargada || previa?.id === n.id) return;
  const a = new Audio(); a.preload = 'auto'; a.muted = true; a.src = iaAudio(n); previa = { id: n.id, a };
}
function anota() { if (contada) { const h = S.history.at(-1); if (h && h.id === cargada) { h.s = Math.round(oido); guardar(); } } }
function fallo(msg) {
  P.playing = P.cargando = false; avisa('estado'); avisa('error', msg);
  if (++errores < 4 && Q().idx < Q().items.length - 1) { const id = cargada; setTimeout(() => cargada === id && siguiente(true), 1800); }
}
function fin() {
  anota();
  if (P.timer?.fin) { quitarTimer(); P.playing = false; P.time = 0; cargada = null; return avisa('estado'); }
  if (Q().repeat === 'one') { oido = 0; contada = false; ultimo = 0; return cargar(true); }
  siguiente(true);
}

async function cargar(play = true) {
  let t = actual(); if (!t) return;
  anota(); oido = 0; contada = false; ultimo = 0; cargada = t.id;
  Object.assign(P, { time: 0, dur: t.dur || 0, playing: false, cargando: play });
  if (esYT(t) && enMusic()) {
    motor = null; cargada = null; P.cargando = false; audio.pause(); ytp?.stopVideo?.(); guardar(); avisa('pista'); if (play) avisa('music', t); return;
  }
  if (esYT(t)) {
    motor = 'yt'; audio.pause(); avisa('pista');
    if (t.id.startsWith('im:')) {
      ytp?.stopVideo?.(); const im = t.id;
      try { t = await resolver(t); avisa('resuelta'); if (cargada !== im) return; cargada = t.id; avisa('pista'); }
      catch (e) { if (cargada === im) { errores = 9; fallo(e.message); cargada = null; } return; }
    }
    try { const y = await youtube(); if (cargada !== t.id || motor !== 'yt') return;
      volumen(S.settings.volume); play ? y.loadVideoById(t.id.slice(3)) : y.cueVideoById(t.id.slice(3));
      // En iPhone el primer vídeo no arranca solo: hay que tocarlo.
      const id = t.id; if (play) setTimeout(() => { if (cargada === id && motor === 'yt' && !P.playing && [-1, 5].includes(y.getPlayerState?.()) && !(y.getCurrentTime?.() > .5)) { // si el tiempo avanza, es un anuncio
        P.cargando = false; avisa('estado'); avisa('toca'); } }, 3500);
    } catch (e) { fallo(e.message); }
  } else {
    motor = 'ia'; ytp?.stopVideo?.(); ventana?.close(); avisa('pista');
    if (descargada(t.id) || t.id.startsWith('mp:')) {
      let b = lista?.id === t.id && lista.b; lista = null; // con el móvil bloqueado no hay que esperar: empieza al momento
      if (!b) { audio.pause(); b = await audioDe(t.id).catch(() => null); if (cargada !== t.id) return; }
      if (!b) return fallo('Este MP3 está guardado en otro dispositivo');
      if (local) URL.revokeObjectURL(local); audio.src = local = URL.createObjectURL(b);
    } else audio.src = iaAudio(t);
    volumen(S.settings.volume);
    if (play) audio.play().catch(e => { if (e.name === 'NotAllowedError') estado(false); });
  }
  sesion(); guardar();
}

// ---- controles
export function tocar(ts, i = 0) {
  if (!ts.length) return; ts = ts.map(recordar);
  const q = Q(); q.items = ts.map((t, k) => ({ id: t.id, k })); q.idx = i;
  if (q.shuffle) mezcla(); errores = 0; cargar();
}
export function alternar() {
  const t = actual(); if (!t) return;
  if (cargada !== t.id) return cargar();
  if (motor === 'ia') audio.paused ? audio.play().catch(() => {}) : audio.pause();
  else if (ytp?.getPlayerState) P.playing ? ytp.pauseVideo() : ytp.playVideo();
}
export const pausar = () => P.playing && alternar();
export function siguiente(auto) {
  const q = Q(); if (!q.items.length) return;
  // YouTube no puede sonar en segundo plano: con la app oculta se pasa a la siguiente canción libre.
  if (auto && motor === 'ia' && (document.hidden || enMusic())) {
    const vale = x => !esYT(pista(x.id)), j = q.items.findIndex((x, i) => i > q.idx && vale(x)), k = j < 0 && q.repeat === 'all' ? q.items.findIndex(vale) : j;
    if (k >= 0) { q.idx = k; return cargar(); }
    // Ya no queda nada que pueda sonar de fondo: sigue con tus propios MP3.
    if (S.settings.seguir !== false && q.repeat === 'off') {
      const mios = Object.keys(S.tracks).filter(i => i.startsWith('mp:') && i !== cargada && descargada(i)), hechas = new Set(q.items.map(x => x.id)), r = mios.filter(i => !hechas.has(i));
      const pon = r.length ? r : mios; for (let i = pon.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pon[i], pon[j]] = [pon[j], pon[i]]; }
      if (pon.length) { encolar(pon.map(pista), true); q.idx++; return cargar(); }
    }
  }
  if (q.idx < q.items.length - 1) q.idx++;
  else if (q.repeat === 'all' || !auto) q.idx = 0;
  else { P.playing = false; P.time = 0; cargada = null; return avisa('estado'); }
  cargar();
}
export function anterior() { if (P.time > 4 || Q().idx <= 0) return irA(0); Q().idx--; cargar(); }
export function irA(s) {
  s = Math.max(0, Math.min(s, P.dur || 0)); if (cargada == null) return;
  if (motor === 'ia') audio.currentTime = s; else ytp?.seekTo?.(s, true);
  P.time = ultimo = s; avisa('tiempo'); posicion();
}
export function volumen(v) {
  S.settings.volume = v; audio.volume = v; ytp?.setVolume?.(v * 100); if (v > 0) ytp?.unMute?.(); guardar(); avisa('volumen');
}
// Enviar el sonido a otro altavoz: lo ofrece Safari, y solo con lo que suena sin vídeo.
audio.setAttribute('x-webkit-airplay', 'allow');
export const hayAirplay = () => motor === 'ia' && !!audio.webkitShowPlaybackTargetPicker;
export const airplay = () => audio.webkitShowPlaybackTargetPicker?.();
let antes = 0.8;
export function silencio() { const v = S.settings.volume; if (v) { antes = v; volumen(0); } else volumen(antes); }
function mezcla() {
  const q = Q(), [c] = q.items.splice(q.idx, 1), r = q.items;
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  q.items = [c, ...r]; q.idx = 0;
}
export function aleatorio(v = !Q().shuffle) {
  const q = Q(); q.shuffle = v;
  if (q.items.length && q.idx >= 0) { if (v) mezcla(); else { const c = q.items[q.idx]; q.items.sort((a, b) => a.k - b.k); q.idx = q.items.indexOf(c); } }
  guardar(); avisa('cola');
}
export function repetir() { const q = Q(); q.repeat = { off: 'all', all: 'one', one: 'off' }[q.repeat]; guardar(); avisa('cola'); }
export function encolar(ts, ya) {
  if (Q().idx < 0) return tocar(ts);
  ts = ts.map(recordar); const q = Q(), pos = ya ? q.idx + 1 : q.items.length, base = ya ? q.items[q.idx].k : Math.max(...q.items.map(x => x.k));
  q.items.splice(pos, 0, ...ts.map((t, i) => ({ id: t.id, k: base + (i + 1) / (ts.length + 1) }))); guardar(); avisa('cola');
}
export function saltarA(i) { Q().idx = i; cargar(); }
export function quitarCola(i) { const q = Q(); if (i === q.idx) return; q.items.splice(i, 1); if (i < q.idx) q.idx--; guardar(); avisa('cola'); }
export function moverCola(i, d) {
  const q = Q(), a = q.items, j = i + d; if (j <= q.idx || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]]; [a[i].k, a[j].k] = [a[j].k, a[i].k]; guardar(); avisa('cola');
}
export function vaciarCola() { const q = Q(); q.items = q.items.slice(0, q.idx + 1); guardar(); avisa('cola'); }

// ---- temporizador
export function ponerTimer(min) {
  quitarTimer();
  if (min === 'fin') P.timer = { fin: true };
  else P.timer = { hasta: Date.now() + min * 6e4, id: setInterval(() => { miraTimer(); avisa('timer'); }, 1000) };
  avisa('timer');
}
function miraTimer() { if (P.timer?.hasta && Date.now() >= P.timer.hasta) { quitarTimer(); pausar(); } }
export function quitarTimer() { clearInterval(P.timer?.id); P.timer = null; avisa('timer'); }

// ---- controles del sistema (pantalla de bloqueo, auriculares)
function sesion() {
  const m = navigator.mediaSession, t = actual(); if (!m || !t || motor !== 'ia') return;
  m.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album || '', artwork: t.art ? [{ src: grande(t.art) }] : [] });
  m.playbackState = P.playing || P.cargando ? 'playing' : 'paused'; posicion();
}
function posicion() { if (motor === 'ia' && P.dur) try { navigator.mediaSession.setPositionState({ duration: P.dur, position: Math.min(P.time, P.dur), playbackRate: 1 }); } catch {} }
if ('mediaSession' in navigator) for (const [a, f] of Object.entries({ play: () => P.playing || alternar(), pause: pausar, nexttrack: () => siguiente(document.hidden), previoustrack: anterior, seekto: e => irA(e.seekTime) }))
  try { navigator.mediaSession.setActionHandler(a, f); } catch {}
