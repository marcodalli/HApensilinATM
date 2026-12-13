# ATM Pensiline

Custom card Lovelace e integrazione per Home Assistant che mostrano i tempi di attesa delle fermate ATM. L'integrazione interroga ATM dal backend di Home Assistant e fornisce i dati alla card tramite un endpoint locale autenticato, evitando la chiamata cross-origin dal browser.

## Installazione

### HACS

1. Pubblica il repository su GitHub e aggiungilo in HACS come repository personalizzato di tipo **Integrazione**.
2. Installa **ATM Pensiline** da HACS.
3. Riavvia Home Assistant.
4. Vai in **Impostazioni → Dispositivi e servizi → Aggiungi integrazione**, cerca **ATM Pensiline** e completa il flusso.
5. Aggiungi la risorsa Lovelace indicata qui sotto e ricarica la pagina.

### Manuale

1. Copia `custom_components/atm_pensiline` in `/config/custom_components/atm_pensiline/` e riavvia Home Assistant.
2. Vai in **Impostazioni → Dispositivi e servizi → Aggiungi integrazione**, cerca **ATM Pensiline** e completa il flusso.
3. In **Impostazioni → Dashboard → Risorse**, aggiungi `/atm_pensiline/atm-pensiline-card.js?v=0.1.4` come risorsa di tipo **Modulo JavaScript**.

La card JavaScript è inclusa nella cartella dell'integrazione e viene servita da Home Assistant. La configurazione dell'integrazione non richiede YAML, credenziali o opzioni: gli ID delle fermate si inseriscono nella configurazione della card.

La risorsa Lovelace va aggiunta manualmente dopo aver configurato l'integrazione. Se compare `Custom element doesn't exist: atm-pensiline-card` oppure un errore HTTP 401, verifica di aver aggiornato l'integrazione e che la risorsa usi `/atm_pensiline/atm-pensiline-card.js?v=0.1.4` come **Modulo JavaScript**. Riavvia Home Assistant e ricarica la pagina svuotando la cache del browser. Puoi verificare prima che l'integrazione sia caricata aprendo quell'URL sullo stesso host di Home Assistant: deve mostrare il codice JavaScript aggiornato, che usa `fetchWithAuth`, non un errore 404.

## Configurazione Lovelace

Inserisci una scheda manuale e indica gli ID delle pensiline in `stops`:

```yaml
type: custom:atm-pensiline-card
title: Tempi di attesa autobus
stops:
  - 1234567
  - 7654321
refresh_interval: 30
```

Quando aggiungi la card dal selettore, questa configurazione d'esempio viene proposta automaticamente; sostituisci i due ID con quelli delle tue fermate. `refresh_interval` è in secondi (minimo 15). `title` è facoltativo. La card mostra il nome della fermata ricavato da `Description` e una tabella senza intestazioni con codice linea, descrizione e messaggio di attesa. Per **in coda** o **ricalcolo** appare un triangolo rosso; i tempi superiori a 10 minuti sono rossi.

La configurazione iniziale viene applicata solo alle nuove card aggiunte dal selettore. Per una card già salvata con il solo campo `type`, aggiungi `stops` manualmente nel suo YAML oppure rimuovila e creane una nuova dopo aver aggiornato il JavaScript.

L'integrazione espone `/api/atm_pensiline/<ID>` in Home Assistant e inoltra la richiesta a `https://giromilano.atm.it/proxy.tpportal/api/tpPortal/geodata/pois/<ID>?lang=it`. L'endpoint locale richiede l'autenticazione Home Assistant; la card lo chiama usando la sessione del browser. L'API ATM è non ufficiale e può cambiare.

HACS richiede i link alla documentazione e al tracciamento dei problemi; sono impostati sul repository [marcodalli/HApensilinATM](https://github.com/marcodalli/HApensilinATM).

## Licenza

MIT. I dati e i servizi GiroMilano/ATM restano di proprietà dei rispettivi titolari; questo progetto non è affiliato ad ATM.
