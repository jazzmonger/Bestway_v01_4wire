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
 *     wifi_rssi: sensor.example_wifi_rssi
 *     wifi_signal: sensor.example_wifi_signal
 */
(() => {
  const CARD_TAG = "bestway-hot-tub-card";
  const EDITOR_TAG = "bestway-hot-tub-card-editor";
  const ARC_START = 135;
  const ARC_SWEEP = 270;
  const PENDING_MS = 4000;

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
    ["wifi_rssi", "Wi-Fi RSSI sensor"],
    ["wifi_signal", "Wi-Fi signal percent sensor"],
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
    .wifi {
      margin: -2px 0 10px;
      color: #9fd8de;
      font-size: 12px;
      letter-spacing: 0.06em;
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
    .missing, .offline { color: #f3d48a; font-size: 12px; margin-top: 8px; }
    .offline { letter-spacing: 0.04em; }
    button {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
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

  function isLiveState(st) {
    return !!st && st.state !== "unavailable" && st.state !== "unknown" && st.state !== "";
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
      this._pressing = false;
      this._hassDirty = false;
      this._draftSet = undefined;
      this._pending = {};
      this._pendingAt = {};
      this._domReady = false;
      this._onShadowClick = (ev) => this._handleClick(ev);
      this._onPointerDown = () => {
        this._pressing = true;
      };
      this._onPointerUp = () => {
        this._pressing = false;
        if (this._hassDirty && !this._dragging) {
          this._hassDirty = false;
          this._update();
        }
      };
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

    connectedCallback() {
      if (this._listenersBound) return;
      this._listenersBound = true;
      this.shadowRoot.addEventListener("click", this._onShadowClick);
      this.shadowRoot.addEventListener("pointerdown", this._onPointerDown);
      window.addEventListener("pointerup", this._onPointerUp);
      window.addEventListener("pointercancel", this._onPointerUp);
    }

    disconnectedCallback() {
      if (!this._listenersBound) return;
      this._listenersBound = false;
      this.shadowRoot.removeEventListener("click", this._onShadowClick);
      this.shadowRoot.removeEventListener("pointerdown", this._onPointerDown);
      window.removeEventListener("pointerup", this._onPointerUp);
      window.removeEventListener("pointercancel", this._onPointerUp);
    }

    setConfig(config) {
      if (!config) throw new Error("Invalid configuration");
      this._config = {
        title: "Bestway Hot Tub",
        ...config,
        entities: { ...(config.entities || {}) },
      };
      this._domReady = false;
      this._ensureDom();
      this._update();
    }

    set hass(hass) {
      this._hass = hass;
      this._clearSettledPending();
      if (this._dragging || this._pressing) {
        this._hassDirty = true;
        return;
      }
      if (this._pending.tset === undefined) this._draftSet = undefined;
      this._update();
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

    _connected() {
      if (!this._hass) return false;
      const keys = ["power", "heat", "filter", "locked", "tset_number", "tunit_select", "bubbles_select"];
      const ids = keys.map((key) => this._eid(key)).filter(Boolean);
      if (!ids.length) return false;
      return ids.every((entityId) => isLiveState(stateOf(this._hass, entityId)));
    }

    _call(domain, service, key, data = {}) {
      const entityId = this._eid(key);
      if (!this._hass || !entityId || !this._connected()) return;
      if (!isLiveState(stateOf(this._hass, entityId))) return;
      this._hass.callService(domain, service, { entity_id: entityId, ...data });
    }

    _setPending(key, value) {
      this._pending[key] = value;
      this._pendingAt[key] = Date.now();
    }

    _pendingOn(key) {
      if (this._pending[key] !== undefined) return this._pending[key];
      return isOn(this._hass, this._eid(key));
    }

    _clearSettledPending() {
      if (!this._hass) return;
      const now = Date.now();
      for (const key of ["power", "heat", "filter", "locked"]) {
        if (this._pending[key] === undefined) continue;
        if (isOn(this._hass, this._eid(key)) === this._pending[key]
            || (now - (this._pendingAt[key] || 0)) > PENDING_MS) {
          delete this._pending[key];
          delete this._pendingAt[key];
        }
      }
      if (this._pending.bubbles !== undefined) {
        const live = stateOf(this._hass, this._eid("bubbles_select"))?.state;
        if (live === this._pending.bubbles
            || (now - (this._pendingAt.bubbles || 0)) > PENDING_MS) {
          delete this._pending.bubbles;
          delete this._pendingAt.bubbles;
        }
      }
      if (this._pending.unit !== undefined) {
        const live = stateOf(this._hass, this._eid("tunit_select"))?.state
          || stateOf(this._hass, this._eid("tunit"))?.state;
        if (live === this._pending.unit
            || (now - (this._pendingAt.unit || 0)) > PENDING_MS) {
          delete this._pending.unit;
          delete this._pendingAt.unit;
        }
      }
      if (this._pending.tset !== undefined) {
        const live = numState(this._hass, this._eid("tset_number")) ?? numState(this._hass, this._eid("tset"));
        if ((live !== undefined && Math.round(live) === Math.round(this._pending.tset))
            || (now - (this._pendingAt.tset || 0)) > PENDING_MS) {
          delete this._pending.tset;
          delete this._pendingAt.tset;
        }
      }
    }

    _toggle(key) {
      const entityId = this._eid(key);
      if (!entityId || !this._connected()) return;
      const next = !this._pendingOn(key);
      this._setPending(key, next);
      this._update();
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
      if (!this._connected()) return;
      this._draftSet = value;
      this._setPending("tset", value);
      this._paintDial(value);
      this._call("number", "set_value", "tset_number", { value });
    }

    _paintDial(value) {
      const svg = this.shadowRoot?.querySelector(".dial");
      if (!svg) return;
      const { min, max } = this._tsetMeta();
      const unit = this._pending.unit || stateOf(this._hass, this._eid("tunit_select"))?.state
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
      svg.setAttribute("aria-valuemin", String(min));
      svg.setAttribute("aria-valuemax", String(max));
      svg.setAttribute("aria-valuenow", value === undefined ? "" : String(Math.round(value)));
    }

    _bindDial() {
      const svg = this.shadowRoot?.querySelector(".dial");
      if (!svg || svg.dataset.bound === "1") return;
      svg.dataset.bound = "1";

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
        if (this._hassDirty) {
          this._hassDirty = false;
          this._update();
        }
      };

      svg.addEventListener("pointerdown", (ev) => {
        if (svg.classList.contains("disabled") || !this._connected()) return;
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

    _handleClick(ev) {
      const btn = ev.target.closest("button");
      if (!btn || btn.disabled || !this._connected()) return;
      if (btn.dataset.act === "lock") this._toggle("locked");
      else if (btn.dataset.act === "power") this._toggle("power");
      else if (btn.dataset.act === "heat") this._toggle("heat");
      else if (btn.dataset.act === "filter") this._toggle("filter");
      else if (btn.dataset.bubbles) {
        this._setPending("bubbles", btn.dataset.bubbles);
        this._update();
        this._call("select", "select_option", "bubbles_select", { option: btn.dataset.bubbles });
      } else if (btn.dataset.unit) {
        this._setPending("unit", btn.dataset.unit);
        this._update();
        this._call("select", "select_option", "tunit_select", { option: btn.dataset.unit });
      }
    }

    _ensureDom() {
      if (!this.shadowRoot || this._domReady) return;
      const ents = this._config.entities || {};
      const meta = this._tsetMeta();
      const [minX, minY] = polar(100, 108, 90, ARC_START);
      const [maxX, maxY] = polar(100, 108, 90, ARC_START + ARC_SWEEP);

      this.shadowRoot.innerHTML = `
        <style>${STYLE}</style>
        <ha-card>
          <div class="wrap">
            <div class="top">
              <div class="title"></div>
              <button class="lock" data-act="lock">Unlocked</button>
            </div>
            <div class="wifi" hidden>Wi-Fi --</div>
            <div class="pool">
              <div class="now-label">Water</div>
              <div class="now">--<small>°F</small></div>
              <div class="dial-wrap">
                <svg class="dial" viewBox="0 0 200 200" role="slider"
                     aria-label="Set temperature" aria-valuemin="${meta.min}" aria-valuemax="${meta.max}"
                     aria-valuenow="">
                  <path class="track" d="${arcPath(100, 108, 72, ARC_START, ARC_START + ARC_SWEEP)}"></path>
                  <path class="fill" d="${arcPath(100, 108, 72, ARC_START, ARC_START + 0.1)}"></path>
                  <circle class="knob" cx="100" cy="180" r="9"></circle>
                  <text class="set-label" x="100" y="92" text-anchor="middle">SET</text>
                  <text class="set-val" x="100" y="124" text-anchor="middle">--°F</text>
                  <text class="ends min-end" x="${minX}" y="${minY + 4}" text-anchor="middle">${Math.round(meta.min)}</text>
                  <text class="ends max-end" x="${maxX}" y="${maxY + 4}" text-anchor="middle">${Math.round(meta.max)}</text>
                </svg>
              </div>
            </div>
            <div class="toggles">
              <button class="toggle" data-act="power">Power</button>
              <button class="toggle" data-act="heat">Heat</button>
              <button class="toggle" data-act="filter">Filter</button>
            </div>
            <div class="section">
              <div class="muted">Bubbles</div>
              <div class="pills">
                <button class="pill" data-bubbles="Off">Off</button>
                <button class="pill" data-bubbles="Low">Low</button>
                <button class="pill" data-bubbles="High">High</button>
              </div>
            </div>
            <div class="unit-row">
              <div class="muted">Unit</div>
              <div class="seg" role="group" aria-label="Temperature unit">
                <button data-unit="Fahrenheit">F</button>
                <button data-unit="Celsius">C</button>
              </div>
            </div>
            <div class="offline" hidden>ESPHome disconnected</div>
            <div class="missing" hidden></div>
          </div>
        </ha-card>
      `;
      this._domReady = true;
      this._bindDial();
      this.shadowRoot.querySelector("[data-act=lock]").disabled = !ents.locked;
      this.shadowRoot.querySelector("[data-act=power]").disabled = !ents.power;
      this.shadowRoot.querySelector("[data-act=heat]").disabled = !ents.heat;
      this.shadowRoot.querySelector("[data-act=filter]").disabled = !ents.filter;
      this.shadowRoot.querySelectorAll("[data-bubbles]").forEach((btn) => {
        btn.disabled = !ents.bubbles_select;
      });
      this.shadowRoot.querySelectorAll("[data-unit]").forEach((btn) => {
        btn.disabled = !ents.tunit_select;
      });
    }

    _update() {
      if (!this.shadowRoot) return;
      this._ensureDom();
      const hass = this._hass;
      const ents = this._config.entities || {};
      const connected = this._connected();
      if (!connected) {
        this._pending = {};
        this._pendingAt = {};
        this._draftSet = undefined;
      }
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
        if (key === "wifi_rssi" || key === "wifi_signal") return false;
        return !ents[key];
      }).map(([, label]) => label);

      const title = this.shadowRoot.querySelector(".title");
      if (title) title.textContent = this._config.title || "Bestway Hot Tub";

      const wifiEl = this.shadowRoot.querySelector(".wifi");
      if (wifiEl) {
        const showWifi = !!(ents.wifi_rssi || ents.wifi_signal);
        wifiEl.hidden = !showWifi;
        if (showWifi) {
          const rssi = numState(hass, ents.wifi_rssi);
          const pct = numState(hass, ents.wifi_signal);
          const rssiText = rssi === undefined ? "-- dBm" : `${Math.round(rssi)} dBm`;
          const pctText = pct === undefined ? "--%" : `${Math.round(pct)}%`;
          wifiEl.textContent = `Wi-Fi ${rssiText} · ${pctText}`;
        }
      }

      const lockBtn = this.shadowRoot.querySelector("[data-act=lock]");
      if (lockBtn) {
        lockBtn.classList.toggle("on", locked);
        lockBtn.textContent = locked ? "Locked" : "Unlocked";
        lockBtn.disabled = !ents.locked || !connected;
      }

      const now = this.shadowRoot.querySelector(".now");
      if (now) now.innerHTML = `${tnow === undefined ? "--" : Math.round(tnow)}<small>${unitLabel}</small>`;

      const svg = this.shadowRoot.querySelector(".dial");
      if (svg) svg.classList.toggle("disabled", !ents.tset_number || !connected);
      this._paintDial(tset);
      const minEnd = this.shadowRoot.querySelector(".min-end");
      const maxEnd = this.shadowRoot.querySelector(".max-end");
      if (minEnd) minEnd.textContent = String(Math.round(meta.min));
      if (maxEnd) maxEnd.textContent = String(Math.round(meta.max));

      for (const key of ["power", "heat", "filter"]) {
        const btn = this.shadowRoot.querySelector(`[data-act=${key}]`);
        if (!btn) continue;
        btn.classList.toggle("on", connected && this._pendingOn(key));
        btn.disabled = !ents[key] || !connected;
      }
      this.shadowRoot.querySelectorAll("[data-bubbles]").forEach((btn) => {
        btn.classList.toggle("on", connected && bubbles === btn.dataset.bubbles);
        btn.disabled = !ents.bubbles_select || !connected;
      });
      this.shadowRoot.querySelectorAll("[data-unit]").forEach((btn) => {
        btn.classList.toggle("on", connected && unit === btn.dataset.unit);
        btn.disabled = !ents.tunit_select || !connected;
      });

      const offlineEl = this.shadowRoot.querySelector(".offline");
      if (offlineEl) offlineEl.hidden = connected || !hass;

      const missingEl = this.shadowRoot.querySelector(".missing");
      if (missingEl) {
        missingEl.hidden = missing.length === 0;
        missingEl.textContent = missing.length ? `Set entity IDs for: ${missing.join(", ")}` : "";
      }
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
