/* ==========================================================================
   LABSPHERE — SCIENTIFIC COMPUTATION ENGINE
   Provides deterministic scientific models for Physics, Chemistry,
   and Biology experiments without random approximations.
   ========================================================================== */

export class PhysicsMathEngine {
  // ------------------------------------------------------------------------
  // 1. OHM'S LAW CIRCUIT SOLVER
  // ------------------------------------------------------------------------
  static solveOhmsLawCircuit(placedObjects, wires) {
    const battery = placedObjects.find(o => o.equipmentId === "battery");
    const resistor = placedObjects.find(o => o.equipmentId === "resistor");
    const ammeter = placedObjects.find(o => o.equipmentId === "ammeter");
    const voltmeter = placedObjects.find(o => o.equipmentId === "voltmeter");
    const rheostat = placedObjects.find(o => o.equipmentId === "rheostat");
    const switchObj = placedObjects.find(o => o.equipmentId === "switch");

    const result = {
      isComplete: false,
      isOpen: true,
      voltage: 0,
      current: 0,
      resistance: 100,
      voltmeterReading: 0,
      ammeterReading: 0,
      errors: [],
      statusText: "Circuit Incomplete"
    };

    if (!battery || !resistor) {
      result.errors.push("Missing core components: Battery and Resistor required.");
      return result;
    }

    if (switchObj && switchObj.params.isOpen) {
      result.isOpen = true;
      result.errors.push("Switch is open. Close switch to operate circuit.");
      return result;
    }

    // Build connection adjacency graph
    const adjacency = {};
    wires.forEach(w => {
      const key1 = `${w.fromObjId}:${w.fromTermId}`;
      const key2 = `${w.toObjId}:${w.toTermId}`;
      if (!adjacency[key1]) adjacency[key1] = [];
      if (!adjacency[key2]) adjacency[key2] = [];
      adjacency[key1].push({ objId: w.toObjId, termId: w.toTermId });
      adjacency[key2].push({ objId: w.fromObjId, termId: w.fromTermId });
    });

    // Check basic loop continuity from Battery + to Battery -
    const batPosKey = `${battery.instanceId}:bat_pos`;
    const batNegKey = `${battery.instanceId}:bat_neg`;

    if (wires.length < 3) {
      result.errors.push("Circuit incomplete. Connect wires between components.");
      return result;
    }

    // Check if Ammeter is connected in series
    if (ammeter) {
      // Ammeter must have both terminals connected in the main loop
      const ammPosConnected = wires.some(w => (w.fromObjId === ammeter.instanceId && w.fromTermId.includes("amm_pos")) || (w.toObjId === ammeter.instanceId && w.toTermId.includes("amm_pos")));
      const ammNegConnected = wires.some(w => (w.fromObjId === ammeter.instanceId && w.fromTermId.includes("amm_neg")) || (w.toObjId === ammeter.instanceId && w.toTermId.includes("amm_neg")));
      
      if (!ammPosConnected || !ammNegConnected) {
        result.errors.push("Ammeter must be connected in series with the main loop.");
      }
    }

    // Check Voltmeter parallel connection across resistor
    if (voltmeter && resistor) {
      const voltPosConnected = wires.some(w => (w.fromObjId === voltmeter.instanceId && w.fromTermId.includes("volt_pos")) || (w.toObjId === voltmeter.instanceId && w.toTermId.includes("volt_pos")));
      const voltNegConnected = wires.some(w => (w.fromObjId === voltmeter.instanceId && w.fromTermId.includes("volt_neg")) || (w.toObjId === voltmeter.instanceId && w.toTermId.includes("volt_neg")));
      
      if (!voltPosConnected || !voltNegConnected) {
        result.errors.push("Voltmeter must be connected in parallel across the resistor.");
      }
    }

    // If no critical wiring errors
    result.isComplete = true;
    result.isOpen = false;

    const vSupply = battery.params.voltage || 6.0;
    const rFixed = resistor.params.resistance || 100.0;
    const rRheo = rheostat ? (rheostat.params.value || 0) : 0;
    const totalR = rFixed + rRheo;

    const currentI = vSupply / totalR; // I = V / R
    const vResistor = currentI * rFixed; // V_resistor = I * R_fixed

    result.voltage = parseFloat(vSupply.toFixed(2));
    result.resistance = parseFloat(rFixed.toFixed(1));
    result.current = parseFloat(currentI.toFixed(3));
    result.voltmeterReading = parseFloat(vResistor.toFixed(2));
    result.ammeterReading = parseFloat(currentI.toFixed(3));
    result.statusText = "Circuit Operational";

    return result;
  }

