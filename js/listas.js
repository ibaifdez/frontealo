// Lista preparada: se añade una sola vez a la biblioteca de este dispositivo. Si se borra, no vuelve.
import { S, lista, guardar } from './store.js';
import { cancion } from './importar.js';
const PANTERA = { id: 'pantera26', name: '🐾♛🖤', desc: 'Lo que suena ahora · diciembre de 2026', cover: 'icons/pantera.jpg', temas: `Uh Ma BB|Dlomalo, MARCE, C Marí, Saint Cairo|187
YES|mvrk, Quevedo|182
RETRICA|Lucho RK|202
DOGGY|La Pantera, Quevedo|203
Megan Foxxx|Cyril Kamer|140
CLASES DE AMOR|MARCE|126
Te Imagino|Myke Towers|251
COCO LEXUS|Xiyo, Fernandezz, dn.aire, Yung Beef|136
Otro Hotel|mvrk, Quevedo|177
Plakata|Dlomalo, MARCE, Kristina, Metrika|234
SUMISA|Lucho RK|182
SHARINGAN|La Pantera|107
SOY MEJOR 2.0|Kristina, Quevedo, Came Beats|199
Otra Perco 2.0|Dlomalo, MARCE, 1joakin, Saint Cairo|209
CUERPITO DE MODELO|Xiyo, Fernandezz, dn.aire|196
RIGHT NOW|Lucho RK|165
SÉ DE TI|La Pantera|189
MISIÓN 2|ssmael, Frei, Cyril Kamer|183
Me Necesita|Ovy On The Drums, mvrk, Justin Quiles|181
No Sé Lo K Me Hizo|Los del Control, Dlomalo, MARCE, Zeno El Faraón|220
CONQUISTADOR|Gonzy, Sech|210
SOSOSO|Xiyo, Fernandezz, Juseph, dn.aire|212
TRAMBOLIKEO|SHARAPOVA, ENYGMA|162
CONTIGO|Lucho RK|177
Claro que me acuerdo de ti|Dlomalo, MARCE, LasryProd, Saint Cairo|197
Quiero más|La Pantera|151
Tremendo Desastre|Myke Towers, Rauw Alejandro|202
2late|mvrk|138
Tocarte|Xiyo, Fernandezz, Pipo Beatz|144
TRATRATRA|ANMI, Juseph, Aissa|179
SEXO|Dlomalo, MARCE, Kaydy Cain, Saint Cairo|189
AIRE|Lucho RK|141
VUELVE PLEASE|La Pantera|125
LA GRACIOSA|Quevedo, Elvis Crespo|257
NO ME GUILLO v2|ANMI, La Pantera, Kabasaki|195
Llorando Y Perreando|Kaydy Cain, Xiyo, Fernandezz, Pipo Beatz|206
CASI CASI|Juseph|161
UNA HOE|Dlomalo, MARCE, Saint Cairo|136
MUY RÁPIDO|Alleh|155
3horas|mvrk|163
Aunque a veces duela|Rvfv|185
COLORÉAME|La Pantera|154
VAMOS PALLÁ|Lucho RK, Alleh|174
FASHIONGIRL|ANMI, Kabasaki|169
Diferente|Cyril Kamer, Moha the B|172
CARITA FELIZ|Myke Towers|193
Dualingo|Feid, Alvaro Diaz|168
COACHELLA|Juseph|199
SE COMENTA|Nickzzy, MARCE, Dlomalo|180
Brujería y Tarot|Xiyo, Fernandezz, Kristina, Pipo Beatz|193` };
const aDatos = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(b); });
export async function ponLista() {
  const L = PANTERA, marca = 'lista:' + L.id; if (localStorage.getItem(marca) || lista(L.id)) return false;
  const r = await fetch(L.cover); if (!r.ok) return false;
  const cover = await aDatos(await r.blob()); // dentro de la lista, para que viaje en las copias
  const tracks = [...new Set(L.temas.split('\n').map(x => { const [t, a, d] = x.split('|'); return cancion(t, a, '', +d); }))];
  S.playlists.unshift({ id: L.id, name: L.name, desc: L.desc, cover, folder: '', tracks, at: Date.now() });
  localStorage.setItem(marca, '1'); guardar(); return true;
}
