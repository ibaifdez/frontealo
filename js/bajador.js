// Descargador de Ajustes: guarda en «Descargadas» el audio de un enlace, o todos los que haya en una carpeta.
// Vale para archivos de audio, carpetas de Drive, música libre de Internet Archive y carpetas web abiertas.
import { iaAlbum } from './sources.js';
import * as X from './descargas.js';
import * as G from './drive.js';
const AUDIO = /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i, MAX = 200;
const NO = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|googlevideo\.com|spotify\.com|scdn\.co|soundcloud\.com|sndcdn\.com|deezer\.com|dzcdn\.net|tidal\.com|music\.apple\.com|music\.amazon\.\w+)$|y2mate|ytmp3|yt1s|mp3juice|savefrom|snaptube|spotdown|spotifydown|spotifymate|cobalt\.tools|cnvmp3/i;
const nombre = u => { let n = u.pathname.split('/').pop(); try { n = decodeURIComponent(n); } catch {} return n || 'audio.mp3'; };
async function trae(u) {
  let r; try { r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch { throw new Error('Esa web no deja que la app descargue de ella. Baja el archivo con el navegador y añádelo como MP3 propio, o mételo en tu carpeta de Drive.'); }
  if (!r.ok) throw new Error(r.status === 404 ? 'Ese archivo ya no existe' : `Esa web no ha dejado descargarlo (${r.status})`); return r;
}
async function archivo(r, nom) {
  const b = await r.blob(), x = await X.anadirMios([new File([b], nom, { type: /^audio\//.test(b.type) ? b.type.split(';')[0] : 'audio/mpeg' })]);
  if (!x.ids.length) throw new Error('Ese archivo no es un audio que se pueda reproducir'); return x.ids[0];
}
// Devuelve { nom, piezas: [{ nom, baja }] } sin haber descargado todavía las canciones de una carpeta.
export async function mira(txt) {
  let u; try { u = new URL(/^https?:\/\//i.test(txt.trim()) ? txt.trim() : 'https://' + txt.trim()); } catch { throw new Error('Eso no parece un enlace'); }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.') && u.hostname !== 'localhost') throw new Error('Eso no parece un enlace');
  if (NO.test(u.hostname)) throw new Error('De esa web no se puede descargar el audio. Vale con archivos de audio, carpetas de Drive y música libre.');
  if (u.protocol === 'http:' && u.hostname !== 'localhost') u.protocol = 'https:';
  if (u.hostname === 'drive.google.com') {
    const id = /\/(?:folders|file\/d)\/([\w-]{10,})/.exec(u.pathname)?.[1] || u.searchParams.get('id'); if (!id) throw new Error('Copia el enlace de la carpeta o del archivo desde Drive, con «Compartir»');
    if (!G.conectado()) throw Object.assign(new Error('Primero conecta tu Drive'), { drive: true });
    const { nom, fs } = await G.contenido(id); return { nom, piezas: fs.map(f => ({ nom: f.name, baja: () => G.guarda(f) })) };
  }
  if (/(^|\.)archive\.org$/.test(u.hostname)) {
    const m = /^\/(?:details|download|embed)\/([^/]+)(?:\/(.+))?/.exec(u.pathname); if (!m) throw new Error('Copia el enlace del disco en Internet Archive');
    const a = await iaAlbum(decodeURIComponent(m[1])); if (!/creativecommons|publicdomain/i.test(a.license || '')) throw new Error('Ese disco no indica una licencia libre, así que no se descarga');
    const f = m[2] && decodeURIComponent(m[2]), ts = f && AUDIO.test(f) ? a.tracks.filter(t => t.id.endsWith('/' + f)) : a.tracks;
    return { nom: a.title, piezas: ts.map(t => ({ nom: t.title, baja: async () => { await X.descargar(t); return t.id; } })) };
  }
  const r = await trae(u), tipo = r.headers.get('content-type') || '';
  if (/text\/html/i.test(tipo)) {
    // Carpeta web: solo los audios que cuelgan de la misma dirección.
    const base = new URL(r.url || u), d = new DOMParser().parseFromString(await r.text(), 'text/html'), raiz = base.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
    const us = [...new Set([...d.querySelectorAll('a[href]')].map(a => { try { return new URL(a.getAttribute('href'), base).href.split('#')[0]; } catch { return ''; } }).filter(h => h.startsWith(raiz) && AUDIO.test(new URL(h).pathname)))].map(h => new URL(h));
    return { nom: nombre(new URL(raiz.replace(/\/$/, ''))) , piezas: us.map(x => ({ nom: nombre(x), baja: async () => archivo(await trae(x), nombre(x)) })) };
  }
  if (!/^(audio\/|application\/(octet-stream|ogg)|binary\/)/i.test(tipo) && !AUDIO.test(u.pathname)) { r.body?.cancel(); throw new Error('Ese enlace no lleva a un audio ni a una carpeta con audios'); }
  return { nom: nombre(u), piezas: [{ nom: nombre(u), baja: () => archivo(r, nombre(u)) }] };
}
export async function descarga(txt, avisa) {
  const { nom, piezas } = await mira(txt); if (!piezas.length) throw new Error('No hay ningún audio en ese enlace');
  const ps = piezas.slice(0, MAX), ids = []; let mal = 0, por = '';
  for (const [i, p] of ps.entries()) { avisa(`Descargando ${i + 1} de ${ps.length}: ${p.nom}`); try { const id = await p.baja(); id ? ids.push(id) : mal++; } catch (x) { mal++; por = x.message; } }
  if (!ids.length) throw new Error(por || 'No se ha podido descargar'); return { nom, ids: [...new Set(ids)], mal, corta: piezas.length > MAX };
}
