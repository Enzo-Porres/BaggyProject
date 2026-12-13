/* Baggy - inventario de maletas. JavaScript puro, datos guardados en el dispositivo (localStorage). */

const STORAGE_KEY = 'baggy.v1';
const PRIMARY = '#6C4DF6';
const OTHER = '__otro__'; // valor del selector para escribir una categoría propia

const TRANSPORTS = {
  avion: { label: 'Avión', icon: '✈️', maxWeight: 23 },
  bus:   { label: 'Bus',   icon: '🚌', maxWeight: 20 },
  tren:  { label: 'Tren',  icon: '🚆', maxWeight: 25 },
  barco: { label: 'Barco', icon: '🛳️', maxWeight: 20 },
  auto:  { label: 'Auto',  icon: '🚗', maxWeight: 0 },
  otro:  { label: 'Otro',  icon: '🧳', maxWeight: 0 },
};

const CATEGORIES = [
  { name: 'Ropa', icon: '👕' },
  { name: 'Calzado', icon: '👟' },
  { name: 'Higiene', icon: '🧴' },
  { name: 'Electrónica', icon: '🔌' },
  { name: 'Documentos', icon: '📄' },
  { name: 'Medicamentos', icon: '💊' },
  { name: 'Accesorios', icon: '🎒' },
  { name: 'Otros', icon: '📦' },
];

// Paleta con nombre: el usuario ve el nombre del color, no el código.
const COLORS = [
  { name: 'Azul',      hex: '#4F6BFF' },
  { name: 'Morado',    hex: '#6C4DF6' },
  { name: 'Rosa',      hex: '#F472B6' },
  { name: 'Coral',     hex: '#FB7A5C' },
  { name: 'Ámbar',     hex: '#F5B942' },
  { name: 'Verde',     hex: '#22C58B' },
  { name: 'Turquesa',  hex: '#2EC4D6' },
  { name: 'Grafito',   hex: '#4B5563' },
];

// Importancia de 1 (extra) a 5 (esencial).
const PRIORITY_LABELS = { 5: 'Esencial', 4: 'Muy útil', 3: 'Útil', 2: 'Opcional', 1: 'Extra' };

const SUGGESTIONS = [
  { name: 'Pasaporte o documento de identidad', category: 'Documentos', priority: 5 },
  { name: 'Boletos o confirmación de reserva', category: 'Documentos', priority: 5 },
  { name: 'Tarjetas bancarias y efectivo', category: 'Documentos', priority: 4 },
  { name: 'Seguro de viaje', category: 'Documentos', priority: 3 },
  { name: 'Copias digitales de documentos', category: 'Documentos', priority: 3 },
  { name: 'Medicamentos personales', category: 'Medicamentos', priority: 5 },
  { name: 'Receta médica', category: 'Medicamentos', priority: 3 },
  { name: 'Botiquín básico', category: 'Medicamentos', priority: 2 },
  { name: 'Cargador de teléfono', category: 'Electrónica', priority: 5 },
  { name: 'Adaptador de enchufe', category: 'Electrónica', priority: 4 },
  { name: 'Power bank', category: 'Electrónica', priority: 3 },
  { name: 'Audífonos', category: 'Electrónica', priority: 3 },
  { name: 'Cepillo y pasta de dientes', category: 'Higiene', priority: 5 },
  { name: 'Desodorante', category: 'Higiene', priority: 4 },
  { name: 'Protector solar', category: 'Higiene', priority: 3 },
  { name: 'Champú y acondicionador (tamaño viaje)', category: 'Higiene', priority: 3 },
  { name: 'Muda de ropa interior', category: 'Ropa', priority: 5 },
  { name: 'Zapatos cómodos', category: 'Calzado', priority: 4 },
  { name: 'Chaqueta ligera', category: 'Ropa', priority: 3 },
  { name: 'Pijama', category: 'Ropa', priority: 3 },
  { name: 'Chanclas', category: 'Calzado', priority: 2 },
  { name: 'Botella reutilizable', category: 'Accesorios', priority: 2 },
  { name: 'Candado para maleta', category: 'Accesorios', priority: 2 },
];

const ICON = {
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
};

/* ---------- Estado y almacenamiento ---------- */

let state = loadState();
let bagFilter = 'all';          // all | pending | packed
const openSugCats = new Set();  // categorías desplegadas en sugerencias

