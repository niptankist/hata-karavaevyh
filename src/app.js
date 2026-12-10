import * as THREE from './three.js';
import { OrbitControls } from './addons/controls/OrbitControls.js';
import { TransformControls } from './addons/controls/TransformControls.js';

/* План по вашей схеме (ось X — слева направо, ось Z — сверху вниз):
   вверху ванная | туалет | кухня | лоджия; ниже прихожая слева, зал в центре;
   внизу шкаф-купе (вход) | спальня. Спальня и зал кончаются на одной линии,
   лоджия — ровная полоса справа без выступа. */
const ROOM_DEFS = [
  /* Один в один с чертежом. Верх: ВАННАЯ | ТУАЛЕТ | КУХНЯ | ЛОДЖИЯ (полоса справа).
     Середина: ПРИХОЖАЯ (слева, вдоль неё встроенный шкаф-купе 4,5 м) | ЗАЛ.
     Низ: ниша под шкаф и СПАЛЬНЯ. Вход — слева. */
  { id:'vannaya',    name:'Ванная',    x1:0.00, z1:0.00, x2:2.40, z2:2.10, wall:'#dbe5ec', floorT:'tile',  ceil:'#e5ebef' },
  { id:'tualet',     name:'Туалет',    x1:2.40, z1:0.00, x2:3.60, z2:2.60, wall:'#e7dbe0', floorT:'tile',  ceil:'#e5ebef' },
  { id:'kuhnya',     name:'Кухня',     x1:3.60, z1:0.00, x2:7.00, z2:2.60, wall:'#e9e2d4', floorT:'tile',  ceil:'#f1ece2' },
  { id:'lodzhiya',   name:'Лоджия',    x1:7.00, z1:0.00, x2:8.20, z2:7.40, wall:'#f2efe9', floorT:'tile',  ceil:'#f7f7f5' },
  { id:'prihozhaya', name:'Прихожая',  x1:0.00, z1:2.10, x2:2.40, z2:6.60, wall:'#dfe6dc', floorT:'wood',  ceil:'#f7f7f5' },
  { id:'zal',        name:'Зал',       x1:2.40, z1:2.60, x2:7.00, z2:5.35, wall:'#c8b79b', floorT:'wood2', ceil:'#f1ece2' },
  { id:'shkaf',      name:'Шкаф-купе', x1:0.00, z1:6.60, x2:2.40, z2:7.40, wall:'#e6e1d8', floorT:'wood3', ceil:'#f0ece5' },
  { id:'spalnya',    name:'Спальня',   x1:2.40, z1:5.35, x2:7.00, z2:7.40, wall:'#dbe5ec', floorT:'wood',  ceil:'#e5ebef' }
];

/* Проёмы. axis 'h' — линия z=at, проём от x=a до x=b; axis 'v' — линия x=at, проём от z=a до z=b */
const OPENINGS = [
  { axis:'v', at:0.00,  a:5.60, b:6.40, type:'door', top:2.10 },   // вход
  { axis:'h', at:2.10,  a:0.50, b:1.30, type:'door', top:2.10 },   // прихожая -> ванная
  { axis:'h', at:2.10,  a:2.70, b:3.40, type:'door', top:2.10 },   // прихожая -> туалет
  { axis:'v', at:2.40,  a:3.00, b:3.80, type:'door', top:2.10 },   // прихожая -> зал
  { axis:'v', at:2.40,  a:5.60, b:6.35, type:'door', top:2.10 },   // прихожая -> спальня
  { axis:'h', at:6.60,  a:0.60, b:1.40, type:'door', top:2.10 },   // ниша шкафа
  { axis:'h', at:2.60,  a:4.30, b:5.10, type:'door', top:2.10 },   // кухня -> зал
  { axis:'h', at:5.35,  a:4.30, b:5.10, type:'door', top:2.10 },   // зал -> спальня
  { axis:'v', at:7.00,  a:3.10, b:3.95, type:'window', top:2.25, sill:0.30 }, // зал -> лоджия
  { axis:'v', at:7.00,  a:4.25, b:5.00, type:'window', top:2.25, sill:0.30 }, // зал -> лоджия (2)
  { axis:'v', at:6.20,  a:5.70, b:7.10, type:'window', top:2.25, sill:0.90 }, // спальня -> лоджия
  { axis:'h', at:0.00,  a:4.00, b:6.60, type:'window', top:2.10, sill:0.95 }, // окно кухни
  { axis:'h', at:7.40,  a:3.00, b:5.20, type:'window', top:2.10, sill:0.95 }, // окно спальни
  { axis:'v', at:8.20,  a:0.40, b:6.90, type:'window', top:2.40, sill:0.40 }  // остекление лоджии
];
const H_WALL = 2.50;   // Витебская, 46: потолки 2,5 м
const T_OUT = 0.3;
const OUTLINE = { w:8.20, d:7.40 };

/* ---------- Палитры ---------- */
const PALETTES = {
  wall: [
    { v:'#e9e2d4', n:'Песочные' },
    { v:'#dfe6dc', n:'Шалфей' },
    { v:'#dbe5ec', n:'Голубые' },
    { v:'#e7dbe0', n:'Розовый пудр' },
    { v:'#2f3b46', n:'Тёмно-синие' },
    { v:'#f2efe9', n:'Молочные' },
    { v:'#c8b79b', n:'Бежевый лён' },
    { v:'#9aa88f', n:'Олива' },
    { v:'#b9a08c', n:'Терракота' },
    { v:'#8d99a6', n:'Серо-синие' }
  ],
  floor: [
    { v:'wood',  n:'Светлый дуб',    base:'#c9a06a', kind:'wood' },
    { v:'wood2', n:'Тёмный паркет',  base:'#7a5235', kind:'wood' },
    { v:'wood3', n:'Серый дуб',      base:'#a89d8e', kind:'wood' },
    { v:'tile',  n:'Плитка светлая', base:'#e9e6e0', kind:'tile' },
    { v:'tile2', n:'Плитка терракота', base:'#c98f74', kind:'tile' },
    { v:'tile3', n:'Плитка графит',  base:'#8c8f92', kind:'tile' }
  ],
  ceil: [
    { v:'#f7f7f5', n:'Белый' },
    { v:'#f1ece2', n:'Тёплый' },
    { v:'#e5ebef', n:'Холодный' },
    { v:'#2f3b46', n:'Тёмный' }
  ]
};

const FURN = {
  sofa:      { n:'Диван',           w:2.00, h:0.85, d:0.90, color:'#7f8f7c' },
  sofaS:     { n:'Диван малый',     w:1.30, h:0.82, d:0.85, color:'#9a8f80' },
  arm:       { n:'Кресло',          w:0.80, h:0.82, d:0.85, color:'#a8846a' },
  chair:     { n:'Стул',            w:0.45, h:0.90, d:0.48, color:'#8a6f55' },
  table:     { n:'Стол обеденный',  w:1.40, h:0.75, d:0.85, color:'#a08156' },
  desk:      { n:'Стол рабочий',    w:1.20, h:0.75, d:0.60, color:'#9b8a72' },
  bed:       { n:'Кровать 160',     w:1.60, h:0.55, d:2.00, color:'#c4b5a3' },
  bedS:      { n:'Кровать 90',      w:0.90, h:0.50, d:1.95, color:'#c4b5a3' },
  closet:    { n:'Шкаф-купе встроенный 4,5 м', w:4.50, h:2.50, d:0.80, color:'#c9c2b4' },
  wardrobe:  { n:'Шкаф',            w:1.20, h:2.20, d:0.60, color:'#8b7b66' },
  wardrobe3: { n:'Шкаф-купе',       w:2.20, h:2.40, d:0.65, color:'#7b7a75' },
  kitchen:   { n:'Кухонный гарнитур', w:1.80, h:0.90, d:0.60, color:'#d3cdc2' },
  fridge:    { n:'Холодильник',     w:0.70, h:1.85, d:0.68, color:'#dedede' },
  sink:      { n:'Раковина',        w:0.60, h:0.85, d:0.45, color:'#f2f2f2' },
  bath:      { n:'Ванна',           w:1.70, h:0.55, d:0.75, color:'#f7f7f7' },
  toilet:    { n:'Унитаз',          w:0.40, h:0.75, d:0.65, color:'#f9f9f9' },
  washer:    { n:'Стиральная',      w:0.60, h:0.85, d:0.60, color:'#e6e6e6' },
  tv:        { n:'Телевизор',       w:1.30, h:0.75, d:0.12, color:'#24262a' },
  plant:     { n:'Растение',        w:0.45, h:0.90, d:0.45, color:'#4f7a4a' },
  rug:       { n:'Ковёр',           w:2.00, h:0.02, d:1.40, color:'#9fa79a' },
  lamp:      { n:'Торшер',          w:0.30, h:1.60, d:0.30, color:'#e4dcc9' },
  mirror:    { n:'Зеркало',         w:0.80, h:1.50, d:0.04, color:'#a9c3d0' },
  art:       { n:'Картина',         w:0.70, h:0.50, d:0.03, color:'#b06a4a' }
};

