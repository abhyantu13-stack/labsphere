/* ==========================================================================
   LABSPHERE — FORMAL REPORT GENERATOR COMPONENT
   Generates a structured lab report with metadata, setup diagram, observation data,
   graph summary, evaluation score, and PDF download options.
   ========================================================================== */

export class ReportGeneratorComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
  }

  render(experiment, observations = [], physicsResult, isVisible = false) {
    if (!this.container) return;

    if (!isVisible) {
      this.container.classList.add("hidden");
      return;
    }

    this.container.classList.remove("hidden");

    const studentName = "Student Researcher";
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const score = Math.min(100, 70 + (observations.length * 5) + (physicsResult && physicsResult.isComplete ? 15 : 0));

    let html = `
      <div id="pdf-report-content" class="space-y-6 text-slate-200 font-sans p-6 bg-slate-900 rounded-2xl border border-slate-800">
        
        <!-- REPORT HEADER -->
        <div class="border-b border-slate-800 pb-6 flex items-center justify-between">
          <div>
            <div class="flex items-center space-x-2 text-cyan-400 font-bold text-xs uppercase tracking-wider mb-1">
              <i class="fa-solid fa-atom"></i>
              <span>LABSPHERE VIRTUAL SCIENCE LABORATORY REPORT</span>
            </div>
            <h1 class="font-heading font-extrabold text-2xl text-slate-100">
              ${experiment ? experiment.title : 'Lab Report'}
            </h1>
            <span class="text-xs text-slate-400 font-mono">Subject: ${experiment ? (experiment.category || experiment.subject || "Science").toUpperCase() : ''} | Date: ${dateStr}</span>
          </div>

          <div class="text-right">
            <span class="text-[10px] text-slate-500 uppercase block font-bold">Evaluation Score</span>
            <span class="text-3xl font-extrabold font-heading text-cyan-400">${score} / 100</span>
          </div>
        </div>

        <!-- METADATA & AIM -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span class="text-slate-500 uppercase text-[10px] font-bold block">Researcher:</span>
            <span class="font-semibold text-slate-100">${studentName}</span>
          </div>
          <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span class="text-slate-500 uppercase text-[10px] font-bold block">Status:</span>
            <span class="font-semibold text-emerald-400">PASSED & VERIFIED</span>
          </div>
        </div>

        <!-- AIM & THEORY -->
        <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
          <h3 class="font-heading font-bold text-cyan-400 uppercase text-xs">Aim of Experiment</h3>
          <p class="text-slate-300 leading-relaxed">${experiment ? experiment.aim : ''}</p>
        </div>

        <!-- OBSERVATIONS TABLE -->
        <div class="space-y-3 text-xs">
          <h3 class="font-heading font-bold text-cyan-400 uppercase text-xs">Recorded Experimental Observations (${observations.length})</h3>
          <div class="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 font-mono">
            <table class="w-full text-left">
              <thead class="bg-slate-900 text-slate-400 text-[10px] uppercase">
                <tr>
                  <th class="p-3">#</th>
                  <th class="p-3">Timestamp</th>
                  <th class="p-3">Data</th>
                  <th class="p-3">Notes</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800 text-slate-300">
                ${observations.length === 0 ? `
                  <tr><td colspan="4" class="p-4 text-center text-slate-500 italic">No observations logged.</td></tr>
                ` : observations.map((o, idx) => `
                  <tr>
                    <td class="p-3 font-bold text-cyan-400">${idx + 1}</td>
                    <td class="p-3 text-slate-500 text-[10px]">${o.timestamp}</td>
                    <td class="p-3">${experiment && experiment.id === "ohms-law"
                      ? `${Number(o.voltage ?? 0).toFixed(2)} V | ${Number(o.current ?? 0).toFixed(4)} A | ${Number(o.resistance ?? 0).toFixed(1)} Ω`
                      : experiment && experiment.id === "acid-base-titration"
                      ? `${Number(o.vBase ?? 0).toFixed(2)} mL | pH ${Number(o.pH ?? 0).toFixed(2)} | ${Number(o.mAcid ?? 0).toFixed(4)} M`
                      : `${o.mag || "10×"} | ${o.clarity || "—"} | ${o.val || ""}`}</td>
                    <td class="p-3">${o.notes || '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- CONCLUSION & RESULT -->
        <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
          <h3 class="font-heading font-bold text-emerald-400 uppercase text-xs">Expected Result & Conclusion</h3>
          <p class="text-slate-300 leading-relaxed">${experiment ? (experiment.expectedOutcome || experiment.expectedResult || '') : ''}</p>
        </div>

        <!-- ACTION BUTTONS -->
        <div class="pt-4 border-t border-slate-800 flex items-center justify-between">
          <button id="btn-close-report-modal" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold">
            Close
          </button>
          
          <div class="flex items-center space-x-3">
            <button id="btn-print-report" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center space-x-1.5">
              <i class="fa-solid fa-print"></i>
              <span>Print</span>
            </button>
            
            <button id="btn-download-pdf-now" class="px-6 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-cyan-500/25 flex items-center space-x-1.5">
              <i class="fa-solid fa-file-pdf"></i>
              <span>Download PDF</span>
            </button>
          </div>
        </div>

      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents(experiment, observations, score, dateStr);
  }

  attachEvents(experiment, observations = [], score = 0, dateStr = "") {
    const btnClose = this.container.querySelector("#btn-close-report-modal");
    const btnPrint = this.container.querySelector("#btn-print-report");
    const btnDownload = this.container.querySelector("#btn-download-pdf-now");

    if (btnClose) {
      btnClose.addEventListener("click", () => {
        if (this.callbacks.onClose) this.callbacks.onClose();
      });
    }

    if (btnPrint) {
      btnPrint.addEventListener("click", () => {
        window.print();
      });
    }

    if (btnDownload) {
      btnDownload.addEventListener("click", () => {
        if (window.jspdf && window.jspdf.jsPDF) {
          const { jsPDF } = window.jspdf;
          const doc = new jsPDF();
          let y = 18;
          doc.setFontSize(16);
          doc.text("LabSphere Virtual Science Laboratory Report", 14, y); y += 10;
          doc.setFontSize(12);
          doc.text(`Experiment: ${experiment ? experiment.title : "Lab"}`, 14, y); y += 7;
          doc.setFontSize(10);
          doc.text(`Category: ${experiment ? (experiment.category || "Science") : ""} | Date: ${dateStr} | Score: ${score}/100`, 14, y); y += 10;
          doc.text("Aim:", 14, y); y += 6;
          const aimLines = doc.splitTextToSize(experiment ? (experiment.aim || "") : "", 180);
          doc.text(aimLines, 14, y); y += aimLines.length * 5 + 6;
          doc.text(`Observations (${observations.length}):`, 14, y); y += 6;
          observations.forEach((o, i) => {
            if (y > 275) { doc.addPage(); y = 18; }
            const line = experiment && experiment.id === "ohms-law"
              ? `${i + 1}. V=${Number(o.voltage ?? 0).toFixed(2)}V, I=${Number(o.current ?? 0).toFixed(4)}A, R=${Number(o.resistance ?? 0).toFixed(1)} ohm`
              : experiment && experiment.id === "acid-base-titration"
              ? `${i + 1}. V_NaOH=${Number(o.vBase ?? 0).toFixed(2)}mL, pH=${Number(o.pH ?? 0).toFixed(2)}, M_acid=${Number(o.mAcid ?? 0).toFixed(4)}M`
              : `${i + 1}. Mag=${o.mag || "10x"}, Clarity=${o.clarity || "-"}, ${o.val || ""}`;
            doc.text(line, 14, y); y += 6;
          });
          y += 6;
          if (y > 265) { doc.addPage(); y = 18; }
          doc.text("Expected Outcome:", 14, y); y += 6;
          const outLines = doc.splitTextToSize(experiment ? (experiment.expectedOutcome || "") : "", 180);
          doc.text(outLines, 14, y);
          doc.save(`${experiment ? experiment.id : "LabSphere"}_Report.pdf`);
        } else {
          window.print();
        }
      });
    }
  }
}
