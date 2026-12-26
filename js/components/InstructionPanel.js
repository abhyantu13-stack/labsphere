/* ==========================================================================
   LABSPHERE — INSTRUCTION PANEL COMPONENT
   Right sidebar top section displaying guided step-by-step instructions,
   completion checklists, equipment highlights, hints, and wiring guides.
   ========================================================================== */

export class InstructionPanelComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
  }

  render(experiment, dragEngine, currentStepIndex = 0, activeMode = "guided", physicsResult = null) {
    if (!experiment) return;

    const steps = experiment.guidedSteps || [];
    const totalSteps = steps.length;
    const currentStep = steps[Math.min(currentStepIndex, totalSteps - 1)] || steps[0];
    const isFinalStep = currentStepIndex >= totalSteps - 1;
    const phaseLabel = isFinalStep
      ? (experiment.id === "ohms-law" ? "Wiring Phase" : experiment.id === "acid-base-titration" ? "Titration Phase" : "Observation Phase")
      : "Assembly Phase";

    let html = `
      <div class="space-y-3 p-3 bg-slate-900/90 border-b border-slate-800 rounded-b-xl select-none">
        
        <!-- INSTRUCTION HEADER -->
        <div class="flex items-center justify-between pb-2 border-b border-slate-800">
          <div class="flex items-center space-x-2">
            <i class="fa-solid fa-book-open text-cyan-400 text-sm"></i>
            <h3 class="font-heading font-bold text-xs uppercase tracking-wider text-slate-200">
              EXPERIMENT INSTRUCTIONS
            </h3>
          </div>
          <span class="text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase ${activeMode === "guided" ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30" : activeMode === "explore" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">
            ${activeMode} Mode
          </span>
        </div>

        ${activeMode === "guided" ? `
          <!-- CURRENT STEP COUNTER & CARD -->
          <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider">
                STEP ${Math.min(currentStepIndex + 1, totalSteps)} OF ${totalSteps}
              </span>
              <span class="text-[10px] text-slate-500">
                ${phaseLabel}
              </span>
            </div>

            <h4 class="font-heading font-bold text-xs text-slate-100">
              ${currentStep.title}
            </h4>

            <p class="text-[11px] text-slate-300 leading-relaxed font-sans">
              ${currentStep.desc}
            </p>
          </div>

          <!-- CHECKLIST PROGRESS -->
          <div class="space-y-1.5 pt-1">
            <span class="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Assembly Checklist:
            </span>
            <div class="space-y-1 max-h-36 overflow-y-auto pr-1">
              ${steps.map((st, idx) => {
                const isDone = idx < currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                return `
                  <div class="flex items-center justify-between p-1.5 rounded-lg text-[11px] transition-colors ${isCurrent ? "bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40" : isDone ? "bg-slate-950/60 text-emerald-400 font-medium" : "bg-slate-950/30 text-slate-500"}">
                    <div class="flex items-center space-x-2 truncate">
                      <i class="fa-solid ${isDone ? "fa-circle-check text-emerald-400" : isCurrent ? "fa-arrow-right-long text-cyan-400 animate-pulse" : "fa-circle text-slate-700"} text-xs"></i>
                      <span class="truncate">${st.title}</span>
                    </div>
                    ${isDone ? `<span class="text-[9px] text-emerald-400 font-mono">Done</span>` : isCurrent ? `<span class="text-[9px] text-cyan-400 font-mono animate-pulse">Active</span>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- EDUCATIONAL DIAGNOSTIC / WARNING ALERT -->
          ${physicsResult && physicsResult.errors && physicsResult.errors.length > 0 ? `
            <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] space-y-1">
              <div class="font-bold flex items-center">
                <i class="fa-solid fa-triangle-exclamation mr-1 text-amber-400"></i> Setup Warning:
              </div>
              <p class="text-amber-200 leading-snug">
                ${physicsResult.errors[0]}
              </p>
            </div>
          ` : ''}

          <!-- HINT & HELP BUTTON -->
          <div class="pt-2 flex items-center justify-between">
            <button id="btn-show-step-hint" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold border border-slate-700 transition-colors flex items-center space-x-1.5">
              <i class="fa-solid fa-lightbulb text-amber-400"></i>
              <span>Show Hint</span>
            </button>
            <span class="text-[10px] text-slate-500">Auto-Detects Drops</span>
          </div>
        ` : `
          <!-- EXPLORE / CHALLENGE MODE INSTRUCTION -->
          <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
            <h4 class="font-heading font-bold text-cyan-400">
              ${activeMode === "explore" ? "Free Exploration Mode" : "Challenge Objective"}
            </h4>
            <p class="text-slate-300 leading-relaxed font-sans">
              ${activeMode === "explore" 
                ? "Construct and operate any combination of apparatus tools in any order. The simulation physics engine will compute real outcomes dynamically." 
                : experiment.challengeObjective || "Build a working apparatus setup and determine experimental parameters."}
            </p>
          </div>
        `}

      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents(currentStep);
  }

  attachEvents(currentStep) {
    const btnHint = this.container.querySelector("#btn-show-step-hint");

    if (btnHint) {
      btnHint.addEventListener("click", () => {
        if (this.callbacks.onShowHint) {
          this.callbacks.onShowHint(currentStep ? currentStep.desc : "Place tools from the Equipment Cupboard into the workspace.");
        }
      });
    }
  }
}
