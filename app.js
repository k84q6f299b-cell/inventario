// Schermate e comportamento dell'app.
import * as dati from './dati.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pausa = ms => new Promise(r => setTimeout(r, ms));

/* ================= icone ================= */
const TRATTI = {
  carico: '<path d="M12 3v11M7 9.5l5 5 5-5M4 15v5h16v-5"/>', scarico: '<path d="M12 15V4M7 8.5l5-5 5 5M4 15v5h16v-5"/>',
  conteggio: '<path d="M9 3.5h6v3.5H9zM9 5H5v16h14V5h-4M8.8 14l2.2 2.2 4.2-4.4"/>',
  scansiona: '<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M7 9v6M10.4 9v6M13.8 9v6M17 9v6"/>',
  cerca: '<circle cx="11" cy="11" r="7"/><path d="M16.2 16.2 21 21"/>', prodotti: '<path d="M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10"/>',
  storico: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.4 2"/>', indietro: '<path d="m15 5-7 7 7 7"/>', piu: '<path d="M12 5v14M5 12h14"/>',
  esporta: '<path d="M12 15V3.5M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>', modifica: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/>',
  menu: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.6"/>', chiudi: '<path d="m6 6 12 12M18 6 6 18"/>',
  annulla: '<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H8"/>', giro: '<path d="M4 6.5 5.5 8 8 5M4 12.5 5.5 14 8 11M4 18.5 5.5 20 8 17M12 6.5h8M12 12.5h8M12 18.5h8"/>',
  cancella: '<path d="M20.5 6H9l-6 6 6 6h11.5zM12 10l4 4M16 10l-4 4"/>', tastiera: '<path d="M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRATTI[n]}</svg>`;
const TIPI = {
  carico: { nome: 'Carico', sotto: 'Merce arrivata', segno: '+', campo: 'Pezzi arrivati' },
  scarico: { nome: 'Scarico', sotto: 'Merce uscita', segno: '−', campo: 'Pezzi usciti' },
  conteggio: { nome: 'Conteggio', sotto: 'Quantità contata', segno: '=', campo: 'Pezzi contati davvero' }
};
const MOTIVI = { venduto: 'Venduto', rotto: 'Rotto', interno: 'Uso interno', reso: 'Reso al fornitore' };
const nomeTipo = m => m.tipo === 'annullo' ? `Annullato ${TIPI[m.annullato]?.nome.toLowerCase() || 'movimento'}` : TIPI[m.tipo]?.nome || 'Movimento';
const motivoDi = m => MOTIVI[m.motivo] ? ` (${MOTIVI[m.motivo].toLowerCase()})` : '';

/* ================= numeri, prezzi, codici ================= */
const fmtEuro = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const fmtNum = new Intl.NumberFormat('it-IT', { useGrouping: 'always' });
const euro = c => fmtEuro.format(c / 100) + ' €';
const num = n => fmtNum.format(n).replace('-', '−');
const conSegno = n => (n > 0 ? '+' : '') + num(n);
const pezzi = n => `${num(n)} ${Math.abs(n) === 1 ? 'pezzo' : 'pezzi'}`;
const centesimiInTesto = c => c == null ? '' : `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
// Testo -> centesimi. null = vuoto, NaN = non valido. Accetta 1,20  1.20  1.234,50
function leggiPrezzo(testo) {
  let t = testo.replace(/[€\s]/g, '');
  if (!t) return null;
  if (t.includes(',')) { if (!/^(\d+|\d{1,3}(\.\d{3})+),\d{0,2}$/.test(t)) return NaN; t = t.replace(/\./g, '').replace(',', '.'); }
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d{1,6}(\.\d{0,2})?$/.test(t)) return NaN;
  const [intero, dec = ''] = t.split('.');
  return +intero * 100 + +(dec.padEnd(2, '0'));
}
const pulisciCodice = s => s.replace(/\s/g, '');
// UPC-A (12 cifre) ed EAN-13 con lo zero davanti sono lo stesso codice.
const chiaveCodice = c => /^\d{12}$/.test(c) ? '0' + c : c;
function cifraErrata(c) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(c)) return false;
  const s = [...c].reverse().reduce((t, d, i) => t + d * (i % 2 ? 3 : 1), 0);
  return s % 10 !== 0;
}
const semplice = s => s.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ================= stato ================= */
let tutti = [], perId = new Map(), attivi = [], stato = { inAttesa: 0, daCache: true }, pronto = false;
let pila = [];                       // schermate aperte sopra l'elenco
let mov = { lista: [], quanti: 30, stop: null, caricato: false };
let az = null;                       // registrazione in corso
let ultimo = null;                   // ultima registrazione, per il pulsante Annulla
let giro = null;                     // giro di inventario: { id, inizio, fine }
let scan = { fase: 'cerca', giro: 0, flusso: null };
let bozza = null;                    // scheda prodotto in compilazione
let scudoFino = 0;                   // ignora i tocchi subito dopo un salvataggio
const largo = matchMedia('(min-width: 900px)');
const cima = () => pila.at(-1) || (largo.matches ? { v: 'storico' } : null);
const perCodice = c => attivi.find(p => p.codice && chiaveCodice(p.codice) === chiaveCodice(c));
const giroAttivo = () => giro?.inizio && !giro.fine ? giro.codice : null;
const contato = p => !!p.giro && p.giro === giro?.codice;
const valore = p => p.quantita * (p.prezzo || 0);

/* ================= avvisi e finestre ================= */
let tAvviso;
// "Titolo: dettaglio" va su due righe, così l'avviso resta basso.
function avviso(testo, tipo = '', azione, durata = azione ? 0 : 3200) {
  const a = $('#avviso');
  a.className = 'su ' + tipo;
  const [titolo, ...resto] = testo.split(': ');
  a.innerHTML = `${TRATTI[tipo] ? ico(tipo) : ''}<span>${esc(titolo)}${resto.length ? `<small>${esc(resto.join(': '))}</small>` : ''}</span>${azione ? `<button data-a="${azione[0]}">${azione[1]}</button>` : ''}`;
  clearTimeout(tAvviso);
  if (durata) tAvviso = setTimeout(() => { a.className = ''; }, durata);
}
const finestra = $('#finestra');
function apri(html, classe = '') {
  finestra.className = classe; finestra.innerHTML = html;
  if (!finestra.open) finestra.showModal();
}
function chiudi() { if (finestra.open) finestra.close(); }
finestra.addEventListener('close', () => { if (finestra.open) return; if (!scanAttiva()) az = null; risposta?.(false); risposta = null; finestra.innerHTML = ''; });
finestra.addEventListener('click', e => { if (e.target === finestra) chiudi(); });
let risposta = null;
function chiedi(titolo, testo, si, classe = '') {
  return new Promise(r => {
    apri(`<div class="corpo"><h2>${esc(titolo)}</h2><p>${esc(testo)}</p><div class="due"><button class="secondario" data-a="chiudi">Annulla</button><button class="primario ${classe}" data-a="conferma">${esc(si)}</button></div></div>`);
    risposta = r;
  });
}
const messaggio = (titolo, testo) => apri(`<div class="corpo"><h2>${esc(titolo)}</h2><p>${esc(testo)}</p><button class="primario" data-a="chiudi">Ho capito</button></div>`);

/* ================= stato della sincronizzazione ================= */
function descriviStato() {
  const n = stato.inAttesa, da = n === 1 ? '1 prodotto da inviare' : `${n} prodotti da inviare`;
  if (dati.prova) return ['prova', 'Modalità di prova', 'I dati sono di esempio e restano solo su questo dispositivo.'];
  if (!navigator.onLine || (stato.daCache && pronto && stato.lento)) return ['fermo', n ? `Senza rete, ${da}` : 'Senza rete', 'Puoi continuare a lavorare: le modifiche sono salvate qui e partono da sole quando torna la rete.'];
  if (n) return ['invio', 'Invio in corso', 'Sto mandando le ultime modifiche agli altri dispositivi.'];
  if (stato.daCache) return ['invio', 'Collegamento', 'Sto controllando se ci sono novità dagli altri dispositivi.'];
  return ['ok', 'Sincronizzato', 'Tutti i dispositivi vedono gli stessi dati.'];
}
function mostraStato() {
  const [c, t] = descriviStato();
  document.querySelectorAll('.stato').forEach(b => { b.className = 'stato ' + c; b.textContent = t; });
}
let tLento;
function seguiCollegamento() {
  clearTimeout(tLento);
  if (!stato.daCache) stato.lento = false;
  else tLento = setTimeout(() => { stato.lento = true; mostraStato(); }, 8000);
}
addEventListener('online', mostraStato); addEventListener('offline', mostraStato);

/* ================= elenco ================= */
function tinta(nome) { let h = 0; for (const c of nome) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 8; }
const sigla = nome => esc(nome.trim().split(/\s+/).slice(0, 2).map(w => [...w][0]).join('').toLocaleUpperCase('it'));
function filtra(testo) {
  const t = semplice(testo.trim()); if (!t) return attivi;
  const parole = t.split(/\s+/), cod = pulisciCodice(t);
  return attivi.filter(p => { const n = semplice(p.nome); return parole.every(w => n.includes(w)) || (p.codice && semplice(chiaveCodice(p.codice)).includes(cod)); });
}
function mostraElenco() {
  const tot = attivi.reduce((s, p) => s + valore(p), 0), senza = attivi.filter(p => p.prezzo == null).length;
  $('#totale').textContent = euro(tot).replace('-', '−');
  $('#riassunto').textContent = `${num(attivi.length)} ${attivi.length === 1 ? 'prodotto' : 'prodotti'}` + (senza ? `, ${senza} senza prezzo` : '');
  const fatti = attivi.filter(contato).length;
  $('#bannerGiro').innerHTML = giroAttivo() ? `<button class="bannerGiro" data-a="giro">${ico('giro')}<span><b>Giro di inventario</b><small>${fatti} di ${attivi.length} contati</small>${barraGiro(fatti)}</span></button>` : '';
  const testo = $('#cerca').value, l = filtra(testo);
  $('#lista').innerHTML = !pronto ? '<p class="vuoto">Carico i prodotti…</p>'
    : !attivi.length ? `<div class="vuoto">${ico('prodotti')}<h2>Ancora nessun prodotto</h2><p>Scansiona il primo codice a barre, oppure aggiungi il prodotto a mano.</p><button class="primario" data-a="scansiona">${ico('scansiona')}Scansiona</button><button class="secondario" data-a="nuovo">Aggiungi a mano</button></div>`
    : !l.length ? `<div class="vuoto">${ico('cerca')}<h2>Nessun risultato</h2><p>Non trovo "${esc(testo.trim())}".</p><button class="primario" data-a="nuovoDaCerca">Aggiungi come nuovo</button></div>`
    : l.map(p => `<button class="prodotto" data-a="scheda" data-id="${p.id}"><span class="sigla t${tinta(p.nome)}">${sigla(p.nome)}</span><span class="nome">${esc(p.nome)}<small>${p.prezzo == null ? 'Prezzo da inserire' : euro(p.prezzo) + " l'uno"}</small></span><span class="q ${p.quantita > 0 ? '' : 'zero'}">${num(p.quantita)}</span></button>`).join('');
}
const barraGiro = fatti => `<i class="avanzamento"><i style="width:${attivi.length ? fatti / attivi.length * 100 : 0}%"></i></i>`;
$('#cerca').addEventListener('input', mostraElenco);

/* ================= navigazione ================= */
function vai(pagina) { pila.push(pagina); mostra(); }
function indietro() { const p = pila.pop(); if (p?.v === 'modulo') bozza = null; mostra(); }
function mostra() {
  const p = cima(), box = $('#pannello');
  mov.stop?.(); mov = { lista: [], quanti: 30, stop: null, caricato: false };
  if (p?.v !== 'scansione') fermaCamera();
  box.hidden = !p; document.body.dataset.pagina = p?.v || 'elenco';
  if (p) { box.className = 'p-' + p.v; box.innerHTML = PAGINE[p.v](p); box.scrollTop = 0; DOPO[p.v]?.(p); } else box.innerHTML = '';
  for (const [id, v] of [['#tabProdotti', 'elenco'], ['#tabStorico', 'storico'], ['#tabScansiona', 'scansione']]) $(id).classList.toggle('attivo', (pila.at(-1)?.v || (largo.matches && v === 'storico' ? 'storico' : 'elenco')) === v);
  mostraStato();
}
largo.addEventListener('change', () => { if (!pila.length) mostra(); });
const testata = (titolo, destra = '') => `<div class="riga barraAlta"><button class="tondo indietro" data-a="indietro" aria-label="Indietro">${ico('indietro')}</button><b>${titolo}</b>${destra || '<span class="tondo"></span>'}</div>`;

/* ================= movimenti ================= */
// La quantità risultante si ricava partendo da quella attuale e tornando indietro nel tempo:
// così resta giusta anche quando arrivano in ritardo movimenti fatti senza rete.
function conRisultati(lista) {
  const ora = new Map();
  return lista.map(m => {
    const dopo = ora.has(m.prodotto) ? ora.get(m.prodotto) : (perId.get(m.prodotto)?.quantita ?? 0);
    ora.set(m.prodotto, dopo - m.variazione);
    return { ...m, dopo };
  });
}
const nomeMov = m => { const p = perId.get(m.prodotto); return (p?.nome || m.nome) + (!p || p.eliminato ? ' (eliminato)' : ''); };
const orario = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
function giorno(t) {
  const d = new Date(t), g = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), diff = Math.round((g(new Date()) - g(d)) / 864e5);
  if (diff === 0) return 'Oggi'; if (diff === 1) return 'Ieri';
  return d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
}
function seguiMovimenti(prodotto) {
  mov.stop?.();
  mov.stop = dati.osservaMovimenti(prodotto, mov.quanti, l => { mov.lista = l; mov.caricato = true; mostraMovimenti(prodotto); });
}
function mostraMovimenti(prodotto) {
  const box = $('#movimenti'); if (!box) return;
  if (!mov.caricato) { box.innerHTML = '<p class="vuoto">Carico lo storico…</p>'; return; }
  if (!mov.lista.length) { box.innerHTML = '<p class="vuoto">Ancora nessun movimento.</p>'; return; }
  let g = '', html = '';
  for (const m of conRisultati(mov.lista)) {
    const n = giorno(m.ora), apribile = !prodotto && perId.get(m.prodotto) && !perId.get(m.prodotto).eliminato, tag = apribile ? 'button' : 'div';
    if (n !== g) { html += `<h3>${n}</h3>`; g = n; }
    const daRivedere = m.tipo === 'conteggio' && m.contati !== m.dopo;
    html += `<${tag} class="mov" ${apribile ? `data-a="scheda" data-id="${m.prodotto}"` : ''}><span class="segno ${m.tipo}">${ico(m.tipo === 'annullo' ? 'annulla' : TIPI[m.tipo] ? m.tipo : 'storico')}</span><span class="nome">${prodotto ? nomeTipo(m) : esc(nomeMov(m))}<small>${prodotto ? (MOTIVI[m.motivo] ? MOTIVI[m.motivo] + ', ' : '') : nomeTipo(m) + motivoDi(m) + ', '}${orario(m.ora)}</small>${daRivedere ? `<small class="nota">Contati ${num(m.contati)}, ma c'erano movimenti non ancora sincronizzati. Conviene ricontare.</small>` : ''}</span><span class="esito"><b>${conSegno(m.variazione)}</b><small>totale ${num(m.dopo)}</small></span></${tag}>`;
  }
  if (mov.lista.length >= mov.quanti) html += '<button class="secondario altri" data-a="altri">Mostra movimenti precedenti</button>';
  box.innerHTML = html;
}

/* ================= pagine ================= */
const bottoniAzione = id => `<div class="azioni">${Object.entries(TIPI).map(([t, d]) => `<button class="az ${t}" data-a="azione" data-tipo="${t}" data-id="${id}"><span>${ico(t)}<i>${d.segno}</i></span><b>${d.nome}</b></button>`).join('')}</div>`;
function datiScheda(p) {
  return `<h1>${esc(p.nome)}</h1><div class="riga base"><p class="cifra ${p.quantita < 0 ? 'sotto' : ''}">${num(p.quantita)}</p><p class="unita">${Math.abs(p.quantita) === 1 ? 'pezzo' : 'pezzi'}</p></div>
  <dl><div><dt>Ultimo prezzo</dt><dd>${p.prezzo == null ? 'Da inserire' : euro(p.prezzo)}</dd></div><div><dt>Valore</dt><dd>${euro(valore(p)).replace('-', '−')}</dd></div><div><dt>Codice</dt><dd>${esc(p.codice) || 'Nessuno'}</dd></div></dl>`;
}
function noteScheda(p) {
  const doppio = p.codice && attivi.find(x => x.id !== p.id && x.codice && chiaveCodice(x.codice) === chiaveCodice(p.codice));
  return (p.quantita < 0 ? '<p class="nota riquadro">La quantità è sotto zero: sono stati registrati scarichi da due dispositivi. Fai un conteggio per sistemarla.</p>' : '')
    + (doppio ? `<p class="nota riquadro">Anche "${esc(doppio.nome)}" ha questo codice. Correggine uno.</p>` : '');
}
function datiGiro() {
  if (!giroAttivo()) {
    const u = giro?.fine ? `<p class="aiuto">Ultimo giro: ${new Date(giro.fine).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}, contati ${giro.contati} prodotti su ${giro.totale}.</p>` : '';
    return `<div class="corpo piano"><h2>Conta tutto, senza dimenticare nulla</h2><p>L'app tiene il segno dei prodotti ancora da contare. Puoi interrompere e riprendere quando vuoi, anche da un altro dispositivo, e nel frattempo continuare a vendere.</p>
      <button class="primario" data-a="iniziaGiro" ${attivi.length ? '' : 'disabled'}>Inizia il giro</button>${attivi.length ? '' : '<p>Prima aggiungi almeno un prodotto.</p>'}${u}</div>`;
  }
  const da = attivi.filter(p => !contato(p)), fatti = attivi.filter(contato);
  const riga = (p, ok) => `<button class="prodotto" data-a="azione" data-tipo="conteggio" data-id="${p.id}"><span class="sigla ${ok ? 'fatto' : 't' + tinta(p.nome)}">${ok ? ico('conteggio') : sigla(p.nome)}</span><span class="nome">${esc(p.nome)}<small>${ok ? 'Contato' : p.codice ? esc(p.codice) : 'Senza codice'}</small></span><span class="q ${p.quantita > 0 ? '' : 'zero'}">${num(p.quantita)}</span></button>`;
  return `<div class="statoGiro"><p><b class="cifra">${fatti.length}</b> di ${attivi.length} contati</p>${barraGiro(fatti.length)}</div>
    ${da.length ? `<h2>Da contare</h2><div class="righe">${da.map(p => riga(p)).join('')}</div>` : `<div class="vuoto">${ico('conteggio')}<h2>Hai contato tutto</h2><p>Puoi terminare il giro.</p></div>`}
    ${fatti.length ? `<h2>Già contati</h2><div class="righe">${fatti.map(p => riga(p, true)).join('')}</div>` : ''}
    <button class="${da.length ? 'secondario' : 'primario'} fineGiro" data-a="finisciGiro">Termina il giro</button>`;
}
const PAGINE = {
  giro: () => `<header class="testa bassa">${testata('', '<button class="stato" data-a="menu"></button>')}<h1>Giro di inventario</h1></header><div class="foglio" id="datiGiro">${datiGiro()}</div>${giroAttivo() ? `<div class="azioni una"><button class="primario giallo" data-a="scansionaGiro">${ico('scansiona')}Scansiona e conta</button></div>` : ''}`,
  storico: () => `<header class="testa bassa"><div class="riga"><button class="stato" data-a="menu"></button></div><h1>Storico</h1></header><div class="foglio"><div id="movimenti"></div></div>`,
  scheda: ({ id }) => { const p = perId.get(id); return `<header class="testa scura">${testata('', `<button class="tondo" data-a="modifica" data-id="${id}" aria-label="Modifica">${ico('modifica')}</button>`)}<div id="datiScheda">${datiScheda(p)}</div></header><div class="foglio"><div id="noteScheda">${noteScheda(p)}</div><h2>Storico</h2><div id="movimenti"></div></div>${bottoniAzione(id)}`; },
  modulo: () => {
    const b = bozza, nuovo = !b.id;
    return `<header class="testa bassa">${testata('')}<h1>${nuovo ? 'Nuovo prodotto' : 'Modifica prodotto'}</h1></header>
    <form class="foglio modulo" id="modulo" novalidate>
      <label for="mNome">Nome</label><input id="mNome" value="${esc(b.nome)}" maxlength="80" autocomplete="off" enterkeyhint="${nuovo ? 'next' : 'done'}"><p class="errore" id="eNome" role="alert"></p>
      ${nuovo ? '<label for="mQuantita">Quantità contata</label><input id="mQuantita" inputmode="numeric" maxlength="6" placeholder="0" autocomplete="off" value="' + esc(b.quantita) + '"><p class="errore" id="eQuantita" role="alert"></p>' : ''}
      <label for="mPrezzo">Prezzo d'acquisto, l'uno</label><div class="conUnita"><input id="mPrezzo" inputmode="decimal" placeholder="0,00" autocomplete="off" value="${esc(b.prezzo)}"><span>€</span></div><p class="errore" id="ePrezzo" role="alert"></p>
      <label for="mCodice">Codice a barre <small>facoltativo</small></label><div class="conBottone"><input id="mCodice" maxlength="40" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" value="${esc(b.codice)}"><button type="button" class="quadro" data-a="scansionaCodice" aria-label="Scansiona il codice">${ico('scansiona')}</button></div><p class="errore" id="eCodice" role="alert"></p>
      ${nuovo ? '' : '<p class="aiuto">La quantità si cambia solo con Carico, Scarico o Conteggio.</p>'}
      <button class="primario" type="submit">${nuovo ? 'Aggiungi prodotto' : 'Salva modifiche'}</button>
      ${nuovo ? '' : '<button type="button" class="pericolo" data-a="elimina">Elimina prodotto</button>'}
    </form>`;
  },
  scansione: () => `<div class="camera"><video playsinline muted autoplay></video><div class="mirino" aria-hidden="true"><i></i></div><div class="riga barraAlta"><button class="tondo" data-a="indietro" aria-label="Chiudi">${ico('chiudi')}</button><button class="stato" data-a="menu"></button></div></div><div class="vassoio" id="vassoio"></div>`
};
const DOPO = {
  storico: () => seguiMovimenti(null),
  scheda: p => seguiMovimenti(p.id),
  modulo: () => { const f = $('#modulo'); f.addEventListener('submit', e => { e.preventDefault(); salvaModulo(); }); f.addEventListener('input', controllaCodice); controllaCodice(); if (!bozza.nome) $('#mNome').focus(); },
  scansione: () => { az = null; scan.fase = 'cerca'; scan.ignora = scan.letto = ''; mostraVassoio(); accendiCamera(); }
};
// Richiamata a ogni novità sui dati, anche in arrivo da un altro dispositivo.
function aggiorna() {
  mostraElenco(); mostraStato();
  const p = cima();
  if (p?.v === 'scheda' && !$('#datiScheda')) { if (perId.has(p.id)) mostra(); }   // prodotto appena creato
  else if (p?.v === 'scheda') {
    const x = perId.get(p.id);
    if (!x || x.eliminato) { if (!finestra.open) indietro(); }
    else { $('#datiScheda').innerHTML = datiScheda(x); $('#noteScheda').innerHTML = noteScheda(x); }
  }
  if (p?.v === 'giro') $('#datiGiro').innerHTML = datiGiro();
  if (mov.caricato) mostraMovimenti(p?.v === 'scheda' ? p.id : null);
  if (scanAttiva() && scan.fase === 'trovato') mostraVassoio();
  if (az) aggiornaAzione();
}

/* ================= scheda prodotto: nuovo e modifica ================= */
function apriModulo(p) {
  bozza = p?.id ? { id: p.id, nome: p.nome, codice: p.codice || '', prezzo: centesimiInTesto(p.prezzo) }
    : { nome: p?.nome || '', codice: p?.codice || '', prezzo: '', quantita: '', nuovoId: dati.nuovoId(), idMov: dati.nuovoId() };
  vai({ v: 'modulo' });
}
function leggiBozza() {
  bozza.nome = $('#mNome').value; bozza.codice = $('#mCodice').value; bozza.prezzo = $('#mPrezzo').value;
  if (!bozza.id) bozza.quantita = $('#mQuantita').value;
}
function controllaCodice() {
  const c = pulisciCodice($('#mCodice').value), altro = c && perCodice(c), e = $('#eCodice');
  e.className = 'errore';
  if (altro && altro.id !== bozza.id) { e.textContent = `Codice già usato da "${altro.nome}".`; return false; }
  if (cifraErrata(c)) { e.className = 'errore lieve'; e.textContent = "L'ultima cifra non torna: ricontrolla il codice. Se è giusto, salva pure."; } else e.textContent = '';
  return true;
}
function salvaModulo() {
  if (bozza.salvato) return;
  leggiBozza();
  const nome = bozza.nome.trim().replace(/\s+/g, ' '), codice = pulisciCodice(bozza.codice), prezzo = leggiPrezzo(bozza.prezzo);
  const qt = bozza.id ? '0' : bozza.quantita.trim(), errori = [];
  const segna = (id, testo) => { $(id).textContent = testo; if (testo) errori.push(id); };
  segna('#eNome', nome ? '' : 'Scrivi il nome del prodotto.');
  if (!bozza.id) segna('#eQuantita', /^\d{0,6}$/.test(qt) ? '' : 'Scrivi un numero intero, senza virgola né segni.');
  segna('#ePrezzo', Number.isNaN(prezzo) ? 'Scrivi un prezzo come 3,50.' : '');
  if (!controllaCodice()) errori.push('#eCodice');
  if (errori.length) { $(errori[0]).closest('.modulo').querySelector(errori[0].replace('#e', '#m')).focus(); return; }
  bozza.salvato = true;
  if (bozza.id) { dati.modifica(bozza.id, { nome, codice, prezzo }); avviso('Modifiche salvate'); indietro(); }
  else {
    const id = bozza.nuovoId;
    dati.aggiungi({ id, nome, codice, prezzo, quantita: +(qt || 0) }, bozza.idMov, { giro: giroAttivo() });
    avviso(`${nome} aggiunto`, 'conteggio');
    pila.pop(); bozza = null;
    if (pila.at(-1)?.v !== 'scansione') pila = [{ v: 'scheda', id }];
    // Se il prodotto non è ancora nei dati locali, la scheda la apre "aggiorna" un attimo dopo.
    if (perId.has(id) || cima().v !== 'scheda') mostra(); else $('#pannello').innerHTML = '';
  }
  scudoFino = Date.now() + 350;
}

/* ================= carico, scarico, conteggio ================= */
function apriAzione(tipo, id) {
  const p = perId.get(id);
  az = { tipo, id, mid: dati.nuovoId(), testo: tipo === 'conteggio' ? '' : '1', intatto: true, prezzo: centesimiInTesto(p.prezzo), motivo: tipo === 'scarico' ? 'venduto' : null };
  if (scanAttiva()) { scan.fase = 'azione'; mostraVassoio(); }
  else apri(htmlAzione(), 'azione');
  collegaAzione();
}
function htmlAzione() {
  const d = TIPI[az.tipo], p = perId.get(az.id);
  return `<div class="reg ${az.tipo}"><div class="fascia">${ico(az.tipo)}<div><b>${d.nome}</b><span>${esc(p.nome)}</span></div><i>${d.segno}</i><button class="tondo" data-a="annullaAzione" aria-label="Annulla">${ico('chiudi')}</button></div>
  <div class="campoQ"><button data-a="meno" aria-label="Uno in meno">−</button><label><span>${d.campo}</span><input id="aQ" inputmode="none" maxlength="6" autocomplete="off" aria-label="${d.campo}"></label><button data-a="piu" aria-label="Uno in più">+</button></div>
  <div class="esitoQ" id="aEsito" aria-live="polite"></div>
  ${az.tipo === 'carico' ? `<label class="prezzoQ"><span>Prezzo d'acquisto, l'uno</span><span class="conUnita"><input id="aPrezzo" inputmode="decimal" placeholder="0,00" autocomplete="off" value="${esc(az.prezzo)}"><span>€</span></span></label><p class="errore" id="aErrore" role="alert"></p>` : ''}
  ${az.tipo === 'scarico' ? `<div class="motivi" role="radiogroup" aria-label="Motivo dello scarico">${Object.entries(MOTIVI).map(([k, t]) => `<button role="radio" aria-checked="${k === az.motivo}" data-a="motivo" data-k="${k}">${t}</button>`).join('')}</div>` : ''}
  <div class="tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="tasto" data-n="${n}">${n}</button>`).join('')}<button data-a="azzera" class="testo">Azzera</button><button data-a="tasto" data-n="0">0</button><button data-a="cancella" aria-label="Cancella l'ultima cifra">${ico('cancella')}</button></div>
  <button class="primario conferma" data-a="registra" id="aOk"></button></div>`;
}
function collegaAzione() {
  const q = $('#aQ'); q.value = az.testo;
  q.addEventListener('input', () => { az.testo = q.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); az.intatto = false; aggiornaAzione(); });
  $('.reg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); registra(); } });
  $('#aPrezzo')?.addEventListener('input', e => { az.prezzo = e.target.value; $('#aErrore').textContent = ''; });
  if (largo.matches) { q.focus(); q.select(); }
  aggiornaAzione();
}
function aggiornaAzione() {
  const q = $('#aQ'), p = perId.get(az.id); if (!q || !p) return;
  if (q.value !== az.testo) q.value = az.testo;
  const n = az.testo === '' ? null : +az.testo, ora = p.quantita, ok = $('#aOk'), d = TIPI[az.tipo];
  let esito, si = true, testo;
  if (az.tipo === 'conteggio') {
    si = n != null; testo = n == null ? 'Salva conteggio' : `Salva conteggio: ${num(n)}`;
    esito = `<span>Registrati <b>${num(ora)}</b></span><span>Contati <b>${n == null ? '…' : num(n)}</b></span><span class="forte">Differenza <b>${n == null ? '…' : conSegno(n - ora)}</b></span>`;
    if (az.cambiata) esito += '<p>Nel frattempo la quantità è cambiata. Controlla la differenza e conferma di nuovo.</p>';
    else if (!navigator.onLine && !dati.prova) esito += "<p>Sei senza rete: il confronto è con l'ultima quantità nota.</p>";
  } else {
    si = n > 0; const dopo = ora + (az.tipo === 'carico' ? 1 : -1) * (n || 0);
    testo = n ? `Registra ${az.tipo} ${d.segno}${num(n)}` : `Registra ${az.tipo}`;
    if (az.tipo === 'scarico' && dopo < 0 && n) {
      si = false;
      esito = `<p class="ferma"><b>${ora > 0 ? `Ne risultano solo ${num(ora)}.` : 'Non ne risulta nessuno.'}</b> Se ne sono usciti davvero ${num(n)}, la quantità registrata è sbagliata.</p><button class="secondario" data-a="contaInvece">Fai un conteggio</button>`;
    } else esito = `<span>Ora <b>${num(ora)}</b></span><span class="freccia">→</span><span class="forte">Dopo <b>${num(dopo)}</b></span>`;
  }
  const box = $('#aEsito'); if (box.innerHTML !== esito) box.innerHTML = esito;
  ok.disabled = !si || !!az.occupato; ok.textContent = az.occupato ? 'Salvo…' : testo;
}
function scrivi(f) { if (!az || az.occupato) return; az.testo = f(az.testo).slice(0, 6).replace(/^0+(?=\d)/, ''); az.intatto = false; aggiornaAzione(); }
async function registra() {
  if (!az || az.occupato || $('#aOk').disabled) return;
  const a = az, p = perId.get(a.id), n = +a.testo;
  let prezzo = null;
  if (a.tipo === 'carico') {
    prezzo = leggiPrezzo(a.prezzo);
    if (Number.isNaN(prezzo)) { $('#aErrore').textContent = 'Scrivi un prezzo come 3,50.'; $('#aPrezzo').focus(); return; }
  }
  a.occupato = true;                 // da qui in poi un secondo tocco non fa nulla
  if (a.tipo === 'conteggio') {
    aggiornaAzione();
    try { await dati.conta(a.mid, p, n, giroAttivo()); }
    catch { a.occupato = false; a.cambiata = true; a.mid = dati.nuovoId(); if (az === a) aggiornaAzione(); return; }
    if (az !== a) return;
  } else dati.registra(a.mid, p, a.tipo, n, { prezzo, motivo: a.motivo });
  const dopo = a.tipo === 'conteggio' ? n : p.quantita + (a.tipo === 'carico' ? n : -n);
  ultimo = { id: a.mid, p, tipo: a.tipo, variazione: dopo - p.quantita, prezzo };
  avviso(`${TIPI[a.tipo].nome} registrato: ${p.nome}, ${pezzi(dopo)}`, a.tipo, ['annullaUltimo', 'Annulla'], 8000);
  scudoFino = Date.now() + 350; az = null;
  if (scanAttiva()) { scan.fase = 'cerca'; scan.ignora = scan.letto; scan.visto = Date.now(); scan.dal = Date.now(); mostraVassoio(); } else chiudi();
}

// Il pulsante Annulla nell'avviso: registra il movimento contrario, lo storico resta intatto.
function annullaUltimo() {
  const u = ultimo, x = u && perId.get(u.p.id); ultimo = null;
  if (!x || x.eliminato) return;
  const torna = x.quantita - u.variazione;
  if (torna < 0) { messaggio('Non posso annullare', `Nel frattempo sono usciti altri pezzi e la quantità andrebbe sotto zero. Fai un conteggio di "${x.nome}".`); return; }
  const ripristina = u.tipo === 'conteggio' ? { giro: u.p.giro ?? null } : u.tipo === 'carico' && u.prezzo != null && x.prezzo === u.prezzo ? { prezzo: u.p.prezzo } : {};
  dati.annulla({ ...u, ripristina });
  avviso(`${TIPI[u.tipo].nome} annullato: ${x.nome}, ${pezzi(torna)}`, 'annulla');
}

/* ================= scansione ================= */
const scanAttiva = () => pila.at(-1)?.v === 'scansione';
let lettore;
function caricaScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); }
function preparaLettore() {
  return lettore ||= caricaScript('lib/zxing.js').then(() => ZXingWASM.prepareZXingModule({
    overrides: { locateFile: (f, base) => f.endsWith('.wasm') ? new URL('lib/' + f, document.baseURI).href : base + f }, fireImmediately: true
  })).catch(e => { lettore = null; throw e; });
}
async function accendiCamera() {
  const giro = ++scan.giro;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' });
    const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (giro !== scan.giro) { f.getTracks().forEach(t => t.stop()); return; }
    scan.flusso = f;
    const v = $('.camera video'); v.srcObject = f; await v.play().catch(() => {});
    await preparaLettore();
    scan.dal = Date.now(); cicloLettura(giro, v);
  } catch (e) {
    if (giro !== scan.giro) return;
    scan.fase = 'errore'; scan.errore = e.name; mostraVassoio();
  }
}
function fermaCamera() { scan.giro++; scan.flusso?.getTracks().forEach(t => t.stop()); scan.flusso = null; }
async function cicloLettura(giro, v) {
  const tela = document.createElement('canvas'), c = tela.getContext('2d', { willReadFrequently: true });
  let prima = '';
  while (giro === scan.giro) {
    if (scan.fase === 'cerca' && v.readyState >= 2 && v.videoWidth) {
      // Legge solo la parte di immagine visibile sullo schermo.
      const k = Math.max(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight), w = v.clientWidth / k, h = v.clientHeight / k;
      const r = Math.min(1, 1100 / w); tela.width = w * r; tela.height = h * r;
      c.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, tela.width, tela.height);
      let letto = '';
      try { letto = (await ZXingWASM.readBarcodes(c.getImageData(0, 0, tela.width, tela.height), { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, maxNumberOfSymbols: 1 }))[0]?.text || ''; } catch { /* riprova */ }
      if (giro !== scan.giro) return;
      // Il prodotto appena registrato si riapre solo dopo averlo tolto dall'inquadratura.
      if (letto && letto === scan.ignora) { scan.visto = Date.now(); letto = ''; }
      else if (scan.ignora && Date.now() - scan.visto > 800) scan.ignora = '';
      if (letto && letto === prima && scan.fase === 'cerca') { prima = ''; scan.letto = letto; trovato(letto.length === 13 && letto[0] === '0' ? letto.slice(1) : letto); }
      else prima = letto || prima;
      if (scan.fase === 'cerca' && !scan.aiuto && Date.now() - scan.dal > 9000) { scan.aiuto = true; mostraVassoio(); }
    }
    await pausa(90);
  }
}
function trovato(codice) {
  scan.aiuto = false; navigator.vibrate?.(40);
  if (pila.at(-1).perModulo) { bozza.codice = codice; indietro2(); return; }
  const p = perCodice(codice);
  if (p) { scan.id = p.id; if (pila.at(-1).giro) apriAzione('conteggio', p.id); else { scan.fase = 'trovato'; mostraVassoio(); } }
  else { avviso('Codice nuovo: completa la scheda', 'scansiona'); apriModulo({ codice }); }
}
function indietro2() { pila.pop(); mostra(); }     // torna al modulo senza perdere la bozza
function mostraVassoio() {
  const v = $('#vassoio'); if (!v) return;
  document.body.dataset.scan = scan.fase;
  if (scan.fase === 'azione') { v.innerHTML = htmlAzione(); return; }
  if (scan.fase === 'trovato') {
    const p = perId.get(scan.id);
    v.innerHTML = `<div class="etichetta"><button data-a="scheda" data-id="${p.id}"><b>${esc(p.nome)}</b><small>${esc(p.codice)}</small></button><button class="tondo" data-a="riscansiona" aria-label="Scansiona un altro">${ico('scansiona')}</button></div><div class="riga letto"><p class="cifra">${num(p.quantita)}</p><p>${p.prezzo == null ? 'Prezzo da inserire' : euro(p.prezzo) + " l'uno"}<br>Valore ${euro(valore(p)).replace('-', '−')}</p></div>${bottoniAzione(p.id)}`;
    return;
  }
  const manuale = `<form class="conBottone" id="aMano"><input id="codiceMano" inputmode="numeric" placeholder="Codice a barre" aria-label="Codice a barre" maxlength="40" autocomplete="off"><button class="quadro largo">Cerca</button></form><p class="errore" id="eMano" role="alert"></p>`;
  if (scan.fase === 'errore' || scan.fase === 'manuale') {
    const negata = scan.errore === 'NotAllowedError';
    v.innerHTML = `<div class="corpo"><h2>${scan.fase === 'manuale' ? 'Scrivi il codice' : negata ? 'La fotocamera è bloccata' : 'Fotocamera non disponibile'}</h2><p>${scan.fase === 'manuale' ? 'Sono le cifre sotto le barre.' : negata ? "Per riattivarla chiudi del tutto l'app, riaprila e scegli Consenti. Intanto puoi scrivere il codice." : 'Puoi scrivere il codice: sono le cifre sotto le barre.'}</p>${manuale}</div>`;
    $('#aMano').addEventListener('submit', e => {
      e.preventDefault(); const c = pulisciCodice($('#codiceMano').value);
      if (!c) { $('#eMano').textContent = 'Scrivi il codice.'; return; }
      trovato(c);
    });
    if (scan.fase === 'manuale') $('#codiceMano').focus();
    return;
  }
  v.innerHTML = `<div class="corpo"><h2>Inquadra il codice a barre</h2><p>${scan.aiuto ? 'Non riesco a leggerlo. Avvicina o allontana il telefono, cerca più luce, oppure scrivi il codice.' : 'Il prodotto si apre da solo.'}</p><button class="secondario" data-a="aMano">${ico('tastiera')}Scrivi il codice a mano</button></div>`;
}
document.addEventListener('visibilitychange', () => {
  if (!scanAttiva()) return;
  if (document.hidden) fermaCamera(); else if (scan.fase !== 'errore') accendiCamera();
});

/* ================= esportazione ================= */
let fileExcel = null;
async function creaExcel() {
  if (!globalThis.writeXlsxFile) await caricaScript('lib/excel.js');
  const movimenti = conRisultati(await dati.tuttiIMovimenti());
  const T = t => ({ value: t, fontWeight: 'bold', backgroundColor: '#E4E8F7' }), E = c => ({ value: c / 100, type: Number, format: '#,##0.00' }), S = s => ({ value: String(s), type: String, format: '@' });
  const righe = attivi.map(p => [S(p.nome), p.codice ? S(p.codice) : null, { value: p.quantita, type: Number }, p.prezzo == null ? null : E(p.prezzo), E(valore(p))]);
  const totale = attivi.reduce((s, p) => s + valore(p), 0);
  const inventario = [['Nome', 'Codice a barre', 'Quantità', "Prezzo d'acquisto (€)", 'Valore (€)'].map(T), ...righe,
    [T('Totale'), T(''), T(''), T(''), { ...E(totale), fontWeight: 'bold', backgroundColor: '#E4E8F7', ...(righe.length ? { formula: `SUM(E2:E${righe.length + 1})` } : {}) }]];
  const storico = [['Data', 'Prodotto', 'Tipo', 'Variazione', 'Quantità risultante', 'Motivo'].map(T),
    ...movimenti.map(m => [{ value: new Date(m.ora - new Date(m.ora).getTimezoneOffset() * 6e4), type: Date, format: 'dd/mm/yyyy hh:mm' }, S(nomeMov(m)), S(nomeTipo(m)), { value: m.variazione, type: Number }, { value: m.dopo, type: Number }, MOTIVI[m.motivo] ? S(MOTIVI[m.motivo]) : null])];
  const blob = await writeXlsxFile([
    { sheet: 'Inventario', data: inventario, columns: [{ width: 36 }, { width: 18 }, { width: 11 }, { width: 22 }, { width: 14 }], stickyRowsCount: 1 },
    { sheet: 'Movimenti', data: storico, columns: [{ width: 18 }, { width: 36 }, { width: 22 }, { width: 12 }, { width: 20 }, { width: 18 }], stickyRowsCount: 1 }
  ]).toBlob();
  const d = new Date(), data = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return new File([blob], `inventario-${data}.xlsx`, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
async function esporta() {
  apri('<div class="corpo"><h2>Preparo il file Excel…</h2><p>Bastano pochi secondi.</p></div>');
  try { fileExcel = await creaExcel(); } catch (e) { console.error(e); messaggio('File non creato', 'Qualcosa non ha funzionato. Controlla la rete e riprova.'); return; }
  if (!finestra.open) return;
  const puo = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fileExcel] }), incompleto = !dati.prova && (stato.daCache || !navigator.onLine);
  apri(`<div class="corpo"><h2>Il file è pronto</h2><p>${esc(fileExcel.name)}, con i fogli Inventario e Movimenti.</p>${incompleto ? '<p class="nota riquadro">Sei senza rete: potrebbero mancare i movimenti più vecchi o quelli fatti su altri dispositivi.</p>' : ''}<button class="primario" data-a="${puo ? 'condividi' : 'scarica'}">${ico('esporta')}${puo ? 'Condividi' : 'Scarica'}</button><button class="secondario" data-a="chiudi">Chiudi</button></div>`);
}
function scarica() {
  const u = URL.createObjectURL(fileExcel), a = Object.assign(document.createElement('a'), { href: u, download: fileExcel.name });
  a.click(); setTimeout(() => URL.revokeObjectURL(u), 3e4); chiudi();
}

/* ================= tocchi ================= */
const AZIONI = {
  prodotti: () => { pila = []; bozza = null; mostra(); $('#elenco').scrollTo?.({ top: 0, behavior: 'smooth' }); },
  storico: () => { pila = [{ v: 'storico' }]; mostra(); },
  scansiona: () => { if (scanAttiva()) return; pila = [{ v: 'scansione' }]; mostra(); },
  indietro: () => { if (pila.at(-1)?.perModulo) indietro2(); else indietro(); },
  scheda: d => { const p = { v: 'scheda', id: d.id }; if (largo.matches && !scanAttiva()) { pila = []; bozza = null; } vai(p); },
  nuovo: () => apriModulo(), nuovoDaCerca: () => { const t = $('#cerca').value.trim(); apriModulo(/^\d{6,}$/.test(t) ? { codice: t } : { nome: t }); },
  modifica: d => apriModulo(perId.get(d.id)),
  scansionaCodice: () => { leggiBozza(); vai({ v: 'scansione', perModulo: true }); },
  elimina: async () => {
    const p = perId.get(bozza.id);
    if (!await chiedi(`Elimini "${p.nome}"?`, `${p.quantita ? `Ne risultano ancora ${pezzi(p.quantita)}. ` : ''}Il prodotto sparisce dall'elenco, il suo storico resta.`, 'Elimina', 'rosso')) return;
    dati.elimina(p.id); bozza = null; pila = pila.filter(x => x.v === 'storico'); avviso(`${p.nome} eliminato`); mostra();
  },
  azione: d => apriAzione(d.tipo, d.id),
  annullaAzione: () => { az = null; if (scanAttiva()) { scan.fase = 'trovato'; mostraVassoio(); } else chiudi(); },
  contaInvece: () => { const id = az.id; apriAzione('conteggio', id); },
  annullaUltimo, motivo: d => { az.motivo = d.k; document.querySelectorAll('.motivi button').forEach(b => b.setAttribute('aria-checked', b.dataset.k === d.k)); },
  giro: () => { chiudi(); if (cima()?.v === 'giro') return; pila = []; vai({ v: 'giro' }); }, scansionaGiro: () => vai({ v: 'scansione', giro: true }),
  iniziaGiro: () => { dati.salvaGiro({ codice: dati.nuovoId(), inizio: Date.now(), fine: null }); scudoFino = Date.now() + 350; },
  finisciGiro: async () => {
    const fatti = attivi.filter(contato).length, resto = attivi.length - fatti;
    if (!await chiedi('Termini il giro?', resto ? `${resto === 1 ? "Manca 1 prodotto: la sua quantità resta com'è." : `Mancano ${resto} prodotti: le loro quantità restano come sono.`}` : 'Hai contato tutti i prodotti.', 'Termina')) return;
    dati.salvaGiro({ codice: giro.codice, inizio: giro.inizio, fine: Date.now(), contati: fatti, totale: attivi.length }); avviso('Giro di inventario terminato', 'conteggio');
  },
  tasto: d => scrivi(t => (az.intatto ? '' : t) + d.n), cancella: () => scrivi(t => t.slice(0, -1)), azzera: () => scrivi(() => ''),
  meno: () => scrivi(t => String(Math.max(0, (+t || 0) - 1))), piu: () => scrivi(t => String((+t || 0) + 1)),
  registra, altri: () => { mov.quanti += 30; seguiMovimenti(cima().v === 'scheda' ? cima().id : null); },
  riscansiona: () => { scan.fase = 'cerca'; scan.dal = Date.now(); scan.aiuto = false; mostraVassoio(); if (!scan.flusso) accendiCamera(); },
  aMano: () => { scan.fase = 'manuale'; mostraVassoio(); },
  esporta, scarica, condividi: async () => { try { await navigator.share({ files: [fileExcel] }); chiudi(); } catch (e) { if (e.name !== 'AbortError') scarica(); } },
  menu: () => {
    const [c, t, s] = descriviStato();
    apri(`<div class="corpo"><h2 class="titoloStato ${c}">${t}</h2><p>${s}</p><button class="secondario" data-a="giro">${ico('giro')}Giro di inventario</button><button class="secondario" data-a="esporta">${ico('esporta')}Esporta in Excel</button>${dati.prova ? '' : '<button class="secondario" data-a="esci">Esci da questo dispositivo</button>'}<button class="primario" data-a="chiudi">Chiudi</button></div>`);
  },
  esci: async () => {
    if (stato.inAttesa) { messaggio('Aspetta la rete', "Ci sono modifiche non ancora inviate. Se esci ora andrebbero perse: riprova quando leggi Sincronizzato."); return; }
    if (await chiedi('Esci?', 'Per rientrare serviranno email e password. I dati restano al sicuro online.', 'Esci')) dati.esci();
  },
  chiudi, conferma: () => { const r = risposta; risposta = null; chiudi(); r?.(true); },
  ricarica: () => location.reload()
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (Date.now() < scudoFino) return;
  AZIONI[b.dataset.a]?.(b.dataset);
});

