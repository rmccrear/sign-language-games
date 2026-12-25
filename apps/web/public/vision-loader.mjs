// Loaded by loadVision() in src/hand/useHandTracker.ts as <script type="module">.
// Metro cannot bundle the MediaPipe ESM build, so the browser imports it here
// and this file hands the module over. Being a same-origin file, it works under
// a Content-Security-Policy that forbids eval and inline scripts.
import * as vision from './mediapipe/vision_bundle.mjs';

window.__signVision = vision;
