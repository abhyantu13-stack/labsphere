/* ==========================================================================
   LABSPHERE — APPARATUS VISUAL GRAPHICS ENGINE
   High-resolution, realistic vector SVG renders of laboratory equipment
   for the visual equipment cupboard and workspace placement.
   ========================================================================== */

export class ApparatusGraphics {
  static getSVG(equipId, width = 100, height = 90) {
    switch (equipId) {

      // --------------------------------------------------------------------
      // PHYSICS — OHM'S LAW APPARATUS
      // --------------------------------------------------------------------
      case "battery":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <defs>
              <linearGradient id="batBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#1e293b" />
                <stop offset="50%" stop-color="#0f172a" />
                <stop offset="100%" stop-color="#020617" />
              </linearGradient>
              <linearGradient id="batPlate" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#3b82f6" />
                <stop offset="100%" stop-color="#1d4ed8" />
              </linearGradient>
            </defs>
            <!-- Heavy Bench Power Supply Chassis -->
            <rect x="10" y="15" width="100" height="60" rx="8" fill="url(#batBody)" stroke="#334155" stroke-width="2" />
            <!-- Front Panel Bezel -->
            <rect x="16" y="22" width="88" height="46" rx="4" fill="#090d16" stroke="#1e293b" />
            <!-- Digital LED Display -->
            <rect x="22" y="27" width="45" height="18" rx="3" fill="#020617" stroke="#06b6d4" stroke-width="1" />
            <text x="44" y="40" font-family="monospace" font-size="11" font-weight="bold" fill="#38bdf8" text-anchor="middle">6.0 V</text>
            <!-- Rotary Voltage Knob -->
            <circle cx="82" cy="36" r="8" fill="url(#batBody)" stroke="#64748b" stroke-width="1.5" />
            <line x1="82" y1="36" x2="82" y2="30" stroke="#06b6d4" stroke-width="2" stroke-linecap="round" />
            <!-- Red (+) Terminal Binding Post -->
            <circle cx="32" cy="56" r="5" fill="#f43f5e" stroke="#9f1239" stroke-width="1" />
            <circle cx="32" cy="56" r="2" fill="#ffe4e6" />
            <text x="32" y="66" font-size="8" font-weight="bold" fill="#f43f5e" text-anchor="middle">+</text>
            <!-- Black (-) Terminal Binding Post -->
            <circle cx="88" cy="56" r="5" fill="#3b82f6" stroke="#1e40af" stroke-width="1" />
            <circle cx="88" cy="56" r="2" fill="#dbeafe" />
            <text x="88" y="66" font-size="8" font-weight="bold" fill="#3b82f6" text-anchor="middle">-</text>
          </svg>
        `;

      case "resistor":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <defs>
              <linearGradient id="resBody" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#fef3c7" />
                <stop offset="50%" stop-color="#d97706" />
                <stop offset="100%" stop-color="#78350f" />
              </linearGradient>
            </defs>
            <!-- Metallic Wire Lead Left -->
            <line x1="5" y1="45" x2="35" y2="45" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round" />
            <!-- Metallic Wire Lead Right -->
            <line x1="85" y1="45" x2="115" y2="45" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round" />
            <!-- Ceramic Resistor Body -->
            <rect x="35" y="30" width="50" height="30" rx="6" fill="url(#resBody)" stroke="#92400e" stroke-width="1.5" />
            <!-- Color Bands -->
            <rect x="44" y="30" width="5" height="30" fill="#dc2626" />
            <rect x="54" y="30" width="5" height="30" fill="#000000" />
            <rect x="64" y="30" width="5" height="30" fill="#d97706" />
            <rect x="74" y="30" width="4" height="30" fill="#eab308" />
          </svg>
        `;

      case "rheostat":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Base Support Blocks -->
            <rect x="15" y="55" width="12" height="20" rx="2" fill="#334155" stroke="#1e293b" />
            <rect x="93" y="55" width="12" height="20" rx="2" fill="#334155" stroke="#1e293b" />
            <!-- Coiled Ceramic Cylinder -->
            <rect x="25" y="35" width="70" height="26" rx="4" fill="#78350f" stroke="#451a03" stroke-width="1.5" />
            <!-- Wire Coils -->
            ${[30,36,42,48,54,60,66,72,78,84,90].map(x => `
              <line x1="${x}" y1="35" x2="${x}" y2="61" stroke="#f59e0b" stroke-width="1.5" />
            `).join('')}
            <!-- Top Slider Guide Rod -->
            <line x1="15" y1="26" x2="105" y2="26" stroke="#cbd5e1" stroke-width="3" />
            <!-- Slider Wiper Collar -->
            <rect x="50" y="20" width="14" height="18" rx="2" fill="#dc2626" stroke="#991b1b" stroke-width="1" />
            <circle cx="57" cy="24" r="3" fill="#fef2f2" />
          </svg>
        `;

      case "ammeter":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <defs>
              <linearGradient id="meterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#1e293b" />
                <stop offset="100%" stop-color="#090d16" />
              </linearGradient>
            </defs>
            <!-- Bench Meter Housing -->
            <rect x="15" y="10" width="90" height="70" rx="8" fill="url(#meterGrad)" stroke="#334155" stroke-width="2" />
            <!-- Glass Meter Arc Gauge -->
            <path d="M 28 52 A 32 32 0 0 1 92 52 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1" />
            <!-- Scale Ticks -->
            <path d="M 36 48 A 24 24 0 0 1 84 48" fill="none" stroke="#475569" stroke-width="1" stroke-dasharray="2 3" />
            <!-- Indicator Needle -->
            <line x1="60" y1="52" x2="44" y2="28" stroke="#dc2626" stroke-width="2" stroke-linecap="round" />
            <circle cx="60" cy="52" r="4" fill="#0f172a" />
            <!-- Ammeter "A" Symbol -->
            <text x="60" y="44" font-family="sans-serif" font-size="12" font-weight="extrabold" fill="#020617" text-anchor="middle">A</text>
            <!-- Red (+) / Black (-) Terminals -->
            <circle cx="35" cy="68" r="4" fill="#f43f5e" />
            <circle cx="85" cy="68" r="4" fill="#3b82f6" />
          </svg>
        `;

      case "voltmeter":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <defs>
              <linearGradient id="vMeterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#1e293b" />
                <stop offset="100%" stop-color="#090d16" />
              </linearGradient>
            </defs>
            <rect x="15" y="10" width="90" height="70" rx="8" fill="url(#vMeterGrad)" stroke="#334155" stroke-width="2" />
            <path d="M 28 52 A 32 32 0 0 1 92 52 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1" />
            <path d="M 36 48 A 24 24 0 0 1 84 48" fill="none" stroke="#475569" stroke-width="1" stroke-dasharray="2 3" />
            <!-- Indicator Needle -->
            <line x1="60" y1="52" x2="72" y2="29" stroke="#dc2626" stroke-width="2" stroke-linecap="round" />
            <circle cx="60" cy="52" r="4" fill="#0f172a" />
            <!-- Voltmeter "V" Symbol -->
            <text x="60" y="44" font-family="sans-serif" font-size="12" font-weight="extrabold" fill="#020617" text-anchor="middle">V</text>
            <circle cx="35" cy="68" r="4" fill="#f43f5e" />
            <circle cx="85" cy="68" r="4" fill="#3b82f6" />
          </svg>
        `;

      case "switch":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Ceramic Insulator Base -->
            <rect x="20" y="45" width="80" height="24" rx="4" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="1.5" />
            <!-- Terminal Posts -->
            <circle cx="32" cy="45" r="5" fill="#d97706" stroke="#92400e" stroke-width="1" />
            <circle cx="88" cy="45" r="5" fill="#d97706" stroke="#92400e" stroke-width="1" />
            <!-- Knife Blade Lever (Open) -->
            <line x1="32" y1="45" x2="75" y2="20" stroke="#d97706" stroke-width="4" stroke-linecap="round" />
            <circle cx="75" cy="20" r="5" fill="#020617" />
          </svg>
        `;

      case "wire":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Alligator Clip Left -->
            <rect x="12" y="40" width="16" height="10" rx="2" fill="#ef4444" />
            <!-- Flexible Insulated Cable Curve -->
            <path d="M 28 45 C 50 20, 70 70, 92 45" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))" />
            <!-- Alligator Clip Right -->
            <rect x="92" y="40" width="16" height="10" rx="2" fill="#ef4444" />
          </svg>
        `;

      // --------------------------------------------------------------------
      // PHYSICS — SIMPLE PENDULUM APPARATUS
      // --------------------------------------------------------------------
      case "stand":
      case "titration-stand":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Cast Iron Heavy Base -->
            <polygon points="30,75 90,75 80,60 40,60" fill="#334155" stroke="#1e293b" stroke-width="1.5" />
            <!-- Chrome Vertical Support Rod -->
            <line x1="60" y1="60" x2="60" y2="10" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round" />
            <!-- Bosshead Clamp & Horizontal Arm -->
            <rect x="54" y="20" width="12" height="10" rx="2" fill="#0f172a" stroke="#64748b" />
            <line x1="60" y1="25" x2="95" y2="25" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round" />
          </svg>
        `;

