/* HA Van Bubble Level Card — Lovelace custom card v1.0.0 */
class HAVanBubbleLevelCard extends HTMLElement {
  setConfig(config) {
    if (!config || typeof config !== "object") {
      throw new Error("A card configuration is required.");
    }

    const scale = Number(config.scale_degrees ?? 5);
    if (!Number.isFinite(scale) || scale < 1 || scale > 20) {
      throw new Error("scale_degrees must be between 1 and 20.");
    }

    const pitchDefaultRaw = Number(config.pitch_tolerance_default ?? 1.0);
    const rollDefaultRaw = Number(config.roll_tolerance_default ?? 1.0);
    const pitchDefault = Number.isFinite(pitchDefaultRaw) ? Math.min(10, Math.max(0.1, pitchDefaultRaw)) : 1.0;
    const rollDefault = Number.isFinite(rollDefaultRaw) ? Math.min(10, Math.max(0.1, rollDefaultRaw)) : 1.0;

    this._config = {
      title: config.title || "Van Bubble Level",
      pitch_entity: config.pitch_entity || "sensor.ha_van_level_and_motion_van_pitch",
      roll_entity: config.roll_entity || "sensor.ha_van_level_and_motion_van_roll",
      level_status_entity: config.level_status_entity || "sensor.ha_van_level_and_motion_van_level_status",
      pitch_tolerance_entity: config.pitch_tolerance_entity || "number.ha_van_level_and_motion_pitch_level_tolerance",
      roll_tolerance_entity: config.roll_tolerance_entity || "number.ha_van_level_and_motion_roll_level_tolerance",
      pitch_tolerance_default: pitchDefault,
      roll_tolerance_default: rollDefault,
      scale_degrees: scale,
      show_values: config.show_values !== false,
      show_status: config.show_status !== false,
      invert_pitch: config.invert_pitch === true,
      invert_roll: config.invert_roll === true,
    };

    this._renderStatic();
    this._updateDisplay();
  }

  set hass(hass) {
    this._hass = hass;
    this._updateDisplay();
  }

  getCardSize() {
    return this._config?.show_values === false ? 5 : 6;
  }

  _entity(entityId) {
    return this._hass?.states?.[entityId] || null;
  }

  _number(entityId, fallback = null) {
    const entity = this._entity(entityId);
    if (!entity) return fallback;
    const raw = entity.state;
    if (raw === "unknown" || raw === "unavailable" || raw === "none") return fallback;
    const value = Number(raw);
    return Number.isFinite(value) ? value : fallback;
  }

  _formatAngle(value) {
    if (!Number.isFinite(value)) return "—";
    const sign = value > 0 ? "+" : "";
    return `${sign}${value.toFixed(1)}°`;
  }

