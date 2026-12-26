/* ==========================================================================
   LABSPHERE — MULTI-INSTANCE DIRECT MANIPULATION DRAG ENGINE
   Allows continuous dragging of multiple independent apparatus instances
   from the catalogue into the workspace canvas.
   ========================================================================== */

export class DragEngine {
  constructor(workspaceElement, onWorkspaceUpdate) {
    this.workspace = workspaceElement;
    this.onWorkspaceUpdate = onWorkspaceUpdate;
    this.placedObjects = []; // Array of independent workspace instances
    this.isMovingWorkspaceObject = false;
    this.movingObjId = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.gridSnapSize = 10;

    this.initEventListeners();
  }

  initEventListeners() {
    if (!this.workspace) return;

    // Drag over workspace grid
    this.workspace.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      this.workspace.classList.add("border-cyan-500/50", "bg-cyan-950/10");
    });

    this.workspace.addEventListener("dragleave", () => {
      this.workspace.classList.remove("border-cyan-500/50", "bg-cyan-950/10");
    });

    // Drop equipment onto workspace
    this.workspace.addEventListener("drop", (e) => {
      e.preventDefault();
      this.workspace.classList.remove("border-cyan-500/50", "bg-cyan-950/10");

      const equipmentDataStr = e.dataTransfer.getData("application/json");
      if (!equipmentDataStr) return;

      try {
        const equipmentData = JSON.parse(equipmentDataStr);
        const rect = this.workspace.getBoundingClientRect();
        let dropX = e.clientX - rect.left - 70; // Center drop
        let dropY = e.clientY - rect.top - 45;

        // Snap to grid
        dropX = Math.round(dropX / this.gridSnapSize) * this.gridSnapSize;
        dropY = Math.round(dropY / this.gridSnapSize) * this.gridSnapSize;

        // Constrain bounds
        dropX = Math.max(10, Math.min(rect.width - 150, dropX));
        dropY = Math.max(10, Math.min(rect.height - 110, dropY));

        // Stagger location slightly if duplicate type exists nearby
        const existingCount = this.getEquipmentCount(equipmentData.id);
        if (existingCount > 0) {
          dropX = Math.min(rect.width - 150, dropX + (existingCount * 20));
          dropY = Math.min(rect.height - 110, dropY + (existingCount * 15));
        }

        this.addEquipmentToWorkspace(equipmentData, dropX, dropY);
      } catch (err) {
        console.error("Drop error:", err);
      }
    });

    // Mouse movement for repositioning placed objects inside workspace
    window.addEventListener("mousemove", (e) => {
      if (this.isMovingWorkspaceObject && this.movingObjId) {
        const rect = this.workspace.getBoundingClientRect();
        let newX = e.clientX - rect.left - this.dragOffsetX;
        let newY = e.clientY - rect.top - this.dragOffsetY;

        // Snap & bounds
        newX = Math.round(newX / this.gridSnapSize) * this.gridSnapSize;
        newY = Math.round(newY / this.gridSnapSize) * this.gridSnapSize;
        newX = Math.max(10, Math.min(rect.width - 150, newX));
        newY = Math.max(10, Math.min(rect.height - 110, newY));

        const obj = this.placedObjects.find(o => o.instanceId === this.movingObjId);
        if (obj) {
          obj.x = newX;
          obj.y = newY;
          if (this.onWorkspaceUpdate) this.onWorkspaceUpdate();
        }
      }
    });

    window.addEventListener("mouseup", () => {
      if (this.isMovingWorkspaceObject) {
        this.isMovingWorkspaceObject = false;
        this.movingObjId = null;
      }
    });
  }

  addEquipmentToWorkspace(equipmentData, x, y) {
    // Unique instance ID for EVERY dropped object
    const instanceId = `${equipmentData.id}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    
    // Generate terminals for electrical/circuit apparatus
    const terminals = this.generateTerminals(equipmentData.id, instanceId);

    const newObj = {
      instanceId,
      equipmentId: equipmentData.id,
      name: equipmentData.name,
      icon: equipmentData.icon,
      category: equipmentData.category,
      x,
      y,
      width: 140,
      height: 90,
      terminals,
      params: { ...(equipmentData.defaultParams || {}) }
    };

    // Append to array — NEVER replace
    this.placedObjects.push(newObj);
    
    if (this.onWorkspaceUpdate) this.onWorkspaceUpdate();
    return newObj;
  }

  generateTerminals(equipId, instanceId) {
    const termList = [];
    if (equipId === "battery") {
      termList.push({ id: `bat_pos_${instanceId}`, type: "positive", label: "+", relX: 15, relY: 45 });
      termList.push({ id: `bat_neg_${instanceId}`, type: "negative", label: "-", relX: 125, relY: 45 });
    } else if (equipId === "resistor") {
      termList.push({ id: `res_in_${instanceId}`, type: "neutral", label: "A", relX: 15, relY: 45 });
      termList.push({ id: `res_out_${instanceId}`, type: "neutral", label: "B", relX: 125, relY: 45 });
    } else if (equipId === "rheostat") {
      termList.push({ id: `rheo_in_${instanceId}`, type: "neutral", label: "In", relX: 15, relY: 45 });
      termList.push({ id: `rheo_out_${instanceId}`, type: "neutral", label: "Out", relX: 125, relY: 45 });
    } else if (equipId === "ammeter") {
      termList.push({ id: `amm_pos_${instanceId}`, type: "positive", label: "+", relX: 15, relY: 45 });
      termList.push({ id: `amm_neg_${instanceId}`, type: "negative", label: "-", relX: 125, relY: 45 });
    } else if (equipId === "voltmeter") {
      termList.push({ id: `volt_pos_${instanceId}`, type: "positive", label: "+", relX: 15, relY: 45 });
      termList.push({ id: `volt_neg_${instanceId}`, type: "negative", label: "-", relX: 125, relY: 45 });
    } else if (equipId === "switch") {
      termList.push({ id: `sw_in_${instanceId}`, type: "neutral", label: "1", relX: 15, relY: 45 });
      termList.push({ id: `sw_out_${instanceId}`, type: "neutral", label: "2", relX: 125, relY: 45 });
    } else if (equipId === "wire") {
      termList.push({ id: `wire_t1_${instanceId}`, type: "neutral", label: "1", relX: 15, relY: 45 });
      termList.push({ id: `wire_t2_${instanceId}`, type: "neutral", label: "2", relX: 125, relY: 45 });
    }
    return termList;
  }

  startMovingObject(instanceId, e) {
    const obj = this.placedObjects.find(o => o.instanceId === instanceId);
    if (!obj) return;

    this.isMovingWorkspaceObject = true;
    this.movingObjId = instanceId;
    const rect = this.workspace.getBoundingClientRect();
    this.dragOffsetX = e.clientX - rect.left - obj.x;
    this.dragOffsetY = e.clientY - rect.top - obj.y;
  }

  removeObject(instanceId) {
    this.placedObjects = this.placedObjects.filter(o => o.instanceId !== instanceId);
    if (this.onWorkspaceUpdate) this.onWorkspaceUpdate();
  }

  clearWorkspace() {
    this.placedObjects = [];
    if (this.onWorkspaceUpdate) this.onWorkspaceUpdate();
  }

  getPlacedObjects() {
    return this.placedObjects;
  }

  getEquipmentCount(equipmentId) {
    return this.placedObjects.filter(o => o.equipmentId === equipmentId).length;
  }

  isEquipmentPlaced(equipmentId) {
    return this.getEquipmentCount(equipmentId) > 0;
  }
}