      case "string":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Wooden Spool Holder -->
            <rect x="40" y="20" width="40" height="50" rx="4" fill="#d97706" stroke="#78350f" stroke-width="1.5" />
            <!-- Spool Inner Thread Coils -->
            <rect x="45" y="28" width="30" height="34" fill="#f8fafc" stroke="#e2e8f0" />
            ${[32,36,40,44,48,52,56].map(y => `
              <line x1="45" y1="${y}" x2="75" y2="${y}" stroke="#94a3b8" stroke-width="1.5" />
            `).join('')}
            <!-- Thread Extension Tail -->
            <path d="M 75 56 C 85 65, 90 75, 95 80" fill="none" stroke="#f8fafc" stroke-width="2" stroke-dasharray="3 2" />
          </svg>
        `;

      case "bob":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <defs>
              <radialGradient id="brassBob" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#fef08a" />
                <stop offset="50%" stop-color="#eab308" />
                <stop offset="85%" stop-color="#a16207" />
                <stop offset="100%" stop-color="#713f12" />
              </radialGradient>
            </defs>
            <!-- Hook Eye Ring -->
            <circle cx="60" cy="22" r="5" fill="none" stroke="#ca8a04" stroke-width="2.5" />
            <!-- Polished Metallic Spherical Bob -->
            <circle cx="60" cy="52" r="25" fill="url(#brassBob)" stroke="#854d0e" stroke-width="1.5" filter="drop-shadow(0 6px 10px rgba(0,0,0,0.6))" />
            <!-- Specular Glare -->
            <ellipse cx="50" cy="42" rx="7" ry="4" fill="#ffffff" opacity="0.6" transform="rotate(-30 50 42)" />
          </svg>
        `;

