/* ==========================================================================
   LABSPHERE — MAIN APPLICATION ENTRY POINT & ROUTER (3D WEBGL EDITION)
   Coordinates UI components, persistent ThreeSceneEngine 3D WebGL canvas,
   live 3D simulation state syncing, guided steps, and bottom data tabs.
   ========================================================================== */

import { EXPERIMENTS, getExperimentById } from "./data/experiments.js?v=20261226g";
import { ThreeSceneEngine } from "./engine/three_scene.js?v=20261226g";
import { PhysicsMathEngine } from "./engine/physics_math.js?v=20261226g";

import { HeaderComponent } from "./components/Header.js?v=20261226g";
import { ExperimentLibraryComponent } from "./components/ExperimentLibrary.js?v=20261226g";
import { InstructionScreenComponent } from "./components/InstructionScreen.js?v=20261226g";
import { EquipmentPanelComponent } from "./components/EquipmentPanel.js?v=20261226g";
import { WorkspaceCanvasComponent } from "./components/WorkspaceCanvas.js?v=20261226g";
import { InstructionPanelComponent } from "./components/InstructionPanel.js?v=20261226g";
import { ControlPanelComponent } from "./components/ControlPanel.js?v=20261226g";
import { ObservationTableComponent } from "./components/ObservationTable.js?v=20261226g";
import { GraphPanelComponent } from "./components/GraphPanel.js?v=20261226g";
import { LabMateAIComponent } from "./components/LabMateAI.js?v=20261226g";
import { LabNotebookComponent } from "./components/LabNotebook.js?v=20261226g";
import { ReportGeneratorComponent } from "./components/ReportGenerator.js?v=20261226g";

class LabSphereApp {
  constructor() {
    this.state = {
      currentView: "library", // "library" | "instruction" | "simulation"
      activeExperimentId: "ohms-law",
      activeMode: "guided", // "guided" | "explore" | "challenge"
      activeTab: "observations", // "observations" | "graph" | "instructions"
      mobilePanel: "tools", // "tools" | "controls" | "steps" | "data" (used below lg breakpoint)
      isNotebookOpen: false,
      isReportOpen: false,
      isLabMateOpen: false,
      observations: [],
      extraState: this.createDefaultExtraState()
    };

    this.threeEngine = null;
    this.equipmentComp = null;
    this.workspaceComp = null;
    this.instructionCompPanel = null;
    this.controlComp = null;
    this.titrationTimer = null;

    this.initDOMContainers();
    this.initComponents();
    this.render();
    this.hideLoader("Ready!", 520);
  }

  showLoader(statusText = "Preparing 3D Workbench...", pct = 65) {
    const loader = document.getElementById("labsphere-loader");
    const statusEl = document.getElementById("labsphere-loader-status");
    const barEl = document.getElementById("labsphere-loader-bar");
    if (!loader) return;
    if (this._loaderTimer) { clearTimeout(this._loaderTimer); this._loaderTimer = null; }
    if (this._loaderHideTimer) { clearTimeout(this._loaderHideTimer); this._loaderHideTimer = null; }
    if (statusEl) statusEl.textContent = statusText;
    if (barEl) barEl.style.width = `${pct}%`;
    loader.classList.remove("hidden", "opacity-0", "pointer-events-none");
  }

  hideLoader(statusText = "Ready!", delayMs = 400) {
    const loader = document.getElementById("labsphere-loader");
    const statusEl = document.getElementById("labsphere-loader-status");
    const barEl = document.getElementById("labsphere-loader-bar");
    if (!loader) return;
    if (statusEl) statusEl.textContent = statusText;
    if (barEl) barEl.style.width = "100%";
    if (this._loaderTimer) clearTimeout(this._loaderTimer);
    if (this._loaderHideTimer) clearTimeout(this._loaderHideTimer);
    this._loaderTimer = setTimeout(() => {
      loader.classList.add("opacity-0", "pointer-events-none");
      this._loaderHideTimer = setTimeout(() => {
        loader.classList.add("hidden");
        this._loaderHideTimer = null;
      }, 480);
    }, delayMs);
  }

  createDefaultExtraState() {
    return {
      voltage: 6.0,
      resistance: 100,
      isSwitchClosed: true,
      vBaseAdded: 0.0,
      isFlowing: false,
      hasIndicator: false,
      buretteFilled: false,
      unmixedDrops: 0,
      slideStained: false,
      slideCovered: false,
      focusAdjusted: false,
      magnification: 10,
      fineFocus: 0.15
    };
  }

  initDOMContainers() {
    this.headerEl = document.getElementById("header-container");
    this.mainEl = document.getElementById("main-content");
    this.bottomBarEl = document.getElementById("bottom-bar-container");
    this.notebookEl = document.getElementById("notebook-drawer");
    this.reportEl = document.getElementById("report-modal-content");
    this.labmateEl = document.getElementById("labmate-panel");
  }

