/* ==========================================================================
   LABSPHERE — EXPERIMENT CONTROLS PANEL (CORE 3 EXPERIMENTS)
   Right sidebar component providing real-time interactive parameter sliders,
   rotary knobs, stopcock switches, lens selectors, and measurement triggers.
   ========================================================================== */

export class ControlPanelComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
  }

  render(experiment, threeEngine, extraState = {}) {
    if (!experiment) return;

    // Preserve active DOM while dragging sliders OR while titration NaOH is actively flowing
    // so the "Stop Flow" button is NEVER destroyed between mousedown and mouseup!
    const activeTag = document.activeElement ? document.activeElement.id : "";
    const sameExp = this._lastExpId === experiment.id;
    const isFlowUpdate = sameExp && experiment.id === "acid-base-titration" && extraState.isFlowing && this.container.querySelector("#btn-toggle-flow")?.dataset.flowing === "true";
    if (isFlowUpdate) {
      this.patchTitrationReadouts(extraState);
      return;
    }
    if (sameExp && (activeTag === "input-voltage" || activeTag === "input-resistance" || activeTag === "input-fine-focus")) {
      const vVal = this.container.querySelector("#val-voltage");
      const rVal = this.container.querySelector("#val-resistance");
      const fVal = this.container.querySelector("#val-fine-focus");
      const fHint = this.container.querySelector("#val-focus-hint");
      if (vVal) vVal.textContent = `${(extraState.voltage ?? 6.0).toFixed(1)} V`;
      if (rVal) rVal.textContent = `${extraState.resistance ?? 100} Ω`;
      if (fVal) fVal.textContent = `${((extraState.fineFocus ?? 0.15) * 100).toFixed(0)}%`;
      if (fHint) {
        const covered = !!extraState.slideCovered;
        const blur = extraState.blurRadius ?? 5.3;
        fHint.textContent = !covered
          ? "Place Glass Coverslip first for a clear image!"
          : blur < 2.0 ? "✓ Sharp tissue in focus!" : "Keep scrolling toward 50% to sharpen...";
        fHint.className = (!covered || blur >= 2.0) ? "text-[10px] font-mono text-amber-300" : "text-[10px] font-mono font-bold text-emerald-400";
      }
      return;
    }
    this._lastExpId = experiment.id;

    const readiness = extraState.apparatusReadiness || { isReady: true, placedCount: 0, total: 0, missingNames: [] };
    const isReady = !!readiness.isReady;

    const missingBannerHtml = !isReady ? `
      <div id="missing-apparatus-banner" class="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] leading-snug space-y-1">
        <div class="flex items-center justify-between font-bold">
          <span><i class="fa-solid fa-triangle-exclamation text-amber-600 mr-1.5"></i>Apparatus Missing</span>
          <span class="font-mono text-amber-700">${readiness.placedCount}/${readiness.total}</span>
        </div>
        <p class="text-[10px] text-amber-800">
          Place all required items on the 3D table to unlock this experiment.
        </p>
        ${readiness.missingNames && readiness.missingNames.length > 0 ? `
          <p class="text-[10px] font-mono text-amber-800">
            Missing: ${readiness.missingNames.join(", ")}
          </p>
        ` : ""}
      </div>
    ` : "";

    let html = `
      <div class="h-full w-full bg-slate-900/90 border-l-0 lg:border-l border-slate-800 flex flex-col justify-between p-3 sm:p-4 overflow-y-auto select-none">
        
        <div class="space-y-4">
          <!-- PANEL HEADER -->
          <div class="flex items-center justify-between pb-2 border-b border-slate-800">
            <div class="flex items-center space-x-2">
              <i class="fa-solid fa-sliders text-cyan-400 text-sm"></i>
              <h3 class="font-heading font-bold text-xs uppercase tracking-wider text-slate-300">
                APPARATUS CONTROLS
              </h3>
            </div>
            <span class="text-[10px] px-2 py-0.5 rounded font-mono font-bold ${isReady ? "bg-cyan-500/20 text-cyan-300" : "bg-amber-500/20 text-amber-300"}">
              ${isReady ? "Real-Time" : "Locked"}
            </span>
          </div>

          ${missingBannerHtml}

          <!-- DYNAMIC PARAMETERS BASED ON EXPERIMENT -->
          <div id="controls-gate-wrapper" class="space-y-4 ${isReady ? "" : "opacity-50 pointer-events-none"}" ${isReady ? "" : 'aria-disabled="true"'}>
            ${this.renderExperimentControls(experiment, threeEngine, extraState)}
          </div>
        </div>

        <!-- RECORD READING CTA BUTTON -->
        <div class="pt-3 border-t border-slate-800 space-y-2">
          <button id="btn-record-reading" ${isReady ? "" : "disabled"} class="w-full py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center space-x-2 ${isReady ? "bg-cyan-500 hover:bg-cyan-600 text-slate-950 shadow-sm cursor-pointer" : "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"}">
            <i class="fa-solid ${isReady ? "fa-pen-to-square" : "fa-lock"}"></i>
            <span>${isReady ? "RECORD OBSERVATION" : `PLACE ALL APPARATUS (${readiness.placedCount}/${readiness.total})`}</span>
          </button>
        </div>

      </div>
    `;

    this.container.innerHTML = html;
    if (!isReady) {
      const gate = this.container.querySelector("#controls-gate-wrapper");
      if (gate) {
        gate.querySelectorAll("input, button, select").forEach(el => {
          el.disabled = true;
        });
      }
    }
    this.attachEvents(experiment, threeEngine, extraState);
  }

  patchTitrationReadouts(extraState = {}) {
    const vAdded = extraState.vBaseAdded ?? 0.0;
    const hasIndicator = !!extraState.hasIndicator;
    const titRes = extraState.titrationResult || { pH: 1.0, intensityPct: 0, colorRgb: "rgba(226,232,240,0.5)", indicatorLabel: "Colorless (Acidic / Neutral, pH < 8.2)" };
    const phVal = titRes.pH ?? 1.0;
    const intensity = hasIndicator ? (titRes.intensityPct ?? 0) : 0;
    const unmixed = extraState.unmixedDrops ?? 0;

    const vEl = this.container.querySelector("#val-v-added");
    const phEl = this.container.querySelector("#val-ph");
    const indEl = this.container.querySelector("#val-indicator-text");
    const swatchEl = this.container.querySelector("#swatch-color-bar");
    const pctEl = this.container.querySelector("#val-color-pct");
    const swirlBadge = this.container.querySelector("#val-swirl-badge");

    if (vEl) vEl.textContent = `${vAdded.toFixed(2)} mL`;
    if (phEl) phEl.textContent = `pH ${phVal.toFixed(2)}`;
    if (swatchEl) {
      swatchEl.style.width = `${Math.max(4, intensity)}%`;
      swatchEl.style.background = hasIndicator && intensity > 0 ? titRes.colorRgb : "rgba(226,232,240,0.35)";
    }
    if (pctEl) pctEl.textContent = `${intensity}%`;
    if (swirlBadge) {
      swirlBadge.textContent = unmixed >= 2 ? "Swirl Needed!" : unmixed > 0 ? "Mix drops" : "Mixed ✓";
      swirlBadge.className = unmixed >= 2 ? "text-[10px] font-mono font-bold text-amber-300 animate-pulse" : "text-[10px] font-mono text-emerald-300";
    }
    if (indEl) {
      indEl.textContent = !hasIndicator
        ? "No indicator in flask yet — stays colorless at any pH!"
        : (titRes.indicatorLabel || (phVal < 8.2 ? "Colorless (Acidic / Neutral, pH < 8.2)" : phVal <= 10.0 ? "Faint Blush Pink (Endpoint!)" : "Deep Magenta (Over-titrated)"));
    }
  }

  renderExperimentControls(experiment, threeEngine, extraState) {
    const id = experiment.id;

    // 1. OHM'S LAW CONTROLS
    if (id === "ohms-law") {
      const voltage = extraState.voltage !== undefined ? extraState.voltage : 6.0;
      const resistance = extraState.resistance !== undefined ? extraState.resistance : 100;
      const isSwitchClosed = extraState.isSwitchClosed !== undefined ? extraState.isSwitchClosed : true;

      return `
        <!-- VOLTAGE POWER SUPPLY SLIDER -->
        <div class="space-y-1.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <div class="flex justify-between text-xs">
            <span class="text-slate-400 font-semibold">DC Voltage (V):</span>
            <span id="val-voltage" class="font-mono font-bold text-cyan-400">${voltage.toFixed(1)} V</span>
          </div>
          <input type="range" id="input-voltage" min="0" max="12" step="0.5" value="${voltage}" class="w-full accent-cyan-400 cursor-pointer" />
          <div class="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>0V</span><span>6V</span><span>12V</span>
          </div>
        </div>

        <!-- RESISTANCE CONTROL -->
        <div class="space-y-1.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <div class="flex justify-between text-xs">
            <span class="text-slate-400 font-semibold">Resistance (R):</span>
            <span id="val-resistance" class="font-mono font-bold text-amber-400">${resistance} Ω</span>
          </div>
          <input type="range" id="input-resistance" min="10" max="500" step="10" value="${resistance}" class="w-full accent-amber-400 cursor-pointer" />
          <div class="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>10Ω</span><span>250Ω</span><span>500Ω</span>
          </div>
        </div>

        <!-- KNIFE SWITCH TOGGLE -->
        <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
          <div class="space-y-0.5">
            <span class="text-xs font-semibold text-slate-200 block">Knife Switch</span>
            <span class="text-[10px] text-slate-400">${isSwitchClosed ? "Switch Closed" : "Switch Open"}</span>
          </div>
          <button id="btn-toggle-switch" class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${isSwitchClosed ? "bg-emerald-500 text-slate-950" : "bg-rose-500/20 text-rose-300 border border-rose-500/30"}">
            ${isSwitchClosed ? "POWER ON" : "POWER OFF"}
          </button>
        </div>
      `;
    }

    // 2. ACID-BASE TITRATION CONTROLS
    if (id === "acid-base-titration") {
      const vAdded = extraState.vBaseAdded ?? 0.0;
      const isFlowing = !!extraState.isFlowing;
      const hasIndicator = !!extraState.hasIndicator;
      const buretteFilled = !!extraState.buretteFilled;
      const flaskAligned = !!(threeEngine && threeEngine.getSceneObjects().some(o => o.equipmentId === "conical-flask" && o.isSnapped));
      const titRes = extraState.titrationResult || { pH: 1.0, indicatorLabel: "Colorless (Acidic / Neutral, pH < 8.2)" };
      const phVal = titRes.pH ?? 1.0;

      return `
        <!-- STEP PREPARATION: ADD INDICATOR & FILL BURETTE (OR DRAG 3D BOTTLES!) -->
        <div class="space-y-1.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <div class="flex items-center justify-between">
            <span class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Prepare Flask & Burette</span>
            <span class="text-[9px] font-mono ${flaskAligned ? "text-emerald-700 font-semibold" : "text-amber-700 font-semibold"}">${flaskAligned ? "Flask under nozzle ✓" : "Align flask"}</span>
          </div>
          <button id="btn-add-indicator" class="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${hasIndicator ? "bg-pink-500/20 text-pink-200 border border-pink-500/40" : "bg-slate-800 hover:bg-slate-700 text-pink-300 border border-pink-500/40"}">
            <span><i class="fa-solid fa-eye-dropper mr-1.5"></i>Add Phenolphthalein</span>
            <span>${hasIndicator ? "✓ Added" : "Click / Drag"}</span>
          </button>
          <button id="btn-fill-burette" class="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${buretteFilled ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40" : "bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40"}">
            <span><i class="fa-solid fa-fill-drip mr-1.5"></i>Fill Burette (50 mL NaOH)</span>
            <span>${buretteFilled ? "✓ Filled" : "Click / Drag"}</span>
          </button>
        </div>

        <!-- BURETTE STOPCOCK VALVE CONTROLLER -->
        <div class="space-y-2 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <div class="flex justify-between text-xs">
            <span class="text-slate-400 font-semibold">0.1 M NaOH Added:</span>
            <span id="val-v-added" class="font-mono font-bold text-cyan-400">${vAdded.toFixed(2)} mL</span>
          </div>

          <div class="grid grid-cols-2 gap-1.5 pt-1">
            <button id="btn-add-fine-drop" class="py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-200 font-bold text-[11px] border border-slate-700 transition-colors cursor-pointer">
              +0.1 mL Fine
            </button>
            <button id="btn-add-drop" class="py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-bold text-[11px] border border-cyan-500/40 transition-colors flex items-center justify-center space-x-1 cursor-pointer">
              <i class="fa-solid fa-droplet"></i>
              <span>+0.5 mL</span>
            </button>
          </div>

          <button id="btn-toggle-flow" data-flowing="${isFlowing ? "true" : "false"}" class="w-full py-2 rounded-lg font-bold text-xs transition-colors flex items-center justify-center space-x-1 cursor-pointer ${isFlowing ? "bg-rose-500 text-white" : "bg-emerald-500 text-slate-950"}">
            <i class="fa-solid ${isFlowing ? "fa-pause" : "fa-play"}"></i>
            <span>${isFlowing ? "Stop Flow" : "Flow NaOH"}</span>
          </button>

          <button id="btn-swirl-flask" class="w-full py-2 rounded-lg font-bold text-xs transition-all cursor-pointer flex items-center justify-between px-3 ${(extraState.unmixedDrops ?? 0) >= 2 ? "bg-amber-500/25 text-amber-200 border border-amber-400/60 ring-1 ring-amber-400/40" : "bg-slate-800 hover:bg-slate-700 text-pink-200 border border-slate-700"}">
            <span><i class="fa-solid fa-arrows-rotate mr-1.5"></i>Swirl / Shake Flask</span>
            <span id="val-swirl-badge" class="${(extraState.unmixedDrops ?? 0) >= 2 ? "text-[10px] font-mono font-bold text-amber-300 animate-pulse" : "text-[10px] font-mono text-emerald-300"}">
              ${(extraState.unmixedDrops ?? 0) >= 2 ? "Swirl Needed!" : (extraState.unmixedDrops ?? 0) > 0 ? "Mix drops" : "Mixed ✓"}
            </span>
          </button>
        </div>

        <!-- INDICATOR STATUS & LIVE COLOR INTENSITY BAR (DRIVEN BY EXACT pH) -->
        <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
          <div class="flex justify-between text-xs">
            <span class="font-semibold text-slate-300">Phenolphthalein State:</span>
            <span id="val-ph" class="font-mono font-bold text-pink-300">pH ${phVal.toFixed(2)}</span>
          </div>
          <div class="space-y-1">
            <div class="flex justify-between text-[10px] font-mono text-slate-400">
              <span>Color Depth (Excess OH⁻):</span>
              <span id="val-color-pct" class="text-pink-300 font-bold">${hasIndicator ? (titRes.intensityPct ?? 0) : 0}%</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div id="swatch-color-bar" class="h-full rounded-full transition-all duration-200" style="width: ${Math.max(4, hasIndicator ? (titRes.intensityPct ?? 0) : 0)}%; background: ${hasIndicator && (titRes.intensityPct ?? 0) > 0 ? (titRes.colorRgb || "#ec4899") : "rgba(226,232,240,0.35)"};"></div>
            </div>
            <div class="flex justify-between text-[9px] font-mono text-slate-500">
              <span>Clear</span><span>Blush</span><span>Magenta</span><span>Dark Fuchsia</span>
            </div>
          </div>
          <p id="val-indicator-text" class="text-[11px] ${hasIndicator ? "text-cyan-300" : "text-amber-300"} font-mono">
            ${!hasIndicator
              ? "No indicator in flask yet — stays colorless at any pH!"
              : (titRes.indicatorLabel || (phVal < 8.2 ? "Colorless (Acidic / Neutral, pH < 8.2)" : phVal <= 10.0 ? "Faint Pink (Endpoint Transition, pH 8.2–10.0)" : "Vibrant Magenta (Excess Base, pH > 10.0)"))}
          </p>
        </div>
      `;
    }

    // 3. CHICK EPITHELIAL CELLS CONTROLS
    if (["chick-cells", "stem-cell", "plant-cell-morphology"].includes(id)) {
      const mag = extraState.magnification ?? 10;
      const focus = extraState.fineFocus ?? 0.15;
      const slideStained = !!extraState.slideStained;
      const slideCovered = !!extraState.slideCovered;
      const blur = extraState.blurRadius ?? 5.3;
      const isSharp = slideCovered && extraState.focusAdjusted && blur < 2.0;

      return `
        <!-- SLIDE PREPARATION (OR DRAG 3D STAIN / COVERSLIP ONTO SLIDE!) -->
        <div class="space-y-1.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <span class="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Prepare Slide (or drag onto slide)</span>
          <button id="btn-stain-slide" class="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${slideStained ? "bg-blue-500/20 text-blue-200 border border-blue-500/40" : "bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/40"}">
            <span><i class="fa-solid fa-droplet mr-1.5"></i>Apply Methylene Blue</span>
            <span>${slideStained ? "✓ Stained" : "Click / Drag"}</span>
          </button>
          <button id="btn-add-coverslip" class="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${slideCovered ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40" : "bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40"}">
            <span><i class="fa-solid fa-layer-group mr-1.5"></i>Place Glass Coverslip</span>
            <span>${slideCovered ? "✓ Covered" : "Click / Drag"}</span>
          </button>
        </div>

        <!-- OBJECTIVE LENS SELECTOR -->
        <div class="space-y-2 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <span class="text-xs font-semibold text-slate-300 block">Objective Lens Turret:</span>
          <div class="grid grid-cols-3 gap-1.5">
            <button data-mag="4" class="btn-select-mag py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${mag === 4 ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-400"}">
              4x
            </button>
            <button data-mag="10" class="btn-select-mag py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${mag === 10 ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-400"}">
              10x
            </button>
            <button data-mag="40" class="btn-select-mag py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${mag === 40 ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-400"}">
              40x
            </button>
          </div>
        </div>

        <!-- FINE FOCUS KNOB SLIDER -->
        <div class="space-y-1.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <div class="flex justify-between text-xs">
            <span class="text-slate-400 font-semibold">Fine Focus Wheel:</span>
            <span id="val-fine-focus" class="font-mono font-bold text-emerald-400">${(focus * 100).toFixed(0)}%</span>
          </div>
          <input type="range" id="input-fine-focus" min="0" max="1" step="0.05" value="${focus}" class="w-full accent-emerald-400 cursor-pointer" />
          <div class="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>Blurred</span><span>Optimal (50%)</span><span>Blurred</span>
          </div>
          <p id="val-focus-hint" class="${isSharp ? "text-[10px] font-mono font-bold text-emerald-400" : "text-[10px] font-mono text-amber-300"}">
            ${!slideCovered
              ? "Place Glass Coverslip first for a clear image!"
              : isSharp ? "✓ Sharp tissue in focus!" : "Scroll the Fine Focus bar toward 50% to sharpen..."}
          </p>
        </div>
      `;
    }

    return '';
  }

  attachEvents(experiment, threeEngine, extraState) {
    const id = experiment.id;

    // Record Reading CTA Button
    const btnRecord = this.container.querySelector("#btn-record-reading");
    if (btnRecord && !btnRecord.disabled && this.callbacks.onRecordReading) {
      btnRecord.addEventListener("click", () => this.callbacks.onRecordReading());
    }

    // 1. Ohm's Law Events
    if (id === "ohms-law") {
      const vInput = this.container.querySelector("#input-voltage");
      const rInput = this.container.querySelector("#input-resistance");
      const btnSwitch = this.container.querySelector("#btn-toggle-switch");

      if (vInput) {
        vInput.addEventListener("input", (e) => {
          if (this.callbacks.onUpdateExtraState) {
            this.callbacks.onUpdateExtraState({ voltage: parseFloat(e.target.value) });
          }
        });
      }

      if (rInput) {
        rInput.addEventListener("input", (e) => {
          if (this.callbacks.onUpdateExtraState) {
            this.callbacks.onUpdateExtraState({ resistance: parseInt(e.target.value, 10) });
          }
        });
      }

      if (btnSwitch) {
        btnSwitch.addEventListener("click", () => {
          const current = extraState.isSwitchClosed !== false;
          if (this.callbacks.onUpdateExtraState) {
            this.callbacks.onUpdateExtraState({ isSwitchClosed: !current });
          }
        });
      }
    }

    // 2. Titration Events
    if (id === "acid-base-titration") {
      const btnInd = this.container.querySelector("#btn-add-indicator");
      const btnFill = this.container.querySelector("#btn-fill-burette");
      const btnFineDrop = this.container.querySelector("#btn-add-fine-drop");
      const btnDrop = this.container.querySelector("#btn-add-drop");
      const btnFlow = this.container.querySelector("#btn-toggle-flow");

      if (btnInd) {
        btnInd.addEventListener("click", () => {
          if (this.callbacks.onTriggerLabAction) this.callbacks.onTriggerLabAction("add-indicator");
        });
      }
      if (btnFill) {
        btnFill.addEventListener("click", () => {
          if (this.callbacks.onTriggerLabAction) this.callbacks.onTriggerLabAction("fill-burette");
        });
      }

      if (btnFineDrop) {
        btnFineDrop.addEventListener("click", () => {
          const vCurrent = extraState.vBaseAdded ?? 0;
          if (this.callbacks.onUpdateExtraState) {
            this.callbacks.onUpdateExtraState({ vBaseAdded: Math.min(50, +(vCurrent + 0.1).toFixed(2)) });
          }
        });
      }

      if (btnDrop) {
        btnDrop.addEventListener("click", () => {
          const vCurrent = extraState.vBaseAdded ?? 0;
          if (this.callbacks.onUpdateExtraState) {
            this.callbacks.onUpdateExtraState({ vBaseAdded: Math.min(50, +(vCurrent + 0.5).toFixed(2)) });
          }
        });
      }

      if (btnFlow) {
        btnFlow.addEventListener("click", () => {
          if (this.callbacks.onToggleTitrationFlow) {
            this.callbacks.onToggleTitrationFlow();
          }
        });
      }
      const btnSwirl = this.container.querySelector("#btn-swirl-flask");
      if (btnSwirl) {
        btnSwirl.addEventListener("click", () => {
          if (this.callbacks.onTriggerLabAction) {
            this.callbacks.onTriggerLabAction("swirl-flask");
          }
        });
      }
    }

    // 3. Microscope Events
    if (["chick-cells", "stem-cell", "plant-cell-morphology"].includes(id)) {
      const btnStain = this.container.querySelector("#btn-stain-slide");
      const btnCover = this.container.querySelector("#btn-add-coverslip");
      const magBtns = this.container.querySelectorAll(".btn-select-mag");
      const fInput = this.container.querySelector("#input-fine-focus");

      if (btnStain) {
        btnStain.addEventListener("click", () => {
          if (this.callbacks.onTriggerLabAction) this.callbacks.onTriggerLabAction("stain-slide");
        });
      }
      if (btnCover) {
        btnCover.addEventListener("click", () => {
          if (this.callbacks.onTriggerLabAction) this.callbacks.onTriggerLabAction("add-coverslip");
        });
      }

      magBtns.forEach(btn => {
        btn.addEventListener("click", () => {
          const mag = parseInt(btn.getAttribute("data-mag"), 10);
          if (this.callbacks.onUpdateExtraState) {
            this.callbacks.onUpdateExtraState({ magnification: mag });
          }
        });
      });

      if (fInput) {
        fInput.addEventListener("input", (e) => {
          if (this.callbacks.onUpdateExtraState) {
            this.callbacks.onUpdateExtraState({ fineFocus: parseFloat(e.target.value) });
          }
        });
      }
    }
  }
}
