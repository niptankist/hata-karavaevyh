// ===== 3D-сцена комнаты =====
// Требует THREE (r128) и OrbitControls. ID комнаты берётся из адреса ?id=

(function () {
  const roomId = new URLSearchParams(location.search).get('id') || 'zal';
  const plan = loadPlan();
  const room = roomById(plan, roomId);
  const container = document.getElementById('scene');
  const title = document.getElementById('roomTitle');
  if (!room) { title.textContent = 'Комната не найдена'; return; }
  document.title = room.name + ' — Хата Караваевых';
  title.textContent = room.name;

  const H = plan.height, T = plan.wallT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f4);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 200);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  container.appendChild(renderer.domElement);

  function onResize() {
    const w = container.clientWidth, h = container.clientHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  addEventListener('resize', onResize);
  onResize();

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2.05;

  const cx = room.x + room.w / 2, cz = room.y + room.h / 2;
  const dist = Math.max(room.w, room.h) * 1.6 + 2;
  camera.position.set(cx + dist * 0.4, Math.max(3.5, dist * 0.6), cz + dist * 0.8);
  controls.target.set(cx, 1.1, cz);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(cx + 6, 10, cz + 4);
  scene.add(sun);

  // ---- отделка пола и стен (сохраняется в браузере) ----
  const FLOOR_COLORS = ['#c9a06a', '#d9b98a', '#b7a58e', '#9fb2a1', '#c96a5a', '#8a9bb0'];
  const WALL_COLORS  = ['#f4efe6', '#e8ddc8', '#dfe7ee', '#e9e2f2', '#e6e0d2', '#d8e6d5'];
  let floorIdx = (+(localStorage.getItem('hata_floor_' + roomId) || 0)) % FLOOR_COLORS.length;
  let wallIdx  = (+(localStorage.getItem('hata_wall_' + roomId) || 0)) % WALL_COLORS.length;

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(room.w, 0.06, room.h),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(FLOOR_COLORS[floorIdx]) }));
  floor.position.set(cx, -0.03, cz);
  scene.add(floor);

  const wallMats = [];
  const clickables = [];

  function addBox(x, y, z, sx, sy, sz, color) {
    const mat = new THREE.MeshLambertMaterial({ color });
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }

  const DOOR_H = 2.05;

  // ---- стены с проёмами ----
  ['top', 'bottom', 'left', 'right'].forEach(side => {
    const g = edgeGeom(room, side);
    const horiz = (side === 'top' || side === 'bottom');
    const ops = [];
    plan.doors.forEach(d => { if (d.room === roomId) ops.push({ t: d.off, w: d.w, kind: 'door', d }); });
    plan.windows.forEach(wd => { if (wd.room === roomId) ops.push({ t: wd.off, w: wd.w, kind: 'window', wd }); });
    ops.sort((a, b) => a.t - b.t);

    function seg(a, b, y0, y1) {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      const midY = (y0 + y1) / 2;
      let m;
      if (horiz) m = addBox(room.x + (a + b) / 2, midY, g.y1, b - a, y1 - y0, T, WALL_COLORS[wallIdx]);
      else       m = addBox(g.x1, midY, room.y + (a + b) / 2, T, y1 - y0, b - a, WALL_COLORS[wallIdx]);
      wallMats.push(m.material);
    }

    let cur = 0;
    for (const op of ops) {
      const a = op.t, b = Math.min(op.t + op.w, g.len);
      seg(cur, a, 0, H);
      if (op.kind === 'door') {
        seg(a, b, DOOR_H, H); // перемычка над дверью
        const c = openingCenter(room, side, op.t, op.w);
        const leaf = horiz
          ? addBox(c.x, DOOR_H / 2, c.y, op.w, DOOR_H, 0.07, 0x7a4a1e)
          : addBox(c.x, DOOR_H / 2, c.y, 0.07, DOOR_H, op.w, 0x7a4a1e);
        leaf.userData.nav = op.d.to;
        clickables.push(leaf);
      } else {
        const sill = op.wd.sill || 0.9, wh = op.wd.h || 1.5;
        seg(a, b, 0, sill);
        seg(a, b, sill + wh, H);
        const c = openingCenter(room, side, op.t, op.w);
        const glass = horiz
          ? addBox(c.x, sill + wh / 2, c.y, op.w, wh, 0.04, 0x9fc6e8)
          : addBox(c.x, sill + wh / 2, c.y, 0.04, wh, op.w, 0x9fc6e8);
        glass.material.transparent = true;
        glass.material.opacity = 0.35;
      }
      cur = b;
    }
    seg(cur, g.len, 0, H);
  });

  // ---- мебель ----
  const FURN = {
    'Кровать':     [{ x: 0, z: 0, w: 1.6, d: 2.0, h: 0.5, c: 0x9a7b5f }, { x: 0, z: -1.0, w: 1.6, d: 0.12, h: 1.1, c: 0x7a5a34 }],
    'Диван':       [{ x: 0, z: 0, w: 2.0, d: 0.9, h: 0.45, c: 0x6f7f8f }, { x: 0, z: -0.32, w: 2.0, d: 0.25, h: 0.85, c: 0x5d6c7b }, { x: -0.95, z: -0.05, w: 0.2, d: 0.9, h: 0.6, c: 0x5d6c7b }, { x: 0.95, z: -0.05, w: 0.2, d: 0.9, h: 0.6, c: 0x5d6c7b }],
    'Стол':        [{ x: 0, z: 0, w: 1.4, d: 0.8, h: 0.06, c: 0x9a7b5f, y: 0.72 }, { x: -0.62, z: -0.32, w: 0.08, d: 0.08, h: 0.72, c: 0x6b4a26 }, { x: 0.62, z: -0.32, w: 0.08, d: 0.08, h: 0.72, c: 0x6b4a26 }, { x: -0.62, z: 0.32, w: 0.08, d: 0.08, h: 0.72, c: 0x6b4a26 }, { x: 0.62, z: 0.32, w: 0.08, d: 0.08, h: 0.72, c: 0x6b4a26 }],
    'Стул':        [{ x: 0, z: 0, w: 0.45, d: 0.45, h: 0.05, c: 0x8a6a3f, y: 0.45 }, { x: -0.18, z: -0.18, w: 0.06, d: 0.06, h: 0.45, c: 0x6b4a26 }, { x: 0.18, z: -0.18, w: 0.06, d: 0.06, h: 0.45, c: 0x6b4a26 }, { x: -0.18, z: 0.18, w: 0.06, d: 0.06, h: 0.45, c: 0x6b4a26 }, { x: 0.18, z: 0.18, w: 0.06, d: 0.06, h: 0.45, c: 0x6b4a26 }, { x: 0, z: -0.2, w: 0.45, d: 0.06, h: 0.5, c: 0x8a6a3f, y: 0.5 }],
    'Шкаф':        [{ x: 0, z: 0, w: 1.8, d: 0.6, h: 2.2, c: 0x7c6a54 }],
    'Комод':       [{ x: 0, z: 0, w: 1.0, d: 0.5, h: 0.9, c: 0x8a7455 }],
    'Холодильник': [{ x: 0, z: 0, w: 0.65, d: 0.65, h: 1.8, c: 0xe3e7ea }],
    'Плита':       [{ x: 0, z: 0, w: 0.6, d: 0.6, h: 0.9, c: 0x4d4d4d }],
    'Ванна':       [{ x: 0, z: 0, w: 1.7, d: 0.75, h: 0.55, c: 0xf2f6f8 }],
    'Унитаз':      [{ x: 0, z: 0, w: 0.4, d: 0.6, h: 0.4, c: 0xf2f6f8 }, { x: 0, z: -0.2, w: 0.4, d: 0.15, h: 0.75, c: 0xf2f6f8 }]
  };

  const furnGroups = [];
  let selected = null;

  function makeFurn(type) {
    const g = new THREE.Group();
    for (const p of FURN[type]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d),
        new THREE.MeshLambertMaterial({ color: p.c }));
      m.position.set(p.x || 0, (p.y || 0) + p.h / 2, p.z || 0);
      g.add(m);
    }
    g.userData.type = type;
    return g;
  }

  function clampFurn(g) {
    g.position.x = Math.min(room.x + room.w - 0.2, Math.max(room.x + 0.2, g.position.x));
    g.position.z = Math.min(room.y + room.h - 0.2, Math.max(room.y + 0.2, g.position.z));
  }

  function saveFurn() {
    localStorage.setItem('hata_furn_' + roomId, JSON.stringify(
      furnGroups.map(g => ({ type: g.userData.type, x: +g.position.x.toFixed(3), z: +g.position.z.toFixed(3), rot: +g.rotation.y.toFixed(3) }))));
  }

  function loadFurn() {
    try {
      JSON.parse(localStorage.getItem('hata_furn_' + roomId) || '[]')
        .forEach(f => addFurn(f.type, f.x, f.z, f.rot, true));
    } catch (e) {}
  }

  function addFurn(type, x, z, rot, silent) {
    const g = makeFurn(type);
    g.position.set(x !== undefined ? x : cx, 0, z !== undefined ? z : cz);
    g.rotation.y = rot || 0;
    clampFurn(g);
    scene.add(g);
    furnGroups.push(g);
    if (!silent) { selectFurn(g); saveFurn(); }
    return g;
  }

  function selectFurn(g) {
    if (selected) selected.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setHex(0); });
    selected = g || null;
    if (selected) selected.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setHex(0x333308); });
  }

  // ---- взаимодействие мышью ----
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let dragFurn = null, downPos = null;

  function setMouse(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  }

  function pickFurn() {
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(furnGroups, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o.parent && !furnGroups.includes(o)) o = o.parent;
    return furnGroups.includes(o) ? o : null;
  }

  renderer.domElement.addEventListener('pointerdown', e => {
    setMouse(e);
    downPos = { x: e.clientX, y: e.clientY };
    const f = pickFurn();
    if (f) { dragFurn = f; controls.enabled = false; e.stopImmediatePropagation(); }
  }, true);

  renderer.domElement.addEventListener('pointermove', e => {
    setMouse(e);
    if (dragFurn) {
      ray.setFromCamera(mouse, camera);
      const pt = new THREE.Vector3();
      if (ray.ray.intersectPlane(floorPlane, pt)) {
        dragFurn.position.x = pt.x;
        dragFurn.position.z = pt.z;
        clampFurn(dragFurn);
      }
      renderer.domElement.style.cursor = 'grabbing';
    } else {
      ray.setFromCamera(mouse, camera);
      const hits = ray.intersectObjects(clickables, false);
      renderer.domElement.style.cursor = hits.length ? 'pointer' : 'default';
      clickables.forEach(m => m.material.emissive.setHex(0x000000));
      if (hits.length) hits[0].object.material.emissive.setHex(0x552200);
    }
  });

  renderer.domElement.addEventListener('pointerup', e => {
    if (dragFurn) { saveFurn(); dragFurn = null; controls.enabled = true; renderer.domElement.style.cursor = 'default'; downPos = null; return; }
    setMouse(e);
    if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) { downPos = null; return; }
    const f = pickFurn();
    if (f) { selectFurn(f); downPos = null; return; }
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(clickables, false);
    if (hits.length && hits[0].object.userData.nav) {
      location.href = 'room.html?id=' + encodeURIComponent(hits[0].object.userData.nav);
    }
    downPos = null;
  }, true);

  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    if (!selected) return;
    if (['r', 'R', 'к', 'К'].includes(e.key)) { selected.rotation.y += Math.PI / 2; saveFurn(); }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      scene.remove(selected);
      furnGroups.splice(furnGroups.indexOf(selected), 1);
      selectFurn(null);
      saveFurn();
    }
  });

  // ---- панель ----
  const fb = document.getElementById('furnButtons');
  Object.keys(FURN).forEach(type => {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = '+ ' + type;
    b.onclick = () => addFurn(type);
    fb.appendChild(b);
  });

  const floorBtn = document.getElementById('floorBtn');
  floorBtn.onclick = () => {
    floorIdx = (floorIdx + 1) % FLOOR_COLORS.length;
    floor.material.color.set(FLOOR_COLORS[floorIdx]);
    localStorage.setItem('hata_floor_' + roomId, floorIdx);
  };
  const wallBtn = document.getElementById('wallBtn');
  wallBtn.onclick = () => {
    wallIdx = (wallIdx + 1) % WALL_COLORS.length;
    wallMats.forEach(m => m.color.set(WALL_COLORS[wallIdx]));
    localStorage.setItem('hata_wall_' + roomId, wallIdx);
  };

  loadFurn();

  (function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  })();
})();