  initComponents() {
    this.headerComp = new HeaderComponent(this.headerEl, {
      onNavigateToLibrary: () => this.switchView("library"),
      onResetLab: () => this.resetLab(),
      onOpenNotebook: () => this.toggleNotebook(true),
      onModeChange: (mode) => {
        this.state.activeMode = mode;
        this.renderHeaderAndHUD();
      }
    });

    this.libraryComp = new ExperimentLibraryComponent(this.mainEl, {
      onSelectExperiment: (id) => this.startExperiment(id),
      onViewInstructions: (id) => this.startExperiment(id)
    });

    this.instructionComp = new InstructionScreenComponent(this.mainEl, {
      onStartExperiment: (id) => this.startExperiment(id),
      onBackToLibrary: () => this.switchView("library")
    });

    this.notebookComp = new LabNotebookComponent(this.notebookEl, {
      onClose: () => this.toggleNotebook(false),
      onGeneratePDF: () => this.toggleReport(true)
    });

    this.reportComp = new ReportGeneratorComponent(this.reportEl, {
      onClose: () => this.toggleReport(false)
    });

    this.labmateComp = new LabMateAIComponent(this.labmateEl, {
      onClose: () => {
        this.state.isLabMateOpen = false;
        this.updateSimulationHUD();
      }
    });

    window.labSphereApp = this;
    this._wasDesktop = window.innerWidth >= 1024;
    window.addEventListener("resize", () => {
      const isNowDesktop = window.innerWidth >= 1024;
      if (isNowDesktop !== this._wasDesktop) {
        this._wasDesktop = isNowDesktop;
        if (this.state.currentView === "simulation") {
          this.updateBottomTabContent();
        }
      }
    });
  }

  getApparatusReadiness(activeExp = null) {
    const exp = activeExp || getExperimentById(this.state.activeExperimentId);
    const req = exp?.requiredEquipment || [];
    const placed = this.threeEngine ? this.threeEngine.getSceneObjects() : [];
    const missing = req.filter(eq => !placed.some(o => o.equipmentId === eq.id));
    return {
      total: req.length,
      placedCount: req.length - missing.length,
      missing,
      missingNames: missing.map(m => m.name),
      isReady: req.length > 0 && missing.length === 0
    };
  }

  ensureApparatusReady(activeExp = null) {
    const r = this.getApparatusReadiness(activeExp);
    if (!r.isReady) {
      this.stopTitrationFlow();
      if (this.threeEngine) {
        this.threeEngine.setWiringFeedback(
          "warning",
          `Place all apparatus on the 3D table first (${r.placedCount}/${r.total}). Missing: ${r.missingNames.join(", ")}.`
        );
      }
      return false;
    }
    return true;
  }

  stopTitrationFlow() {
    if (this.titrationTimer) {
      clearInterval(this.titrationTimer);
      this.titrationTimer = null;
    }
    this.state.extraState.isFlowing = false;
    if (this.threeEngine) {
      this.threeEngine.simState.isFlowing = false;
      this.threeEngine.applySimulationVisuals(0);
    }
  }

  handleLabAction(actionName) {
    if (actionName === "add-indicator") {
      this.state.extraState.hasIndicator = true;
    } else if (actionName === "fill-burette") {
      this.state.extraState.buretteFilled = true;
      if (this.state.extraState.vBaseAdded >= 49.5) {
        this.state.extraState.vBaseAdded = 0;
        this.state.extraState.unmixedDrops = 0;
      }
    } else if (actionName === "swirl-flask") {
      this.state.extraState.unmixedDrops = 0;
    } else if (actionName === "stain-slide") {
      this.state.extraState.slideStained = true;
    } else if (actionName === "add-coverslip") {
      this.state.extraState.slideCovered = true;
    } else if (actionName === "removed-burette") {
      this.stopTitrationFlow();
      this.state.extraState.buretteFilled = false;
    } else if (actionName === "removed-flask") {
      this.stopTitrationFlow();
      this.state.extraState.hasIndicator = false;
      this.state.extraState.vBaseAdded = 0;
      this.state.extraState.unmixedDrops = 0;
    } else if (actionName === "removed-slide") {
      this.state.extraState.slideStained = false;
      this.state.extraState.slideCovered = false;
    } else if (actionName === "removed-any") {
      // Stop any active flow immediately if a required apparatus is removed from the bench
      if (!this.getApparatusReadiness().isReady) {
        this.stopTitrationFlow();
      }
    }
    this.syncThreeState();
    this.updateSimulationHUD();
  }

  isFlaskUnderNozzle() {
    if (!this.threeEngine) return false;
    return this.threeEngine.getSceneObjects().some(o => o.equipmentId === "conical-flask" && o.isSnapped);
  }

