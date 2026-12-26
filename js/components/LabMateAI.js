/* ==========================================================================
   LABSPHERE — LABMATE AI TUTOR COMPONENT
   Context-aware AI science assistant that inspects workspace state, detects
   procedural errors, and offers hints and interactive guidance.
   ========================================================================== */

export class LabMateAIComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
    this.messages = [
      { sender: "labmate", text: "Hello! I'm LabMate, your virtual lab assistant. I can check your setup, detect mistakes, and guide you through the experiment." }
    ];
  }

  render(experiment, physicsResult, isVisible = false) {
    if (!this.container) return;

    if (!isVisible) {
      this.container.classList.add("hidden");
      return;
    }

    this.container.classList.remove("hidden");
    this.container.classList.add("flex");

    let html = `
      <!-- LABMATE HEADER -->
      <div class="p-3 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center space-x-2.5">
          <div class="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <i class="fa-solid fa-robot text-xs"></i>
          </div>
          <div>
            <h4 class="font-heading font-bold text-xs text-slate-100">LabMate AI Assistant</h4>
            <span class="text-[9px] text-cyan-400 font-mono block">Context-Aware Active</span>
          </div>
        </div>

        <button id="btn-close-labmate" class="text-slate-500 hover:text-slate-300 text-xs p-1">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- MESSAGES AREA -->
      <div id="labmate-msg-list" class="flex-1 p-4 space-y-3 overflow-y-auto max-h-72 text-xs">
        ${this.messages.map(m => `
          <div class="flex ${m.sender === "user" ? "justify-end" : "justify-start"}">
            <div class="max-w-[80%] rounded-2xl p-3 ${m.sender === "user" ? "bg-cyan-500 text-slate-950 font-medium" : "bg-slate-950 border border-slate-800 text-slate-200"}">
              ${String(m.text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}
            </div>
          </div>
        `).join('')}

        <!-- AUTOMATIC ERROR ALERT FROM SIMULATION STATE -->
        ${physicsResult && physicsResult.errors && physicsResult.errors.length > 0 ? `
          <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-1">
            <div class="font-bold flex items-center">
              <i class="fa-solid fa-triangle-exclamation mr-1.5"></i> Setup Diagnostic:
            </div>
            <p class="text-[11px] text-amber-200">
              ${physicsResult.errors[0]}
            </p>
          </div>
        ` : ''}
      </div>

      <!-- QUICK SUGGESTIONS & CHAT INPUT -->
      <div class="p-3 bg-slate-900 border-t border-slate-800 space-y-2">
        <div class="flex flex-wrap gap-1.5">
          <button data-ask="Why isn't my setup working?" class="btn-quick-ask px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]">
            Why isn't my setup working?
          </button>
          <button data-ask="What is the next step?" class="btn-quick-ask px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]">
            What is the next step?
          </button>
        </div>

        <form id="form-labmate-chat" class="flex items-center space-x-2">
          <input type="text" id="input-labmate-msg" placeholder="Ask LabMate a question..." class="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none" />
          <button type="submit" class="p-2 rounded-xl bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-bold text-xs">
            <i class="fa-solid fa-paper-plane"></i>
          </button>
        </form>
      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents(experiment, physicsResult);
  }

  attachEvents(experiment, physicsResult) {
    const btnClose = this.container.querySelector("#btn-close-labmate");
    const form = this.container.querySelector("#form-labmate-chat");
    const input = this.container.querySelector("#input-labmate-msg");
    const quickBtns = this.container.querySelectorAll(".btn-quick-ask");

    if (btnClose) {
      btnClose.addEventListener("click", () => {
        if (this.callbacks.onClose) this.callbacks.onClose();
      });
    }

    quickBtns.forEach(b => {
      b.addEventListener("click", () => {
        const text = b.getAttribute("data-ask");
        this.handleUserQuestion(text, experiment, physicsResult);
      });
    });

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (input && input.value.trim()) {
          this.handleUserQuestion(input.value.trim(), experiment, physicsResult);
          input.value = "";
        }
      });
    }
  }

  handleUserQuestion(text, experiment, physicsResult) {
    this.messages.push({ sender: "user", text });

    let reply = "I am monitoring your experiment setup. Make sure all apparatus items are placed and connected.";

    if (text.toLowerCase().includes("working") || text.toLowerCase().includes("error")) {
      if (physicsResult && physicsResult.errors && physicsResult.errors.length > 0) {
        reply = `Diagnostic check: ${physicsResult.errors[0]}`;
      } else if (physicsResult && physicsResult.isComplete && !physicsResult.isOpen) {
        reply = "Your setup is complete and operational! You can now adjust parameters in the right panel and record readings.";
      } else {
        reply = "Ensure all required equipment items are placed in the workspace and connected using wires.";
      }
    } else if (text.toLowerCase().includes("step") || text.toLowerCase().includes("next")) {
      const firstStep = (experiment.guidedSteps && experiment.guidedSteps[0] && experiment.guidedSteps[0].desc) || (experiment.procedure && experiment.procedure[0]) || "Record readings into the observation table.";
      reply = `Next procedural step for ${experiment.title}: ${firstStep}`;
    }

    this.messages.push({ sender: "labmate", text: reply });
    this.render(experiment, physicsResult, true);
  }
}
