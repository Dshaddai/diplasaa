{
/* ================= Configuración del negocio ================= */
const BIZ = {
  nombre: 'DIPLASA',
  whatsapp: '529512102982',
  direccion: 'Boulevard Guadalupe Hinojosa de Murat, 71232 Santa Cruz Xoxocotlán, Oax.',
  prepMin: 30,                       // minutos para tener listo un pedido (confirmar)
  horario: {0: null, 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [9, 18]},
  pagos: ['Efectivo', 'Transferencia', 'Tarjeta en tienda']
};
const ESTADOS = ['Recibido', 'Preparando', 'Listo', 'Entregado'];
const ETAPAS = ['Encontrado', 'Mensaje enviado', 'Respondió', 'Interesado', 'Primer pedido', 'Cliente recurrente', 'No interesado'];
const KEY = 'diplasa-app-v1';

/* Segmentos de prospecto → categorías del catálogo que se le sugieren */
const SEGMENTOS = [
  {id: 'bebidas', n: 'Cafés, bebidas y postres', rx: /caf|t[eé] |tapioca|jugu|helad|paleter|frapp|crep|postre|nieve/i, cats: ['vasos', 'tapas', 'cubiertos'], pts: 3},
  {id: 'llevar', n: 'Comida rápida y para llevar', rx: /taquer|antojit|torta|pollo|hamburg|pizz|alitas|snack|papas|llevar|econ[oó]mica|fonda|corrida|comedor|tamal|barbacoa|birria|casera|asadero|tlayuda|garnach|cenadur/i, cats: ['contenedores', 'charolas', 'bolsas', 'cubiertos'], pts: 3},
  {id: 'pan', n: 'Panaderías y pastelerías', rx: /panad|pastel|reposter/i, cats: ['bolsas', 'charolas', 'cubiertos'], pts: 2},
  {id: 'rest', n: 'Restaurantes y bares', rx: /.*/, cats: ['contenedores', 'vasos', 'papel'], pts: 1}
];
const ICONOS = {vasos: ['VAS', '#1b4386'], tapas: ['TAP', '#2e6bd1'], contenedores: ['CONT', '#0e9f4f'], charolas: ['CHA', '#0b7a8a'], cubiertos: ['CUB', '#7a5bd6'], bolsas: ['BOL', '#d9822b'], rafia: ['RAF', '#a0522d'], empaque: ['EMP', '#5b6880'], papel: ['PAP', '#c0362c'], reposteria: ['REP', '#c2185b'], otros: ['OTR', '#5b6880']};

/* Categoría de producto principal y secundaria según el giro del prospecto (mismas categorías que la Tienda) */
const REGLAS_CAT = [
  [/\bbar\b|cantina|botaner|club|cervecer|mezcaler|lounge/i, 'vasos', 'papel'],
  [/helad|paleter|nieve/i, 'vasos', 'cubiertos'],
  [/caf[eé]|\bt[eé]\b|tapioca|jugu|frapp|bistr/i, 'vasos', 'tapas'],
  [/panad|pastel|reposter/i, 'bolsas', 'charolas'],
  [/crep|postre/i, 'charolas', 'cubiertos'],
  [/ensalad/i, 'contenedores', 'cubiertos'],
  [/taquer|antojit|tlayuda|garnach|cenadur|tamal|barbacoa|birria/i, 'charolas', 'bolsas'],
  [/pollo|rostic|asadero/i, 'contenedores', 'bolsas'],
  [/hamburg|alitas|snack|papas|pizz|torta|sushi|china|japon|filipin|italian|deli/i, 'contenedores', 'bolsas'],
  [/marisc/i, 'contenedores', 'vasos'],
  [/natural|org[aá]nic|vegetarian/i, 'bolsas', 'contenedores'],
  [/abarrot|tienda|miscel|carnic|fruter|verduler|mercado|tortiller|cremer|super/i, 'bolsas', 'rafia'],
  [/.*/, 'contenedores', 'vasos']
];
const catProducto = p => { const r = REGLAS_CAT.find(([rx]) => rx.test(p.tipo + ' ' + p.nombre)); return {principal: p.catP || r[1], secundaria: p.catS || r[2]}; };
const nomCat = id => (CAT.cats.find(c => c.id === id) || {n: id}).n;
const DIPLASA_GEO = [17.0365, -96.734]; // ubicación aproximada del local (confirmar)

/* ================= Utilidades ================= */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const money = n => '$' + Number(n || 0).toLocaleString('es-MX', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const hoyISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dias = iso => Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
const fmtHora = iso => { const d = new Date(iso); return d.toLocaleDateString('es-MX', {weekday: 'short', day: 'numeric', month: 'short'}) + ' · ' + d.toLocaleTimeString('es-MX', {hour: 'numeric', minute: '2-digit'}); };
const fmtFecha = iso => new Date(iso).toLocaleDateString('es-MX', {day: 'numeric', month: 'short'});
const tel52 = t => { const d = String(t || '').replace(/\D/g, ''); return d.length === 10 ? '52' + d : d; };
function toast(t) { const el = $('toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = 'none', 3200); }

let CAT = {cats: [], productos: []}, PBY = {};
let S;
const vacio = () => ({user: null, cart: {}, form: {entrega: 'local', slot: 'asap', pago: 'Efectivo', factura: false}, orders: [], next: 1001,
  prospectos: [], cfg: {porDia: 20, plantilla: 'Hola, buen día. Somos DIPLASA, distribuidora de plásticos, bolsas y desechables en Xoxocotlán. Vimos {negocio} y creemos que le pueden servir: {productos}. Envío sin costo o pide en línea y pasa por él en 30 min: {link}', base: ''},
  tab: 'hoy', cat: 'top', q: '', filtros: {}});
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.cfg) return s; } catch (e) {} return null; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const prod = id => PBY[id];
const totalItems = it => Object.entries(it).reduce((a, [id, q]) => a + (prod(id)?.p || 0) * q, 0);
const piezas = it => Object.values(it).reduce((a, b) => a + b, 0);

/* ================= Prospección: lógica ================= */
const segmento = p => SEGMENTOS.find(s => s.rx.test(p.tipo + ' '));
const esCadena = p => /cadena|franquicia/i.test(p.tipo) || /starbucks|mcdonald|italianni|quemen|gong cha|chili guajili/i.test(p.nombre);
function score(p) {
  let s = segmento(p).pts * 8;                              // giro que consume más desechables
  if (!esCadena(p)) s += 20;                                  // el dueño decide
  s += {Chico: 15, Mediano: 20, Grande: 5}[p.tamano] || 10;   // compra en paquetes
  if (p.telefono) s += 20; else s -= 30;                      // se puede contactar
  if (/llevar|domicilio|puesto|para llevar/i.test(p.tipo)) s += 10;
  return Math.max(0, Math.min(100, s));
}
function sugeridos(p, n = 3) {
  const c = catProducto(p), cats = [c.principal, c.secundaria, ...segmento(p).cats.filter(x => x !== c.principal && x !== c.secundaria)];
  const out = [];
  for (const c of cats) { const x = CAT.productos.find(q => q.c === c && !out.includes(q)); if (x) out.push(x); if (out.length >= n) break; }
  return out;
}
const baseURL = () => (S.cfg.base || (location.origin + location.pathname)).replace(/#.*$/, '');
function mensaje(p) {
  const prods = sugeridos(p).map(x => x.n.split(' ').slice(0, 5).join(' ').toLowerCase()).join(', ');
  const link = baseURL() + '?ref=' + p.id + '#tienda';
  return S.cfg.plantilla.replace('{negocio}', p.nombre).replace('{productos}', prods).replace('{link}', link);
}
const waLink = (tel, txt) => 'https://wa.me/' + tel52(tel) + '?text=' + encodeURIComponent(txt);
function etapa(p, i) {
  p.etapa = i; p.hist = p.hist || []; p.hist.push({e: i, f: new Date().toISOString()});
  if (i === 1 && !p.enviado) p.enviado = new Date().toISOString();
  save();
}
const requiereSeguimiento = p => p.etapa === 1 && p.enviado && dias(p.enviado) >= 3;
function colaHoy() {
  const yaHoy = S.prospectos.filter(p => p.enviado && p.enviado.slice(0, 10) === hoyISO()).length;
  const libres = Math.max(0, S.cfg.porDia - yaHoy);
  const nuevos = S.prospectos.filter(p => p.etapa === 0 && p.telefono && !p.cerrado).sort((a, b) => b.score - a.score).slice(0, libres);
  const seguir = S.prospectos.filter(requiereSeguimiento);
  return {yaHoy, nuevos, seguir};
}

/* ================= Tienda ================= */
function slots() {
  const out = [], now = new Date(), min = new Date(now.getTime() + BIZ.prepMin * 6e4);
  for (let dd = 0; dd < 4 && out.length < 16; dd++) {
    const d = new Date(now); d.setDate(now.getDate() + dd); const h = BIZ.horario[d.getDay()]; if (!h) continue;
    for (let t = h[0] * 60 + 30; t <= h[1] * 60 - 30; t += 30) { const s = new Date(d); s.setHours(Math.floor(t / 60), t % 60, 0, 0); if (s >= min) out.push(s); }
  }
  return out.slice(0, 16);
}
function abiertoAhora() { const d = new Date(), h = BIZ.horario[d.getDay()]; if (!h) return false; const m = d.getHours() * 60 + d.getMinutes(); return m >= h[0] * 60 && m <= h[1] * 60 - BIZ.prepMin; }
const ultimo = () => S.user && [...S.orders].filter(o => o.cliente === S.user.negocio).sort((a, b) => b.id - a.id)[0];
const ico = c => { const [t, col] = ICONOS[c] || ICONOS.otros; return `<span class="ico" style="background:${col}" aria-hidden="true">${t}</span>`; };

function vistaTienda() {
  if (!S.user) return registro();
  const L = ultimo(), activos = S.orders.filter(o => o.cliente === S.user.negocio && o.estado < 3).sort((a, b) => b.id - a.id);
  let lista = CAT.productos;
  if (S.q) { const q = S.q.toLowerCase(); lista = lista.filter(p => p.n.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)); }
  else if (S.cat === 'top') lista = lista.slice(0, 40);
  else lista = lista.filter(p => p.c === S.cat);
  return `<div class="grid"><div>
    ${activos.map(seguimiento).join('')}
    ${L ? `<div class="card hero"><div><h2>Hola, ${esc(S.user.negocio)}</h2><p>Tu último pedido: ${piezas(L.items)} artículos · ${money(totalItems(L.items))}</p></div><button data-a="repetir">Repetir y editar</button></div>`
        : `<div class="card hero"><div><h2>Hola, ${esc(S.user.negocio)}</h2><p>Arma tu primer pedido. La próxima vez lo repites con un toque.</p></div></div>`}
    <input type="search" id="q" placeholder="Buscar producto: vaso 12, bolsa rollo, rafia…" value="${esc(S.q)}" aria-label="Buscar producto">
    <div class="chips" role="group" aria-label="Categorías" style="margin-top:8px">
      <button data-cat="top" aria-pressed="${!S.q && S.cat === 'top'}">Más vendidos</button>
      ${CAT.cats.filter(c => CAT.productos.some(p => p.c === c.id)).map(c => `<button data-cat="${c.id}" aria-pressed="${!S.q && S.cat === c.id}">${esc(c.n)}</button>`).join('')}
    </div>
    <p class="small" style="margin:0 0 8px">${lista.length} productos${S.q ? ' encontrados' : ''}</p>
    <div class="prods">${lista.map(tarjeta).join('') || '<p class="muted">Sin resultados.</p>'}</div>
    <p class="small" style="margin-top:16px"><button class="ghost" data-a="salir" style="min-height:36px">Cerrar sesión</button> para ver el registro de un cliente nuevo.</p>
  </div><aside class="card side" id="carrito">${carrito()}</aside></div>`;
}
function tarjeta(p) {
  const q = S.cart[p.id] || 0;
  return `<div class="card prod">${ico(p.c)}<div style="flex:1"><h3>${esc(p.n)}</h3><div class="small">${esc(p.d)}</div><div class="price">${money(p.p)}</div>
   ${q ? `<div class="qty"><button data-m="${esc(p.id)}" aria-label="Quitar uno">−</button><input type="number" min="0" inputmode="numeric" data-set="${esc(p.id)}" value="${q}" aria-label="Cantidad"><button data-p="${esc(p.id)}" aria-label="Agregar uno">+</button></div>`
       : `<button data-p="${esc(p.id)}" style="margin-top:6px">Agregar</button>`}</div></div>`;
}
function carrito() {
  const it = Object.entries(S.cart).filter(([, q]) => q > 0), F = S.form;
  if (!it.length) return `<h2>Tu pedido</h2><p class="small">Agrega productos o usa “Repetir y editar”.</p><p class="small">Lun–vie 9:00–19:00 · sáb 9:00–18:00 · dom cerrado.<br>${esc(BIZ.direccion)}</p>`;
  const sl = slots();
  return `<h2>Tu pedido</h2>
  ${it.map(([id, q]) => { const p = prod(id); return `<div class="line"><div><b>${q} ×</b> ${esc(p.n)}<div class="small">${esc(p.d)}</div><div class="qty"><button data-m="${esc(id)}" aria-label="Quitar uno">−</button><button data-p="${esc(id)}" aria-label="Agregar uno">+</button><button class="ghost" data-x="${esc(id)}" style="width:auto;font-size:14px">Quitar</button></div></div><div>${money(p.p * q)}</div></div>`; }).join('')}
  <label class="f">¿Cómo lo recibes?</label>
  <div class="opts">
    <label class="opt"><input type="radio" name="ent" value="local" ${F.entrega === 'local' ? 'checked' : ''}><div><b>Recoger en tienda</b><div class="small">${esc(BIZ.direccion)}</div></div></label>
    <label class="opt"><input type="radio" name="ent" value="envio" ${F.entrega === 'envio' ? 'checked' : ''}><div><b>Envío sin costo</b><div class="small">Sujeto a disponibilidad; te confirmamos por WhatsApp.</div></div></label>
  </div>
  ${F.entrega === 'envio' ? `<label class="f" for="dir">Dirección de entrega</label><input type="text" id="dir" value="${esc(F.dir || '')}" placeholder="Calle, número, colonia">` : ''}
  <label class="f" for="slot">${F.entrega === 'local' ? 'Hora para recoger' : 'Hora preferida'}</label>
  <select id="slot">${abiertoAhora() ? `<option value="asap" ${F.slot === 'asap' ? 'selected' : ''}>Lo antes posible (~${BIZ.prepMin} min)</option>` : ''}${sl.map(s => `<option value="${s.toISOString()}" ${F.slot === s.toISOString() ? 'selected' : ''}>${fmtHora(s.toISOString())}</option>`).join('')}</select>
  <label class="f" for="pago">Forma de pago</label>
  <select id="pago">${BIZ.pagos.map(x => `<option ${F.pago === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
  <label class="opt" style="margin-top:12px"><input type="checkbox" id="fac" ${F.factura ? 'checked' : ''}><div><b>Necesito factura</b><div class="small">Se emite en línea con tus datos fiscales.</div></div></label>
  ${F.factura ? `<label class="f" for="rfc">RFC</label><input type="text" id="rfc" maxlength="13" value="${esc(F.rfc || '')}" style="text-transform:uppercase">
    <label class="f" for="rs">Razón social</label><input type="text" id="rs" value="${esc(F.rs || '')}">
    <label class="f" for="cp">C.P. fiscal</label><input type="text" id="cp" inputmode="numeric" maxlength="5" value="${esc(F.cp || '')}">
    <label class="f" for="uso">Uso de CFDI</label><select id="uso">${['G03 Gastos en general', 'G01 Adquisición de mercancías', 'S01 Sin efectos fiscales'].map(x => `<option ${F.uso === x ? 'selected' : ''}>${x}</option>`).join('')}</select>` : ''}
  <label class="f" for="nota">Nota (opcional)</label><textarea id="nota" rows="2">${esc(F.nota || '')}</textarea>
  <div class="total"><span>Total</span><span>${money(totalItems(S.cart))}</span></div>
  <button class="go" data-a="enviar">Enviar pedido</button>
  <p class="small">Te avisamos por WhatsApp y correo cuando esté listo.</p>`;
}
function seguimiento(o) {
  return `<div class="card" style="margin-bottom:14px;border:2px solid var(--green)"><div class="row" style="justify-content:space-between"><h2 style="font-size:20px">Pedido #${o.id}</h2><span class="pill">${o.entrega === 'local' ? 'Recoger' : 'Envío'} · ${fmtHora(o.hora)}</span></div>
  <div class="steps">${ESTADOS.map((s, i) => `<div class="${i <= o.estado ? 'on' : ''}">${s}</div>`).join('')}</div>
  <div class="small">${piezas(o.items)} artículos · ${money(totalItems(o.items))} · ${esc(o.pago)}${o.factura ? ' · con factura' : ''}</div></div>`;
}
function registro() {
  const ref = new URLSearchParams(location.search).get('ref'), p = ref && S.prospectos.find(x => x.id === ref);
  return `<div class="card" style="max-width:540px;margin:0 auto"><h1>Crea tu cuenta</h1><p class="muted">Pide tus desechables en línea y pasa por ellos sin esperar, o recíbelos sin costo.</p>
  <form id="reg">
    <label class="f" for="rn">Nombre del negocio</label><input type="text" id="rn" required value="${esc(p?.nombre || '')}">
    <label class="f" for="rp">Tu nombre</label><input type="text" id="rp" required>
    <label class="f" for="rt">WhatsApp (10 dígitos)</label><input type="tel" id="rt" inputmode="numeric" pattern="[0-9 ]{10,12}" required value="${esc(p?.telefono || '')}">
    <label class="f" for="rc">Correo</label><input type="email" id="rc" required>
    <p class="small" style="margin-top:14px">DIPLASA usará tus datos de contacto, entrega, facturación y pedidos para crear tu cuenta, preparar y entregar tus pedidos, avisarte por WhatsApp y correo, cobrar y facturar. Con tu permiso, también te enviaremos promociones.</p>
    <label class="opt"><input type="checkbox" id="rpro"><div>Acepto recibir promociones y novedades por WhatsApp y correo.</div></label>
    <label class="opt" style="margin-top:8px"><input type="checkbox" required><div>He leído el aviso de privacidad.</div></label>
    <button class="go" style="margin-top:14px">Crear cuenta</button>
  </form></div>`;
}
function leerForm() { const F = S.form; for (const k of ['dir', 'slot', 'pago', 'rfc', 'rs', 'cp', 'uso', 'nota']) if ($(k)) F[k] = $(k).value; if (F.rfc) F.rfc = F.rfc.toUpperCase(); }
function enviar() {
  leerForm(); const F = S.form;
  if (F.entrega === 'envio' && !(F.dir || '').trim()) { toast('Escribe la dirección de entrega.'); $('dir').focus(); return; }
  if (F.factura && !/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(F.rfc || '')) { toast('Revisa tu RFC (12 o 13 caracteres).'); $('rfc').focus(); return; }
  const hora = (!F.slot || F.slot === 'asap') ? new Date(Date.now() + BIZ.prepMin * 6e4).toISOString() : F.slot;
  const o = {id: S.next++, cliente: S.user.negocio, tel: S.user.tel, correo: S.user.correo, ref: S.user.ref || null, items: {...S.cart}, entrega: F.entrega, dir: F.dir, hora, pago: F.pago, factura: F.factura, rfc: F.rfc, nota: F.nota, estado: 0, creado: new Date().toISOString()};
  S.orders.push(o); S.cart = {}; F.slot = 'asap'; F.nota = '';
  if (o.ref) { const p = S.prospectos.find(x => x.id === o.ref); if (p) { const n = S.orders.filter(x => x.ref === p.id).length; etapa(p, n > 1 ? 5 : 4); } }
  save(); render(); scrollTo({top: 0, behavior: 'smooth'}); toast('Pedido #' + o.id + ' enviado. DIPLASA ya lo recibió.');
}

/* ================= Panel de pedidos ================= */
function avisoListo(o) {
  return o.entrega === 'local'
    ? `Hola ${o.cliente}, tu pedido #${o.id} de DIPLASA ya está listo para recoger. Total: ${money(totalItems(o.items))} (${o.pago}). Te esperamos en ${BIZ.direccion}.`
    : `Hola ${o.cliente}, tu pedido #${o.id} de DIPLASA ya va en camino a ${o.dir}. Total: ${money(totalItems(o.items))} (${o.pago}).`;
}
function vistaPanel() {
  const act = S.orders.filter(o => o.estado < 3), hoy = S.orders.filter(o => o.creado.slice(0, 10) === hoyISO());
  return `<h1>Pedidos</h1>
  <div class="kpis">
    <div class="card kpi"><b>${act.filter(o => o.estado === 0).length}</b>Nuevos</div>
    <div class="card kpi"><b>${act.filter(o => o.estado === 1).length}</b>En preparación</div>
    <div class="card kpi"><b>${act.filter(o => o.estado === 2).length}</b>Listos</div>
    <div class="card kpi"><b>${money(hoy.reduce((a, o) => a + totalItems(o.items), 0))}</b>Vendido hoy en la app</div>
  </div>
  <div class="cols">${ESTADOS.map((s, i) => { const L = S.orders.filter(o => o.estado === i).sort((a, b) => i === 3 ? b.id - a.id : new Date(a.hora) - new Date(b.hora)).slice(0, i === 3 ? 8 : 99);
    return `<div class="col"><h3>${s}<span class="pill">${L.length}</span></h3>${L.map(pedido).join('') || '<p class="small">Sin pedidos.</p>'}</div>`; }).join('')}</div>
  <p class="small">Para probar: ve a Tienda, envía un pedido y regresa aquí.</p>`;
}
function pedido(o) {
  return `<div class="card ord"><b>#${o.id} ${esc(o.cliente)}</b>${o.ref ? ' <span class="pill">Prospecto</span>' : ''}
  <div class="small">${o.entrega === 'local' ? 'Recoge' : 'Envío'} · ${fmtHora(o.hora)}</div>
  <div style="font-size:14px;margin-top:6px">${Object.entries(o.items).map(([id, q]) => `${q} × ${esc(prod(id)?.n || id)}`).join('<br>')}</div>
  <div class="small" style="margin-top:6px">${money(totalItems(o.items))} · ${esc(o.pago)}${o.factura ? ' · Factura ' + esc(o.rfc) : ''}${o.dir ? '<br>' + esc(o.dir) : ''}${o.nota ? '<br>Nota: ' + esc(o.nota) : ''}</div>
  <div class="act">${o.estado < 3 ? `<button data-adv="${o.id}">Pasar a ${ESTADOS[o.estado + 1]}</button>` : ''}${o.estado === 2 ? `<a class="btn" href="${waLink(o.tel, avisoListo(o))}" target="_blank" rel="noopener">Avisar por WhatsApp</a>` : ''}</div></div>`;
}

/* ================= Prospección ================= */
function vistaProspeccion() {
  const t = S.tab;
  return `<div class="row" style="justify-content:space-between"><h1>Prospección</h1><span class="small">${S.prospectos.length} prospectos · ${new Set(S.prospectos.map(p => p.cp)).size} código(s) postal(es)</span></div>
  <div class="tabs" role="group" aria-label="Secciones de prospección">
    ${[['hoy', 'Hoy'], ['lista', 'Todos'], ['mapa', 'Mapa'], ['embudo', 'Efectividad'], ['ajustes', 'Ajustes e importar']].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${t === k}">${n}</button>`).join('')}
  </div>${t === 'hoy' ? hoy() : t === 'lista' ? lista() : t === 'mapa' ? mapaHtml() : t === 'embudo' ? embudo() : ajustes()}`;
}
function proCard(p, conEnvio) {
  const late = requiereSeguimiento(p);
  return `<div class="card pro st${p.etapa}"><div>
    <h3>${esc(p.nombre)}</h3>
    <div class="small">${esc(p.tipo)} · ${esc(p.direccion || p.calle)}, ${esc(p.colonia)} ${esc(p.cp)} · <a href="${esc(verMapa(p))}" target="_blank" rel="noopener">Mapa</a></div>
    ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
    <div class="meta"><span class="pill catp">${esc(nomCat(catProducto(p).principal))}</span><span class="pill">${esc(p.tamano)}</span><span class="pill">${ETAPAS[p.etapa]}</span>${esCadena(p) ? '<span class="pill">Cadena</span>' : ''}${p.cerrado ? '<span class="pill late">Cerrado según Google</span>' : ''}${p.telefono ? '' : '<span class="pill">Sin teléfono: visitar</span>'}${late ? `<span class="pill late">Seguimiento: ${dias(p.enviado)} días sin respuesta</span>` : ''}</div>
    <div class="small" style="margin-top:4px">Redes: ${redesHtml(p)}</div>
    <div class="act">${p.telefono && conEnvio ? `<a class="btn" href="${waLink(p.telefono, late ? 'Hola de nuevo, le escribimos de DIPLASA. ¿Pudo ver nuestro catálogo? ' + baseURL() + '?ref=' + p.id + '#tienda' : mensaje(p))}" target="_blank" rel="noopener" data-sent="${p.id}">${late ? 'Enviar seguimiento' : 'Enviar por WhatsApp'}</a>` : ''}
      <button class="ghost" data-ver="${p.id}">Detalle</button></div>
  </div><div class="score">${p.score}<small>prioridad</small></div></div>`;
}
const enc = encodeURIComponent;
const comoLlegar = p => p.lat ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${enc(p.nombre + ' ' + p.direccion + ' Oaxaca')}`;
const verMapa = p => p.maps || `https://www.google.com/maps/search/?api=1&query=${enc(p.nombre + ' ' + p.direccion + ' Oaxaca')}`;
function redesHtml(p) {
  const r = (p.redes || []).concat(p.redExtra ? [{t: /instagram/i.test(p.redExtra) ? 'Instagram' : /facebook/i.test(p.redExtra) ? 'Facebook' : 'Web', u: p.redExtra}] : []);
  if (r.length) return r.map(x => `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`).join(' · ');
  return `<span class="muted">Sin redes en Google:</span> <a href="https://www.facebook.com/search/top?q=${enc(p.nombre + ' Oaxaca')}" target="_blank" rel="noopener">buscar en Facebook</a> · <a href="https://www.google.com/search?q=${enc(p.nombre + ' Oaxaca instagram')}" target="_blank" rel="noopener">buscar Instagram</a>`;
}
function hoy() {
  const {yaHoy, nuevos, seguir} = colaHoy();
  return `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><div><b>${yaHoy} de ${S.cfg.porDia}</b> mensajes enviados hoy</div><div class="small">Al tocar “Enviar” se abre WhatsApp con el mensaje escrito. Tú das enviar.</div></div>
    <div class="fb" style="margin-top:8px"><i style="width:${Math.min(100, yaHoy / S.cfg.porDia * 100)}%;background:var(--green)"></i></div></div>
  ${seguir.length ? `<h2 style="margin:16px 0 8px">Seguimientos pendientes (${seguir.length})</h2><div class="pros">${seguir.map(p => proCard(p, true)).join('')}</div>` : ''}
  <h2 style="margin:16px 0 8px">Para contactar hoy (${nuevos.length})</h2>
  <div class="pros">${nuevos.map(p => proCard(p, true)).join('') || '<p class="muted">Ya cumpliste la meta de hoy, o no hay prospectos nuevos con teléfono. Busca otro código postal en “Ajustes e importar”.</p>'}</div>`;
}
function lista() {
  const f = S.filtros, q = (f.q || '').toLowerCase();
  const L = S.prospectos.filter(p => (!q || (p.nombre + ' ' + p.tipo + ' ' + p.calle).toLowerCase().includes(q)) && (!f.cp || p.cp === f.cp) && (!f.tam || p.tamano === f.tam) && (!f.seg || segmento(p).id === f.seg) && (!f.catp || catProducto(p).principal === f.catp) && (f.et === undefined || f.et === '' || p.etapa === +f.et) && (!f.calle || p.calle === f.calle))
    .sort((a, b) => f.orden === 'calle' ? a.calle.localeCompare(b.calle) || b.score - a.score : b.score - a.score);
  const opt = (arr, v) => arr.map(x => `<option value="${esc(x[0])}" ${String(v ?? '') === String(x[0]) ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
  const cps = [...new Set(S.prospectos.map(p => p.cp))].sort(), calles = [...new Set(S.prospectos.filter(p => !f.cp || p.cp === f.cp).map(p => p.calle))].sort();
  return `<div class="filters">
    <input type="search" data-f="q" placeholder="Buscar nombre, giro, calle" value="${esc(f.q || '')}" aria-label="Buscar">
    <select data-f="cp" aria-label="Código postal"><option value="">Todos los C.P.</option>${opt(cps.map(c => [c, c]), f.cp)}</select>
    <select data-f="calle" aria-label="Calle"><option value="">Todas las calles</option>${opt(calles.map(c => [c, c]), f.calle)}</select>
    <select data-f="seg" aria-label="Giro"><option value="">Todos los giros</option>${opt(SEGMENTOS.map(s => [s.id, s.n]), f.seg)}</select>
    <select data-f="catp" aria-label="Categoría de producto"><option value="">Todas las categorías de producto</option>${opt(CAT.cats.map(c => [c.id, c.n]).filter(([id]) => S.prospectos.some(p => catProducto(p).principal === id)), f.catp)}</select>
    <select data-f="tam" aria-label="Tamaño"><option value="">Todos los tamaños</option>${opt([['Chico', 'Chico'], ['Mediano', 'Mediano'], ['Grande', 'Grande']], f.tam)}</select>
    <select data-f="et" aria-label="Etapa"><option value="">Todas las etapas</option>${opt(ETAPAS.map((e, i) => [i, e]), f.et)}</select>
    <select data-f="orden" aria-label="Orden">${opt([['score', 'Ordenar por prioridad'], ['calle', 'Ordenar por calle (ruta)']], f.orden)}</select>
  </div><p class="small">${L.length} prospectos</p><div class="pros">${L.map(p => proCard(p, true)).join('')}</div>`;
}
function embudo() {
  const P = S.prospectos, n = P.length || 1;
  const alcanzo = i => P.filter(p => p.etapa !== 6 ? p.etapa >= i : (p.hist || []).some(h => h.e >= i && h.e !== 6)).length;
  const filas = ETAPAS.slice(0, 6).map((e, i) => ({e, v: i === 0 ? P.length : alcanzo(i)}));
  const tasa = (a, b) => a ? Math.round(b / a * 100) + '%' : '—';
  const grupos = (fn, nombres) => [...new Set(P.map(fn))].map(k => { const G = P.filter(p => fn(p) === k), env = G.filter(p => p.etapa >= 1 && p.etapa !== 6 || p.enviado).length, int = G.filter(p => p.etapa >= 3 && p.etapa !== 6).length, cli = G.filter(p => p.etapa >= 4 && p.etapa !== 6).length;
    const venta = S.orders.filter(o => o.ref && G.some(p => p.id === o.ref)).reduce((a, o) => a + totalItems(o.items), 0);
    return `<tr><td>${esc(nombres ? nombres(k) : k)}</td><td class="n">${G.length}</td><td class="n">${env}</td><td class="n">${tasa(env, int)}</td><td class="n">${cli}</td><td class="n">${money(venta)}</td></tr>`; }).join('');
  const venta = S.orders.filter(o => o.ref).reduce((a, o) => a + totalItems(o.items), 0);
  return `<div class="kpis">
    <div class="card kpi"><b>${filas[1].v}</b>Contactados</div>
    <div class="card kpi"><b>${tasa(filas[1].v, filas[2].v)}</b>Responden</div>
    <div class="card kpi"><b>${tasa(filas[1].v, filas[4].v)}</b>Se vuelven clientes</div>
    <div class="card kpi"><b>${money(venta)}</b>Venta de prospectos</div></div>
  <div class="card"><h2 style="margin-bottom:12px">Embudo</h2><div class="funnel">${filas.map((f, i) => `<div class="fr"><span>${f.e}</span><div class="fb"><i style="width:${f.v / n * 100}%"></i></div><span>${f.v}${i ? ' · ' + tasa(filas[i - 1].v, f.v) : ''}</span></div>`).join('')}</div>
  <p class="small">El porcentaje de cada etapa es contra la etapa anterior. “No interesado”: ${P.filter(p => p.etapa === 6).length}.</p></div>
  <div class="card" style="margin-top:12px"><h2 style="margin-bottom:8px">Por giro</h2><div class="scroll"><table><thead><tr><th>Giro</th><th class="n">Prospectos</th><th class="n">Contactados</th><th class="n">Interés</th><th class="n">Clientes</th><th class="n">Venta</th></tr></thead><tbody>${grupos(p => segmento(p).id, k => SEGMENTOS.find(s => s.id === k).n)}</tbody></table></div></div>
  <div class="card" style="margin-top:12px"><h2 style="margin-bottom:8px">Por categoría de producto</h2><div class="scroll"><table><thead><tr><th>Categoría</th><th class="n">Prospectos</th><th class="n">Contactados</th><th class="n">Interés</th><th class="n">Clientes</th><th class="n">Venta</th></tr></thead><tbody>${grupos(p => catProducto(p).principal, nomCat)}</tbody></table></div></div>
  <div class="card" style="margin-top:12px"><h2 style="margin-bottom:8px">Por tamaño</h2><div class="scroll"><table><thead><tr><th>Tamaño</th><th class="n">Prospectos</th><th class="n">Contactados</th><th class="n">Interés</th><th class="n">Clientes</th><th class="n">Venta</th></tr></thead><tbody>${grupos(p => p.tamano)}</tbody></table></div></div>
  <div class="card" style="margin-top:12px"><h2 style="margin-bottom:8px">Por código postal</h2><div class="scroll"><table><thead><tr><th>C.P.</th><th class="n">Prospectos</th><th class="n">Contactados</th><th class="n">Interés</th><th class="n">Clientes</th><th class="n">Venta</th></tr></thead><tbody>${grupos(p => p.cp)}</tbody></table></div></div>`;
}
function mapaHtml() {
  const f = S.filtros;
  return `<div class="filters"><select data-f="mcat" aria-label="Categoría"><option value="">Todas las categorías de producto</option>${CAT.cats.filter(c => S.prospectos.some(p => catProducto(p).principal === c.id)).map(c => `<option value="${c.id}" ${f.mcat === c.id ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select>
   <select data-f="met" aria-label="Etapa"><option value="">Todas las etapas</option>${ETAPAS.map((e, i) => `<option value="${i}" ${String(f.met ?? '') === String(i) ? 'selected' : ''}>${e}</option>`).join('')}</select></div>
   <div id="mapa" style="height:min(70vh,560px);border-radius:18px;overflow:hidden;border:1px solid var(--line)"><p class="muted" style="padding:20px">Cargando mapa…</p></div>
   <div class="row small" style="margin-top:8px">${CAT.cats.filter(c => S.prospectos.some(p => catProducto(p).principal === c.id)).map(c => `<span><span class="dot" style="background:${(ICONOS[c.id] || ICONOS.otros)[1]}"></span>${esc(c.n)}</span>`).join('')}<span><span class="dot" style="background:#f5e11a;border:2px solid #1b4386"></span>DIPLASA (ubicación aproximada)</span></div>`;
}
let LMAP = null;
function cargarLeaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((ok, mal) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'assets/leaflet/leaflet.css'; document.head.append(css);
    const s = document.createElement('script'); s.src = 'assets/leaflet/leaflet.js'; s.onload = ok; s.onerror = mal; document.head.append(s);
  });
}
function dibujarMapa() {
  const el = $('mapa'); if (!el) return;
  cargarLeaflet().then(() => {
    if (!$('mapa')) return;
    el.innerHTML = '';
    LMAP = L.map(el, {scrollWheelZoom: false});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; OpenStreetMap'}).addTo(LMAP);
    const f = S.filtros, pts = [];
    S.prospectos.filter(p => p.lat && (!f.mcat || catProducto(p).principal === f.mcat) && (f.met === undefined || f.met === '' || p.etapa === +f.met)).forEach(p => {
      const col = (ICONOS[catProducto(p).principal] || ICONOS.otros)[1];
      L.circleMarker([p.lat, p.lng], {radius: p.tamano === 'Grande' ? 9 : p.tamano === 'Mediano' ? 7 : 5, color: '#fff', weight: 1.5, fillColor: col, fillOpacity: p.cerrado ? .3 : .9})
        .bindPopup(`<b>${esc(p.nombre)}</b><br>${esc(p.tipo)} · ${esc(p.tamano)}<br>${esc(nomCat(catProducto(p).principal))} · ${ETAPAS[p.etapa]}<br><button data-ver="${p.id}" style="min-height:32px;margin-top:6px">Ver detalle</button>`).addTo(LMAP);
      pts.push([p.lat, p.lng]);
    });
    L.circleMarker(DIPLASA_GEO, {radius: 10, color: '#1b4386', weight: 3, fillColor: '#f5e11a', fillOpacity: 1}).bindPopup('<b>DIPLASA</b><br>Ubicación aproximada').addTo(LMAP);
    if (pts.length) LMAP.fitBounds(pts, {padding: [20, 20]}); else LMAP.setView(DIPLASA_GEO, 14);
  }).catch(() => { el.innerHTML = '<p class="muted" style="padding:20px">No se pudo cargar el mapa. Revisa tu conexión.</p>'; });
}
function ajustes() {
  return `<div class="card"><h2>Mensaje y meta diaria</h2>
    <label class="f" for="cDia">Mensajes por día</label><input type="number" id="cDia" min="1" max="100" value="${S.cfg.porDia}">
    <label class="f" for="cTpl">Plantilla del mensaje</label><textarea id="cTpl" rows="5">${esc(S.cfg.plantilla)}</textarea>
    <p class="small">Usa {negocio}, {productos} y {link}. Los productos se eligen según el giro del negocio.</p>
    <label class="f" for="cBase">Dirección pública de la app (para el link con seguimiento)</label><input type="text" id="cBase" placeholder="${esc(location.origin + location.pathname)}" value="${esc(S.cfg.base)}">
    <button class="ok" data-a="guardarCfg" style="margin-top:12px">Guardar</button></div>
  <div class="card" style="margin-top:12px"><h2>Buscar negocios por código postal</h2>
    <p class="small">Escribe el código postal y la app busca en Google Maps restaurantes, cafeterías, taquerías, fondas, panaderías, pollerías, neverías, juguerías, bares, mariscos, abarrotes, carnicerías, fruterías, tortillerías y mercados. Los agrega con ubicación, teléfono, web o redes y categoría de producto. Los que ya tienes no se repiten.</p>
    <div class="row" style="margin-top:8px"><input type="text" id="bCP" inputmode="numeric" maxlength="5" placeholder="Ej. 68000" style="max-width:140px"><button class="ok" data-a="buscarCP">Buscar</button></div>
    <label class="f" for="cClave">Clave de búsqueda</label><input type="password" id="cClave" value="${esc(S.cfg.clave || '')}" placeholder="La que pusiste en Vercel (CLAVE_BUSQUEDA)">
    ${(S.cps || []).length ? `<h3 style="margin-top:12px">Códigos postales buscados</h3><div class="scroll"><table><thead><tr><th>CP</th><th>Fecha</th><th class="n">Encontrados</th><th class="n">Nuevos</th></tr></thead><tbody>${S.cps.slice().reverse().map(c => `<tr><td>${esc(c.cp)}</td><td>${esc(fmtFecha(c.f))}</td><td class="n">${c.enc}</td><td class="n">${c.nuevos}</td></tr>`).join('')}</tbody></table></div>` : ''}
  </div>
  <div class="card" style="margin-top:12px"><details><summary><b>Importar desde archivo (opcional)</b></summary>
    <p class="small">Archivo CSV con al menos: nombre, tipo, tamano, telefono, calle, direccion, colonia, cp. Opcionales: lat, lng, maps, redes, descripcion, cat_principal, cat_secundaria, etapa, nota. Los repetidos (mismo nombre y teléfono) no se duplican: se actualizan. El CSV de respaldo se puede volver a subir aquí para recuperar tu avance.</p>
    <input type="file" id="csv" accept=".csv,text/csv"></details></div>
  <div class="card" style="margin-top:12px"><h2>Respaldo</h2><div class="row"><button class="ghost" data-a="exportar">Descargar prospectos (CSV)</button><button class="ghost" data-a="reiniciar">Reiniciar prototipo</button></div></div>`;
}
function detalle(id) {
  const p = S.prospectos.find(x => x.id === id), sug = sugeridos(p, 5);
  const cp = catProducto(p);
  $('dlgBody').innerHTML = `<h2>${esc(p.nombre)}</h2><p class="small">${esc(p.tipo)} · ${esc(p.tamano)} · ${esc(p.telefono || 'sin teléfono')}${p.cerrado ? ' · <b class="late">Cerrado según Google</b>' : ''}</p>
   <h3 style="margin-top:12px">A qué se dedica</h3><p style="margin:4px 0">${esc(p.desc || 'Sin descripción. Agrégala en notas después de la visita.')}</p>
   <h3 style="margin-top:12px">Ubicación</h3><p style="margin:4px 0">${esc(p.direccion)}, ${esc(p.colonia)}, C.P. ${esc(p.cp)}, Oaxaca</p>
   <p class="small" style="margin:0">${p.lat ? `Coordenadas: ${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` : 'Sin coordenadas'}</p>
   <div class="row" style="margin-top:6px"><a class="btn" href="${esc(verMapa(p))}" target="_blank" rel="noopener">Ver en Google Maps</a><a class="btn" style="background:var(--blue)" href="${esc(comoLlegar(p))}" target="_blank" rel="noopener">Cómo llegar</a></div>
   <h3 style="margin-top:12px">Redes sociales y web</h3><p class="small" style="margin:4px 0">${redesHtml(p)}</p>
   <label class="f" for="dRed">Agregar o corregir red social (link)</label><input type="text" id="dRed" value="${esc(p.redExtra || '')}" placeholder="https://facebook.com/…">
   <h3 style="margin-top:12px">Categoría de producto</h3>
   <div class="row"><select id="dCatP" aria-label="Categoría principal">${CAT.cats.map(c => `<option value="${c.id}" ${cp.principal === c.id ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select><select id="dCatS" aria-label="Categoría secundaria">${CAT.cats.map(c => `<option value="${c.id}" ${cp.secundaria === c.id ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select></div>
   <p class="small" style="margin:2px 0 0">Principal y secundaria. Se asignan por el giro; cámbialas si al visitarlo ves otra cosa.</p>
   <label class="f" for="dEt">Etapa</label><select id="dEt">${ETAPAS.map((e, i) => `<option value="${i}" ${p.etapa === i ? 'selected' : ''}>${e}</option>`).join('')}</select>
   <label class="f" for="dNota">Notas</label><textarea id="dNota" rows="3">${esc(p.nota || '')}</textarea>
   <h3 style="margin-top:14px">Productos sugeridos</h3><ul>${sug.map(x => `<li>${esc(x.n)} — ${esc(x.d)} · ${money(x.p)}</li>`).join('')}</ul>
   <h3>Mensaje</h3><div class="msg">${esc(mensaje(p))}</div>
   <h3 style="margin-top:12px">Historial</h3><p class="small">${(p.hist || []).map(h => fmtFecha(h.f) + ': ' + ETAPAS[h.e]).join(' · ') || 'Sin movimientos.'}</p>
   <div class="row" style="margin-top:12px"><button class="ok" data-a="guardarPro" data-id="${p.id}">Guardar</button><button class="ghost" data-a="cerrar">Cerrar</button></div>`;
  $('dlg').showModal();
}
function parseCSV(txt) {
  const rows = []; let r = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i];
    if (q) { if (ch === '"' && txt[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; r.push(c); rows.push(r); r = []; c = ''; } else c += ch; }
  if (c || r.length) { r.push(c); rows.push(r); }
  const h = rows.shift().map(x => x.replace(/^\ufeff/, '').trim().toLowerCase());
  return rows.filter(x => x.some(Boolean)).map(x => Object.fromEntries(h.map((k, i) => [k, (x[i] || '').trim()])));
}
// Columnas del respaldo: se exportan y se vuelven a importar sin perder información
const COLS = ['id', 'nombre', 'tipo', 'tamano', 'telefono', 'calle', 'direccion', 'colonia', 'cp', 'lat', 'lng', 'maps', 'redes', 'descripcion', 'cat_principal', 'cat_secundaria', 'cerrado', 'prioridad', 'etapa', 'enviado', 'nota', 'gid'];
const idCat = v => { if (!v) return ''; const x = v.trim().toLowerCase(); const c = CAT.cats.find(c => c.id === x || c.n.toLowerCase() === x); return c ? c.id : ''; };
const tipoRed = u => /instagram/i.test(u) ? 'Instagram' : /facebook/i.test(u) ? 'Facebook' : /tiktok/i.test(u) ? 'TikTok' : 'Sitio web';
function filaAProspecto(r, id) {
  const redes = (r.redes || '').split(/\s+/).filter(u => /^https?:\/\//i.test(u)).map(u => ({t: tipoRed(u), u}));
  const et = ETAPAS.findIndex(x => x.toLowerCase() === (r.etapa || '').trim().toLowerCase());
  const p = {id, nombre: r.nombre, tipo: r.tipo || 'Restaurante', tamano: r.tamano || 'Chico', telefono: r.telefono || '', calle: r.calle || '', direccion: r.direccion || '', colonia: r.colonia || '', cp: r.cp || '',
    desc: r.descripcion || r.desc || '', lat: parseFloat(r.lat) || null, lng: parseFloat(r.lng) || null, maps: r.maps || '', redes,
    etapa: et >= 0 ? et : 0, hist: [], nota: r.nota || '', enviado: r.enviado || undefined};
  const cp = idCat(r.cat_principal), cs = idCat(r.cat_secundaria);
  if (cp) p.catP = cp; if (cs) p.catS = cs;
  if (r.gid) p.gid = r.gid;
  if (/^(s[ií]|true|1|cerrado)$/i.test((r.cerrado || '').trim())) p.cerrado = true;
  return p;
}
function importar(lista) {
  const clave = p => (p.nombre + '|' + tel52(p.telefono)).toLowerCase();
  const porClave = new Map(S.prospectos.map(p => [clave(p), p]));
  let nuevos = 0, act = 0, k = S.prospectos.length;
  for (const r of lista) {
    if (!r.nombre) continue;
    const ex = porClave.get(clave(r)) || (r.gid && S.prospectos.find(p => p.gid === r.gid));
    if (ex) { // ya existe: se restauran avance y datos que traiga el respaldo
      const n = filaAProspecto(r, ex.id); let cambio = false;
      const actual = catProducto(ex);
      if (n.catP && n.catP !== actual.principal) { ex.catP = n.catP; cambio = true; }
      if (n.catS && n.catS !== actual.secundaria) { ex.catS = n.catS; cambio = true; }
      for (const f of ['desc', 'lat', 'lng', 'maps', 'nota', 'enviado', 'cerrado']) if (n[f] && n[f] !== ex[f]) { ex[f] = n[f]; cambio = true; }
      if (n.redes.length) { const conocidas = new Set((ex.redes || []).map(x => x.u)); const extra = n.redes.filter(x => !conocidas.has(x.u)); if (extra.length) { ex.redes = (ex.redes || []).concat(extra); cambio = true; } }
      if (n.etapa > ex.etapa) { ex.hist = (ex.hist || []).concat({e: n.etapa, f: hoyISO()}); ex.etapa = n.etapa; cambio = true; }
      if (cambio) act++;
      continue;
    }
    let id = r.id && !S.prospectos.some(p => p.id === r.id) ? r.id : null;
    while (!id || S.prospectos.some(p => p.id === id)) id = 'p' + String(++k).padStart(4, '0');
    const p = filaAProspecto(r, id); p.score = score(p); S.prospectos.push(p); porClave.set(clave(p), p); nuevos++;
  }
  S.prospectos.forEach(p => p.score = score(p));
  save(); return {nuevos, act};
}
async function buscarCP(btn) {
  const cp = ($('bCP').value || '').trim();
  if (!/^\d{5}$/.test(cp)) { toast('Escribe un código postal de 5 dígitos.'); return; }
  S.cfg.clave = $('cClave').value.trim(); save();
  btn.disabled = true; const txt = btn.textContent; btn.textContent = 'Buscando… (hasta 1 min)';
  try {
    const r = await fetch('api/buscar?cp=' + cp, {headers: {'x-clave': S.cfg.clave || ''}});
    let j; try { j = await r.json(); } catch (e) { throw new Error('La búsqueda solo funciona en la página publicada en Vercel.'); }
    if (!r.ok) throw new Error(j.error || 'No se pudo buscar.');
    const res = importar(j.prospectos.map(p => ({...p, tamano: p.tamano})));
    S.cps = (S.cps || []).concat({cp, f: new Date().toISOString(), enc: j.prospectos.length, nuevos: res.nuevos}); save();
    toast(`CP ${cp}: ${j.prospectos.length} negocios, ${res.nuevos} nuevos.`);
    S.tab = 'lista'; S.filtros = {...(S.filtros || {}), cp}; render();
  } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = txt; }
}
function exportar() {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const fila = p => { const c = catProducto(p); return [p.id, p.nombre, p.tipo, p.tamano, p.telefono, p.calle, p.direccion, p.colonia, p.cp, p.lat ?? '', p.lng ?? '', p.maps || '',
    (p.redes || []).map(x => x.u).concat(p.redExtra ? [p.redExtra] : []).join(' '), p.desc || '', nomCat(c.principal), nomCat(c.secundaria), p.cerrado ? 'sí' : '', p.score, ETAPAS[p.etapa], p.enviado || '', p.nota || '', p.gid || ''].map(q).join(','); };
  const txt = [COLS.join(',')].concat(S.prospectos.map(fila)).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + txt], {type: 'text/csv'})); a.download = 'prospectos-diplasa-' + hoyISO() + '.csv'; document.body.append(a); a.click(); a.remove();
}

/* ================= Render y eventos ================= */
function vista() { const h = location.hash.slice(1); return ['tienda', 'panel', 'prospeccion'].includes(h) ? h : 'tienda'; }
function render() {
  const v = vista();
  document.querySelectorAll('nav a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (LMAP) { LMAP.remove(); LMAP = null; }
  $('app').innerHTML = v === 'tienda' ? vistaTienda() : v === 'panel' ? vistaPanel() : vistaProspeccion();
  if (v === 'prospeccion' && S.tab === 'mapa') dibujarMapa();
  const nuevos = S.orders.filter(o => o.estado === 0).length; $('bNew').hidden = !nuevos; $('bNew').textContent = nuevos;
  const n = piezas(S.cart); $('bar').classList.toggle('on', v === 'tienda' && !!S.user && n > 0); $('barTxt').textContent = n + ' artículos · ' + money(totalItems(S.cart));
}
const app = $('app');
app.addEventListener('click', e => {
  const sent = e.target.closest('a[data-sent]');
  if (sent) { const p = S.prospectos.find(x => x.id === sent.dataset.sent); if (p.etapa === 0) etapa(p, 1); else { p.hist.push({e: 1, f: new Date().toISOString(), seg: 1}); p.enviado = new Date().toISOString(); save(); } setTimeout(render, 300); return; }
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.p) { leerForm(); S.cart[d.p] = (S.cart[d.p] || 0) + 1; }
  else if (d.m) { leerForm(); S.cart[d.m] = Math.max(0, (S.cart[d.m] || 0) - 1); if (!S.cart[d.m]) delete S.cart[d.m]; }
  else if (d.x) { leerForm(); delete S.cart[d.x]; }
  else if (d.cat) { S.cat = d.cat; S.q = ''; }
  else if (d.tab) S.tab = d.tab;
  else if (d.adv) { const o = S.orders.find(x => x.id == d.adv); o.estado++; toast(o.estado === 2 ? 'Pedido #' + o.id + ' listo. Avisa al cliente por WhatsApp.' : 'Pedido #' + o.id + ': ' + ESTADOS[o.estado]); }
  else if (d.ver) { detalle(d.ver); return; }
  else if (d.a === 'repetir') { const L = ultimo(); S.cart = {...L.items}; S.form.entrega = L.entrega; S.form.pago = L.pago; save(); render(); $('carrito').scrollIntoView({behavior: 'smooth'}); toast('Cargamos tu último pedido. Cambia cantidades, agrega o quita lo que necesites.'); return; }
  else if (d.a === 'enviar') { enviar(); return; }
  else if (d.a === 'salir') { S.user = null; S.cart = {}; }
  else if (d.a === 'guardarCfg') { S.cfg.porDia = Math.max(1, +$('cDia').value || 20); S.cfg.plantilla = $('cTpl').value; S.cfg.base = $('cBase').value.trim(); toast('Ajustes guardados.'); }
  else if (d.a === 'exportar') { exportar(); return; }
  else if (d.a === 'buscarCP') { buscarCP(b); return; }
  else if (d.a === 'reiniciar') { $('dlgBody').innerHTML = `<h2>¿Reiniciar el prototipo?</h2><p>Se borran pedidos, etapas y notas de este navegador y se vuelve a cargar la lista original.</p><div class="row"><button data-a="reiniciarSi" style="background:var(--red)">Sí, reiniciar</button><button class="ghost" data-a="cerrar">Cancelar</button></div>`; $('dlg').showModal(); return; }
  else return;
  save(); render();
});
$('dlg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target === $('dlg')) $('dlg').close(); return; }
  if (b.dataset.a === 'cerrar') $('dlg').close();
  if (b.dataset.a === 'guardarPro') { const p = S.prospectos.find(x => x.id === b.dataset.id), et = +$('dEt').value; p.nota = $('dNota').value; p.redExtra = $('dRed').value.trim(); p.catP = $('dCatP').value; p.catS = $('dCatS').value; if (et !== p.etapa) etapa(p, et); save(); $('dlg').close(); render(); toast('Prospecto actualizado.'); }
  if (b.dataset.a === 'reiniciarSi') { try { localStorage.removeItem(KEY); } catch (err) {} location.reload(); }
});
app.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'ent') { leerForm(); S.form.entrega = t.value; }
  else if (t.id === 'fac') { leerForm(); S.form.factura = t.checked; }
  else if (t.dataset.set) { const v = Math.max(0, parseInt(t.value) || 0); if (v) S.cart[t.dataset.set] = v; else delete S.cart[t.dataset.set]; }
  else if (t.dataset.f !== undefined && t.tagName === 'SELECT') { S.filtros[t.dataset.f] = t.value; if (t.dataset.f === 'cp') S.filtros.calle = ''; }
  else if (t.id === 'csv' && t.files[0]) { t.files[0].text().then(txt => { try { const r = importar(parseCSV(txt)); toast(`${r.nuevos} nuevos, ${r.act} actualizados.`); S.tab = 'lista'; render(); } catch (err) { toast('No se pudo leer el CSV. Revisa las columnas.'); } }); return; }
  else { leerForm(); save(); return; }
  save(); render();
});
let tq;
app.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { clearTimeout(tq); tq = setTimeout(() => { S.q = t.value; const pos = t.selectionStart; render(); const n = $('q'); n.focus(); n.setSelectionRange(pos, pos); }, 250); }
  if (t.dataset.f === 'q') { clearTimeout(tq); tq = setTimeout(() => { S.filtros.q = t.value; save(); render(); const n = document.querySelector('[data-f=q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); }
});
app.addEventListener('submit', e => {
  if (e.target.id !== 'reg') return; e.preventDefault();
  const ref = new URLSearchParams(location.search).get('ref');
  S.user = {negocio: $('rn').value.trim(), nombre: $('rp').value.trim(), tel: $('rt').value.replace(/\D/g, ''), correo: $('rc').value.trim(), promos: $('rpro').checked, ref};
  if (ref) { const p = S.prospectos.find(x => x.id === ref); if (p && p.etapa < 3) etapa(p, 3); }
  S.cart = {}; save(); render(); toast('Cuenta creada. Ya puedes hacer tu pedido.');
});
$('barGo').onclick = () => $('carrito')?.scrollIntoView({behavior: 'smooth'});
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

/* ================= Arranque ================= */
Promise.all([fetch('data/catalogo.json').then(r => r.json()), fetch('data/prospectos.json').then(r => r.json())]).then(([cat, pros]) => {
  CAT = cat; CAT.productos.forEach(p => PBY[p.id] = p);
  S = load();
  if (!S) {
    S = vacio();
    S.prospectos = pros.map(p => ({...p, etapa: 0, hist: []}));
    // Cliente y pedido de ejemplo para probar "Repetir y editar"
    const top = CAT.productos.filter(p => ['contenedores', 'vasos', 'bolsas'].includes(p.c)).slice(0, 4);
    const ayer = new Date(); ayer.setDate(ayer.getDate() - 7); ayer.setHours(10, 30, 0, 0);
    S.user = {negocio: 'Café La Esquina (ejemplo)', nombre: 'Cliente de ejemplo', tel: '9510000000', correo: 'ejemplo@correo.mx', promos: false, ref: null};
    S.orders.push({id: S.next++, cliente: S.user.negocio, tel: S.user.tel, correo: S.user.correo, items: Object.fromEntries(top.map((p, i) => [p.id, [3, 2, 4, 1][i]])), entrega: 'local', hora: ayer.toISOString(), pago: 'Transferencia', factura: false, estado: 3, creado: ayer.toISOString()});
  }
  // Actualiza datos de Google (ubicación, descripción, redes) sin perder etapas ni notas
  const porId = Object.fromEntries(S.prospectos.map(p => [p.id, p]));
  for (const n of pros) { const p = porId[n.id]; if (p) Object.assign(p, {lat: n.lat, lng: n.lng, maps: n.maps, desc: n.desc, redes: n.redes, cerrado: n.cerrado, telefono: p.telefono || n.telefono}); else S.prospectos.push({...n, etapa: 0, hist: []}); }
  S.prospectos.forEach(p => p.score = score(p));
  save(); render();
}).catch(() => { $('app').innerHTML = '<p class="card">No se pudo cargar el catálogo. Revisa que la carpeta data/ esté publicada junto con la página.</p>'; });
}