function emptyState() {
  return { trips: [], bags: [], items: [] };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...emptyState(), ...JSON.parse(raw) } : emptyState();
  } catch {
    return emptyState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return (crypto.randomUUID && crypto.randomUUID()) ||
    Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function mutate(fn) {
  fn();
  saveState();
  render();
}

/* ---------- Utilidades ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const pageTitle = $('#pageTitle');
const backBtn = $('#backBtn');
const topActions = $('#topActions');
const modal = $('#modal');
const modalForm = $('#modalForm');

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function fmtKg(n) {
  return `${Math.round(Number(n || 0) * 10) / 10} kg`;
}

function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return d ? `${d}/${m}/${y}` : iso;
}

function categoryIcon(name) {
  return CATEGORIES.find((c) => c.name === name)?.icon || '📦';
}

function categoryOrder(name) {
  const i = CATEGORIES.findIndex((c) => c.name === name);
  return i < 0 ? 99 : i;
}

function colorName(hex) {
  return COLORS.find((c) => c.hex.toLowerCase() === String(hex).toLowerCase())?.name || 'Personalizado';
}

function bagsOfTrip(tripId) {
  return state.bags.filter((b) => b.tripId === tripId);
}

function itemsOfBag(bagId) {
  return state.items.filter((i) => i.bagId === bagId);
}

function bagWeight(bag) {
  const contents = itemsOfBag(bag.id)
    .reduce((sum, i) => sum + (Number(i.weight) || 0) * (Number(i.qty) || 1), 0);
  return (Number(bag.emptyWeight) || 0) + contents;
}

function bagLimit(bag) {
  return Number(bag.maxWeight) || 0;
}

function bagProgress(bag) {
  const items = itemsOfBag(bag.id);
  const packed = items.filter((i) => i.packed).length;
  return { total: items.length, packed, pct: items.length ? Math.round((packed / items.length) * 100) : 0 };
}

function tripProgress(trip) {
  const bags = bagsOfTrip(trip.id);
  const items = bags.flatMap((b) => itemsOfBag(b.id));
  const packed = items.filter((i) => i.packed).length;
  return { total: items.length, packed, pct: items.length ? Math.round((packed / items.length) * 100) : 0 };
}

/** Anillo de progreso en SVG. */
function ring(pct, size = 56, stroke = 6, color = PRIMARY, track = '#EEF0F6') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(100, Math.max(0, pct)) / 100);
  const half = size / 2;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-label="${pct}%">
    <circle cx="${half}" cy="${half}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${half}" cy="${half}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
      stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}"
      transform="rotate(-90 ${half} ${half})"/>
    <text class="ring-text" x="50%" y="50%" text-anchor="middle" dominant-baseline="central">${Math.round(pct)}%</text>
  </svg>`;
}

/* ---------- Formularios (hoja modal) ---------- */

modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });

// Botones de cierre (✕) de cualquier hoja, también tras redibujar su contenido.
modalForm.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) modal.close();
});

/** Muestra la hoja. En pantallas táctiles no se enfoca el primer campo, para que el teclado no se abra solo. */
function showSheet() {
  modal.showModal();
  if (window.matchMedia('(pointer: coarse)').matches) {
    // Quitar el foco de cualquier campo para que el teclado no aparezca.
    const active = document.activeElement;
    if (active && active.matches('input, textarea, select')) active.blur();
    modal.focus();
  }
}

/** Permite cerrar la hoja arrastrando su encabezado o la barra superior hacia abajo (solo táctil). */
function enableSwipeToClose() {
  let startY = null;
  let pointerId = null;

  modal.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !e.target.closest('.sheet-handle, .sheet-top')) return;
    startY = e.clientY;
    pointerId = e.pointerId;
    modal.setPointerCapture(pointerId);
    modal.style.transition = 'none';
  });

  modal.addEventListener('pointermove', (e) => {
    if (startY === null) return;
    modal.style.transform = `translateY(${Math.max(0, e.clientY - startY)}px)`;
  });

  const finish = (e) => {
    if (startY === null) return;
    const dy = Math.max(0, e.clientY - startY);
    startY = null;
    try { modal.releasePointerCapture(pointerId); } catch { /* el puntero ya no estaba capturado */ }
    modal.style.transition = '';
    modal.style.transform = '';
    if (dy > 90) modal.close();
  };
  modal.addEventListener('pointerup', finish);
  modal.addEventListener('pointercancel', finish);
}

function isVisible(field, data) {
  return !field.visibleWhen || field.visibleWhen(data);
}

function collectData(fields) {
  const data = {};
  for (const f of fields) {
    const el = modalForm.elements[f.name];
    if (!el) continue;
    if (f.type === 'checkbox') data[f.name] = el.checked;
    else if (f.type === 'number') data[f.name] = el.value === '' ? '' : Number(el.value);
    else data[f.name] = el.value.trim();
  }
  return data;
}

function fieldHTML(f, cur) {
  const wrap = `data-field="${f.name}"`;

  if (f.type === 'checkbox') {
    return `<label class="check-row" ${wrap}>
      <input type="checkbox" name="${f.name}" ${cur ? 'checked' : ''}><span>${esc(f.label)}</span></label>`;
  }

  if (f.type === 'color') {
    const swatches = COLORS.map((c) =>
      `<button type="button" class="swatch-btn${c.hex === cur ? ' on' : ''}" data-hex="${c.hex}"
        style="--c:${c.hex}" aria-label="${c.name}" title="${c.name}"></button>`).join('');
    return `<div class="field" ${wrap}>
      <span class="field-label">${esc(f.label)}</span>
      <div class="palette">${swatches}</div>
      <input type="hidden" name="${f.name}" value="${esc(cur)}">
      <input class="color-name" type="text" readonly value="${esc(colorName(cur))}">
    </div>`;
  }

  let control;
  if (f.type === 'select') {
    const options = f.options.map((o) =>
      `<option value="${esc(o.value)}" ${String(o.value) === String(cur) ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
    control = `<select name="${f.name}">${options}</select>`;
  } else if (f.type === 'textarea') {
    control = `<textarea name="${f.name}" rows="2" placeholder="${esc(f.placeholder || '')}">${esc(cur)}</textarea>`;
  } else {
    const step = f.step ? `step="${f.step}"` : '';
    const min = f.min !== undefined ? `min="${f.min}"` : '';
    control = `<input name="${f.name}" type="${f.type || 'text'}" value="${esc(cur)}" ${step} ${min}
      placeholder="${esc(f.placeholder || '')}" autocomplete="off">`;
  }
  return `<label class="field" ${wrap}><span class="field-label">${esc(f.label)}</span>${control}</label>`;
}

