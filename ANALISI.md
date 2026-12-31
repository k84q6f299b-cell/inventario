# Fase 1 - Analisi di mercato

**Limite del lavoro:** i dati vengono dagli estratti dei motori di ricerca. Le pagine originali non erano apribili dall'ambiente di lavoro, quindi non sono state rilette per intero. Dove un dato manca o si basa su una sola recensione, è scritto.

## Le 10 app

| App | Punto di forza | Lamentela nelle recensioni | Idea da riprendere | Fonti |
|---|---|---|---|---|
| Sortly | Facile da usare, ricerca e codici a barre apprezzati | Ricorrente: forti aumenti di prezzo nel 2025 e meno prodotti inclusi | Dopo la scansione si aggiunge, si toglie o si imposta la quantità | [Trustpilot](https://ca.trustpilot.com/review/sortly.com), [guida](https://help.sortly.com/hc/en-us/articles/360012367432) |
| Zoho Inventory | Si impara in fretta, buon rapporto qualità/prezzo | Ricorrente: poca personalizzazione e report limitati; per alcuni è complessa da configurare | Il conteggio approvato crea da solo la rettifica | [G2](https://g2.com/products/zoho-inventory/reviews), [guida](https://www.zoho.com/inventory/help/items/stock-counts.html) |
| inFlow Inventory | Conteggio e codici a barre anche da telefono | Ricorrente: app per telefono più lenta e meno completa della versione da computer | Stesse funzioni su telefono e computer | [G2](https://www.g2.com/products/inflow-inventory/reviews), [Capterra](https://www.capterra.com/p/78431/inFlow-Inventory/reviews/) |
| Stock and Inventory Simple (ora StoDo) | Semplice, voto circa 4,7 su Google Play, Excel in entrata e uscita | In più recensioni: quantità azzerate o dati spariti, anche dopo un aggiornamento | Entrata, uscita e conteggio come tre operazioni distinte | [recensioni](https://chrome-stats.com/d/com.stockmanagment.next.app/reviews), [guida](https://help.chester-sw.com/article/47-stock-and-inventory-documents) |
| BoxHero | Entrate e uscite facili, storico completo | Più utenti: app per telefono frustrante e troppe email (recensioni totali poche) | Nel conteggio si scrive il numero reale, non la differenza | [G2](https://www.g2.com/products/boxhero/reviews), [guida](https://www.boxhero.io/docs/documentation/key-features/tx) |
| Square for Retail | Interfaccia apprezzata, conteggi con revisione | Costi e commissioni. Una sola recensione: quantità corrette che tornano sbagliate dopo giorni | Controllare le differenze prima di confermare | [Capterra](https://www.capterra.com/p/170272/Square-for-Retail/reviews/), [guida](https://squareup.com/help/us/en/article/8249-conduct-full-inventory-counts-with-square-for-retail) |
| Shopify (con Stocky) | Distingue bene "varia di" e "imposta a" | Su Stocky: sincronizzazione difettosa e conteggi non calcolati. Dismissione annunciata per il 31 agosto 2026 | Parole diverse per sommare e per sostituire | [recensioni](https://apps.shopify.com/stocky/reviews?rating=1), [guida](https://help.shopify.com/en/manual/inventory-and-locations/adjusting-inventory/adjusting-inventory-quantities), [dismissione](https://community.shopify.com/t/stocky-app-going-away-after-august-31-2026/587292) |
| Loyverse | Storico filtrabile, conteggio con previsto e reale | Ricorrenza non trovata (circa 4 recensioni). Una sola: dati in ritardo fra dispositivi e internet sempre necessario | Nel carico, quantità e costo nella stessa schermata | [Software Advice](https://www.softwareadvice.co.uk/software/269655/loyverse-advanced-inventory), [guida](https://help.loyverse.com/help/how-work-stock-adjustments) |
| Inventory Now | Nata per iPhone, semplice da aggiornare | In recensioni in parte vecchie (2011-2023): sincronizzazione a pagamento, limite gratuito di 20 prodotti, problemi di esportazione | Esportazione sempre disponibile e affidabile | [App Store](https://apps.apple.com/us/app/inventory-now-stock-tracker/id313140115?see-all=reviews&platform=iphone) |
| Danea Easyfatt | Italiana, facile da usare (4,5/5 su 22 recensioni Capterra) | Ricorrente: assistenza e costi di rinnovo. È un programma per PC Windows | Evidenziare le righe in cui contato e previsto non coincidono | [Vivid](https://vivid.money/it-it/blog/danea-easyfatt-recensioni/), [Capterra](https://www.capterra.it/software/209315/easyfatt) |

## Carico, scarico e conteggio

| App | Carico e scarico | Conteggio |
|---|---|---|
| Sortly | Azioni rapide dopo la scansione: aggiungi, togli, imposta. Annullamento possibile entro 7 giorni | Confronta previsto e contato, poi si corregge ogni differenza |
| Zoho Inventory | Rettifica con motivo (dettaglio trovato solo nelle guide di altri prodotti Zoho) | Solo da app per telefono; l'approvazione crea la rettifica |
| inFlow | Rettifiche con motivo, anche da telefono | Fogli di conteggio; se mostri la differenza prima di salvare: non trovato |
| Stock and Inventory Simple | Documenti "in entrata" e "in uscita" | Documento separato che sostituisce la quantità |
| BoxHero | "Stock In" e "Stock Out" sommano e sottraggono | "Adjust Stock": il numero inserito diventa la quantità |
| Square | Movimenti con motivo (ricevuto, furto, reso...) | Revisione delle differenze e approvazione. Nel conteggio completo ciò che non è contato va a zero |
| Shopify | "Adjust by" somma o sottrae | "Set to" sostituisce. Storico limitato a 180 giorni |
| Loyverse | Ricezione con quantità e costo; perdita con quantità da togliere | Si inserisce il contato; mostra mancanze ed eccedenze |
| Inventory Now | Scansione in entrata e uscita; dettagli non trovati | Previsto; funzionamento preciso non trovato |
| Danea Easyfatt | Da fatture e documenti di trasporto (fonte di terzi) | Confronta contato e registrato: verde se uguali, giallo se diversi ([fonte di terzi](https://hackceleration.com/it/labs/come/inventario-magazzino)) |

## Le 7 pratiche da adottare

1. **Tre azioni separate**, con parole diverse: Carico, Scarico, Conteggio.
2. **Scansione che porta subito all'azione:** codice letto, prodotto aperto, tre pulsanti pronti.
3. **Carico con quantità e prezzo insieme**, con l'ultimo prezzo già proposto.
4. **Conteggio con previsto, contato e differenza** visibili prima di salvare.
5. **Risultato mostrato prima della conferma** ("da 12 a 15") e protezione dal doppio tocco.
6. **Storico completo e non modificabile**, senza scadenza: gli errori si correggono con un nuovo movimento.
7. **Dati al sicuro e stato visibile:** avviso chiaro se una modifica è ancora da sincronizzare, ed esportazione Excel come copia di riserva.