  toggleTitrationFlow() {
    if (this.state.extraState.isFlowing || this.titrationTimer) {
      this.stopTitrationFlow();
      this.syncThreeState();
      this.updateSimulationHUD();
      return;
    }
    if (!this.ensureApparatusReady()) return;
    if (!this.isFlaskUnderNozzle()) {
      if (this.threeEngine) {
        this.threeEngine.setWiringFeedback("warning", "Place the Erlenmeyer Flask on the white tile beneath the burette nozzle first!");
      }
      return;
    }
    if (!this.state.extraState.buretteFilled) {
      if (this.threeEngine) {
        this.threeEngine.setWiringFeedback("warning", "Fill the burette with 0.1 M NaOH first! Drag the NaOH bottle to the burette or click Fill Burette.");
      }
      return;
    }
    this.state.extraState.isFlowing = true;
    this.syncThreeState();
    this.updateSimulationHUD();
    this.titrationTimer = setInterval(() => {
      const next = Math.min(50, +(this.state.extraState.vBaseAdded + 0.25).toFixed(2));
      this.state.extraState.vBaseAdded = next;
      this.state.extraState.unmixedDrops = Math.min(10, (this.state.extraState.unmixedDrops ?? 0) + 0.35);
      const res = this.computePhysicsResult();
      this.syncThreeState();

      if (next >= 50) {
        this.stopTitrationFlow();
        this.updateSimulationHUD();
        return;
      }

      // Lightweight in-place DOM patch during flow so Stop Flow / Swirl / Delete NEVER drop clicks!
      if (this.controlComp && this.controlComp.patchTitrationReadouts) {
        this.controlComp.patchTitrationReadouts(this.state.extraState);
      }
      const tv = document.getElementById("val-tele-v");
      const tp = document.getElementById("val-tele-ph");
      if (tv) tv.textContent = `${next.toFixed(2)}mL`;
      if (tp) tp.textContent = `${(res.pH ?? 1).toFixed(2)}`;
    }, 180);
  }

  cleanupSimulation() {
    this.stopTitrationFlow();
    if (this.equipmentComp) {
      this.equipmentComp.dispose();
      this.equipmentComp = null;
    }
    if (this.threeEngine) {
      this.threeEngine.dispose();
      this.threeEngine = null;
    }
    this.workspaceComp = null;
    this.instructionCompPanel = null;
    this.controlComp = null;
  }

  switchView(viewName) {
    if (viewName !== "simulation") {
      this.cleanupSimulation();
      this.bottomBarEl.classList.add("hidden");
    }
    this.state.currentView = viewName;
    this.render();
  }

  startExperiment(id) {
    this.showLoader("Loading 3D Apparatus & Workbench...", 55);
    this.cleanupSimulation();
    this.state.activeExperimentId = id;
    this.state.currentView = "simulation";
    this.state.observations = [];
    this.state.activeTab = "observations";
    this.state.mobilePanel = "tools";
    this.state.extraState = this.createDefaultExtraState();
    this.render();
    this.hideLoader("3D Workbench Ready!", 340);
  }

  resetLab() {
    this.stopTitrationFlow();
    if (this.threeEngine) this.threeEngine.clearScene();
    this.state.observations = [];
    this.state.extraState = this.createDefaultExtraState();
    this.syncThreeState();
    this.updateSimulationHUD();
    this.updateBottomTabContent();
  }

  toggleNotebook(isOpen) {
    this.state.isNotebookOpen = isOpen;
    const activeExp = getExperimentById(this.state.activeExperimentId);
    const physicsRes = this.computePhysicsResult();
    this.notebookComp.render(activeExp, this.state.observations, physicsRes, isOpen);
  }

  toggleReport(isOpen) {
    this.state.isReportOpen = isOpen;
    const modalContainer = document.getElementById("report-modal");
    if (isOpen) {
      modalContainer.classList.remove("hidden");
      const activeExp = getExperimentById(this.state.activeExperimentId);
      const physicsRes = this.computePhysicsResult();
      this.reportComp.render(activeExp, this.state.observations, physicsRes, true);
    } else {
      modalContainer.classList.add("hidden");
    }
  }

