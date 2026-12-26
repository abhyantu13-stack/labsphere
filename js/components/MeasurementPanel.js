/* ==========================================================================
   LABSPHERE — MEASUREMENT PANEL COMPONENT
   Displays digital instruments and measurement outputs calculated directly
   from the simulation model.
   ========================================================================== */

export class MeasurementPanelComponent {
  constructor(containerElement) {
    this.container = containerElement;
  }

  render(experiment, physicsResult, extraState = {}) {
    if (!experiment) return;

    let html = `
      <div class="bg-slate-900/90 border-t border-slate-800 p-3 px-6 flex items-center justify-between font-mono text-xs">
        <div class="flex items-center space-x-6">
          <span class="text-slate-400 font-sans font-bold flex items-center">
            <i class="fa-solid fa-gauge-high text-cyan-400 mr-2"></i> INSTRUMENTS:
          </span>

          ${this.renderInstrumentOutputs(experiment, physicsResult, extraState)}
        </div>

        <div class="text-[10px] text-slate-500 font-sans">
          Deterministic Simulation Model Active
        </div>
      </div>
    `;

    this.container.innerHTML = html;
  }

  renderInstrumentOutputs(experiment, physicsResult, extraState) {
    const id = experiment.id;

    if (id === "ohms-law") {
      const v = physicsResult && physicsResult.isComplete && !physicsResult.isOpen ? physicsResult.voltmeterReading : 0.00;
      const i = physicsResult && physicsResult.isComplete && !physicsResult.isOpen ? physicsResult.current : 0.00;
      const r = physicsResult ? physicsResult.resistance : 100.0;

      return `
        <div class="flex items-center space-x-4">
          <div class="led-display px-3 py-1 rounded border border-cyan-500/30 text-cyan-400 font-bold">
            VOLTAGE: ${v.toFixed(2)} V
          </div>
          <div class="led-display px-3 py-1 rounded border border-emerald-500/30 text-emerald-400 font-bold">
            CURRENT: ${i.toFixed(3)} A
          </div>
          <div class="led-display px-3 py-1 rounded border border-amber-500/30 text-amber-400 font-bold">
            RESISTANCE: ${r.toFixed(1)} Ω
          </div>
        </div>
      `;
    }

    if (id === "simple-pendulum") {
      const l = extraState.length || 0.50;
      const res = extraState.pendulumResult || { period: 1.42, periodSquared: 2.016, oscillations: 0 };
      
      return `
        <div class="flex items-center space-x-4">
          <div class="led-display px-3 py-1 rounded border border-cyan-500/30 text-cyan-400 font-bold">
            LENGTH L: ${l.toFixed(2)} m
          </div>
          <div class="led-display px-3 py-1 rounded border border-emerald-500/30 text-emerald-400 font-bold">
            PERIOD T: ${res.period.toFixed(2)} s
          </div>
          <div class="led-display px-3 py-1 rounded border border-amber-500/30 text-amber-400 font-bold">
            T²: ${res.periodSquared.toFixed(3)} s²
          </div>
        </div>
      `;
    }

    if (id === "prism-refraction") {
      const inc = extraState.incidentAngle || 45;
      const res = extraState.opticsResult || { refractionAngle1: 27.6, emergenceAngle: 45, deviationAngle: 30 };
      
      return `
        <div class="flex items-center space-x-4">
          <div class="led-display px-3 py-1 rounded border border-rose-500/30 text-rose-400 font-bold">
            INCIDENT i: ${inc}°
          </div>
          <div class="led-display px-3 py-1 rounded border border-amber-500/30 text-amber-400 font-bold">
            REFRACTION r1: ${res.refractionAngle1}°
          </div>
          <div class="led-display px-3 py-1 rounded border border-violet-500/30 text-violet-400 font-bold">
            DEVIATION δ: ${res.deviationAngle}°
          </div>
        </div>
      `;
    }

    if (id === "acid-base-titration") {
      const vAdd = extraState.vBaseAdded || 0;
      const titRes = extraState.titrationResult || { pH: 1.0, calculatedMAcid: 0.0 };

      return `
        <div class="flex items-center space-x-4">
          <div class="led-display px-3 py-1 rounded border border-cyan-500/30 text-cyan-400 font-bold">
            TITRE BASE: ${vAdd.toFixed(2)} mL
          </div>
          <div class="led-display px-3 py-1 rounded border border-pink-500/30 text-pink-400 font-bold">
            pH METER: ${titRes.pH.toFixed(2)}
          </div>
          <div class="led-display px-3 py-1 rounded border border-emerald-500/30 text-emerald-400 font-bold">
            CALC. ACID M: ${titRes.calculatedMAcid.toFixed(3)} M
          </div>
        </div>
      `;
    }

    return `
      <div class="text-slate-400">
        System Normal
      </div>
    `;
  }
}
