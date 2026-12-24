// Cuentas (Firebase Authentication) y sincronización (Firestore).
import { firebase as CFG } from './config.js';
import * as D from './store.js';
import { canon, datosDe, fusionar } from './fusion.js';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const local = location.hostname === 'localhost', emu = local && localStorage.getItem('fb_emu');
const cfg = emu ? { apiKey: 'demo', projectId: 'demo-frontealo' } : CFG;
export const activa = !!cfg;
export let usuario = null;
let A, F, auth, db, listo;
const caja = document.querySelector('#puerta');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const MSG = { 'auth/invalid-email': 'Ese correo no es válido.', 'auth/missing-password': 'Escribe tu contraseña.', 'auth/invalid-credential': 'El correo o la contraseña no son correctos.', 'auth/wrong-password': 'El correo o la contraseña no son correctos.', 'auth/user-not-found': 'El correo o la contraseña no son correctos.', 'auth/email-already-in-use': 'Ya hay una cuenta con ese correo. Prueba a entrar.', 'auth/weak-password': 'Elige una contraseña más larga.', 'auth/password-does-not-meet-requirements': 'Elige una contraseña más segura.', 'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.', 'auth/network-request-failed': 'No hay conexión. Inténtalo de nuevo.', 'auth/user-disabled': 'Esta cuenta está desactivada.', 'auth/operation-not-allowed': 'El registro con correo no está activado todavía.', 'auth/quota-exceeded': 'Hoy no se pueden enviar más correos. Prueba mañana.' };
const texto = x => MSG[x?.code] || 'Algo ha fallado. Inténtalo de nuevo.';
export const PRIVACIDAD = 'Tu correo y tus listas, me gusta y estadísticas se guardan en Firebase, un servicio de Google, para que puedas entrar y tener lo mismo en todos tus dispositivos. No se usan para publicidad. Puedes borrar la cuenta y sus datos en Ajustes. Debes tener al menos 14 años.';