/* ---------- Состояние ---------- */
const DEFAULT_STATE = () => ({ rooms:{}, items:[], nextId:1, plan:null });
let state = DEFAULT_STATE();
let activeRoom = 'zal';
let selectedId = null;
let pendingType = null;
let undoStack = [];
let redoStack = [];
let glassTint = '#cfe6f2';
let glassOpacity = 0.35;

/* ---------- Рендерер ---------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#dfe3df');

const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 400);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.1;
controls.maxPolarAngle = Math.PI/2 - 0.03;
controls.minDistance = 1.0;
controls.maxDistance = 60;
controls.target.set(4.7, 0.6, 4.5);

function resize(){
  const w = canvas.clientWidth || 900;
  const h = canvas.clientHeight || 600;
  renderer.setSize(w, h, false);
  camera.aspect = w/h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
if(window.ResizeObserver){
  new ResizeObserver(resize).observe(canvas.parentElement || canvas);
}

/* ---------- Свет ---------- */
scene.add(new THREE.HemisphereLight('#ffffff', '#8f948c', 1.5));
const sun = new THREE.DirectionalLight('#fff6e6', 1.5);
sun.position.set(7, 14, 5);
scene.add(sun);
const fill = new THREE.DirectionalLight('#dfe8ff', 0.45);
fill.position.set(-9, 7, -7);
scene.add(fill);

/* ---------- Группы ---------- */
const floorGroup = new THREE.Group();
const wallGroup = new THREE.Group();     // оболочки стен + наружные стены (масштабируются по высоте)
const extGroup = new THREE.Group();      // наружные стены
const ceilGroup = new THREE.Group();     // потолки
const glassGroup = new THREE.Group();    // стекло в проёмах
const itemGroup = new THREE.Group();     // мебель
scene.add(floorGroup, wallGroup, extGroup, ceilGroup, glassGroup, itemGroup);

const grid = new THREE.GridHelper(60, 60, 0xc8cfc8, 0xd8dcd8);
grid.position.y = 0.001;
scene.add(grid);

