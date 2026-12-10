// Общий 3D-движок для страниц комнат (каркас).
// Строит пол, четыре стены с проёмами под двери и окна,
// стеклянные заполнения окон и кликабельные двери-переходы.

function initRoom(roomId) {
  const def = ROOM_DEFS[roomId];
  if (!def) {
    document.body.innerHTML = '<p style="padding:20px">Комната не найдена: ' + roomId + '</p>';
    return;
  }

  const W = def.w, D = def.h, H = HOUSE.wallHeight, T = HOUSE.wall;
  const DOOR_H = 2.05;
  const container = document.getElementById('scene');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2efe9);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.05, 200);
  camera.position.set(0, Math.max(W, D) * 1.2, D * 0.75 + 3);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1, 0);
  controls.enableDamping = true;

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(5, 10, 5);
  scene.add(sun);

  const matWall = new THREE.MeshLambertMaterial({ color: 0xf7f4ee });
  const matFloor = new THREE.MeshLambertMaterial({ color: 0xc9a97c });
  const matDoor = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
  const matGlass = new THREE.MeshLambertMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.45 });

  // Пол
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.05, D), matFloor);
  floor.position.y = -0.025;
  scene.add(floor);

  // Сегмент стены: side — сторона ('N','S','E','W'),
  // d0..d1 — отрезок вдоль стены, y0..y1 — по высоте
  function seg(side, d0, d1, y0, y1, material) {
    const len = d1 - d0;
    if (len <= 0.01 || y1 - y0 <= 0.01) return;
    let m;
    if (side === 'N' || side === 'S') {
      m = new THREE.Mesh(new THREE.BoxGeometry(len, y1 - y0, T), material || matWall);
      m.position.set((d0 + d1) / 2, (y0 + y1) / 2, side === 'N' ? T / 2 : D - T / 2);
    } else {
      m = new THREE.Mesh(new THREE.BoxGeometry(T, y1 - y0, len), material || matWall);
      m.position.set(side === 'W' ? T / 2 : W - T / 2, (y0 + y1) / 2, (d0 + d1) / 2);
    }
    scene.add(m);
  }

  // Стена с проёмами: сортируем проёмы и заполняем промежутки
  function buildWall(side, openings) {
    const L = (side === 'N' || side === 'S') ? W : D;
    openings.sort(function (a, b) { return a.start - b.start; });
    let cur = 0;
    for (const op of openings) {
      seg(side, cur, op.start, 0, H);                       // стена до проёма
      if (op.type === 'door') {
        seg(side, op.start, op.end, DOOR_H, H);             // перемычка над дверью
      } else {
        seg(side, op.start, op.end, 0, op.sill);            // подоконная часть
        seg(side, op.start, op.end, op.sill + op.height, H);// верх над окном
        seg(side, op.start, op.end, op.sill, op.sill + op.height, matGlass); // стекло
      }
      cur = op.end;
    }
    seg(side, cur, L, 0, H);                                // стена после последнего проёма
  }

  // Собираем все четыре стены из данных plan.js
  ['N', 'S', 'E', 'W'].forEach(function (side) {
    const ops = [];
    (def.doors || []).forEach(function (d) {
      if (d.wall !== side) return;
      ops.push({ type: 'door', start: d.pos - d.width / 2, end: d.pos + d.width / 2 });
    });
    (def.windows || []).forEach(function (wd) {
      if (wd.wall !== side) return;
      ops.push({ type: 'window', start: wd.pos - wd.width / 2, end: wd.pos + wd.width / 2, sill: wd.sill || 0.9, height: wd.height || 1.4 });
    });
    buildWall(side, ops);
  });

  // Дверные полотна — кликабельные переходы в соседнюю комнату
  const clickables = [];
  (def.doors || []).forEach(function (d) {
    if (!d.to || !ROOM_DEFS[d.to]) return;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.width, DOOR_H, 0.06), matDoor);
    if (d.wall === 'N') leaf.position.set(d.pos, DOOR_H / 2, T / 2);
    if (d.wall === 'S') leaf.position.set(d.pos, DOOR_H / 2, D - T / 2);
    if (d.wall === 'W') leaf.position.set(T / 2, DOOR_H / 2, d.pos);
    if (d.wall === 'E') leaf.position.set(W - T / 2, DOOR_H / 2, d.pos);
    leaf.userData.to = d.to;
    scene.add(leaf);
    clickables.push(leaf);
  });

  // Клик по двери — переход, вращение камеры не считается кликом
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downX = 0, downY = 0;

  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(clickables)[0];
    return hit ? hit.object : null;
  }

  renderer.domElement.addEventListener('pointerdown', function (e) { downX = e.clientX; downY = e.clientY; });
  renderer.domElement.addEventListener('pointerup', function (e) {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const obj = pick(e);
    if (obj) location.href = ROOM_DEFS[obj.userData.to].page;
  });
  renderer.domElement.addEventListener('pointermove', function (e) {
    renderer.domElement.style.cursor = pick(e) ? 'pointer' : 'grab';
  });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  (function loop() {
    requestAnimationFrame(loop);
    controls.update();
    renderer.render(scene, camera);
  })();
}