/**
 * fields: [{ name, label, type, options, value, required, step, min, placeholder, visibleWhen(data) }]
 * Los campos "required" se validan a mano (no con el atributo HTML) porque pueden estar ocultos.
 */
function openForm({ title, fields, values = {}, submitLabel = 'Guardar', onSubmit, onDelete }) {
  modalForm.innerHTML = `
    <div class="sheet-handle"></div>
    <div class="sheet-top"><h3>${esc(title)}</h3><button type="button" class="icon-btn sm" data-close aria-label="Cerrar">✕</button></div>
    ${fields.map((f) => fieldHTML(f, values[f.name] ?? f.value ?? '')).join('')}
    <div class="form-error"></div>
    <div class="modal-footer">
      ${onDelete ? '<button type="button" class="btn-text" data-delete>Eliminar</button>' : '<span></span>'}
      <div class="right">
        <button type="button" class="btn-ghost" data-cancel>Cancelar</button>
        <button type="submit" class="btn-primary">${esc(submitLabel)}</button>
      </div>
    </div>`;

  // Paleta de colores: al elegir un color se guarda su código y se muestra su nombre.
  modalForm.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.onclick = () => {
      const wrap = btn.closest('.field');
      wrap.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('on', b === btn));
      wrap.querySelector('input[type="hidden"]').value = btn.dataset.hex;
      wrap.querySelector('.color-name').value = colorName(btn.dataset.hex);
    };
  });

  // Mostrar u ocultar campos condicionales (p. ej. "categoría personalizada").
  const refreshVisibility = () => {
    const data = collectData(fields);
    for (const f of fields) {
      const wrap = modalForm.querySelector(`[data-field="${f.name}"]`);
      if (wrap) wrap.hidden = !isVisible(f, data);
    }
  };
  modalForm.oninput = refreshVisibility;
  modalForm.onchange = refreshVisibility;
  refreshVisibility();

  modalForm.onsubmit = (e) => {
    e.preventDefault();
    const data = collectData(fields);
    const missing = fields.find((f) => f.required && isVisible(f, data) &&
      (data[f.name] === '' || data[f.name] === undefined));
    if (missing) {
      modalForm.querySelector('.form-error').textContent = `Completa el campo "${missing.label}".`;
      return;
    }
    modal.close();
    onSubmit(data);
  };
  modalForm.querySelector('[data-cancel]').onclick = () => modal.close();
  if (onDelete) {
    modalForm.querySelector('[data-delete]').onclick = () => {
      if (confirm('¿Seguro que quieres eliminar esto? No se puede deshacer.')) {
        modal.close();
        onDelete();
      }
    };
  }

  showSheet();
}

/* ---------- Encabezado y navegación ---------- */

function setHeader({ title, back = null, actions = '' }) {
  pageTitle.textContent = title;
  if (back) {
    backBtn.hidden = false;
    backBtn.setAttribute('href', back);
  } else {
    backBtn.hidden = true;
  }
  topActions.innerHTML = actions;
}