// ---------- pantallas de acceso
let modo = 'entrar', correo = '', espera = 0, reloj;
const cCorreo = () => `<label for="p-c">Correo</label><input id="p-c" name="correo" type="email" autocomplete="email" inputmode="email" required value="${e(correo)}">`;
const cClave = (ac, l = 'Contraseña') => `<label for="p-k">${l}</label><input id="p-k" name="clave" type="password" autocomplete="${ac}" required ${ac === 'new-password' ? 'minlength="8"' : ''}>`;
const liga = (m, t) => `<button type="button" class="lk" data-p="${m}">${t}</button>`;
const PANT = {
  entrar: () => `<h1>Entra en FRONTEALO</h1>${cCorreo()}${cClave('current-password')}<button class="btn pri">Entrar</button><p>${liga('olvido', 'He olvidado la contraseña')}</p><p>¿No tienes cuenta? ${liga('registro', 'Regístrate')}</p>`,
  registro: () => `<h1>Crea tu cuenta</h1>${cCorreo()}${cClave('new-password', 'Contraseña (8 caracteres como mínimo)')}<label for="p-r">Repite la contraseña</label><input id="p-r" name="rep" type="password" autocomplete="new-password" required><button class="btn pri">Crear cuenta</button><p class="peq">${PRIVACIDAD}</p><p>¿Ya tienes cuenta? ${liga('entrar', 'Entra')}</p>`,
  olvido: () => `<h1>Recupera tu contraseña</h1><p>Te enviaremos un enlace para cambiarla.</p>${cCorreo()}<button class="btn pri">Enviar enlace</button><p>${liga('entrar', 'Volver')}</p>`,
  verifica: () => `<h1>Revisa tu correo</h1><p>Hemos enviado un enlace a <b>${e(auth.currentUser?.email)}</b>. Ábrelo para verificar tu cuenta. Si no lo ves, mira en spam.</p><button class="btn pri">Ya lo he verificado</button><p><button type="button" class="btn" data-p="reenviar" id="p-re">Enviar otra vez</button></p><p>${liga('salir', 'Usar otro correo')}</p>`,
  carga: () => '<div class="cargando" role="status" aria-label="Cargando"></div>',
  fallo: () => '<h1>Sin conexión</h1><p>No se puede conectar con el servicio de cuentas.</p><button class="btn pri">Reintentar</button>'
};
function pinta(m, aviso = '', bien) {
  modo = m; document.body.classList.add('cerrado');
  caja.innerHTML = `<form novalidate><img src="icons/marca.png" alt="FRONTEALO" width="84" height="84">${PANT[m]()}<div id="p-m" role="alert" class="${bien ? 'bien' : ''}">${e(aviso)}</div></form>`;
  clearInterval(reloj);
  if (m === 'verifica') { let n = 0; const f = () => { const b = document.querySelector('#p-re'), s = Math.ceil((espera - Date.now()) / 1000); if (b) { b.disabled = s > 0; b.textContent = s > 0 ? `Enviar otra vez (${s})` : 'Enviar otra vez'; } if (++n % 6 === 0 && !document.hidden) comprueba().catch(() => {}); }; f(); reloj = setInterval(f, 1000); }
}
const di = (t, bien) => { const m = document.querySelector('#p-m'); if (m) { m.textContent = t; m.className = bien ? 'bien' : ''; } };
async function envia(f, u) {
  auth.languageCode = 'es';
  try { await f({ url: location.origin + location.pathname }); }
  catch (x) { if (/continue-uri/.test(x.code)) await f(); else throw x; }
  if (u) espera = Date.now() + 60000;
}
const mandaVerif = () => envia(o => A.sendEmailVerification(auth.currentUser, o), true);
async function comprueba() {
  const u = auth.currentUser; if (!u) return false;
  await u.reload(); if (!auth.currentUser?.emailVerified) return false;
  await u.getIdToken(true); dentro(u); return true;
}
function dentro(u) { if (!listo) return; usuario = u; clearInterval(reloj); const f = listo; listo = null; f(u.uid); }
export function abrirPuerta() { document.body.classList.remove('cerrado'); caja.innerHTML = ''; }
async function entra(u) {
  if (u.emailVerified) return dentro(u);
  pinta('verifica');
}
caja.addEventListener('submit', async ev => {
  ev.preventDefault(); const f = ev.target, d = Object.fromEntries(new FormData(f)), b = f.querySelector('.btn.pri'); if (b.disabled) return; if (d.correo != null) correo = d.correo.trim();
  if (modo === 'fallo') return location.reload();
  if (modo === 'registro') { if (d.clave.length < 8) return di('La contraseña necesita 8 caracteres como mínimo.'); if (d.clave !== d.rep) return di('Las contraseñas no coinciden.'); }
  b.disabled = true; di('');
  try {
    if (modo === 'entrar') await entra((await A.signInWithEmailAndPassword(auth, correo, d.clave)).user);
    else if (modo === 'registro') {
      await A.createUserWithEmailAndPassword(auth, correo, d.clave); let av = '';
      try { await mandaVerif(); } catch (x) { av = 'La cuenta está creada, pero el correo no ha salido. ' + texto(x); }
      pinta('verifica', av);
    } else if (modo === 'olvido') { try { await envia(o => A.sendPasswordResetEmail(auth, correo, o)); } catch (x) { if (x.code !== 'auth/user-not-found') throw x; } pinta('entrar', 'Si existe una cuenta con ese correo, te llegará un enlace.', true); }
    else if (modo === 'verifica' && !await comprueba()) di('Todavía no aparece verificada. Abre el enlace del correo e inténtalo otra vez.');
  } catch (x) { console.warn(x.code || x); di(texto(x)); } finally { b.disabled = false; }
});
caja.addEventListener('click', async ev => {
  const p = ev.target.closest('[data-p]')?.dataset.p; if (!p) return;
  if (PANT[p]) { const c = document.querySelector('#p-c'); if (c) correo = c.value.trim(); return pinta(p); }
  try { if (p === 'reenviar') { await mandaVerif(); di('Correo enviado.', true); } if (p === 'salir') { await A.signOut(auth); correo = ''; pinta('registro'); } } catch (x) { di(texto(x)); }
});

// Devuelve el uid cuando hay una sesión con el correo verificado.
export async function iniciar() {
  if (!activa) return null;
  pinta('carga');
  let app;
  try { const [a, au, fs] = await Promise.all(['app', 'auth', 'firestore-lite'].map(m => import(SDK + m + '.js'))); app = a.initializeApp(cfg); A = au; F = fs; }
  catch { pinta('fallo'); return new Promise(() => {}); }
  auth = A.initializeAuth(app, { persistence: A.indexedDBLocalPersistence }); db = F.getFirestore(app);
  if (emu) A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const p = new Promise(ok => { listo = ok; });
  await auth.authStateReady();
  if (auth.currentUser) { if (!auth.currentUser.emailVerified) await comprueba().catch(() => {}); if (listo) await entra(auth.currentUser); } else pinta('entrar');
  // Si se cierra la sesión en otra pestaña, esta también se cierra.
  A.onAuthStateChanged(auth, u => { if (usuario && u?.uid !== usuario.uid) location.reload(); });
  return p;
}

