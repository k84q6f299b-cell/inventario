// Dati: tutto ciò che legge e scrive su Firebase.
import { initializeApp } from './lib/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  onAuthStateChanged, signInWithEmailAndPassword, signOut } from './lib/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, query, where, orderBy, limit, onSnapshot, getDocs, getDocFromServer,
  writeBatch, updateDoc, runTransaction, increment, waitForPendingWrites, disableNetwork,
  terminate, clearIndexedDbPersistence } from './lib/firebase-firestore.js';
import { configurazione } from './config.js';

export const prova = !configurazione;
const app = initializeApp(configurazione || { projectId: 'prova-inventario', apiKey: 'prova', appId: 'prova' });
const auth = prova ? null : initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
if (prova) disableNetwork(db);

const PRODOTTI = collection(db, 'prodotti');
const MOVIMENTI = collection(db, 'movimenti');
export const nuovoId = () => doc(MOVIMENTI).id;

let collegato = false;             // vero quando l'ultima lettura arriva dal server
let suErrore = () => {};
export const quandoErrore = f => { suErrore = f; };

/* ---------- accesso ---------- */
export const osservaAccesso = f => prova ? f({ uid: 'prova' }) : onAuthStateChanged(auth, f);
export const entra = (email, password) => signInWithEmailAndPassword(auth, email, password);
export async function esci() {
  await signOut(auth);
  // Toglie dal dispositivo la copia locale dei dati.
  try { await terminate(db); await clearIndexedDbPersistence(db); } catch { /* un'altra scheda è aperta */ }
  location.reload();
}

/* ---------- lettura ---------- */
export function osservaProdotti(f) {
  return onSnapshot(PRODOTTI, { includeMetadataChanges: true }, s => {
    collegato = !s.metadata.fromCache;
    f({
      prodotti: s.docs.map(d => ({ id: d.id, ...d.data() })),
      inAttesa: s.docs.filter(d => d.metadata.hasPendingWrites).length,
      daCache: s.metadata.fromCache
    });
  }, e => suErrore(e, 'lettura'));
}
// "chiave" = prodotto + ora: permette lo storico di un prodotto senza configurare indici.
function domanda(prodotto, quanti) {
  const q = prodotto
    ? [where('chiave', '>=', prodotto + '_'), where('chiave', '<=', prodotto + '_~'), orderBy('chiave', 'desc')]
    : [orderBy('ora', 'desc')];
  return query(MOVIMENTI, ...q, ...(quanti ? [limit(quanti)] : []));
}
const leggi = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
export const osservaMovimenti = (prodotto, quanti, f) =>
  onSnapshot(domanda(prodotto, quanti), s => f(leggi(s)), e => suErrore(e, 'lettura'));
export const tuttiIMovimenti = async () => leggi(await getDocs(domanda()));

/* ---------- scrittura ----------
   Ogni registrazione è un unico pacchetto: quantità e movimento passano insieme o per niente.
   La quantità varia con "increment" (somma), quindi due dispositivi non si sovrascrivono.
   Le regole rifiutano un movimento con lo stesso id: un doppio invio non può contare due volte. */
function movimento(id, p, tipo, variazione, altro = {}, ora = Date.now()) {
  return [doc(MOVIMENTI, id), { prodotto: p.id, nome: p.nome, tipo, variazione, ora, chiave: `${p.id}_${ora}`, ...altro }];
}
function invia(promessa, idMovimento) {
  // Senza rete la promessa resta in sospeso: il salvataggio locale è già avvenuto.
  promessa.catch(async e => {
    if (idMovimento) {
      try { if ((await getDocFromServer(doc(MOVIMENTI, idMovimento))).exists()) return; } catch { /* prosegue */ }
    }
    suErrore(e, 'scrittura');
  });
}
// Il giro di inventario sta in un documento a parte, tra i prodotti ma segnato come eliminato:
// così arriva insieme a loro e non servono altre regole.
export const GIRO = '_giro';
export function salvaGiro(giro) {
  const b = writeBatch(db);
  b.set(doc(PRODOTTI, GIRO), { nome: '', quantita: 0, eliminato: true, ...giro });
  invia(b.commit());
}

export function aggiungi(p, idMovimento, { giro, ora } = {}) {
  const b = writeBatch(db);
  b.set(doc(PRODOTTI, p.id), { nome: p.nome, codice: p.codice, prezzo: p.prezzo, quantita: p.quantita, eliminato: false, ...(giro ? { giro } : {}) });
  b.set(...movimento(idMovimento, p, 'conteggio', p.quantita, { contati: p.quantita }, ora));
  invia(b.commit(), idMovimento);
}
export const modifica = (id, campi) => invia(updateDoc(doc(PRODOTTI, id), campi));
export const elimina = id => invia(updateDoc(doc(PRODOTTI, id), { eliminato: true }));

export function registra(idMovimento, p, tipo, pezzi, { prezzo, motivo, ora } = {}) {
  const variazione = tipo === 'carico' ? pezzi : -pezzi;
  const conPrezzo = tipo === 'carico' && prezzo != null;
  const b = writeBatch(db);
  b.update(doc(PRODOTTI, p.id), { quantita: increment(variazione), ...(conPrezzo ? { prezzo } : {}) });
  b.set(...movimento(idMovimento, p, tipo, variazione, { ...(conPrezzo ? { prezzo } : {}), ...(motivo ? { motivo } : {}) }, ora));
  invia(b.commit(), idMovimento);
}
// Annulla un movimento appena fatto aggiungendo quello contrario.
// L'id ricavato dal movimento impedisce di annullarlo due volte, anche da due dispositivi.
export function annulla({ id, p, tipo, variazione, ripristina }) {
  const b = writeBatch(db);
  b.update(doc(PRODOTTI, p.id), { quantita: increment(-variazione), ...ripristina });
  b.set(...movimento('annullo_' + id, p, 'annullo', -variazione, { annullato: tipo, movimento: id }));
  invia(b.commit(), 'annullo_' + id);
}

const entro = (ms, promessa) => Promise.race([promessa, new Promise((_, no) => setTimeout(() => no(new Error('tempo')), ms))]);
// Conteggio. Con la rete confronta prima la quantità vera sul server; se è cambiata lancia "cambiata".
export async function conta(idMovimento, p, contati, giro) {
  const segno = giro ? { giro } : {};
  if (collegato && navigator.onLine && !prova) {
    try {
      await entro(4000, waitForPendingWrites(db));
      await entro(6000, runTransaction(db, async t => {
        const vera = (await t.get(doc(PRODOTTI, p.id))).data().quantita;
        if (vera !== p.quantita) throw new Error('cambiata');
        t.update(doc(PRODOTTI, p.id), { quantita: increment(contati - vera), ...segno });
        t.set(...movimento(idMovimento, p, 'conteggio', contati - vera, { contati }));
      }));
      return;
    } catch (e) {
      if (e.message === 'cambiata') throw e;
      // Rete caduta a metà: si salva in locale con lo stesso id, quindi non può contare due volte.
    }
  }
  const b = writeBatch(db);
  b.update(doc(PRODOTTI, p.id), { quantita: increment(contati - p.quantita), ...segno });
  b.set(...movimento(idMovimento, p, 'conteggio', contati - p.quantita, { contati }));
  invia(b.commit(), idMovimento);
}