function setActiveTab(route) {
  $('#tabHome').classList.toggle('active', route === 'home' || route === 'trip' || route === 'bag');
}

function navigate(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function render() {
  const hash = location.hash || '#/';
  const tripMatch = hash.match(/^#\/trip\/(.+)$/);
  const bagMatch = hash.match(/^#\/bag\/(.+)$/);

  if (tripMatch) {
    const trip = state.trips.find((t) => t.id === tripMatch[1]);
    if (trip) { setActiveTab('trip'); return renderTrip(trip); }
  }
  if (bagMatch) {
    const bag = state.bags.find((b) => b.id === bagMatch[1]);
    if (bag) { setActiveTab('bag'); return renderBag(bag); }
  }
  setActiveTab('home');
  renderHome();
}

/* ---------- Inicio: viajes ---------- */

function sortedTrips() {
  return [...state.trips].sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.localeCompare(b.date);
  });
}

function tripCardHTML(t) {
  const tr = TRANSPORTS[t.transport] || TRANSPORTS.otro;
  const bags = bagsOfTrip(t.id);
  const p = tripProgress(t);
  return `
    <a href="#/trip/${t.id}" class="card">
      <div class="tile" style="background:${PRIMARY}1A">${tr.icon}</div>
      <div class="grow">
        <div class="card-title">${esc(t.name)}</div>
        <div class="muted small">${esc(t.destination || tr.label)}${t.date ? ' · ' + fmtDate(t.date) : ''}</div>
        <div class="chips">
          <span class="chip">${bags.length} maleta${bags.length === 1 ? '' : 's'}</span>
          <span class="chip">${p.total} artículo${p.total === 1 ? '' : 's'}</span>
        </div>
      </div>
      ${ring(p.pct, 52, 5)}
    </a>`;
}

function renderHome() {
  setHeader({ title: 'Baggy' });

  const trips = sortedTrips();
  const allItems = state.items;
  const packed = allItems.filter((i) => i.packed).length;
  const pct = allItems.length ? Math.round((packed / allItems.length) * 100) : 0;

  let html = `
    <section class="hero-simple">
      <p class="muted">Hola, viajero 👋</p>
      <h1>Mis viajes</h1>
    </section>
    <div class="stats">
      <div class="stat"><span>Viajes</span><strong>${trips.length}</strong></div>
      <div class="stat"><span>Maletas</span><strong>${state.bags.length}</strong></div>
      <div class="stat"><span>Listo</span><strong>${pct}%</strong></div>
    </div>
    <div class="section-head"><h2>Próximos viajes</h2></div>`;

  if (!trips.length) {
    html += `
      <div class="empty">
        <div class="empty-icon">🧳</div>
        <p>Aún no tienes viajes.<br>Crea uno para empezar a registrar tus maletas.</p>
        <button class="btn-primary" id="emptyNewTrip" type="button">+ Crear mi primer viaje</button>
      </div>`;
  } else {
    html += `<div class="grid">${trips.map(tripCardHTML).join('')}</div>`;
  }

  app.innerHTML = html;
  const btn = $('#emptyNewTrip');
  if (btn) btn.onclick = () => tripForm();
}

function tripForm(trip = null) {
  const transportOptions = Object.entries(TRANSPORTS).map(([value, t]) => ({ value, label: `${t.icon} ${t.label}` }));
  openForm({
    title: trip ? 'Editar viaje' : 'Nuevo viaje',
    values: trip || { transport: 'avion' },
    fields: [
      { name: 'name', label: 'Nombre del viaje', required: true, placeholder: 'Ej. Vacaciones en Lima' },
      { name: 'destination', label: 'Destino', placeholder: 'Ej. Cusco' },
      { name: 'date', label: 'Fecha de salida', type: 'date' },
      { name: 'transport', label: 'Medio de transporte', type: 'select', options: transportOptions },
      { name: 'notes', label: 'Notas', type: 'textarea' },
    ],
    submitLabel: trip ? 'Guardar' : 'Crear viaje',
    onSubmit: (data) => {
      if (trip) {
        mutate(() => Object.assign(trip, data));
      } else {
        const newTrip = { id: uid(), ...data };
        mutate(() => state.trips.push(newTrip));
        navigate(`#/trip/${newTrip.id}`);
      }
    },
    onDelete: trip ? () => mutate(() => {
      const bagIds = bagsOfTrip(trip.id).map((b) => b.id);
      state.items = state.items.filter((i) => !bagIds.includes(i.bagId));
      state.bags = state.bags.filter((b) => b.tripId !== trip.id);
      state.trips = state.trips.filter((t) => t.id !== trip.id);
      navigate('#/');
    }) : null,
  });
}

/* ---------- Detalle de viaje ---------- */

function bagCardHTML(b) {
  const pr = bagProgress(b);
  const w = bagWeight(b);
  const lim = bagLimit(b);
  const over = lim && w > lim;
  const color = b.color || PRIMARY;
  return `
    <a href="#/bag/${b.id}" class="card">
      <div class="bag-icon" style="background:${color}22">🧳</div>
      <div class="grow">
        <div class="card-title">${esc(b.name)}</div>
        <div class="muted small">${pr.packed}/${pr.total} listos · ${fmtKg(w)}${lim ? ` de ${fmtKg(lim)}` : ''}</div>
        ${lim ? `<div class="bar ${over ? 'over' : ''}"><span style="width:${Math.min(100, (w / lim) * 100)}%"></span></div>` : ''}
      </div>
      ${ring(pr.pct, 48, 5, color)}
    </a>`;
}

function renderTrip(trip) {
  const tr = TRANSPORTS[trip.transport] || TRANSPORTS.otro;
  const bags = bagsOfTrip(trip.id);
  const p = tripProgress(trip);
  const over = bags.filter((b) => bagLimit(b) && bagWeight(b) > bagLimit(b));
  const totalWeight = bags.reduce((n, b) => n + bagWeight(b), 0);

  setHeader({
    title: trip.name,
    back: '#/',
    actions: `<button class="icon-btn" id="editTrip" type="button" aria-label="Editar viaje">${ICON.edit}</button>`,
  });

  let html = `
    <section class="hero">
      <div class="hero-top">
        <span class="chip light">${tr.icon} ${esc(tr.label)}</span>
        <span class="light-muted">${trip.date ? fmtDate(trip.date) : 'Sin fecha'}</span>
      </div>
      <h1>${esc(trip.name)}</h1>
      <p class="light-muted">${esc(trip.destination || 'Sin destino')}</p>
      <div class="hero-bottom">
        ${ring(p.pct, 84, 8, '#FFFFFF', 'rgba(255,255,255,0.25)')}
        <div>
          <p class="light-muted">Artículos empacados</p>
          <strong class="big">${p.packed} / ${p.total}</strong>
        </div>
      </div>
    </section>

    ${over.length ? `<div class="alert">⚠️ ${over.length} maleta(s) superan su límite de peso de ${esc(tr.label.toLowerCase())}.</div>` : ''}

    <div class="stats">
      <div class="stat"><span>Maletas</span><strong>${bags.length}</strong></div>
      <div class="stat"><span>Peso total</span><strong>${fmtKg(totalWeight)}</strong></div>
      <div class="stat ${over.length ? 'over' : ''}"><span>Sobrepeso</span><strong>${over.length}</strong></div>
    </div>

    <div class="section-head"><h2>Maletas</h2></div>`;

  html += bags.length
    ? `<div class="grid">${bags.map(bagCardHTML).join('')}</div>`
    : `<div class="empty"><p>Agrega tus maletas: de mano, documentada o mochila.</p></div>`;

  html += `
    <button class="btn-primary block" id="newBag" type="button">+ Agregar maleta</button>
    <button class="btn-ghost block" id="printTrip" type="button">Imprimir lista</button>`;

  app.innerHTML = html;
  $('#editTrip').onclick = () => tripForm(trip);
  $('#newBag').onclick = () => bagForm(null, trip);
  $('#printTrip').onclick = () => window.print();
}

function bagForm(bag, trip) {
  const transport = TRANSPORTS[trip.transport] || TRANSPORTS.otro;
  const usedColors = bagsOfTrip(trip.id).map((b) => b.color);
  const freeColor = COLORS.find((c) => !usedColors.includes(c.hex)) || COLORS[0];

  openForm({
    title: bag ? 'Editar maleta' : 'Nueva maleta',
    values: bag || { color: freeColor.hex, maxWeight: transport.maxWeight || '' },
    fields: [
      { name: 'name', label: 'Nombre de la maleta', required: true, placeholder: 'Ej. Maleta grande' },
      { name: 'color', label: 'Color', type: 'color' },
      { name: 'emptyWeight', label: 'Peso de la maleta vacía (kg)', type: 'number', step: '0.1', min: 0 },
      { name: 'maxWeight', label: 'Límite de peso (kg, 0 = sin límite)', type: 'number', step: '0.5', min: 0 },
      { name: 'notes', label: 'Notas', type: 'textarea' },
    ],
    submitLabel: bag ? 'Guardar' : 'Crear maleta',
    onSubmit: (data) => {
      if (bag) {
        mutate(() => Object.assign(bag, data));
      } else {
        mutate(() => state.bags.push({ id: uid(), tripId: trip.id, ...data }));
      }
    },
    onDelete: bag ? () => mutate(() => {
      state.items = state.items.filter((i) => i.bagId !== bag.id);
      state.bags = state.bags.filter((b) => b.id !== bag.id);
      navigate(`#/trip/${trip.id}`);
    }) : null,
  });
}

/* ---------- Detalle de maleta ---------- */

function itemRowHTML(it) {
  const meta = [
    it.weight ? `${fmtKg(it.weight)} c/u` : '',
    it.notes ? esc(it.notes) : '',
  ].filter(Boolean).join(' · ');
  return `
    <li class="item ${it.packed ? 'done' : ''}">
      <label class="check">
        <input type="checkbox" data-toggle="${it.id}" ${it.packed ? 'checked' : ''} aria-label="Empacado">
        <span></span>
      </label>
      <div class="grow">
        <div class="item-name">${esc(it.name)} ${it.qty > 1 ? `<span class="qty">×${it.qty}</span>` : ''}</div>
        ${meta ? `<div class="item-meta">${meta}</div>` : ''}
      </div>
      <button class="icon-btn sm" data-edit="${it.id}" type="button" aria-label="Editar artículo">${ICON.edit}</button>
    </li>`;
}

function renderBag(bag) {
  const trip = state.trips.find((t) => t.id === bag.tripId);
  const items = itemsOfBag(bag.id);
  const pr = bagProgress(bag);
  const w = bagWeight(bag);
  const lim = bagLimit(bag);
  const over = lim && w > lim;
  const color = bag.color || PRIMARY;

  setHeader({
    title: bag.name,
    back: trip ? `#/trip/${trip.id}` : '#/',
    actions: `<button class="icon-btn" id="editBag" type="button" aria-label="Editar maleta">${ICON.edit}</button>`,
  });

  const keep = {
    all: () => true,
    pending: (i) => !i.packed,
    packed: (i) => i.packed,
  }[bagFilter];
  const filtered = items.filter(keep);

  const groups = {};
  for (const it of filtered) (groups[it.category || 'Otros'] ||= []).push(it);
  const order = Object.keys(groups).sort((a, b) => categoryOrder(a) - categoryOrder(b) || a.localeCompare(b));

  let html = `
    <section class="bag-hero">
      <div class="bag-big" style="background:${color}">🧳</div>
      <div class="grow">
        <p class="muted small" style="margin:0">Peso total</p>
        <span class="big ${over ? 'danger' : ''}">${fmtKg(w)}</span>
        <span class="muted small"> ${lim ? 'de ' + fmtKg(lim) : 'sin límite'}</span>
        ${lim ? `<div class="bar ${over ? 'over' : ''}"><span style="width:${Math.min(100, (w / lim) * 100)}%"></span></div>` : ''}
        <p class="muted small" style="margin:8px 0 0">${pr.packed} de ${pr.total} empacados · ${esc(colorName(color))}</p>
      </div>
    </section>

    ${over ? `<div class="alert">⚠️ Pesa ${fmtKg(w - lim)} más que el límite. Saca algo o pásalo a otra maleta.</div>` : ''}

    <div class="segmented" role="tablist">
      <button type="button" data-filter="all" class="${bagFilter === 'all' ? 'on' : ''}">Todos (${items.length})</button>
      <button type="button" data-filter="pending" class="${bagFilter === 'pending' ? 'on' : ''}">Pendientes (${items.length - pr.packed})</button>
      <button type="button" data-filter="packed" class="${bagFilter === 'packed' ? 'on' : ''}">Listos (${pr.packed})</button>
    </div>`;

  if (!filtered.length) {
    html += `<div class="empty"><p>${items.length
      ? 'No hay artículos en este filtro.'
      : 'La maleta está vacía. Agrega artículos o usa las sugerencias.'}</p></div>`;
  }

  for (const cat of order) {
    const list = groups[cat];
    html += `
      <section class="group">
        <div class="group-head"><span>${categoryIcon(cat)} ${esc(cat)}</span><span class="muted small">${list.length}</span></div>
        <ul class="card-list">${list.map(itemRowHTML).join('')}</ul>
      </section>`;
  }

  html += `
    <div class="bag-actions">
      <button class="btn-primary" id="addItem" type="button">+ Artículo</button>
      <button class="btn-ghost" id="openSuggestions" type="button">💡 Sugerencias</button>
    </div>`;

  app.innerHTML = html;

  $('#editBag').onclick = () => bagForm(bag, trip || { transport: 'otro' });
  $('#addItem').onclick = () => itemForm(null, bag);
  $('#openSuggestions').onclick = () => openSuggestions(bag);

  app.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.onclick = () => { bagFilter = btn.dataset.filter; render(); };
  });
  app.querySelectorAll('[data-toggle]').forEach((el) => {
    el.onchange = () => mutate(() => {
      const it = state.items.find((i) => i.id === el.dataset.toggle);
      if (it) it.packed = el.checked;
    });
  });
  app.querySelectorAll('[data-edit]').forEach((el) => {
    el.onclick = () => {
      const it = state.items.find((i) => i.id === el.dataset.edit);
      if (it) itemForm(it, bag);
    };
  });
}

