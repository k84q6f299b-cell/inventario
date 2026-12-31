# Guida all'inventario

App: https://k84q6f299b-cell.github.io/inventario/ (oppure l'icona sulla schermata Home)

## Ogni giorno
- **Merce arrivata:** Scansiona, inquadra il codice, **Carico**, pezzi, controlla il prezzo, registra.
- **Merce uscita:** Scansiona, inquadra, **Scarico**, pezzi, motivo (parte da Venduto), registra.
- **Quantità sbagliata:** apri il prodotto, **Conteggio**, scrivi quanti pezzi ci sono davvero.
- **Prodotto nuovo:** se il codice è nuovo, la scheda si apre da sola. Senza codice, usa **+** nell'elenco.
- **Hai sbagliato?** Tocca **Annulla** nell'avviso entro 8 secondi. Dopo, correggi con un nuovo movimento. Lo storico non si cancella mai.

In alto leggi lo stato. **Sincronizzato:** tutto a posto. **Senza rete:** continua pure, le modifiche partono quando torna la connessione. Non uscire dall'account finché non leggi Sincronizzato.

## Inventario di fine anno
1. Tocca **•••**, poi **Giro di inventario** e **Inizia il giro**.
2. Tocca **Scansiona e conta** e conta un prodotto dopo l'altro. Quelli senza codice si toccano nell'elenco "Da contare".
3. Puoi interrompere e riprendere, anche in due su dispositivi diversi, meglio se con la rete.
4. Alla fine tocca **Termina il giro**. I prodotti non contati restano com'erano.
5. Esporta il file Excel e conservalo: è la fotografia del magazzino a quella data.

Il valore usa l'ultimo prezzo d'acquisto. Chiedi al commercialista se per il bilancio serve un altro criterio.

## Copia di riserva
Una volta al mese, e sempre a fine anno: icona **Condividi** in alto, **Condividi**, **Salva su File**. Il file ha due fogli, Inventario e Movimenti. Serve per consultare e conservare: l'app non lo rilegge da sola.

## Accesso
- **Password dimenticata o persona da togliere:** console.firebase.google.com, progetto inventario, Authentication, Utenti. I tre puntini accanto all'utente permettono di reimpostare la password o disattivarlo.
- **Telefono perso:** cambia subito la password da lì.
- Non inserire mai una carta e non scrivere password o dati del negozio su GitHub: il repository è pubblico.

## Chiedere modifiche a Claude
Apri una sessione su claude.ai/code con il repository **inventario** e scrivi cosa vuoi in parole semplici, meglio con uno screenshot. Per esempio: "Leggi GUIDA.md. Nell'elenco vorrei vedere anche il codice a barre". Poi unisci la modifica a main e tocca **Aggiorna** nell'app.