      case "ruler":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Wooden Metric Ruler Stick -->
            <rect x="10" y="32" width="100" height="26" rx="3" fill="#fef3c7" stroke="#d97706" stroke-width="1.5" />
            <!-- Millimeter Graduations -->
            ${[15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100,105].map((x, i) => `
              <line x1="${x}" y1="32" x2="${x}" y2="${i % 5 === 0 ? '46' : '39'}" stroke="#78350f" stroke-width="${i % 5 === 0 ? '1.5' : '1'}" />
            `).join('')}
            <text x="35" y="53" font-family="monospace" font-size="7" font-weight="bold" fill="#78350f">cm</text>
          </svg>
        `;

      case "stopwatch":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <defs>
              <linearGradient id="chromeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#f8fafc" />
                <stop offset="50%" stop-color="#cbd5e1" />
                <stop offset="100%" stop-color="#64748b" />
              </linearGradient>
            </defs>
            <!-- Crown Button -->
            <rect x="56" y="10" width="8" height="10" rx="2" fill="url(#chromeGrad)" stroke="#475569" />
            <!-- Stainless Steel Case -->
            <circle cx="60" cy="50" r="30" fill="url(#chromeGrad)" stroke="#334155" stroke-width="2" filter="drop-shadow(0 4px 8px rgba(0,0,0,0.5))" />
            <!-- White Dial Face -->
            <circle cx="60" cy="50" r="24" fill="#ffffff" stroke="#94a3b8" stroke-width="1" />
            <!-- Minute Subdial -->
            <circle cx="60" cy="40" r="6" fill="none" stroke="#cbd5e1" />
            <!-- Second Hand -->
            <line x1="60" y1="50" x2="72" y2="34" stroke="#dc2626" stroke-width="1.5" stroke-linecap="round" />
            <circle cx="60" cy="50" r="2.5" fill="#dc2626" />
          </svg>
        `;

