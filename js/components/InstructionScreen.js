/* ==========================================================================
   LABSPHERE — INSTRUCTION SCREEN COMPONENT
   Comprehensive pre-lab briefing page displayed prior to simulation launch.
   ========================================================================== */

export class InstructionScreenComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks; // { onStartExperiment, onBackToLibrary }
  }

  render(experiment) {
    if (!experiment) return;

    let html = `
      <div class="h-full w-full overflow-y-auto p-8 bg-slate-950 flex flex-col items-center">
        
        <div class="max-w-4xl w-full space-y-8 bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl relative">
          
          <!-- TOP HEADER BAR -->
          <div class="flex items-center justify-between border-b border-slate-800 pb-6">
            <div class="space-y-1">
              <div class="flex items-center space-x-3">
                <span class="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  ${experiment.subject}
                </span>
                <span class="text-xs text-slate-400 font-medium">
                  <i class="fa-regular fa-clock mr-1 text-slate-500"></i> ${experiment.duration}
                </span>
                <span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                  ${experiment.difficulty}
                </span>
              </div>
              <h1 class="font-heading font-extrabold text-3xl text-slate-100 tracking-tight pt-2">
                ${experiment.title}
              </h1>
            </div>

            <button id="btn-back-lib-top" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors flex items-center space-x-2">
              <i class="fa-solid fa-arrow-left"></i>
              <span>Back to Library</span>
            </button>
          </div>

          <!-- SECTIONS GRID -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <!-- LEFT COLUMN: AIM & THEORY -->
            <div class="md:col-span-2 space-y-6">
              
              <!-- AIM -->
              <div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-2">
                <div class="flex items-center space-x-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
                  <i class="fa-solid fa-bullseye"></i>
                  <span>1. Aim of Experiment</span>
                </div>
                <p class="text-slate-200 text-sm font-medium leading-relaxed">
                  ${experiment.aim}
                </p>
              </div>

              <!-- THEORY -->
              <div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-2">
                <div class="flex items-center space-x-2 text-teal-400 font-bold text-xs uppercase tracking-wider">
                  <i class="fa-solid fa-book-bookmark"></i>
                  <span>2. Scientific Theory & Equations</span>
                </div>
                <p class="text-slate-300 text-xs leading-relaxed font-sans">
                  ${experiment.theory}
                </p>
              </div>

              <!-- PROCEDURE -->
              <div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div class="flex items-center space-x-2 text-indigo-400 font-bold text-xs uppercase tracking-wider">
                  <i class="fa-solid fa-list-check"></i>
                  <span>3. Experimental Procedure</span>
                </div>
                <ol class="space-y-2 text-xs text-slate-300 list-decimal list-inside leading-relaxed font-sans">
                  ${experiment.procedure.map(step => `
                    <li class="pl-1"><span class="text-slate-200">${step}</span></li>
                  `).join('')}
                </ol>
              </div>

            </div>

            <!-- RIGHT COLUMN: EQUIPMENT, VARIABLES, PRECAUTIONS -->
            <div class="space-y-6">
              
              <!-- VARIABLES -->
              <div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div class="flex items-center space-x-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                  <i class="fa-solid fa-sliders"></i>
                  <span>Experimental Variables</span>
                </div>
                <div class="space-y-2 text-xs font-mono">
                  <div>
                    <span class="text-slate-500 block text-[10px] uppercase font-sans">Independent Variable:</span>
                    <span class="text-amber-300 font-semibold">${experiment.variables.independent}</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block text-[10px] uppercase font-sans">Dependent Variable:</span>
                    <span class="text-cyan-300 font-semibold">${experiment.variables.dependent}</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block text-[10px] uppercase font-sans">Control Variables:</span>
                    <span class="text-slate-300">${experiment.variables.control}</span>
                  </div>
                </div>
              </div>

              <!-- REQUIRED APPARATUS -->
              <div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div class="flex items-center space-x-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                  <i class="fa-solid fa-toolbox"></i>
                  <span>Required Equipment</span>
                </div>
                <div class="space-y-2">
                  ${experiment.requiredEquipment.map(eq => `
                    <div class="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                      <div class="flex items-center space-x-2">
                        <i class="fa-solid ${eq.icon} text-cyan-400 w-4 text-center"></i>
                        <span class="text-slate-200 font-medium">${eq.name}</span>
                      </div>
                      <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">${eq.category}</span>
                    </div>
                  `).join('')}
                </div>
              </div>

              <!-- PRECAUTIONS -->
              <div class="bg-slate-950/60 border border-rose-500/20 rounded-2xl p-5 space-y-2">
                <div class="flex items-center space-x-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
                  <i class="fa-solid fa-triangle-exclamation"></i>
                  <span>Precautions & Safety</span>
                </div>
                <ul class="space-y-1.5 text-xs text-slate-300 list-disc list-inside leading-relaxed font-sans">
                  ${experiment.precautions.map(p => `<li>${p}</li>`).join('')}
                </ul>
              </div>

            </div>

          </div>

          <!-- BOTTOM ACTION CTA BAR -->
          <div class="pt-6 border-t border-slate-800 flex items-center justify-between">
            <div class="text-xs text-slate-400">
              <i class="fa-solid fa-circle-info text-cyan-400 mr-1.5"></i>
              Instructions remain accessible anytime inside the virtual lab notebook.
            </div>

            <button id="btn-start-simulation-now" class="px-8 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-400 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-slate-950 font-extrabold text-sm uppercase tracking-wider shadow-xl shadow-cyan-500/30 hover:scale-105 transition-all flex items-center space-x-2">
              <span>START EXPERIMENT</span>
              <i class="fa-solid fa-play text-xs"></i>
            </button>
          </div>

        </div>

      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents(experiment);
  }

  attachEvents(experiment) {
    const btnBack = this.container.querySelector("#btn-back-lib-top");
    const btnStart = this.container.querySelector("#btn-start-simulation-now");

    if (btnBack) {
      btnBack.addEventListener("click", () => {
        if (this.callbacks.onBackToLibrary) this.callbacks.onBackToLibrary();
      });
    }

    if (btnStart) {
      btnStart.addEventListener("click", () => {
        if (this.callbacks.onStartExperiment) this.callbacks.onStartExperiment(experiment.id);
      });
    }
  }
}