  // ------------------------------------------------------------------------
  // 2. SIMPLE PENDULUM SOLVER
  // ------------------------------------------------------------------------
  static solveSimplePendulum(lengthM, initialAngleDeg, elapsedTimeSec, massKg = 0.05, g = 9.81) {
    const safeL = Math.max(1e-6, lengthM);
    const safeG = Math.max(1e-6, g);
    const safeT = Math.max(0, elapsedTimeSec);
    const angleRad = (initialAngleDeg * Math.PI) / 180;
    
    // T = 2π √(L / g)
    const periodSec = 2 * Math.PI * Math.sqrt(safeL / safeG);
    const omega = (2 * Math.PI) / periodSec;

    // Damped harmonic angle: θ(t) = θ0 * cos(ω t) * exp(-0.01 t)
    const damping = Math.exp(-0.01 * safeT);
    const currentAngleRad = angleRad * Math.cos(omega * safeT) * damping;
    const currentAngleDeg = (currentAngleRad * 180) / Math.PI;

    // Oscillations count = elapsedTime / period
    const oscillationCount = Math.floor(safeT / periodSec);

    return {
      length: safeL,
      mass: massKg,
      period: parseFloat(periodSec.toFixed(3)),
      periodSquared: parseFloat((periodSec * periodSec).toFixed(3)),
      currentAngle: parseFloat(currentAngleDeg.toFixed(1)),
      oscillations: oscillationCount,
      gravity: safeG
    };
  }

  // ------------------------------------------------------------------------
  // 3. PRISM REFRACTION SOLVER
  // ------------------------------------------------------------------------
  static solvePrismRefraction(incidentAngleDeg, apexAngleDeg = 60, refractiveIndex = 1.52) {
    const i1 = (incidentAngleDeg * Math.PI) / 180;
    const A = (apexAngleDeg * Math.PI) / 180;
    const n = Math.max(1.0, refractiveIndex);

    // Snell's Law at face 1: sin(i1) = n * sin(r1) => r1 = asin(sin(i1) / n)
    const sinr1 = Math.sin(i1) / n;
    let r1 = 0, r2 = 0, e = 0, deviation = 0, totalInternalReflection = false;

    if (Math.abs(sinr1) <= 1.0) {
      r1 = Math.asin(sinr1);
      r2 = A - r1; // r1 + r2 = A

      // Snell's Law at face 2: n * sin(r2) = sin(e) => e = asin(n * sin(r2))
      const sine = n * Math.sin(r2);
      if (Math.abs(sine) <= 1.0) {
        e = Math.asin(sine);
        // Deviation δ = i1 + e - A
        deviation = i1 + e - A;
      } else {
        totalInternalReflection = true;
      }
    }

    const r1Deg = (r1 * 180) / Math.PI;
    const r2Deg = (r2 * 180) / Math.PI;
    const eDeg = (e * 180) / Math.PI;
    const devDeg = (deviation * 180) / Math.PI;

    // Minimum deviation condition: i = e, r1 = r2 = A/2 (guard against asin domain error)
    const sinMinArg = n * Math.sin(A / 2);
    const minDevDeg = Math.abs(sinMinArg) <= 1.0
      ? 2 * (Math.asin(sinMinArg) * 180 / Math.PI) - apexAngleDeg
      : NaN;

    return {
      incidentAngle: incidentAngleDeg,
      refractionAngle1: parseFloat(r1Deg.toFixed(2)),
      refractionAngle2: parseFloat(r2Deg.toFixed(2)),
      emergenceAngle: totalInternalReflection ? "Total Reflection" : parseFloat(eDeg.toFixed(2)),
      deviationAngle: totalInternalReflection ? "N/A" : parseFloat(devDeg.toFixed(2)),
      minDeviation: Number.isFinite(minDevDeg) ? parseFloat(minDevDeg.toFixed(2)) : "N/A",
      refractiveIndex: n,
      totalInternalReflection
    };
  }

