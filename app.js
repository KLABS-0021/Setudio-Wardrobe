/* Setudio Wardrobe. The list lives in this browser only (localStorage). */
{
const $ = (id) => document.getElementById(id);
const KEY = 'setudio-wardrobe-v1';
const TEAMS = ['Talent', 'Musician', 'Production'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
const STATES = ['To do', 'Needs alteration', 'Done'];
const TIMES = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '20:00', '21:00'];
const COLS = ['Name', 'Team', 'Role', 'Shirt size', 'Outfit colour', 'Fitting date', 'Fitting time', 'Fitting status', 'Notes'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = (n) => String(n).padStart(2, '0');
const parts = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d, w: new Date(y, m - 1, d).getDay() }; };
const niceDate = (iso, year) => { if (!iso) return ''; const p = parts(iso); return `${DAY[p.w]}${year ? ',' : ''} ${p.d} ${MON[p.m - 1].slice(0, 3)}${year ? ' ' + p.y : ''}`; };
const niceTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const niceFit = (p) => [niceDate(p.date, true), niceTime(p.time)].filter(Boolean).join(', ');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

/* ---------- data ---------- */
const clean = (p) => ({
  id: String(p.id || newId()), name: String(p.name || '').trim(), team: TEAMS.includes(p.team) ? p.team : 'Talent', role: String(p.role || '').trim(),
  size: String(p.size || '').trim(), colour: String(p.colour || '').trim(), date: /^\d{4}-\d\d-\d\d$/.test(p.date) ? p.date : '', time: /^\d\d:\d\d$/.test(p.time) ? p.time : '',
  status: STATES.includes(p.status) ? p.status : 'To do', notes: String(p.notes || '').trim()
});
const cleanList = (l) => ({ title: String(l?.title || 'New project'), people: (Array.isArray(l?.people) ? l.people : []).map(clean).filter((p) => p.name) });
let list, tab = 'All', draft = null, before = '', saveFailed = false;
/* A link can carry a starting list after #l=, so names never sit in the public code. It is used only while this device has no people. */
const fromLink = (address) => {
  const m = /#l=([\w-]+)/.exec(address); if (!m) return null;
  try {
    const raw = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), lines = new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))).split('\n');
    return { title: lines[0], people: lines.slice(1, 301).map((l) => { const [t, name, role] = l.split('|'); return { team: TEAMS[t], name, role }; }) };
  } catch { return null; }
};
try { const s = localStorage.getItem(KEY); list = cleanList(s ? JSON.parse(s) : window.START); } catch { list = cleanList(window.START); }
const linked = list.people.length ? null : fromLink(location.hash);
if (linked) list = cleanList(linked);
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(list)); saveFailed = false; }
  catch { if (!saveFailed) toast('This browser is not saving. Send yourself the Excel file.'); saveFailed = true; }
};

/* ---------- list ---------- */
const draw = () => {
  if (document.activeElement !== $('title')) $('title').value = list.title;
  $('count').firstChild.textContent = `${list.people.filter((p) => p.size).length} of ${list.people.length}`;
  $('tabs').innerHTML = [['All', 'All'], ['Talent', 'Talent'], ['Musician', 'Musicians'], ['Production', 'Production']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${k === tab}">${n}</button>`).join('');
  const rows = TEAMS.flatMap((t) => list.people.filter((p) => p.team === t && (tab === 'All' || tab === t)));
  $('rows').innerHTML = rows.map((p) => `<li><button data-id="${esc(p.id)}" class="${draft?.id === p.id ? 'cur' : ''}"><span class="z${p.size ? '' : ' no'}${p.size.length > 4 ? ' lng' : ''}">${p.size ? esc(p.size) : '<span aria-label="No size yet">?</span>'}</span><span class="n"><b>${esc(p.name)}</b><i>${esc(p.role)}</i></span><span class="c wide">${esc(p.colour)}</span><span class="f${p.date || p.time ? '' : ' none'}">${p.date || p.time ? `${niceDate(p.date) || 'Date not set'}<br>${niceTime(p.time) || 'Time not set'}` : 'No date<br>yet'}</span><span class="s wide ${p.status.split(' ')[0]}">${p.status}</span></button></li>`).join('');
  $('empty').hidden = list.people.length > 0;
};
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; draw(); $('tabs').querySelector('[aria-pressed=true]').focus(); } };
$('rows').onclick = (e) => { const b = e.target.closest('button'); if (b) edit(list.people.find((p) => p.id === b.dataset.id)); };
$('title').onchange = () => { list.title = $('title').value.trim() || 'New project'; $('title').value = list.title; save(); };
$('title').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
$('add').onclick = () => edit(clean({ team: tab === 'All' ? 'Talent' : tab }), true);