  computePhysicsResult() {
    const activeExp = getExperimentById(this.state.activeExperimentId);
    const s = this.state.extraState;
    const readiness = this.getApparatusReadiness(activeExp);

    if (activeExp.id === "ohms-law") {
      if (!readiness.isReady) {
        return {
          isComplete: false,
          isOpen: true,
          voltage: 0,
          resistance: Math.max(1, s.resistance ?? 100),
          current: 0,
          voltmeterReading: 0,
          ammeterReading: 0,
          errors: [`Place all required apparatus on the 3D table (${readiness.placedCount}/${readiness.total}). Missing: ${readiness.missingNames.join(", ")}.`]
        };
      }
      const cs = this.threeEngine && this.threeEngine.circuitStatus ? this.threeEngine.circuitStatus : {
        seriesLoopComplete: false,
        ammeterInSeries: false,
        voltmeterInParallel: false,
        switchInLoop: false,
        shortCircuit: false
      };
      const isSwitchClosed = s.isSwitchClosed !== false;
      const hasFlow = cs.seriesLoopComplete && (!cs.switchInLoop || isSwitchClosed) && !cs.shortCircuit;
      const vSource = s.voltage ?? 6.0;
      const r = Math.max(1, s.resistance ?? 100);
      const i = hasFlow ? (vSource / r) : 0;
      // Exact readings: Voltmeter only reads when wired in parallel across resistor; Ammeter only reads in series
      const vMeasured = (hasFlow && cs.voltmeterInParallel) ? vSource : 0;
      const iMeasured = (hasFlow && cs.ammeterInSeries) ? i : 0;

      const errors = [];
      if (cs.shortCircuit) {
        errors.push("Short circuit detected! Ammeter/wire bypasses the resistor directly across the battery.");
      } else if (!cs.seriesLoopComplete && this.threeEngine && this.threeEngine.getSceneObjects().length >= 2) {
        errors.push("Circuit open. Click glowing red (+) / blue (−) terminals to connect a closed series loop.");
      } else if (cs.seriesLoopComplete && !isSwitchClosed && cs.switchInLoop) {
        errors.push("Switch is open. Click POWER ON to close the knife switch.");
      } else if (hasFlow && !cs.voltmeterInParallel) {
        errors.push("Voltmeter not in parallel across resistor — dial reads 0.00 V until wired across Resistor terminals.");
      }

      return {
        isComplete: cs.seriesLoopComplete && !cs.shortCircuit,
        isOpen: !hasFlow,
        voltage: hasFlow ? +vSource.toFixed(2) : 0,
        resistance: r,
        current: +i.toFixed(4),
        voltmeterReading: +vMeasured.toFixed(2),
        ammeterReading: +iMeasured.toFixed(4),
        errors
      };
    }

    if (activeExp.id === "acid-base-titration") {
      const res = PhysicsMathEngine.solveTitration(s.vBaseAdded || 0, 0.10, 20.0, 0.10);
      if (!readiness.isReady) {
        res.errors = [`Place all required apparatus on the 3D table (${readiness.placedCount}/${readiness.total}). Missing: ${readiness.missingNames.join(", ")}.`];
      }
      s.titrationResult = res;
      return res;
    }

    if (activeExp.id === "chick-cells") {
      const res = PhysicsMathEngine.solveMicroscope(0.50, s.fineFocus ?? 0.15, s.magnification || 10, activeExp.id);
      if (!readiness.isReady) {
        res.errors = [`Place all required apparatus on the 3D table (${readiness.placedCount}/${readiness.total}). Missing: ${readiness.missingNames.join(", ")}.`];
      }
      s.blurRadius = res.blurRadius;
      return res;
    }

    return { isComplete: true, errors: [] };
  }

  syncThreeState() {
    if (!this.threeEngine) return;
    const activeExp = getExperimentById(this.state.activeExperimentId);
    const res = this.computePhysicsResult();
    const s = this.state.extraState;
    const readiness = this.getApparatusReadiness(activeExp);
    this.threeEngine.syncSimulationState({
      experimentId: this.state.activeExperimentId,
      requiredIds: (activeExp.requiredEquipment || []).map(eq => eq.id),
      allApparatusPlaced: readiness.isReady,
      voltage: s.voltage,
      resistance: s.resistance,
      current: res.current || 0,
      isSwitchClosed: s.isSwitchClosed !== false,
      vBaseAdded: s.vBaseAdded || 0,
      isFlowing: !!s.isFlowing,
      hasIndicator: !!s.hasIndicator,
      buretteFilled: !!s.buretteFilled,
      unmixedDrops: s.unmixedDrops ?? 0,
      colorHex: res.colorHex ?? 0xe2e8f0,
      colorOpacity: res.colorOpacity ?? 0.50,
      slideStained: !!s.slideStained,
      slideCovered: !!s.slideCovered,
      pH: res.pH || 1.0,
      magnification: s.magnification || 10,
      fineFocus: s.fineFocus ?? 0.5
    });
  }

  calculateCurrentStepIndex(activeExp) {
    if (!activeExp || !activeExp.guidedSteps) return 0;
    const placedObjs = this.threeEngine ? this.threeEngine.getSceneObjects() : [];
    const s = this.state.extraState;
    const steps = activeExp.guidedSteps;

    const isStepComplete = (step) => {
      const reqId = step.equipmentId;
      if (activeExp.id === "acid-base-titration") {
        if (reqId === "indicator-phenolphthalein") return !!s.hasIndicator;
        if (reqId === "titrant-naoh") return !!s.buretteFilled;
      }
      if (activeExp.id === "chick-cells") {
        if (reqId === "slide-chick") return placedObjs.some(o => o.equipmentId === "slide-chick");
        if (reqId === "stain-methylene") return !!s.slideStained;
        if (reqId === "coverslip") return !!s.slideCovered;
        if (reqId === "stage-mount") {
          const mounted = placedObjs.some(o => o.equipmentId === "slide-chick" && o.isSnapped);
          return mounted && !!s.focusAdjusted && (s.blurRadius ?? 5.3) < 2.0;
        }
      }
      if (activeExp.id === "ohms-law" && reqId === "wire") {
        return !!(this.threeEngine && this.threeEngine.circuitStatus && this.threeEngine.circuitStatus.seriesLoopComplete);
      }
      return placedObjs.some(o => o.equipmentId === reqId);
    };

    let stepIdx = 0;
    for (let i = 0; i < steps.length; i++) {
      if (isStepComplete(steps[i])) {
        stepIdx = Math.min(i + 1, steps.length - 1);
      } else {
        break;
      }
    }
    return stepIdx;
  }

