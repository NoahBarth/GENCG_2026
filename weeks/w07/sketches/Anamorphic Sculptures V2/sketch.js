
// ---- Image ------------------------------------------------------------
const IMAGE_FILE = "./hand.png";      // e.g. 'eye.png'; null = example
// Which pixels become dots:
//   'bright'   -> pixels brighter than LIGHT (white shapes on black)
//   'dark'     -> pixels darker than DARK (black shapes on white)
//   'contrast' -> pixels that are very dark OR very bright (good for photos
//                 with a mid-tone background, like the butterfly)
const MASK_MODE = 'dark';
const DARK = 230;              // 0..255
const LIGHT = 1;            // 0..255

// ---- Parameters -------------------------------------------------------
const DOTS = 1800;            // number of dots
const DOT_SIZE = 3.2;         // radius of a dot that sits on the center plane
const SIZE_BY_DEPTH = true;   // true: scale with depth so all dots look equal from the viewpoint
const SIZE_JITTER = 0.3;      // 0 = exact sizes, 0.3 = +-30% random variation
const IMAGE_WIDTH = 420;      // size of the image at the center plane (z = 0)
const VIEW_DIST = 900;        // distance from the sweet spot to the center
const DEPTH_MIN = 0.55;       // nearest dot (fraction of the way to the center)
const DEPTH_MAX = 1.5;        // farthest dot (past the center)
const FLOOR_Y = 420;          // y of the floor grid (positive y is down)
const FOV = 40;               // field of view in degrees, same for design and viewing
const MASK_RES = 400;

let img = null;
let mask;
let maskW = MASK_RES, maskH = MASK_RES; // mask size, keeps the image's proportions
let aspect = 1;                          // image height / width
let dots = [];                // [{p, r}] position and radius
let gDots;
let autoRotate = true;
// camera orbit around the center; yaw = pitch = 0 and dist = VIEW_DIST is the sweet spot
let yaw = 55, pitch = 12, dist = VIEW_DIST * 1.3;
let tYaw = yaw, tPitch = pitch, tDist = dist;
let cam;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  angleMode(DEGREES);
  cam = createCamera();
  setCamera(cam); // p5 2.x no longer activates a new camera automatically
  applyPerspective();
  setupControls(drawingContext.canvas);

  // preload() is not called in p5 2.x, so the image is loaded here with
  // callbacks and the sculpture is built once it has arrived.
  if (IMAGE_FILE) {
    loadImage(
      IMAGE_FILE,
      (loaded) => { img = loaded; makeMask(); build(); },
      (err) => {
        console.error('Could not load ' + IMAGE_FILE + ', using the example image.', err);
        makeMask();
        build();
      }
    );
  } else {
    makeMask();
    build();
  }
}

function applyPerspective() {
  perspective(FOV, width / height, 10, 10000);
}

// ---- Target image -----------------------------------------------------

function exampleImage() {
  // a simple eye, drawn with thick strokes
  const g = createGraphics(MASK_RES, MASK_RES);
  g.pixelDensity(1);
  g.background(0);
  g.stroke(255);
  g.noFill();
  g.strokeWeight(16);
  const s = MASK_RES / 400;
  for (const dir of [-1, 1]) {           // upper and lower lid
    g.beginShape();
    for (let t = 0; t <= 1.001; t += 0.02) {
      g.vertex((30 + 340 * t) * s, (200 + dir * 120 * Math.sin(Math.PI * t)) * s);
    }
    g.endShape();
  }
  g.strokeWeight(20);
  g.circle(200 * s, 200 * s, 170 * s);   // iris
  g.noStroke();
  g.fill(255);
  g.circle(200 * s, 200 * s, 70 * s);    // pupil
  return g.get();
}

function makeMask() {
  const src = img ? img.get() : exampleImage();
  const mode = img ? MASK_MODE : 'bright'; // the example eye is white on black
  aspect = src.height / src.width;
  maskW = MASK_RES;
  maskH = max(1, round(MASK_RES * aspect));
  src.resize(maskW, maskH);
  src.loadPixels();
  const p = src.pixels;
  mask = new Uint8Array(maskW * maskH);
  for (let i = 0; i < mask.length; i++) {
    const b = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3;
    const on =
      mode === 'dark' ? b < DARK :
      mode === 'contrast' ? b < DARK || b > LIGHT :
      b > LIGHT;
    mask[i] = on ? 1 : 0;
  }
}

function inMask(u, v) {
  // u in -0.5..0.5, v in -aspect/2..aspect/2 (image coordinates, v down)
  const x = floor((u + 0.5) * maskW), y = floor((v / aspect + 0.5) * maskH);
  if (x < 0 || y < 0 || x >= maskW || y >= maskH) return false;
  return mask[y * maskW + x] === 1;
}