/* ---------- edit form ---------- */
const phone = matchMedia('(max-width:759px)');
const fields = { name: 'f-name', role: 'f-role', colour: 'f-colour', notes: 'f-notes' };
const seg = (id, all, on) => { $(id).innerHTML = all.map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === on}">${v}</button>`).join(''); };
const drawForm = () => {
  const other = draft.other || (draft.size && !SIZES.includes(draft.size));
  seg('f-team', TEAMS, draft.team); seg('f-status', STATES, draft.status); seg('f-size', [...SIZES, 'Other'], other ? 'Other' : draft.size);
  $('otherbox').hidden = !other; $('f-fit').firstChild.textContent = niceFit(draft) || 'Choose date and time';
};
const changed = () => draft && JSON.stringify({ ...draft, other: 0 }) !== before;
const edit = (p, isNew) => {
  if (draft && changed() && draft.name.trim()) commit(true);
  draft = { ...p, isNew: !!isNew, other: 0 }; before = JSON.stringify(draft);
  for (const k in fields) $(fields[k]).value = draft[k];
  $('f-other').value = SIZES.includes(draft.size) ? '' : draft.size;
  $('who').textContent = isNew ? 'New person' : p.name; $('del').hidden = !!isNew; $('err').textContent = '';
  drawForm(); $('ed').classList.add('on'); document.querySelector('.body').scrollTop = 0; draw();
  if (phone.matches && !history.state?.ed) history.pushState({ ed: 1 }, '');
  (isNew ? $('f-name') : $('cancel')).focus({ preventScroll: true });
};
const shut = () => { draft = null; $('ed').classList.remove('on'); draw(); if (history.state?.ed) history.back(); };
addEventListener('popstate', () => { if (draft) { if (changed() && draft.name.trim()) commit(); else shut(); } });
const commit = (quiet) => {
  const p = clean(draft), i = list.people.findIndex((x) => x.id === p.id);
  if (i < 0) list.people.push(p); else list.people[i] = p;
  save(); toast(`${p.name} saved`); if (!quiet) shut();
};
$('ed').onsubmit = (e) => { e.preventDefault(); if (!draft) return; if (!draft.name.trim()) { $('err').textContent = 'Type a name first.'; $('f-name').focus(); return; } commit(); };
for (const k in fields) $(fields[k]).oninput = (e) => { draft[k] = e.target.value; if (k === 'name') $('err').textContent = ''; };
$('f-other').oninput = (e) => { draft.size = e.target.value; };
const segClick = (id, set) => { $(id).onclick = (e) => { const v = e.target.closest('button')?.dataset.v; if (!v) return; set(v); drawForm(); $(id).querySelector(`[data-v="${v}"]`).focus(); }; };
segClick('f-team', (v) => { draft.team = v; });
segClick('f-status', (v) => { draft.status = v; });
segClick('f-size', (v) => {
  if (v === 'Other') { draft.other = 1; draft.size = $('f-other').value; $('otherbox').hidden = false; }
  else { draft.other = 0; draft.size = draft.size === v ? '' : v; }
});
$('cancel').onclick = shut;
$('del').onclick = async () => {
  const p = list.people.find((x) => x.id === draft.id);
  if (!await ask(`Delete ${p.name}?`, 'This removes their size, fitting and notes from this device.', 'Delete', 'Keep')) return;
  const old = list; list = { ...list, people: list.people.filter((x) => x.id !== p.id) };
  save(); shut(); toast(`${p.name} deleted`, () => { list = old; save(); draw(); });
};

/* ---------- small dialogs ---------- */
const ask = (t, p, yes, no) => new Promise((done) => {
  $('askt').textContent = t; $('askp').textContent = p; $('yes').textContent = yes; $('no').textContent = no;
  const d = $('ask'); let ok = false;
  $('yes').onclick = () => { ok = true; d.close(); }; $('no').onclick = () => d.close(); d.onclose = () => done(ok);
  d.showModal(); $('no').focus();
});
let tt;
function toast(msg, undo) {
  const t = $('toast'), b = t.querySelector('button'); clearTimeout(tt);
  t.firstChild.textContent = msg; b.hidden = !undo; t.style.paddingRight = undo ? '' : '20px'; t.hidden = false;
  b.onclick = () => { t.hidden = true; undo(); }; tt = setTimeout(() => { t.hidden = true; }, undo ? 8000 : 2600);
}
for (const d of document.querySelectorAll('dialog')) d.onclick = (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } };

