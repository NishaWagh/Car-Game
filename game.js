const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 40, 140);
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 200);
camera.position.set(0, 4.5, 9);
camera.lookAt(0, 0, -6);
const renderer = new THREE.WebGLRenderer({antialias: true});
document.body.prepend(renderer.domElement);
function resize() {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize); resize();
scene.add(new THREE.HemisphereLight(0xffffff, 0x446644, 1.1));

function box(w, h, d, color, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({color}));
  m.position.set(x, y, z); parent.add(m); return m;
}
box(200, 0.1, 300, 0x4a7c3a, 0, -0.1, -100);
box(10, 0.1, 300, 0x333333, 0, 0, -100);

const scenery = [];
for (let i = 0; i < 30; i++) {
  const z = 10 - i*5;
  for (const x of [-1.67, 1.67]) scenery.push(box(0.15, 0.02, 2, 0xffffff, x, 0.07, z));
  for (const side of [-1, 1]) {
    const tree = new THREE.Group();
    box(0.4, 1.4, 0.4, 0x6b4423, 0, 0.7, 0, tree);
    box(1.6, 1.8, 1.6, 0x2d6a4f, 0, 2.2, 0, tree);
    tree.position.set(side*(7 + Math.random()*5), 0, z);
    scene.add(tree); scenery.push(tree);
  }
}

function makeCar(color) {
  const car = new THREE.Group();
  box(1.6, 0.6, 3, color, 0, 0.65, 0, car);
  box(1.4, 0.55, 1.5, 0x223344, 0, 1.2, 0.2, car);
  for (const x of [-0.85, 0.85]) for (const z of [-1, 1]) box(0.3, 0.7, 0.7, 0x111111, x, 0.35, z, car);
  for (const x of [-0.5, 0.5]) box(0.35, 0.2, 0.05, 0xff2222, x, 0.7, 1.52, car);
  scene.add(car); return car;
}
const player = makeCar(0xe63946);

// Sound is generated in code, so there are no audio files to ship
let audio, master, engine, muted = false;
function initAudio() {
  if (audio) return audio.resume();
  audio = new (window.AudioContext || window.webkitAudioContext)();
  master = audio.createGain(); master.connect(audio.destination);
  engine = audio.createOscillator(); engine.type = 'sawtooth';
  const filter = audio.createBiquadFilter(); filter.frequency.value = 400;
  const gain = audio.createGain(); gain.gain.value = 0.12;
  engine.connect(filter).connect(gain).connect(master); engine.start();
}
function tone(freq, endFreq, secs, type) {
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(endFreq, t+secs);
  g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t+secs);
  o.connect(g).connect(master); o.start(t); o.stop(t+secs);
}

let running = false, traffic = [], speed, score, spawn, best = 0;
const keys = {};
function start() {
  initAudio();
  traffic.forEach(c => scene.remove(c)); traffic = [];
  speed = 20; score = 0; spawn = 1; player.position.x = 0;
  for (const k in keys) keys[k] = false;
  $('menu').style.display = 'none'; running = true;
}
function crash() {
  running = false;
  tone(200, 30, 0.8, 'square');
  engine.frequency.value = 0;
  best = Math.max(best, Math.floor(score));
  $('title').textContent = `Crashed! Score ${Math.floor(score)}, best ${best}`;
  $('start').textContent = 'Drive again';
  $('menu').style.display = 'flex';
}
$('start').onclick = start;
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'm' && master) { muted = !muted; master.gain.value = muted ? 0 : 1; }
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
const touch = (e, on) => keys[e.clientX < innerWidth/2 ? 'arrowleft' : 'arrowright'] = on;
renderer.domElement.addEventListener('pointerdown', e => touch(e, true));
addEventListener('pointerup', () => keys.arrowleft = keys.arrowright = false);
addEventListener('pointercancel', () => keys.arrowleft = keys.arrowright = false);

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (running) {
    speed = Math.min(speed + dt*0.8, 60);
    score += speed*dt;
    const steer = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    player.position.x = Math.max(-4, Math.min(4, player.position.x + steer*9*dt));
    player.rotation.y = -steer*0.12;
    for (const s of scenery) { s.position.z += speed*dt; if (s.position.z > 15) s.position.z -= 150; }

    spawn -= dt;
    if (spawn <= 0) {
      const car = makeCar([0x457b9d, 0xf4a261, 0x9b5de5, 0xffffff][Math.floor(Math.random()*4)]);
      car.position.set((Math.floor(Math.random()*3)-1)*3.33, 0, -120);
      traffic.push(car);
      spawn = 22/speed;
    }
    for (const c of traffic) {
      const before = c.position.z;
      c.position.z += speed*0.8*dt;
      if (before < 3 && c.position.z >= 3) tone(600, 900, 0.1, 'sine');
      if (Math.abs(c.position.x - player.position.x) < 1.7 && Math.abs(c.position.z) < 2.9) { crash(); break; }
    }
    traffic = traffic.filter(c => c.position.z < 15 || (scene.remove(c), false));
    if (running) engine.frequency.value = 40 + speed*2;
    $('hud').textContent = `Score ${Math.floor(score)}  Speed ${Math.round(speed*3)} km/h`;
  }
  renderer.render(scene, camera);
}
loop();