/* ---------- Материалы ---------- */
function makeFloorTexture(base, kind){
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0,0,256,256);
  if(kind === 'tile'){
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
    for(let i=0;i<=256;i+=128){
      g.beginPath(); g.moveTo(i,0); g.lineTo(i,256); g.stroke();
      g.beginPath(); g.moveTo(0,i); g.lineTo(256,i); g.stroke();
    }
  } else {
    for(let i=0;i<256;i+=8){
      const v = Math.floor(18 + Math.random()*20);
      g.strokeStyle = 'rgba('+v+','+Math.floor(v*0.72)+','+Math.floor(v*0.5)+','+(0.06+Math.random()*0.14)+')';
      g.lineWidth = 1 + Math.random()*2;
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i + (Math.random()*3-1.5)); g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1.5;
    for(let i=0;i<256;i+=42){ g.beginPath(); g.moveTo(0,i); g.lineTo(256,i); g.stroke(); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function spec(kind, id){
  const arr = PALETTES[kind];
  for(let i=0;i<arr.length;i++) if(arr[i].v === id) return arr[i];
  return arr[0];
}

const wallMatCache = {};
function wallMaterial(id){
  if(wallMatCache[id]) return wallMatCache[id];
  const s = spec('wall', id);
  const m = new THREE.MeshStandardMaterial({ color:s.v, roughness:0.95, metalness:0, side:THREE.DoubleSide });
  wallMatCache[id] = m;
  return m;
}
function floorMaterial(id){
  const s = spec('floor', id);
  const tex = makeFloorTexture(s.base, s.kind);
  tex.repeat.set(3,3);
  return new THREE.MeshStandardMaterial({ map:tex, roughness: s.kind === 'tile' ? 0.45 : 0.82, metalness:0 });
}
function ceilMaterial(id){
  const s = spec('ceil', id);
  return new THREE.MeshStandardMaterial({ color:s.v, roughness:0.97, side:THREE.DoubleSide });
}

const glassMat = new THREE.MeshPhysicalMaterial({
  color: glassTint, roughness:0.06, metalness:0,
  transparent:true, opacity:glassOpacity, side:THREE.DoubleSide,
  depthWrite:false
});

const frameMat = new THREE.MeshStandardMaterial({ color:'#d8d8d4', roughness:0.6, metalness:0.1 });

/* ---------- Стены комнаты с проёмами ---------- */
function openingsOn(axis, at, from, to){
  const out = [];
  OPENINGS.forEach(o => {
    if(o.axis !== axis) return;
    if(Math.abs(o.at - at) > 0.01) return;
    const a = Math.max(o.a, from), b = Math.min(o.b, to);
    if(b - a > 0.02) out.push({ a, b, type:o.type, sill:o.sill || 0, top:o.top || 2.1 });
  });
  return out;
}

/* строит одну плоскость стены длиной w от 0..w, с отверстиями в ЛОКАЛЬНЫХ u */
function wallPlane(w, holes, material){
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(w, 0);
  shape.lineTo(w, H_WALL);
  shape.lineTo(0, H_WALL);
  shape.closePath();
  holes.forEach(h => {
    if(h.u1 - h.u0 < 0.02) return;
    const p = new THREE.Path();
    p.moveTo(h.u0, h.y0);
    p.lineTo(h.u1, h.y0);
    p.lineTo(h.u1, h.y1);
    p.lineTo(h.u0, h.y1);
    p.closePath();
    shape.holes.push(p);
  });
  const geo = new THREE.ShapeGeometry(shape);
  geo.translate(-w/2, 0, 0);
  const mesh = new THREE.Mesh(geo, material);
  return mesh;
}

function buildRoomShell(r){
  const INS = 0.002;                     // сдвиг внутрь, чтобы стены соседних комнат не совпадали
  const w = r.x2 - r.x1, d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2)/2, cz = (r.z1 + r.z2)/2;
  const mat = () => wallMaterial(state.rooms[r.id] && state.rooms[r.id].wall || r.wall);

  /* пол */
  const fGeo = new THREE.PlaneGeometry(w, d);
  fGeo.rotateX(-Math.PI/2);
  const floor = new THREE.Mesh(fGeo, floorMaterial(state.rooms[r.id] && state.rooms[r.id].floor || r.floorT));
  floor.position.set(cx, 0.012, cz);
  floor.userData = { kind:'floor', roomId:r.id };
  floorGroup.add(floor);

  /* потолок */
  const cGeo = new THREE.PlaneGeometry(w, d);
  cGeo.rotateX(Math.PI/2);
  const ceil = new THREE.Mesh(cGeo, ceilMaterial(state.rooms[r.id] && state.rooms[r.id].ceil || r.ceil));
  ceil.position.set(cx, H_WALL, cz);
  ceil.userData = { kind:'ceil', roomId:r.id };
  ceilGroup.add(ceil);

  /* север (z=r.z1), нормаль +z */
  const nHoles = openingsOn('h', r.z1, r.x1, r.x2).map(o => ({
    u0:o.a - r.x1, u1:o.b - r.x1, y0:o.type === 'window' ? o.sill : 0, y1:o.top
  }));
  const north = wallPlane(w, nHoles, mat());
  north.position.set(cx, 0, r.z1 + INS);
  north.userData = { kind:'wall', roomId:r.id, side:'n' };
  wallGroup.add(north);

  /* юг (z=r.z2), нормаль -z */
  const sHoles = openingsOn('h', r.z2, r.x1, r.x2).map(o => ({
    u0:r.x2 - o.b, u1:r.x2 - o.a, y0:o.type === 'window' ? o.sill : 0, y1:o.top
  }));
  const south = wallPlane(w, sHoles, mat());
  south.position.set(cx, 0, r.z2 - INS);
  south.rotation.y = Math.PI;
  south.userData = { kind:'wall', roomId:r.id, side:'s' };
  wallGroup.add(south);

  /* восток (x=r.x2), нормаль -x, локальная u идёт по +z */
  const eHoles = openingsOn('v', r.x2, r.z1, r.z2).map(o => ({
    u0:o.a - r.z1, u1:o.b - r.z1, y0:o.type === 'window' ? o.sill : 0, y1:o.top
  }));
  const east = wallPlane(d, eHoles, mat());
  east.position.set(r.x2 - INS, 0, cz);
  east.rotation.y = -Math.PI/2;
  east.userData = { kind:'wall', roomId:r.id, side:'e' };
  wallGroup.add(east);

  /* запад (x=r.x1), нормаль +x, локальная u идёт по -z */
  const wHoles = openingsOn('v', r.x1, r.z1, r.z2).map(o => ({
    u0:r.z2 - o.b, u1:r.z2 - o.a, y0:o.type === 'window' ? o.sill : 0, y1:o.top
  }));
  const west = wallPlane(d, wHoles, mat());
  west.position.set(r.x1 + INS, 0, cz);
  west.rotation.y = Math.PI/2;
  west.userData = { kind:'wall', roomId:r.id, side:'w' };
  wallGroup.add(west);
}

/* ---------- Наружные стены ---------- */
const exteriorMat = new THREE.MeshStandardMaterial({ color:'#d9d5ca', roughness:0.96 });

function perimeter(axis, at, from, to, thickness, outward){
  const off = at + (outward || 0) * thickness/2;
  const ops = OPENINGS.filter(o => o.axis === axis && Math.abs(o.at - at) < 0.01)
    .slice().sort((p,q)=>p.a-q.a);
  const segs = [];
  let cursor = from;
  ops.forEach(o => {
    if(o.a > cursor) segs.push({ a:cursor, b:o.a, y0:0, y1:H_WALL });
    if(o.type === 'window'){
      if(o.sill > 0) segs.push({ a:o.a, b:o.b, y0:0, y1:o.sill });
      if(o.top < H_WALL) segs.push({ a:o.a, b:o.b, y0:o.top, y1:H_WALL });
    } else if(o.top < H_WALL){
      segs.push({ a:o.a, b:o.b, y0:o.top, y1:H_WALL });
    }
    cursor = Math.max(cursor, o.b);
  });
  if(cursor < to) segs.push({ a:cursor, b:to, y0:0, y1:H_WALL });

  segs.forEach(s => {
    const len = s.b - s.a, h = s.y1 - s.y0;
    if(len < 0.02 || h < 0.02) return;
    let geo, mesh;
    if(axis === 'h'){
      geo = new THREE.BoxGeometry(len, h, thickness);
      mesh = new THREE.Mesh(geo, exteriorMat);
      mesh.position.set((s.a + s.b)/2, s.y0 + h/2, off);
    } else {
      geo = new THREE.BoxGeometry(thickness, h, len);
      mesh = new THREE.Mesh(geo, exteriorMat);
      mesh.position.set(off, s.y0 + h/2, (s.a + s.b)/2);
    }
    mesh.userData = { kind:'ext' };
    extGroup.add(mesh);
  });
}

/* ---------- Стекло и рамы в проёмах ---------- */
function buildGlass(){
  OPENINGS.filter(o => o.type === 'window').forEach(o => {
    const len = o.b - o.a;
    const cy = (o.sill + o.top)/2;
    const h = o.top - o.sill;
    let pane;
    if(o.axis === 'h'){
      const g = new THREE.PlaneGeometry(len, h);
      pane = new THREE.Mesh(g, glassMat);
      pane.position.set((o.a + o.b)/2, cy, o.at);
    } else {
      const g = new THREE.PlaneGeometry(len, h);
      pane = new THREE.Mesh(g, glassMat);
      pane.position.set(o.at, cy, (o.a + o.b)/2);
      pane.rotation.y = Math.PI/2;
    }
    pane.userData = { kind:'glass' };
    glassGroup.add(pane);

    /* рама: две вертикальные стойки и перекладины */
    const barT = 0.06;
    const addBar = (mesh)=>{ mesh.userData = { kind:'frame' }; glassGroup.add(mesh); };
    const vGeo = new THREE.BoxGeometry(0.06, h, barT);
    const hGeo = new THREE.BoxGeometry(len, 0.06, barT);
    [-1, 1].forEach(sgn => {
      const bar = new THREE.Mesh(vGeo, frameMat);
      const off = sgn * (len/2 - 0.03);
      if(o.axis === 'h') bar.position.set((o.a + o.b)/2 + off, cy, o.at);
      else { bar.position.set(o.at, cy, (o.a + o.b)/2 + off); bar.rotation.y = Math.PI/2; }
      addBar(bar);
    });
    [o.sill, o.top].forEach(y => {
      const bar = new THREE.Mesh(hGeo, frameMat);
      if(o.axis === 'h') bar.position.set((o.a + o.b)/2, y, o.at);
      else { bar.position.set(o.at, y, (o.a + o.b)/2); bar.rotation.y = Math.PI/2; }
      addBar(bar);
    });
  });
}

/* ---------- Сборка (пересобирается после правки стен) ---------- */
function clearGroup(g){
  for(let i = g.children.length - 1; i >= 0; i--){
    const c = g.children[i];
    c.traverse(n => { if(n.geometry) n.geometry.dispose(); });
    g.remove(c);
  }
}
function buildStatic(){
  [floorGroup, wallGroup, extGroup, ceilGroup, glassGroup].forEach(clearGroup);
  ROOM_DEFS.forEach(buildRoomShell);
  perimeter('h', 0, -T_OUT/2, OUTLINE.w + T_OUT/2, T_OUT);
  perimeter('h', OUTLINE.d, -T_OUT/2, OUTLINE.w + T_OUT/2, T_OUT);
  perimeter('v', 0, -T_OUT/2, OUTLINE.d + T_OUT/2, T_OUT);
  perimeter('v', OUTLINE.w, -T_OUT/2, OUTLINE.d + T_OUT/2, T_OUT);
  buildGlass();
  applyMaterials();
}

/* ---------- Редактор стен: линии плана, которые можно тянуть ---------- */
/* Пропорции подобраны под дом Витебская, 46 (двушка ~57 м², кухня 8–9 м²,
   спальня ~11–12 м², лоджия во всю длину). Точные размеры — из техпаспорта. */
const DEFAULT_PLAN = { xLines:[0, 2.40, 3.60, 7.00, 8.20], zLines:[0, 2.10, 2.60, 5.35, 6.60, 7.40] };
let plan = JSON.parse(JSON.stringify(DEFAULT_PLAN));

/* какие стены зависят от какой линии */
const PLAN_BINDING = {
  xs:[
    { i:1, x1:['vannaya'],                    x2:['tualet'] },
    { i:2, x1:['tualet','prihozhaya','shkaf'], x2:['kuhnya','zal','spalnya'] },
    { i:3, x1:['kuhnya','zal','spalnya'],      x2:['lodzhiya'] },
    { i:4, x1:['lodzhiya'],                    x2:[] }
  ],
  zs:[
    { i:1, z1:['vannaya','tualet'],                 z2:['prihozhaya'] },
    { i:2, z1:['kuhnya'],                           z2:['zal'] },
    { i:3, z1:['prihozhaya','zal'],                 z2:['shkaf','spalnya'] },
    { i:4, z1:['shkaf','spalnya','lodzhiya'],       z2:[] }
  ]
};

/* каждый проём знает, на какой линии плана он стоит */
OPENINGS.forEach(o => {
  const arr = o.axis === 'v' ? DEFAULT_PLAN.xLines : DEFAULT_PLAN.zLines;
  for(let k = 0; k < arr.length; k++){
    if(Math.abs(arr[k] - o.at) < 0.01){ o.baseIdx = k; break; }
  }
});

function snapshotPlan(){
  const src = state.plan || DEFAULT_PLAN;
  plan = { xLines:(src.xLines || DEFAULT_PLAN.xLines).slice(), zLines:(src.zLines || DEFAULT_PLAN.zLines).slice() };
  return plan;
}
function applyPlan(){
  snapshotPlan();
  ROOM_DEFS.forEach(r => {
    const idx = PLAN_INDEX[r.id];
    if(!idx) return;
    r.x1 = plan.xLines[idx.x1];
    r.x2 = plan.xLines[idx.x2];
    r.z1 = plan.zLines[idx.z1];
    r.z2 = plan.zLines[idx.z2];
  });
  /* проёмы переезжают вместе со своими линиями */
  OPENINGS.forEach(o => {
    if(o.baseIdx == null) return;
    const arr = o.axis === 'v' ? plan.xLines : plan.zLines;
    if(arr[o.baseIdx] != null) o.at = arr[o.baseIdx];
  });
  OUTLINE.w = plan.xLines[4];
  OUTLINE.d = plan.zLines[4];
}
const PLAN_INDEX = {
  vannaya:{x1:0,x2:1,z1:0,z2:1}, tualet:{x1:1,x2:2,z1:0,z2:2},
  kuhnya:{x1:2,x2:3,z1:0,z2:2},  lodzhiya:{x1:3,x2:4,z1:0,z2:5},
  prihozhaya:{x1:0,x2:1,z1:1,z2:4}, zal:{x1:1,x2:3,z1:2,z2:3},
  spalnya:{x1:1,x2:3,z1:3,z2:5},  shkaf:{x1:0,x2:1,z1:4,z2:5}
};

function movePlanLine(kind, i, value){
  const arr = kind === 'x' ? plan.xLines : plan.zLines;
  const prev = arr[i-1], next = arr[i+1];
  const v = Math.min(next - 0.6, Math.max(prev + 0.6, value));
  const oldValue = arr[i];
  arr[i] = +v.toFixed(3);


  state.plan = { xLines:plan.xLines.slice(), zLines:plan.zLines.slice() };
  applyPlan();
  buildStatic();
  drawMinimap();
  syncMinimap();
  applyMaterials();
  renderMaterials();
  renderWallInfo();
  return arr[i];
}

/* ---------- План-редактор (SVG) ---------- */
const PD = { dragging:null, ghost:null };


function drawPlanEditor(){
  const svg = document.getElementById('plan-editor');
  if(!svg) return;
  const S = 42, pad = 14;
  const W = OUTLINE.w, H = OUTLINE.d;
  const X = v => pad + v*S, Z = v => pad + v*S;
  svg.setAttribute('viewBox', '0 0 ' + (W*S + pad*2) + ' ' + (H*S + pad*2));
  svg.dataset.s = S; svg.dataset.pad = pad;

  let html = '';
  ROOM_DEFS.forEach(r => {
    html += '<rect class="pe-room' + (r.id === activeRoom ? ' pe-active' : '') + '" data-room="' + r.id + '" ' +
            'x="' + X(r.x1) + '" y="' + Z(r.z1) + '" width="' + ((r.x2-r.x1)*S) + '" height="' + ((r.z2-r.z1)*S) + '"/>';
    if((r.x2-r.x1)*S > 34 && (r.z2-r.z1)*S > 18){
      html += '<text class="pe-name" x="' + X((r.x1+r.x2)/2) + '" y="' + Z((r.z1+r.z2)/2) + '">' + r.name + '</text>';
    }
  });

  /* тянущиеся линии */
  plan.xLines.forEach((v, i) => {
    if(i === 0 || i === plan.xLines.length - 1) return;
    html += '<line class="pe-line pe-x" data-kind="x" data-i="' + i + '" x1="' + X(v) + '" y1="' + Z(0) + '" x2="' + X(v) + '" y2="' + Z(H) + '"/>';
    html += '<circle class="pe-handle" data-kind="x" data-i="' + i + '" cx="' + X(v) + '" cy="' + Z(H/2) + '" r="6"/>';
  });
  plan.zLines.forEach((v, i) => {
    if(i === 0 || i === plan.zLines.length - 1) return;
    html += '<line class="pe-line pe-z" data-kind="z" data-i="' + i + '" x1="' + X(0) + '" y1="' + Z(v) + '" x2="' + X(W) + '" y2="' + Z(v) + '"/>';
    html += '<circle class="pe-handle" data-kind="z" data-i="' + i + '" cx="' + X(W/2) + '" cy="' + Z(v) + '" r="6"/>';
  });

  svg.innerHTML = html;
}

function svgToPlan(evt){
  const svg = document.getElementById('plan-editor');
  const S = parseFloat(svg.dataset.s), pad = parseFloat(svg.dataset.pad);
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX; pt.y = evt.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return { x:(p.x - pad)/S, z:(p.y - pad)/S };
}

function initPlanEditor(){
  const svg = document.getElementById('plan-editor');
  if(!svg) return;

  svg.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-kind]');
    if(h){
      PD.dragging = { kind:h.dataset.kind, i:parseInt(h.dataset.i, 10), moved:false };
      try{ svg.setPointerCapture(e.pointerId); }catch(err){}
      e.preventDefault();
      return;
    }
    const room = e.target.closest('.pe-room');
    if(room) setActiveRoom(room.dataset.room);
  });

  svg.addEventListener('pointermove', e => {
    if(!PD.dragging) return;
    PD.dragging.moved = true;
    const q = svgToPlan(e);
    movePlanLine(PD.dragging.kind, PD.dragging.i, PD.dragging.kind === 'x' ? q.x : q.z);
    drawPlanEditor();
  });

  svg.addEventListener('pointerup', e => {
    if(PD.dragging){
      renderWallInfo();
      if(PD.dragging.moved){ pushUndo(); saveState(); toast('План обновлён'); }
    }
    PD.dragging = null;
    try{ svg.releasePointerCapture(e.pointerId); }catch(err){}
  });

  svg.addEventListener('pointercancel', () => { PD.dragging = null; });
}