/* ---------- calendar ---------- */
let cd = '', ct = '', cy, cm;
const drawCal = () => {
  const lead = (new Date(cy, cm, 1).getDay() + 6) % 7, n = new Date(cy, cm + 1, 0).getDate(), now = today();
  $('mname').textContent = `${MON[cm]} ${cy}`;
  $('days').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<span>${DAY[d]}</span>`).join('') + '<i></i>'.repeat(lead) + Array.from({ length: n }, (_, i) => {
    const iso = `${cy}-${pad(cm + 1)}-${pad(i + 1)}`, we = (lead + i) % 7 > 4;
    return `<button data-d="${iso}" class="${we ? 'we' : ''}${iso === now ? ' now' : ''}" aria-pressed="${iso === cd}" aria-label="${niceDate(iso, true)}">${i + 1}</button>`;
  }).join('');
  $('times').innerHTML = TIMES.map((t) => `<button data-t="${t}" aria-pressed="${t === ct}">${niceTime(t)}</button>`).join('');
  $('time').value = ct;
  $('calok').textContent = cd || ct ? 'Use ' + [niceDate(cd), niceTime(ct)].filter(Boolean).join(', ') : 'Leave blank';
};
const month = (n) => { const d = new Date(cy, cm + n, 1); cy = d.getFullYear(); cm = d.getMonth(); drawCal(); };
$('f-fit').onclick = () => {
  cd = draft.date; ct = draft.time;
  const last = cd || list.people.map((p) => p.date).filter(Boolean).sort().pop() || today(), p = parts(last); cy = p.y; cm = p.m - 1;
  $('calt').textContent = draft.name.trim() ? `Fitting for ${draft.name.trim()}` : 'Fitting'; drawCal(); $('cal').showModal();
};
$('prev').onclick = () => month(-1); $('next').onclick = () => month(1);
$('days').onclick = (e) => { const d = e.target.closest('button')?.dataset.d; if (d) { cd = cd === d ? '' : d; drawCal(); $('days').querySelector(`[data-d="${d}"]`).focus(); } };
$('times').onclick = (e) => { const t = e.target.closest('button')?.dataset.t; if (t) { ct = ct === t ? '' : t; drawCal(); $('times').querySelector(`[data-t="${t}"]`).focus(); } };
$('time').onchange = (e) => { ct = e.target.value; drawCal(); };
$('calclear').onclick = () => { cd = ct = ''; drawCal(); }; $('calback').onclick = () => $('cal').close();
$('calok').onclick = () => { draft.date = cd; draft.time = ct; $('cal').close(); drawForm(); };

/* ---------- PDF and Excel ---------- */
const libs = {};
const lib = (src) => libs[src] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/' + src; s.onload = ok; s.onerror = () => { delete libs[src]; no(new Error('load')); }; document.head.append(s); });
const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const fileName = (end) => (list.title.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Wardrobe') + ' sizes' + end;
const groups = () => TEAMS.map((t) => [t === 'Musician' ? 'Musicians' : t, list.people.filter((p) => p.team === t)]).filter((g) => g[1].length);

const makePdf = async () => {
  await lib('jspdf.umd.min.js'); await lib('jspdf.plugin.autotable.min.js');
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), logo = await image('logo-dark.png');
  const t = today(), p = parts(t);
  doc.setProperties({ title: `${list.title} sizes and fittings`, author: 'Setudio' });
  doc.addImage(logo, 'PNG', 160, 11, 38, 16.2);
  doc.setFont('helvetica', 'bold').setFontSize(21).setTextColor(20, 22, 26);
  const lines = doc.splitTextToSize(list.title, 138).slice(0, 2); doc.text(lines, 12, 19);
  let y = 19 + (lines.length - 1) * 8.5;
  doc.setFont('helvetica', 'normal').setFontSize(10.5).text(`Sizes and fittings, ${p.d} ${MON[p.m - 1]} ${p.y}`, 12, y + 6.5);
  y = Math.max(y + 11, 30); doc.setFillColor(216, 50, 29).rect(12, y, 186, 1.4, 'F'); y += 9;
  for (const [name, people] of groups()) {
    if (y > 255) { doc.addPage(); y = 18; }
    doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor(20, 22, 26).text(name, 12, y);
    doc.autoTable({
      startY: y + 2.5, margin: { left: 12, right: 12, top: 14, bottom: 17 }, theme: 'plain', rowPageBreak: 'avoid',
      head: [['Name', 'Role', 'Size', 'Colour', 'Fitting', 'Status', 'Notes']],
      body: people.map((x) => [x.name, x.role, x.size, x.colour, niceFit(x), x.status, x.notes]),
      styles: { font: 'helvetica', fontSize: 9, cellPadding: { top: 1.9, bottom: 1.9, left: 1, right: 2 }, textColor: [20, 22, 26], lineColor: [205, 208, 214], lineWidth: { bottom: 0.2 }, overflow: 'linebreak' },
      headStyles: { fontStyle: 'bold', lineColor: [20, 22, 26], lineWidth: { bottom: 0.5 } },
      columnStyles: { 0: { cellWidth: 33, fontStyle: 'bold' }, 1: { cellWidth: 38 }, 2: { cellWidth: 14 }, 3: { cellWidth: 21 }, 4: { cellWidth: 30 }, 5: { cellWidth: 20 }, 6: { cellWidth: 30 } }
    });
    y = doc.lastAutoTable.finalY + 11;
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i).setFont('helvetica', 'normal').setFontSize(9).setTextColor(85, 90, 102); doc.text('Made by Setudio', 12, 287); doc.text(`Page ${i} of ${n}`, 198, 287, { align: 'right' }); }
  return new File([doc.output('blob')], fileName('.pdf'), { type: 'application/pdf' });
};

const makeXlsx = async () => {
  await lib('exceljs.min.js');
  const wb = new window.ExcelJS.Workbook(); wb.creator = 'Setudio'; wb.title = list.title;
  const ws = wb.addWorksheet('Sizes and fittings', { views: [{ state: 'frozen', ySplit: 3 }], pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  [24, 13, 32, 11, 18, 18, 13, 18, 36].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.getCell('A1').value = list.title; ws.getCell('A1').font = { bold: true, size: 16 };
  const head = ws.getRow(3); head.values = COLS;
  head.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD8321D' } }; });
  const people = TEAMS.flatMap((t) => list.people.filter((p) => p.team === t));
  people.forEach((p, i) => {
    const d = p.date && parts(p.date), r = ws.getRow(4 + i);
    r.values = [p.name, p.team, p.role, p.size, p.colour, d ? new Date(Date.UTC(d.y, d.m - 1, d.d)) : '', niceTime(p.time), p.status, p.notes];
    r.getCell(6).numFmt = 'ddd, d mmm yyyy'; r.getCell(6).alignment = { horizontal: 'left', vertical: 'top' }; r.getCell(9).alignment = { wrapText: true, vertical: 'top' };
  });
  for (let r = 4; r < people.length + 34; r++) {
    ws.getCell(r, 2).dataValidation = { type: 'list', allowBlank: true, formulae: [`"${TEAMS}"`] };
    ws.getCell(r, 4).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: false, formulae: [`"${SIZES}"`] };
    ws.getCell(r, 8).dataValidation = { type: 'list', allowBlank: true, formulae: [`"${STATES}"`] };
  }
  return new File([await wb.xlsx.writeBuffer()], fileName('.xlsx'), { type: XLSX });
};

/* Files are made when the Share sheet opens, so the phone's share menu can open straight from the tap. */
let ready = {}, downloads = null;
window.claude?.use?.('downloads').then((d) => { downloads = d; }).catch(() => {});
const send = async (kind, msg) => {
  msg.textContent = '';
  let f;
  try { f = await ready[kind]; } catch { msg.textContent = 'The file could not be made. Check your internet, then open Share again.'; return; }
  try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: list.title }); return; } }
  catch (e) { if (e.name === 'AbortError') return; }
  try {
    if (downloads) await downloads.save({ filename: f.name, data: f });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    msg.textContent = `${f.name} is in your downloads. Attach it in WhatsApp or email.`;
  } catch { msg.textContent = 'The file was not saved. Try again.'; }
};
/* ---------- PDF preview: draws the finished file itself, page by page ---------- */
let turn = 0;
const preview = async () => {
  const me = ++turn, box = $('pages'), msg = $('pvmsg');
  box.replaceChildren(); box.classList.remove('zoom'); $('pvz').setAttribute('aria-pressed', false); $('pvok').disabled = true; $('pvt').textContent = 'Check the PDF'; msg.textContent = 'Making the preview…'; $('pv').showModal();
  let f, doc;
  try { f = await ready.pdf; } catch { if (me === turn) msg.textContent = 'The PDF could not be made. Check your internet, then open Share again.'; return; }
  if (me !== turn) return; $('pvok').disabled = false;
  try {
    await lib('pdf.min.js');
    const js = window.pdfjsLib; js.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    doc = await js.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false, useSystemFonts: false, standardFontDataUrl: new URL('lib/fonts/', document.baseURI).href }).promise;
    for (let i = 1; i <= doc.numPages && me === turn; i++) {
      const page = await doc.getPage(i), v = page.getViewport({ scale: 1 }), c = document.createElement('canvas');
      const view = page.getViewport({ scale: Math.min(1700, 780 * (devicePixelRatio || 1)) / v.width });
      c.width = view.width; c.height = view.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${i} of ${doc.numPages}`);
      await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
      if (me === turn) box.append(c);
    }
    if (me === turn) { msg.textContent = ''; $('pvt').textContent = `Check the PDF, ${doc.numPages} ${doc.numPages === 1 ? 'page' : 'pages'}`; }
  } catch { if (me === turn) msg.textContent = 'The preview did not load, but the PDF is ready. You can still send it.'; }
  finally { doc?.destroy(); }
};
$('pvz').onclick = () => { const on = $('pages').classList.toggle('zoom'); $('pvz').setAttribute('aria-pressed', on); };
$('pvok').onclick = () => send('pdf', $('pvmsg')); $('pvx').onclick = () => $('pv').close();
$('pv').onclose = () => { turn++; $('pages').replaceChildren(); };
$('share').onclick = () => {
  if (draft && changed() && draft.name.trim()) commit(true);
  if (!list.people.length) { $('pdf').disabled = $('xls').disabled = true; ready = {}; }
  else { $('pdf').disabled = $('xls').disabled = false; ready = { pdf: makePdf(), xls: makeXlsx() }; for (const k in ready) ready[k].catch(() => {}); }
  $('shmsg').textContent = list.people.length ? '' : 'Add a person first.'; $('sh').showModal();
};
$('pdf').onclick = () => preview(); $('xls').onclick = () => send('xls', $('shmsg')); $('shx').onclick = () => $('sh').close();

