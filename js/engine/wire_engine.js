/* ==========================================================================
   LABSPHERE — WIRE & CONNECTION ENGINE
   Manages terminal snap nodes, SVG bezier curve rendering, active current
   flows, connection graphs, and topology validation.
   ========================================================================== */

export class WireEngine {
  constructor(svgContainerElement, onWireUpdate) {
    this.svgContainer = svgContainerElement;
    this.onWireUpdate = onWireUpdate;
    this.wires = []; // [{ id, fromObjId, fromTermId, toObjId, toTermId, color }]
    this.activeDraftWire = null; // { fromObjId, fromTermId, startX, startY, currentX, currentY }
  }

  startDraftWire(fromObjId, fromTermId, startX, startY) {
    this.activeDraftWire = {
      fromObjId,
      fromTermId,
      startX,
      startY,
      currentX: startX,
      currentY: startY
    };
    this.render();
  }

  updateDraftWire(currentX, currentY) {
    if (!this.activeDraftWire) return;
    this.activeDraftWire.currentX = currentX;
    this.activeDraftWire.currentY = currentY;
    this.render();
  }

  completeDraftWire(toObjId, toTermId) {
    if (!this.activeDraftWire) return;
    
    // Prevent self-connection on same object
    if (this.activeDraftWire.fromObjId === toObjId && this.activeDraftWire.fromTermId === toTermId) {
      this.cancelDraftWire();
      return false;
    }

    // Prevent duplicate wire between same two terminals
    const exists = this.wires.some(w => 
      (w.fromObjId === this.activeDraftWire.fromObjId && w.fromTermId === this.activeDraftWire.fromTermId && w.toObjId === toObjId && w.toTermId === toTermId) ||
      (w.fromObjId === toObjId && w.fromTermId === toTermId && w.toObjId === this.activeDraftWire.fromObjId && w.toTermId === this.activeDraftWire.fromTermId)
    );

    if (exists) {
      this.cancelDraftWire();
      return false;
    }

    const newWire = {
      id: `wire_${Date.now()}_${Math.floor(Math.random()*1000)}`,
      fromObjId: this.activeDraftWire.fromObjId,
      fromTermId: this.activeDraftWire.fromTermId,
      toObjId,
      toTermId,
      color: "#38bdf8"
    };

    this.wires.push(newWire);
    this.activeDraftWire = null;
    if (this.onWireUpdate) this.onWireUpdate();
    this.render();
    return true;
  }

  cancelDraftWire() {
    this.activeDraftWire = null;
    this.render();
  }

  removeWire(wireId) {
    this.wires = this.wires.filter(w => w.id !== wireId);
    if (this.onWireUpdate) this.onWireUpdate();
    this.render();
  }

  removeWiresForObject(instanceId) {
    this.wires = this.wires.filter(w => w.fromObjId !== instanceId && w.toObjId !== instanceId);
    if (this.onWireUpdate) this.onWireUpdate();
    this.render();
  }

  clearAllWires() {
    this.wires = [];
    this.activeDraftWire = null;
    if (this.onWireUpdate) this.onWireUpdate();
    this.render();
  }

  getWires() {
    return this.wires;
  }

  calculateBezierPath(x1, y1, x2, y2) {
    const dx = Math.abs(x2 - x1) * 0.5;
    const dy = Math.abs(y2 - y1) * 0.5;
    const offset = Math.max(30, Math.min(100, Math.sqrt(dx * dx + dy * dy)));

    // Curved control points
    const cp1x = x1 < x2 ? x1 + offset : x1 - offset;
    const cp1y = y1 + 10;
    const cp2x = x2 > x1 ? x2 - offset : x2 + offset;
    const cp2y = y2 + 10;

    return `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`;
  }

  render(placedObjects = [], isCircuitClosed = false) {
    if (!this.svgContainer) return;

    let svgHtml = ``;

    // Render established wires
    this.wires.forEach(w => {
      const fromObj = placedObjects.find(o => o.instanceId === w.fromObjId);
      const toObj = placedObjects.find(o => o.instanceId === w.toObjId);

      if (fromObj && toObj) {
        const fromTerm = fromObj.terminals.find(t => t.id === w.fromTermId);
        const toTerm = toObj.terminals.find(t => t.id === w.toTermId);

        if (fromTerm && toTerm) {
          const x1 = fromObj.x + fromTerm.relX;
          const y1 = fromObj.y + fromTerm.relY;
          const x2 = toObj.x + toTerm.relX;
          const y2 = toObj.y + toTerm.relY;

          const pathD = this.calculateBezierPath(x1, y1, x2, y2);
          const activeClass = isCircuitClosed ? "active-current" : "";
          const strokeColor = isCircuitClosed ? "#10b981" : "#38bdf8";

          svgHtml += `
            <g class="wire-group" data-wire-id="${w.id}">
              <path d="${pathD}" class="wire-path ${activeClass}" stroke="${strokeColor}" />
              <!-- Click target overlay -->
              <path d="${pathD}" stroke="transparent" stroke-width="14" fill="none" class="cursor-pointer" onclick="window.labSphereApp.removeWire('${w.id}')" />
            </g>
          `;
        }
      }
    });

    // Render draft wire in progress
    if (this.activeDraftWire) {
      const { startX, startY, currentX, currentY } = this.activeDraftWire;
      const pathD = this.calculateBezierPath(startX, startY, currentX, currentY);
      svgHtml += `
        <path d="${pathD}" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6 4" class="pointer-events-none" />
      `;
    }

    this.svgContainer.innerHTML = svgHtml;
  }
}