function openWalls(){
  const m = document.getElementById('wall-modal');
  if(!m) return;
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  drawPlanEditor();
  renderWallInfo();
  document.getElementById('wall-close').focus();
}
function closeWalls(){
  const m = document.getElementById('wall-modal');
  if(!m) return;
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
}

function renderWallInfo(){
  const box = document.getElementById('wall-info');
  if(!box) return;
  let html = '';
  ROOM_DEFS.forEach(r => {
    const w = (r.x2 - r.x1).toFixed(2).replace('.', ',');
    const d = (r.z2 - r.z1).toFixed(2).replace('.', ',');
    const a = ((r.x2-r.x1)*(r.z2-r.z1)).toFixed(1).replace('.', ',');
    html += '<div class="wi-row"><span>' + r.name + '</span><span>' + w + ' × ' + d + ' м · ' + a + ' м²</span></div>';
  });
  const total = ROOM_DEFS.reduce((s, r) => s + (r.x2-r.x1)*(r.z2-r.z1), 0);
  html += '<div class="wi-total">Всего: ' + total.toFixed(1).replace('.', ',') + ' м²</div>';
  box.innerHTML = html;
}

/* ---------- Применение материалов ---------- */
function getRoomState(id){
  if(!state.rooms[id]) state.rooms[id] = {};
  return state.rooms[id];
}