      case "protractor":
      case "protractor-optics":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Semi-circular Transparent Acrylic Base -->
            <path d="M 15 65 A 45 45 0 0 1 105 65 Z" fill="rgba(56, 189, 248, 0.2)" stroke="#38bdf8" stroke-width="1.5" />
            <!-- Radial Angle Scale Lines -->
            ${[30, 45, 60, 75, 90, 105, 120, 135, 150].map(angle => {
              const rad = (angle * Math.PI) / 180;
              const x1 = 60 + 35 * Math.cos(Math.PI - rad);
              const y1 = 65 - 35 * Math.sin(Math.PI - rad);
              const x2 = 60 + 44 * Math.cos(Math.PI - rad);
              const y2 = 65 - 44 * Math.sin(Math.PI - rad);
              return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0284c7" stroke-width="1" />`;
            }).join('')}
            <circle cx="60" cy="65" r="3" fill="#0284c7" />
          </svg>
        `;

      // --------------------------------------------------------------------
      // PHYSICS — PRISM REFRACTION APPARATUS
      // --------------------------------------------------------------------
      case "light-source":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Heavy Bench Ray Box -->
            <rect x="15" y="25" width="70" height="45" rx="6" fill="#1e293b" stroke="#475569" stroke-width="2" />
            <!-- Optical Aperture Lens Snout -->
            <rect x="85" y="38" width="18" height="18" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5" />
            <!-- Emitted Laser Beam -->
            <line x1="103" y1="47" x2="118" y2="47" stroke="#f43f5e" stroke-width="4" filter="drop-shadow(0 0 6px #f43f5e)" />
            <!-- Cooling Vents -->
            <line x1="25" y1="35" x2="25" y2="60" stroke="#334155" stroke-width="2" />
            <line x1="32" y1="35" x2="32" y2="60" stroke="#334155" stroke-width="2" />
          </svg>
        `;

      case "prism":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <defs>
              <linearGradient id="glassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="rgba(186, 230, 253, 0.7)" />
                <stop offset="50%" stop-color="rgba(56, 189, 248, 0.3)" />
                <stop offset="100%" stop-color="rgba(14, 165, 233, 0.6)" />
              </linearGradient>
            </defs>
            <!-- Triangular Dense Glass Prism -->
            <polygon points="60,15 100,75 20,75" fill="url(#glassGrad)" stroke="#7dd3fc" stroke-width="2" filter="drop-shadow(0 4px 12px rgba(56,189,248,0.3))" />
            <!-- Facet Specular Highlight -->
            <line x1="60" y1="15" x2="32" y2="70" stroke="#ffffff" stroke-width="2" opacity="0.8" />
          </svg>
        `;

      case "screen":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <rect x="50" y="65" width="20" height="15" fill="#334155" rx="2" />
            <!-- Frosted Observation Screen -->
            <rect x="57" y="15" width="6" height="52" fill="#cbd5e1" stroke="#94a3b8" rx="2" />
          </svg>
        `;

      case "ray-detector":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <rect x="25" y="20" width="70" height="50" rx="6" fill="#0f172a" stroke="#06b6d4" stroke-width="2" />
            <circle cx="45" cy="45" r="14" fill="#020617" stroke="#38bdf8" stroke-width="1.5" />
            <circle cx="45" cy="45" r="5" fill="#f43f5e" />
            <text x="76" y="49" font-family="monospace" font-size="10" font-weight="bold" fill="#38bdf8">100%</text>
          </svg>
        `;

      // --------------------------------------------------------------------
      // CHEMISTRY — TITRATION & ASH TEST & ORGANIC APPARATUS
      // --------------------------------------------------------------------
      case "burette":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Glass Burette Tube -->
            <rect x="55" y="8" width="10" height="65" rx="2" fill="rgba(224, 242, 254, 0.4)" stroke="#38bdf8" stroke-width="1.5" />
            <!-- Fluid Level -->
            <rect x="57" y="25" width="6" height="42" fill="#38bdf8" opacity="0.6" />
            <!-- Volumetric Etched Ticks -->
            ${[15,22,29,36,43,50,57].map(y => `<line x1="55" y1="${y}" x2="60" y2="${y}" stroke="#0284c7" stroke-width="1" />`).join('')}
            <!-- PTFE Stopcock Valve -->
            <circle cx="60" cy="74" r="5" fill="#dc2626" />
            <!-- Dispensing Tip -->
            <line x1="60" y1="74" x2="60" y2="85" stroke="#38bdf8" stroke-width="2" />
          </svg>
        `;

