// Trae la música de la carpeta «FRONTEALO» del Google Drive de quien entra. Solo lectura.
// El permiso dura una hora y se queda en esta pestaña: no se guarda ni se envía a nadie más que a Google.
import { drive } from './config.js';
import { S, lista, guardar } from './store.js';
import * as X from './descargas.js';
export const CARPETA = 'FRONTEALO', FAMOSA = 'famosa', hayDrive = !!drive;
const API = 'https://www.googleapis.com/drive/v3/files', KE = 'drive:estado', KT = 'drive:permiso', KH = 'drive:hechos';
const lee = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
const permiso = () => { const p = lee(sessionStorage, KT); return p && p.hasta > Date.now() ? p.token : ''; };
export const conectado = () => !!permiso();

export function conectar() {
  const estado = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(KE, JSON.stringify({ estado, at: Date.now() }));
  location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: drive, redirect_uri: new URL('./', location.href.split(/[?#]/)[0]).href, response_type: 'token', scope: 'https://www.googleapis.com/auth/drive.readonly', state: estado, prompt: 'select_account' });
}
// Al volver de Google, los datos llegan detrás de la almohadilla. Devuelve null si no se viene de allí.
export function recoge() {
  const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') || !(h.has('access_token') || h.has('error'))) return null;
  const e = lee(localStorage, KE); localStorage.removeItem(KE);
  history.replaceState(null, '', location.pathname + '#/ajustes');
  if (!e || e.estado !== h.get('state') || Date.now() - e.at > 900000) return { error: 'La conexión con Drive ha caducado. Prueba otra vez.' };
  if (h.has('error')) return { error: h.get('error') === 'access_denied' ? 'No se ha dado permiso para ver Drive' : 'Google no ha podido conectar Drive' };
  if (!(h.get('scope') || '').includes('drive.readonly')) return { error: 'Falta marcar el permiso para ver Drive' };
  sessionStorage.setItem(KT, JSON.stringify({ token: h.get('access_token'), hasta: Date.now() + (+h.get('expires_in') - 60) * 1000 }));
  if (!lista(FAMOSA)) { S.playlists.unshift({ id: FAMOSA, name: 'FAMOSA', desc: 'La música de tu carpeta FRONTEALO de Google Drive', cover: '', folder: '', tracks: [], at: Date.now() }); guardar(); }
  history.replaceState(null, '', location.pathname + '#/lista/' + FAMOSA);
  return { ok: true };
}
async function pide(u) {
  let r; try { r = await fetch(u, { headers: { Authorization: 'Bearer ' + permiso() } }); } catch { throw new Error('Sin conexión con Google Drive'); }
  if (r.status === 401) { sessionStorage.removeItem(KT); throw new Error('El permiso de Drive ha caducado. Pulsa «Traer de Drive» otra vez.'); }
  if (!r.ok) throw new Error('Google Drive no ha respondido bien (' + r.status + ')');
  return r;
}
async function busca(q) {
  const todo = []; let p = '';
  do { const d = await (await pide(API + '?' + new URLSearchParams({ q, pageSize: 1000, orderBy: 'name', fields: 'nextPageToken,files(id,name,mimeType,size)', ...(p && { pageToken: p }) }))).json(); todo.push(...d.files); p = d.nextPageToken; } while (p);
  return todo;
}
export async function nuevas() {
  const cs = await busca(`name = '${CARPETA}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false and 'me' in owners`);
  if (!cs.length) throw new Error(`No hay ninguna carpeta «${CARPETA}» en ese Drive. ¿Has entrado con la cuenta correcta?`);
  const fs = (await busca(`(${cs.map(c => `'${c.id}' in parents`).join(' or ')}) and trashed = false`)).filter(f => f.mimeType.startsWith('audio/') || /\.(mp3|m4a|aac|wav|flac|ogg)$/i.test(f.name));
  const h = lee(localStorage, KH) || {};
  // Lo que ya está en el dispositivo vuelve a la lista si se había perdido; el resto está por traer.
  const p = lista(FAMOSA), faltan = []; for (const f of fs) if (h[f.id] && X.descargada(h[f.id])) { if (!p.tracks.includes(h[f.id])) p.tracks.push(h[f.id]); } else faltan.push(f);
  guardar(); return { total: fs.length, faltan, bytes: faltan.reduce((n, f) => n + (+f.size || 0), 0) };
}
export async function trae(f) {
  const b = await (await pide(`${API}/${encodeURIComponent(f.id)}?alt=media`)).blob();
  const r = await X.anadirMios([new File([b], f.name, { type: f.mimeType.startsWith('audio/') ? f.mimeType : 'audio/mpeg' })]); if (!r.ids.length) return false;
  const p = lista(FAMOSA), h = lee(localStorage, KH) || {}; h[f.id] = r.ids[0]; localStorage.setItem(KH, JSON.stringify(h));
  if (p && !p.tracks.includes(r.ids[0])) p.tracks.push(r.ids[0]); guardar(); return r.ids[0];
}
// Para el descargador: los audios de una carpeta (o un archivo suelto) por su enlace.
const esAudio = f => f.mimeType.startsWith('audio/') || /\.(mp3|m4a|aac|wav|flac|ogg)$/i.test(f.name);
export async function contenido(id) {
  const f = await (await pide(`${API}/${encodeURIComponent(id)}?` + new URLSearchParams({ fields: 'id,name,mimeType,size', supportsAllDrives: true }))).json();
  if (f.mimeType !== 'application/vnd.google-apps.folder') return { nom: f.name, fs: esAudio(f) ? [f] : [] };
  return { nom: f.name, fs: (await busca(`'${f.id}' in parents and trashed = false`)).filter(esAudio) };
}
export async function guarda(f) {
  const b = await (await pide(`${API}/${encodeURIComponent(f.id)}?alt=media&supportsAllDrives=true`)).blob();
  return (await X.anadirMios([new File([b], f.name, { type: f.mimeType.startsWith('audio/') ? f.mimeType : 'audio/mpeg' })])).ids[0];
}