function applyMaterials(){
  ROOM_DEFS.forEach(r => {
    const rs = getRoomState(r.id);
    const wallId = rs.wall || r.wall;
    const floorId = rs.floor || r.floorT;
    const ceilId = rs.ceil || r.ceil;

    floorGroup.children.forEach(m => {
      if(m.userData.roomId === r.id){
        m.material.dispose();
        m.material = floorMaterial(floorId);
      }
    });
    ceilGroup.children.forEach(m => {
      if(m.userData.roomId === r.id){
        m.material.dispose();
        m.material = ceilMaterial(ceilId);
      }
    });
    wallGroup.children.forEach(m => {
      if(m.userData.roomId === r.id) m.material = wallMaterial(wallId);
    });
  });
}

/* ---------- Мебель ---------- */
function shade(hex, k){
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return '#' + c.getHexString();
}
function box(w, h, d, color, rough){
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough == null ? 0.82 : rough });
  return new THREE.Mesh(g, m);
}

function buildFurniture(type, colorOverride){
  const def = FURN[type];
  if(!def) return null;
  const grp = new THREE.Group();
  const col = colorOverride || def.color;

  switch(type){
    case 'sofa':
    case 'sofaS': {
      const base = box(def.w, 0.34, def.d, col); base.position.y = 0.17; grp.add(base);
      const back = box(def.w, 0.52, 0.18, col); back.position.set(0, 0.6, -def.d/2 + 0.09); grp.add(back);
      [-1, 1].forEach(sgn => {
        const a = box(0.16, 0.28, def.d, shade(col, 0.92));
        a.position.set(sgn*(def.w/2 - 0.08), 0.48, 0); grp.add(a);
      });
      [-0.22, 0.22].forEach((off, i) => {
        const c = box(def.w/2 - 0.28, 0.12, def.d - 0.3, shade(col, i ? 1.12 : 1.06));
        c.position.set(off*(def.w/2), 0.42, 0.04); grp.add(c);
      });
      break;
    }
    case 'arm': {
      const base = box(def.w, 0.36, def.d, col); base.position.y = 0.18; grp.add(base);
      const back = box(def.w, 0.5, 0.16, col); back.position.set(0, 0.62, -def.d/2 + 0.08); grp.add(back);
      break;
    }
    case 'chair': {
      const seat = box(def.w, 0.05, def.d, col); seat.position.y = 0.45; grp.add(seat);
      const back = box(def.w, 0.42, 0.05, col); back.position.set(0, 0.68, -def.d/2 + 0.025); grp.add(back);
      [-1, 1].forEach(i => [-1, 1].forEach(j => {
        const leg = box(0.04, 0.45, 0.04, shade(col, 0.88));
        leg.position.set(i*def.w/2*0.82, 0.225, j*def.d/2*0.78); grp.add(leg);
      }));
      break;
    }
    case 'table':
    case 'desk': {
      const top = box(def.w, 0.05, def.d, col); top.position.y = def.h; grp.add(top);
      [-1, 1].forEach(i => [-1, 1].forEach(j => {
        const leg = box(0.06, def.h, 0.06, shade(col, 0.85));
        leg.position.set(i*(def.w/2 - 0.06), def.h/2, j*(def.d/2 - 0.06)); grp.add(leg);
      }));
      break;
    }
    case 'bed':
    case 'bedS': {
      const frame = box(def.w, 0.3, def.d, '#8d7a62'); frame.position.y = 0.15; grp.add(frame);
      const mattress = box(def.w - 0.1, 0.2, def.d - 0.1, '#f2eee5'); mattress.position.y = 0.4; grp.add(mattress);
      const head = box(def.w, 0.85, 0.08, '#8d7a62'); head.position.set(0, 0.42, -def.d/2 + 0.04); grp.add(head);
      const blanket = box(def.w - 0.12, 0.06, def.d*0.62, '#dfd7c8'); blanket.position.set(0, 0.52, def.d*0.16); grp.add(blanket);
      [-1, 1].forEach(sgn => {
        const p = box(def.w/2 - 0.14, 0.12, 0.32, '#ffffff');
        p.position.set(sgn*(def.w/4), 0.55, -def.d/2 + 0.26); grp.add(p);
      });
      break;
    }
    case 'kitchen': {
      const body = box(def.w, def.h, def.d, col); body.position.y = def.h/2; grp.add(body);
      const top = box(def.w, 0.04, def.d + 0.03, shade(col, 0.72)); top.position.y = def.h; grp.add(top);
      for(let i=1;i<4;i++){
        const seam = box(0.008, def.h - 0.1, 0.01, 'rgba(0,0,0,0)', 0.9);
        seam.position.set(-def.w/2 + def.w*i/4, def.h/2, def.d/2 + 0.002); grp.add(seam);
      }
      break;
    }
    case 'wardrobe':
    case 'wardrobe3': {
      const body = box(def.w, def.h, def.d, col); body.position.y = def.h/2; grp.add(body);
      const doors = box(def.w - 0.06, def.h - 0.08, 0.02, shade(col, 1.08));
      doors.position.set(0, def.h/2, def.d/2 + 0.01); grp.add(doors);
      break;
    }
    case 'bath': {
      const body = box(def.w, 0.5, def.d, col); body.position.y = 0.25; grp.add(body);
      const inner = box(def.w - 0.2, 0.34, def.d - 0.16, '#eaf0f4');
      inner.position.y = 0.32; grp.add(inner);
      break;
    }
    case 'toilet': {
      const tank = box(def.w, 0.34, 0.18, col); tank.position.set(0, 0.56, -def.d/2 + 0.09); grp.add(tank);
      const bowl = box(def.w, 0.34, def.d - 0.12, col); bowl.position.set(0, 0.19, 0.06); grp.add(bowl);
      break;
    }
    case 'sink': {
      const top = box(def.w, 0.05, def.d, '#f6f6f6'); top.position.y = def.h; grp.add(top);
      const ped = box(0.12, def.h, 0.12, '#e8e8e8'); ped.position.y = def.h/2; grp.add(ped);
      break;
    }
    case 'mirror': {
      const m = box(def.w, def.h, 0.03, '#b7cfdb', 0.08);
      m.material.metalness = 0.75;
      m.position.y = def.h/2; grp.add(m);
      const fr = box(def.w + 0.06, def.h + 0.06, 0.02, '#6d5f4f');
      fr.position.set(0, def.h/2, -0.012); grp.add(fr);
      break;
    }
    case 'tv': {
      const b = box(def.w, def.h, def.d, '#1f2226', 0.35); b.position.y = def.h/2; grp.add(b);
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.11, 0.24, 16),
        new THREE.MeshStandardMaterial({ color:'#a87f62', roughness:0.9 })
      );
      pot.position.y = 0.12; grp.add(pot);
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 14, 12),
        new THREE.MeshStandardMaterial({ color:col, roughness:0.95 })
      );
      bush.position.y = 0.56; bush.scale.set(1, 1.3, 1); grp.add(bush);
      break;
    }
    case 'rug': {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(def.w, 0.012, def.d),
        new THREE.MeshStandardMaterial({ color:col, roughness:1 })
      );
      m.position.y = 0.022; grp.add(m);
      break;
    }
    case 'lamp': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.03, 18), new THREE.MeshStandardMaterial({ color:'#4f4f4f' }));
      base.position.y = 0.015; grp.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 10), new THREE.MeshStandardMaterial({ color:'#585858', metalness:0.5, roughness:0.45 }));
      pole.position.y = 0.7; grp.add(pole);
      const shadeM = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.23, 0.28, 20, 1, true),
        new THREE.MeshStandardMaterial({ color:col, roughness:0.85, side:THREE.DoubleSide })
      );
      shadeM.position.y = 1.42; grp.add(shadeM);
      break;
    }
    case 'art': {
      const frame = box(def.w, def.h, 0.035, '#3a3027'); frame.position.y = 0; grp.add(frame);
      const canvasM = box(def.w - 0.08, def.h - 0.08, 0.012, col); canvasM.position.z = 0.022; grp.add(canvasM);
      break;
    }
    default: {
      const b = box(def.w, def.h, def.d, col);
      b.position.y = def.h/2; grp.add(b);
    }
  }
  return grp;
}