// ---------- sincronización
export const sync = { estado: 'espera', hora: 0 };
let avisa = () => {}, extra = () => [], enCurso = null, prog = 0, ultima = 0, apagada = false;
const TROZO = 240000;
export const nube = { // sustituible en las pruebas
  async leer() {
    const m = await F.getDoc(F.doc(db, 'usuarios', usuario.uid)); if (!m.exists()) return { rev: 0 };
    const { rev, n } = m.data(); return { rev, n, datos: async () => {
      const ps = await Promise.all(Array.from({ length: n }, (_, i) => F.getDoc(F.doc(db, 'usuarios', usuario.uid, 'partes', 'p' + i))));
      if (ps.some(p => p.data()?.rev !== rev)) throw new Error('cambio'); return JSON.parse(ps.map(p => p.data().s).join(''));
    } };
  },
  escribir: (rev, txt) => F.runTransaction(db, async t => {
    const ref = F.doc(db, 'usuarios', usuario.uid), m = await t.get(ref), hay = m.exists() ? m.data() : { rev: 0, n: 0 };
    if (hay.rev !== rev) throw new Error('cambio');
    const n = Math.ceil(txt.length / TROZO); if (n > 30) throw new Error('grande');
    for (let i = 0; i < n; i++) t.set(F.doc(ref, 'partes', 'p' + i), { rev: rev + 1, s: txt.slice(i * TROZO, (i + 1) * TROZO) });
    for (let i = n; i < hay.n; i++) t.delete(F.doc(ref, 'partes', 'p' + i));
    t.set(ref, { rev: rev + 1, n, at: Date.now() });
  }),
  async borrar() {
    const ref = F.doc(db, 'usuarios', usuario.uid), m = await F.getDoc(ref), b = F.writeBatch(db);
    if (m.exists()) for (let i = 0; i < m.data().n; i++) b.delete(F.doc(ref, 'partes', 'p' + i)); b.delete(ref); await b.commit();
  }
};
async function vuelta(quedan = 4) {
  const m = await nube.leer(); let cambia = false;
  try {
    if (m.rev !== D.base.rev && m.rev) {
      const r = await m.datos(), antes = canon(datosDe(D.S)), f = fusionar(D.base.datos, datosDe(D.S), r, extra());
      D.S.settings.region = f.region; for (const k of ['tracks', 'likes', 'playlists', 'folders', 'albums', 'history']) D.S[k] = f[k];
      cambia = canon(datosDe(D.S)) !== antes; await D.ponBase({ rev: m.rev, datos: r }); if (cambia) { D.guardar(true); avisa('datos'); }
    }
    const txt = canon(datosDe(D.S));
    if (txt !== canon(D.base.datos || null)) { await nube.escribir(m.rev, txt); await D.ponBase({ rev: m.rev + 1, datos: JSON.parse(txt) }); }
  } catch (x) { if (x.message === 'cambio' && quedan) return vuelta(quedan - 1); throw x; }
}
export function sincronizar() {
  if (!usuario || apagada) return Promise.resolve(false);
  return enCurso ||= (async () => {
    clearTimeout(prog); prog = 0; sync.estado = 'en curso'; avisa('sync');
    try { await vuelta(); sync.estado = 'bien'; sync.hora = Date.now(); return true; }
    catch (x) { console.warn('sync', x.code || x.message); sync.estado = x.message === 'grande' ? 'grande' : navigator.onLine ? 'mal' : 'sin red'; return false; }
    finally { ultima = Date.now(); enCurso = null; avisa('sync'); }
  })();
}
export function empezarSync(f, ex) {
  if (!usuario) return; avisa = f; extra = ex;
  D.alGuardar(() => { if (!prog) prog = setTimeout(sincronizar, Math.max(4000, ultima + 45000 - Date.now())); });
  addEventListener('online', sincronizar);
  document.addEventListener('visibilitychange', () => { if (document.hidden ? prog : Date.now() - ultima > 20000) sincronizar(); });
  setInterval(() => !document.hidden && sincronizar(), 300000);
  return sincronizar();
}
const tope = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, false))]);
// Al salir se borra la copia de este dispositivo, pero solo si ya está a salvo en la nube.
export async function salir(forzar) {
  if (enCurso) await tope(enCurso, 8000);
  if (!await tope(sincronizar(), 12000) && !forzar) return false;
  apagada = true; await D.olvidar(); usuario = null; await A.signOut(auth); location.reload(); return true;
}
export async function borrarCuenta(clave) {
  try { await A.reauthenticateWithCredential(auth.currentUser, A.EmailAuthProvider.credential(auth.currentUser.email, clave)); }
  catch (x) { throw new Error(/invalid-credential|wrong-password/.test(x.code) ? 'La contraseña no es correcta.' : texto(x)); }
  apagada = true; clearTimeout(prog); if (enCurso) await tope(enCurso, 8000);
  try { await nube.borrar(); await A.deleteUser(auth.currentUser); } catch { apagada = false; throw new Error('No se ha podido borrar la cuenta. Inténtalo de nuevo.'); }
  usuario = null; await D.olvidar(); location.reload();
}
