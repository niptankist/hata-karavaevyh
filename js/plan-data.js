// ===== Данные планировки =====
// Все размеры в метрах. Это единственный источник правды по геометрии.
// План можно редактировать визуально на странице edit.html: изменения
// сохраняются в браузере (localStorage) и сразу применяются на всём сайте.

const DEFAULT_PLAN = {
  height: 2.7,   // высота потолка, м
  wallT: 0.2,    // толщина стен, м
  rooms: [
    { id:'spalnya',    name:'Спальня',         x:0,   y:2.4, w:3.2, h:4.5, color:'#f7e8c8' },
    { id:'kstolovaya', name:'Кухня-столовая',  x:3.2, y:0,   w:3.4, h:3.8, color:'#fdeada' },
    { id:'zal',        name:'Зал',             x:3.2, y:3.8, w:3.4, h:4.2, color:'#e9f1dc' },
    { id:'sanuzel',    name:'Санузел',         x:6.6, y:0,   w:1.8, h:1.5, color:'#dfeaf6' },
    { id:'vannaya',    name:'Ванная',          x:6.6, y:1.5, w:1.8, h:0.7, color:'#dfeaf6' },
    { id:'kuhnya',     name:'Кухня',           x:6.6, y:2.2, w:2.6, h:2.9, color:'#fdeada' },
    { id:'prihozhaya', name:'Прихожая',        x:4.2, y:8.0, w:5.0, h:0.9, color:'#efe4d4' }
  ],
  doors: [
    { room:'prihozhaya', side:'top',    off:1.5, w:0.9, to:'zal' },
    { room:'zal',        side:'right',  off:0.4, w:0.8, to:'kuhnya' },
    { room:'spalnya',    side:'right',  off:0.6, w:0.8, to:'zal' },
    { room:'sanuzel',    side:'left',   off:0.3, w:0.7, to:'kstolovaya' },
    { room:'vannaya',    side:'left',   off:0.2, w:0.7, to:'kstolovaya' },
    { room:'kuhnya',     side:'left',   off:0.4, w:0.8, to:'zal' },
    { room:'prihozhaya', side:'bottom', off:1.0, w:1.0, to:null }
  ],
  windows: [
    { room:'spalnya',    side:'left',   off:1.0, w:1.5 },
    { room:'kstolovaya', side:'top',    off:0.9, w:1.6 },
    { room:'sanuzel',    side:'top',    off:0.4, w:0.6 },
    { room:'kuhnya',     side:'right',  off:0.8, w:1.2 },
    { room:'zal',        side:'bottom', off:0.3, w:1.4 }
  ]
};

function loadPlan() {
  try {
    const raw = localStorage.getItem('hata_plan');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_PLAN));
}
function savePlanStorage(p) { localStorage.setItem('hata_plan', JSON.stringify(p)); }
function resetPlanStorage() { localStorage.removeItem('hata_plan'); }
function roomById(p, id) { return p.rooms.find(r => r.id === id) || null; }