/* Valores del formulario de artículo; una categoría personalizada se muestra como "Otro". */
function itemValues(item) {
  if (!item) return { category: 'Ropa', customCategory: '', qty: 1 };
  const known = CATEGORIES.some((c) => c.name === item.category);
  return { ...item, category: known ? item.category : OTHER, customCategory: known ? '' : item.category };
}

function itemForm(item, bag) {
  const categoryOptions = [
    ...CATEGORIES.map((c) => ({ value: c.name, label: `${c.icon} ${c.name}` })),
    { value: OTHER, label: '✏️ Otra (escribir)' },
  ];

  openForm({
    title: item ? 'Editar artículo' : 'Nuevo artículo',
    values: itemValues(item),
    fields: [
      { name: 'name', label: 'Nombre del artículo', required: true, placeholder: 'Ej. Zapatillas de running' },
      { name: 'category', label: 'Categoría', type: 'select', options: categoryOptions },
      {
        name: 'customCategory', label: 'Nombre de la categoría', required: true,
        placeholder: 'Ej. Deportes', visibleWhen: (d) => d.category === OTHER,
      },
      { name: 'qty', label: 'Cantidad', type: 'number', min: 1, step: '1' },
      { name: 'weight', label: 'Peso por unidad (kg)', type: 'number', min: 0, step: '0.01', placeholder: 'Opcional' },
      { name: 'packed', label: 'Ya está empacado', type: 'checkbox' },
      { name: 'notes', label: 'Notas', type: 'textarea' },
    ],
    submitLabel: item ? 'Guardar' : 'Agregar',
    onSubmit: (data) => {
      const clean = {
        name: data.name,
        category: data.category === OTHER ? (data.customCategory || 'Otros') : data.category,
        qty: Math.max(1, Number(data.qty) || 1),
        weight: data.weight === '' ? '' : Math.max(0, Number(data.weight) || 0),
        packed: !!data.packed,
        notes: data.notes || '',
      };
      if (item) {
        mutate(() => Object.assign(item, clean));
      } else {
        mutate(() => state.items.push({ id: uid(), bagId: bag.id, ...clean }));
      }
    },
    onDelete: item ? () => mutate(() => {
      state.items = state.items.filter((i) => i.id !== item.id);
    }) : null,
  });
}