/* ---------- open an Excel list ---------- */
const text = (v) => {
  if (v == null) return '';
  if (v instanceof Date) return v;
  if (typeof v === 'object') { if (v.richText) return v.richText.map((r) => r.text).join(''); if ('result' in v) return text(v.result); if ('text' in v) return text(v.text); return ''; }
  return typeof v === 'number' ? v : String(v).trim();
};
const toDate = (v) => {
  if (typeof v === 'number' && v > 20000 && v < 80000) v = new Date(Math.round((v - 25569) * 864e5));
  if (v instanceof Date) return isNaN(v) ? '' : v.toISOString().slice(0, 10); /* Excel dates arrive as UTC midnight */
  let m = /(\d{4})-(\d\d?)-(\d\d?)/.exec(v); if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = /(\d\d?)\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})/i.exec(v);
  if (m) { const i = MON.findIndex((x) => x.slice(0, 3).toLowerCase() === m[2].toLowerCase()); if (i >= 0) return `${m[3]}-${pad(i + 1)}-${pad(m[1])}`; }
  m = /^(\d\d?)[/.](\d\d?)[/.](\d{4})$/.exec(v); return m && +m[2] <= 12 && +m[1] <= 31 ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : ''; /* day first, as in Malaysia */
};
const toTime = (v) => {
  if (v instanceof Date) return `${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}`;
  if (typeof v === 'number') { const n = Math.round((v % 1) * 1440) % 1440; return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; }
  const m = /^(\d\d?)(?:[:.](\d\d))?\s*([ap]m)?/i.exec(v); if (!m || (!m[2] && !m[3])) return '';
  let h = +m[1]; if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0); return h < 24 && +(m[2] || 0) < 60 ? `${pad(h)}:${m[2] || '00'}` : '';
};
const pickOf = (all, v) => all.find((x) => x.toLowerCase() === v.toLowerCase().replace(/s$/, '')) || all.find((x) => x.toLowerCase() === v.toLowerCase());
const readXlsx = async (f) => {
  await lib('exceljs.min.js');
  const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await f.arrayBuffer());
  for (const ws of wb.worksheets) {
    for (let r = 1; r <= Math.min(ws.rowCount, 30); r++) {
      const at = {}; ws.getRow(r).eachCell((c, i) => { at[String(text(c.value)).toLowerCase()] ??= i; });
      if (!at.name || !(at['shirt size'] || at.size || at.role)) continue;
      const people = [];
      for (let i = r + 1; i <= ws.rowCount; i++) {
        const get = (...n) => { const c = n.map((x) => at[x]).find(Boolean); return c ? text(ws.getCell(i, c).value) : ''; };
        const str = (...n) => String(get(...n)); if (!str('name')) continue;
        people.push(clean({ name: str('name'), team: pickOf(TEAMS, str('team')), role: str('role'), size: str('shirt size', 'size'), colour: str('outfit colour', 'colour', 'color'), date: toDate(get('fitting date', 'date')), time: toTime(get('fitting time', 'time')), status: pickOf(STATES, str('fitting status', 'status')), notes: str('notes') }));
      }
      const t = r > 1 ? String(text(ws.getCell(1, 1).value)) : '';
      return { title: t && t !== 'Sizes received' ? t : f.name.replace(/\.xlsx$/i, '').replace(/ sizes( and fittings)?( ?\(\d+\))?$/i, ''), people };
    }
  }
  return null;
};
const openFile = () => { $('file').value = ''; $('file').click(); };
$('open1').onclick = $('open2').onclick = openFile;
$('file').onchange = async () => {
  const f = $('file').files[0]; if (!f) return;
  let got; try { got = await readXlsx(f); } catch { got = null; }
  $('sh').close();
  if (!got?.people.length) { await ask('This file did not open', 'It needs to be an Excel file (.xlsx) with a Name column, like the ones this app sends.', 'Choose another file', 'Close') && openFile(); return; }
  const n = got.people.length;
  if (list.people.length && !await ask(`Replace your list with ${n} ${n === 1 ? 'person' : 'people'}?`, `“${got.title}” will take the place of the ${list.people.length} on this device.`, 'Replace', 'Keep mine')) return;
  const old = list; list = cleanList(got); tab = 'All'; save(); if (draft) shut(); draw();
  toast(`${n} ${n === 1 ? 'person' : 'people'} opened`, old.people.length ? () => { list = old; save(); draw(); } : null);
};

