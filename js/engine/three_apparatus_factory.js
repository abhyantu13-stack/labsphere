/* ==========================================================================
   LABSPHERE — THREE.JS 3D APPARATUS MODEL FACTORY (Three.js r128 Compatible)
   Builds detailed, high-contrast, multi-part 3D models for all 3 core labs:
   1. Ohm's Law: battery, resistor, rheostat, ammeter, voltmeter, switch, wire
   2. Acid-Base Titration: burette, conical-flask, indicator-phenolphthalein, titrant-naoh
   3. Chick Epithelial Cells: microscope, slide-chick, stain-methylene, coverslip
   Includes dynamic animation hooks & local binding-post terminal definitions.
   ========================================================================== */

export class ThreeApparatusFactory {

  // Helper: realistic brushed borosilicate lab glassware material (r128 safe)
  static createGlassMaterial(THREE, tint = 0xe2f1fb, opacity = 0.36) {
    return new THREE.MeshPhysicalMaterial({
      color: tint,
      transparent: true,
      opacity,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
  }

  // Helper: subtle silkscreened "+" / "−" plaque beside binding posts
  static addPolarityPlate(THREE, group, x, y, z, symbol, bgColor = "#ef4444", rotX = 0) {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol, 32, 34);
    const tex = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.position.set(x, y, z);
    if (rotX) m.rotation.x = rotX;
    group.add(m);
  }

  // Helper: create a cylindrical brass binding post + return local terminal coords
  static addBindingPost(THREE, group, x, y, z, color, orientation = "up") {
    const postGroup = new THREE.Group();
    postGroup.position.set(x, y, z);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.22 });
    const collarMat = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.35 });

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16), collarMat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 12), brassMat);
    stem.position.y = 0.09;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.11, 16), collarMat);
    cap.position.y = 0.24;

    // Metallic tip node for wire snapping
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), brassMat);
    tip.position.y = 0.31;

    postGroup.add(collar, stem, cap, tip);

    if (orientation === "front") {
      postGroup.rotation.x = Math.PI / 2;
    } else if (orientation === "left") {
      postGroup.rotation.z = Math.PI / 2;
    } else if (orientation === "right") {
      postGroup.rotation.z = -Math.PI / 2;
    }

    group.add(postGroup);

    const tipOffset = new THREE.Vector3(0, 0.31, 0).applyEuler(postGroup.rotation).add(postGroup.position);
    return tipOffset;
  }

  // Helper: generate crisp procedural LED canvas texture for battery
  static drawBatteryDisplay(canvas, voltage, isOn) {
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = isOn ? "#0ea5e9" : "#334155";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = isOn ? "#38bdf8" : "#475569";
    ctx.font = "bold 46px monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(isOn ? `${voltage.toFixed(1)} V` : "OFF", canvas.width - 20, canvas.height / 2 + 2);

    ctx.fillStyle = isOn ? "#22c55e" : "#ef4444";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(isOn ? "DC OUT" : "STANDBY", 14, 22);
  }

  // Helper: generate crisp analog gauge dial texture for ammeter / voltmeter
  static drawMeterDial(canvas, type, value, maxVal) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);

    // Subtle cream bezel border
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    const cx = w / 2;
    const cy = h * 0.88;
    const r = h * 0.66;

    // Scale arc
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Accent arc
    ctx.strokeStyle = type === "ammeter" ? "#0284c7" : "#e11d48";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Ticks & labels
    const steps = 6;
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i <= steps * 2; i++) {
      const t = i / (steps * 2);
      const ang = Math.PI * (1.15 + t * 0.70);
      const isMajor = i % 2 === 0;
      const rIn = isMajor ? r - 20 : r - 11;
      ctx.strokeStyle = isMajor ? "#0f172a" : "#64748b";
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang) * (r + 2), cy + Math.sin(ang) * (r + 2));
      ctx.stroke();

      if (isMajor) {
        const lblVal = (maxVal * t);
        const lbl = maxVal < 2 ? lblVal.toFixed(2) : lblVal.toFixed(0);
        ctx.fillText(lbl, cx + Math.cos(ang) * (r - 36), cy + Math.sin(ang) * (r - 36));
      }
    }

    // Center unit badge
    ctx.fillStyle = type === "ammeter" ? "#0369a1" : "#be123c";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(type === "ammeter" ? "A" : "V", cx, h * 0.50);

    // Sub-label
    ctx.fillStyle = "#334155";
    ctx.font = "bold 18px monospace";
    const readingText = type === "ammeter" ? `${value.toFixed(3)} A` : `${value.toFixed(2)} V`;
    ctx.fillText(readingText, cx, h * 0.68);

    // Indicator Needle
    const ratio = Math.max(0, Math.min(1, value / maxVal));
    const needleAng = Math.PI * (1.15 + ratio * 0.70);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAng) * (r - 8), cy + Math.sin(needleAng) * (r - 8));
    ctx.stroke();

    // Pivot hub
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Helper: generate crisp procedural bottle label texture
  static createLabelTexture(THREE, title, subtitle, bg = "#f8fafc", accent = "#0284c7", textColor = "#0f172a") {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillRect(0, 114, 256, 14);

    ctx.fillStyle = textColor;
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 128, 56);

    ctx.fillStyle = "#475569";
    ctx.font = "bold 17px monospace";
    ctx.fillText(subtitle, 128, 88);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  // Helper: generate coil texture for variable rheostat
  static createCoilTexture(THREE) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#78350f";
    ctx.fillRect(0, 0, 256, 64);

    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = "#d97706";
      ctx.fillRect(x, 0, 3, 64);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(x + 1, 0, 1, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    return tex;
  }

  // Helper: generate graduation marks texture for 50 mL burette
  static createBuretteScaleTexture(THREE) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 128, 512);

    ctx.strokeStyle = "#f8fafc";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    for (let i = 0; i <= 50; i++) {
      const y = 26 + (i / 50) * 460;
      const isMajor = i % 10 === 0;
      const isMid = i % 5 === 0;
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(isMajor ? 74 : isMid ? 62 : 54, y);
      ctx.stroke();

      if (isMajor) {
        ctx.fillText(String(i), 80, y);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  // Helper: real EIA 4-band color code lookup for resistor values (10Ω–990Ω)
  static getResistorBandColors(ohms) {
    const eia = [
      0x0f172a, // 0 Black
      0x78350f, // 1 Brown
      0xdc2626, // 2 Red
      0xf97316, // 3 Orange
      0xeab308, // 4 Yellow
      0x16a34a, // 5 Green
      0x2563eb, // 6 Blue
      0x7c3aed, // 7 Violet
      0x64748b, // 8 Gray
      0xf8fafc  // 9 White
    ];
    const r = Math.max(10, Math.min(990, Math.round(ohms / 10) * 10));
    const str = String(r);
    const d1 = parseInt(str[0], 10);
    const d2 = parseInt(str[1], 10);
    const mult = str.length - 2; // 0 => ×1 (black), 1 => ×10 (brown)
    return [eia[d1], eia[d2], eia[Math.max(0, Math.min(9, mult))], 0xeab308]; // Gold ±5%
  }

  static updateResistorAppearance(refs, ohms) {
    if (!refs || !refs.bandMats) return;
    const colors = ThreeApparatusFactory.getResistorBandColors(ohms);
    refs.bandMats.forEach((mat, i) => mat.color.setHex(colors[i]));
    if (refs.lblCanvas && refs.lblTex) {
      const ctx = refs.lblCanvas.getContext("2d");
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(0, 0, 256, 20);
      ctx.fillRect(0, 114, 256, 14);
      ctx.fillStyle = "#fef3c7";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("RESISTOR", 128, 54);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 22px monospace";
      ctx.fillText(`${Math.round(ohms)} Ω ±5%`, 128, 88);
      refs.lblTex.needsUpdate = true;
    }
  }

  // Helper: exact conical inner liquid radius so solution NEVER pokes through glass walls!
  static getFlaskInnerRadius(y) {
    if (y <= 0.06) return 0.56;
    const t = Math.min(1, (y - 0.06) / (0.98 - 0.06));
    const outerR = 0.65 + (0.22 - 0.65) * t;
    return Math.max(0.16, outerR - 0.045);
  }

  static updateFlaskLiquidGeometry(THREE, refs, vBaseAdded = 0) {
    if (!refs || !refs.liquidMesh || !refs.meniscus) return;
    const fillHeight = Math.min(0.84, 0.34 + (Math.max(0, vBaseAdded) / 50) * 0.44);
    const quantKey = fillHeight.toFixed(2);
    if (refs._lastFillKey === quantKey) return;
    refs._lastFillKey = quantKey;

    const rTop = ThreeApparatusFactory.getFlaskInnerRadius(fillHeight);
    const pts = [
      new THREE.Vector2(0.01, 0.03),
      new THREE.Vector2(0.57, 0.03),
      new THREE.Vector2(0.585, 0.065),
      new THREE.Vector2(rTop, fillHeight),
      new THREE.Vector2(0.01, fillHeight)
    ];

    const oldLiq = refs.liquidMesh.geometry;
    refs.liquidMesh.geometry = new THREE.LatheGeometry(pts, 32);
    if (oldLiq) oldLiq.dispose();

    const oldMen = refs.meniscus.geometry;
    refs.meniscus.geometry = new THREE.RingGeometry(Math.max(0.05, rTop - 0.05), rTop, 32);
    if (oldMen) oldMen.dispose();
    refs.meniscus.position.y = fillHeight + 0.004;
  }

  // Helper: enable castShadow/receiveShadow on all meshes in a group
  static enableShadows(group, receive = true) {
    group.traverse(child => {
      if (child.isMesh && child.material && !child.material.transparent) {
        child.castShadow = true;
        child.receiveShadow = receive;
      }
    });
  }

  static create3DModel(equipId, params = {}) {
    const THREE = window.THREE;
    if (!THREE) return null;

    switch (equipId) {

      // ====================================================================
      // 1. OHM'S LAW — DC BENCH POWER SUPPLY ("battery")
      // ====================================================================
      case "battery": {
        const group = new THREE.Group();
        group.userData.equipmentId = "battery";

        // Rubber feet
        const footGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12);
        const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
        [[-0.95, -0.62], [0.95, -0.62], [-0.95, 0.62], [0.95, 0.62]].forEach(([fx, fz]) => {
          const foot = new THREE.Mesh(footGeo, rubberMat);
          foot.position.set(fx, 0.04, fz);
          group.add(foot);
        });

        // Main painted steel chassis
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.38, metalness: 0.62 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.32, 1.55), bodyMat);
        body.position.y = 0.74;
        group.add(body);

        // Top carry handle & accent trim
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.8 });
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.06, 1.59), trimMat);
        trim.position.y = 1.38;
        group.add(trim);

        const handleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
        const handleBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.09), handleMat);
        handleBar.position.set(0, 1.58, 0);
        const hLegL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), handleMat);
        hLegL.position.set(-0.5, 1.49, 0);
        const hLegR = hLegL.clone(); hLegR.position.x = 0.5;
        group.add(handleBar, hLegL, hLegR);

        // Recessed front faceplate
        const faceMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.4 });
        const face = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.12, 0.06), faceMat);
        face.position.set(0, 0.74, 0.77);
        group.add(face);

        // Live LED Display Screen
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 112;
        ThreeApparatusFactory.drawBatteryDisplay(canvas, params.voltage ?? 6.0, params.isSwitchClosed !== false);
        const ledTex = new THREE.CanvasTexture(canvas);
        const ledScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(1.18, 0.52),
          new THREE.MeshBasicMaterial({ map: ledTex })
        );
        ledScreen.position.set(-0.36, 0.94, 0.81);
        group.add(ledScreen);

        // Voltage Control Rotary Knob
        const knob = new THREE.Group();
        knob.position.set(0.68, 0.94, 0.82);
        const knobBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.24, 0.20, 24),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.7 })
        );
        knobBody.rotation.x = Math.PI / 2;
        const knobPointer = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.16, 0.22),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        knobPointer.position.set(0, 0.09, 0.01);
        knob.add(knobBody, knobPointer);
        group.add(knob);

        // Power LED indicator
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), ledMat);
        pwrLed.position.set(-0.82, 0.42, 0.81);
        group.add(pwrLed);

        // Binding Posts (+ Red, - Blue) + silkscreen polarity badges + knurled bezel ring
        const termPos = ThreeApparatusFactory.addBindingPost(THREE, group, -0.35, 0.40, 0.80, 0xdc2626, "front");
        const termNeg = ThreeApparatusFactory.addBindingPost(THREE, group, 0.35, 0.40, 0.80, 0x2563eb, "front");
        ThreeApparatusFactory.addPolarityPlate(THREE, group, -0.58, 0.40, 0.81, "+", "#dc2626");
        ThreeApparatusFactory.addPolarityPlate(THREE, group, 0.58, 0.40, 0.81, "−", "#2563eb");

        // Brushed aluminum faceplate trim frame & dial scale tick ring
        const bezelFrame = new THREE.Mesh(
          new THREE.BoxGeometry(1.26, 0.60, 0.03),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.25 })
        );
        bezelFrame.position.set(-0.36, 0.94, 0.79);
        const dialRing = new THREE.Mesh(
          new THREE.RingGeometry(0.25, 0.29, 28),
          new THREE.MeshBasicMaterial({ color: 0x94a3b8, side: THREE.DoubleSide })
        );
        dialRing.position.set(0.68, 0.94, 0.805);
        group.add(bezelFrame, dialRing);

        // Side cooling vents
        const ventMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
        for (let i = 0; i < 4; i++) {
          const v = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.8), ventMat);
          v.position.set(-1.16, 0.48 + i * 0.16, 0);
          group.add(v);
          const vr = v.clone(); vr.position.x = 1.16;
          group.add(vr);
        }

        group.userData.terminals = { pos: termPos, neg: termNeg };
        group.userData.refs = { ledCanvas: canvas, ledTex, knob, pwrLed };
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 2. OHM'S LAW — FIXED CERAMIC RESISTOR ("resistor")
      // ====================================================================
      case "resistor": {
        const group = new THREE.Group();
        group.userData.equipmentId = "resistor";

        // Rich dark phenolic-walnut lab mounting base with chamfered aluminum edge
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(2.34, 0.18, 1.04),
          new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.52, metalness: 0.12 })
        );
        base.position.y = 0.09;
        const baseEdge = new THREE.Mesh(
          new THREE.BoxGeometry(2.38, 0.04, 1.08),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.78 })
        );
        baseEdge.position.y = 0.02;
        group.add(base, baseEdge);

        // Dynamic Label plate (updates live with resistance slider!)
        const lblCanvas = document.createElement("canvas");
        lblCanvas.width = 256; lblCanvas.height = 128;
        const lblTex = new THREE.CanvasTexture(lblCanvas);
        const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.36), new THREE.MeshBasicMaterial({ map: lblTex }));
        lbl.rotation.x = -Math.PI / 2;
        lbl.position.set(0, 0.185, 0.30);
        group.add(lbl);

        // Brass support brackets
        const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
        const leadWire = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 12), metalMat);
        leadWire.rotation.z = Math.PI / 2;
        leadWire.position.set(0, 0.62, -0.05);
        group.add(leadWire);

        [-0.85, 0.85].forEach(sx => {
          const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.46, 12), metalMat);
          riser.position.set(sx, 0.40, -0.05);
          group.add(riser);
        });

        // Ceramic Resistor Body (rounded capsule silhouette)
        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0xd9b382,
          roughness: 0.42,
          metalness: 0.1,
          emissive: 0x000000,
          emissiveIntensity: 0
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.98, 24), bodyMat);
        body.rotation.z = Math.PI / 2;
        body.position.set(0, 0.62, -0.05);
        group.add(body);

        const capL = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 16), bodyMat);
        capL.scale.set(0.85, 1, 1);
        capL.position.set(-0.46, 0.62, -0.05);
        const capR = capL.clone();
        capR.position.x = 0.46;
        group.add(capL, capR);

        // Dynamic EIA 4-Band Color Codes (updates with resistance!)
        const bandColors = ThreeApparatusFactory.getResistorBandColors(params.resistance ?? 100);
        const bandX = [-0.28, -0.10, 0.08, 0.30];
        const bandMats = [];
        bandColors.forEach((c, i) => {
          const bm = new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: i === 3 ? 0.85 : 0.15 });
          bandMats.push(bm);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.075, 24), bm);
          band.rotation.z = Math.PI / 2;
          band.position.set(bandX[i], 0.62, -0.05);
          group.add(band);
        });

        // Subtle heat glow halo when powered
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
        const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.12, 20, 1, true), glowMat);
        glow.rotation.z = Math.PI / 2;
        glow.position.set(0, 0.62, -0.05);
        group.add(glow);

        const termIn = ThreeApparatusFactory.addBindingPost(THREE, group, -0.85, 0.18, 0.22, 0xef4444, "up");
        const termOut = ThreeApparatusFactory.addBindingPost(THREE, group, 0.85, 0.18, 0.22, 0x3b82f6, "up");

        const refs = { bodyMat, glowMat, bandMats, lblCanvas, lblTex };
        ThreeApparatusFactory.updateResistorAppearance(refs, params.resistance ?? 100);

        group.userData.terminals = { in: termIn, out: termOut };
        group.userData.refs = refs;
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 3. OHM'S LAW — VARIABLE WIRE-WOUND RHEOSTAT ("rheostat")
      // ====================================================================
      case "rheostat": {
        const group = new THREE.Group();
        group.userData.equipmentId = "rheostat";

        const footMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.14 });

        // Cast iron feet
        [-1.18, 1.18].forEach(fx => {
          const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.15), footMat);
          foot.position.set(fx, 0.07, 0);
          group.add(foot);
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.68), footMat);
          leg.position.set(fx, 0.64, 0);
          group.add(leg);
        });

        // Ceramic coil tube with procedural winding texture
        const coilTex = ThreeApparatusFactory.createCoilTexture(THREE);
        const coil = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.36, 2.2, 28),
          new THREE.MeshStandardMaterial({ map: coilTex, roughness: 0.45, metalness: 0.65 })
        );
        coil.rotation.z = Math.PI / 2;
        coil.position.set(0, 0.56, 0);
        group.add(coil);

        // Top chrome guide bar
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.55, 16), chromeMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, 1.18, 0);
        group.add(rod);

        // Moving red slider wiper collar
        const sliderGroup = new THREE.Group();
        sliderGroup.position.set(0, 1.18, 0);
        const knobBlock = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.24, 0.42),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.2 })
        );
        knobBlock.position.y = 0.06;
        const wiper = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.34, 0.18),
          new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.2 })
        );
        wiper.position.y = -0.18;
        sliderGroup.add(knobBlock, wiper);
        group.add(sliderGroup);

        const termLeft = ThreeApparatusFactory.addBindingPost(THREE, group, -1.18, 0.14, 0.42, 0xef4444, "up");
        const termRight = ThreeApparatusFactory.addBindingPost(THREE, group, 1.18, 0.14, 0.42, 0x3b82f6, "up");
        const termTop = ThreeApparatusFactory.addBindingPost(THREE, group, 1.18, 1.18, 0.0, 0xeab308, "up");

        group.userData.terminals = { in: termLeft, out: termRight, wiper: termTop };
        group.userData.refs = { sliderGroup };
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 4. OHM'S LAW — BENCHTOP ANALOG METERS ("ammeter" / "voltmeter")
      // ====================================================================
      case "ammeter":
      case "voltmeter": {
        const isAmm = equipId === "ammeter";
        const group = new THREE.Group();
        group.userData.equipmentId = equipId;

        const accentColor = isAmm ? 0x0284c7 : 0xe11d48;
        const housingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.58 });

        // Base plinth
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.26, 1.48), housingMat);
        plinth.position.y = 0.13;
        group.add(plinth);

        // Main meter body
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.32, 1.16), housingMat);
        body.position.set(0, 0.88, -0.06);
        body.rotation.x = -0.18;
        group.add(body);

        // Colored accent top stripe
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(1.90, 0.08, 1.20),
          new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.25, metalness: 0.6 })
        );
        stripe.position.set(0, 1.50, -0.17);
        stripe.rotation.x = -0.18;
        group.add(stripe);

        // Live Analog Dial Canvas
        const canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = 200;
        ThreeApparatusFactory.drawMeterDial(canvas, equipId, 0, isAmm ? 1.2 : 12);
        const dialTex = new THREE.CanvasTexture(canvas);
        const dialPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(1.56, 0.96),
          new THREE.MeshBasicMaterial({ map: dialTex })
        );
        dialPlane.position.set(0, 0.92, 0.53);
        dialPlane.rotation.x = -0.18;
        group.add(dialPlane);

        // Clear protective glass cover
        const glassCover = new THREE.Mesh(
          new THREE.PlaneGeometry(1.62, 1.02),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xe0f2fe, 0.18)
        );
        glassCover.position.set(0, 0.92, 0.56);
        glassCover.rotation.x = -0.18;
        group.add(glassCover);

        // Recessed dark bezel & zero-adjust screw on analog meter face
        const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.06), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }));
        bezelTop.position.set(0, 1.40, 0.46); bezelTop.rotation.x = -0.18;
        const bezelBot = bezelTop.clone(); bezelBot.position.set(0, 0.44, 0.63);
        const zeroScrew = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
        );
        zeroScrew.rotation.x = Math.PI / 2 - 0.18;
        zeroScrew.position.set(0, 0.52, 0.62);
        group.add(bezelTop, bezelBot, zeroScrew);

        // Front binding posts + silkscreen polarity plates
        const termPos = ThreeApparatusFactory.addBindingPost(THREE, group, -0.52, 0.26, 0.56, 0xdc2626, "up");
        const termNeg = ThreeApparatusFactory.addBindingPost(THREE, group, 0.52, 0.26, 0.56, 0x2563eb, "up");
        ThreeApparatusFactory.addPolarityPlate(THREE, group, -0.78, 0.265, 0.56, "+", "#dc2626", -Math.PI / 2);
        ThreeApparatusFactory.addPolarityPlate(THREE, group, 0.78, 0.265, 0.56, "−", "#2563eb", -Math.PI / 2);

        group.userData.terminals = { pos: termPos, neg: termNeg };
        group.userData.refs = { dialCanvas: canvas, dialTex, meterType: equipId };
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 5. OHM'S LAW — PORCELAIN KNIFE SWITCH ("switch")
      // ====================================================================
      case "switch": {
        const group = new THREE.Group();
        group.userData.equipmentId = "switch";

        // Glazed cream-ivory porcelain base with 4 corner brass mounting screws
        const porcelain = new THREE.Mesh(
          new THREE.BoxGeometry(2.14, 0.22, 0.98),
          new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.22, metalness: 0.05 })
        );
        porcelain.position.y = 0.11;
        const screwMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.88, roughness: 0.22 });
        [[-0.92, -0.36], [0.92, -0.36], [-0.92, 0.36], [0.92, 0.36]].forEach(([sx, sz]) => {
          const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), screwMat);
          sc.position.set(sx, 0.23, sz);
          group.add(sc);
        });
        group.add(porcelain);

        const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.18 });

        // Hinge jaw (left)
        const hingeBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.22), brassMat);
        hingeBlock.position.set(-0.56, 0.36, 0);
        group.add(hingeBlock);

        // Contact clip jaw (right)
        const clipL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.05), brassMat);
        clipL.position.set(0.56, 0.36, 0.08);
        const clipR = clipL.clone(); clipR.position.z = -0.08;
        group.add(clipL, clipR);

        // Pivoting knife blade group
        const bladePivot = new THREE.Group();
        bladePivot.position.set(-0.56, 0.44, 0);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.11, 0.06), brassMat);
        blade.position.set(0.65, 0, 0);
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.10, 0.40, 14),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 })
        );
        handle.rotation.z = Math.PI / 2;
        handle.position.set(1.42, 0, 0);
        bladePivot.add(blade, handle);
        bladePivot.rotation.z = params.isSwitchClosed === false ? 0.58 : 0.0;
        group.add(bladePivot);

        const termIn = ThreeApparatusFactory.addBindingPost(THREE, group, -0.82, 0.22, 0, 0xef4444, "up");
        const termOut = ThreeApparatusFactory.addBindingPost(THREE, group, 0.82, 0.22, 0, 0x3b82f6, "up");

        group.userData.terminals = { in: termIn, out: termOut };
        group.userData.refs = { bladePivot };
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 6. OHM'S LAW — FLEXIBLE 3D JUMPER WIRE ("wire")
      // ====================================================================
      case "wire": {
        const group = new THREE.Group();
        group.userData.equipmentId = "wire";

        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.95, 0.08, 0.05),
          new THREE.Vector3(-0.45, 0.26, -0.30),
          new THREE.Vector3(0.0, 0.12, 0.32),
          new THREE.Vector3(0.48, 0.26, -0.25),
          new THREE.Vector3(0.95, 0.08, 0.05)
        ]);
        const cable = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 36, 0.055, 12, false),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.38, metalness: 0.15 })
        );
        group.add(cable);

        // Alligator clip boots
        const clipRed = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.30, 12),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
        );
        clipRed.rotation.z = Math.PI / 2;
        clipRed.position.set(-1.05, 0.08, 0.05);

        const clipBlue = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.30, 12),
          new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })
        );
        clipBlue.rotation.z = Math.PI / 2;
        clipBlue.position.set(1.05, 0.08, 0.05);

        const jawsMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
        const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.07), jawsMat);
        jawL.position.set(-1.24, 0.08, 0.05);
        const jawR = jawL.clone(); jawR.position.x = 1.24;

        group.add(clipRed, clipBlue, jawL, jawR);
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 7. TITRATION — BURETTE & RETORT STAND ("burette")
      // ====================================================================
      case "burette": {
        const group = new THREE.Group();
        group.userData.equipmentId = "burette";

        // Heavy powder-coated dark cast-iron retort stand base with rubber leveling pads
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(2.35, 0.18, 1.85),
          new THREE.MeshStandardMaterial({ color: 0x1e2530, metalness: 0.65, roughness: 0.45 })
        );
        base.position.y = 0.09;
        const baseRim = new THREE.Mesh(
          new THREE.BoxGeometry(2.39, 0.04, 1.89),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.35 })
        );
        baseRim.position.y = 0.02;
        group.add(base, baseRim);

        // Crisp bright white porcelain titration tile (pops unmistakably on the dark slate bench!)
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(1.38, 0.055, 1.38),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.04 })
        );
        tile.position.set(0.28, 0.20, 0);
        group.add(tile);

        // Vertical chrome support rod + threaded collar base
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.94, roughness: 0.12 });
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 5.2, 16), chromeMat);
        rod.position.set(-0.78, 2.7, 0);
        const rodCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.3 }));
        rodCollar.position.set(-0.78, 0.22, 0);
        group.add(rod, rodCollar);

        // Machined bosshead clamp with wingnut thumbscrew & dual rubber-tipped jaws
        const clampMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4, metalness: 0.65 });
        const boss = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), clampMat);
        boss.position.set(-0.78, 3.6, 0);
        const wingNut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.26), chromeMat);
        wingNut.position.set(-0.98, 3.6, 0);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 12), chromeMat);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(-0.26, 3.6, 0);
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 12, 24), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.38 }));
        collar.rotation.x = Math.PI / 2;
        collar.position.set(0.28, 3.6, 0);
        group.add(boss, wingNut, arm, collar);

        // Graduated Glass Burette Tube (50 mL)
        const buretteX = 0.28;
        const tubeHeight = 2.95;
        const tubeGeo = new THREE.CylinderGeometry(0.15, 0.15, tubeHeight, 24, 1, true);
        const buretteTube = new THREE.Mesh(tubeGeo, ThreeApparatusFactory.createGlassMaterial(THREE, 0xe0f2fe, 0.34));
        buretteTube.position.set(buretteX, 3.55, 0);
        group.add(buretteTube);

        // Graduation scale overlay cylinder
        const scaleTex = ThreeApparatusFactory.createBuretteScaleTexture(THREE);
        const scaleCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.156, 0.156, tubeHeight - 0.15, 24, 1, true),
          new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, side: THREE.FrontSide, depthWrite: false })
        );
        scaleCyl.position.set(buretteX, 3.55, 0);
        scaleCyl.rotation.y = -Math.PI / 2;
        group.add(scaleCyl);

        // Top flared rim
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.155, 0.025, 10, 24),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xffffff, 0.7)
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(buretteX, 5.02, 0);
        group.add(rim);

        // Dynamic NaOH liquid column inside burette
        const liquidHeight = 2.65;
        const liquidMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.72,
          roughness: 0.1,
          metalness: 0.1
        });
        const liquidGeo = new THREE.CylinderGeometry(0.125, 0.125, 1.0, 20);
        liquidGeo.translate(0, 0.5, 0); // anchor at bottom y=0 for easy scaling!
        const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
        liquidMesh.position.set(buretteX, 2.12, 0);
        liquidMesh.scale.y = liquidHeight;
        group.add(liquidMesh);

        // Tapered nozzle & glass tip
        const taper = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.045, 0.36, 18),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xe0f2fe, 0.52)
        );
        taper.position.set(buretteX, 1.92, 0);
        group.add(taper);

        // PTFE Rotating Stopcock Tap
        const stopcockGroup = new THREE.Group();
        stopcockGroup.position.set(buretteX, 1.88, 0);
        const cockBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.34, 14),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
        );
        cockBody.rotation.z = Math.PI / 2;
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.06, 0.36),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
        );
        handle.position.set(0.20, 0, 0);
        stopcockGroup.add(cockBody, handle);
        group.add(stopcockGroup);

        // Animated droplet sphere
        const droplet = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 })
        );
        droplet.scale.set(0.85, 1.35, 0.85);
        droplet.position.set(buretteX, 1.65, 0);
        group.add(droplet);

        group.userData.refs = { liquidMesh, maxLiquidHeight: liquidHeight, stopcockGroup, droplet };
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 8. TITRATION — ERLENMEYER CONICAL FLASK ("conical-flask")
      // ====================================================================
      case "conical-flask": {
        const group = new THREE.Group();
        group.userData.equipmentId = "conical-flask";

        // Smooth LatheGeometry Erlenmeyer profile
        const pts = [
          new THREE.Vector2(0.01, 0.0),
          new THREE.Vector2(0.62, 0.0),
          new THREE.Vector2(0.65, 0.06),
          new THREE.Vector2(0.22, 0.98),
          new THREE.Vector2(0.22, 1.38),
          new THREE.Vector2(0.29, 1.44)
        ];
        const flaskGeo = new THREE.LatheGeometry(pts, 32);
        const flaskMesh = new THREE.Mesh(flaskGeo, ThreeApparatusFactory.createGlassMaterial(THREE, 0xe0f2fe, 0.34));
        group.add(flaskMesh);

        // Flared glass rim ring
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.26, 0.025, 10, 28),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xffffff, 0.72)
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 1.43;
        group.add(rim);

        // Dynamic inner solution volume (true conical frustum strictly inside glass walls!)
        const liquidMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.56,
          roughness: 0.12,
          metalness: 0.05
        });
        const liquidMesh = new THREE.Mesh(new THREE.BufferGeometry(), liquidMat);
        group.add(liquidMesh);

        // Meniscus ring on liquid surface
        const meniscusMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.68, side: THREE.DoubleSide });
        const meniscus = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.42, 32), meniscusMat);
        meniscus.rotation.x = -Math.PI / 2;
        group.add(meniscus);

        // Localized pink swirl cloud where NaOH drops hit before swirling the flask!
        const swirlSpotMat = new THREE.MeshBasicMaterial({
          color: 0xf472b6,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const swirlSpot = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), swirlSpotMat);
        swirlSpot.rotation.x = -Math.PI / 2;
        swirlSpot.position.y = 0.36;
        group.add(swirlSpot);

        const refs = { liquidMesh, liquidMat, meniscus, meniscusMat, swirlSpot, swirlSpotMat };
        ThreeApparatusFactory.updateFlaskLiquidGeometry(THREE, refs, 0);

        // Etched label seated cleanly on outer glass slope
        const lblTex = ThreeApparatusFactory.createLabelTexture(THREE, "20 mL HCl", "Unknown M", "#f8fafc", "#14b8a6", "#0f172a");
        const lbl = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, 0.24),
          new THREE.MeshBasicMaterial({ map: lblTex })
        );
        lbl.position.set(0, 0.80, 0.345);
        lbl.rotation.x = -0.43;
        group.add(lbl);

        group.userData.refs = refs;
        return group;
      }

      // ====================================================================
      // 9. TITRATION — PHENOLPHTHALEIN DROPPER ("indicator-phenolphthalein")
      // ====================================================================
      case "indicator-phenolphthalein": {
        const group = new THREE.Group();
        group.userData.equipmentId = "indicator-phenolphthalein";

        // Small amber glass reagent bottle
        const bottleMat = new THREE.MeshPhysicalMaterial({
          color: 0x92400e,
          transparent: true,
          opacity: 0.86,
          roughness: 0.16,
          clearcoat: 1.0
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.82, 24), bottleMat);
        body.position.y = 0.41;
        const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 0.24, 24), bottleMat);
        shoulder.position.y = 0.94;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.20, 20), bottleMat);
        neck.position.y = 1.14;
        group.add(body, shoulder, neck);

        // Label
        const lblTex = ThreeApparatusFactory.createLabelTexture(THREE, "Phenol-", "phthalein", "#fff1f2", "#ec4899", "#831843");
        const lbl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.37, 0.37, 0.48, 24, 1, true, -Math.PI / 3, Math.PI * 0.66),
          new THREE.MeshBasicMaterial({ map: lblTex })
        );
        lbl.position.y = 0.42;
        group.add(lbl);

        // Dropper cap & rubber bulb
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.18, 20),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
        );
        cap.position.y = 1.28;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.6 })
        );
        bulb.scale.set(1, 1.45, 1);
        bulb.position.y = 1.50;
        group.add(cap, bulb);

        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 10. TITRATION — 0.1 M NaOH REAGENT BOTTLE ("titrant-naoh")
      // ====================================================================
      case "titrant-naoh": {
        const group = new THREE.Group();
        group.userData.equipmentId = "titrant-naoh";

        // Clear bottle shell
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 1.15, 24),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xe0f2fe, 0.42)
        );
        body.position.y = 0.58;
        const shoulder = new THREE.Mesh(
          new THREE.CylinderGeometry(0.20, 0.46, 0.28, 24),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xe0f2fe, 0.42)
        );
        shoulder.position.y = 1.29;
        group.add(body, shoulder);

        // Translucent cyan NaOH solution inside
        const liq = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 0.90, 22),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.60, roughness: 0.12 })
        );
        liq.position.y = 0.48;
        group.add(liq);

        // Blue screw cap
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.26, 20),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
        );
        cap.position.y = 1.54;
        group.add(cap);

        // Printed label
        const lblTex = ThreeApparatusFactory.createLabelTexture(THREE, "NaOH", "0.1 M Standard", "#f8fafc", "#0284c7", "#0f172a");
        const lbl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.47, 0.47, 0.58, 24, 1, true, -Math.PI / 3, Math.PI * 0.66),
          new THREE.MeshBasicMaterial({ map: lblTex })
        );
        lbl.position.y = 0.60;
        group.add(lbl);

        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 11. BIOLOGY — COMPOUND BINOCULAR MICROSCOPE ("microscope")
      // ====================================================================
      case "microscope": {
        const group = new THREE.Group();
        group.userData.equipmentId = "microscope";

        // Sculpted enamel powder-coated body (pops cleanly against the dark phenolic bench!)
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.26, metalness: 0.25 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.36, metalness: 0.58 });
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.10, metalness: 0.96 });
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.22, metalness: 0.88 });

        // Contoured weighted base
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 2.55), bodyMat);
        base.position.set(0, 0.14, 0.05);
        group.add(base);

        const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 2.62), darkMat);
        baseTrim.position.set(0, 0.04, 0.05);
        group.add(baseTrim);

        // Built-in substage illuminator lens + glowing light cone
        const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.20, 20), darkMat);
        lampHousing.position.set(0, 0.36, 0.48);
        group.add(lampHousing);

        const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), lampGlowMat);
        lampLens.rotation.x = -Math.PI / 2;
        lampLens.position.set(0, 0.47, 0.48);
        group.add(lampLens);

        const beamCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 1.35, 20, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
        );
        beamCone.rotation.x = Math.PI;
        beamCone.position.set(0, 1.15, 0.48);
        group.add(beamCone);

        // Sweeping C-arm pillar (raised to give clear headroom above 40x objective!)
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.28, -0.82),
          new THREE.Vector3(0, 1.50, -1.15),
          new THREE.Vector3(0, 2.86, -0.92),
          new THREE.Vector3(0, 3.30, -0.18)
        ]);
        const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 24, 0.24, 14, false), bodyMat);
        arm.scale.set(1.2, 1, 1);
        group.add(arm);

        // Coaxial coarse & fine focus knobs with brass accent ring + X-Y vernier stage adjuster!
        const focusKnobGroup = new THREE.Group();
        focusKnobGroup.position.set(0, 1.38, -0.98);
        [-0.38, 0.38].forEach(kx => {
          const coarse = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 24), darkMat);
          coarse.rotation.z = Math.PI / 2;
          coarse.position.x = kx;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 10, 22), brassMat);
          ring.rotation.y = Math.PI / 2;
          ring.position.x = kx + (kx > 0 ? 0.075 : -0.075);
          const fine = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 18), chromeMat);
          fine.rotation.z = Math.PI / 2;
          fine.position.x = kx + (kx > 0 ? 0.08 : -0.08);
          focusKnobGroup.add(coarse, ring, fine);
        });
        group.add(focusKnobGroup);

        // Mechanical X-Y vernier caliper control shaft hanging under stage edge
        const xyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.55, 12), chromeMat);
        xyShaft.position.set(0.68, 1.46, 0.92);
        const xyKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 14), darkMat);
        xyKnob.position.set(0.68, 1.18, 0.92);
        group.add(xyShaft, xyKnob);

        // Mechanical X-Y Stage Plate
        const stage = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.13, 1.75), darkMat);
        stage.position.set(0, 1.72, 0.38);
        stage.name = "stage_plate";
        group.add(stage);

        // Glowing cyan aperture hole indicator
        const aperture = new THREE.Mesh(
          new THREE.RingGeometry(0.14, 0.26, 28),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
        );
        aperture.rotation.x = -Math.PI / 2;
        aperture.position.set(0, 1.79, 0.38);
        group.add(aperture);

        // Metallic slide clips on stage
        [-0.56, 0.56].forEach(cx => {
          const clip = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.55), chromeMat);
          clip.position.set(cx, 1.81, 0.18);
          group.add(clip);
        });

        // Condenser ring below stage
        const condenser = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.26, 18), darkMat);
        condenser.position.set(0, 1.54, 0.38);
        group.add(condenser);

        // Rotating Objective Nosepiece Turret (raised to y=2.86 so 40x clears coverslip cleanly!)
        const turretGroup = new THREE.Group();
        turretGroup.position.set(0, 2.86, 0.38);
        const noseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.24, 24), darkMat);
        turretGroup.add(noseDisc);

        const lensSpecs = [
          { mag: 4, color: 0xef4444, len: 0.42, ang: 0 },
          { mag: 10, color: 0xeab308, len: 0.58, ang: (Math.PI * 2) / 3 },
          { mag: 40, color: 0x3b82f6, len: 0.72, ang: (Math.PI * 4) / 3 }
        ];
        lensSpecs.forEach(ls => {
          const lg = new THREE.Group();
          lg.position.set(Math.sin(ls.ang) * 0.26, -0.14, Math.cos(ls.ang) * 0.26);
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, ls.len, 16), chromeMat);
          barrel.position.y = -ls.len / 2;
          const ring = new THREE.Mesh(
            new THREE.CylinderGeometry(0.108, 0.108, 0.08, 16),
            new THREE.MeshStandardMaterial({ color: ls.color, roughness: 0.25, metalness: 0.6 })
          );
          ring.position.y = -ls.len * 0.65;
          lg.add(barrel, ring);
          turretGroup.add(lg);
        });
        group.add(turretGroup);

        // Head housing & angled binocular eyepiece tubes
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.52, 1.08), bodyMat);
        head.position.set(0, 3.30, 0.16);
        group.add(head);

        [-0.22, 0.22].forEach(ex => {
          const eyeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.92, 16), darkMat);
          eyeTube.position.set(ex, 3.69, 0.68);
          eyeTube.rotation.x = 0.65;
          const eyeCup = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 10, 18), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }));
          eyeCup.position.set(ex, 4.06, 0.96);
          eyeCup.rotation.x = 0.65 + Math.PI / 2;
          group.add(eyeTube, eyeCup);
        });

        group.userData.refs = { turretGroup, focusKnobGroup, beamCone, lampLens };
        group.userData.stageSnapLocal = new THREE.Vector3(0, 1.79, 0.38);
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 12. BIOLOGY — CHICK EPITHELIAL CELL SLIDE ("slide-chick")
      // ====================================================================
      case "slide-chick":
      case "slide-stem":
      case "slide-onion": {
        const group = new THREE.Group();
        group.userData.equipmentId = equipId;

        // Authentic soda-lime glass slide with crisp emerald-tint edge outline
        const slide = new THREE.Mesh(
          new THREE.BoxGeometry(1.48, 0.06, 0.52),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xdcfce7, 0.52)
        );
        slide.position.y = 0.03;
        group.add(slide);

        // Edge highlight outline so glass slide reads crisply on any surface
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.78 });
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.49, 0.065, 0.53)), edgeMat);
        edges.position.y = 0.03;
        group.add(edges);

        // Frosted white label end
        const lblTex = ThreeApparatusFactory.createLabelTexture(THREE, "CHICK", "Epithelium", "#f8fafc", "#6366f1", "#1e1b4b");
        const label = new THREE.Mesh(
          new THREE.BoxGeometry(0.40, 0.068, 0.50),
          new THREE.MeshBasicMaterial({ map: lblTex })
        );
        label.position.set(-0.52, 0.034, 0);
        group.add(label);

        // Biological specimen smear (starts pale translucent unstained until Methylene Blue is added!)
        const specimenMat = new THREE.MeshBasicMaterial({
          color: 0xcbd5e1,
          transparent: true,
          opacity: 0.34
        });
        const specimen = new THREE.Mesh(
          new THREE.CylinderGeometry(0.145, 0.145, 0.02, 22),
          specimenMat
        );
        specimen.position.set(0.18, 0.065, 0);
        group.add(specimen);

        // Thin square glass coverslip (starts hidden until Glass Coverslip is placed onto the slide!)
        const coverslipGroup = new THREE.Group();
        const csMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.016, 0.36),
          ThreeApparatusFactory.createGlassMaterial(THREE, 0xe0f2fe, 0.50)
        );
        const csEdges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(0.365, 0.018, 0.365)),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })
        );
        coverslipGroup.add(csMesh, csEdges);
        coverslipGroup.position.set(0.18, 0.078, 0);
        coverslipGroup.visible = false;
        group.add(coverslipGroup);

        group.userData.refs = { specimenMat, coverslipGroup };
        return group;
      }

      // ====================================================================
      // 13. BIOLOGY — METHYLENE BLUE STAIN DROPPER ("stain-methylene")
      // ====================================================================
      case "stain-methylene": {
        const group = new THREE.Group();
        group.userData.equipmentId = "stain-methylene";

        // Cobalt-blue glass bottle
        const bottleMat = new THREE.MeshPhysicalMaterial({
          color: 0x1d4ed8,
          transparent: true,
          opacity: 0.84,
          roughness: 0.14,
          clearcoat: 1.0
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.82, 24), bottleMat);
        body.position.y = 0.41;
        const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 0.24, 24), bottleMat);
        shoulder.position.y = 0.94;
        group.add(body, shoulder);

        // Label
        const lblTex = ThreeApparatusFactory.createLabelTexture(THREE, "Methylene", "Blue Stain", "#eff6ff", "#1d4ed8", "#1e3a8a");
        const lbl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.37, 0.37, 0.46, 24, 1, true, -Math.PI / 3, Math.PI * 0.66),
          new THREE.MeshBasicMaterial({ map: lblTex })
        );
        lbl.position.y = 0.42;
        group.add(lbl);

        // Cap & dropper bulb
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.20, 20),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
        );
        cap.position.y = 1.15;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.125, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55 })
        );
        bulb.scale.set(1, 1.4, 1);
        bulb.position.y = 1.38;
        group.add(cap, bulb);

        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // 14. BIOLOGY — GLASS COVERSLIP BOX ("coverslip")
      // ====================================================================
      case "coverslip": {
        const group = new THREE.Group();
        group.userData.equipmentId = "coverslip";

        // Protective deep-cobalt dispenser box (sharp silhouette on dark slate bench!)
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.22, 0.84),
          new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.32, metalness: 0.35 })
        );
        box.position.y = 0.11;
        group.add(box);

        const lblTex = ThreeApparatusFactory.createLabelTexture(THREE, "COVER", "SLIPS 18mm", "#ffffff", "#2563eb", "#0f172a");
        const top = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), new THREE.MeshBasicMaterial({ map: lblTex }));
        top.rotation.x = -Math.PI / 2;
        top.position.y = 0.225;
        group.add(top);

        // Two fanned shimmering soda-lime glass coverslips beside the box
        [0, 1].forEach(i => {
          const cs = new THREE.Mesh(
            new THREE.BoxGeometry(0.50, 0.02, 0.50),
            ThreeApparatusFactory.createGlassMaterial(THREE, 0xcffafe, 0.62)
          );
          cs.position.set(0.74 + i * 0.14, 0.015 + i * 0.02, i * 0.08);
          cs.rotation.y = 0.22 * i;
          const ed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.51, 0.025, 0.51)), new THREE.LineBasicMaterial({ color: 0x67e8f9 }));
          cs.add(ed);
          group.add(cs);
        });

        ThreeApparatusFactory.enableShadows(group);
        return group;
      }

      // ====================================================================
      // DEFAULT FALLBACK
      // ====================================================================
      default: {
        const group = new THREE.Group();
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 0.9, 1.0),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.6 })
        );
        mesh.position.y = 0.45;
        group.add(mesh);
        ThreeApparatusFactory.enableShadows(group);
        return group;
      }
    }
  }
}
