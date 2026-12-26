/* ==========================================================================
   LABSPHERE — CORE 3 EXPERIMENT DATABASE
   Contains complete scientific metadata, apparatus toolbox items,
   aim, theory, procedure, formula, and step-by-step guided instructions
   for the 3 primary laboratory experiments:
   1. Ohm's Law (Physics)
   2. Acid-Base Titration (Chemistry)
   3. Microscopic Study of Chick Epithelial Cells (Biology)
   ========================================================================== */

export const EXPERIMENTS = [
  {
    id: "ohms-law",
    title: "Ohm's Law & Circuit Resistance",
    category: "Physics",
    icon: "fa-bolt",
    color: "from-cyan-500 to-blue-600",
    aim: "To verify Ohm's Law (V = I × R) and determine the resistance of a conductor by plotting potential difference vs current.",
    theory: "Ohm's Law states that electric current (I) flowing through a conductor between two points is directly proportional to the voltage (V) across the two points, provided physical conditions like temperature remain constant: V = I × R.",
    formula: "R = \\frac{V}{I} \\quad [\\Omega]",
    requiredEquipment: [
      { id: "battery", name: "DC Power Supply", icon: "fa-battery-full", category: "Power" },
      { id: "resistor", name: "Fixed Resistor", icon: "fa-microchip", category: "Component" },
      { id: "rheostat", name: "Variable Rheostat", icon: "fa-sliders", category: "Control" },
      { id: "ammeter", name: "DC Ammeter", icon: "fa-gauge", category: "Meter" },
      { id: "voltmeter", name: "DC Voltmeter", icon: "fa-gauge-high", category: "Meter" },
      { id: "switch", name: "Knife Switch", icon: "fa-toggle-on", category: "Control" }
    ],
    guidedSteps: [
      { id: 1, title: "Add DC Power Supply", equipmentId: "battery", desc: "Place the DC Power Supply on the workbench." },
      { id: 2, title: "Add Fixed Resistor", equipmentId: "resistor", desc: "Place the Fixed Resistor on the workbench." },
      { id: 3, title: "Add Variable Rheostat", equipmentId: "rheostat", desc: "Place the Variable Rheostat to regulate current." },
      { id: 4, title: "Add DC Ammeter", equipmentId: "ammeter", desc: "Place the DC Ammeter to connect in series with the resistor." },
      { id: 5, title: "Add DC Voltmeter", equipmentId: "voltmeter", desc: "Place the DC Voltmeter to connect in parallel across the resistor." },
      { id: 6, title: "Add Knife Switch", equipmentId: "switch", desc: "Place the Knife Switch to control circuit power." },
      { id: 7, title: "Connect Wires Between Devices", equipmentId: "wire", desc: "Click glowing red (+) / blue (−) terminals directly on the devices to connect wires — Ammeter in SERIES, Voltmeter in PARALLEL across Resistor." }
    ],
    expectedOutcome: "The V vs I graph will yield a linear straight line through the origin, confirming constant resistance R."
  },
  {
    id: "acid-base-titration",
    title: "Acid–Base Titration (HCl vs NaOH)",
    category: "Chemistry",
    icon: "fa-flask-vial",
    color: "from-teal-400 to-emerald-600",
    aim: "To determine the exact molarity of an unknown Hydrochloric Acid (HCl) solution by titrating against 0.1 M Standard Sodium Hydroxide (NaOH) using phenolphthalein indicator.",
    theory: "Neutralization reaction: HCl + NaOH → NaCl + H₂O. At equivalence point: M₁V₁ = M₂V₂. Phenolphthalein transitions from colorless to light pink at pH 8.2–10.0.",
    formula: "M_1 = \\frac{M_2 \\times V_2}{V_1}",
    requiredEquipment: [
      { id: "burette", name: "Glass Burette & Stand", icon: "fa-vial", category: "Glassware" },
      { id: "conical-flask", name: "Erlenmeyer Flask", icon: "fa-flask", category: "Glassware" },
      { id: "indicator-phenolphthalein", name: "Phenolphthalein", icon: "fa-eye-dropper", category: "Reagent" },
      { id: "titrant-naoh", name: "0.1 M NaOH Solution", icon: "fa-bottle-droplet", category: "Reagent" }
    ],
    guidedSteps: [
      { id: 1, title: "Place Burette & Stand", equipmentId: "burette", desc: "Drag the Glass Burette and Retort Stand into the workspace." },
      { id: 2, title: "Place Conical Flask", equipmentId: "conical-flask", desc: "Place the Erlenmeyer Flask (20 mL HCl) beneath the burette nozzle." },
      { id: 3, title: "Add Phenolphthalein Indicator", equipmentId: "indicator-phenolphthalein", desc: "Drag the Phenolphthalein bottle onto the Flask (or click Add Phenolphthalein) to add indicator drops." },
      { id: 4, title: "Fill Burette & Titrate NaOH", equipmentId: "titrant-naoh", desc: "Drag the 0.1 M NaOH bottle onto the Burette (or click Fill Burette), then titrate to faint pink (pH 8.2–10.0)!" }
    ],
    expectedOutcome: "The solution turns light pink at endpoint volume V ≈ 20.0 mL, giving M₁ = 0.100 M."
  },
  {
    id: "chick-cells",
    title: "Microscopic Study of Chick Epithelial Cells",
    category: "Biology",
    icon: "fa-microscope",
    color: "from-cyan-400 to-indigo-600",
    aim: "To prepare a temporary stained mount of chick epithelial cells and observe cellular organelles under a compound binocular microscope.",
    theory: "Epithelial cells are animal cells bounded by a cell membrane (lacking a rigid cell wall) containing a prominent central nucleus and cytoplasm.",
    formula: "\\text{Magnification} = \\text{Ocular Lens} \\times \\text{Objective Lens}",
    requiredEquipment: [
      { id: "microscope", name: "Compound Microscope", icon: "fa-microscope", category: "Optical" },
      { id: "slide-chick", name: "Chick Cell Slide", icon: "fa-square", category: "Specimen" },
      { id: "stain-methylene", name: "Methylene Blue Stain", icon: "fa-droplet", category: "Stain" },
      { id: "coverslip", name: "Glass Coverslip", icon: "fa-layer-group", category: "Glassware" }
    ],
    guidedSteps: [
      { id: 1, title: "Place Compound Microscope", equipmentId: "microscope", desc: "Place the Compound Binocular Microscope on the workbench." },
      { id: 2, title: "Place Chick Cell Slide", equipmentId: "slide-chick", desc: "Place the Chick Cell Slide on the bench to prepare it before mounting." },
      { id: 3, title: "Apply Methylene Blue Stain", equipmentId: "stain-methylene", desc: "Drag the Methylene Blue bottle onto the Slide (or click Apply Methylene Blue) to stain cell nuclei." },
      { id: 4, title: "Place Glass Coverslip", equipmentId: "coverslip", desc: "Drag the Coverslip box onto the Slide (or click Place Glass Coverslip) to seal the specimen." },
      { id: 5, title: "Mount Slide & Adjust Focus", equipmentId: "stage-mount", desc: "Drag the prepared slide onto the microscope stage until it snaps, then adjust Fine Focus toward 50% (and try 40×)." }
    ],
    expectedOutcome: "Polyhedral chick epithelial cells with distinct blue-stained nuclei and cell membranes visible at 400x."
  }
];

export function getExperimentById(id) {
  return EXPERIMENTS.find(e => e.id === id) || EXPERIMENTS[0];
}
