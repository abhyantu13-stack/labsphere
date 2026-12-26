/* ==========================================================================
   LABSPHERE — CORE THREE.JS WEBGL 3D SCENE ENGINE (r128)
   Full 3D lab workbench, lighting, shadows, ResizeObserver, multi-object
   scene management, live drag placement reticle, snapping, dynamic 3D wires
   with electron flow pulses, live instrument dials, fluid/droplet animations,
   and microscope turret/focus animations.
   ========================================================================== */

import { ThreeApparatusFactory } from "./three_apparatus_factory.js?v=20261226g";

export class ThreeSceneEngine {
  constructor(containerElement, onSceneUpdate = null, onLabAction = null) {
    this.container = containerElement;
    this.onSceneUpdate = onSceneUpdate;
    this.onLabAction = onLabAction;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.resizeObserver = null;

    this.sceneObjects = []; // [{ instanceId, equipmentId, name, icon, category, meshGroup, x, y, z, isSelected, isSnapped, params }]
    this.selectedObject = null;
    this.selectionHelper = null;
    this.placementReticle = null;

    this.isDragging3DObject = false;
    this.dragOffset = null;
    this.tablePlane = null;
    this.raycaster = null;
    this.mouse = null;
    this.animId = null;
    this.clockTime = 0;
    this.lastFrameTime = performance.now();

    // Live simulation state pushed from app.js
    this.simState = {
      experimentId: "ohms-law",
      requiredIds: [],
      allApparatusPlaced: false,
      voltage: 6.0,
      resistance: 100,
      current: 0.06,
      isSwitchClosed: true,
      vBaseAdded: 0,
      isFlowing: false,
      hasIndicator: false,
      buretteFilled: false,
      unmixedDrops: 0,
      colorHex: 0xe2e8f0,
      colorOpacity: 0.50,
      slideStained: false,
      slideCovered: false,
      titrationColorRgb: null,
      pH: 1.0,
      magnification: 10,
      fineFocus: 0.5,
      autoWired: false
    };

    // Animated 3D pour/drop/stain/coverslip effects queue
    this.activeAnims = [];
    this.fxGroup = null;
    this.specimenCurrentColor = null;
    this.specimenTargetColor = null;

    // 3D terminal-to-terminal dynamic wires group
    this.wiresGroup = null;
    this.wireRecords = []; // [{ id, fromObj, fromTerm, toObj, toTerm, color, curve, pulseMeshes, tubeMesh }]
    this.manualWires = []; // [{ id, fromInstanceId, fromTerm, toInstanceId, toTerm, color }]
    this.pendingTerminal = null; // { obj, termName, color }
    this.hoveredTerminal = null;
    this.draftWireMesh = null;
    this.wireMode = false; // optional explicit mode; clicking any glowing terminal works in ANY mode!
    this.lastWiringFeedback = null; // { type: "info"|"success"|"warning"|"error", message }
    this.circuitStatus = {
      wireCount: 0,
      seriesLoopComplete: false,
      ammeterInSeries: false,
      voltmeterInParallel: false,
      switchInLoop: false,
      shortCircuit: false,
      hasPower: false
    };

    this.currentColorObj = null;
    this.targetColorObj = null;

    // Bound event handlers so dispose() removes them cleanly
    this._onPointerDown = (e) => this.handlePointerDown(e);
    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onPointerUp = () => this.handlePointerUp();
    this._onKeyDown = (e) => {
      if (e.key === "Escape" && this.pendingTerminal) {
        this.cancelPendingWire();
      }
    };
    this._onWindowResize = () => this.onWindowResize();

    if (this.container && window.THREE) {
      this.initScene();
    }
  }

  // Procedural brushed-slate + millimeter grid bench texture
  createWorkbenchTexture(THREE) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext("2d");