const itemObjects = {};

function ensureItemObject(it){
  if(itemObjects[it.id]) return itemObjects[it.id];
  const obj = buildFurniture(it.type, it.color);
  if(!obj) return null;
  obj.userData.itemId = it.id;
  obj.position.set(it.x, it.y || 0, it.z);
  obj.rotation.y = it.rot || 0;
  itemGroup.add(obj);
  itemObjects[it.id] = obj;
  return obj;
}
function removeItemObject(id){
  const obj = itemObjects[id];
  if(!obj) return;
  itemGroup.remove(obj);
  obj.traverse(n => {
    if(n.geometry) n.geometry.dispose();
    if(n.material) n.material.dispose();
  });
  delete itemObjects[id];
}
function applyItemTransform(it){
  const obj = itemObjects[it.id];
  if(!obj) return;
  obj.position.set(it.x, it.y || 0, it.z);
  obj.rotation.y = it.rot || 0;
}
function findItem(id){ return state.items.find(i => i.id === id); }

/* ---------- Выделение и гизмо ---------- */
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.46, 0.5, 48),
  new THREE.MeshBasicMaterial({ color:0x2f6f4f, side:THREE.DoubleSide, transparent:true, opacity:0.95 })
);
ring.rotation.x = -Math.PI/2;
ring.visible = false;
scene.add(ring);

const gizm = new TransformControls(camera, renderer.domElement);
gizm.setMode('translate');
gizm.showY = false;
gizm.translationSnap = null;
gizm.addEventListener('dragging-changed', e => {
  controls.enabled = !e.value;
  if(!e.value) commitTransform();
});
scene.add(gizm);

function commitTransform(){
  if(selectedId == null) return;
  const it = findItem(selectedId);
  const obj = itemObjects[selectedId];
  if(!it || !obj) return;
  it.x = +obj.position.x.toFixed(3);
  it.y = +Math.max(0, obj.position.y).toFixed(3);
  it.z = +obj.position.z.toFixed(3);
  it.rot = +obj.rotation.y.toFixed(4);
  it.room = (roomUnder(it.x, it.z) || { id:it.room }).id;
  pushUndo();
  saveState();
  renderList();
  renderProps();
}

function selectItem(id){
  if(id != null && !findItem(id)) id = null;
  selectedId = id;
  if(id == null){
    gizm.detach();
    ring.visible = false;
  } else {
    const obj = itemObjects[id];
    if(obj){
      gizm.attach(obj);
      gizm.setMode('translate');
      gizm.showX = true; gizm.showZ = true; gizm.showY = false;
    }
  }
  renderProps();
  renderList();
}

function updateRing(){
  if(selectedId == null){ ring.visible = false; return; }
  const obj = itemObjects[selectedId];
  if(!obj){ ring.visible = false; return; }
  const it = findItem(selectedId);
  const def = FURN[(it || {}).type] || { w:1, d:1 };
  const rad = Math.max(def.w, def.d) * 0.62;
  ring.scale.set(rad, rad, 1);
  ring.position.set(obj.position.x, 0.03, obj.position.z);
  ring.visible = true;
}

