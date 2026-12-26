/* ==========================================================================
   LABSPHERE — LAB NOTEBOOK COMPONENT
   Drawer modal with 6 persistent tabs: Instructions, Observations,
   Calculations, Notes, Graph, Result, and Evaluation breakdown.
   ========================================================================== */

export class LabNotebookComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
    this.activeTab = "instructions";
  }

  render(experiment, observations = [], physicsResult, isOpen = false) {
    if (!this.container) return;

    if (!isOpen) {
      this.container.classList.add("translate-x-full");
      return;
    }

    this.container.classList.remove("translate-x-full");

    let html = `
      <!-- DRAWER HEADER -->
      <div class="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center space-x-3">
          <i class="fa-solid fa-book-open text-cyan-400 text-lg"></i>
          <div>
            <h3 class="font-heading font-bold text-base text-slate-100">
              LAB NOTEBOOK
            </h3>
            <span class="text-xs text-slate-400 font-mono">${experiment ? experiment.title : 'Experiment'}</span>
          </div>
        </div>

        <div class="flex items-center space-x-2">
          <button id="btn-generate-report-pdf" class="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-bold shadow-md shadow-cyan-500/20">
            <i class="fa-solid fa-file-pdf mr-1"></i> Generate PDF Report
          </button>

          <button id="btn-close-notebook" class="text-slate-500 hover:text-slate-200 text-lg p-1.5">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>

      <!-- TABS HEADER BAR -->
      <div class="flex items-center space-x-1 p-2 bg-slate-950 border-b border-slate-800 text-xs overflow-x-auto">
        ${[
          { id: "instructions", label: "Instructions", icon: "fa-file-lines" },
          { id: "observations", label: "Observations", icon: "fa-table" },
          { id: "calculations", label: "Calculations", icon: "fa-calculator" },
          { id: "graph", label: "Graph", icon: "fa-chart-line" },
          { id: "evaluation", label: "Evaluation", icon: "fa-award" }
        ].map(t => `
          <button data-tab="${t.id}" class="btn-notebook-tab px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center space-x-1.5 ${this.activeTab === t.id ? "bg-cyan-500 text-slate-950 shadow-md" : "text-slate-400 hover:text-slate-200"}">
            <i class="fa-solid ${t.icon}"></i>
            <span>${t.label}</span>
          </button>
        `).join('')}
      </div>

      <!-- TAB CONTENT BODY -->
      <div class="flex-1 p-6 overflow-y-auto space-y-6">
        ${this.renderTabContent(experiment, observations, physicsResult)}
      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents(experiment, observations, physicsResult);
  }

  renderTabContent(experiment, observations, physicsResult) {
    if (!experiment) return '';

    if (this.activeTab === "instructions") {
      return `
        <div class="space-y-4 text-xs text-slate-300 leading-relaxed font-sans">
          <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <h4 class="font-heading font-bold text-cyan-400 uppercase text-xs">Aim</h4>
            <p>${experiment.aim}</p>
          </div>
          <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <h4 class="font-heading font-bold text-teal-400 uppercase text-xs">Theory</h4>
            <p>${experiment.theory}</p>
          </div>
        </div>
      `;
    }

    if (this.activeTab === "observations") {
      const formatObs = (o) => {
        if (experiment.id === "ohms-law") return `${Number(o.voltage ?? 0).toFixed(2)} V | ${Number(o.current ?? 0).toFixed(4)} A | ${Number(o.resistance ?? 0).toFixed(1)} Ω`;
        if (experiment.id === "acid-base-titration") return `${Number(o.vBase ?? 0).toFixed(2)} mL | pH ${Number(o.pH ?? 0).toFixed(2)} | ${Number(o.mAcid ?? 0).toFixed(4)} M`;
        if (experiment.id === "chick-cells") return `${o.mag || "10×"} | ${o.clarity || "—"} | ${o.val || ""}`;
        return o.val || "Recorded";
      };

      return `
        <div class="space-y-4">
          <h4 class="font-heading font-bold text-sm text-cyan-400">Recorded Data Entries (${observations.length})</h4>
          <div class="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 text-xs font-mono">
            <table class="w-full text-left">
              <thead class="bg-slate-900 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th class="p-3">#</th>
                  <th class="p-3">Measurement</th>
                  <th class="p-3">Notes</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800 text-slate-300">
                ${observations.length === 0 ? `
                  <tr><td colspan="3" class="p-4 text-center text-slate-500 italic">No readings logged yet.</td></tr>
                ` : observations.map((o, idx) => `
                  <tr>
                    <td class="p-3 font-bold text-cyan-400">${idx + 1}</td>
                    <td class="p-3">${formatObs(o)}</td>
                    <td class="p-3">${o.notes || '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (this.activeTab === "calculations") {
      if (experiment.id === "ohms-law") {
        const valid = observations.filter(o => o.current > 0);
        const meanR = valid.length ? (valid.reduce((acc, o) => acc + o.voltage / o.current, 0) / valid.length) : (physicsResult ? physicsResult.resistance : 100);
        return `
          <div class="space-y-4 text-xs font-mono">
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <h4 class="font-heading font-bold text-cyan-400 uppercase">Ohm's Law Formula: R = V / I</h4>
              <p class="text-slate-300 font-sans">Mean Resistance from ${valid.length} active reading(s):</p>
              <div class="text-2xl font-extrabold text-amber-400">${meanR.toFixed(1)} Ω</div>
            </div>
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 space-y-1">
              <div>Current V: <strong class="text-cyan-300">${Number(physicsResult?.voltmeterReading ?? 0).toFixed(2)} V</strong></div>
              <div>Current I: <strong class="text-emerald-300">${Number(physicsResult?.ammeterReading ?? 0).toFixed(4)} A</strong></div>
            </div>
          </div>
        `;
      }
      if (experiment.id === "acid-base-titration") {
        const vEq = physicsResult?.vBaseAdded ?? 0;
        const mAcid = physicsResult?.calculatedMAcid ?? 0;
        return `
          <div class="space-y-4 text-xs font-mono">
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <h4 class="font-heading font-bold text-emerald-400 uppercase">Neutralization: M₁V₁ = M₂V₂</h4>
              <p class="text-slate-300">M₁ = (0.10 M × ${Number(vEq).toFixed(2)} mL) / 20.0 mL</p>
              <div class="text-2xl font-extrabold text-cyan-400">M₁ = ${Number(mAcid).toFixed(4)} M</div>
              <p class="text-slate-400 font-sans">True equivalence point occurs at 20.00 mL (pH 7.00); phenolphthalein turns faint pink at pH 8.2–10.0.</p>
            </div>
          </div>
        `;
      }
      return `
        <div class="space-y-4 text-xs font-mono">
          <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <h4 class="font-heading font-bold text-indigo-400 uppercase">Total Magnification = Ocular × Objective</h4>
            <p class="text-slate-300">10× Ocular × ${physicsResult?.magnification ?? 10}× Objective</p>
            <div class="text-2xl font-extrabold text-cyan-400">${(physicsResult?.magnification ?? 10) * 10}× Total</div>
          </div>
        </div>
      `;
    }

    if (this.activeTab === "graph") {
      return `
        <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
          <h4 class="font-heading font-bold text-cyan-400 uppercase">Graph Preview</h4>
          <p class="text-slate-300">Recorded points available: <strong class="text-cyan-300">${observations.length}</strong>. Close the notebook and open the bottom <strong>Graph</strong> tab to view the full interactive Chart.js plot.</p>
        </div>
      `;
    }

    if (this.activeTab === "evaluation") {
      const score = Math.min(100, 70 + (observations.length * 5) + (physicsResult && physicsResult.isComplete ? 15 : 0));
      return `
        <div class="space-y-6 text-center">
          <div class="p-6 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-cyan-500/30 space-y-2">
            <span class="text-xs uppercase tracking-wider text-slate-400 block font-bold">Experiment Score</span>
            <span class="text-5xl font-extrabold font-heading text-cyan-400">${score} / 100</span>
          </div>

          <div class="space-y-2 text-left text-xs">
            <div class="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center justify-between">
              <span>✓ Apparatus Setup</span>
              <span class="font-bold">PASSED</span>
            </div>
            <div class="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 flex items-center justify-between">
              <span>✓ Observation Logging (${observations.length} readings)</span>
              <span class="font-bold">${observations.length >= 3 ? "EXCELLENT" : "INCOMPLETE"}</span>
            </div>
          </div>
        </div>
      `;
    }

    return `<div class="text-xs text-slate-400">Content loading...</div>`;
  }

  attachEvents(experiment, observations, physicsResult) {
    const btnClose = this.container.querySelector("#btn-close-notebook");
    const btnPdf = this.container.querySelector("#btn-generate-report-pdf");
    const tabBtns = this.container.querySelectorAll(".btn-notebook-tab");

    if (btnClose) {
      btnClose.addEventListener("click", () => {
        if (this.callbacks.onClose) this.callbacks.onClose();
      });
    }

    if (btnPdf) {
      btnPdf.addEventListener("click", () => {
        if (this.callbacks.onGeneratePDF) this.callbacks.onGeneratePDF();
      });
    }

    tabBtns.forEach(b => {
      b.addEventListener("click", () => {
        this.activeTab = b.getAttribute("data-tab");
        this.render(experiment, observations, physicsResult, true);
      });
    });
  }
}