      case "conical-flask":
      case "beaker":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Glass Flask Body -->
            <polygon points="45,20 75,20 95,75 25,75" fill="rgba(224, 242, 254, 0.3)" stroke="#38bdf8" stroke-width="2" />
            <!-- Fluid Level inside -->
            <polygon points="37,50 83,50 93,73 27,73" fill="rgba(244, 114, 182, 0.6)" />
          </svg>
        `;

      case "pipette":
      case "dropper":
      case "indicator":
      case "dropper-iodine":
      case "dropper-biuret":
      case "dropper-benedict":
      case "dropper-ethanol":
      case "saline-dropper":
      case "distilled-water":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Rubber Squeeze Bulb Cap -->
            <ellipse cx="60" cy="20" rx="12" ry="10" fill="#dc2626" stroke="#991b1b" stroke-width="1" />
            <!-- Glass Dropper Tube -->
            <path d="M 54 28 L 54 70 L 60 82 L 66 70 L 66 28 Z" fill="rgba(224, 242, 254, 0.5)" stroke="#38bdf8" stroke-width="1.5" />
            <!-- Reagent Drop Hanging -->
            <circle cx="60" cy="85" r="3" fill="#38bdf8" />
          </svg>
        `;

      case "crucible":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- White Glazed Porcelain Crucible Bowl -->
            <path d="M 30 35 L 90 35 L 80 75 L 40 75 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" filter="drop-shadow(0 4px 6px rgba(0,0,0,0.4))" />
            <!-- Fitted Handle Lid Ring -->
            <ellipse cx="60" cy="35" rx="30" ry="6" fill="#e2e8f0" stroke="#94a3b8" />
          </svg>
        `;

      case "burner":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Bunsen Base -->
            <rect x="35" y="70" width="50" height="12" rx="3" fill="#334155" stroke="#1e293b" />
            <!-- Brass Barrel Tube -->
            <rect x="55" y="25" width="10" height="45" fill="#f59e0b" stroke="#b45309" stroke-width="1.5" />
            <!-- Lit Flame Animation Effect -->
            <path d="M 60 5 C 50 15, 55 25, 60 25 C 65 25, 70 15, 60 5 Z" fill="#f43f5e" filter="drop-shadow(0 0 8px #f43f5e)" />
            <path d="M 60 12 C 55 18, 58 25, 60 25 C 62 25, 65 18, 60 12 Z" fill="#fef08a" />
          </svg>
        `;

      case "balance":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <rect x="15" y="30" width="90" height="50" rx="6" fill="#0f172a" stroke="#334155" stroke-width="2" />
            <!-- Weighing Pan -->
            <ellipse cx="60" cy="30" rx="35" ry="6" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5" />
            <!-- Digital Display -->
            <rect x="35" y="50" width="50" height="20" rx="3" fill="#020617" stroke="#06b6d4" stroke-width="1" />
            <text x="60" y="64" font-family="monospace" font-size="10" font-weight="bold" fill="#38bdf8" text-anchor="middle">5.000 g</text>
          </svg>
        `;

      // --------------------------------------------------------------------
      // BIOLOGY / BOTANY — MICROSCOPY APPARATUS
      // --------------------------------------------------------------------
      case "microscope":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Heavy Base & Curved Arm -->
            <rect x="30" y="75" width="60" height="10" rx="3" fill="#0f172a" stroke="#334155" />
            <path d="M 40 75 C 25 40, 45 25, 60 25" fill="none" stroke="#334155" stroke-width="8" stroke-linecap="round" />
            <!-- Ocular Eyepiece Tube -->
            <rect x="56" y="10" width="10" height="20" fill="#cbd5e1" stroke="#475569" />
            <!-- Revolving Objective Nosepiece -->
            <circle cx="61" cy="35" r="8" fill="#1e293b" stroke="#06b6d4" />
            <!-- Mechanical Stage -->
            <rect x="40" y="48" width="45" height="6" fill="#020617" stroke="#475569" />
            <!-- Coarse / Fine Focus Knobs -->
            <circle cx="36" cy="58" r="6" fill="#64748b" />
            <circle cx="36" cy="58" r="3" fill="#cbd5e1" />
          </svg>
        `;

