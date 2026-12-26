/* ==========================================================================
   LABSPHERE — OBSERVATION TABLE COMPONENT
   Interactive data logger recording student measurements, notes, and CSV export.
   ========================================================================== */

export class ObservationTableComponent {
  constructor(containerElement, callbacks = {}) {
    this.container = containerElement;
    this.callbacks = callbacks;
  }

  render(observations = [], experiment) {
    if (!experiment) return;

    let html = `
      <div class="space-y-4 p-4">
        <!-- TABLE ACTIONS -->
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <i class="fa-solid fa-table-cells text-cyan-400 text-sm"></i>
            <h3 class="font-heading font-bold text-sm text-slate-200 uppercase tracking-wider">
              Observation Log (${observations.length})
            </h3>
          </div>

          <div class="flex items-center space-x-2">
            <button id="btn-export-csv" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors flex items-center space-x-1.5">
              <i class="fa-solid fa-download"></i>
              <span>Export CSV</span>
            </button>
            <button id="btn-clear-table" class="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold border border-rose-500/30 transition-colors">
              Clear All
            </button>
          </div>
        </div>

        <!-- TABLE GRID -->
        <div class="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/80">
          <table class="w-full text-left text-xs font-mono">
            <thead class="bg-slate-900 text-slate-400 font-sans uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th class="p-3">#</th>
                <th class="p-3">Timestamp</th>
                ${this.renderTableHeaderColumns(experiment)}
                <th class="p-3">Notes</th>
                <th class="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60 text-slate-300">
              ${observations.length === 0 ? `
                <tr>
                  <td colspan="7" class="p-6 text-center text-slate-500 font-sans italic">
                    No recorded observations yet. Click "RECORD OBSERVATION" in the controls panel to log data.
                  </td>
                </tr>
              ` : observations.map((obs, idx) => `
                <tr class="hover:bg-slate-900/60 transition-colors">
                  <td class="p-3 font-bold text-cyan-400">${idx + 1}</td>
                  <td class="p-3 text-slate-500 text-[10px]">${obs.timestamp}</td>
                  ${this.renderTableRowData(obs, experiment)}
                  <td class="p-3">
                    <input type="text" data-note-id="${obs.id}" value="${obs.notes || ''}" placeholder="Add note..." class="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 w-full focus:border-cyan-500 focus:outline-none" />
                  </td>
                  <td class="p-3 text-right">
                    <button data-delete-id="${obs.id}" class="btn-delete-obs text-slate-500 hover:text-rose-400 p-1">
                      <i class="fa-solid fa-trash"></i>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.container.innerHTML = html;
    this.attachEvents(observations);
  }

  renderTableHeaderColumns(exp) {
    const id = exp.id;
    if (id === "ohms-law") {
      return `
        <th class="p-3">Voltage (V)</th>
        <th class="p-3">Current (A)</th>
        <th class="p-3">Calculated R (Ω)</th>
      `;
    }
    if (id === "simple-pendulum") {
      return `
        <th class="p-3">Length L (m)</th>
        <th class="p-3">Period T (s)</th>
        <th class="p-3">T² (s²)</th>
      `;
    }
    if (id === "prism-refraction") {
      return `
        <th class="p-3">Incident i (°)</th>
        <th class="p-3">Refraction r1 (°)</th>
        <th class="p-3">Deviation δ (°)</th>
      `;
    }
    if (id === "acid-base-titration") {
      return `
        <th class="p-3">Burette Base (mL)</th>
        <th class="p-3">Flask pH</th>
        <th class="p-3">Acid Molarity (M)</th>
      `;
    }
    if (id === "chick-cells") {
      return `
        <th class="p-3">Magnification</th>
        <th class="p-3">Focus Clarity</th>
        <th class="p-3">Observation</th>
      `;
    }
    return `<th class="p-3">Value</th>`;
  }

  renderTableRowData(obs, exp) {
    const id = exp.id;
    if (id === "ohms-law") {
      return `
        <td class="p-3 text-cyan-300 font-bold">${Number(obs.voltage ?? 0).toFixed(2)} V</td>
        <td class="p-3 text-emerald-300 font-bold">${Number(obs.current ?? 0).toFixed(4)} A</td>
        <td class="p-3 text-amber-300 font-bold">${Number(obs.resistance ?? 0).toFixed(1)} Ω</td>
      `;
    }
    if (id === "simple-pendulum") {
      return `
        <td class="p-3 text-cyan-300 font-bold">${obs.length} m</td>
        <td class="p-3 text-emerald-300 font-bold">${obs.period} s</td>
        <td class="p-3 text-amber-300 font-bold">${obs.periodSquared} s²</td>
      `;
    }
    if (id === "prism-refraction") {
      return `
        <td class="p-3 text-rose-300 font-bold">${obs.incident}°</td>
        <td class="p-3 text-amber-300 font-bold">${obs.refraction1}°</td>
        <td class="p-3 text-violet-300 font-bold">${obs.deviation}°</td>
      `;
    }
    if (id === "acid-base-titration") {
      return `
        <td class="p-3 text-cyan-300 font-bold">${Number(obs.vBase ?? 0).toFixed(2)} mL</td>
        <td class="p-3 text-pink-300 font-bold">${Number(obs.pH ?? 0).toFixed(2)}</td>
        <td class="p-3 text-emerald-300 font-bold">${Number(obs.mAcid ?? 0).toFixed(4)} M</td>
      `;
    }
    if (id === "chick-cells") {
      return `
        <td class="p-3 text-cyan-300 font-bold">${obs.mag || "10×"}</td>
        <td class="p-3 ${obs.clarity === "Focused" ? "text-emerald-300" : "text-amber-300"} font-bold">${obs.clarity || "—"}</td>
        <td class="p-3 text-slate-200">${obs.val || "—"}</td>
      `;
    }
    return `<td class="p-3">${obs.val || 'N/A'}</td>`;
  }

  attachEvents(observations) {
    const btnClear = this.container.querySelector("#btn-clear-table");
    const btnExport = this.container.querySelector("#btn-export-csv");
    const delBtns = this.container.querySelectorAll(".btn-delete-obs");
    const noteInputs = this.container.querySelectorAll("input[data-note-id]");

    if (btnClear) {
      btnClear.addEventListener("click", () => {
        if (this.callbacks.onClearTable) this.callbacks.onClearTable();
      });
    }

    if (btnExport) {
      btnExport.addEventListener("click", () => {
        if (this.callbacks.onExportCSV) this.callbacks.onExportCSV();
      });
    }

    delBtns.forEach(b => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-delete-id");
        if (this.callbacks.onDeleteObservation) this.callbacks.onDeleteObservation(id);
      });
    });

    noteInputs.forEach(input => {
      input.addEventListener("change", () => {
        const id = input.getAttribute("data-note-id");
        if (this.callbacks.onUpdateNote) this.callbacks.onUpdateNote(id, input.value);
      });
    });
  }
}