/* ---------- Клик по сцене ---------- */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function setRay(clientX, clientY){
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function roomUnder(x, z){
  for(let i=0;i<ROOM_DEFS.length;i++){
    const r = ROOM_DEFS[i];
    if(x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return r;
  }
  return null;
}

function addAt(type, x, z){
  const r = roomUnder(x, z);
  if(!r) return null;
  const def = FURN[type];
  const it = { id: state.nextId++, type, x:+x.toFixed(3), y:0, z:+z.toFixed(3), rot:0, color:def.color, room:r.id };
  state.items.push(it);
  ensureItemObject(it);
  selectItem(it.id);
  setActiveRoom(r.id);
  pushUndo();
  saveState();
  renderList();
  return it;
}

renderer.domElement.addEventListener('pointerdown', e => {
  pointer._down = { x:e.clientX, y:e.clientY, b:e.button };
});
renderer.domElement.addEventListener('pointerup', e => {
  const d = pointer._down;
  pointer._down = null;
  if(!d || d.b !== 0) return;
  if(Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
  if(gizm.dragging) return;

  setRay(e.clientX, e.clientY);

  if(pendingType){
    const fh = raycaster.intersectObjects(floorGroup.children, false);
    if(fh.length){
      const p = fh[0].point;
      addAt(pendingType, p.x, p.z);
    }
    return;
  }

  const ih = raycaster.intersectObjects(itemGroup.children, true);
  if(ih.length){
    let n = ih[0].object;
    while(n && !n.userData.itemId) n = n.parent;
    if(n && n.userData.itemId != null){
      selectItem(n.userData.itemId);
      return;
    }
  }

  const fh = raycaster.intersectObjects(floorGroup.children, false);
  if(fh.length){
    setActiveRoom(fh[0].object.userData.roomId);
    selectItem(null);
    return;
  }

  const wh = wallGroup.visible ? raycaster.intersectObjects(wallGroup.children, false) : [];
  if(wh.length){
    setActiveRoom(wh[0].object.userData.roomId);
    selectItem(null);
  }
});

window.addEventListener('keydown', e => {
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  if(e.key === 'Escape'){
    if(pendingType){ clearPending(); }
    else selectItem(null);
    return;
  }
  if(tag === 'INPUT' || tag === 'SELECT') return;
  if((e.key === 'Delete' || e.key === 'Backspace') && selectedId != null){ e.preventDefault(); deleteSelected(); }
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y'){ e.preventDefault(); doRedo(); }
  if(selectedId != null){
    if(e.key.toLowerCase() === 'r') rotateSelected(Math.PI/2);
    if(e.key.toLowerCase() === 'q') rotateSelected(-Math.PI/2);
  }
});

/* ---------- Операции ---------- */
function deleteSelected(){
  if(selectedId == null) return;
  state.items = state.items.filter(i => i.id !== selectedId);
  removeItemObject(selectedId);
  selectItem(null);
  pushUndo(); saveState(); renderList();
  toast('Удалено');
}
function rotateSelected(delta){
  const it = findItem(selectedId);
  if(!it) return;
  it.rot = +(it.rot + delta).toFixed(4);
  applyItemTransform(it);
  pushUndo(); saveState(); renderProps();
}
function duplicateSelected(){
  const it = findItem(selectedId);
  if(!it) return;
  const c = Object.assign({}, it, { id: state.nextId++, x: it.x + 0.35, z: it.z + 0.35 });
  state.items.push(c);
  ensureItemObject(c);
  selectItem(c.id);
  pushUndo(); saveState(); renderList();
}

/* ---------- Undo ---------- */
function snapshot(){ return JSON.stringify({ rooms:state.rooms, items:state.items, nextId:state.nextId, plan:state.plan || null }); }
function pushUndo(){
  undoStack.push(snapshot());
  if(undoStack.length > 60) undoStack.shift();
  redoStack.length = 0;
}
function restoreSnap(s){
  const d = JSON.parse(s);
  Object.keys(itemObjects).forEach(id => removeItemObject(+id));
  state = { rooms:d.rooms || {}, items:d.items || [], nextId:d.nextId || 1, plan:d.plan || null };
  state.items.forEach(ensureItemObject);
  applyPlan();
  buildStatic();
  drawPlanEditor();
  renderMaterials();
  renderList();
  selectItem(null);
  saveState();
}
function doUndo(){
  if(undoStack.length < 2) return;
  redoStack.push(undoStack.pop());
  restoreSnap(undoStack[undoStack.length - 1]);
}
function doRedo(){
  if(!redoStack.length) return;
  const s = redoStack.pop();
  undoStack.push(s);
  restoreSnap(s);
}

/* ---------- Хранение ---------- */
const KEY = 'hata_karavaevyh_3d_v2';
function saveState(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){}
}
function loadState(){
  let raw = null;
  try{ raw = localStorage.getItem(KEY); }catch(e){}
  if(!raw) return;
  try{
    const d = JSON.parse(raw);
    if(d && Array.isArray(d.items)){
      state = { rooms:d.rooms || {}, items:d.items, nextId:d.nextId || (d.items.length + 1), plan:d.plan || null };
    }
  }catch(e){}
}

function exportJSON(){
  const blob = new Blob([JSON.stringify(state, null, 2)], { type:'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hata-karavaevyh-3d.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 40);
  toast('Файл плана сохранён');
}

function importJSON(file){
  const rd = new FileReader();
  rd.onload = () => {
    try{
      const d = JSON.parse(rd.result);
      if(!d || !Array.isArray(d.items)) throw new Error('bad');
      Object.keys(itemObjects).forEach(id => removeItemObject(+id));
      state = { rooms:d.rooms || {}, items:d.items, nextId:d.nextId || 1, plan:d.plan || null };
      state.items.forEach(ensureItemObject);
      applyPlan();
      applyMaterials();
      renderMaterials();
      renderList();
      selectItem(null);
      pushUndo(); saveState();
      toast('Загружено предметов: ' + state.items.length);
    }catch(e){
      toast('Не удалось прочитать файл');
    }
  };
  rd.readAsText(file);
}

/* ---------- UI ---------- */
let toastT = null;
function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2300);
}

function setActiveRoom(id){
  if(!ROOM_DEFS.some(r => r.id === id)) return;
  activeRoom = id;
  syncMinimap();
  renderMaterials();
}

function catLabel(c){
  return c === 'wall' ? 'Обои' : c === 'floor' ? 'Пол' : 'Потолок';
}
function swatchLabel(p){
  return p.n;
}

function renderMaterials(){
  const box = document.getElementById('materials');
  const cat = document.getElementById('mat-category').value;
  const r = ROOM_DEFS.find(x => x.id === activeRoom);
  if(!box || !r) return;
  const rs = getRoomState(activeRoom);
  const cur = cat === 'wall' ? (rs.wall || r.wall)
            : cat === 'floor' ? (rs.floor || r.floorT)
            : (rs.ceil || r.ceil);
  let html = '<div class="mat-title">' + catLabel(cat) + ' · ' + r.name + '</div><div class="swatches">';
  PALETTES[cat].forEach(p => {
    const bg = p.base || p.v;
    html += '<button class="swatch' + (p.v === cur ? ' active' : '') + '" data-kind="' + cat + '" data-val="' + p.v +
            '" title="' + swatchLabel(p) + '" aria-label="' + swatchLabel(p) + '" style="--sw:' + bg + '"></button>';
  });
  html += '</div>';
  box.innerHTML = html;
}

function renderProps(){
  const box = document.getElementById('props');
  if(!box) return;
  const it = selectedId != null ? findItem(selectedId) : null;
  if(!it){
    box.innerHTML = '<div class="hint">Ничего не выбрано. Кликните по мебели, чтобы настроить её, или выберите комнату на схеме.</div>';
    return;
  }
  const def = FURN[it.type] || { n:it.type };
  const roomName = (ROOM_DEFS.find(r => r.id === it.room) || { name:'—' }).name;
  box.innerHTML =
    '<div class="prop-head">' + def.n + '</div>' +
    '<div class="prop-sub">' + roomName + '</div>' +
    '<div class="prop-actions">' +
      '<button class="tiny" data-rot="-1.5708" title="Повернуть на 90°">⟲ 90°</button>' +
      '<button class="tiny" data-rot="1.5708" title="Повернуть на 90°">⟳ 90°</button>' +
      '<button class="tiny" data-rot="0.2618" title="Повернуть на 15°">⟲ 15°</button>' +
      '<button class="tiny" data-rot="-0.2618" title="Повернуть на 15°">⟳ 15°</button>' +
    '</div>' +
    '<div class="prop-row"><label for="item-color">Цвет</label>' +
      '<input type="color" id="item-color" value="' + it.color + '"></div>' +
    '<div class="prop-row"><label for="item-y">Поднять, м</label>' +
      '<input type="number" id="item-y" step="0.05" min="0" max="2.6" value="' + (+it.y || 0).toFixed(2) + '"></div>' +
    '<div class="prop-actions">' +
      '<button class="tiny" data-dup>Копировать</button>' +
      '<button class="tiny danger" data-del>Удалить</button>' +
    '</div>';
}

function renderList(){
  const box = document.getElementById('list');
  if(!box) return;
  if(!state.items.length){
    box.innerHTML = '<div class="hint">Пока пусто. Выберите тип в палитре и кликните по полу комнаты.</div>';
    return;
  }
  let html = '';
  state.items.slice().reverse().forEach(it => {
    const def = FURN[it.type] || { n:it.type };
    const rn = (ROOM_DEFS.find(r => r.id === it.room) || { name:'—' }).name;
    html += '<button class="list-row' + (it.id === selectedId ? ' sel' : '') + '" data-id="' + it.id + '">' +
            '<span class="ln">' + def.n + '</span><span class="lr">' + rn + '</span></button>';
  });
  box.innerHTML = html;
}

/* мини-схема */
const MM_STEP = 34;
function drawMinimap(){
  const svg = document.getElementById('minimap-svg');
  if(!svg) return;
  const pad = 6;
  const W = OUTLINE.w, H = OUTLINE.d;
  svg.setAttribute('viewBox', '0 0 ' + (W*MM_STEP + pad*2) + ' ' + (H*MM_STEP + pad*2));
  let html = '';
  ROOM_DEFS.forEach(r => {
    const x = pad + r.x1*MM_STEP, y = pad + r.z1*MM_STEP;
    const rw = (r.x2 - r.x1)*MM_STEP, rh = (r.z2 - r.z1)*MM_STEP;
    html += '<g class="mm-room" data-room="' + r.id + '" role="button" tabindex="0" aria-label="Комната ' + r.name + '">' +
            '<rect x="' + x + '" y="' + y + '" width="' + rw + '" height="' + rh + '" rx="2"/>' +
            '<text x="' + (x + rw/2) + '" y="' + (y + rh/2) + '">' + r.name + '</text></g>';
  });
  svg.innerHTML = html;
  syncMinimap();
}
function syncMinimap(){
  const svg = document.getElementById('minimap-svg');
  if(!svg) return;
  svg.querySelectorAll('g[data-room]').forEach(g => {
    g.classList.toggle('mm-active', g.getAttribute('data-room') === activeRoom);
  });
}

function clearPending(){
  pendingType = null;
  document.querySelectorAll('.pal-btn').forEach(b => b.classList.remove('on'));
  const p = document.getElementById('palette');
  if(p) p.classList.remove('placing');
  const h = document.getElementById('pal-hint');
  if(h) h.textContent = 'Выберите тип, затем кликните по полу комнаты. Esc — отмена.';
}

function pickType(type){
  pendingType = type;
  document.querySelectorAll('.pal-btn').forEach(b => b.classList.toggle('on', b.dataset.type === type));
  const p = document.getElementById('palette');
  if(p) p.classList.add('placing');
  const h = document.getElementById('pal-hint');
  if(h) h.textContent = 'Кликните по полу: ' + (FURN[type] || { n:type }).n;
}

/* стены/потолок */
let wallMode = 'full';
function applyWallMode(){
  const k = wallMode === 'full' ? 1 : wallMode === 'half' ? 0.45 : 0;
  wallGroup.scale.y = k;
  extGroup.scale.y = k;
  wallGroup.visible = k > 0;
  extGroup.visible = k > 0;
}
function applyCeiling(){
  ceilGroup.visible = document.getElementById('ceil-check').checked;
}

function updateGlass(){
  glassMat.color.set(glassTint);
  glassMat.opacity = glassOpacity;
  glassMat.needsUpdate = true;
}

/* камеры */
function viewPerspective(){
  camera.position.set(14.5, 11.5, 15.5);
  controls.target.set(4.7, 0.4, 4.6);
  controls.update();
}
function viewTop(){
  camera.position.set(4.7, 20, 4.6);
  controls.target.set(4.7, 0, 4.55);
  controls.update();
}

/* ---------- Инициализация ---------- */
function bindUI(){
  const pal = document.getElementById('palette-buttons');
  Object.keys(FURN).forEach(k => {
    const b = document.createElement('button');
    b.className = 'pal-btn';
    b.dataset.type = k;
    b.title = FURN[k].n;
    b.innerHTML = '<span class="pal-ico" style="background:' + FURN[k].color + '"></span><span>' + FURN[k].n + '</span>';
    b.addEventListener('click', () => pickType(k));
    pal.appendChild(b);
  });

  document.getElementById('mat-category').addEventListener('change', renderMaterials);
  document.getElementById('materials').addEventListener('click', e => {
    const b = e.target.closest('.swatch');
    if(!b) return;
    const rs = getRoomState(activeRoom);
    rs[b.dataset.kind] = b.dataset.val;
    applyMaterials();
    renderMaterials();
    pushUndo(); saveState();
    const r = ROOM_DEFS.find(x => x.id === activeRoom);
    toast(catLabel(b.dataset.kind) + ' · ' + r.name);
  });

  document.getElementById('props').addEventListener('click', e => {
    const b = e.target.closest('button');
    if(!b || selectedId == null) return;
    if(b.dataset.rot) rotateSelected(parseFloat(b.dataset.rot));
    else if(b.hasAttribute('data-del')) deleteSelected();
    else if(b.hasAttribute('data-dup')) duplicateSelected();
  });
  document.getElementById('props').addEventListener('change', e => {
    if(selectedId == null) return;
    const it = findItem(selectedId);
    if(!it) return;
    if(e.target.id === 'item-color'){
      it.color = e.target.value;
      removeItemObject(it.id);
      ensureItemObject(it);
      selectItem(it.id);
      pushUndo(); saveState();
    }
    if(e.target.id === 'item-y'){
      it.y = Math.max(0, parseFloat(e.target.value) || 0);
      applyItemTransform(it);
      pushUndo(); saveState();
    }
  });

  document.getElementById('list').addEventListener('click', e => {
    const b = e.target.closest('.list-row');
    if(!b) return;
    selectItem(parseInt(b.dataset.id, 10));
    const it = findItem(selectedId);
    if(it) setActiveRoom(it.room);
  });

  const svg = document.getElementById('minimap-svg');
  svg.addEventListener('click', e => {
    const g = e.target.closest('g[data-room]');
    if(g) setActiveRoom(g.getAttribute('data-room'));
  });
  svg.addEventListener('keydown', e => {
    const g = e.target.closest('g[data-room]');
    if(g && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); setActiveRoom(g.getAttribute('data-room')); }
  });

  document.getElementById('btn-walls').addEventListener('click', openWalls);
  document.getElementById('wall-close').addEventListener('click', closeWalls);
  document.getElementById('wall-modal').addEventListener('click', e => {
    if(e.target.id === 'wall-modal') closeWalls();
  });
  document.getElementById('wall-reset').addEventListener('click', () => {
    state.plan = JSON.parse(JSON.stringify(DEFAULT_PLAN));
    applyPlan(); buildStatic(); drawPlanEditor(); drawMinimap(); syncMinimap();
    renderMaterials();
    pushUndo(); saveState();
    toast('План возвращён к исходному');
  });
  document.getElementById('view-persp').addEventListener('click', viewPerspective);
  document.getElementById('view-top').addEventListener('click', viewTop);
  document.getElementById('btn-undo').addEventListener('click', doUndo);
  document.getElementById('btn-redo').addEventListener('click', doRedo);
  document.getElementById('btn-export').addEventListener('click', exportJSON);
  document.getElementById('btn-import').addEventListener('click', () => {
    const inp = document.getElementById('file-inp');
    inp.value = '';
    inp.click();
  });
  document.getElementById('file-inp').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if(f) importJSON(f);
  });
  document.getElementById('btn-reset').addEventListener('click', () => {
    if(!confirm('Удалить всю мебель и вернуть исходные материалы?')) return;
    Object.keys(itemObjects).forEach(id => removeItemObject(+id));
    state = DEFAULT_STATE();
    pushUndo(); saveState(); applyMaterials(); renderMaterials(); renderList(); selectItem(null);
    toast('Пустая квартира');
  });

  document.getElementById('wall-mode').addEventListener('change', e => {
    wallMode = e.target.value;
    applyWallMode();
  });
  document.getElementById('ceil-check').addEventListener('change', applyCeiling);

  const go = document.getElementById('glass-opacity');
  if(go){
    go.value = String(Math.round(glassOpacity * 100));
    go.addEventListener('input', () => {
      glassOpacity = Math.max(0.08, Math.min(0.92, parseInt(go.value, 10)/100));
      updateGlass();
    });
  }
  document.querySelectorAll('.glass-tint').forEach(b => {
    b.addEventListener('click', () => {
      glassTint = b.dataset.tint;
      document.querySelectorAll('.glass-tint').forEach(x => x.classList.toggle('active', x === b));
      updateGlass();
    });
  });

  const snapCb = document.getElementById('snap-check');
  if(snapCb) snapCb.addEventListener('change', () => {
    gizm.translationSnap = snapCb.checked ? 0.1 : null;
  });
}

