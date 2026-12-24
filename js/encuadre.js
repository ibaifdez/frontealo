// Encuadra una foto en cuadrado antes de usarla como portada: se mueve con el dedo o el ratón y se acerca con dos dedos, la rueda o la barra.
const L = 400;
const grises = g => { const d = g.getImageData(0, 0, L, L), p = d.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]; g.putImageData(d, 0, 0); };
// Devuelve la imagen lista para guardar, o null si se cancela.
export async function encuadra(archivo, gris) {
  const b = await createImageBitmap(archivo), base = L / Math.min(b.width, b.height);
  const d = document.createElement('dialog'); d.className = 'encuadre'; d.setAttribute('aria-labelledby', 'encTit');
  d.innerHTML = `<h2 id="encTit">Encuadra la foto</h2><canvas width="${L}" height="${L}" tabindex="0" role="img" aria-label="Portada. Muévela con las flechas."></canvas><p class="mu">Arrastra para moverla y acércala con dos dedos o con la barra.</p><label for="encZoom">Acercar</label><input id="encZoom" type="range" min="1" max="4" step="0.01" value="1"><div class="fila"><button type="button" class="btn" data-no>Cancelar</button><button type="button" class="btn pri" data-si>Usar foto</button></div>`;
  const c = d.querySelector('canvas'), g = c.getContext('2d'), barra = d.querySelector('input'); if (gris) c.classList.add('gris');
  let z = 1, x = (L - b.width * base) / 2, y = (L - b.height * base) / 2;
  const pinta = () => {
    const w = b.width * base * z, h = b.height * base * z; x = Math.min(0, Math.max(L - w, x)); y = Math.min(0, Math.max(L - h, y));
    g.fillStyle = '#000'; g.fillRect(0, 0, L, L); g.drawImage(b, x, y, w, h);
  };
  // El punto (px, py) se queda quieto mientras cambia el tamaño.
  const acerca = (n, px = L / 2, py = L / 2) => { n = Math.min(4, Math.max(1, n)); x = px - (px - x) * n / z; y = py - (py - y) * n / z; z = n; barra.value = n; pinta(); };
  const dedos = new Map(), punto = ev => { const r = c.getBoundingClientRect(); return { x: (ev.clientX - r.left) * L / r.width, y: (ev.clientY - r.top) * L / r.height }; };
  const centro = () => { const v = [...dedos.values()], n = v.length; return { x: v.reduce((s, p) => s + p.x, 0) / n, y: v.reduce((s, p) => s + p.y, 0) / n, sep: n > 1 ? Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) : 0 }; };
  c.onpointerdown = ev => { if (dedos.size > 1) return; c.setPointerCapture(ev.pointerId); dedos.set(ev.pointerId, punto(ev)); };
  c.onpointermove = ev => {
    if (!dedos.has(ev.pointerId)) return; const a = centro(); dedos.set(ev.pointerId, punto(ev)); const n = centro();
    x += n.x - a.x; y += n.y - a.y; if (a.sep && n.sep) acerca(z * n.sep / a.sep, n.x, n.y); else pinta();
  };
  c.onpointerup = c.onpointercancel = ev => dedos.delete(ev.pointerId);
  c.addEventListener('wheel', ev => { ev.preventDefault(); const p = punto(ev); acerca(z * Math.exp(-ev.deltaY / 500), p.x, p.y); }, { passive: false });
  barra.oninput = () => acerca(+barra.value);
  // Las teclas no deben llegar al reproductor de debajo.
  d.addEventListener('keydown', ev => { ev.stopPropagation(); const m = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[ev.key]; if (m && ev.target === c) { ev.preventDefault(); x += m[0]; y += m[1]; pinta(); } });
  return new Promise(ok => {
    const fin = r => { if (d.open) d.close(); d.remove(); b.close?.(); ok(r); };
    d.querySelector('[data-no]').onclick = () => fin(null);
    d.querySelector('[data-si]').onclick = () => { if (gris) grises(g); fin(c.toDataURL('image/jpeg', .82)); };
    d.addEventListener('close', () => { if (d.isConnected) fin(null); }); // tecla Escape o gesto de volver
    document.body.append(d); pinta(); d.showModal(); c.focus();
  });
}