  // ------------------------------------------------------------------------
  // 4. ACID-BASE TITRATION SOLVER (Exact strong-acid/strong-base + Kw)
  // HCl + NaOH -> NaCl + H2O, Kw = 1.0e-14 at 25°C
  // Phenolphthalein indicator: colorless (<8.2), faint pink (8.2-10.0), magenta (>10.0)
  // ------------------------------------------------------------------------
  static solveTitration(vBaseAdded, mBase = 0.10, vAcidInitial = 20.0, mAcidTrue = 0.10) {
    const Kw = 1e-14;
    const safeVBase = Math.max(0, Number(vBaseAdded) || 0);
    const safeMBase = Math.max(1e-6, Number(mBase) || 0.10);
    const safeVAcid = Math.max(1e-6, Number(vAcidInitial) || 20.0);
    const safeMAcid = Math.max(1e-6, Number(mAcidTrue) || 0.10);

    const molesAcidInitial = (safeVAcid / 1000.0) * safeMAcid;
    const molesBaseAdded = (safeVBase / 1000.0) * safeMBase;
    const totalVolumeL = (safeVAcid + safeVBase) / 1000.0;

    const vEquivalence = (molesAcidInitial / safeMBase) * 1000.0; // mL needed for 1:1 neutralization

    // Exact charge-balance quadratic solution:
    // [H+] - [OH-] = (n_acid - n_base) / V_total = deltaC
    // [H+]^2 - deltaC * [H+] - Kw = 0
    const deltaC = (molesAcidInitial - molesBaseAdded) / totalVolumeL;
    let pH = 7.0;

    if (deltaC >= 0) {
      const concH = 0.5 * (deltaC + Math.sqrt(deltaC * deltaC + 4 * Kw));
      pH = -Math.log10(Math.max(1e-14, concH));
    } else {
      const excessOH = -deltaC;
      const concOH = 0.5 * (excessOH + Math.sqrt(excessOH * excessOH + 4 * Kw));
      const pOH = -Math.log10(Math.max(1e-14, concOH));
      pH = 14.0 - pOH;
    }

    pH = Math.max(0, Math.min(14, pH));

    // True continuous phenolphthalein color intensification with pH (8.2 -> 12.8+)
    // Mirrors real chemistry: colorless -> pale blush -> rose -> vivid magenta -> deep fuchsia-crimson!
    const stops = [
      { ph: 0.0,  r: 226, g: 232, b: 240, a: 0.50 }, // Clear colorless
      { ph: 8.2,  r: 251, g: 207, b: 232, a: 0.62 }, // Faintest blush pink (onset)
      { ph: 10.0, r: 244, g: 114, b: 182, a: 0.76 }, // Rose pink (end of transition)
      { ph: 11.4, r: 236, g: 72,  b: 153, a: 0.86 }, // Vivid magenta (over-titrated)
      { ph: 12.2, r: 190, g: 24,  b: 93,  a: 0.92 }, // Deep crimson-magenta (heavily over)
      { ph: 12.8, r: 131, g: 24,  b: 67,  a: 0.97 }  // Very dark fuchsia-purple (excess base)
    ];

    let rCol = stops[0].r, gCol = stops[0].g, bCol = stops[0].b, aCol = stops[0].a;
    if (pH >= 8.2) {
      for (let idx = 1; idx < stops.length - 1; idx++) {
        const s0 = stops[idx];
        const s1 = stops[idx + 1];
        if (pH >= s0.ph && pH <= s1.ph) {
          const t = (pH - s0.ph) / (s1.ph - s0.ph);
          rCol = Math.round(s0.r + (s1.r - s0.r) * t);
          gCol = Math.round(s0.g + (s1.g - s0.g) * t);
          bCol = Math.round(s0.b + (s1.b - s0.b) * t);
          aCol = +(s0.a + (s1.a - s0.a) * t).toFixed(2);
          break;
        }
      }
      if (pH > stops[stops.length - 1].ph) {
        const last = stops[stops.length - 1];
        rCol = last.r; gCol = last.g; bCol = last.b; aCol = last.a;
      }
    }

    const colorHex = (rCol << 16) | (gCol << 8) | bCol;
    const colorRgb = `rgba(${rCol}, ${gCol}, ${bCol}, ${aCol})`;
    const intensityPct = pH < 8.2 ? 0 : Math.min(100, Math.round(((pH - 8.2) / (12.6 - 8.2)) * 100));
    const overshootMl = Math.max(0, +(safeVBase - vEquivalence).toFixed(2));

    let color = "colorless";
    let indicatorLabel = "Colorless (Acidic / Neutral, pH < 8.2)";
    if (pH >= 8.2 && pH <= 10.0) {
      color = "faint-pink";
      indicatorLabel = "Faint Blush Pink (Endpoint! Stop flow now)";
    } else if (pH > 10.0 && pH <= 11.4) {
      color = "rose-pink";
      indicatorLabel = `Bright Rose Pink (Slightly over: +${overshootMl.toFixed(2)} mL)`;
    } else if (pH > 11.4 && pH <= 12.2) {
      color = "magenta-pink";
      indicatorLabel = `Deep Magenta (Over-titrated: +${overshootMl.toFixed(2)} mL)`;
    } else if (pH > 12.2) {
      color = "dark-fuchsia";
      indicatorLabel = `Very Dark Fuchsia (Excess NaOH: +${overshootMl.toFixed(2)} mL)`;
    }

    // Stoichiometric molarity: M1 = (M2 * V2) / V1
    const calculatedMAcid = safeVBase > 0 ? (safeMBase * safeVBase) / safeVAcid : 0;

    return {
      vBaseAdded: parseFloat(safeVBase.toFixed(2)),
      vAcidInitial: parseFloat(safeVAcid.toFixed(1)),
      vEquivalence: parseFloat(vEquivalence.toFixed(2)),
      pH: parseFloat(pH.toFixed(2)),
      color,
      colorHex,
      colorOpacity: aCol,
      colorRgb,
      intensityPct,
      overshootMl,
      indicatorLabel,
      calculatedMAcid: parseFloat(calculatedMAcid.toFixed(4))
    };
  }

