/* ==========================================================================
   LABSPHERE — VISUAL EQUIPMENT CUPBOARD COMPONENT (3D WEBGL EDITION)
   Single clean pointer drag-and-drop coordinator (NO leaking window listeners,
   NO duplicate spawns, NO close/X button during drag, live 3D table reticle).
   Supports both Click-to-Add and Drag-and-Drop directly onto the 3D bench.
   ========================================================================== */

import { ApparatusGraphics } from "../engine/apparatus_graphics.js?v=20261226g";

export class EquipmentPanelComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;

    this.equipmentList = [];
    this.threeEngine = null;

    // Single shared drag state (never duplicated across renders!)
    this.activeDrag = null; // { eqData, startX, startY, ghostEl, hasMoved }

    // Ensure no previous instance leaves orphaned window listeners behind
    if (window.__labSphereActiveEquipPanel && window.__labSphereActiveEquipPanel !== this) {
      window.__labSphereActiveEquipPanel.dispose();
    }
    window.__labSphereActiveEquipPanel = this;

    // Bound global listeners attached ONCE for the lifetime of this component
    this._onWindowPointerMove = (e) => this.handlePointerMove(e);
    this._onWindowPointerUp = (e) => this.handlePointerUp(e);
    this._onCancelDrag = () => this.cancelDrag();
    this._onKeyDown = (e) => { if (e.key === "Escape") this.cancelDrag(); };

    window.addEventListener("pointermove", this._onWindowPointerMove);
    window.addEventListener("pointerup", this._onWindowPointerUp);
    window.addEventListener("pointercancel", this._onCancelDrag);
    window.addEventListener("blur", this._onCancelDrag);
    window.addEventListener("keydown", this._onKeyDown);
    document.addEventListener("visibilitychange", this._onCancelDrag);

    // Clear any stale ghosts left in document.body on mount
    this.clearGhost();
  }

  dispose() {
    window.removeEventListener("pointermove", this._onWindowPointerMove);
    window.removeEventListener("pointerup", this._onWindowPointerUp);
    window.removeEventListener("pointercancel", this._onCancelDrag);
    window.removeEventListener("blur", this._onCancelDrag);
    window.removeEventListener("keydown", this._onKeyDown);
    document.removeEventListener("visibilitychange", this._onCancelDrag);
    this.activeDrag = null;
    this.clearGhost();
    if (window.__labSphereActiveEquipPanel === this) {
      window.__labSphereActiveEquipPanel = null;
    }
  }

  cancelDrag() {
    this.activeDrag = null;
    this.clearGhost();
  }

  clearGhost() {
    if (this.activeDrag && this.activeDrag.ghostEl && this.activeDrag.ghostEl.parentNode) {
      this.activeDrag.ghostEl.parentNode.removeChild(this.activeDrag.ghostEl);
    }
    if (this.activeDrag) this.activeDrag.ghostEl = null;

    // Defensive cleanup of ANY stray 2D drag ghost elements anywhere in the DOM
    document.querySelectorAll(".labsphere-drag-ghost, #custom-pointer-drag-ghost, #active-drag-ghost").forEach(el => {
      if (el.parentNode) el.parentNode.removeChild(el);
    });

    const workEl = document.getElementById("workspace-container");
    if (workEl) workEl.classList.remove("ring-4", "ring-cyan-400/50");
    if (this.threeEngine && this.threeEngine.updatePlacementReticle) {
      this.threeEngine.updatePlacementReticle(0, 0, false);
    }
  }

  render(experiment, threeEngine, currentStepEquipmentId = null) {
    if (!experiment || !this.container) return;

    this.equipmentList = experiment.requiredEquipment || [];
    this.threeEngine = threeEngine;

    // Only remove stray ghosts if no active drag is currently underway
    if (!this.activeDrag) {
      document.querySelectorAll(".labsphere-drag-ghost, #custom-pointer-drag-ghost, #active-drag-ghost").forEach(el => {
        if (el.parentNode) el.parentNode.removeChild(el);
      });
    }

    // Separate unplaced tools (shown as 2D cards) from already-placed 3D tools (removed from grid!)
    const unplacedList = this.equipmentList.filter(eq => {
      const placedCount = threeEngine ? threeEngine.getEquipmentCount(eq.id) : 0;
      return placedCount === 0;
    });
    const placedList = this.equipmentList.filter(eq => {
      const placedCount = threeEngine ? threeEngine.getEquipmentCount(eq.id) : 0;
      return placedCount > 0;
    });

    let html = `
      <div class="h-full w-full bg-slate-900/95 border-r-0 lg:border-r border-slate-800 flex flex-col justify-between p-2.5 sm:p-3 select-none overflow-y-auto">
        <div class="space-y-3">
          <!-- CUPBOARD HEADER -->
          <div class="flex items-center justify-between pb-2 border-b border-slate-800">
            <div class="flex items-center space-x-2">
              <i class="fa-solid fa-boxes-stacked text-cyan-400 text-sm"></i>
              <h3 class="font-heading font-bold text-xs uppercase tracking-wider text-slate-200">
                3D EQUIPMENT
              </h3>
            </div>
            <span class="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono font-bold">
              ${unplacedList.length} Left
            </span>
          </div>

          ${unplacedList.length > 0 ? `
            <p class="text-[10px] text-slate-400 leading-tight">
              Click or Drag any item onto the 3D workbench. Placed items move directly into 3D.
            </p>

            <!-- RESPONSIVE EQUIPMENT GRID (3-4 cols on mobile/tablet drawer, 2 cols on desktop sidebar) -->
            <div class="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              ${unplacedList.map(eq => {
                const isTarget = currentStepEquipmentId === eq.id;

                const highlightClass = isTarget
                  ? "ring-2 ring-cyan-400 shadow-lg shadow-cyan-500/40 border-cyan-400 bg-gradient-to-b from-cyan-950/80 to-slate-900/90"
                  : "border-slate-800 hover:border-cyan-500/70 hover:shadow-md hover:shadow-cyan-500/20 bg-gradient-to-b from-slate-800/80 to-slate-950/90";

                return `
                  <div
                    draggable="false"
                    data-equipment-id="${eq.id}"
                    title="Click or Drag ${eq.name} into 3D workspace"
                    class="equipment-visual-card p-2 rounded-xl border transition-all flex flex-col justify-between items-center group relative overflow-hidden h-28 cursor-grab active:cursor-grabbing ${highlightClass}"
                    style="touch-action: none;"
                  >
                    ${isTarget ? `
                      <div class="absolute top-1.5 right-1.5 z-10 pointer-events-none">
                        <span class="flex h-2 w-2 relative">
                          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                          <span class="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
                        </span>
                      </div>
                    ` : ''}

                    <div class="w-full flex-1 flex items-center justify-center pointer-events-none group-hover:scale-105 transition-transform duration-150">
                      ${ApparatusGraphics.getSVG(eq.id, 82, 62)}
                    </div>

                    <div class="w-full text-center pt-1 border-t border-slate-800/60 shrink-0 px-0.5 pointer-events-none">
                      <span class="font-heading font-bold text-[10px] ${isTarget ? "text-cyan-300" : "text-slate-200"} truncate block">
                        ${eq.name}
                      </span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-1.5">
              <i class="fa-solid fa-circle-check text-emerald-400 text-xl"></i>
              <p class="font-heading font-bold text-xs text-emerald-300">All Apparatus Placed</p>
              <p class="text-[10px] text-slate-400 leading-snug">
                Delete any 3D object on the bench to return it here.
              </p>
            </div>
          `}

          ${experiment.id === "ohms-law" ? `
            <div class="pt-2 border-t border-slate-800/80 space-y-1.5">
              <span class="text-[9px] uppercase tracking-wider font-bold text-slate-500 block">
                Circuit Connections
              </span>
              <p class="text-[10px] text-slate-400 leading-snug">
                Wires connect directly between device terminals — no wire coil is placed on the bench.
              </p>
              <button
                type="button"
                id="btn-panel-wire-mode"
                ${unplacedList.length > 0 ? "disabled" : ""}
                class="w-full py-2 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors flex items-center justify-center space-x-1.5 ${unplacedList.length > 0 ? "bg-slate-950 text-slate-500 border-slate-800 cursor-not-allowed" : threeEngine && threeEngine.wireMode ? "bg-cyan-500 text-slate-950 border-cyan-500 cursor-pointer" : "bg-slate-950 hover:bg-slate-800 text-cyan-400 border-cyan-500/40 cursor-pointer"}"
              >
                <i class="fa-solid ${unplacedList.length > 0 ? "fa-lock" : "fa-code-branch"} text-[10px]"></i>
                <span>${unplacedList.length > 0 ? `Place all ${this.equipmentList.length} devices first` : threeEngine && threeEngine.wireMode ? "Wire Mode Active" : "Connect Device Terminals"}</span>
              </button>
            </div>
          ` : ''}

          ${placedList.length > 0 ? `
            <!-- COMPACT TEXT-ONLY LIST OF ITEMS NOW IN 3D (NO 2D OBJECTS) -->
            <div class="pt-2 border-t border-slate-800/80 space-y-1.5">
              <span class="text-[9px] uppercase tracking-wider font-bold text-slate-500 block">
                On 3D Bench (${placedList.length}/${this.equipmentList.length})
              </span>
              <div class="flex flex-wrap gap-1">
                ${placedList.map(eq => `
                  <button
                    type="button"
                    data-select-placed-id="${eq.id}"
                    title="Select ${eq.name} in 3D scene"
                    class="btn-select-placed px-2 py-0.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[9px] font-mono text-emerald-300 cursor-pointer transition-colors flex items-center space-x-1"
                  >
                    <i class="fa-solid fa-check text-[8px]"></i>
                    <span>${eq.name}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <div class="pt-2 border-t border-slate-800 text-[10px] text-slate-400 flex items-center justify-between pointer-events-none">
          <span><i class="fa-solid fa-hand-pointer text-cyan-400 mr-1"></i>Click or Drag</span>
          <span class="font-mono text-cyan-400/80">3D WebGL</span>
        </div>
      </div>
    `;

    this.container.innerHTML = html;
    this.attachCardListeners();
  }

  attachCardListeners() {
    const cards = this.container.querySelectorAll(".equipment-visual-card");
    cards.forEach(card => {
      const id = card.getAttribute("data-equipment-id");
      const eqData = this.equipmentList.find(item => item.id === id);
      if (!eqData) return;

      card.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        this.clearGhost();
        this.activeDrag = {
          eqData,
          startX: e.clientX,
          startY: e.clientY,
          ghostEl: null,
          hasMoved: false
        };
      });
    });

    // Clicking a compact placed pill selects that 3D object on the bench
    const placedBtns = this.container.querySelectorAll(".btn-select-placed");
    placedBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const eqId = btn.getAttribute("data-select-placed-id");
        if (this.threeEngine && eqId) {
          const target = this.threeEngine.getSceneObjects().find(o => o.equipmentId === eqId);
          if (target) this.threeEngine.selectObject(target);
        }
      });
    });

    // Physics wire tool button (activates terminal-to-terminal wiring without dumping a coil on the table)
    const btnPanelWire = this.container.querySelector("#btn-panel-wire-mode");
    if (btnPanelWire && !btnPanelWire.disabled && this.threeEngine) {
      btnPanelWire.addEventListener("click", () => {
        this.threeEngine.setWireMode(!this.threeEngine.wireMode);
      });
    }
  }

  handlePointerMove(e) {
    const drag = this.activeDrag;
    if (!drag) return;

    // If the left mouse button is no longer held down, cancel immediately so ghosts never stick
    if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
      this.cancelDrag();
      return;
    }

    const dx = Math.abs(e.clientX - drag.startX);
    const dy = Math.abs(e.clientY - drag.startY);

    if (!drag.hasMoved && (dx > 6 || dy > 6)) {
      drag.hasMoved = true;

      // Remove any stray ghosts before creating one
      document.querySelectorAll(".labsphere-drag-ghost, #custom-pointer-drag-ghost, #active-drag-ghost").forEach(el => el.remove());

      // Clean drag preview ghost (ONLY shown outside 3D bench; NO close/X button!)
      const ghost = document.createElement("div");
      ghost.id = "custom-pointer-drag-ghost";
      ghost.className = "labsphere-drag-ghost fixed pointer-events-none z-50 p-2 rounded-2xl bg-slate-900/90 border border-cyan-400 shadow-2xl backdrop-blur-md flex flex-col items-center justify-center";
      ghost.style.width = "96px";
      ghost.style.height = "84px";
      ghost.innerHTML = `
        ${ApparatusGraphics.getSVG(drag.eqData.id, 72, 52)}
        <span class="text-[9px] font-mono font-bold text-cyan-300 truncate max-w-full">${drag.eqData.name}</span>
      `;
      document.body.appendChild(ghost);
      drag.ghostEl = ghost;
    }

    if (drag.hasMoved && drag.ghostEl) {
      drag.ghostEl.style.left = `${e.clientX - 48}px`;
      drag.ghostEl.style.top = `${e.clientY - 42}px`;

      const workEl = document.getElementById("workspace-container");
      let isOver = false;
      if (workEl) {
        const rect = workEl.getBoundingClientRect();
        isOver = e.clientX >= rect.left && e.clientX <= rect.right &&
                 e.clientY >= rect.top && e.clientY <= rect.bottom;
        workEl.classList.toggle("ring-4", isOver);
        workEl.classList.toggle("ring-cyan-400/50", isOver);

        if (this.threeEngine && this.threeEngine.updatePlacementReticle) {
          this.threeEngine.updatePlacementReticle(e.clientX, e.clientY, isOver);
        }
      }

      // Hide 2D preview completely once inside the 3D workbench — only show 3D reticle on the table!
      drag.ghostEl.style.display = isOver ? "none" : "flex";
    }
  }

  handlePointerUp(e) {
    const drag = this.activeDrag;
    if (!drag) return;
    this.activeDrag = null;

    const { eqData, hasMoved } = drag;
    this.clearGhost();

    if (!this.threeEngine) return;

    if (hasMoved) {
      // Dropped after dragging — check if released over 3D workspace
      const workEl = document.getElementById("workspace-container");
      if (workEl) {
        const rect = workEl.getBoundingClientRect();
        const isOver = e.clientX >= rect.left && e.clientX <= rect.right &&
                       e.clientY >= rect.top && e.clientY <= rect.bottom;
        if (isOver) {
          const dropPt = this.threeEngine.get3DDropPosition(e.clientX, e.clientY);
          this.threeEngine.addApparatusToScene(eqData, dropPt.x, dropPt.z);
        }
      }
    } else {
      // Clean single click-to-add onto workbench table
      // (Biology slide starts on the bench beside the microscope so you stain & cover it BEFORE mounting!)
      let x3d, z3d;
      const existing = this.threeEngine.getSceneObjects();
      if (eqData.id === "conical-flask") {
        const bur = existing.find(o => o.equipmentId === "burette");
        if (bur) { x3d = bur.x + 0.28; z3d = bur.z; }
      }
      if (x3d === undefined) {
        const slotPositions = [
          [-2.6, -0.8], [0.4, 0.9], [2.8, -0.6],
          [3.6, 1.3], [-0.4, -1.2], [-2.8, 1.6],
          [4.2, -0.2], [-4.2, 0.3]
        ];
        const slot = slotPositions[existing.length % slotPositions.length];
        x3d = slot[0];
        z3d = slot[1];
      }
      this.threeEngine.addApparatusToScene(eqData, x3d, z3d);
    }
  }
}