  recordCurrentReading() {
    const activeExp = getExperimentById(this.state.activeExperimentId);
    if (!this.ensureApparatusReady(activeExp)) return;
    const res = this.computePhysicsResult();
    const timestamp = new Date().toLocaleTimeString();

    const entry = {
      id: `obs_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      timestamp,
      notes: ""
    };

    if (activeExp.id === "ohms-law") {
      const v = +(res.voltmeterReading ?? 0).toFixed(2);
      const i = +(res.ammeterReading ?? 0).toFixed(4);
      // Verify R = V / I from the actual recorded meter readings
      const calcR = i > 0 && v > 0 ? +(v / i).toFixed(1) : (res.resistance ?? 100);
      entry.voltage = v;
      entry.current = i;
      entry.resistance = calcR;
    } else if (activeExp.id === "acid-base-titration") {
      entry.vBase = +(this.state.extraState.vBaseAdded ?? 0).toFixed(2);
      entry.pH = +(res.pH ?? 1.0).toFixed(2);
      entry.mAcid = +(res.calculatedMAcid ?? 0.0).toFixed(4);
    } else if (activeExp.id === "chick-cells") {
      const objMag = this.state.extraState.magnification ?? 10;
      const totalMag = objMag * 10;
      const isSharp = !!this.state.extraState.slideStained && !!this.state.extraState.slideCovered && !!this.state.extraState.focusAdjusted && (this.state.extraState.blurRadius ?? 5.3) < 2;
      entry.mag = `${objMag}× (${totalMag}× total)`;
      entry.totalMag = totalMag;
      entry.clarity = isSharp ? "Focused" : "Blurred";
      entry.val = isSharp ? "Sharp live epithelial cells & blue-stained nuclei" : "Blurred / unprepared specimen";
    }

    this.state.observations.push(entry);
    this.updateSimulationHUD();
    this.updateBottomTabContent();
  }

  exportObservationsCSV(activeExp) {
    const rows = this.state.observations;
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(","),
      ...rows.map(r => headers.map(h => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","))
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeExp.id}_observations.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  renderHeaderAndHUD() {
    const activeExp = getExperimentById(this.state.activeExperimentId);
    this.headerComp.render({
      currentView: this.state.currentView,
      activeExperiment: activeExp,
      activeMode: this.state.activeMode
    });
    if (this.state.currentView === "simulation") {
      this.updateSimulationHUD();
    }
  }

  render() {
    const activeExp = getExperimentById(this.state.activeExperimentId);

    this.headerComp.render({
      currentView: this.state.currentView,
      activeExperiment: activeExp,
      activeMode: this.state.activeMode
    });

    if (this.state.currentView === "library") {
      this.libraryComp.render(EXPERIMENTS);
    } else if (this.state.currentView === "instruction") {
      this.instructionComp.render(activeExp);
    } else if (this.state.currentView === "simulation") {
      this.mountSimulationShell();
    }
  }

  mountSimulationShell() {
    this.bottomBarEl.classList.remove("hidden");

    this.mainEl.innerHTML = `
      <div class="h-full w-full flex flex-col justify-between overflow-hidden">
        <!-- MAIN WORKSPACE AREA: 3-column row on desktop (lg:), stacked 3D + tab drawer on mobile/tablet -->
        <div class="flex-1 flex flex-col lg:flex-row overflow-hidden relative min-h-0">

          <!-- 3D WEBGL WORKSPACE (order-1 on mobile so it stays hero at top, order-2 center on desktop!) -->
          <div id="workspace-container" class="order-1 lg:order-2 flex-1 w-full lg:w-auto lg:h-full relative min-w-0 min-h-[240px]"></div>

          <!-- MOBILE/TABLET DRAWER TAB BAR (hidden on lg+ desktop) -->
          <div id="mobile-panel-tabs" class="order-2 lg:hidden shrink-0 grid grid-cols-4 border-y border-slate-800 bg-slate-900 text-[11px] font-bold">
            <button data-mpanel="tools" class="btn-mpanel py-2 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors">
              <i class="fa-solid fa-boxes-stacked"></i><span>Tools</span>
            </button>
            <button data-mpanel="controls" class="btn-mpanel py-2 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors">
              <i class="fa-solid fa-sliders"></i><span>Controls</span>
            </button>
            <button data-mpanel="steps" class="btn-mpanel py-2 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors">
              <i class="fa-solid fa-list-check"></i><span>Steps</span>
            </button>
            <button data-mpanel="data" class="btn-mpanel py-2 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors">
              <i class="fa-solid fa-table"></i><span>Data</span>
            </button>
          </div>

          <!-- LEFT EQUIPMENT PANEL (desktop sidebar; mobile tab "tools") -->
          <div id="equipment-panel-container" class="order-3 lg:order-1 w-full lg:w-60 shrink-0 h-[39dvh] max-h-[340px] lg:max-h-none lg:h-full overflow-y-auto"></div>

          <!-- RIGHT PANEL: INSTRUCTIONS & CONTROLS (desktop sidebar; mobile tabs "steps" / "controls") -->
          <div id="right-side-panel" class="order-4 lg:order-3 w-full lg:w-80 shrink-0 h-[39dvh] max-h-[340px] lg:max-h-none lg:h-full flex flex-col lg:border-l border-slate-800 bg-slate-900/90 overflow-y-auto">
            <div id="instruction-panel-container" class="shrink-0"></div>
            <div id="control-panel-container" class="flex-1"></div>
          </div>

          <!-- BOTTOM TABBED DATA PANEL (desktop bottom row; mobile tab "data") -->
          <div id="bottom-tab-content" class="order-5 lg:hidden h-[39dvh] max-h-[340px] bg-slate-950/95 overflow-y-auto shrink-0 z-20"></div>
        </div>

        <!-- DESKTOP BOTTOM TABBED PANEL (moved into dedicated slot on lg+) -->
        <div id="bottom-tab-desktop" class="hidden lg:block h-44 border-t border-slate-800 bg-slate-950/95 overflow-y-auto shrink-0 z-20"></div>
      </div>
    `;

    // Bind mobile drawer tab switches
    this.mainEl.querySelectorAll(".btn-mpanel").forEach(btn => {
      btn.addEventListener("click", () => {
        this.state.mobilePanel = btn.getAttribute("data-mpanel");
        this.applyMobilePanelVisibility();
        this.updateBottomTabContent();
      });
    });

    const equipEl = document.getElementById("equipment-panel-container");
    const workEl = document.getElementById("workspace-container");
    const instEl = document.getElementById("instruction-panel-container");
    const ctrlEl = document.getElementById("control-panel-container");

    // 1. Mount permanent workspace shell FIRST, then attach Three.js WebGL canvas inside it
    this.workspaceComp = new WorkspaceCanvasComponent(workEl, {
      onStateChange: () => this.updateSimulationHUD()
    });
    const threeContainer = this.workspaceComp.getThreeContainer();

    // 2. Initialize Three.js scene engine on the persistent container
    this.threeEngine = new ThreeSceneEngine(
      threeContainer,
      () => this.updateSimulationHUD(),
      (action) => this.handleLabAction(action)
    );
    this.syncThreeState();

    // 3. Create Equipment, Instruction, and Control components ONCE
    this.equipmentComp = new EquipmentPanelComponent(equipEl, {
      onStateChange: () => this.updateSimulationHUD()
    });

    this.instructionCompPanel = new InstructionPanelComponent(instEl, {
      onShowHint: (hintText) => {
        const activeExp = getExperimentById(this.state.activeExperimentId);
        const physicsRes = this.computePhysicsResult();
        this.state.isLabMateOpen = true;
        this.labmateComp.handleUserQuestion(hintText, activeExp, physicsRes);
      }
    });

    this.controlComp = new ControlPanelComponent(ctrlEl, {
      onRecordReading: () => this.recordCurrentReading(),
      onStateChange: () => this.updateSimulationHUD(),
      onToggleTitrationFlow: () => this.toggleTitrationFlow(),
      onTriggerLabAction: (actionName) => {
        if (!this.ensureApparatusReady()) return;
        if (this.threeEngine) this.threeEngine.triggerLabAction(actionName);
      },
      onAutoWire: () => {
        if (!this.ensureApparatusReady()) return;
        if (this.threeEngine) this.threeEngine.autoConnectCircuit();
      },
      onUpdateExtraState: (update) => {
        if (!this.ensureApparatusReady()) return;
        // Guard titration drops until flask is under the burette nozzle AND burette is filled
        if (this.state.activeExperimentId === "acid-base-titration" && update.vBaseAdded !== undefined) {
          if (!this.isFlaskUnderNozzle()) {
            if (this.threeEngine) {
              this.threeEngine.setWiringFeedback("warning", "Place the Erlenmeyer Flask on the white tile beneath the burette nozzle first!");
            }
            return;
          }
          if (!this.state.extraState.buretteFilled) {
            if (this.threeEngine) {
              this.threeEngine.setWiringFeedback("warning", "Fill the burette with 0.1 M NaOH first! Drag the NaOH bottle onto the burette or click Fill Burette.");
            }
            return;
          }
        }
        // Track localized unmixed drops so swirling the flask feels like a real lab!
        if (this.state.activeExperimentId === "acid-base-titration" && update.vBaseAdded !== undefined) {
          const delta = update.vBaseAdded - (this.state.extraState.vBaseAdded ?? 0);
          if (delta > 0) {
            this.state.extraState.unmixedDrops = Math.min(10, (this.state.extraState.unmixedDrops ?? 0) + (delta >= 0.4 ? 1.5 : 0.7));
            if (this.state.extraState.hasIndicator && this.state.extraState.unmixedDrops >= 2.5 && this.threeEngine) {
              this.threeEngine.setWiringFeedback("info", "💡 Swirl / Shake the flask to mix the NaOH drops thoroughly and check if the pink persists!");
            }
          }
        }
        Object.assign(this.state.extraState, update);
        if (this.state.activeExperimentId === "chick-cells" && update.fineFocus !== undefined) {
          this.state.extraState.focusAdjusted = true;
          this.computePhysicsResult();
          this.syncThreeState();
          // Smooth in-place eyepiece update while scrolling Fine Focus (zero slider interruption!)
          if (this.controlComp) this.controlComp.render(getExperimentById(this.state.activeExperimentId), this.threeEngine, this.state.extraState);
          if (this.workspaceComp && this.threeEngine) {
            const mounted = this.threeEngine.getSceneObjects().some(o => o.equipmentId === "slide-chick" && o.isSnapped);
            this.workspaceComp.patchEyepieceLive(this.state.extraState, mounted);
          }
          return;
        }
        this.syncThreeState();
        this.updateSimulationHUD();
      }
    });

    this.applyMobilePanelVisibility();
    this.updateSimulationHUD();
    this.updateBottomTabContent();
  }

  applyMobilePanelVisibility() {
    const mp = this.state.mobilePanel || "tools";
    const equipEl = document.getElementById("equipment-panel-container");
    const rightEl = document.getElementById("right-side-panel");
    const instEl = document.getElementById("instruction-panel-container");
    const ctrlEl = document.getElementById("control-panel-container");
    const dataMobileEl = document.getElementById("bottom-tab-content");

    if (equipEl) {
      equipEl.classList.toggle("hidden", mp !== "tools");
      equipEl.classList.add("lg:block");
    }
    if (rightEl) {
      const showRight = mp === "controls" || mp === "steps";
      rightEl.classList.toggle("hidden", !showRight);
      rightEl.classList.add("lg:flex");
    }
    if (instEl) {
      instEl.classList.toggle("hidden", mp !== "steps");
      instEl.classList.add("lg:block");
    }
    if (ctrlEl) {
      ctrlEl.classList.toggle("hidden", mp !== "controls");
      ctrlEl.classList.add("lg:block");
    }
    if (dataMobileEl) {
      dataMobileEl.classList.toggle("hidden", mp !== "data");
    }

    // Highlight active mobile tab button
    document.querySelectorAll(".btn-mpanel").forEach(btn => {
      const active = btn.getAttribute("data-mpanel") === mp;
      btn.classList.toggle("text-cyan-400", active);
      btn.classList.toggle("border-cyan-400", active);
      btn.classList.toggle("bg-slate-800/60", active);
      btn.classList.toggle("text-slate-400", !active);
      btn.classList.toggle("border-transparent", !active);
    });
  }

  updateSimulationHUD() {
    if (this.state.currentView !== "simulation") return;
    const activeExp = getExperimentById(this.state.activeExperimentId);
    const physicsRes = this.computePhysicsResult();
    const readiness = this.getApparatusReadiness(activeExp);
    this.state.extraState.apparatusReadiness = readiness;
    const currentStepIndex = this.calculateCurrentStepIndex(activeExp);
    const steps = activeExp.guidedSteps || [];
    const currentStepEquipmentId = steps[currentStepIndex] ? steps[currentStepIndex].equipmentId : null;

    if (this.equipmentComp && !this.equipmentComp.activeDrag) {
      this.equipmentComp.render(activeExp, this.threeEngine, currentStepEquipmentId);
    }
    if (this.workspaceComp) {
      this.workspaceComp.render(activeExp, this.threeEngine, physicsRes, this.state.extraState);
    }
    if (this.instructionCompPanel) {
      this.instructionCompPanel.render(activeExp, this.threeEngine, currentStepIndex, this.state.activeMode, physicsRes);
    }
    if (this.controlComp) {
      this.controlComp.render(activeExp, this.threeEngine, this.state.extraState);
    }

    this.renderBottomBarNav();
    const typingInLabMate = document.activeElement && document.activeElement.id === "input-labmate-msg";
    if (!typingInLabMate) {
      this.labmateComp.render(activeExp, physicsRes, this.state.isLabMateOpen);
    }
  }

  updateBottomTabContent() {
    const isDesktop = window.innerWidth >= 1024;
    const target = isDesktop
      ? document.getElementById("bottom-tab-desktop")
      : document.getElementById("bottom-tab-content");
    if (!target) return;
    const activeExp = getExperimentById(this.state.activeExperimentId);

    if (this.state.activeTab === "observations") {
      const comp = new ObservationTableComponent(target, {
        onClearTable: () => {
          this.state.observations = [];
          this.updateSimulationHUD();
          this.updateBottomTabContent();
        },
        onExportCSV: () => this.exportObservationsCSV(activeExp),
        onDeleteObservation: (id) => {
          this.state.observations = this.state.observations.filter(o => o.id !== id);
          this.updateSimulationHUD();
          this.updateBottomTabContent();
        },
        onUpdateNote: (id, note) => {
          const obs = this.state.observations.find(o => o.id === id);
          if (obs) obs.notes = note;
        }
      });
      comp.render(this.state.observations, activeExp);
      return;
    }

    if (this.state.activeTab === "graph") {
      const comp = new GraphPanelComponent(target);
      comp.render(this.state.observations, activeExp);
      return;
    }

    target.innerHTML = `
      <div class="p-4 text-xs text-slate-300 space-y-2 leading-relaxed font-sans">
        <div>
          <span class="font-bold font-heading text-cyan-400 uppercase tracking-wider text-[10px]">Aim:</span>
          <p class="text-slate-200 mt-0.5">${activeExp.aim}</p>
        </div>
        <div>
          <span class="font-bold font-heading text-teal-400 uppercase tracking-wider text-[10px]">Theory:</span>
          <p class="text-slate-300 mt-0.5">${activeExp.theory}</p>
        </div>
        <div>
          <span class="font-bold font-heading text-emerald-400 uppercase tracking-wider text-[10px]">Expected Outcome:</span>
          <p class="text-emerald-200/90 mt-0.5">${activeExp.expectedOutcome || ""}</p>
        </div>
      </div>
    `;
  }

  renderBottomBarNav() {
    this.bottomBarEl.innerHTML = `
      <div class="flex items-center space-x-1.5 sm:space-x-2 text-[11px] sm:text-xs shrink-0">
        <button id="btn-tab-obs" class="px-2.5 sm:px-3 py-1.5 rounded-lg font-bold transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${this.state.activeTab === "observations" ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-slate-200"}">
          <i class="fa-solid fa-table"></i>
          <span>Obs (${this.state.observations.length})</span>
        </button>

        <button id="btn-tab-graph" class="px-2.5 sm:px-3 py-1.5 rounded-lg font-bold transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${this.state.activeTab === "graph" ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-slate-200"}">
          <i class="fa-solid fa-chart-line"></i>
          <span>Graph</span>
        </button>

