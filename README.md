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
3. In **Impostazioni → Dashboard → Risorse**, aggiungi `/atm_pensiline/atm-pensiline-card.js` come risorsa di tipo **Modulo JavaScript**.

La card JavaScript è inclusa nella cartella dell'integrazione e viene servita da Home Assistant. La configurazione dell'integrazione non richiede YAML, credenziali o opzioni: gli ID delle fermate si inseriscono nella configurazione della card.

## Configurazione Lovelace

Inserisci una scheda manuale e indica gli ID delle pensiline in `stops`:

```yaml
type: custom:atm-pensiline-card
title: Tempi di attesa autobus
stops:
  - ID_FERMATA_1
  - ID_FERMATA_2
refresh_interval: 30
```

`refresh_interval` è in secondi (minimo 15). `title` è facoltativo. La card mostra una sezione per ogni ID e una tabella senza intestazioni con codice linea, descrizione e messaggio di attesa. Per **in coda** o **ricalcolo** appare un triangolo rosso; i tempi superiori a 10 minuti sono rossi.

L'integrazione espone `/api/atm_pensiline/<ID>` in Home Assistant e inoltra la richiesta a `https://giromilano.atm.it/proxy.tpportal/api/tpPortal/geodata/pois/<ID>?lang=it`. L'endpoint locale richiede l'autenticazione Home Assistant; la card lo chiama usando la sessione del browser. L'API ATM è non ufficiale e può cambiare.

HACS richiede i link alla documentazione e al tracciamento dei problemi; sono impostati sul repository [marcodalli/HApensilinATM](https://github.com/marcodalli/HApensilinATM).

## Licenza

MIT. I dati e i servizi GiroMilano/ATM restano di proprietà dei rispettivi titolari; questo progetto non è affiliato ad ATM.
