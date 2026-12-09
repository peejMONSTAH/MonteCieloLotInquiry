// Records footage of the live 3D app, frame by frame, for the pitch video.
//
// Needs the app's dev server (npm run dev in the project root, which exposes the camera hook
// window.__capture) and Chrome with remote debugging and WebGL, for example:
//   google-chrome --headless=new --remote-debugging-port=9333 --use-angle=swiftshader --enable-unsafe-swiftshader
// Usage: node capture.mjs [clip ...]   (default: every clip). Frames go to public/clips/<clip>/0000.jpg.
import fs from 'node:fs';

const PORT = process.env.CDP_PORT ?? 9333;
const BASE = process.env.APP_URL ?? 'http://localhost:5175/';
const W = Number(process.env.W ?? 1920);
const H = Number(process.env.H ?? 1080);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Hides the interface for cinematic shots: only the 3D grounds remain, full frame.
const CINEMA_CSS = `
  header, aside { display: none !important; }
  main { display: block !important; height: 100vh !important; padding: 0 !important; }
  section[aria-label="Cemetery map"] { height: 100vh !important; }
  section[aria-label="Cemetery map"] > :not(:first-child) { display: none !important; }
  section[aria-label="Cemetery map"] .isolate > :not(:first-child) { display: none !important; }
  button[aria-label^="Block "] { display: none !important; }
`;

async function connect() {
  const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') console.error('page error:', m.params.exceptionDetails.exception?.description);
  });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${r.result.exceptionDetails.exception?.description}`);
    return r.result?.result?.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const page = {
    send, ev,
    async open({ cinema = false, sidebar = true, hideGroundLabels = false } = {}) {
      const url = new URL(BASE);
      if (hideGroundLabels) url.searchParams.set('capture-hide-ground-labels', '1');
      await send('Page.navigate', { url: url.href });
      await sleep(1500);
      await ev(`localStorage.setItem('sidebar', '${sidebar ? 'open' : 'collapsed'}'); localStorage.setItem('map-3d-hint-seen', '1')`);
      await send('Page.navigate', { url: url.href });
      await sleep(5500);
      const deadline = Date.now() + 45_000;
      while (!(await ev('Boolean(window.__capture?.controls)'))) {
        if (Date.now() >= deadline) throw new Error(`3D capture hook did not initialize at ${BASE}`);
        await sleep(250);
      }
      await ev(`document.fonts.ready.then(() => true)`);
      if (cinema) await ev(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(CINEMA_CSS)}; document.head.append(s); })()`);
      await sleep(600);
    },
    manual: (on) => ev(`window.__capture.manual = ${on}`),
    camera: () => ev(`(() => { const c = window.__capture; return [c.camera.position.toArray(), c.controls.target.toArray()]; })()`),
    setCamera: ([pos, target]) => ev(`(() => { const c = window.__capture; c.camera.position.set(${pos}); c.controls.target.set(${target}); c.controls.update(); })()`),
    frame: () => ev(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`),
    async click(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    },
    // Screen position of a world point on the 3D canvas.
    project: ([x, y, z]) => ev(`(() => { const c = window.__capture; const v = c.camera.position.clone().set(${x}, ${y}, ${z}).project(c.camera);
      const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; })()`),
    type: (selector, text) => ev(`(() => { const i = document.querySelector(${JSON.stringify(selector)}); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event('input', { bubbles: true })); })()`),
    js: (code) => ev(`(() => { ${code} })()`),
    // Full-frame 3D shots read the WebGL canvas straight after a render, which is much faster
    // than a page screenshot; shots with interface on screen need the screenshot.
    async grab(file) {
      const data = await ev(`(() => { const s = window.__capture.get(); if (s.frameloop !== 'never') s.setFrameloop('never'); s.advance(performance.now());
        return s.gl.domElement.toDataURL('image/jpeg', 0.9); })()`);
      fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
    },
    async shot(file) {
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90, optimizeForSpeed: true });
      fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
    },
    close: () => fetch(`http://127.0.0.1:${PORT}/json/close/${tab.id}`),
  };
  return page;
}

// Moves through keyframes [{ f, cam: [pos, target] }] with an eased curve between each pair.
function path(keys, curve = ease) {
  return (f) => {
    if (f <= keys[0].f) return keys[0].cam;
    for (let i = 1; i < keys.length; i += 1) {
      if (f <= keys[i].f) {
        const t = curve((f - keys[i - 1].f) / (keys[i].f - keys[i - 1].f));
        return [lerp(keys[i - 1].cam[0], keys[i].cam[0], t), lerp(keys[i - 1].cam[1], keys[i].cam[1], t)];
      }
    }
    return keys.at(-1).cam;
  };
}