if (history.state?.ed) history.replaceState(null, '');
draw();
if (linked) save();

/* ---------- list link: iPhone keeps the Home Screen app's storage apart from Safari's ---------- */
const HAND = 'handoff-list';
const useLink = (got) => { list = cleanList(got); tab = 'All'; save(); draw(); toast(`${list.people.length} people loaded`); };
(async () => {
  try {
    if (/#l=/.test(location.hash)) { await (await caches.open(HAND)).put('list', new Response(location.hash)); return; }
    if (localStorage.getItem(KEY) || list.people.length) return;
    const r = await (await caches.open(HAND)).match('list'), got = r && fromLink(await r.text());
    if (got && !list.people.length && !draft) useLink(got);
  } catch { /* The Paste button still works. */ }
})();
const tryLink = (t) => { const got = fromLink(t); if (got && cleanList(got).people.length) { $('pmsg').textContent = ''; $('pbox').hidden = true; $('plink').value = ''; useLink(got); return true; } return false; };
$('paste').onclick = async () => {
  let t = ''; try { t = await navigator.clipboard.readText(); } catch { /* not allowed: show the box */ }
  if (tryLink(t)) return;
  $('pbox').hidden = false; $('plink').focus();
  $('pmsg').textContent = t ? 'That is not a list link. Copy the full link from WhatsApp, then try again.' : 'Hold your finger on the box, then tap Paste.';
};
$('plink').oninput = (e) => { if (e.target.value && !tryLink(e.target.value)) $('pmsg').textContent = 'That is not a list link. Copy the full link from WhatsApp, then try again.'; };
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && !window.START && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