function animate(){
  requestAnimationFrame(animate);
  controls.update();
  updateRing();
  renderer.render(scene, camera);
}

/* стартовая расстановка, чтобы было от чего отталкиваться */
const STARTER = [
  ['closet',    0.42, 4.35, Math.PI/2],
  ['sofa',      5.60, 4.90, 0],
  ['rug',       5.60, 3.90, 0],
  ['tv',        2.62, 3.90, Math.PI/2],
  ['table',     4.20, 3.60, 0],
  ['chair',     4.20, 2.85, Math.PI],
  ['lamp',      6.60, 4.95, 0],
  ['kitchen',   5.30, 0.45, 0],
  ['fridge',    3.95, 0.45, 0],
  ['bed',       5.60, 6.40, Math.PI],
  ['wardrobe',  2.80, 6.95, Math.PI],
  ['bath',      1.10, 0.80, 0],
  ['toilet',    3.00, 0.60, 0],
  ['plant',     7.70, 7.00, 0]
];
function seedStarter(){
  STARTER.forEach(([type, x, z, rot]) => {
    const r = roomUnder(x, z);
    if(!r) return;
    state.items.push({
      id: state.nextId++, type, x, y:0, z, rot,
      color: FURN[type].color, room: r.id
    });
  });
}

function boot(){
  resize();
  loadState();
  if(!state.items.length && !Object.keys(state.rooms).length) seedStarter();
  applyPlan();
  buildStatic();
  bindUI();
  initPlanEditor();
  drawMinimap();
  drawPlanEditor();
  state.items.forEach(ensureItemObject);
  renderMaterials();
  renderList();
  selectItem(null);
  pushUndo();
  applyWallMode();
  applyCeiling();
  updateGlass();
  viewPerspective();
  animate();
}

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

/* отладочный доступ */
window.__app = {
  get state(){ return state; },
  get activeRoomId(){ return activeRoom; },
  addAt, selectItem, setActiveRoom, applyMaterials, saveState, doUndo, viewTop, viewPerspective
};

