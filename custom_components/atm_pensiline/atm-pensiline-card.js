/* ATM Pensiline — custom Lovelace card. */
class AtmPensilineCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = new Map();
    this._names = new Map();
    this._errors = new Map();
  }

  static getStubConfig() {
    return {
      title: "Tempi di attesa autobus",
      stops: ["1234567", "7654321"],
      refresh_interval: 30,
    };
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.stops) || config.stops.length === 0) {
      throw new Error("Configura almeno un ID in 'stops'.");
    }
    this._config = {
      stops: config.stops.map((stop) => String(typeof stop === "object" ? stop.id : stop)).filter(Boolean),
      refresh: Math.max(15, Number(config.refresh_interval ?? 30)),
      title: config.title ?? "",
    };
    this._started = false;
    this._render();
    clearInterval(this._timer);
    this._timer = setInterval(() => {
      if (this._hass) this._refresh();
    }, this._config.refresh * 1000);
    if (this._hass) this._start();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config && !this._started) this._start();
  }

  disconnectedCallback() { clearInterval(this._timer); }

  getCardSize() { return Math.max(2, this._config?.stops.length ?? 1); }

  _start() {
    this._started = true;
    this._refresh();
  }

  async _refresh() {
    if (!this._hass?.fetchWithAuth || !this._hass?.hassUrl) return;
    await Promise.all(this._config.stops.map(async (id) => {
      try {
        const url = this._hass.hassUrl(`/api/atm_pensiline/${encodeURIComponent(id)}`);
        const response = await this._hass.fetchWithAuth(url, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          let detail = "";
          try {
            const body = await response.json();
            detail = body.message || body.error || "";
          } catch (_error) {
            detail = await response.text().catch(() => "");
          }
          throw new Error(`HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
        }
        const payload = await response.json();
        this._data.set(id, this._extract(payload));
        this._names.set(id, payload?.Description || id);
        this._errors.delete(id);
      } catch (error) {
        const message = typeof error === "string"
          ? error
          : typeof error?.message === "string"
            ? error.message
            : error?.status
              ? `HTTP ${error.status}`
              : JSON.stringify(error);
        this._errors.set(id, message || "Errore di rete");
      }
    }));
    this._render();
  }

  _extract(payload) {
    const rows = [];
    const seen = new Set();
    const visit = (value) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) { value.forEach(visit); return; }
      // ATM returns each arrival as { Line: { LineCode, LineDescription }, WaitMessage }.
      // Keep the flat-field fallback for compatible API variants.
      const line = value.Line ?? value.line ?? value;
      const code = line.LineCode ?? line.lineCode ?? line.line_code;
      const description = line.LineDescription ?? line.lineDescription ?? line.line_description;
      const wait = value.WaitMessage ?? value.waitMessage ?? value.wait_message;
      if (code != null && description != null && wait != null) {
        const key = `${code}|${description ?? ""}|${wait ?? ""}`;
        if (!seen.has(key)) {
          seen.add(key);
          rows.push({ code: String(code), description: String(description ?? ""), wait: String(wait ?? "") });
        }
      }
      Object.values(value).forEach(visit);
    };
    visit(payload);
    return rows;
  }

  _minutes(wait) {
    const text = wait.toLocaleLowerCase("it");
    const match = text.match(/(\d+)\s*(?:min(?:uti)?\b|')/i) || text.match(/(\d+)\s*$/);
    return match ? Number(match[1]) : null;
  }

  _render() {
    if (!this._config) return;
    const escape = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const sections = this._config.stops.map((id) => {
      const error = this._errors.get(id);
      const data = this._data.get(id);
      let body;
      if (error && !data) body = `<p class="error">Dati non disponibili (${escape(error)}). Verifica che l'integrazione ATM Pensiline sia installata e caricata.</p>`;
      else if (!data?.length) body = `<p class="muted">Nessun arrivo disponibile</p>`;
      else body = `<table><tbody>${data.map((row) => {
        const warning = /in\s+coda|ricalcolo/i.test(row.wait);
        const late = !warning && this._minutes(row.wait) > 10;
        return `<tr><td class="code">${escape(row.code)}</td><td>${escape(row.description)}</td><td class="wait ${late ? "late" : ""}">${warning ? '<span class="warning" title="Tempo in aggiornamento">▲</span> ' : ""}${escape(row.wait)}</td></tr>`;
      }).join("")}</tbody></table>`;
      const name = this._names.get(id) || id;
      return `<section><div class="stop">${escape(name)}</div>${body}</section>`;
    }).join("");
    this.shadowRoot.innerHTML = `<style>
      :host{display:block}.card{background:var(--ha-card-background,var(--card-background-color,#fff));color:var(--primary-text-color);border-radius:var(--ha-card-border-radius,12px);box-shadow:var(--ha-card-box-shadow,0 2px 6px #0002);padding:16px;overflow:hidden}
      h2{font-size:var(--ha-card-header-font-size,20px);font-weight:500;margin:0 0 8px}section+section{border-top:1px solid var(--divider-color);margin-top:12px;padding-top:10px}.stop{font-size:12px;color:var(--secondary-text-color);margin:0 0 4px}
      table{border-collapse:collapse;width:100%;table-layout:auto}td{padding:7px 5px;border-bottom:1px solid var(--divider-color);vertical-align:middle}tr:last-child td{border-bottom:0}.code{font-weight:600;white-space:nowrap}.wait{text-align:right;white-space:nowrap}.late,.warning{color:var(--error-color,#db4437)}.late{font-weight:600}.warning{font-size:14px}.error{color:var(--error-color,#db4437)}.muted{color:var(--secondary-text-color)}
    </style><ha-card class="card">${this._config.title ? `<h2>${escape(this._config.title)}</h2>` : ""}${sections}</ha-card>`;
  }
}

if (!customElements.get("atm-pensiline-card")) customElements.define("atm-pensiline-card", AtmPensilineCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "atm-pensiline-card", name: "ATM Pensiline", description: "Tempi di attesa ATM per più fermate", preview: false });
