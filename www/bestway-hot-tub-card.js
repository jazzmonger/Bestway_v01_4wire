/**
 * Bestway hot tub Lovelace card.
 * Entity IDs come from the card config; nothing is hardcoded to a device.
 *
 * Example:
 *   type: custom:bestway-hot-tub-card
 *   title: Bestway Hot Tub
 *   entities:
 *     tnow: sensor.example_tnow
 *     tset: sensor.example_tset
 *     tset_number: number.example_tset
 *     tunit: sensor.example_tunit
 *     tunit_select: select.example_tunit
 *     bubbles: sensor.example_bubbles
 *     bubbles_select: select.example_bubbles
 *     power: switch.example_power
 *     heat: switch.example_heat
 *     filter: switch.example_filter
 *     locked: switch.example_locked
 */
(() => {
  const CARD_TAG = "bestway-hot-tub-card";
  const EDITOR_TAG = "bestway-hot-tub-card-editor";
  const ARC_START = 135;
  const ARC_SWEEP = 270;

  const ENTITY_FIELDS = [
    ["tnow", "Water temperature"],
    ["tset", "Target temperature sensor"],
    ["tset_number", "Target temperature control"],
    ["tunit", "Temperature unit sensor"],
    ["tunit_select", "Temperature unit select"],
    ["bubbles", "Bubbles level sensor"],
    ["bubbles_select", "Bubbles select"],
    ["power", "Power switch"],
    ["heat", "Heat switch"],
    ["filter", "Filter switch"],
    ["locked", "Lock switch"],
    ["power_state", "Power binary sensor"],
    ["heat_state", "Heat binary sensor"],
    ["filter_state", "Filter binary sensor"],
    ["locked_state", "Locked binary sensor"],
  ];

  const STYLE = `
    :host { display: block; }
    ha-card {
      overflow: hidden;
      background:
        radial-gradient(120% 80% at 50% -10%, rgba(126, 214, 223, 0.28), transparent 55%),
        linear-gradient(180deg, #12343c 0%, #0b242b 48%, #08191e 100%);
      color: #e8f6f7;
      border: 1px solid rgba(126, 214, 223, 0.22);
    }
    .wrap { padding: 16px 16px 18px; }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 8px;
    }
    .title {
      font-size: 15px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #9fd8de;
    }
    .lock {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      border-radius: 999px;
      padding: 6px 10px;
      background: rgba(255,255,255,0.08);
      color: inherit;
      cursor: pointer;
      font: inherit;
    }
    .lock.on { background: rgba(232, 176, 74, 0.22); color: #f3d48a; }
    .pool {
      position: relative;
      margin: 8px 0 14px;
      padding: 14px 12px 10px;
      border-radius: 28px;
      background:
        radial-gradient(circle at 50% 120%, rgba(64, 196, 196, 0.28), transparent 46%),
        linear-gradient(180deg, rgba(18, 92, 104, 0.55), rgba(8, 42, 50, 0.9));
      box-shadow: inset 0 0 0 1px rgba(158, 226, 230, 0.18);
      text-align: center;
    }
    .now-label, .set-label, .muted {
      color: #9fd8de;
      font-size: 12px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .now {
      font-size: 56px;
      line-height: 0.95;
      font-weight: 650;
      letter-spacing: -0.04em;
    }
    .now small { font-size: 20px; margin-left: 4px; color: #b7e6ea; }
    .dial-wrap {
      display: flex;
      justify-content: center;
      margin-top: 4px;
    }
    .dial {
      width: min(100%, 240px);
      touch-action: none;
      cursor: pointer;
      user-select: none;
    }
    .dial.disabled { opacity: 0.45; cursor: default; }
    .dial .track {
      fill: none;
      stroke: rgba(255,255,255,0.12);
      stroke-width: 12;
      stroke-linecap: round;
    }
    .dial .fill {
      fill: none;
      stroke: #7ed6df;
      stroke-width: 12;
      stroke-linecap: round;
    }
    .dial .knob {
      fill: #e8f6f7;
      stroke: #1b7d84;
      stroke-width: 3;
    }
    .dial .set-label {
      fill: #9fd8de;
      font-size: 11px;
      letter-spacing: 0.14em;
    }
    .dial .set-val {
      fill: #e8f6f7;
      font-size: 28px;
      font-weight: 650;
    }
    .dial .ends {
      fill: #9fd8de;
      font-size: 10px;
    }
    .toggles {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    .toggle, .pill {
      border: 0;
      color: inherit;
      cursor: pointer;
      font: inherit;
    }
    .toggle {
      border-radius: 16px;
      padding: 12px 8px;
      background: rgba(255,255,255,0.08);
    }
    .toggle.on {
      background: linear-gradient(180deg, #2aa8ad, #1b7d84);
      color: #062226;
      font-weight: 650;
    }
    .section { margin-top: 4px; }
    .pills {
      display: grid;
      gap: 8px;
      margin-top: 8px;
      grid-template-columns: repeat(3, 1fr);
    }
    .pill {
      border-radius: 999px;
      padding: 10px 8px;
      background: rgba(255,255,255,0.08);
    }
    .pill.on {
      background: #d7f4f4;
      color: #0b2b31;
      font-weight: 650;
    }
    .unit-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-top: 12px;
    }
    .seg {
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-width: 112px;
      padding: 3px;
      border-radius: 999px;
      background: rgba(255,255,255,0.08);
      box-shadow: inset 0 0 0 1px rgba(158, 226, 230, 0.18);
    }
    .seg button {
      border: 0;
      border-radius: 999px;
      padding: 8px 14px;
      background: transparent;
      color: #9fd8de;
      cursor: pointer;
      font: inherit;
      font-weight: 650;
      letter-spacing: 0.08em;
    }
    .seg button.on {
      background: linear-gradient(180deg, #2aa8ad, #1b7d84);
      color: #062226;
    }
    .missing { color: #f3d48a; font-size: 12px; margin-top: 8px; }
    button:disabled { opacity: 0.45; cursor: default; }
  `;

  function stateOf(hass, entityId) {
    if (!hass || !entityId) return undefined;
    return hass.states[entityId];
  }

  function isOn(hass, entityId) {
    const st = stateOf(hass, entityId);
    return !!st && (st.state === "on" || st.state === "On");
  }

  function numState(hass, entityId) {
    const st = stateOf(hass, entityId);
    if (!st) return undefined;
    const n = Number(st.state);
    return Number.isFinite(n) ? n : undefined;
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function polar(cx, cy, r, deg) {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  function arcPath(cx, cy, r, startDeg, endDeg) {
    const start = polar(cx, cy, r, startDeg);
    const end = polar(cx, cy, r, endDeg);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${start[0]} ${start[1]} A ${r} ${r} 0 ${large} 1 ${end[0]} ${end[1]}`;
  }

  class BestwayHotTubCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._config = {};
      this._hass = undefined;
      this._dragging = false;
      this._draftSet = undefined;
      this._pending = {};
    }

    static getStubConfig() {
      return {
        type: `custom:${CARD_TAG}`,
        title: "Bestway Hot Tub",
        entities: {},
      };
    }

    static getConfigElement() {
      return document.createElement(EDITOR_TAG);
    }

    setConfig(config) {
      if (!config) throw new Error("Invalid configuration");
      this._config = {
        title: "Bestway Hot Tub",
        ...config,
        entities: { ...(config.entities || {}) },
      };
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      this._clearSettledPending();
      if (this._dragging) return;
      if (this._pending.tset === undefined) this._draftSet = undefined;
      this._render();
    }

    get hass() {
      return this._hass;
    }

    getCardSize() {
      return 9;
    }

    getGridOptions() {
      return { columns: 12, min_columns: 6, rows: "auto" };
    }

    _eid(key) {
      return this._config.entities?.[key];
    }

    _call(domain, service, key, data = {}) {
      const entityId = this._eid(key);
      if (!this._hass || !entityId) return;
      this._hass.callService(domain, service, { entity_id: entityId, ...data });
    }

    _pendingOn(key) {
      if (this._pending[key] !== undefined) return this._pending[key];
      return isOn(this._hass, this._eid(key));
    }

    _clearSettledPending() {
      if (!this._hass) return;
      for (const key of ["power", "heat", "filter", "locked"]) {
        if (this._pending[key] === undefined) continue;
        if (isOn(this._hass, this._eid(key)) === this._pending[key]) delete this._pending[key];
      }
      if (this._pending.bubbles !== undefined) {
        const live = stateOf(this._hass, this._eid("bubbles_select"))?.state;
        if (live === this._pending.bubbles) delete this._pending.bubbles;
      }
      if (this._pending.unit !== undefined) {
        const live = stateOf(this._hass, this._eid("tunit_select"))?.state
          || stateOf(this._hass, this._eid("tunit"))?.state;
        if (live === this._pending.unit) delete this._pending.unit;
      }
      if (this._pending.tset !== undefined) {
        const live = numState(this._hass, this._eid("tset_number")) ?? numState(this._hass, this._eid("tset"));
        if (live !== undefined && Math.round(live) === Math.round(this._pending.tset)) {
          delete this._pending.tset;
        }
      }
    }

    _toggle(key) {
      const entityId = this._eid(key);
      if (!entityId) return;
      const next = !this._pendingOn(key);
      this._pending[key] = next;
      this._render();
      this._call("switch", next ? "turn_on" : "turn_off", key);
    }

    _tsetMeta() {
      const st = stateOf(this._hass, this._eid("tset_number"));
      const min = Number(st?.attributes?.min ?? 68);
      const max = Number(st?.attributes?.max ?? 104);
      const step = Number(st?.attributes?.step ?? 1);
      const live = this._pending.tset ?? numState(this._hass, this._eid("tset_number")) ?? numState(this._hass, this._eid("tset"));
      return { min, max, step, live };
    }

    _snap(value, min, max, step) {
      const snapped = Math.round((value - min) / step) * step + min;
      return clamp(snapped, min, max);
    }

    _valueFromPointer(ev, svg) {
      const { min, max, step } = this._tsetMeta();
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * (108 / 200);
      let deg = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      let relative = deg - ARC_START;
      if (relative < 0) relative += 360;
      if (relative > ARC_SWEEP) {
        relative = relative > ARC_SWEEP + (360 - ARC_SWEEP) / 2 ? 0 : ARC_SWEEP;
      }
      const ratio = relative / ARC_SWEEP;
      return this._snap(min + ratio * (max - min), min, max, step);
    }

    _commitSet(value) {
      this._draftSet = value;
      this._pending.tset = value;
      this._paintDial(value);
      this._call("number", "set_value", "tset_number", { value });
    }

    _paintDial(value) {
      const svg = this.shadowRoot?.querySelector(".dial");
      if (!svg) return;
      const { min, max } = this._tsetMeta();
      const unit = stateOf(this._hass, this._eid("tunit_select"))?.state
        || stateOf(this._hass, this._eid("tunit"))?.state
        || "Fahrenheit";
      const unitLabel = unit === "Celsius" ? "°C" : "°F";
      const ratio = value === undefined ? 0 : (clamp(value, min, max) - min) / (max - min || 1);
      const end = ARC_START + ARC_SWEEP * ratio;
      const fill = svg.querySelector(".fill");
      const knob = svg.querySelector(".knob");
      const label = svg.querySelector(".set-val");
      if (fill) fill.setAttribute("d", arcPath(100, 108, 72, ARC_START, Math.max(ARC_START + 0.1, end)));
      if (knob) {
        const [x, y] = polar(100, 108, 72, end);
        knob.setAttribute("cx", x);
        knob.setAttribute("cy", y);
      }
      if (label) label.textContent = value === undefined ? `--${unitLabel}` : `${Math.round(value)}${unitLabel}`;
    }

    _bindDial() {
      const svg = this.shadowRoot?.querySelector(".dial");
      if (!svg || svg.classList.contains("disabled")) return;

      const onMove = (ev) => {
        if (!this._dragging) return;
        ev.preventDefault();
        this._draftSet = this._valueFromPointer(ev, svg);
        this._paintDial(this._draftSet);
      };
      const onUp = (ev) => {
        if (!this._dragging) return;
        this._dragging = false;
        svg.releasePointerCapture?.(ev.pointerId);
        const value = this._draftSet ?? this._valueFromPointer(ev, svg);
        this._commitSet(value);
      };

      svg.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        this._dragging = true;
        svg.setPointerCapture?.(ev.pointerId);
        this._draftSet = this._valueFromPointer(ev, svg);
        this._paintDial(this._draftSet);
      });
      svg.addEventListener("pointermove", onMove);
      svg.addEventListener("pointerup", onUp);
      svg.addEventListener("pointercancel", onUp);
    }

    _render() {
      if (!this.shadowRoot) return;
      const hass = this._hass;
      const ents = this._config.entities || {};
      const tnow = numState(hass, ents.tnow);
      const meta = this._tsetMeta();
      const tset = this._draftSet ?? meta.live;
      const unit = this._pending.unit || stateOf(hass, ents.tunit_select)?.state || stateOf(hass, ents.tunit)?.state || "Fahrenheit";
      const bubbles = this._pending.bubbles || stateOf(hass, ents.bubbles_select)?.state || "Off";
      const locked = this._pending.locked !== undefined
        ? this._pending.locked
        : (isOn(hass, ents.locked) || isOn(hass, ents.locked_state));
      const unitLabel = unit === "Celsius" ? "°C" : "°F";
      const missing = ENTITY_FIELDS.filter(([key]) => {
        if (key.endsWith("_state")) return false;
        return !ents[key];
      }).map(([, label]) => label);
      const ratio = tset === undefined ? 0 : (clamp(tset, meta.min, meta.max) - meta.min) / (meta.max - meta.min || 1);
      const end = ARC_START + ARC_SWEEP * ratio;
      const [kx, ky] = polar(100, 108, 72, end);
      const [minX, minY] = polar(100, 108, 90, ARC_START);
      const [maxX, maxY] = polar(100, 108, 90, ARC_START + ARC_SWEEP);

      this.shadowRoot.innerHTML = `
        <style>${STYLE}</style>
        <ha-card>
          <div class="wrap">
            <div class="top">
              <div class="title">${this._config.title || "Bestway Hot Tub"}</div>
              <button class="lock ${locked ? "on" : ""}" data-act="lock" ?disabled=${!ents.locked}>
                ${locked ? "Locked" : "Unlocked"}
              </button>
            </div>
            <div class="pool">
              <div class="now-label">Water</div>
              <div class="now">${tnow === undefined ? "--" : Math.round(tnow)}<small>${unitLabel}</small></div>
              <div class="dial-wrap">
                <svg class="dial ${ents.tset_number ? "" : "disabled"}" viewBox="0 0 200 200" role="slider"
                     aria-label="Set temperature" aria-valuemin="${meta.min}" aria-valuemax="${meta.max}"
                     aria-valuenow="${tset === undefined ? "" : Math.round(tset)}">
                  <path class="track" d="${arcPath(100, 108, 72, ARC_START, ARC_START + ARC_SWEEP)}"></path>
                  <path class="fill" d="${arcPath(100, 108, 72, ARC_START, Math.max(ARC_START + 0.1, end))}"></path>
                  <circle class="knob" cx="${kx}" cy="${ky}" r="9"></circle>
                  <text class="set-label" x="100" y="92" text-anchor="middle">SET</text>
                  <text class="set-val" x="100" y="124" text-anchor="middle">${tset === undefined ? "--" : Math.round(tset)}${unitLabel}</text>
                  <text class="ends" x="${minX}" y="${minY + 4}" text-anchor="middle">${Math.round(meta.min)}</text>
                  <text class="ends" x="${maxX}" y="${maxY + 4}" text-anchor="middle">${Math.round(meta.max)}</text>
                </svg>
              </div>
            </div>
            <div class="toggles">
              <button class="toggle ${this._pendingOn("power") ? "on" : ""}" data-act="power" ?disabled=${!ents.power}>Power</button>
              <button class="toggle ${this._pendingOn("heat") ? "on" : ""}" data-act="heat" ?disabled=${!ents.heat}>Heat</button>
              <button class="toggle ${this._pendingOn("filter") ? "on" : ""}" data-act="filter" ?disabled=${!ents.filter}>Filter</button>
            </div>
            <div class="section">
              <div class="muted">Bubbles</div>
              <div class="pills">
                ${["Off", "Low", "High"].map((level) => `
                  <button class="pill ${bubbles === level ? "on" : ""}" data-bubbles="${level}" ?disabled=${!ents.bubbles_select}>${level}</button>
                `).join("")}
              </div>
            </div>
            <div class="unit-row">
              <div class="muted">Unit</div>
              <div class="seg" role="group" aria-label="Temperature unit">
                <button class="${unit === "Fahrenheit" ? "on" : ""}" data-unit="Fahrenheit" ?disabled=${!ents.tunit_select}>F</button>
                <button class="${unit === "Celsius" ? "on" : ""}" data-unit="Celsius" ?disabled=${!ents.tunit_select}>C</button>
              </div>
            </div>
            ${missing.length ? `<div class="missing">Set entity IDs for: ${missing.join(", ")}</div>` : ""}
          </div>
        </ha-card>
      `;

      this.shadowRoot.querySelector("[data-act=lock]")?.addEventListener("click", () => this._toggle("locked"));
      this.shadowRoot.querySelector("[data-act=power]")?.addEventListener("click", () => this._toggle("power"));
      this.shadowRoot.querySelector("[data-act=heat]")?.addEventListener("click", () => this._toggle("heat"));
      this.shadowRoot.querySelector("[data-act=filter]")?.addEventListener("click", () => this._toggle("filter"));
      this.shadowRoot.querySelectorAll("[data-bubbles]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._pending.bubbles = btn.dataset.bubbles;
          this._render();
          this._call("select", "select_option", "bubbles_select", { option: btn.dataset.bubbles });
        });
      });
      this.shadowRoot.querySelectorAll("[data-unit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._pending.unit = btn.dataset.unit;
          this._render();
          this._call("select", "select_option", "tunit_select", { option: btn.dataset.unit });
        });
      });
      this._bindDial();
    }
  }

  class BestwayHotTubCardEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._config = { entities: {} };
    }

    setConfig(config) {
      this._config = { title: "Bestway Hot Tub", ...config, entities: { ...(config.entities || {}) } };
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      this._render();
    }

    _emit() {
      this.dispatchEvent(new CustomEvent("config-changed", {
        detail: { config: this._config },
        bubbles: true,
        composed: true,
      }));
    }

    _render() {
      const ents = this._config.entities || {};
      this.shadowRoot.innerHTML = `
        <style>
          .f { display: flex; flex-direction: column; margin-bottom: 10px; }
          label { font-size: 12px; color: var(--secondary-text-color); margin-bottom: 3px; }
          input { padding: 8px; border-radius: 6px; border: 1px solid var(--divider-color);
                  background: var(--card-background-color); color: var(--primary-text-color); }
        </style>
        <div class="f">
          <label>Title</label>
          <input data-title value="${this._config.title || ""}">
        </div>
        ${ENTITY_FIELDS.map(([key, label]) => `
          <div class="f">
            <label>${label}</label>
            <input data-ent="${key}" value="${ents[key] || ""}" placeholder="entity_id">
          </div>
        `).join("")}
      `;
      this.shadowRoot.querySelector("[data-title]")?.addEventListener("change", (ev) => {
        this._config = { ...this._config, title: ev.target.value };
        this._emit();
      });
      this.shadowRoot.querySelectorAll("[data-ent]").forEach((input) => {
        input.addEventListener("change", (ev) => {
          const entities = { ...(this._config.entities || {}) };
          const value = ev.target.value.trim();
          if (value) entities[ev.target.dataset.ent] = value;
          else delete entities[ev.target.dataset.ent];
          this._config = { ...this._config, entities };
          this._emit();
        });
      });
    }
  }

  if (!customElements.get(CARD_TAG)) customElements.define(CARD_TAG, BestwayHotTubCard);
  if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, BestwayHotTubCardEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: "Bestway Hot Tub",
      description: "Hot tub control panel for the Bestway ESPHome entities",
      preview: true,
    });
  }
})();