/* ---------- Sugerencias ---------- */

function openSuggestions(bag) {
  drawSuggestions(bag);
  showSheet();
}

/** Dibuja la hoja de sugerencias. Se vuelve a dibujar tras cada cambio para mantenerla al día. */
function drawSuggestions(bag) {
  const scroll = modal.scrollTop;
  const existing = new Set(itemsOfBag(bag.id).map((i) => i.name.trim().toLowerCase()));

  // Agrupar por categoría, excluyendo lo que ya está en la maleta.
  const groups = {};
  SUGGESTIONS.forEach((s, idx) => {
    if (existing.has(s.name.toLowerCase())) return;
    (groups[s.category] ||= []).push({ ...s, idx });
  });
  for (const cat of Object.keys(groups)) groups[cat].sort((a, b) => b.priority - a.priority);

  // Categorías ordenadas por la importancia de su artículo más relevante.
  const cats = Object.keys(groups).sort((a, b) => groups[b][0].priority - groups[a][0].priority);

  const catOptions = [
    ...CATEGORIES.map((c) => `<option value="${esc(c.name)}">${c.icon} ${esc(c.name)}</option>`),
    `<option value="${OTHER}">✏️ Otra (escribir)</option>`,
  ].join('');

  const groupsHTML = cats.length
    ? cats.map((cat) => `
        <details class="sug-group" data-cat="${esc(cat)}" ${openSugCats.has(cat) ? 'open' : ''}>
          <summary><span>${categoryIcon(cat)} ${esc(cat)}</span><span class="count">${groups[cat].length}</span></summary>
          <ul class="sug-list">
            ${groups[cat].map((s) => `
              <li>
                <div class="grow">
                  <div class="item-name">${esc(s.name)}</div>
                  <span class="prio p${s.priority}">${PRIORITY_LABELS[s.priority]}</span>
                </div>
                <button type="button" class="btn-add" data-add="${s.idx}" aria-label="Agregar ${esc(s.name)}">+</button>
              </li>`).join('')}
          </ul>
        </details>`).join('')
    : `<p class="muted center">Ya agregaste todas las sugerencias 🎉</p>`;

  modalForm.innerHTML = `
    <div class="sheet-handle"></div>
    <div class="sheet-top">
      <div><h3>Sugerencias</h3><span class="muted small">Ordenadas por importancia</span></div>
      <button type="button" class="icon-btn sm" data-close aria-label="Cerrar">✕</button>
    </div>

    <div class="custom-add">
      <span class="field-label">Agregar artículo personalizado</span>
      <input name="sugName" type="text" placeholder="Nombre del artículo" autocomplete="off">
      <div class="row-2">
        <select name="sugCategory">${catOptions}</select>
        <button type="submit" class="btn-primary">+ Agregar</button>
      </div>
      <input name="sugCustomCat" type="text" placeholder="Nombre de la nueva categoría" autocomplete="off" hidden>
      <div class="form-error"></div>
    </div>

    ${groupsHTML}

    <div class="modal-footer">
      <span></span>
      <div class="right"><button type="button" class="btn-ghost" data-cancel>Cerrar</button></div>
    </div>`;

  // Personalizado: mostrar el campo de categoría propia solo si se elige "Otra".
  const catSelect = modalForm.elements.sugCategory;
  const customCat = modalForm.elements.sugCustomCat;
  catSelect.onchange = () => { customCat.hidden = catSelect.value !== OTHER; };

  modalForm.onsubmit = (e) => {
    e.preventDefault();
    const name = modalForm.elements.sugName.value.trim();
    let category = catSelect.value;
    if (category === OTHER) category = customCat.value.trim();
    const err = modalForm.querySelector('.custom-add .form-error');
    if (!name) { err.textContent = 'Escribe el nombre del artículo.'; return; }
    if (!category) { err.textContent = 'Escribe el nombre de la categoría.'; return; }
    mutate(() => state.items.push({ id: uid(), bagId: bag.id, name, category, qty: 1, weight: '', packed: false, notes: '' }));
    drawSuggestions(bag);
  };

  modalForm.querySelectorAll('details').forEach((d) => {
    d.addEventListener('toggle', () => {
      const cat = d.dataset.cat;
      if (d.open) openSugCats.add(cat); else openSugCats.delete(cat);
    });
  });
  modalForm.querySelectorAll('[data-add]').forEach((btn) => {
    btn.onclick = () => {
      const s = SUGGESTIONS[Number(btn.dataset.add)];
      mutate(() => state.items.push({ id: uid(), bagId: bag.id, name: s.name, category: s.category, qty: 1, weight: '', packed: false, notes: '' }));
      drawSuggestions(bag);
    };
  });
  modalForm.querySelector('[data-cancel]').onclick = () => modal.close();

  modal.scrollTop = scroll;
}