// ---- Building the sculpture -------------------------------------------

// Point on the center plane (z = 0) for image coordinates u, v
function planePoint(u, v) {
  return createVector(u * IMAGE_WIDTH, v * IMAGE_WIDTH, 0);
}

// Move a center-plane point along the ray from the sweet spot.
// s = 1 keeps it on the plane, s < 1 brings it closer to the viewer.
function alongRay(p, s) {
  const eye = createVector(0, 0, VIEW_DIST);
  return p5.Vector.add(eye, p5.Vector.sub(p, eye).mult(s));
}

function build() {
  dots = [];
  let tries = 0;
  while (dots.length < DOTS && tries++ < DOTS * 200) {
    const u = random(-0.5, 0.5), v = random(-aspect / 2, aspect / 2);
    if (!inMask(u, v)) continue;
    const s = random(DEPTH_MIN, DEPTH_MAX);
    const r = DOT_SIZE * (SIZE_BY_DEPTH ? s : 1) * (1 + random(-1, 1) * SIZE_JITTER);
    dots.push({ p: alongRay(planePoint(u, v), s), r });
  }

  // bake all balls into one static mesh (much faster than drawing each frame)
  if (gDots) freeGeometry(gDots);
  gDots = buildGeometry(() => {
    noStroke();
    for (const d of dots) {
      push();
      translate(d.p.x, d.p.y, d.p.z);
      sphere(d.r, 8, 6);
      pop();
    }
  });
}

// ---- Drawing ----------------------------------------------------------

function draw() {
  background(10);
  if (!gDots) return; // still waiting for the image to load

  if (autoRotate) tYaw += 0.15;
  yaw += (tYaw - yaw) * 0.06;
  pitch += (tPitch - pitch) * 0.06;
  dist += (tDist - dist) * 0.06;

  cam.setPosition(
    dist * sin(yaw) * cos(pitch),
    -dist * sin(pitch),
    dist * cos(yaw) * cos(pitch)
  );
  cam.lookAt(0, 0, 0);

  // floor grid for orientation
  push();
  translate(0, FLOOR_Y, 0);
  rotateX(90);
  stroke(35);
  strokeWeight(1);
  for (let i = -6; i <= 6; i++) {
    line(i * 100, -600, i * 100, 600);
    line(-600, i * 100, 600, i * 100);
  }
  pop();

  // marker on the floor below the sweet spot
  push();
  translate(0, FLOOR_Y, VIEW_DIST);
  rotateX(90);
  noFill();
  stroke(120);
  circle(0, 0, 40);
  pop();

  // soft light so the dots read as small balls
  ambientLight(110);
  directionalLight(255, 255, 255, -0.4, 0.6, -1);
  noStroke();
  fill(235);
  model(gDots);
}

// ---- Interaction ------------------------------------------------------

function goTo(y, p, d) {
  // pick the equivalent yaw closest to the current one
  tYaw = y + 360 * round((yaw - y) / 360);
  tPitch = p;
  tDist = d;
}

// Orbit with pointer events on the canvas itself. Unlike p5's mouseDragged,
// this keeps working inside embedded frames (e.g. Obsidian's Embed HTML):
// pointer capture keeps the drag alive when the mouse leaves the canvas,
// and preventDefault stops the host page from scrolling or selecting text.
function setupControls(el) {
  let dragging = false, lastX = 0, lastY = 0;
  el.style.touchAction = 'none';
  el.tabIndex = 0; // focusable, so key presses reach the sketch

  el.addEventListener('pointerdown', (e) => {
    dragging = true;
    autoRotate = false;
    lastX = e.clientX;
    lastY = e.clientY;
    el.setPointerCapture(e.pointerId);
    el.focus();
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    tYaw -= (e.clientX - lastX) * 0.3;
    tPitch = constrain(tPitch + (e.clientY - lastY) * 0.3, -80, 80);
    lastX = e.clientX;
    lastY = e.clientY;
    e.preventDefault();
  });
  const stop = () => (dragging = false);
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);

  el.addEventListener('wheel', (e) => {
    tDist = constrain(tDist * (1 + e.deltaY * 0.001), 200, 4000);
    e.preventDefault();
  }, { passive: false });
}

function keyPressed() {
  if (key === 'v' || key === 'V') { autoRotate = false; goTo(0, 0, VIEW_DIST); }
  if (key === '0') { goTo(55, 12, VIEW_DIST * 1.3); autoRotate = true; }
  if (key === 'r' || key === 'R') build();
  if (key === ' ') autoRotate = !autoRotate;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  applyPerspective();
}
