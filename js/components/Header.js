/* ==========================================================================
   LABSPHERE — HEADER COMPONENT
   Main navigation, active experiment title, category filter badge, lab mode toggle,
   and workspace control actions.
   ========================================================================== */

export class HeaderComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
  }

  render(state = {}) {
    const { currentView, activeExperiment, activeMode = "guided" } = state;
    const category = activeExperiment ? (activeExperiment.category || activeExperiment.subject || "Physics") : "Physics";

    let html = `
      <!-- LEFT BRANDING & NAVIGATION -->
      <div class="flex items-center gap-2 sm:gap-3 min-w-0">
        <button id="btn-home-logo" class="flex items-center space-x-2 sm:space-x-3 text-left focus:outline-none group cursor-pointer shrink-0">
          <div class="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center group-hover:border-slate-500 transition-colors">
            <i class="fa-solid fa-atom text-slate-100 text-sm sm:text-base"></i>
          </div>
          <div class="${currentView === "simulation" ? "hidden sm:block" : "block"}">
            <span class="font-heading font-semibold text-base sm:text-lg tracking-wide text-slate-100">
              LABSPHERE
            </span>
            <span class="hidden xl:block text-[10px] font-normal uppercase tracking-widest text-slate-500 -mt-0.5">
              3D Virtual Lab
            </span>
          </div>
        </button>

        ${activeExperiment && currentView !== "library" ? `
          <div class="hidden sm:block h-6 w-px bg-slate-800 shrink-0"></div>
          <button id="btn-back-library" title="Back to 3D Library" class="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-800 text-slate-200 text-xs font-medium border border-slate-700/70 transition-colors cursor-pointer shrink-0">
            <i class="fa-solid fa-boxes-stacked text-cyan-400"></i>
            <span class="hidden sm:inline">3D Library</span>
          </button>
          <div class="hidden lg:block h-6 w-px bg-slate-800 shrink-0"></div>
          <div class="hidden md:flex items-center space-x-2 min-w-0">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${this.getCategoryBadgeClass(category)}">
              ${category}
            </span>
            <h2 class="hidden lg:block font-heading font-bold text-slate-200 text-sm max-w-xs truncate">
              ${activeExperiment.title}
            </h2>
          </div>
        ` : ''}
      </div>

      <!-- CENTER / RIGHT ACTIONS -->
      <div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        ${currentView === "simulation" ? `
          <!-- LAB MODE SELECTOR (shown on lg+ desktops so 768px tablet header never overlaps!) -->
          <div class="hidden lg:flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button data-mode="guided" class="btn-mode-toggle px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${activeMode === "guided" ? "bg-slate-200 text-slate-950 font-semibold" : "text-slate-400 hover:text-slate-200"}">
              <i class="fa-solid fa-route mr-1"></i> Guided
            </button>
            <button data-mode="explore" class="btn-mode-toggle px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${activeMode === "explore" ? "bg-slate-200 text-slate-950 font-semibold" : "text-slate-400 hover:text-slate-200"}">
              <i class="fa-solid fa-compass mr-1"></i> Explore
            </button>
            <button data-mode="challenge" class="btn-mode-toggle px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${activeMode === "challenge" ? "bg-slate-200 text-slate-950 font-semibold" : "text-slate-400 hover:text-slate-200"}">
              <i class="fa-solid fa-trophy mr-1"></i> Challenge
            </button>
          </div>

          <!-- RESET LAB BUTTON -->
          <button id="btn-reset-lab" title="Reset 3D Lab" class="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer">
            <i class="fa-solid fa-rotate-left"></i>
            <span class="hidden xl:inline">RESET 3D LAB</span>
            <span class="xl:hidden">Reset</span>
          </button>

          <!-- OPEN NOTEBOOK -->
          <button id="btn-open-notebook" title="Lab Notebook" class="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer">
            <i class="fa-solid fa-book-open"></i>
            <span class="hidden sm:inline">Notebook</span>
          </button>
        ` : ''}

        <!-- FULLSCREEN TOGGLE -->
        <button id="btn-fullscreen" title="Fullscreen" class="hidden sm:flex p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700/50 text-xs transition-colors cursor-pointer">
          <i class="fa-solid fa-expand"></i>
        </button>
      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents();
  }

  getCategoryBadgeClass(category) {
    const cat = (category || "").toLowerCase();
    if (cat.includes("physics")) return "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40";
    if (cat.includes("chemistry")) return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
    if (cat.includes("biology") || cat.includes("botany")) return "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40";
    return "bg-slate-700 text-slate-300";
  }

  attachEvents() {
    const btnHome = this.container.querySelector("#btn-home-logo");
    const btnBackLib = this.container.querySelector("#btn-back-library");
    const btnReset = this.container.querySelector("#btn-reset-lab");
    const btnNotebook = this.container.querySelector("#btn-open-notebook");
    const btnFullscreen = this.container.querySelector("#btn-fullscreen");
    const modeBtns = this.container.querySelectorAll(".btn-mode-toggle");

    if (btnHome) btnHome.addEventListener("click", () => this.callbacks.onNavigateToLibrary && this.callbacks.onNavigateToLibrary());
    if (btnBackLib) btnBackLib.addEventListener("click", () => this.callbacks.onNavigateToLibrary && this.callbacks.onNavigateToLibrary());
    if (btnReset) btnReset.addEventListener("click", () => this.callbacks.onResetLab && this.callbacks.onResetLab());
    if (btnNotebook) btnNotebook.addEventListener("click", () => this.callbacks.onOpenNotebook && this.callbacks.onOpenNotebook());

    if (btnFullscreen) {
      btnFullscreen.addEventListener("click", () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(err => console.log(err));
        } else {
          document.exitFullscreen().catch(err => console.log(err));
        }
      });
    }

    modeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-mode");
        if (this.callbacks.onModeChange) this.callbacks.onModeChange(mode);
      });
    });
  }
}