/* ---------- Respaldo (exportar / importar) ---------- */

function openBackup() {
  modalForm.innerHTML = `
    <div class="sheet-handle"></div>
    <div class="sheet-top"><h3>Respaldo de datos</h3><button type="button" class="icon-btn sm" data-close aria-label="Cerrar">✕</button></div>
    <p class="muted" style="margin:0">Exporta tus viajes a un archivo o restaura uno anterior.</p>
    <div class="backup-actions">
      <button type="button" class="btn-primary block" data-export>⬇ Exportar respaldo</button>
      <button type="button" class="btn-ghost block" data-import>⬆ Importar respaldo</button>
    </div>
    <div class="modal-footer">
      <span></span>
      <div class="right"><button type="button" class="btn-ghost" data-cancel>Cerrar</button></div>
    </div>`;
  modalForm.onsubmit = (e) => e.preventDefault();
  modalForm.querySelector('[data-cancel]').onclick = () => modal.close();
  modalForm.querySelector('[data-export]').onclick = exportData;
  modalForm.querySelector('[data-import]').onclick = () => $('#importInput').click();
  showSheet();
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `baggy-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('#importInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.trips) || !Array.isArray(data.bags) || !Array.isArray(data.items)) {
      throw new Error('Formato inválido');
    }
    if (!confirm('Importar reemplazará los datos actuales. ¿Continuar?')) return;
    state = { ...emptyState(), ...data };
    saveState();
    render();
  } catch {
    alert('El archivo no es un respaldo válido de Baggy.');
  }
});

/* ---------- Barra inferior ---------- */

$('#fabNew').onclick = () => tripForm();
$('#tabBackup').onclick = openBackup;

/* ---------- Arranque ---------- */

enableSwipeToClose();
window.addEventListener('hashchange', render);
render();