      case "slide-chick":
      case "slide-stem":
      case "slide-onion":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <!-- Clear Glass Microscope Slide Plate -->
            <rect x="15" y="32" width="90" height="26" rx="2" fill="rgba(224, 242, 254, 0.4)" stroke="#38bdf8" stroke-width="1.5" />
            <!-- Frosted Label End -->
            <rect x="15" y="32" width="22" height="26" fill="#cbd5e1" opacity="0.7" />
            <!-- Circular Specimen Stain Spot + Cover Slip -->
            <circle cx="65" cy="45" r="9" fill="rgba(59, 130, 246, 0.5)" stroke="#2563eb" stroke-width="1" />
            <rect x="56" y="36" width="18" height="18" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.8" />
          </svg>
        `;

      case "indicator-phenolphthalein":
      case "stain-methylene": {
        const isBlue = equipId === "stain-methylene";
        const bodyFill = isBlue ? "#1d4ed8" : "#92400e";
        const bulbFill = isBlue ? "#3b82f6" : "#ec4899";
        const label = isBlue ? "MB" : "PhPh";
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <ellipse cx="60" cy="18" rx="8" ry="10" fill="${bulbFill}" />
            <rect x="50" y="25" width="20" height="10" rx="2" fill="#e2e8f0" />
            <path d="M 48 35 L 38 47 L 38 78 Q 38 82 42 82 L 78 82 Q 82 82 82 78 L 82 47 L 72 35 Z" fill="${bodyFill}" stroke="#94a3b8" stroke-width="1.5" />
            <rect x="42" y="50" width="36" height="22" rx="2" fill="#f8fafc" />
            <text x="60" y="65" font-family="monospace" font-size="10" font-weight="bold" fill="#0f172a" text-anchor="middle">${label}</text>
          </svg>
        `;
      }

      case "titrant-naoh":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <rect x="48" y="12" width="24" height="14" rx="3" fill="#0284c7" />
            <path d="M 48 26 L 34 40 L 34 78 Q 34 83 40 83 L 80 83 Q 86 83 86 78 L 86 40 L 72 26 Z" fill="rgba(56, 189, 248, 0.35)" stroke="#38bdf8" stroke-width="1.8" />
            <rect x="37" y="47" width="46" height="24" rx="2" fill="#f8fafc" />
            <text x="60" y="62" font-family="monospace" font-size="10" font-weight="bold" fill="#0369a1" text-anchor="middle">NaOH</text>
          </svg>
        `;

      case "coverslip":
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <rect x="20" y="28" width="46" height="40" rx="5" fill="#334155" stroke="#64748b" stroke-width="1.5" />
            <rect x="25" y="33" width="36" height="30" rx="2" fill="#f8fafc" />
            <text x="43" y="51" font-family="monospace" font-size="7" font-weight="bold" fill="#0f172a" text-anchor="middle">18mm</text>
            <rect x="64" y="34" width="30" height="30" rx="1" fill="rgba(186, 230, 253, 0.45)" stroke="#e0f2fe" stroke-width="1.5" transform="rotate(-10 79 49)" />
            <rect x="70" y="42" width="30" height="30" rx="1" fill="rgba(186, 230, 253, 0.55)" stroke="#ffffff" stroke-width="1.5" transform="rotate(8 85 57)" />
          </svg>
        `;

      default:
        return `
          <svg viewBox="0 0 120 90" width="${width}" height="${height}">
            <rect x="25" y="20" width="70" height="50" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2" />
            <circle cx="60" cy="45" r="14" fill="#06b6d4" opacity="0.3" />
            <text x="60" y="49" font-family="sans-serif" font-size="10" font-weight="bold" fill="#38bdf8" text-anchor="middle">LAB</text>
          </svg>
        `;
    }
  }
}