  _escape(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  _makeDialSvg() {
    const cx = 160;
    const cy = 160;
    const radius = 112;
    const scale = this._config.scale_degrees;
    const rings = [];
    const ringCount = Math.min(10, Math.max(2, Math.ceil(scale)));

    for (let degree = 1; degree <= ringCount; degree += 1) {
      const r = radius * degree / ringCount;
      rings.push(
        `<circle class="degree-ring ${degree === ringCount ? "outer-degree-ring" : ""}" cx="${cx}" cy="${cy}" r="${r.toFixed(2)}" />`
      );
      // Ring labels are radial tilt offsets, not compass headings.
      if (degree < ringCount || Number.isInteger(scale)) {
        const labelValue = scale * degree / ringCount;
        rings.push(
          `<text class="ring-label" x="${cx + 5}" y="${(cy - r + 3).toFixed(2)}">${labelValue.toFixed(labelValue % 1 ? 1 : 0)}°</text>`
        );
      }
    }

    const ticks = [];
    for (let deg = 0; deg < 360; deg += 10) {
      const angle = (deg - 90) * Math.PI / 180;
      const major = deg % 30 === 0;
      const r1 = major ? 121 : 125;
      const r2 = 132;
      const x1 = cx + Math.cos(angle) * r1;
      const y1 = cy + Math.sin(angle) * r1;
      const x2 = cx + Math.cos(angle) * r2;
      const y2 = cy + Math.sin(angle) * r2;
      ticks.push(
        `<line class="dial-tick ${major ? "major" : ""}" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" />`
      );
    }

    return `
      <svg class="dial-svg" viewBox="0 0 320 320" role="img" aria-label="Circular pitch and roll level indicator">
        <circle class="dial-face" cx="${cx}" cy="${cy}" r="${radius}" />
        ${rings.join("")}
        <line class="axis-line" x1="${cx}" y1="${cy - radius}" x2="${cx}" y2="${cy + radius}" />
        <line class="axis-line" x1="${cx - radius}" y1="${cy}" x2="${cx + radius}" y2="${cy}" />
        <circle class="centre-mark" cx="${cx}" cy="${cy}" r="3" />
        <ellipse id="tolerance-zone" class="tolerance-zone" cx="${cx}" cy="${cy}" rx="22.4" ry="22.4" />
        ${ticks.join("")}
        <text class="direction-label" x="160" y="20" text-anchor="middle">FRONT</text>
        <text class="direction-label" x="304" y="164" text-anchor="end">RIGHT</text>
        <text class="direction-label" x="160" y="310" text-anchor="middle">REAR</text>
        <text class="direction-label" x="16" y="164" text-anchor="start">LEFT</text>
        <text class="zero-label" x="170" y="175">0°</text>
      </svg>
      <div id="bubble" class="bubble waiting" aria-hidden="true"></div>
    `;
  }

  _renderStatic() {
    const root = this.shadowRoot || this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host { display: block; }
        ha-card {
          display: block;
          overflow: hidden;
          padding: 16px;
          color: var(--primary-text-color);
          background: var(--ha-card-background, var(--card-background-color, white));
          border-radius: var(--ha-card-border-radius, 12px);
          box-shadow: var(--ha-card-box-shadow, none);
        }
        .header { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px; }
        .title { font-size: var(--ha-font-size-xl, 20px); font-weight: 500; line-height:1.25; }
        .status { font-size:12px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; padding:6px 10px; border-radius:999px; background:var(--secondary-background-color); color:var(--secondary-text-color); white-space:nowrap; }
        .status.level { color:var(--success-color, #279b58); background:color-mix(in srgb, var(--success-color, #279b58) 13%, transparent); }
        .status.not-level { color:var(--error-color, #d94b4b); background:color-mix(in srgb, var(--error-color, #d94b4b) 13%, transparent); }
        .status.unstable { color:var(--warning-color, #d49a24); background:color-mix(in srgb, var(--warning-color, #d49a24) 16%, transparent); }
        .dial-wrap { position:relative; width:min(100%, 390px); aspect-ratio:1; margin:0 auto; }
        .dial-svg { display:block; width:100%; height:100%; overflow:visible; }
        .dial-face { fill:var(--secondary-background-color, #f4f4f4); stroke:var(--divider-color, #777); stroke-width:1.4; }
        .degree-ring { fill:none; stroke:var(--divider-color, #888); stroke-width:1; opacity:.62; }
        .outer-degree-ring { stroke-width:1.6; opacity:.9; }
        .ring-label { font-size:9px; fill:var(--secondary-text-color); opacity:.85; }
        .axis-line { stroke:var(--divider-color, #888); stroke-width:1; stroke-dasharray:3 4; opacity:.75; }
        .centre-mark { fill:var(--primary-text-color); opacity:.65; }
        .tolerance-zone { fill:color-mix(in srgb, var(--success-color, #279b58) 9%, transparent); stroke:var(--success-color, #279b58); stroke-width:2; stroke-dasharray:5 4; }
        .dial-tick { stroke:var(--secondary-text-color); stroke-width:1; opacity:.6; }
        .dial-tick.major { stroke-width:1.8; opacity:.9; }
        .direction-label { font-size:9px; font-weight:700; letter-spacing:.08em; fill:var(--secondary-text-color); }
        .zero-label { font-size:9px; font-weight:600; fill:var(--secondary-text-color); }
        .bubble { position:absolute; left:50%; top:50%; width:25px; height:25px; margin:-12.5px 0 0 -12.5px; border-radius:50%; box-sizing:border-box; border:2px solid rgba(255,255,255,.95); background:var(--warning-color, #d49a24); box-shadow:0 2px 9px rgba(0,0,0,.35), inset 0 1px 3px rgba(255,255,255,.65); transform:translate(0,0); transition:transform 360ms cubic-bezier(.2,.75,.25,1), background-color 180ms ease, box-shadow 180ms ease; pointer-events:none; }
        .bubble.level { background:var(--success-color, #279b58); box-shadow:0 2px 10px rgba(0,0,0,.3), 0 0 13px color-mix(in srgb, var(--success-color, #279b58) 58%, transparent), inset 0 1px 3px rgba(255,255,255,.7); }
        .bubble.not-level { background:var(--error-color, #d94b4b); box-shadow:0 2px 10px rgba(0,0,0,.3), 0 0 13px color-mix(in srgb, var(--error-color, #d94b4b) 58%, transparent), inset 0 1px 3px rgba(255,255,255,.7); }
        .bubble.unstable { background:var(--warning-color, #d49a24); }
        .bubble.waiting { background:var(--disabled-text-color, #999); opacity:.6; }
        .values { display:flex; justify-content:center; flex-wrap:wrap; gap:10px 24px; padding:4px 0 0; }
        .value { text-align:center; min-width:92px; }
        .value-label { display:block; font-size:11px; letter-spacing:.06em; color:var(--secondary-text-color); text-transform:uppercase; }
        .value-number { display:block; margin-top:2px; font-size:20px; font-weight:600; font-variant-numeric:tabular-nums; }
        .meta { text-align:center; color:var(--secondary-text-color); font-size:11px; padding-top:8px; }
        .error { text-align:center; color:var(--secondary-text-color); font-size:13px; padding:8px 0 2px; }
        @media (prefers-reduced-motion: reduce) { .bubble { transition:none; } }
      </style>
      <ha-card>
        <div class="header">
          <div class="title" id="title"></div>
          <div class="status unstable" id="status">Waiting for sensor</div>
        </div>
        <div class="dial-wrap">
          ${this._makeDialSvg()}
        </div>
        <div class="values" id="values">
          <div class="value"><span class="value-label">Pitch</span><span class="value-number" id="pitch-value">—</span></div>
          <div class="value"><span class="value-label">Roll</span><span class="value-number" id="roll-value">—</span></div>
        </div>
        <div class="meta" id="meta"></div>
        <div class="error" id="error" hidden></div>
      </ha-card>
    `;
    root.getElementById("title").textContent = this._config.title;
    root.getElementById("values").hidden = !this._config.show_values;
    root.getElementById("status").hidden = !this._config.show_status;
  }

  _classify(pitch, roll, pitchTolerance, rollTolerance) {
    if (pitch === null || roll === null) return "waiting";
    const statusEntity = this._entity(this._config.level_status_entity);
    const raw = String(statusEntity?.state || "").trim().toLowerCase();
    if (raw === "level") return "level";
    if (raw === "not level" || raw === "not_level" || raw === "not-level") return "not-level";
    if (["unstable", "stabilising", "stabilizing", "not calibrated", "calibrating - keep the van still"].includes(raw)) return "unstable";

    if (pitch === null || roll === null) return "waiting";
    return Math.abs(pitch) <= pitchTolerance && Math.abs(roll) <= rollTolerance
      ? "level"
      : "not-level";
  }

  _updateDisplay() {
    if (!this._config || !this.shadowRoot) return;

    const pitchRaw = this._number(this._config.pitch_entity);
    const rollRaw = this._number(this._config.roll_entity);
    const pitch = pitchRaw === null ? null : pitchRaw * (this._config.invert_pitch ? -1 : 1);
    const roll = rollRaw === null ? null : rollRaw * (this._config.invert_roll ? -1 : 1);

    const pitchTolerance = Math.max(0.1, this._number(this._config.pitch_tolerance_entity, this._config.pitch_tolerance_default));
    const rollTolerance = Math.max(0.1, this._number(this._config.roll_tolerance_entity, this._config.roll_tolerance_default));
    const state = this._classify(pitch, roll, pitchTolerance, rollTolerance);

    const status = this.shadowRoot.getElementById("status");
    status.className = `status ${state}`;
    status.textContent = {
      level: "LEVEL",
      "not-level": "NOT LEVEL",
      unstable: "UNSTABLE",
      waiting: "WAITING FOR SENSOR",
    }[state];

    const bubble = this.shadowRoot.getElementById("bubble");
    bubble.className = `bubble ${state}`;

    const pitchText = this.shadowRoot.getElementById("pitch-value");
    const rollText = this.shadowRoot.getElementById("roll-value");
    pitchText.textContent = pitch === null ? "—" : this._formatAngle(pitch);
    rollText.textContent = roll === null ? "—" : this._formatAngle(roll);

    const scale = this._config.scale_degrees;
    const radius = 112;
    const maxOffset = radius - 16;

    // Match the levelling/ramp card sign convention:
    // positive pitch = front axle higher; positive roll = left side higher.
    // A spirit-level bubble drifts towards the high side, so positive roll
    // moves left and positive pitch moves towards the front (up).
    let x = roll === null ? 0 : (-roll / scale) * maxOffset;
    let y = pitch === null ? 0 : (-pitch / scale) * maxOffset;
    const distance = Math.hypot(x, y);
    if (distance > maxOffset) {
      const factor = maxOffset / distance;
      x *= factor;
      y *= factor;
    }
    bubble.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    bubble.style.opacity = pitch === null || roll === null ? "0.45" : "1";
    bubble.title = pitch === null || roll === null
      ? "Pitch or roll data unavailable"
      : `Pitch ${this._formatAngle(pitch)}, Roll ${this._formatAngle(roll)}`;

    // Separate pitch/roll tolerances produce an ellipse. When equal, this
    // naturally renders as a circle, accurately representing both limits.
    const tolerance = this.shadowRoot.getElementById("tolerance-zone");
    const rx = Math.min(maxOffset, (rollTolerance / scale) * maxOffset);
    const ry = Math.min(maxOffset, (pitchTolerance / scale) * maxOffset);
    tolerance.setAttribute("rx", Math.max(3, rx).toFixed(2));
    tolerance.setAttribute("ry", Math.max(3, ry).toFixed(2));

    const meta = this.shadowRoot.getElementById("meta");
    meta.textContent = `Tolerance: pitch ±${pitchTolerance.toFixed(1)}° · roll ±${rollTolerance.toFixed(1)}° · scale ±${scale.toFixed(1)}°`;

    const error = this.shadowRoot.getElementById("error");
    const statusExists = !!this._entity(this._config.level_status_entity);
    const axesMissing = pitch === null || roll === null;
    error.hidden = !(axesMissing || (!statusExists && (this._number(this._config.pitch_tolerance_entity) === null || this._number(this._config.roll_tolerance_entity) === null)));
    error.textContent = axesMissing
      ? "Pitch or roll sensor is unavailable."
      : "Level status unavailable; using pitch and roll tolerances to determine bubble colour.";
  }
}

if (!customElements.get("ha-van-bubble-level-card")) {
  customElements.define("ha-van-bubble-level-card", HAVanBubbleLevelCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "ha-van-bubble-level-card",
  name: "HA Van Bubble Level",
  description: "Top-down bubble indicator combining van pitch and roll with live level tolerances.",
  preview: true,
});