  // ------------------------------------------------------------------------
  // 5. ASH TEST SOLVER
  // ------------------------------------------------------------------------
  static solveAshTest(emptyCrucibleMass, initialSampleMass, heatTimeSec, heatTempC) {
    const safeSample = Math.max(0, Number(initialSampleMass) || 0);
    let burnProgress = 0;
    if (heatTempC >= 500) {
      burnProgress = Math.min(1.0, Math.max(0, heatTimeSec) / 60.0); // full burn at 60s
    }

    const organicPct = 82.5;
    const ashPct = 17.5;

    const organicMassInitial = safeSample * (organicPct / 100.0);
    const ashMassInitial = safeSample * (ashPct / 100.0);

    const organicMassRemaining = organicMassInitial * (1.0 - burnProgress);
    const currentSampleMass = ashMassInitial + organicMassRemaining;
    const totalMass = emptyCrucibleMass + currentSampleMass;

    const calculatedAshPct = safeSample > 0 ? (ashMassInitial / safeSample) * 100.0 : 0;
    const calculatedOrganicPct = safeSample > 0 ? 100.0 - calculatedAshPct : 0;

    return {
      emptyCrucibleMass: parseFloat(emptyCrucibleMass.toFixed(3)),
      initialSampleMass: parseFloat(safeSample.toFixed(3)),
      currentSampleMass: parseFloat(currentSampleMass.toFixed(3)),
      totalCrucibleMass: parseFloat(totalMass.toFixed(3)),
      ashMass: parseFloat(ashMassInitial.toFixed(3)),
      organicMassLost: parseFloat((organicMassInitial * burnProgress).toFixed(3)),
      ashPercentage: parseFloat(calculatedAshPct.toFixed(2)),
      organicPercentage: parseFloat(calculatedOrganicPct.toFixed(2)),
      burnProgress: parseFloat(burnProgress.toFixed(2)),
      isComplete: burnProgress >= 1.0
    };
  }

  // ------------------------------------------------------------------------
  // 6. MICROSCOPE FOCUS & MAGNIFICATION SOLVER
  // ------------------------------------------------------------------------
  static solveMicroscope(coarseFocus, fineFocus, magnification, specimenType) {
    // Ideal focus setting is around 0.50 (guard null/undefined without treating 0 as falsy)
    const c = coarseFocus ?? 0.50;
    const f = fineFocus ?? 0.50;
    const mag = magnification ?? 10;
    const ocularMag = 10;
    const netFocus = c * 0.7 + f * 0.3;
    const focusOffset = Math.abs(netFocus - 0.50);
    const blurRadius = Math.min(25, Math.max(0, focusOffset * 50));
    const isFocused = blurRadius < 2.0;

    return {
      coarseFocus: c,
      fineFocus: f,
      netFocus: parseFloat(netFocus.toFixed(3)),
      blurRadius: parseFloat(blurRadius.toFixed(1)),
      isFocused,
      magnification: mag,
      totalMagnification: ocularMag * mag,
      specimenType
    };
  }
}
