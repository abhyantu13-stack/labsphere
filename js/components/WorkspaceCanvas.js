/* ==========================================================================
   LABSPHERE — CENTRAL 3D WEBGL WORKSPACE CANVAS COMPONENT
   Keeps #three-webgl-canvas-container permanently mounted in the DOM!
   Updates ONLY #workspace-hud-overlay on state changes so the Three.js WebGL
   canvas is NEVER wiped or detached during drops, selection, or HUD updates.
   ========================================================================== */

export class WorkspaceCanvasComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
    this.threeEngine = null;
    this.isShellMounted = false;
    this.isMicroscopeOpen = true;
  }

  ensureShell() {
    if (this.isShellMounted && this.container.querySelector("#three-webgl-canvas-container")) {
      return;
    }

    this.container.innerHTML = `
      <div id="workspace-grid-container" class="h-full w-full relative overflow-hidden select-none bg-slate-950">
        <!-- PERMANENT THREE.JS WEBGL CANVAS CONTAINER (NEVER OVERWRITTEN) -->
        <div id="three-webgl-canvas-container" class="absolute inset-0 w-full h-full z-0"></div>

        <!-- DYNAMIC HUD OVERLAY LAYER (POINTER-EVENTS-NONE BY DEFAULT) -->
        <div id="workspace-hud-overlay" class="absolute inset-0 z-10 pointer-events-none"></div>
      </div>
    `;

    this.isShellMounted = true;
  }

  getThreeContainer() {
    this.ensureShell();
    return this.container.querySelector("#three-webgl-canvas-container");
  }

  render(experiment, threeEngine, physicsResult, extraState = {}) {
    if (!experiment) return;
    this.ensureShell();
    this.threeEngine = threeEngine;

    const hudEl = this.container.querySelector("#workspace-hud-overlay");
    if (!hudEl) return;

    const sceneObjects = threeEngine ? threeEngine.getSceneObjects() : [];
    const selectedObj = threeEngine ? threeEngine.selectedObject : null;

    const isOhms = experiment.id === "ohms-law";
    const readiness = extraState.apparatusReadiness || { isReady: true, placedCount: 0, total: 0, missingNames: [] };
    const isAllReady = !!readiness.isReady;
    const hasBatAndRes = isOhms &&
      sceneObjects.some(o => o.equipmentId === "battery") &&
      sceneObjects.some(o => o.equipmentId === "resistor");
    const hasAnyTerminals = isOhms && sceneObjects.some(o => o.meshGroup && o.meshGroup.userData && o.meshGroup.userData.terminals);
    const wireMode = threeEngine ? !!threeEngine.wireMode : false;
    const wireCount = threeEngine && threeEngine.manualWires ? threeEngine.manualWires.length : 0;
    const circuitStatus = threeEngine ? threeEngine.circuitStatus : null;
    const wiringFeedback = threeEngine ? threeEngine.lastWiringFeedback : null;
    const feedbackColors = {
      success: "bg-emerald-50 border-emerald-300 text-emerald-900",
      warning: "bg-amber-50 border-amber-300 text-amber-900",
      error: "bg-rose-50 border-rose-300 text-rose-900",
      info: "bg-white/95 border-slate-300 text-slate-200"
    };

    const isMicro = experiment.id === "chick-cells";
    const hasMicroscope = sceneObjects.some(o => o.equipmentId === "microscope");
    const hasMountedSlide = sceneObjects.some(o => o.equipmentId === "slide-chick" && o.isSnapped);

    hudEl.innerHTML = `
      <!-- TOP BAR: 3D CAMERA CONTROLS + SELECTED OBJECT HUD (horizontal scroll on phones, never stacks!) -->
      <div class="absolute top-0 left-0 right-0 p-1.5 sm:p-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-start justify-between gap-1.5 sm:gap-3">
        <!-- TOP LEFT: 3D CAMERA CONTROLS & QUICK ACTIONS (wraps cleanly on phones so zero buttons clip!) -->
        <div class="flex flex-wrap items-center gap-1 sm:gap-2 min-w-0">
          <div class="hidden sm:flex shrink-0 items-center space-x-2 bg-slate-900/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/80 text-[10px] text-slate-300 font-mono shadow-lg">
            <span><i class="fa-solid fa-cube text-cyan-400 mr-1"></i>Orbit</span>
            <span class="text-slate-600">•</span>
            <span>Right-Drag: Pan</span>
            <span class="text-slate-600">•</span>
            <span>Scroll: Zoom</span>
          </div>

          <button id="btn-reset-camera" class="pointer-events-auto shrink-0 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-[9px] sm:text-[10px] font-mono font-bold text-slate-200 hover:text-cyan-400 transition-colors cursor-pointer shadow-lg">
            <i class="fa-solid fa-video mr-1 text-cyan-400"></i>Reset
          </button>

          ${hasAnyTerminals ? `
            <button id="btn-toggle-wire-mode" ${isAllReady ? "" : "disabled"} title="${isAllReady ? "Toggle manual wire mode" : `Place all ${readiness.total} tools to wire`}" class="pointer-events-auto shrink-0 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl ${!isAllReady ? "bg-slate-900/70 text-slate-500 border-slate-800 opacity-60 cursor-not-allowed" : wireMode ? "bg-amber-500 text-white border-amber-500 ring-2 ring-amber-400/40 cursor-pointer" : "bg-slate-900/90 hover:bg-slate-800 text-cyan-300 border-cyan-500/50 cursor-pointer"} border text-[9px] sm:text-[10px] font-bold transition-all shadow-lg flex items-center space-x-1">
              <i class="fa-solid ${isAllReady ? "fa-code-branch" : "fa-lock"}"></i>
              <span class="hidden sm:inline">${!isAllReady ? `Place all ${readiness.total} tools to wire` : wireMode ? "Wire Mode: ON (Click Wire to Cut)" : "Wire Manually"}</span>
              <span class="sm:hidden">${!isAllReady ? `Locked ${readiness.placedCount}/${readiness.total}` : wireMode ? "Wire ON" : "Wire"}</span>
            </button>
          ` : ''}

          ${wireCount > 0 ? `
            <button id="btn-undo-wire" title="Undo last wire" class="pointer-events-auto shrink-0 px-2 py-1 sm:py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-[9px] sm:text-[10px] font-mono text-slate-200 hover:text-amber-400 cursor-pointer shadow-lg">
              <i class="fa-solid fa-rotate-left"></i><span class="hidden sm:inline ml-1">Undo Wire</span>
            </button>
            <button id="btn-clear-wires" title="Clear all wires" class="pointer-events-auto shrink-0 px-2 py-1 sm:py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[9px] sm:text-[10px] font-mono font-semibold text-rose-700 cursor-pointer shadow-lg">
              Clear
            </button>
          ` : ''}

          ${hasBatAndRes ? `
            <button id="btn-auto-wire-3d" ${isAllReady ? "" : "disabled"} title="${isAllReady ? "Auto-connect an example Ohm's Law circuit to learn from" : `Place all ${readiness.total} tools first`}" class="pointer-events-auto shrink-0 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl ${!isAllReady ? "bg-slate-900/70 text-slate-500 border-slate-800 opacity-60 cursor-not-allowed" : circuitStatus && circuitStatus.seriesLoopComplete ? "bg-emerald-50 border-emerald-300 text-emerald-700 cursor-pointer" : "bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border-cyan-300 cursor-pointer"} border text-[9px] sm:text-[10px] font-bold transition-all shadow-lg flex items-center space-x-1">
              <i class="fa-solid ${isAllReady ? "fa-wand-magic-sparkles" : "fa-lock"}"></i>
              <span class="hidden sm:inline">${!isAllReady ? `Tools ${readiness.placedCount}/${readiness.total}` : circuitStatus && circuitStatus.seriesLoopComplete ? "Circuit Closed ✓" : "Auto-Wire Hint"}</span>
              <span class="sm:hidden">${!isAllReady ? `${readiness.placedCount}/${readiness.total}` : circuitStatus && circuitStatus.seriesLoopComplete ? "Closed ✓" : "Hint"}</span>
            </button>
          ` : ''}
        </div>

        <!-- TOP RIGHT: SELECTED 3D OBJECT HUD -->
        ${selectedObj ? `
          <div class="pointer-events-auto self-end sm:self-auto shrink-0 bg-slate-900/95 border border-cyan-500/50 backdrop-blur-md px-2.5 sm:px-3 py-1 sm:py-2 rounded-xl sm:rounded-2xl shadow-2xl flex items-center space-x-2 text-[10px] sm:text-xs">
            <div class="min-w-0">
              <div class="flex items-center space-x-1">
                <span class="font-heading font-bold text-slate-100 truncate max-w-[100px] sm:max-w-[150px]">${selectedObj.name}</span>
                ${selectedObj.isSnapped ? `<span class="text-[8px] sm:text-[9px] px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold shrink-0">SNAPPED</span>` : ''}
              </div>
              <span class="hidden sm:block text-[10px] text-cyan-400 font-mono">
                (${selectedObj.x.toFixed(1)}, ${selectedObj.z.toFixed(1)}) • Drag to move
              </span>
            </div>

            <div class="flex items-center space-x-1 border-l border-slate-700 pl-2 shrink-0">
              <button id="btn-rotate-3d-obj" title="Rotate 90 degrees" class="px-2 py-1 sm:py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold border border-slate-700 cursor-pointer">
                <i class="fa-solid fa-rotate-right"></i>
              </button>
              <button id="btn-delete-3d-obj" title="Delete selected object" class="px-2 py-1 sm:py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 text-[10px] font-bold border border-rose-500/40 cursor-pointer">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- EDUCATIONAL FEEDBACK TOAST (avoids eyepiece circle on phones AND telemetry pill!) -->
      ${wiringFeedback ? `
        <div class="pointer-events-auto z-20 absolute bottom-12 right-2 ${isMicro && hasMicroscope && this.isMicroscopeOpen ? "left-[116px] sm:left-auto sm:right-3" : "left-2 sm:left-auto sm:right-3"} sm:max-w-md px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border backdrop-blur-md shadow-xl text-[10px] sm:text-[11px] font-sans leading-snug ${feedbackColors[wiringFeedback.type] || feedbackColors.info}">
          <div class="flex items-start justify-between gap-2">
            <span>${wiringFeedback.message}</span>
            <button id="btn-dismiss-wire-tip" class="text-[10px] opacity-60 hover:opacity-100 cursor-pointer shrink-0">✕</button>
          </div>
          ${isOhms && circuitStatus && circuitStatus.wireCount > 0 ? `
            <div class="mt-1.5 flex flex-wrap gap-1.5 text-[9px] font-mono">
              <span class="px-1.5 py-0.5 rounded ${circuitStatus.seriesLoopComplete ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"}">${circuitStatus.seriesLoopComplete ? "✓" : "○"} Series Loop</span>
              <span class="px-1.5 py-0.5 rounded ${circuitStatus.ammeterInSeries ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"}">${circuitStatus.ammeterInSeries ? "✓" : "○"} Ammeter Series</span>
              <span class="px-1.5 py-0.5 rounded ${circuitStatus.voltmeterInParallel ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"}">${circuitStatus.voltmeterInParallel ? "✓" : "○"} Voltmeter Parallel</span>
              ${circuitStatus.shortCircuit ? `<span class="px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 font-bold">⚠ Short Circuit</span>` : ''}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- BOTTOM RIGHT: LIVE 3D TELEMETRY BADGE -->
      ${sceneObjects.length > 0 ? `
        <div class="absolute bottom-3 right-3 flex items-center space-x-2 bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-xl border ${isAllReady ? "border-slate-700/80" : "border-amber-500/50"} text-[10px] font-mono shadow-lg">
          ${!isAllReady ? `
            <span class="text-amber-300 font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Tools: ${readiness.placedCount}/${readiness.total}</span>
            <span class="text-slate-600">|</span>
          ` : ""}
          <span class="text-slate-400">3D: <strong class="text-cyan-400">${sceneObjects.length}</strong></span>
          ${isOhms ? `
            <span class="text-slate-600">|</span>
            <span class="text-slate-400">Wires: <strong class="text-amber-300">${wireCount}</strong></span>
            <span class="text-slate-600">|</span>
            <span class="text-cyan-300">V: <strong>${Number(physicsResult && physicsResult.voltmeterReading || 0).toFixed(2)}V</strong></span>
            <span class="text-emerald-300">I: <strong>${Number(physicsResult && physicsResult.ammeterReading || 0).toFixed(4)}A</strong></span>
          ` : ''}
          ${experiment.id === "acid-base-titration" && physicsResult ? `
            <span class="text-slate-600">|</span>
            <span class="${extraState.hasIndicator ? "text-pink-300" : "text-slate-500"}">Ind ${extraState.hasIndicator ? "✓" : "○"}</span>
            <span class="${extraState.buretteFilled ? "text-cyan-300" : "text-slate-500"}">Bur ${extraState.buretteFilled ? "✓" : "○"}</span>
            <span class="text-slate-600">|</span>
            <span class="text-cyan-300">V<sub>NaOH</sub>: <strong id="val-tele-v">${(extraState.vBaseAdded ?? 0).toFixed(2)}mL</strong></span>
            <span class="text-pink-300">pH: <strong id="val-tele-ph">${(physicsResult.pH ?? 1).toFixed(2)}</strong></span>
          ` : ''}
          ${isMicro ? `
            <span class="text-slate-600">|</span>
            <span class="${extraState.slideStained ? "text-blue-300" : "text-slate-500"}">Stain ${extraState.slideStained ? "✓" : "○"}</span>
            <span class="${extraState.slideCovered ? "text-cyan-300" : "text-slate-500"}">Cover ${extraState.slideCovered ? "✓" : "○"}</span>
          ` : ''}
        </div>
      ` : ''}

      <!-- BOTTOM LEFT: INTERACTIVE MICROSCOPE EYEPIECE VIEWPORT (BIOLOGY) -->
      ${isMicro && hasMicroscope ? `
        <div class="pointer-events-auto absolute bottom-3 left-3 flex flex-col items-start space-y-1.5">
          <button id="btn-toggle-eyepiece" class="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-cyan-500/40 text-[10px] font-mono font-bold text-cyan-300 hover:bg-slate-800 cursor-pointer shadow-lg">
            <i class="fa-solid ${this.isMicroscopeOpen ? "fa-eye-slash" : "fa-eye"} mr-1"></i>
            ${this.isMicroscopeOpen ? "Hide Eyepiece" : "Look Through Eyepiece"}
          </button>

          ${this.isMicroscopeOpen ? (() => {
            const blurVal = (extraState.blurRadius ?? 5.3) + (extraState.slideCovered ? 0 : 4.2);
            const isClear = isAllReady && hasMountedSlide && extraState.slideStained && extraState.slideCovered && (extraState.blurRadius ?? 5.3) < 2.0 && extraState.focusAdjusted;
            const statusText = !isAllReady
              ? `MISSING TOOLS (${readiness.placedCount}/${readiness.total})`
              : !hasMountedSlide
              ? "NO SLIDE"
              : !extraState.slideStained
              ? "UNSTAINED"
              : !extraState.slideCovered
              ? "PLACE GLASS"
              : !extraState.focusAdjusted || (extraState.blurRadius ?? 5.3) >= 2.0
              ? "ADJUST FOCUS"
              : "SHARP ✓";
            const statusClass = !isAllReady
              ? "text-amber-300 font-bold"
              : !hasMountedSlide
              ? "text-slate-400"
              : !extraState.slideStained
              ? "text-amber-300"
              : !extraState.slideCovered
              ? "text-sky-300"
              : isClear
              ? "text-emerald-400 font-bold"
              : "text-amber-400";
            const effectiveBlur = (!hasMountedSlide)
              ? 0
              : !isAllReady
              ? Math.max(6.5, blurVal)
              : (extraState.slideCovered && extraState.focusAdjusted)
              ? (extraState.blurRadius ?? 5.3)
              : Math.max(4.2, blurVal);
            return `
            <div class="relative w-24 h-24 sm:w-44 sm:h-44 rounded-full border-4 border-slate-700 shadow-2xl overflow-hidden bg-slate-950 flex items-center justify-center">
              ${hasMountedSlide ? `
                <div
                  id="eyepiece-specimen-layer"
                  style="filter: blur(${effectiveBlur.toFixed(1)}px) ${extraState.slideStained ? "" : "grayscale(1) opacity(0.28)"}; transform: scale(${0.68 + ((extraState.magnification ?? 10) / 28)}); transition: filter 0.2s ease, transform 0.35s ease;"
                  class="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100"
                >
                  ${this.renderChickCellSVG()}
                </div>
              ` : `
                <div class="text-center p-2 sm:p-4 text-[8px] sm:text-[10px] leading-tight font-mono text-cyan-400">
                  <i class="fa-solid fa-square text-sm sm:text-lg mb-0.5 sm:mb-1 block opacity-50"></i>
                  <span class="sm:hidden">Mount slide</span>
                  <span class="hidden sm:inline">Drag Chick Cell Slide onto the microscope stage</span>
                </div>
              `}
              <div class="microscope-reticle"></div>
            </div>
            <div class="bg-slate-900/90 border border-slate-700/80 px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center space-x-2">
              <span class="text-cyan-400 font-bold">${extraState.magnification ?? 10}× (${(extraState.magnification ?? 10) * 10}×)</span>
              <span class="text-slate-600">•</span>
              <span id="val-eyepiece-status" class="${statusClass}">
                ${statusText}
              </span>
            </div>
          `;
          })() : ''}
        </div>
      ` : ''}

      <!-- SUBTLE EMPTY WORKBENCH HINT (TOP CENTER, DOES NOT BLOCK 3D BENCH) -->
      ${sceneObjects.length === 0 ? `
        <div class="absolute bottom-6 left-1/2 -translate-x-1/2 text-center pointer-events-none px-5 py-3 rounded-2xl bg-slate-900/80 border border-cyan-500/30 backdrop-blur-md shadow-2xl">
          <p class="font-heading font-bold text-slate-100 text-xs">
            <i class="fa-solid fa-cube text-cyan-400 mr-1.5"></i>
            3D Workbench Ready — Click or Drag any tool from the left toolbox onto the bench
          </p>
        </div>
      ` : ''}
    `;

    this.attachHudEvents(threeEngine);
  }

  patchEyepieceLive(extraState = {}, hasMountedSlide = false) {
    const layer = this.container.querySelector("#eyepiece-specimen-layer");
    const statusEl = this.container.querySelector("#val-eyepiece-status");
    if (!layer || !hasMountedSlide) return;

    const readiness = extraState.apparatusReadiness;
    const isAllReady = !readiness || readiness.isReady;
    const rawBlur = extraState.blurRadius ?? 5.3;
    const isCovered = !!extraState.slideCovered;
    const isStained = !!extraState.slideStained;
    const isAdjusted = !!extraState.focusAdjusted;
    const effectiveBlur = !isAllReady
      ? Math.max(6.5, rawBlur + (isCovered ? 0 : 4.2))
      : (isCovered && isAdjusted)
      ? rawBlur
      : Math.max(4.2, rawBlur + (isCovered ? 0 : 4.2));

    layer.style.filter = `blur(${effectiveBlur.toFixed(1)}px)${isStained ? "" : " grayscale(1) opacity(0.28)"}`;
    layer.style.transform = `scale(${0.68 + ((extraState.magnification ?? 10) / 28)})`;

    if (statusEl) {
      if (!isAllReady) {
        statusEl.textContent = `MISSING TOOLS (${readiness.placedCount}/${readiness.total})`;
        statusEl.className = "text-amber-300 font-bold";
      } else if (!isStained) {
        statusEl.textContent = "UNSTAINED";
        statusEl.className = "text-amber-300";
      } else if (!isCovered) {
        statusEl.textContent = "PLACE GLASS";
        statusEl.className = "text-sky-300";
      } else if (!isAdjusted || rawBlur >= 2.0) {
        statusEl.textContent = "ADJUST FOCUS";
        statusEl.className = "text-amber-400";
      } else {
        statusEl.textContent = "SHARP ✓";
        statusEl.className = "text-emerald-400 font-bold";
      }
    }
  }

  renderChickCellSVG() {
    return `
      <svg class="tissue-drift" viewBox="0 0 200 200" width="180" height="180" xmlns="http://www.w3.org/2000/svg">
        <!-- Polygonal Live Animal Epithelial Cells stained with Methylene Blue -->
        <g stroke="#2563eb" stroke-width="2" fill="rgba(96, 165, 250, 0.36)">
          <polygon points="40,50 88,36 108,76 74,108 32,88" />
          <polygon points="88,36 144,32 162,72 128,104 108,76" />
          <polygon points="32,88 74,108 82,154 38,162 20,124" />
          <polygon points="74,108 108,76 128,104 122,148 82,154" />
          <polygon points="128,104 162,72 184,116 158,158 122,148" />
        </g>
        <!-- Prominent Dark-Blue Stained Nuclei (subtle live breathing) -->
        <g fill="#1d4ed8" stroke="#1e3a8a" stroke-width="1">
          <ellipse class="nucleus-breathe" cx="68" cy="70" rx="11" ry="8" />
          <ellipse class="nucleus-breathe" cx="126" cy="66" rx="10" ry="8" />
          <ellipse class="nucleus-breathe" cx="52" cy="128" rx="9" ry="7" />
          <ellipse class="nucleus-breathe" cx="102" cy="118" rx="11" ry="9" />
          <ellipse class="nucleus-breathe" cx="152" cy="122" rx="10" ry="8" />
        </g>
        <!-- Nucleoli -->
        <g fill="#93c5fd" opacity="0.8">
          <circle cx="71" cy="68" r="2.2" />
          <circle cx="129" cy="64" r="2.0" />
          <circle cx="105" cy="116" r="2.2" />
          <circle cx="154" cy="120" r="2.0" />
        </g>
        <!-- Live Cytoplasmic Granules / Organelles drifting inside the tissue -->
        <g fill="#1e40af" opacity="0.45">
          <circle class="organelle-a" cx="52" cy="56" r="1.8" />
          <circle class="organelle-b" cx="84" cy="84" r="1.6" />
          <circle class="organelle-a" cx="114" cy="52" r="1.9" />
          <circle class="organelle-b" cx="144" cy="82" r="1.7" />
          <circle class="organelle-a" cx="44" cy="110" r="1.5" />
          <circle class="organelle-b" cx="68" cy="144" r="1.8" />
          <circle class="organelle-a" cx="92" cy="136" r="1.7" />
          <circle class="organelle-b" cx="116" cy="102" r="1.5" />
          <circle class="organelle-a" cx="138" cy="136" r="1.9" />
          <circle class="organelle-b" cx="166" cy="104" r="1.6" />
        </g>
      </svg>
    `;
  }

  attachHudEvents(threeEngine) {
    const btnRotate = this.container.querySelector("#btn-rotate-3d-obj");
    const btnDelete = this.container.querySelector("#btn-delete-3d-obj");
    const btnResetCam = this.container.querySelector("#btn-reset-camera");
    const btnAutoWire = this.container.querySelector("#btn-auto-wire-3d");
    const btnWireMode = this.container.querySelector("#btn-toggle-wire-mode");
    const btnUndoWire = this.container.querySelector("#btn-undo-wire");
    const btnClearWires = this.container.querySelector("#btn-clear-wires");
    const btnDismissTip = this.container.querySelector("#btn-dismiss-wire-tip");
    const btnToggleEye = this.container.querySelector("#btn-toggle-eyepiece");

    if (btnRotate && threeEngine) {
      btnRotate.addEventListener("click", () => threeEngine.rotateSelectedObject());
    }
    if (btnDelete && threeEngine) {
      btnDelete.addEventListener("click", () => threeEngine.removeSelectedObject());
    }
    if (btnResetCam && threeEngine) {
      btnResetCam.addEventListener("click", () => threeEngine.resetCamera());
    }
    if (btnAutoWire && threeEngine) {
      btnAutoWire.addEventListener("click", () => threeEngine.autoConnectCircuit());
    }
    if (btnWireMode && threeEngine) {
      btnWireMode.addEventListener("click", () => threeEngine.setWireMode(!threeEngine.wireMode));
    }
    if (btnUndoWire && threeEngine) {
      btnUndoWire.addEventListener("click", () => threeEngine.undoLastWire());
    }
    if (btnClearWires && threeEngine) {
      btnClearWires.addEventListener("click", () => threeEngine.clearManualWires());
    }
    if (btnDismissTip && threeEngine) {
      btnDismissTip.addEventListener("click", () => {
        threeEngine.lastWiringFeedback = null;
        if (this.callbacks.onStateChange) this.callbacks.onStateChange();
      });
    }
    if (btnToggleEye) {
      btnToggleEye.addEventListener("click", () => {
        this.isMicroscopeOpen = !this.isMicroscopeOpen;
        if (this.callbacks.onStateChange) this.callbacks.onStateChange();
      });
    }
  }
}