    // REAL dark phenolic-resin / slate university lab tabletop (high contrast against white, glass & metal!)
    const grad = ctx.createLinearGradient(0, 0, 1024, 640);
    grad.addColorStop(0, "#2f3846");
    grad.addColorStop(0.5, "#232a35");
    grad.addColorStop(1, "#2a3340");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 640);

    // Subtle matte stone micro-speckle texture (authentic epoxy/phenolic lab benchtop)
    for (let i = 0; i < 1600; i++) {
      const alpha = Math.random() * 0.035;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.6})`;
      ctx.fillRect(Math.random() * 1024, Math.random() * 640, 2 + Math.random() * 4, 1 + Math.random() * 2);
    }

    // Crisp subtle etched lab measurement grid
    ctx.strokeStyle = "rgba(226, 232, 240, 0.065)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 640); ctx.stroke();
    }
    for (let y = 0; y <= 640; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
    }

    // Major etched grid lines
    ctx.strokeStyle = "rgba(226, 232, 240, 0.14)";
    ctx.lineWidth = 1.2;
    for (let x = 0; x <= 1024; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 640); ctx.stroke();
    }
    for (let y = 0; y <= 640; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
    }

    // Crisp machined border frame inside tabletop edge
    ctx.strokeStyle = "rgba(148, 163, 184, 0.34)";
    ctx.lineWidth = 2.4;
    ctx.strokeRect(20, 20, 984, 600);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  initScene() {
    const THREE = window.THREE;
    if (!THREE || !this.container) return;

    const rect = this.container.getBoundingClientRect();
    const width = Math.max(rect.width || this.container.clientWidth || 800, 300);
    const height = Math.max(rect.height || this.container.clientHeight || 500, 240);

    // 1. SCENE & ATMOSPHERIC DEPTH (Soft cool stone-gray lab room — strong contrast vs dark slate bench!)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd2dae4);
    this.scene.fog = new THREE.FogExp2(0xd2dae4, 0.014);

    this.currentColorObj = new THREE.Color(0xe2e8f0);
    this.targetColorObj = new THREE.Color(0xe2e8f0);
    this.specimenCurrentColor = new THREE.Color(0xcbd5e1);
    this.specimenTargetColor = new THREE.Color(0xcbd5e1);
    this.dragOffset = new THREE.Vector3();

    // 2. PERSPECTIVE CAMERA (auto-pulls back slightly on portrait phones!)
    const isPortrait = width < height;
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    this.camera.position.set(0, isPortrait ? 6.8 : 5.8, isPortrait ? 13.8 : 10.2);
    this.camera.lookAt(0, 1.1, 0);

    // 3. WEBGL RENDERER
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.touchAction = "none";

    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);

    // 4. ORBIT CONTROLS
    if (THREE.OrbitControls) {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
      this.controls.minPolarAngle = 0.12;
      this.controls.minDistance = 2.6;
      this.controls.maxDistance = 18.0;
      this.controls.target.set(0, 1.1, 0);
      this.controls.update();
    }

    // 5. REALISTIC 3-POINT LAB STUDIO LIGHTING (crisp shadows + specular highlights on metal/glass)
    const ambient = new THREE.AmbientLight(0xf8fafc, 0.42);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x3b4757, 0.54);
    hemi.position.set(0, 18, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.18);
    keyLight.position.set(6, 13, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc8dcf5, 0.55);
    rimLight.position.set(-7, 7, -6);
    this.scene.add(rimLight);

    const frontFill = new THREE.DirectionalLight(0xeef4fb, 0.34);
    frontFill.position.set(0, 4, 11);
    this.scene.add(frontFill);

    // 6. LABORATORY WORKBENCH ENVIRONMENT
    this.buildLabEnvironment(THREE);

    // 7. WIRES GROUP, FX GROUP, SELECTION HELPER & PLACEMENT RETICLE
    this.wiresGroup = new THREE.Group();
    this.wiresGroup.name = "dynamic_3d_wires";
    this.scene.add(this.wiresGroup);

    this.fxGroup = new THREE.Group();
    this.fxGroup.name = "interactive_3d_fx";
    this.scene.add(this.fxGroup);

    this.selectionHelper = new THREE.BoxHelper(new THREE.Mesh(), 0x2563eb);
    this.selectionHelper.visible = false;
    this.scene.add(this.selectionHelper);

    this.placementReticle = new THREE.Group();
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.66, 32),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    const dotCenter = new THREE.Mesh(
      new THREE.CircleGeometry(0.08, 16),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide })
    );
    dotCenter.rotation.x = -Math.PI / 2;
    this.placementReticle.add(ringOuter, dotCenter);
    this.placementReticle.position.y = 0.03;
    this.placementReticle.visible = false;
    this.scene.add(this.placementReticle);

    // 8. RAYCAST PLANE (y = 0)
    const planeGeo = new THREE.PlaneGeometry(80, 80);
    planeGeo.rotateX(-Math.PI / 2);
    this.tablePlane = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ visible: false }));
    this.scene.add(this.tablePlane);

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    // 9. LISTENERS & RESIZE OBSERVER
    // Use CAPTURE phase for pointerdown so dragging ANY 3D object (including tall microscope/burette)
    // intercepts before OrbitControls starts orbiting/capturing the pointer!
    this.dragPlane = null;
    this.activeDragPointerId = null;
    this._onPointerCancel = () => this.handlePointerUp();
    this.renderer.domElement.addEventListener("pointerdown", this._onPointerDown, true);
    window.addEventListener("pointermove", this._onPointerMove);
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerCancel);
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("resize", this._onWindowResize);

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.onWindowResize());
      this.resizeObserver.observe(this.container);
    }

    this.lastFrameTime = performance.now();
    this.animate();
  }

  buildLabEnvironment(THREE) {
    const benchTex = this.createWorkbenchTexture(THREE);

    // Workbench top (14 x 0.42 x 9) — unmistakable dark phenolic-resin lab tabletop!
    const topGeo = new THREE.BoxGeometry(14, 0.42, 9);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x181e27, roughness: 0.50, metalness: 0.25 });
    const topMat = new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.54, metalness: 0.12 });
    const tableMesh = new THREE.Mesh(topGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    tableMesh.position.set(0, -0.21, 0);
    tableMesh.receiveShadow = true;
    tableMesh.castShadow = true;
    this.scene.add(tableMesh);

    // Anodized dark-steel under-bevel lip & front apron rail for solid real-table silhouette
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(14.12, 0.08, 9.12),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.55 })
    );
    rim.position.set(0, -0.44, 0);
    this.scene.add(rim);

    const frontApron = new THREE.Mesh(
      new THREE.BoxGeometry(12.8, 0.46, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.55, metalness: 0.25 })
    );
    frontApron.position.set(0, -0.71, 3.62);
    this.scene.add(frontApron);

    // Brushed stainless-steel workbench legs with dark leveling feet
    const legMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.34, metalness: 0.65 });
    const legGeo = new THREE.BoxGeometry(0.46, 4.1, 0.46);
    const footMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
    [[-6.2, -3.7], [6.2, -3.7], [-6.2, 3.7], [6.2, 3.7]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, -2.53, lz);
      leg.castShadow = true;
      this.scene.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), footMat);
      foot.position.set(lx, -4.54, lz);
      this.scene.add(foot);
    });

    // Subtle stone-gray tiled lab floor beneath bench
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0xc2ccd8, roughness: 0.90, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.6;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Soft cool stone-gray lab back wall with dark baseboard molding
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 16),
      new THREE.MeshStandardMaterial({ color: 0xd9e0e8, roughness: 0.95, metalness: 0.02 })
    );
    backWall.position.set(0, 3.4, -7.2);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const wallTrim = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.06, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
    );
    wallTrim.position.set(0, 2.2, -7.12);
    this.scene.add(wallTrim);

    // Dark-slate floating background reagent shelf with understated lab glassware props
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.16, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x2b3441, roughness: 0.52, metalness: 0.25 })
    );
    shelf.position.set(0, 3.3, -6.7);
    shelf.receiveShadow = true;
    shelf.castShadow = true;
    this.scene.add(shelf);

    // Subtle background lab props on the shelf for genuine lab atmosphere
    const bgAmber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.68, 16),
      new THREE.MeshPhysicalMaterial({ color: 0x78350f, transparent: true, opacity: 0.72, roughness: 0.2, clearcoat: 0.8 })
    );
    bgAmber.position.set(-4.1, 3.72, -6.65);
    const bgAmberCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    bgAmberCap.position.set(-4.1, 4.12, -6.65);
    const bgBlue = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.58, 16),
      new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.62, roughness: 0.18, clearcoat: 0.8 })
    );
    bgBlue.position.set(-3.45, 3.67, -6.65);
    const bgFlask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.28, 0.62, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xbfdbfe, transparent: true, opacity: 0.45, roughness: 0.12, clearcoat: 0.9 })
    );
    bgFlask.position.set(3.85, 3.69, -6.65);
    const bgJar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.20, 0.48, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 })
    );
    bgJar.position.set(3.25, 3.62, -6.65);
    this.scene.add(bgAmber, bgAmberCap, bgBlue, bgFlask, bgJar);
  }

  // Show/hide 3D table placement reticle while dragging from Equipment Toolbox
  updatePlacementReticle(clientX, clientY, visible) {
    if (!this.placementReticle || !this.renderer) return;
    if (!visible) {
      this.placementReticle.visible = false;
      return;
    }
    const pt = this.get3DDropPosition(clientX, clientY);
    this.placementReticle.position.set(
      Math.max(-6.2, Math.min(6.2, pt.x)),
      0.03,
      Math.max(-3.8, Math.min(3.8, pt.z))
    );
    this.placementReticle.visible = true;
  }

  updateMouseCoords(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  get3DDropPosition(clientX, clientY) {
    const THREE = window.THREE;
    if (!this.renderer || !this.camera || !this.tablePlane) {
      return new THREE.Vector3(0, 0, 0);
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const hits = this.raycaster.intersectObject(this.tablePlane);
    if (hits.length > 0) {
      const p = hits[0].point;
      return new THREE.Vector3(
        Math.max(-6.0, Math.min(6.0, p.x)),
        0,
        Math.max(-3.6, Math.min(3.6, p.z))
      );
    }

    const count = this.sceneObjects.length;
    return new THREE.Vector3((count % 3) * 2.5 - 2.5, 0, Math.floor(count / 3) * 2.0 - 1.0);
  }

  attachTerminalNodes(obj) {
    const THREE = window.THREE;
    const terms = obj.meshGroup.userData.terminals;
    if (!terms) return;

    const termColorMap = {
      pos: 0xf43f5e,
      in: 0xf43f5e,
      neg: 0x3b82f6,
      out: 0x3b82f6,
      wiper: 0xf59e0b
    };

    const nodeGroup = new THREE.Group();
    nodeGroup.name = "terminal_hit_nodes";

    Object.entries(terms).forEach(([termName, localPos]) => {
      const color = termColorMap[termName] || 0x22d3ee;

      // Subtle glowing halo sphere sitting right on the binding post tip
      const visual = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 16, 16),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 })
      );
      visual.position.copy(localPos);

      // Larger invisible hit sphere so clicking terminals is effortless for students
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.copy(localPos);
      hit.userData.isTerminalHit = true;
      hit.userData.instanceId = obj.instanceId;
      hit.userData.termName = termName;
      hit.userData.visualMesh = visual;
      hit.userData.baseColor = color;

      nodeGroup.add(visual, hit);
    });

    obj.meshGroup.add(nodeGroup);
    obj.terminalNodes = nodeGroup;
  }

  getAllTerminalHitMeshes() {
    const hits = [];
    this.sceneObjects.forEach(obj => {
      if (obj.terminalNodes) {
        obj.terminalNodes.children.forEach(c => {
          if (c.userData && c.userData.isTerminalHit) hits.push(c);
        });
      }
    });
    return hits;
  }

  isAllApparatusPlaced() {
    const req = this.simState.requiredIds || [];
    if (req.length === 0) return !!this.simState.allApparatusPlaced;
    return req.every(id => this.sceneObjects.some(o => o.equipmentId === id));
  }

  getApparatusProgress() {
    const req = this.simState.requiredIds || [];
    const placed = req.filter(id => this.sceneObjects.some(o => o.equipmentId === id)).length;
    return { placed, total: req.length };
  }

  showMissingApparatusFeedback(actionLabel = "run this experiment") {
    const { placed, total } = this.getApparatusProgress();
    const msg = total > 0
      ? `Place all required apparatus on the 3D table first (${placed}/${total}) before you ${actionLabel}.`
      : `Place all required apparatus on the 3D table first before you ${actionLabel}.`;
    this.setWiringFeedback("warning", msg);
  }

  setWiringFeedback(type, message) {
    this.lastWiringFeedback = { type, message, ts: Date.now() };
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  setWireMode(enabled) {
    if (enabled && !this.isAllApparatusPlaced()) {
      this.wireMode = false;
      this.cancelPendingWire();
      this.showMissingApparatusFeedback("connect wires");
      return;
    }
    this.wireMode = !!enabled;
    if (!enabled) this.cancelPendingWire();
    else {
      this.setWiringFeedback("info", "Click any glowing terminal (red + / blue −) to start a wire, then click another terminal to connect.");
    }
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.style.cursor = this.wireMode ? "crosshair" : "grab";
    }
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  cancelPendingWire() {
    this.pendingTerminal = null;
    this.removeDraftWire();
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  removeDraftWire() {
    if (this.draftWireMesh) {
      this.scene.remove(this.draftWireMesh);
      if (this.draftWireMesh.geometry) this.draftWireMesh.geometry.dispose();
      if (this.draftWireMesh.material) this.draftWireMesh.material.dispose();
      this.draftWireMesh = null;
    }
  }

  updateDraftWire(clientX, clientY) {
    if (!this.pendingTerminal || !this.scene || !window.THREE) return;
    const THREE = window.THREE;
    const p1 = this.getWorldTerminalPos(this.pendingTerminal.obj, this.pendingTerminal.termName);
    const pt = this.get3DDropPosition(clientX, clientY);
    const p2 = new THREE.Vector3(pt.x, 0.45, pt.z);
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    mid.y = Math.max(p1.y, p2.y) + 0.55;

    this.removeDraftWire();
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const geo = new THREE.TubeGeometry(curve, 20, 0.032, 8, false);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 });
    this.draftWireMesh = new THREE.Mesh(geo, mat);
    this.scene.add(this.draftWireMesh);
  }

  completeOrStartTerminalWire(hitUserData) {
    if (!this.isAllApparatusPlaced()) {
      this.pendingTerminal = null;
      this.removeDraftWire();
      this.showMissingApparatusFeedback("connect wires");
      return;
    }
    const obj = this.sceneObjects.find(o => o.instanceId === hitUserData.instanceId);
    if (!obj) return;
    const termName = hitUserData.termName;

    // Starting a new manual wire
    if (!this.pendingTerminal) {
      this.pendingTerminal = { obj, termName, color: hitUserData.baseColor };
      this.setWiringFeedback(
        "info",
        `Wire started at ${obj.name} (${termName.toUpperCase()}). Now click a terminal on another component (Esc to cancel).`
      );
      return;
    }

    const from = this.pendingTerminal;
    this.pendingTerminal = null;
    this.removeDraftWire();

    // Prevent connecting a component back to itself
    if (from.obj.instanceId === obj.instanceId) {
      this.setWiringFeedback("warning", "Connect two different components — don't wire a component directly to itself.");
      return;
    }

    // Prevent duplicate connection between the same two terminals
    const duplicate = this.manualWires.some(w =>
      (w.fromInstanceId === from.obj.instanceId && w.fromTerm === from.termName && w.toInstanceId === obj.instanceId && w.toTerm === termName) ||
      (w.fromInstanceId === obj.instanceId && w.fromTerm === termName && w.toInstanceId === from.obj.instanceId && w.toTerm === from.termName)
    );
    if (duplicate) {
      this.setWiringFeedback("warning", "Those two terminals are already connected!");
      return;
    }

    // Choose educational wire color
    let wireColor = 0x22d3ee;
    if (from.obj.equipmentId === "voltmeter" || obj.equipmentId === "voltmeter") {
      wireColor = (from.termName === "pos" || termName === "pos") ? 0xf43f5e : 0x3b82f6;
    } else if (from.termName === "pos" || from.termName === "in") {
      wireColor = 0x22d3ee;
    }

    this.manualWires.push({
      id: `mwire_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      fromInstanceId: from.obj.instanceId,
      fromTerm: from.termName,
      toInstanceId: obj.instanceId,
      toTerm: termName,
      color: wireColor
    });

    this.rebuild3DWiresIfNeeded();
    this.evaluateCircuitTopology();

    // Specific educational feedback based on connection
    if (this.circuitStatus.shortCircuit) {
      this.setWiringFeedback("error", "⚠️ Short circuit! An ammeter or wire connected directly across the battery bypasses the resistor.");
    } else if (this.circuitStatus.seriesLoopComplete && this.circuitStatus.ammeterInSeries && this.circuitStatus.voltmeterInParallel) {
      this.setWiringFeedback("success", "🎉 Perfect Ohm's Law circuit! Ammeter is in SERIES and Voltmeter is in PARALLEL across the resistor.");
    } else if (this.circuitStatus.seriesLoopComplete) {
      this.setWiringFeedback("success", "✓ Main series loop closed! Current is flowing. Tip: connect Voltmeter in parallel across Resistor to read voltage.");
    } else {
      this.setWiringFeedback("info", `Connected ${from.obj.name} (${from.termName.toUpperCase()}) → ${obj.name} (${termName.toUpperCase()}).`);
    }

    this.applySimulationVisuals(0);
  }

  undoLastWire() {
    if (this.manualWires.length === 0) return;
    this.manualWires.pop();
    this.simState.autoWired = this.manualWires.length > 0;
    this.rebuild3DWiresIfNeeded();
    this.evaluateCircuitTopology();
    this.setWiringFeedback("info", "Removed the last wire.");
    this.applySimulationVisuals(0);
  }

  removeWireById(wireId) {
    this.manualWires = this.manualWires.filter(w => w.id !== wireId);
    this.simState.autoWired = this.manualWires.length > 0;
    this.rebuild3DWiresIfNeeded();
    this.evaluateCircuitTopology();
    this.setWiringFeedback("info", "Wire disconnected. Click any two terminals to reconnect.");
    this.applySimulationVisuals(0);
  }

  handlePointerDown(e) {
    if (e.button !== 0) return; // left click only for terminals/select/drag
    this.updateMouseCoords(e);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // 1. PRIORITY: Clicking a glowing 3D terminal node starts or completes a manual wire!
    const termHits = this.raycaster.intersectObjects(this.getAllTerminalHitMeshes(), false);
    if (termHits.length > 0) {
      e.stopImmediatePropagation();
      this.completeOrStartTerminalWire(termHits[0].object.userData);
      return;
    }

    // 2. If in Wire Mode and clicking an existing wire tube, disconnect it!
    const wireMeshes = this.wireRecords.map(r => r.tubeMesh).filter(Boolean);
    if (this.wireMode && wireMeshes.length > 0) {
      const wHits = this.raycaster.intersectObjects(wireMeshes, false);
      if (wHits.length > 0) {
        e.stopImmediatePropagation();
        this.removeWireById(wHits[0].object.userData.wireId);
        return;
      }
    }

    // Cancel pending draft wire if clicking away from terminals
    if (this.pendingTerminal) {
      e.stopImmediatePropagation();
      this.cancelPendingWire();
      return;
    }

    // 3. Otherwise, select and drag 3D component body
    const pickMeshes = [];
    this.sceneObjects.forEach(obj => {
      obj.meshGroup.traverse(child => {
        if (child.isMesh && !child.userData.isTerminalHit) {
          child.userData.parentInstanceId = obj.instanceId;
          pickMeshes.push(child);
        }
      });
    });

    const intersects = this.raycaster.intersectObjects(pickMeshes, false);
    if (intersects.length > 0) {
      const hit = intersects[0];
      const hitId = hit.object.userData.parentInstanceId;
      const target = this.sceneObjects.find(o => o.instanceId === hitId);
      if (target) {
        // Intercept BEFORE OrbitControls starts rotating/capturing pointer!
        e.stopImmediatePropagation();
        e.preventDefault();

        this.selectObject(target);
        this.isDragging3DObject = true;
        this.activeDragPointerId = e.pointerId;
        if (this.controls) this.controls.enabled = false;
        if (this.renderer && this.renderer.domElement) {
          this.renderer.domElement.style.cursor = "grabbing";
        }

        // Drag on a horizontal plane passing through the EXACT grab height (prevents parallax jump on tall Microscope/Burette!)
        const THREE = window.THREE;
        const grabY = Math.max(0, Math.min(4.5, hit.point.y));
        this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -grabY);
        const planeHit = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.dragPlane, planeHit)) {
          this.dragOffset.set(target.x - planeHit.x, 0, target.z - planeHit.z);
        } else {
          this.dragOffset.set(0, 0, 0);
        }
      }
    } else {
      this.deselectAll();
    }
  }

  handlePointerMove(e) {
    // Update live draft 3D wire when drawing from a terminal
    if (this.pendingTerminal) {
      this.updateDraftWire(e.clientX, e.clientY);
      return;
    }

    // Highlight hovered terminal node for crisp visual affordance
    if (this.renderer && this.camera && !this.isDragging3DObject) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        this.updateMouseCoords(e);
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const termHits = this.raycaster.intersectObjects(this.getAllTerminalHitMeshes(), false);
        const hitVis = termHits.length > 0 ? termHits[0].object.userData.visualMesh : null;
        if (this.hoveredTerminal !== hitVis) {
          if (this.hoveredTerminal) this.hoveredTerminal.scale.set(1, 1, 1);
          this.hoveredTerminal = hitVis;
          if (this.hoveredTerminal) this.hoveredTerminal.scale.set(1.45, 1.45, 1.45);
          this.renderer.domElement.style.cursor = this.hoveredTerminal || this.wireMode ? "crosshair" : "grab";
        }
      }
    }

    if (!this.isDragging3DObject || !this.selectedObject) return;
    if (this.activeDragPointerId !== null && e.pointerId !== this.activeDragPointerId) return;
    this.updateMouseCoords(e);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const THREE = window.THREE;
    const plane = this.dragPlane || new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pt = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(plane, pt)) {
      this.selectedObject.x = Math.max(-5.8, Math.min(5.8, pt.x + this.dragOffset.x));
      this.selectedObject.z = Math.max(-3.5, Math.min(3.5, pt.z + this.dragOffset.z));
      this.selectedObject.meshGroup.position.x = this.selectedObject.x;
      this.selectedObject.meshGroup.position.z = this.selectedObject.z;

      this.checkProximitySnapping(this.selectedObject);
      this.syncSnappedChildren(this.selectedObject);
      this.rebuild3DWiresIfNeeded();
      if (this.selectionHelper && this.selectionHelper.visible) {
        this.selectionHelper.update();
      }
    }
  }

  handlePointerUp() {
    if (this.isDragging3DObject) {
      const movedObj = this.selectedObject;
      this.isDragging3DObject = false;
      this.activeDragPointerId = null;
      this.dragPlane = null;
      if (this.controls) this.controls.enabled = true;
      if (this.renderer && this.renderer.domElement) {
        this.renderer.domElement.style.cursor = this.wireMode ? "crosshair" : "grab";
      }
      if (movedObj) this.checkProximityActions(movedObj);
      if (this.onSceneUpdate) this.onSceneUpdate();
    }
  }

  addApparatusToScene(equipmentData, x3d = 0, z3d = 0) {
    if (!this.scene || !window.THREE) return null;
    // Wires connect directly between device terminals — never spawn a coil sitting on the table!
    if (equipmentData.id === "wire") {
      this.setWireMode(true);
      return null;
    }
    // Guarantee zero leftover 2D drag ghost overlays remain on the 3D table
    document.querySelectorAll(".labsphere-drag-ghost, #custom-pointer-drag-ghost, #active-drag-ghost").forEach(el => {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    if (this.placementReticle) this.placementReticle.visible = false;

    const instanceId = `${equipmentData.id}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;

    const meshGroup = ThreeApparatusFactory.create3DModel(equipmentData.id, {
      ...(equipmentData.defaultParams || {}),
      voltage: this.simState.voltage,
      isSwitchClosed: this.simState.isSwitchClosed
    });
    if (!meshGroup) return null;

    // Slight stagger if spawning right on top of an existing object
    let px = Math.max(-6.0, Math.min(6.0, x3d));
    let pz = Math.max(-3.6, Math.min(3.6, z3d));
    const tooClose = this.sceneObjects.some(o => Math.hypot(o.x - px, o.z - pz) < 0.7);
    if (tooClose && !["slide-chick", "conical-flask"].includes(equipmentData.id)) {
      const idx = this.sceneObjects.length;
      px = Math.max(-5.5, Math.min(5.5, px + ((idx % 2 === 0 ? 1 : -1) * 1.4)));
      pz = Math.max(-3.2, Math.min(3.2, pz + 0.6));
    }

    meshGroup.position.set(px, 0, pz);
    this.scene.add(meshGroup);

    const newObj = {
      instanceId,
      equipmentId: equipmentData.id,
      name: equipmentData.name,
      icon: equipmentData.icon,
      category: equipmentData.category,
      meshGroup,
      x: px,
      y: 0,
      z: pz,
      isSelected: false,
      isSnapped: false,
      params: { ...(equipmentData.defaultParams || {}) }
    };

    this.sceneObjects.push(newObj);
    this.attachTerminalNodes(newObj);
    this.checkProximitySnapping(newObj);
    this.checkProximityActions(newObj);

    // Dropping the Connecting Wire tool turns on Manual Wire Mode once all apparatus are on the table!
    if (equipmentData.id === "wire") {
      if (this.isAllApparatusPlaced()) {
        this.wireMode = true;
        this.lastWiringFeedback = {
          type: "info",
          message: "Wire Mode active! Click any glowing red (+) or blue (−) terminal, then click another terminal to connect a wire."
        };
      } else {
        const { placed, total } = this.getApparatusProgress();
        this.wireMode = false;
        this.lastWiringFeedback = {
          type: "info",
          message: `Connecting Wire placed! Add the remaining apparatus (${placed}/${total}) before wiring the circuit.`
        };
      }
    }

    this.rebuild3DWiresIfNeeded();
    this.evaluateCircuitTopology();
    this.selectObject(newObj);
    this.applySimulationVisuals(0);

    if (this.onSceneUpdate) this.onSceneUpdate();
    return newObj;
  }

  selectObject(obj) {
    this.sceneObjects.forEach(o => { o.isSelected = false; });
    this.selectedObject = obj;
    if (obj && this.selectionHelper) {
      obj.isSelected = true;
      this.selectionHelper.setFromObject(obj.meshGroup);
      this.selectionHelper.visible = true;
    }
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  deselectAll() {
    if (!this.selectedObject) return;
    this.sceneObjects.forEach(o => { o.isSelected = false; });
    this.selectedObject = null;
    if (this.selectionHelper) this.selectionHelper.visible = false;
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  rotateSelectedObject() {
    if (!this.selectedObject) return;
    this.selectedObject.meshGroup.rotation.y += Math.PI / 2;
    this.syncSnappedChildren(this.selectedObject);
    this.rebuild3DWiresIfNeeded();
    if (this.selectionHelper && this.selectionHelper.visible) {
      this.selectionHelper.update();
    }
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  resetCamera() {
    if (!this.camera || !this.controls || !this.container) return;
    const rect = this.container.getBoundingClientRect();
    const isPortrait = rect.width < rect.height;
    this.camera.position.set(0, isPortrait ? 6.8 : 5.8, isPortrait ? 13.8 : 10.2);
    this.controls.target.set(0, 1.1, 0);
    this.controls.update();
  }

  removeSelectedObject() {
    if (!this.selectedObject) return;
    this.removeObjectByInstanceId(this.selectedObject.instanceId);
  }

  removeObjectByInstanceId(instanceId) {
    const idx = this.sceneObjects.findIndex(o => o.instanceId === instanceId);
    if (idx === -1) return;

    const obj = this.sceneObjects[idx];
    this.scene.remove(obj.meshGroup);
    obj.meshGroup.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });

    this.sceneObjects.splice(idx, 1);
    // Notify app.js if key state-holding apparatus or any required item is deleted so flows/flags reset cleanly!
    if (!this.isAllApparatusPlaced()) {
      this.wireMode = false;
      this.pendingTerminal = null;
      this.removeDraftWire();
    }
    if (this.onLabAction) {
      if (obj.equipmentId === "burette") this.onLabAction("removed-burette");
      else if (obj.equipmentId === "conical-flask") this.onLabAction("removed-flask");
      else if (["slide-chick", "slide-stem", "slide-onion"].includes(obj.equipmentId)) this.onLabAction("removed-slide");
      else this.onLabAction("removed-any");
    }
    // Cancel any active animation referencing the deleted object
    this.activeAnims = this.activeAnims.filter(a => {
      if (a.bottleId === instanceId || a.targetId === instanceId) {
        if (typeof a.cleanup === "function") a.cleanup();
        return false;
      }
      return true;
    });
    // Drop any manual wires attached to the deleted component
    this.manualWires = this.manualWires.filter(w => w.fromInstanceId !== instanceId && w.toInstanceId !== instanceId);
    if (this.pendingTerminal && this.pendingTerminal.obj.instanceId === instanceId) {
      this.pendingTerminal = null;
      this.removeDraftWire();
    }
    if (this.selectedObject && this.selectedObject.instanceId === instanceId) {
      this.selectedObject = null;
      if (this.selectionHelper) this.selectionHelper.visible = false;
    }

    this.rebuild3DWiresIfNeeded();
    this.evaluateCircuitTopology();
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  clearScene() {
    const list = [...this.sceneObjects];
    list.forEach(o => this.removeObjectByInstanceId(o.instanceId));
    this.sceneObjects = [];
    this.selectedObject = null;
    this.manualWires = [];
    this.pendingTerminal = null;
    this.wireMode = false;
    this.lastWiringFeedback = null;
    this.simState.autoWired = false;
    this.removeDraftWire();
    this.clearActiveAnims();
    if (this.selectionHelper) this.selectionHelper.visible = false;
    this.clear3DWires();
    this.evaluateCircuitTopology();
    if (this.onSceneUpdate) this.onSceneUpdate();
  }

  // Keep snapped flask/slide unconditionally locked when moving or rotating its parent stand/microscope!
  syncSnappedChildren(parentObj) {
    if (!parentObj) return;
    const THREE = window.THREE;
    if (parentObj.equipmentId === "microscope" && parentObj.meshGroup.userData.stageSnapLocal) {
      parentObj.meshGroup.updateMatrixWorld(true);
      this.sceneObjects.forEach(o => {
        if (["slide-chick", "slide-stem", "slide-onion"].includes(o.equipmentId) && o.isSnapped) {
          const localSnap = parentObj.meshGroup.userData.stageSnapLocal.clone();
          localSnap.applyMatrix4(parentObj.meshGroup.matrixWorld);
          o.x = localSnap.x;
          o.y = localSnap.y;
          o.z = localSnap.z;
          o.meshGroup.position.set(localSnap.x, localSnap.y, localSnap.z);
          o.meshGroup.rotation.y = parentObj.meshGroup.rotation.y;
        }
      });
    }
    if (parentObj.equipmentId === "burette" && THREE) {
      parentObj.meshGroup.updateMatrixWorld(true);
      this.sceneObjects.forEach(o => {
        if (o.equipmentId === "conical-flask" && o.isSnapped) {
          const tileWorld = new THREE.Vector3(0.28, 0.225, 0);
          tileWorld.applyMatrix4(parentObj.meshGroup.matrixWorld);
          o.x = tileWorld.x;
          o.y = tileWorld.y;
          o.z = tileWorld.z;
          o.meshGroup.position.set(tileWorld.x, tileWorld.y, tileWorld.z);
        }
      });
    }
  }

  clearActiveAnims() {
    this.activeAnims = [];
    if (this.fxGroup) {
      while (this.fxGroup.children.length > 0) {
        const c = this.fxGroup.children[0];
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
        this.fxGroup.remove(c);
      }
    }
  }

  // Detect dragging reagent bottles / coverslip close to their target apparatus!
  checkProximityActions(obj) {
    if (!obj) return;
    if (!this.isAllApparatusPlaced()) return;
    const eq = obj.equipmentId;

    // 1. Phenolphthalein bottle near Conical Flask -> add indicator drops!
    if (eq === "indicator-phenolphthalein") {
      const flask = this.sceneObjects.find(o => o.equipmentId === "conical-flask");
      if (flask && Math.hypot(obj.x - flask.x, obj.z - flask.z) < 1.8) {
        this.triggerLabAction("add-indicator", obj, flask);
      }
    }

    // 2. 0.1 M NaOH bottle near Burette -> fill burette to 50 mL!
    if (eq === "titrant-naoh") {
      const bur = this.sceneObjects.find(o => o.equipmentId === "burette");
      if (bur && Math.hypot(obj.x - bur.x, obj.z - bur.z) < 1.85) {
        this.triggerLabAction("fill-burette", obj, bur);
      }
    }

    // 3. Methylene Blue stain near Chick Cell Slide -> stain specimen!
    if (eq === "stain-methylene") {
      const slide = this.sceneObjects.find(o => o.equipmentId === "slide-chick");
      if (slide && Math.hypot(obj.x - slide.x, obj.z - slide.z) < 1.8) {
        this.triggerLabAction("stain-slide", obj, slide);
      }
    }

    // 4. Glass Coverslip box near Chick Cell Slide -> place coverslip onto specimen!
    if (eq === "coverslip") {
      const slide = this.sceneObjects.find(o => o.equipmentId === "slide-chick");
      if (slide && Math.hypot(obj.x - slide.x, obj.z - slide.z) < 1.8) {
        this.triggerLabAction("add-coverslip", obj, slide);
      }
    }
  }

  // Smooth 3D animated pour / drop / stain / coverslip placement!
  triggerLabAction(actionName, sourceObj = null, targetObj = null) {
    const THREE = window.THREE;
    if (!this.scene || !THREE) return;
    if (!this.isAllApparatusPlaced()) {
      this.showMissingApparatusFeedback("perform this action");
      return;
    }

    const findObj = (id) => this.sceneObjects.find(o => o.equipmentId === id);

    if (actionName === "add-indicator") {
      const flask = targetObj || findObj("conical-flask");
      const bottle = sourceObj || findObj("indicator-phenolphthalein");
      if (!flask) {
        this.setWiringFeedback("warning", "Place the Erlenmeyer Flask on the bench first!");
        return;
      }
      this.spawnTiltDropAnimation(bottle, flask, {
        offsetX: 0.55,
        offsetY: 1.95,
        dropColor: 0xf472b6,
        dropCount: 3,
        tiltZ: 0.95,
        onComplete: () => {
          this.simState.hasIndicator = true;
          if (this.onLabAction) this.onLabAction("add-indicator");
          this.setWiringFeedback("success", "✓ Added 3 drops of Phenolphthalein indicator to the Erlenmeyer Flask! (Colorless in acid; turns faint pink at pH 8.2–10.0.)");
        }
      });
    } else if (actionName === "fill-burette") {
      const bur = targetObj || findObj("burette");
      const bottle = sourceObj || findObj("titrant-naoh");
      if (!bur) {
        this.setWiringFeedback("warning", "Place the Glass Burette & Stand first!");
        return;
      }
      this.spawnTiltDropAnimation(bottle, bur, {
        offsetX: 0.85,
        offsetY: 5.25,
        targetOffsetX: 0.28,
        targetOffsetY: 4.95,
        dropColor: 0x38bdf8,
        dropCount: 5,
        tiltZ: 1.25,
        onComplete: () => {
          this.simState.buretteFilled = true;
          if (this.onLabAction) this.onLabAction("fill-burette");
          this.setWiringFeedback("success", "✓ Burette filled to 50.0 mL with 0.1 M NaOH standard solution! Ready to open stopcock and titrate.");
        }
      });
    } else if (actionName === "swirl-flask") {
      const flask = targetObj || findObj("conical-flask");
      if (!flask) {
        this.setWiringFeedback("warning", "Place the Erlenmeyer Flask on the bench first!");
        return;
      }
      if (this.activeAnims.some(a => a.kind === "swirl-flask")) return;

      const basePos = flask.meshGroup.position.clone();
      const baseRotY = flask.meshGroup.rotation.y;
      const refs = flask.meshGroup.userData.refs;

      this.activeAnims.push({
        kind: "swirl-flask",
        targetId: flask.instanceId,
        elapsed: 0,
        duration: 1.25,
        cleanup: () => {
          flask.meshGroup.position.copy(basePos);
          flask.meshGroup.rotation.set(0, baseRotY, 0);
        },
        update: (t) => {
          const env = Math.sin(t * Math.PI); // smooth ease-in & ease-out
          const ang = t * Math.PI * 6; // 3 full circular wrist swirls!
          const r = 0.14 * env;
          flask.meshGroup.position.x = basePos.x + Math.cos(ang) * r;
          flask.meshGroup.position.z = basePos.z + Math.sin(ang) * r;
          flask.meshGroup.rotation.z = Math.cos(ang) * 0.17 * env;
          flask.meshGroup.rotation.x = Math.sin(ang) * 0.17 * env;

          if (refs && refs.swirlSpotMat) {
            refs.swirlSpotMat.opacity = Math.max(0, refs.swirlSpotMat.opacity * (1 - t * 0.15));
          }
          if (refs && refs.meniscus) {
            refs.meniscus.rotation.z = ang * 0.6;
          }
        },
        done: () => {
          flask.meshGroup.position.copy(basePos);
          flask.meshGroup.rotation.set(0, baseRotY, 0);
          this.simState.unmixedDrops = 0;
          if (this.onLabAction) this.onLabAction("swirl-flask");

          const ph = this.simState.pH ?? 1.0;
          if (!this.simState.hasIndicator) {
            this.setWiringFeedback("info", "Flask swirled! Add Phenolphthalein indicator so you can see the color endpoint.");
          } else if (ph < 8.2) {
            this.setWiringFeedback("info", "Flask swirled — pink swirl faded back to colorless! Keep adding NaOH slowly until faint pink persists.");
          } else if (ph <= 10.0) {
            this.setWiringFeedback("success", "🎉 Pale blush pink persists after swirling! Exact endpoint reached (pH 8.2–10.0) — stop flow & record reading!");
          } else {
            this.setWiringFeedback("warning", "⚠️ Deep pink/magenta persists after swirling! You passed the endpoint (over-titrated).");
          }
        }
      });
    // Prevent dripping directly through the microscope turret/objectives if slide is already mounted
    } else if (actionName === "stain-slide") {
      const slide = targetObj || findObj("slide-chick");
      const bottle = sourceObj || findObj("stain-methylene");
      if (!slide) {
        this.setWiringFeedback("warning", "Place the Chick Cell Slide first!");
        return;
      }
      const onStage = !!slide.isSnapped;
      this.spawnTiltDropAnimation(bottle, slide, {
        offsetX: onStage ? 0.62 : 0.52,
        offsetY: onStage ? slide.y + 0.42 : slide.y + 1.25,
        offsetZ: onStage ? 0.52 : 0,
        targetOffsetX: 0.16,
        targetOffsetY: slide.y + 0.06,
        dropColor: 0x2563eb,
        dropCount: 3,
        tiltZ: 0.92,
        onComplete: () => {
          this.simState.slideStained = true;
          if (this.onLabAction) this.onLabAction("stain-slide");
          this.setWiringFeedback(
            "success",
            onStage
              ? "✓ Applied Methylene Blue stain! (Tip: in a real lab, stain on the bench before mounting under the lenses.)"
              : "✓ Applied Methylene Blue stain! Now place the Glass Coverslip before mounting on the stage."
          );
        }
      });
    } else if (actionName === "add-coverslip") {
      const slide = targetObj || findObj("slide-chick");
      if (!slide) {
        this.setWiringFeedback("warning", "Place the Chick Cell Slide first!");
        return;
      }
      const onStage = !!slide.isSnapped;
      // Drop a shimmering thin glass coverslip cleanly onto the slide (low clearance if mounted)
      const dropTile = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.018, 0.36),
        ThreeApparatusFactory.createGlassMaterial(THREE, 0x93c5fd, 0.72)
      );
      const dropHeight = onStage ? 0.32 : 1.05;
      const startY = slide.y + dropHeight;
      dropTile.position.set(slide.x + 0.18, startY, slide.z);
      if (this.fxGroup) this.fxGroup.add(dropTile);

      this.activeAnims.push({
        elapsed: 0,
        duration: 0.75,
        update: (t) => {
          const ease = 1 - Math.pow(1 - t, 3);
          dropTile.position.y = startY - ease * (dropHeight - 0.08);
          dropTile.rotation.y = (1 - ease) * 0.35;
        },
        done: () => {
          if (this.fxGroup) this.fxGroup.remove(dropTile);
          dropTile.geometry.dispose();
          dropTile.material.dispose();
          this.simState.slideCovered = true;
          if (this.onLabAction) this.onLabAction("add-coverslip");
          this.setWiringFeedback(
            "success",
            onStage
              ? "✓ Glass Coverslip placed! Adjust Fine Focus toward 50% for sharp cells."
              : "✓ Glass Coverslip placed! Now drag the prepared slide onto the microscope stage & focus."
          );
        }
      });
    }
  }

  spawnTiltDropAnimation(bottleObj, targetObj, opts) {
    const THREE = window.THREE;
    // Guard against double-triggering an animation on the same bottle (prevents mid-air stuck bottles!)
    if (bottleObj && this.activeAnims.some(a => a.bottleId === bottleObj.instanceId)) {
      return;
    }

    const duration = 1.65;
    const origPos = bottleObj ? bottleObj.meshGroup.position.clone() : null;
    const origRotZ = bottleObj ? bottleObj.meshGroup.rotation.z : 0;
    const baseTx = targetObj.x + (opts.targetOffsetX || 0);
    const baseTz = targetObj.z;
    const bottleTz = baseTz + (opts.offsetZ || 0);
    const topY = opts.offsetY;
    const destY = opts.targetOffsetY || (targetObj.y + 0.75);

    const drops = [];
    for (let i = 0; i < (opts.dropCount || 3); i++) {
      const dm = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshBasicMaterial({ color: opts.dropColor, transparent: true, opacity: 0 })
      );
      dm.scale.set(0.85, 1.35, 0.85);
      dm.position.set(baseTx, topY - 0.35, baseTz);
      if (this.fxGroup) this.fxGroup.add(dm);
      drops.push({ mesh: dm, delay: 0.25 + i * 0.16 });
    }

    const cleanupDrops = () => {
      drops.forEach(d => {
        if (this.fxGroup) this.fxGroup.remove(d.mesh);
        d.mesh.geometry.dispose();
        d.mesh.material.dispose();
      });
    };

    this.activeAnims.push({
      bottleId: bottleObj ? bottleObj.instanceId : null,
      targetId: targetObj ? targetObj.instanceId : null,
      elapsed: 0,
      duration,
      cleanup: () => {
        if (bottleObj && origPos) {
          bottleObj.meshGroup.position.copy(origPos);
          bottleObj.meshGroup.rotation.z = origRotZ;
        }
        cleanupDrops();
      },
      update: (t, el) => {
        if (bottleObj) {
          if (t < 0.25) {
            const p = t / 0.25;
            const ease = p * p * (3 - 2 * p);
            bottleObj.meshGroup.position.lerpVectors(
              origPos,
              new THREE.Vector3(baseTx + opts.offsetX, topY, bottleTz),
              ease
            );
            bottleObj.meshGroup.rotation.z = origRotZ + opts.tiltZ * ease;
          } else if (t > 0.72) {
            const p = (t - 0.72) / 0.28;
            const ease = p * p * (3 - 2 * p);
            bottleObj.meshGroup.position.lerpVectors(
              new THREE.Vector3(baseTx + opts.offsetX, topY, bottleTz),
              origPos,
              ease
            );
            bottleObj.meshGroup.rotation.z = origRotZ + opts.tiltZ * (1 - ease);
          }
        }

        drops.forEach(d => {
          const dtDrop = el - d.delay;
          if (dtDrop >= 0 && dtDrop <= 0.55) {
            const dp = dtDrop / 0.55;
            d.mesh.material.opacity = 0.92;
            d.mesh.position.y = (topY - 0.25) - (dp * dp) * ((topY - 0.25) - destY);
          } else {
            d.mesh.material.opacity = 0;
          }
        });
      },
      done: () => {
        if (bottleObj && origPos) {
          bottleObj.meshGroup.position.copy(origPos);
          bottleObj.meshGroup.rotation.z = origRotZ;
        }
        cleanupDrops();
        if (opts.onComplete) opts.onComplete();
      }
    });
  }

  updateActiveAnims(dt) {
    for (let i = this.activeAnims.length - 1; i >= 0; i--) {
      const a = this.activeAnims[i];
      a.elapsed += dt;
      const t = Math.min(1, a.elapsed / a.duration);
      a.update(t, a.elapsed);
      if (t >= 1) {
        this.activeAnims.splice(i, 1);
        a.done();
      }
    }
  }

  // Intelligent proximity snapping for microscope slide & titration flask
  checkProximitySnapping(obj) {
    // 1. Chick cell slide → Microscope mechanical stage
    if (["slide-chick", "slide-stem", "slide-onion"].includes(obj.equipmentId)) {
      const scope = this.sceneObjects.find(o => o.equipmentId === "microscope");
      if (scope) {
        const dist = Math.hypot(obj.x - scope.x, obj.z - scope.z);
        if (dist < 2.2) {
          const localSnap = scope.meshGroup.userData.stageSnapLocal.clone();
          scope.meshGroup.updateMatrixWorld(true);
          localSnap.applyMatrix4(scope.meshGroup.matrixWorld);
          obj.x = localSnap.x;
          obj.y = localSnap.y;
          obj.z = localSnap.z;
          obj.meshGroup.position.set(localSnap.x, localSnap.y, localSnap.z);
          obj.meshGroup.rotation.y = scope.meshGroup.rotation.y;
          obj.isSnapped = true;
          return;
        }
      }
      obj.y = 0;
      obj.meshGroup.position.y = 0;
      obj.isSnapped = false;
    }

    // 2. Conical flask → Burette stand white porcelain tile (directly beneath nozzle)
    if (obj.equipmentId === "conical-flask") {
      const bur = this.sceneObjects.find(o => o.equipmentId === "burette");
      if (bur) {
        const tileWorld = new window.THREE.Vector3(0.28, 0.225, 0);
        bur.meshGroup.updateMatrixWorld(true);
        tileWorld.applyMatrix4(bur.meshGroup.matrixWorld);
        const dist = Math.hypot(obj.x - tileWorld.x, obj.z - tileWorld.z);
        if (dist < 2.2) {
          obj.x = tileWorld.x;
          obj.y = tileWorld.y;
          obj.z = tileWorld.z;
          obj.meshGroup.position.set(tileWorld.x, tileWorld.y, tileWorld.z);
          obj.isSnapped = true;
          return;
        }
      }
      obj.y = 0;
      obj.meshGroup.position.y = 0;
      obj.isSnapped = false;
    }
  }

  // Build real 3D curved wires connecting Ohm's Law components once wired
  clear3DWires() {
    if (!this.wiresGroup) return;
    while (this.wiresGroup.children.length > 0) {
      const c = this.wiresGroup.children[0];
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
      this.wiresGroup.remove(c);
    }
    this.wireRecords = [];
  }

  getWorldTerminalPos(obj, termName) {
    const THREE = window.THREE;
    const terms = obj.meshGroup.userData.terminals;
    if (!terms || !terms[termName]) {
      return new THREE.Vector3(obj.x, 0.4, obj.z);
    }
    obj.meshGroup.updateMatrixWorld(true);
    return terms[termName].clone().applyMatrix4(obj.meshGroup.matrixWorld);
  }

  // Clear all wires (both visual meshes and stored manual connections)
  clearManualWires() {
    this.manualWires = [];
    this.pendingTerminal = null;
    this.removeDraftWire();
    this.simState.autoWired = false;
    this.clear3DWires();
    this.evaluateCircuitTopology();
    this.setWiringFeedback("info", "All wires cleared. Click any glowing terminal to wire the circuit yourself.");
    this.applySimulationVisuals(0);
  }

  // Optional "Show Solution / Auto-Connect" populates real editable manualWires
  autoConnectCircuit() {
    if (!this.isAllApparatusPlaced()) {
      this.showMissingApparatusFeedback("auto-wire the circuit");
      return;
    }
    const bat = this.sceneObjects.find(o => o.equipmentId === "battery");
    const res = this.sceneObjects.find(o => o.equipmentId === "resistor");
    const amm = this.sceneObjects.find(o => o.equipmentId === "ammeter");
    const volt = this.sceneObjects.find(o => o.equipmentId === "voltmeter");
    const sw = this.sceneObjects.find(o => o.equipmentId === "switch");
    const rheo = this.sceneObjects.find(o => o.equipmentId === "rheostat");

    if (!bat || !res) {
      this.setWiringFeedback("warning", "Place at least the DC Power Supply and Fixed Resistor first.");
      return;
    }

    this.manualWires = [];
    this.pendingTerminal = null;
    this.removeDraftWire();

    const seriesChain = [{ obj: bat, term: "pos" }];
    if (sw) { seriesChain.push({ obj: sw, term: "in" }, { obj: sw, term: "out" }); }
    if (amm) { seriesChain.push({ obj: amm, term: "pos" }, { obj: amm, term: "neg" }); }
    seriesChain.push({ obj: res, term: "in" }, { obj: res, term: "out" });
    if (rheo) { seriesChain.push({ obj: rheo, term: "in" }, { obj: rheo, term: "out" }); }
    seriesChain.push({ obj: bat, term: "neg" });

    for (let i = 0; i < seriesChain.length; i += 2) {
      const a = seriesChain[i];
      const b = seriesChain[i + 1];
      if (a && b) {
        this.manualWires.push({
          id: `awire_${i}_${Date.now()}`,
          fromInstanceId: a.obj.instanceId,
          fromTerm: a.term,
          toInstanceId: b.obj.instanceId,
          toTerm: b.term,
          color: 0x22d3ee
        });
      }
    }

    if (volt) {
      this.manualWires.push(
        { id: `awire_vp_${Date.now()}`, fromInstanceId: res.instanceId, fromTerm: "in", toInstanceId: volt.instanceId, toTerm: "pos", color: 0xf43f5e },
        { id: `awire_vn_${Date.now()}`, fromInstanceId: res.instanceId, fromTerm: "out", toInstanceId: volt.instanceId, toTerm: "neg", color: 0x3b82f6 }
      );
    }

    this.simState.autoWired = true;
    this.rebuild3DWiresIfNeeded();
    this.evaluateCircuitTopology();
    this.setWiringFeedback("success", "Auto-connected example circuit! You can click any wire in Wire Mode to disconnect and practice rewiring.");
    this.applySimulationVisuals(0);
  }

  // Real BFS circuit topology validator for educational feedback & live physics
  evaluateCircuitTopology() {
    const status = {
      wireCount: this.manualWires.length,
      seriesLoopComplete: false,
      ammeterInSeries: false,
      voltmeterInParallel: false,
      switchInLoop: false,
      shortCircuit: false,
      hasPower: false
    };

    if (this.simState.experimentId !== "ohms-law" || !this.isAllApparatusPlaced()) {
      this.circuitStatus = status;
      return status;
    }

    const bat = this.sceneObjects.find(o => o.equipmentId === "battery");
    const res = this.sceneObjects.find(o => o.equipmentId === "resistor");
    const amm = this.sceneObjects.find(o => o.equipmentId === "ammeter");
    const volt = this.sceneObjects.find(o => o.equipmentId === "voltmeter");
    const sw = this.sceneObjects.find(o => o.equipmentId === "switch");

    if (!bat || this.manualWires.length === 0) {
      this.circuitStatus = status;
      return status;
    }

    const nodeKey = (id, term) => `${id}:${term}`;
    const wireAdj = {};
    const addEdge = (adj, a, b) => {
      if (!adj[a]) adj[a] = [];
      if (!adj[b]) adj[b] = [];
      adj[a].push(b);
      adj[b].push(a);
    };

    this.manualWires.forEach(w => {
      addEdge(wireAdj, nodeKey(w.fromInstanceId, w.fromTerm), nodeKey(w.toInstanceId, w.toTerm));
    });

    // Helper: BFS connected node set over wires ONLY (same electrical potential)
    const getEquipotential = (startKey) => {
      const visited = new Set([startKey]);
      const q = [startKey];
      while (q.length > 0) {
        const cur = q.shift();
        for (const nxt of (wireAdj[cur] || [])) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            q.push(nxt);
          }
        }
      }
      return visited;
    };

    // Build full conducting graph including internal component pass-throughs (excluding battery & high-Z voltmeter)
    const buildConductingAdj = (skipInstanceId = null) => {
      const adj = {};
      Object.entries(wireAdj).forEach(([k, arr]) => {
        arr.forEach(v => {
          if (!adj[k]) adj[k] = [];
          adj[k].push(v);
        });
      });
      this.sceneObjects.forEach(obj => {
        if (obj.instanceId === skipInstanceId) return;
        if (["battery", "voltmeter", "wire"].includes(obj.equipmentId)) return;
        const terms = Object.keys(obj.meshGroup.userData.terminals || {});
        if (obj.equipmentId === "rheostat") {
          addEdge(adj, nodeKey(obj.instanceId, "in"), nodeKey(obj.instanceId, "out"));
          addEdge(adj, nodeKey(obj.instanceId, "in"), nodeKey(obj.instanceId, "wiper"));
          addEdge(adj, nodeKey(obj.instanceId, "wiper"), nodeKey(obj.instanceId, "out"));
        } else if (terms.length >= 2) {
          addEdge(adj, nodeKey(obj.instanceId, terms[0]), nodeKey(obj.instanceId, terms[1]));
        }
      });
      return adj;
    };

    const hasPath = (adj, start, goal) => {
      const visited = new Set([start]);
      const q = [start];
      while (q.length > 0) {
        const cur = q.shift();
        if (cur === goal) return true;
        for (const nxt of (adj[cur] || [])) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            q.push(nxt);
          }
        }
      }
      return false;
    };

    const batPos = nodeKey(bat.instanceId, "pos");
    const batNeg = nodeKey(bat.instanceId, "neg");

    // 1. Short-circuit check: closed path from bat+ to bat- skipping the resistor!
    if (res) {
      const adjWithoutRes = buildConductingAdj(res.instanceId);
      if (hasPath(adjWithoutRes, batPos, batNeg)) {
        status.shortCircuit = true;
      }
    } else {
      const adjNoRes = buildConductingAdj(null);
      if (hasPath(adjNoRes, batPos, batNeg)) {
        status.shortCircuit = true;
      }
    }

    // 2. Closed main loop through resistor!
    const fullAdj = buildConductingAdj(null);
    const loopExists = hasPath(fullAdj, batPos, batNeg);
    if (loopExists && res && !status.shortCircuit) {
      status.seriesLoopComplete = true;

      // Ammeter in series check: breaking ammeter breaks the bat+ -> bat- path
      if (amm) {
        const adjNoAmm = buildConductingAdj(amm.instanceId);
        status.ammeterInSeries = !hasPath(adjNoAmm, batPos, batNeg);
      }

      // Switch in loop check: breaking switch breaks the bat+ -> bat- path
      if (sw) {
        const adjNoSw = buildConductingAdj(sw.instanceId);
        status.switchInLoop = !hasPath(adjNoSw, batPos, batNeg);
      }
    }

    // 3. Voltmeter in parallel across resistor check (wire-connected to both sides of resistor)
    if (volt && res) {
      const resInNet = getEquipotential(nodeKey(res.instanceId, "in"));
      const resOutNet = getEquipotential(nodeKey(res.instanceId, "out"));
      const vPos = nodeKey(volt.instanceId, "pos");
      const vNeg = nodeKey(volt.instanceId, "neg");
      status.voltmeterInParallel =
        (resInNet.has(vPos) && resOutNet.has(vNeg)) ||
        (resInNet.has(vNeg) && resOutNet.has(vPos));
    }

    const switchAllows = !status.switchInLoop || this.simState.isSwitchClosed !== false;
    status.hasPower = status.seriesLoopComplete && switchAllows;

    this.circuitStatus = status;
    return status;
  }

  rebuild3DWiresIfNeeded() {
    const THREE = window.THREE;
    this.clear3DWires();
    if (this.simState.experimentId !== "ohms-law" || this.manualWires.length === 0) return;

    this.manualWires.forEach(w => {
      const fromObj = this.sceneObjects.find(o => o.instanceId === w.fromInstanceId);
      const toObj = this.sceneObjects.find(o => o.instanceId === w.toInstanceId);
      if (!fromObj || !toObj) return;

      const p1 = this.getWorldTerminalPos(fromObj, w.fromTerm);
      const p2 = this.getWorldTerminalPos(toObj, w.toTerm);
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      const dist = p1.distanceTo(p2);
      mid.y = Math.max(p1.y, p2.y) + 0.58 + Math.min(0.65, dist * 0.14);

      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.04, 10, false);
      const tubeMat = new THREE.MeshStandardMaterial({ color: w.color || 0x22d3ee, roughness: 0.32, metalness: 0.25 });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.userData.wireId = w.id;
      this.wiresGroup.add(tube);

      const isVoltWire = fromObj.equipmentId === "voltmeter" || toObj.equipmentId === "voltmeter";
      const pulseMeshes = [];
      if (!isVoltWire) {
        const pulseGeo = new THREE.SphereGeometry(0.068, 10, 10);
        const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        for (let k = 0; k < 2; k++) {
          const pm = new THREE.Mesh(pulseGeo, pulseMat);
          pm.visible = false;
          this.wiresGroup.add(pm);
          pulseMeshes.push({ mesh: pm, offset: k * 0.5 });
        }
      }

      this.wireRecords.push({ id: w.id, curve, pulseMeshes, tubeMesh: tube });
    });
  }

  // Receive latest simulation state from app.js
  syncSimulationState(nextState = {}) {
    const prevWired = this.simState.autoWired;
    const prevExp = this.simState.experimentId;
    Object.assign(this.simState, nextState);

    if (prevExp !== this.simState.experimentId) {
      this.clear3DWires();
    } else if (prevWired !== this.simState.autoWired) {
      this.rebuild3DWiresIfNeeded();
    }

    this.evaluateCircuitTopology();
    this.applySimulationVisuals(0);
  }

  // Update dynamic 3D mesh parts (needles, LEDs, liquid levels, turret, blades, pulses)
  applySimulationVisuals(dt = 0) {
    const s = this.simState;
    const cs = this.circuitStatus || {};
    const allPlaced = this.isAllApparatusPlaced();
    const isSwitchClosed = s.isSwitchClosed !== false;
    const hasCircuitFlow = s.experimentId === "ohms-law"
      ? (allPlaced && cs.seriesLoopComplete && (!cs.switchInLoop || isSwitchClosed) && !cs.shortCircuit)
      : (allPlaced && isSwitchClosed);
    const vSource = (allPlaced && isSwitchClosed) ? (s.voltage ?? 0) : 0;
    const r = Math.max(1, s.resistance ?? 100);
    const i = hasCircuitFlow ? ((s.voltage ?? 0) / r) : 0;
    const vMeter = (hasCircuitFlow && cs.voltmeterInParallel) ? (s.voltage ?? 0) : 0;
    const iMeter = (hasCircuitFlow && cs.ammeterInSeries) ? i : 0;

    this.sceneObjects.forEach(obj => {
      // Dim glowing terminal dots while waiting for remaining apparatus
      if (obj.terminalNodes && obj.equipmentId !== "wire") {
        obj.terminalNodes.children.forEach(c => {
          if (c.material && !c.userData?.isTerminalHit) {
            c.material.opacity = allPlaced ? 0.72 : 0.25;
          }
        });
      }
      const refs = obj.meshGroup.userData.refs;
      if (!refs) return;

      // Battery LED screen & rotary knob
      if (obj.equipmentId === "battery" && refs.ledCanvas) {
        const sig = `${(s.voltage || 0).toFixed(1)}_${isSwitchClosed}`;
        if (obj._lastSig !== sig) {
          obj._lastSig = sig;
          ThreeApparatusFactory.drawBatteryDisplay(refs.ledCanvas, s.voltage || 0, isSwitchClosed);
          refs.ledTex.needsUpdate = true;
          refs.knob.rotation.z = -((s.voltage || 0) / 12) * Math.PI * 1.4;
          refs.pwrLed.material.color.setHex(isSwitchClosed ? 0x22c55e : 0xef4444);
        }
      }

      // Analog Ammeter / Voltmeter dials (respond to REAL manual wiring!)
      if ((obj.equipmentId === "ammeter" || obj.equipmentId === "voltmeter") && refs.dialCanvas) {
        const reading = obj.equipmentId === "ammeter" ? iMeter : vMeter;
        const maxVal = obj.equipmentId === "ammeter" ? 1.2 : 12;
        const sig = reading.toFixed(3);
        if (obj._lastSig !== sig) {
          obj._lastSig = sig;
          ThreeApparatusFactory.drawMeterDial(refs.dialCanvas, obj.equipmentId, reading, maxVal);
          refs.dialTex.needsUpdate = true;
        }
      }

      // Resistor subtle thermal glow & dynamic EIA 4-band color codes / printed Ω label!
      if (obj.equipmentId === "resistor" && refs.glowMat) {
        const resSig = String(Math.round(r));
        if (obj._lastResSig !== resSig) {
          obj._lastResSig = resSig;
          ThreeApparatusFactory.updateResistorAppearance(refs, r);
        }
        const power = hasCircuitFlow ? (vSource * i) : 0;
        const glowTarget = hasCircuitFlow ? Math.min(0.45, power * 0.25) : 0;
        refs.glowMat.opacity += (glowTarget - refs.glowMat.opacity) * 0.15;
        refs.bodyMat.emissive.setHex(0xf97316);
        refs.bodyMat.emissiveIntensity = glowTarget * 0.6;
      }

      // Rheostat red slider tracks resistance (10Ω–500Ω)
      if (obj.equipmentId === "rheostat" && refs.sliderGroup) {
        const t = Math.max(0, Math.min(1, (r - 10) / 490));
        const targetX = -0.95 + t * 1.90;
        refs.sliderGroup.position.x += (targetX - refs.sliderGroup.position.x) * 0.2;
      }

      // Knife switch blade pivots open/closed
      if (obj.equipmentId === "switch" && refs.bladePivot) {
        const targetRot = isSwitchClosed ? 0.0 : 0.60;
        refs.bladePivot.rotation.z += (targetRot - refs.bladePivot.rotation.z) * 0.2;
      }

      // Burette liquid column (empty until filled with 0.1 M NaOH!), stopcock & falling droplet
      if (obj.equipmentId === "burette" && refs.liquidMesh) {
        const filled = !!s.buretteFilled;
        refs.liquidMesh.visible = filled;
        if (filled) {
          const frac = Math.max(0.03, 1 - (s.vBaseAdded ?? 0) / 50);
          const targetH = refs.maxLiquidHeight * frac;
          refs.liquidMesh.scale.y += (targetH - refs.liquidMesh.scale.y) * 0.18;
        } else {
          refs.liquidMesh.scale.y = 0.01;
        }

        const flowing = allPlaced && filled && !!s.isFlowing;
        const targetCockRot = flowing ? Math.PI / 2 : 0;
        refs.stopcockGroup.rotation.y += (targetCockRot - refs.stopcockGroup.rotation.y) * 0.2;

        if (flowing && refs.droplet) {
          refs.droplet.visible = true;
          refs.droplet.material.opacity = 0.88;
          const flaskLiqTopY = 0.225 + Math.min(0.84, 0.34 + (Math.max(0, s.vBaseAdded ?? 0) / 50) * 0.44);
          const dropPhase = (this.clockTime * 3.0) % 1;
          refs.droplet.position.y = 1.72 - dropPhase * (1.72 - flaskLiqTopY);
        } else if (refs.droplet) {
          refs.droplet.visible = false;
          refs.droplet.material.opacity = 0;
        }
      }

      // Conical flask true-frustum liquid strictly inside glass walls!
      // Continuous deepening pink -> magenta -> dark fuchsia as pH rises past endpoint!
      if (obj.equipmentId === "conical-flask" && refs.liquidMesh) {
        const vAdd = s.vBaseAdded ?? 0;
        const phVal = s.pH ?? 1.0;
        ThreeApparatusFactory.updateFlaskLiquidGeometry(window.THREE, refs, vAdd);

        if (!s.hasIndicator || phVal < 8.2) {
          this.targetColorObj.setHex(0xe2e8f0);
          refs.liquidMat.opacity += (0.50 - refs.liquidMat.opacity) * 0.12;
        } else {
          this.targetColorObj.setHex(s.colorHex ?? 0xec4899);
          const targetOp = s.colorOpacity ?? 0.82;
          refs.liquidMat.opacity += (targetOp - refs.liquidMat.opacity) * 0.14;
        }
        this.currentColorObj.lerp(this.targetColorObj, 0.14);
        refs.liquidMat.color.copy(this.currentColorObj);
        refs.meniscusMat.color.copy(this.currentColorObj);

        // Localized pink swirl spot beneath drip tip when NaOH drops are unmixed!
        if (refs.swirlSpot && refs.swirlSpotMat) {
          const unmixed = s.unmixedDrops ?? 0;
          const liqTopY = Math.min(0.84, 0.34 + (Math.max(0, vAdd) / 50) * 0.44);
          refs.swirlSpot.position.y = liqTopY + 0.008;
          if (s.hasIndicator && unmixed > 0 && phVal < 11.4) {
            const pulse = 0.5 + 0.3 * Math.sin(this.clockTime * 6.0);
            const targetSwirlOp = Math.min(0.75, 0.25 + unmixed * 0.14) * pulse;
            refs.swirlSpotMat.opacity += (targetSwirlOp - refs.swirlSpotMat.opacity) * 0.2;
            const sc = Math.min(1.55, 0.65 + unmixed * 0.22);
            refs.swirlSpot.scale.set(sc, sc, 1);
            refs.swirlSpotMat.color.setHex(phVal >= 8.2 ? 0xdb2777 : 0xf472b6);
          } else {
            refs.swirlSpotMat.opacity *= 0.82;
          }
        }
      }

      // Chick Cell Slide specimen stain color & coverslip visibility
      if (["slide-chick", "slide-stem", "slide-onion"].includes(obj.equipmentId) && refs.specimenMat) {
        const stained = !!s.slideStained;
        this.specimenTargetColor.setHex(stained ? 0x2563eb : 0xcbd5e1);
        this.specimenCurrentColor.lerp(this.specimenTargetColor, 0.12);
        refs.specimenMat.color.copy(this.specimenCurrentColor);
        refs.specimenMat.opacity += ((stained ? 0.88 : 0.34) - refs.specimenMat.opacity) * 0.12;
        if (refs.coverslipGroup) {
          refs.coverslipGroup.visible = !!s.slideCovered;
        }
      }

      // Microscope objective turret rotation & focus knob rotation
      if (obj.equipmentId === "microscope" && refs.turretGroup) {
        const mag = s.magnification || 10;
        const targetAng = mag === 4 ? 0 : mag === 10 ? -(Math.PI * 2) / 3 : -(Math.PI * 4) / 3;
        refs.turretGroup.rotation.y += (targetAng - refs.turretGroup.rotation.y) * 0.12;

        const targetKnob = (s.fineFocus ?? 0.5) * Math.PI * 4;
        refs.focusKnobGroup.rotation.x += (targetKnob - refs.focusKnobGroup.rotation.x) * 0.15;

        if (refs.beamCone) {
          const clarity = Math.max(0.08, 0.24 - Math.abs((s.fineFocus ?? 0.5) - 0.5) * 0.3);
          refs.beamCone.material.opacity = clarity;
        }
      }
    });

    // Animate electron flow pulses along 3D wires when real loop is closed and powered
    if (this.wireRecords.length > 0) {
      const speed = hasCircuitFlow ? Math.max(0.2, Math.min(2.2, i * 6.5)) : 0;
      this.wireRecords.forEach(rec => {
        rec.pulseMeshes.forEach(pm => {
          pm.mesh.visible = hasCircuitFlow && i > 0.001;
          if (pm.mesh.visible) {
            const u = (this.clockTime * speed + pm.offset) % 1;
            rec.curve.getPointAt(u, pm.mesh.position);
          }
        });
      });
    }
  }

  onWindowResize() {
    if (!this.camera || !this.renderer || !this.container) return;
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(rect.width || this.container.clientWidth, 1);
    const height = Math.max(rect.height || this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    this.animId = requestAnimationFrame(() => this.animate());
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.clockTime += dt;

    this.updateActiveAnims(dt);
    this.applySimulationVisuals(dt);

    if (this.placementReticle && this.placementReticle.visible) {
      this.placementReticle.rotation.y += dt * 1.8;
    }
    if (this.selectionHelper && this.selectionHelper.visible && this.selectedObject) {
      this.selectionHelper.update();
    }
    if (this.controls) this.controls.update();
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.removeEventListener("pointerdown", this._onPointerDown, true);
    }
    window.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("pointerup", this._onPointerUp);
    window.removeEventListener("pointercancel", this._onPointerCancel);
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("resize", this._onWindowResize);
    this.removeDraftWire();

    this.clearScene();
    if (this.controls && this.controls.dispose) this.controls.dispose();
    if (this.renderer) this.renderer.dispose();
    this.scene = null;
    this.camera = null;
    this.renderer = null;
  }

  getSceneObjects() {
    return this.sceneObjects;
  }

  getEquipmentCount(equipmentId) {
    return this.sceneObjects.filter(o => o.equipmentId === equipmentId).length;
  }
}
