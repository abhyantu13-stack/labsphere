/* ==========================================================================
   LABSPHERE — CORE 3 EXPERIMENT LIBRARY COMPONENT
   Displays the 3 core 3D interactive virtual laboratory experiments:
   1. Ohm's Law (Physics)
   2. Acid-Base Titration (Chemistry)
   3. Microscopic Study of Chick Epithelial Cells (Biology)
   ========================================================================== */

export class ExperimentLibraryComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
    this.activeCategoryFilter = "all";
  }

  render(experiments = []) {
    const filtered = this.activeCategoryFilter === "all"
      ? experiments
      : experiments.filter(e => e.category.toLowerCase().includes(this.activeCategoryFilter));

    let html = `
      <div class="h-full w-full overflow-y-auto p-4 sm:p-8 space-y-5 sm:space-y-8 bg-slate-950 select-none">
        
        <!-- HERO SECTION -->
        <div class="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-slate-800 p-5 sm:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between">
          <div class="space-y-3 sm:space-y-4 max-w-2xl z-10">
            <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              <i class="fa-solid fa-cube text-cyan-400"></i>
              <span>Interactive 3D WebGL Virtual Laboratory</span>
            </div>
            <h1 class="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight font-heading text-slate-100">
              Direct 3D Manipulation. <span class="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400">Real Science.</span>
            </h1>
            <p class="text-slate-400 text-xs sm:text-sm leading-relaxed font-sans">
              Select one of the three core 3D experiments below, build real apparatus setups inside your 3D WebGL laboratory, record dynamic measurements, and analyze outcomes.
            </p>
          </div>

          <div class="hidden md:flex items-center justify-center p-6 relative">
            <div class="w-32 h-32 rounded-full bg-cyan-500/10 blur-2xl absolute"></div>
            <i class="fa-solid fa-flask-vial text-7xl text-cyan-400/80 drop-shadow-[0_0_20px_rgba(6,182,212,0.4)] animate-pulse"></i>
          </div>
        </div>

        <!-- CATEGORY FILTER TABS -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 sm:pb-4">
          <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 pb-1 sm:pb-0">
            <button data-filter="all" class="btn-filter-tab shrink-0 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${this.activeCategoryFilter === "all" ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/25" : "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"}">
              All 3 Core Labs
            </button>
            <button data-filter="physics" class="btn-filter-tab shrink-0 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${this.activeCategoryFilter === "physics" ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/25" : "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"}">
              <i class="fa-solid fa-bolt mr-1.5 text-cyan-400"></i> Physics
            </button>
            <button data-filter="chemistry" class="btn-filter-tab shrink-0 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${this.activeCategoryFilter === "chemistry" ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25" : "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"}">
              <i class="fa-solid fa-flask mr-1.5 text-emerald-400"></i> Chemistry
            </button>
            <button data-filter="biology" class="btn-filter-tab shrink-0 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${this.activeCategoryFilter === "biology" ? "bg-indigo-500 text-slate-950 shadow-lg shadow-indigo-500/25" : "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"}">
              <i class="fa-solid fa-microscope mr-1.5 text-indigo-400"></i> Biology
            </button>
          </div>

          <span class="hidden sm:inline text-xs text-slate-500 font-medium">
            3 Primary Experiments Available
          </span>
        </div>

        <!-- 3 EXPERIMENT CARDS GRID -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 pb-4">
          ${filtered.map(exp => this.renderExperimentCard(exp)).join('')}
        </div>

      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents(experiments);
  }

  renderExperimentCard(exp) {
    return `
      <div class="glass-card rounded-2xl p-6 flex flex-col justify-between border border-slate-800 hover:border-cyan-500/50 transition-all hover:scale-[1.02] shadow-2xl relative overflow-hidden group">
        
        <div class="space-y-4">
          <!-- TOP BADGE & ICON -->
          <div class="flex items-center justify-between">
            <span class="px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              ${exp.category}
            </span>
            <div class="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 text-lg">
              <i class="fa-solid ${exp.icon}"></i>
            </div>
          </div>

          <!-- TITLE & AIM -->
          <div>
            <h3 class="font-heading font-bold text-lg text-slate-100 group-hover:text-cyan-400 transition-colors">
              ${exp.title}
            </h3>
            <p class="text-slate-400 text-xs mt-2 leading-relaxed font-sans">
              ${exp.aim}
            </p>
          </div>

          <!-- REQUIRED APPARATUS SUMMARY -->
          <div class="pt-2">
            <span class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">Required 3D Apparatus:</span>
            <div class="flex flex-wrap gap-1.5">
              ${exp.requiredEquipment.map(eq => `
                <span class="px-2 py-1 rounded-md bg-slate-900/90 border border-slate-800 text-[10px] text-slate-300 font-mono">
                  ${eq.name}
                </span>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- START EXPERIMENT BUTTON -->
        <div class="pt-6 mt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
          <button data-id="${exp.id}" class="btn-start-exp flex-1 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs shadow-sm transition-all text-center flex items-center justify-center space-x-2 cursor-pointer active:scale-95">
            <i class="fa-solid fa-cube pointer-events-none"></i>
            <span class="pointer-events-none">START 3D LAB</span>
            <i class="fa-solid fa-arrow-right ml-1 pointer-events-none"></i>
          </button>
        </div>

      </div>
    `;
  }

  attachEvents(experiments) {
    const filterBtns = this.container.querySelectorAll(".btn-filter-tab");
    filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        this.activeCategoryFilter = btn.getAttribute("data-filter");
        this.render(experiments);
      });
    });

    const startBtns = this.container.querySelectorAll(".btn-start-exp");
    startBtns.forEach(btn => {
      btn.addEventListener("click", (e) => {
        const cardBtn = e.target.closest(".btn-start-exp");
        const id = cardBtn ? cardBtn.getAttribute("data-id") : null;
        if (id && this.callbacks.onSelectExperiment) {
          this.callbacks.onSelectExperiment(id);
        }
      });
    });
  }
}
