/* ==========================================================================
   LABSPHERE — DYNAMIC GRAPH PANEL COMPONENT
   Plots dynamic real-time charts using Chart.js based on student observations.
   ========================================================================== */

export class GraphPanelComponent {
  constructor(containerElement) {
    this.container = containerElement;
    this.chartInstance = null;
  }

  render(observations = [], experiment) {
    if (!experiment) return;

    let html = `
      <div class="space-y-4 p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <i class="fa-solid fa-chart-line text-cyan-400 text-sm"></i>
            <h3 class="font-heading font-bold text-sm text-slate-200 uppercase tracking-wider">
              DYNAMIC GRAPH ANALYSIS
            </h3>
          </div>
          <span class="text-xs text-slate-400 font-mono">
            ${observations.length} Recorded Points
          </span>
        </div>

        <!-- CANVAS CONTAINER -->
        <div class="relative w-full h-[180px] bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-center">
          ${observations.length === 0 ? `
            <div class="text-center space-y-2 text-slate-500 font-sans">
              <i class="fa-solid fa-chart-area text-3xl"></i>
              <p class="text-xs italic">Record at least 2 readings in the Observation Table to plot a dynamic graph.</p>
            </div>
          ` : `
            <canvas id="experimentChart" class="w-full h-full"></canvas>
          `}
        </div>
      </div>
    `;

    this.container.innerHTML = html;

    if (observations.length > 0) {
      setTimeout(() => this.initChart(observations, experiment), 50);
    }
  }

  initChart(observations, exp) {
    const canvas = this.container.querySelector("#experimentChart");
    if (!canvas) return;

    if (this.chartInstance) {
      this.chartInstance.destroy();
    }

    const id = exp.id;
    let dataPoints = [];
    let xLabel = "X Axis";
    let yLabel = "Y Axis";

    if (id === "ohms-law") {
      xLabel = "Current I (Amperes)";
      yLabel = "Voltage V (Volts)";
      dataPoints = observations.map(o => ({ x: o.current, y: o.voltage })).sort((a, b) => a.x - b.x);
    } else if (id === "simple-pendulum") {
      xLabel = "Length L (Meters)";
      yLabel = "Period Squared T² (s²)";
      dataPoints = observations.map(o => ({ x: o.length, y: o.periodSquared })).sort((a, b) => a.x - b.x);
    } else if (id === "prism-refraction") {
      xLabel = "Incident Angle i (°)";
      yLabel = "Deviation Angle δ (°)";
      dataPoints = observations.map(o => ({ x: o.incident, y: o.deviation })).sort((a, b) => a.x - b.x);
    } else if (id === "acid-base-titration") {
      xLabel = "Base Volume V_base (mL)";
      yLabel = "Solution pH";
      dataPoints = observations.map(o => ({ x: o.vBase, y: o.pH })).sort((a, b) => a.x - b.x);
    } else if (id === "chick-cells") {
      xLabel = "Observation #";
      yLabel = "Total Magnification (×)";
      dataPoints = observations.map((o, i) => ({ x: i + 1, y: Number(o.totalMag) || 100 }));
    } else {
      dataPoints = observations.map((o, i) => ({ x: i + 1, y: Number(o.val) || (i + 1) }));
    }

    const ctx = canvas.getContext("2d");
    this.chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        datasets: [{
          label: `${exp.title} Plot`,
          data: dataPoints,
          borderColor: "#2563eb",
          backgroundColor: "rgba(37, 99, 235, 0.08)",
          borderWidth: 2,
          pointBackgroundColor: "#2563eb",
          pointRadius: 4.5,
          pointHoverRadius: 7,
          tension: 0.15,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            type: "linear",
            title: { display: true, text: xLabel, color: "#475569", font: { size: 11, weight: "normal" } },
            grid: { color: "rgba(15, 23, 42, 0.07)" },
            ticks: { color: "#475569" }
          },
          y: {
            title: { display: true, text: yLabel, color: "#475569", font: { size: 11, weight: "normal" } },
            grid: { color: "rgba(15, 23, 42, 0.07)" },
            ticks: { color: "#475569" }
          }
        },
        plugins: {
          legend: { labels: { color: "#1e293b", font: { family: "Inter" } } },
          tooltip: {
            backgroundColor: "#ffffff",
            titleColor: "#0f172a",
            bodyColor: "#334155",
            borderColor: "#cbd3de",
            borderWidth: 1
          }
        }
      }
    });
  }
}