/* ================= avvio ================= */
for (const [id, i, t] of [['#tabProdotti', 'prodotti', 'Prodotti'], ['#tabScansiona', 'scansiona', 'Scansiona'], ['#tabStorico', 'storico', 'Storico']]) $(id).innerHTML = `<span>${ico(i)}</span>${t}`;
$('#btnEsporta').innerHTML = ico('esporta'); $('#btnMenu').innerHTML = ico('menu'); $('#btnNuovo').innerHTML = ico('piu'); $('#campoCerca').insertAdjacentHTML('afterbegin', ico('cerca'));

dati.quandoErrore((e, dove) => {
  console.error(dove, e);
  if (dove === 'lettura') { if (e.code === 'permission-denied') messaggio('Dati non leggibili', "Questo utente non ha il permesso di vedere l'inventario. Controlla le regole nella console Firebase."); return; }
  messaggio('Modifica non salvata', e.code === 'permission-denied' ? "Il server l'ha rifiutata e la quantità è tornata com'era. Controlla lo storico prima di rifarla." : "Non è stato possibile salvarla. La quantità è tornata com'era: riprova.");
});

let ascolto = null;
function avvia() {
  $('#accesso').hidden = true; $('#avvio').hidden = true; $('#app').hidden = false;
  mostra(); mostraElenco();
  let esempiCreati = false;
  ascolto ||= dati.osservaProdotti(r => {
    if (dati.prova && !r.prodotti.length && !esempiCreati) { esempiCreati = true; creaEsempi(); return; }
    // Al primo avvio aspetta i dati veri, per non mostrare un magazzino vuoto.
    pronto ||= r.prodotti.length > 0 || !r.daCache || !navigator.onLine || dati.prova;
    const eraAttivo = giroAttivo(); giro = r.prodotti.find(p => p.id === dati.GIRO) || null;
    tutti = r.prodotti.filter(p => p.id !== dati.GIRO); perId = new Map(tutti.map(p => [p.id, p]));
    attivi = tutti.filter(p => !p.eliminato).sort((a, b) => a.nome.localeCompare(b.nome, 'it', { sensitivity: 'base', numeric: true }));
    stato = { ...stato, inAttesa: r.inAttesa, daCache: r.daCache }; seguiCollegamento(); aggiorna();
    if (eraAttivo !== giroAttivo() && cima()?.v === 'giro') mostra();
  });
}
function creaEsempi() {
  const G = 864e5, t0 = Date.now() - 6 * G, id = () => dati.nuovoId();
  const l = [['Quaderno A5 a righe', 20, 120, '2000000000107'], ['Penna a sfera blu', 150, 35, '2000000000114'], ['Nastro adesivo', 36, 80, '2000000000121'], ['Forbici 14 cm', 9, 290, '2000000000138'], ['Colla stick', 2, 110, '2000000000145'], ['Evidenziatore giallo', 24, 65, '2000000000152'], ['Busta A4 imbottita', 60, 45, ''], ['Risma carta A4', 8, 375, '2000000000176']]
    .map(([nome, quantita, prezzo, codice], i) => { const p = { id: id(), nome, quantita, prezzo, codice }; dati.aggiungi(p, id(), { ora: t0 + i * 6e4 }); return p; });
  [[0, 'scarico', 5, 1.1], [0, 'scarico', 8, 2.2], [4, 'scarico', 2, 3], [0, 'carico', 10, 4], [7, 'carico', 10, 4.9], [0, 'scarico', 4, 5], [3, 'scarico', 1, 5.6], [1, 'scarico', 10, 5.8]]
    .forEach(([i, t, n, g]) => dati.registra(id(), l[i], t, n, { prezzo: t === 'carico' ? l[i].prezzo : null, motivo: t === 'scarico' ? 'venduto' : null, ora: Math.round(t0 + g * G) }));
}
$('#accesso').addEventListener('submit', async e => {
  e.preventDefault();
  const b = $('#accesso button'), err = $('#erroreAccesso'), m = $('#email').value.trim(), p = $('#password').value;
  err.textContent = ''; if (!m || !p) { err.textContent = 'Scrivi email e password.'; return; }
  b.disabled = true; b.textContent = 'Controllo…';
  try { await dati.entra(m, p); $('#password').value = ''; }
  catch (x) {
    err.textContent = { 'auth/invalid-email': "L'email non è scritta bene.", 'auth/network-request-failed': 'Serve la rete per il primo accesso.', 'auth/too-many-requests': 'Troppi tentativi: aspetta qualche minuto.' }[x.code] || 'Email o password non corrette.';
  }
  b.disabled = false; b.textContent = 'Entra';
});
dati.osservaAccesso(u => { if (u) avvia(); else if (!ascolto) { $('#avvio').hidden = true; $('#accesso').hidden = false; } });

if ('serviceWorker' in navigator) {
  const prima = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (prima) avviso("C'è una versione nuova", '', ['ricarica', 'Aggiorna']); });
}