// Rotates a camera around its target by `angle` radians.
function orbit([pos, target], angle) {
  const dx = pos[0] - target[0];
  const dz = pos[2] - target[2];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [[target[0] + dx * c - dz * s, pos[1], target[2] + dx * s + dz * c], target];
}

const OPTION = `document.querySelector('[role=option]').click()`;
const clickButton = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)}).click()`;
const clickLabel = (label) => `document.querySelector('button[aria-label=${JSON.stringify(label)}]').click()`;
const submitLot = `document.getElementById('lot-search').form.requestSubmit()`;
const PERSON = 'Ana Reyes';
const LOT = 'D1-03-04';

const CLIPS = {
  // Dusk-like opening: a slow, low drift across the plaza towards the chapel entrance.
  opening: {
    cinema: true, frames: 300,
    camera: path([{ f: 0, cam: [[44, 7.5, -236], [6.5, 7, -190]] }, { f: 299, cam: [[26, 5.2, -215], [6.5, 8, -192]] }], smooth),
  },
  // Walking between blocks at eye level: rows that seem to go on forever.
  rows: {
    cinema: true, frames: 180,
    camera: path([{ f: 0, cam: [[-73.5, 4.2, -170], [-73.5, 2.4, -110]] }, { f: 179, cam: [[-73.5, 4.2, -62], [-71, 2.4, -2]] }], (t) => t),
  },
  // A slow crane over a sea of lots.
  rows2: {
    cinema: true, frames: 175,
    camera: (f) => orbit([[6.5, 95, 300], [6.5, 0, 170]], -0.45 + (0.8 * f) / 174),
  },
  // The reveal: from high above the south end, sweeping down over the whole park towards the
  // chapel (from the south, so the names painted on the ground read the right way up).
  aerial: {
    cinema: true, frames: 245,
    camera: path([{ f: 0, cam: [[170, 720, 880], [6.5, 0, -40]] }, { f: 244, cam: [[60, 290, 330], [6.5, 0, -150]] }]),
  },
  // Product: type a name, choose the person, the route appears and the camera follows.
  search_app: {
    frames: 260,
    async prepare(p) {
      await p.open();
      const start = await p.camera();
      await p.type('aside input', PERSON);
      await sleep(500);
      await p.js(OPTION);
      await sleep(2800);
      const route = await p.camera();
      return { start, route };
    },
    actions: Object.fromEntries([...PERSON].map((_, i) => [14 + i * 6, (p) => p.type('aside input', PERSON.slice(0, i + 1))]).concat([[86, (p) => p.js(OPTION)]])),
    camera: (f, k) => path([
      { f: 0, cam: k.start }, { f: 92, cam: k.start }, { f: 165, cam: k.route },
      { f: 259, cam: [lerp(k.route[0], k.route[1], 0.18), k.route[1]] },
    ])(f),
  },
  // Chase camera along the walking route, from the gate around the chapel to the lot.
  follow: {
    cinema: true, frames: 150, sidebar: false,
    async prepare(p) {
      await p.open({ cinema: true, sidebar: false, hideGroundLabels: true });
      await p.type('aside input', PERSON);
      await sleep(500);
      await p.js(OPTION);
      await sleep(2500);
      return { route: await p.ev('window.__route') };
    },
    keepPage: true,
    camera: (f, k) => {
      const pts = k.route;
      const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
      const total = seg.reduce((a, b) => a + b, 0);
      const at = (d) => {
        let rest = Math.min(Math.max(d, 0), total);
        for (let i = 0; i < seg.length; i += 1) {
          if (rest <= seg[i]) { const t = rest / seg[i]; return lerp(pts[i], pts[i + 1], t); }
          rest -= seg[i];
        }
        return pts.at(-1);
      };
      // Average nearby points so the camera rounds corners instead of snapping.
      const soft = (d) => { let x = 0; let z = 0; for (let j = -6; j <= 6; j += 1) { const q = at(d + j * 5); x += q[0]; z += q[1]; } return [x / 13, z / 13]; };
      const d = total * (0.04 + 0.8 * ease(f / 149));
      const eye = soft(d - 60);
      const look = soft(d + 40);
      return [[eye[0], 48, eye[1]], [look[0], 0, look[1]]];
    },
  },
  // Product: open a block, find a lot by ID, the details slide in, the camera circles the lot.
  explore_app: {
    frames: 330,
    async prepare(p) {
      await p.open();
      const start = await p.camera();
      await p.js(clickLabel('Block D1'));
      await sleep(2600);
      const block = await p.camera();
      await p.js(clickButton('Lot ID'));
      await sleep(300);
      await p.type('#lot-search', LOT);
      await p.js(submitLot);
      await sleep(2600);
      const lot = await p.camera();
      return { start, block, lot };
    },
    actions: Object.fromEntries([
      [16, (p) => p.js(clickLabel('Block D1'))],
      [104, (p) => p.js(clickButton('Lot ID'))],
      ...[...LOT].map((_, i) => [114 + i * 5, (p) => p.type('#lot-search', LOT.slice(0, i + 1))]),
      [166, (p) => p.js(submitLot)],
    ]),
    camera: (f, k) => {
      if (f <= 240) return path([{ f: 0, cam: k.start }, { f: 18, cam: k.start }, { f: 95, cam: k.block }, { f: 168, cam: k.block }, { f: 240, cam: k.lot }])(f);
      return orbit(k.lot, 0.42 * smooth((f - 240) / 89));
    },
  },
  // Gliding along the west face of the Block N niche wall.
  niche: {
    cinema: true, frames: 120,
    camera: path([{ f: 0, cam: [[236, 21, -170], [266, 7, -142]] }, { f: 119, cam: [[236, 21, -54], [266, 7, -26]] }], (t) => t),
  },
  // Product: click the chapel, the visitor guide opens, the camera circles the building.
  chapel_app: {
    frames: 150, sidebar: false,
    async prepare(p) {
      await p.open({ sidebar: false });
      const [x, y] = await p.project([6.5, 8, -190]);
      await p.click(x, y);
      await sleep(3200);
      await p.manual(true);
      return { start: await p.camera() };
    },
    keepPage: true,
    camera: (f, k) => orbit(k.start, 0.55 * smooth(f / 149)),
  },
  // The whole park from high above, every lot in its status color.
  value: {
    cinema: true, frames: 180,
    camera: (f) => orbit([[6.5, 520, 700], [6.5, 0, 40]], -0.6 + 0.7 * smooth(f / 179)),
  },
  // Straight down, like a survey drone passing over the grounds.
  future: {
    cinema: true, frames: 230,
    camera: (f) => {
      // Facing north and flying north, so the names on the ground read the right way up.
      const z = 140 - 470 * smooth(f / 229);
      const a = 0.25 * (f / 229);
      return [[-20, 300, z], [-20 + Math.sin(a) * 2, 0, z - Math.cos(a) * 2]];
    },
  },
};

async function record(name) {
  const clip = CLIPS[name];
  const dir = `public/clips/${name}`;
  const firstFrame = Number(process.env.START_FRAME ?? 0);
  const frameFile = (frame) => `${dir}/${String(frame).padStart(4, '0')}.jpg`;
  if (!Number.isInteger(firstFrame) || firstFrame < 0 || firstFrame >= clip.frames) {
    throw new Error(`Invalid start frame for ${name}: ${firstFrame}`);
  }
  for (let frame = 0; frame < firstFrame; frame += 1) {
    if (!fs.existsSync(frameFile(frame))) throw new Error(`Missing earlier frame: ${frameFile(frame)}`);
  }
  const page = await connect();
  try {
    let keys = {};
    if (clip.prepare) keys = await clip.prepare(page);
    if (!clip.keepPage) await page.open({ cinema: clip.cinema, sidebar: clip.sidebar ?? !clip.cinema });
    await page.manual(true);
    if (firstFrame === 0) fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const started = Date.now();
    const frames = Math.min(clip.frames, Number(process.env.MAX_FRAMES ?? Infinity));
    for (let f = 0; f < frames; f += 1) {
      if (clip.actions?.[f]) {
        await clip.actions[f](page);
        if (f < firstFrame) await sleep(350);
      }
      if (f < firstFrame) continue;
      const t0 = Date.now();
      await page.setCamera(clip.camera(f, keys));
      if (!clip.cinema) await page.frame();
      const t1 = Date.now();
      await page[clip.cinema ? 'grab' : 'shot'](frameFile(f));
      if (process.env.PROFILE) console.log(`frame ${t1 - t0} ms, shot ${Date.now() - t1} ms`);
    }
    console.log(`${name}: ${frames - firstFrame} frames in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  } finally {
    await page.close();
  }
}

// Phone screens for the "in their pocket" shot: the site at 390 x 844, 3x, with a route open.
async function mobile() {
  fs.mkdirSync('public/mobile', { recursive: true });
  const page = await connect();
  try {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.open({ sidebar: true });
    await page.type('aside input', PERSON);
    await sleep(600);
    await page.js(OPTION);
    await sleep(800);
    await page.js('window.scrollTo(0, 0)');
    await sleep(4500);
    const r = await page.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('public/mobile/route.png', Buffer.from(r.result.data, 'base64'));
    console.log('mobile: public/mobile/route.png');
  } finally {
    await page.close();
  }
}

const args = process.argv.slice(2);
if (args.includes('mobile')) await mobile();
const names = args.filter((a) => a !== 'mobile');
for (const name of names.length || args.includes('mobile') ? names : Object.keys(CLIPS)) await record(name);
process.exit(0);