        <button id="btn-tab-inst" class="px-2.5 sm:px-3 py-1.5 rounded-lg font-bold transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${this.state.activeTab === "instructions" ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-slate-200"}">
          <i class="fa-solid fa-book"></i>
          <span class="hidden sm:inline">Instructions Brief</span>
          <span class="sm:hidden">Brief</span>
        </button>
      </div>

      <div class="flex items-center space-x-2 text-[11px] sm:text-xs shrink-0">
        <button id="btn-toggle-labmate" class="px-2.5 sm:px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-bold flex items-center space-x-1.5 cursor-pointer whitespace-nowrap">
          <i class="fa-solid fa-robot"></i>
          <span>LabMate</span>
        </button>
      </div>
    `;

    const bObs = document.getElementById("btn-tab-obs");
    const bGraph = document.getElementById("btn-tab-graph");
    const bInst = document.getElementById("btn-tab-inst");
    const bLabMate = document.getElementById("btn-toggle-labmate");

    if (bObs) bObs.addEventListener("click", () => {
      this.state.activeTab = "observations";
      if (window.innerWidth < 1024) {
        this.state.mobilePanel = "data";
        this.applyMobilePanelVisibility();
      }
      this.renderBottomBarNav();
      this.updateBottomTabContent();
    });
    if (bGraph) bGraph.addEventListener("click", () => {
      this.state.activeTab = "graph";
      if (window.innerWidth < 1024) {
        this.state.mobilePanel = "data";
        this.applyMobilePanelVisibility();
      }
      this.renderBottomBarNav();
      this.updateBottomTabContent();
    });
    if (bInst) bInst.addEventListener("click", () => {
      this.state.activeTab = "instructions";
      if (window.innerWidth < 1024) {
        this.state.mobilePanel = "data";
        this.applyMobilePanelVisibility();
      }
      this.renderBottomBarNav();
      this.updateBottomTabContent();
    });
    if (bLabMate) bLabMate.addEventListener("click", () => {
      this.state.isLabMateOpen = !this.state.isLabMateOpen;
      this.updateSimulationHUD();
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new LabSphereApp();
});
