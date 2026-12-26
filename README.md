# LabSphere — Interactive 3D Virtual Science Laboratory

An interactive WebGL **3D virtual science lab** built with vanilla ES Modules, Three.js (`r128`), Tailwind CSS, Chart.js, and jsPDF. Works on desktop, tablet, and mobile browsers with no build step required.

## Experiments Included

1. **Ohm's Law & Circuit Resistance (Physics)** — 3D DC power supply, dynamic color-coded resistor, rheostat, ammeter, voltmeter, knife switch, and interactive terminal-to-terminal manual wiring with circuit topology validation.
2. **Acid–Base Titration: HCl vs NaOH (Chemistry)** — Glass burette and stand, conical flask with true-frustum liquid geometry, phenolphthalein indicator, 0.1 M NaOH filling and dripping animation, flask swirling, and continuous pH-driven color transitions.
3. **Microscopic Study of Chick Epithelial Cells (Biology)** — Compound binocular microscope, snappable glass slide, methylene blue staining, coverslip placement, selectable objective lenses (`4×`, `10×`, `40×`), and interactive eyepiece focus view.

All experiments require placing every required piece of apparatus on the 3D workbench before the controls and observations unlock.

## Host on GitHub Pages

1. Upload all files in this folder to your GitHub repository (keeping `index.html`, `css/`, `js/`, and `.nojekyll` at the repository root).
2. In your repository on GitHub, go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
4. Your live site will be available at `https://<your-username>.github.io/<repo-name>/` within a minute or two.

## Run Locally

Because LabSphere uses ES Modules (`<script type="module">`), open it through a local HTTP server instead of double-clicking `index.html`:

```bash
python -m http.server 5500
```

Then open `http://localhost:5500/` in your browser.
