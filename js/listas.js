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
// Álbumes y EP de Alleh, La Pantera y Lucho RK que no estaban ya en la lista. Se añaden una sola vez.
const ALBUMES = `uno+1|Alleh|170
Monalisa|Alleh|155
princesa <3|Alleh|175
por ahora|Alleh|163
angelical|Alleh|158
solo por hoy|Alleh|203
confundida?|Alleh|177
DesOrden|Alleh|156
FANTÁSTICO (se siente bien)|Alleh|155
amoureux|Alleh|133
BISOHTIK (en tu voz)|Alleh|174
carita linda ;)|Alleh|210
desaparecer|Alleh|180
la ciudad|Alleh, Yorghaki, Gus|201
la radio|Alleh, Yorghaki|201
deja vu|Alleh, Yorghaki|142
ultravioleta|Alleh, Yorghaki|171
me late|Alleh, Yorghaki|180
suéltate|Alleh, Yorghaki|108
eros|Alleh, Yorghaki|172
el ingeniero|Alleh, Yorghaki|146
capaz (merengueton)|Alleh, Yorghaki|173
una noche|Alleh, Yorghaki|177
la culpa (track 11)|Alleh, Yorghaki|165
tranqui, te puedes enamorar|Alleh, Yorghaki|166
LA FORMULA|Alleh, Yorghaki|98
EN TU MIRADAaaaa|Alleh, Yorghaki|158
UN DIA|Alleh|173
DALE|Alleh|167
AKI|Yorghaki, Neomai|156
RUN AWAY|La Pantera|157
TOO|La Pantera|166
TONY STARK|La Pantera, ALEA|158
NO se XQ|La Pantera|76
SHIPEO|La Pantera|118
PREGUNTAS|La Pantera|117
ESPECIAL BB|La Pantera|102
BALENCIAGA|La Pantera|172
TANTO POR HACER|La Pantera, Nach, SFDK|202
ASHE|La Pantera|156
PINKY PROMISE|La Pantera|122
2030|La Pantera|122
NO ES MI VIDA REAL|La Pantera|129
NOWADAYS|La Pantera, Hecky|181
CALIFORNIA|La Pantera|146
VERANO - INVIERNO|La Pantera, Lucho RK, Raul Clyde|252
WONDERFUL WEEKS|La Pantera|156
RECUERDOS AL PERRO|La Pantera|153
ME ARREPENTÍ|La Pantera, EL IMA|186
AMORTAL|La Pantera|167
MORE MONEY MORE FEELINGS|La Pantera|158
VICIO|La Pantera, Soge Culebra|190
HOME IS HOME|La Pantera, Maikel Delacalle|196
GODLAND|La Pantera|150
Nadie Never|La Pantera|137
2 Toxicoz :(|La Pantera|134
TOTY|La Pantera|169
Edificios y 0 Presos|La Pantera|151
ONDE MI|La Pantera|163
MI CARRERA ES MIA|La Pantera|133
TOCO TOCA|Lucho RK|161
LOLA|Lucho RK|185
AHORA NO|Lucho RK|146
SORDO DE UN PIE - interludio|Lucho RK|125
RESACA EMOCIONAL|Lucho RK, Daniela Garsal|196
FACE ID|Lucho RK|153
SENTADILLA|Lucho RK, Sech|182
SINTIGO|Lucho RK|181
QUERIDO TIEMPO|Lucho RK|229
X SI MUERO JOVEN - bonus track|Lucho RK|154
BANE|Lucho RK, La Pantera|187
SOÑASTE CON UN DRACO|Lucho RK, La Pantera|201
LIP SYNC|Lucho RK, La Pantera|165
TU CANCION|Lucho RK, La Pantera|168
TOCATE SOLA|Lucho RK, La Pantera|175
PINKY PROMISE 2|La Pantera, Lucho RK, Pana YMB|181
INESTABLE|Lucho RK, La Pantera|155
BIG CHECKS|Lucho RK|64
La otra de Juacko|Lucho RK, Juacko|165
AIAIAI|Lucho RK|131
Caramelo|Lucho RK|129
Cosquilleo|Lucho RK, Juacko|149
UN AÑITO MÁS|Lucho RK, AFTERMUSIC|157
Manley|Lucho RK, Nake|148
Esos Ojitos|Lucho RK, Botlok|181
AQUÍ ESTOY|Lucho RK, D3llano|158`;
const aDatos = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(b); });
const pistasDe = temas => [...new Set(temas.split('\n').map(x => { const [t, a, d] = x.split('|'); return cancion(t, a, '', +d); }))];
export async function ponLista() { const a = await creaLista(), b = ponAlbumes(); return a || b; }
function ponAlbumes() {
  const p = lista(PANTERA.id), marca = 'lista:albumes26'; if (!p || localStorage.getItem(marca)) return false;
  for (const id of pistasDe(ALBUMES)) if (!p.tracks.includes(id)) p.tracks.push(id);
  localStorage.setItem(marca, '1'); guardar(); return true;
}
async function creaLista() {
  const L = PANTERA, marca = 'lista:' + L.id; if (localStorage.getItem(marca) || lista(L.id)) return false;
  const r = await fetch(L.cover); if (!r.ok) return false;
  const cover = await aDatos(await r.blob()); // dentro de la lista, para que viaje en las copias
  const tracks = pistasDe(L.temas);
  S.playlists.unshift({ id: L.id, name: L.name, desc: L.desc, cover, folder: '', tracks, at: Date.now() });
  localStorage.setItem(marca, '1'); guardar(); return true;
}
