// ===== Редактор плана =====
// Тяните комнаты мышью, растягивайте за углы, добавляйте и перетаскивайте
// двери и окна. Всё сохраняется в браузере и сразу применяется на сайте.

(function () {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const panel = document.getElementById('panel');

  let plan = loadPlan();
  const view = { scale: 70, ox: 50, oy: 50 };
  let tool = null;         // 'room' | 'door' | 'window' | null
  let sel = null;          // {type:'room'|'door'|'window', obj}
  let drag = null;         // текущее перетаскивание
  const PALETTE = ['#f7e8c8', '#e9f1dc', '#fdeada', '#dfeaf6', '#efe4d4', '#f6d9dd', '#dcefe8'];

  const sn = v => Math.round(v * 20) / 20; // сетка 5 см

  function fit() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    draw();
  }

  function clampAll() {
    // держим двери/окна в пределах своих стен
    const all = plan.doors.concat(plan.windows);
    for (const o of all) {
      const r = roomById(plan, o.room); if (!r) continue;
      const len = edgeGeom(r, o.side).len;
      o.off = Math.min(Math.max(o.off, 0), Math.max(len - o.w, 0));
    }
  }

  function draw() {
    drawPlan(ctx, plan, view, { selectedId: sel && sel.type === 'room' ? sel.obj.id : null });
    if (sel && sel.type === 'room') drawHandles(sel.obj);
    if (sel && (sel.type === 'door' || sel.type === 'window')) highlightOpening(sel.obj);
  }

  function drawHandles(r) {
    const pts = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e0552f'; ctx.lineWidth = 2;
    for (const [x, y] of pts) {
      const [sx, sy] = w2s(view, x, y);
      ctx.beginPath(); ctx.rect(sx - 5, sy - 5, 10, 10); ctx.fill(); ctx.stroke();
    }
  }

  function highlightOpening(o) {
    const r = roomById(plan, o.room); if (!r) return;
    const c = openingCenter(r, o.side, o.off, o.w);
    const [cx, cy] = w2s(view, c.x, c.y);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(openingAngle(o.side));
    ctx.strokeStyle = '#e0552f'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.strokeRect(-o.w * view.scale / 2 - 6, -plan.wallT * view.scale / 2 - 6,
                   o.w * view.scale + 12, plan.wallT * view.scale + 12);
    ctx.restore(); ctx.setLineDash([]);
  }

  function toWorld(e) {
    const rect = canvas.getBoundingClientRect();
    return s2w(view, e.clientX - rect.left, e.clientY - rect.top);
  }

  function roomAt(wx, wy) {
    for (let i = plan.rooms.length - 1; i >= 0; i--) {
      const r = plan.rooms[i];
      if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) return r;
    }
    return null;
  }

  function openingAt(wx, wy) {
    const tol = 0.4;
    for (const d of plan.doors) {
      const r = roomById(plan, d.room); if (!r) continue;
      const c = openingCenter(r, d.side, d.off, d.w);
      if (Math.hypot(wx - c.x, wy - c.y) <= Math.max(tol, d.w / 2)) return { type: 'door', obj: d };
    }
    for (const w of plan.windows) {
      const r = roomById(plan, w.room); if (!r) continue;
      const c = openingCenter(r, w.side, w.off, w.w);
      if (Math.hypot(wx - c.x, wy - c.y) <= Math.max(tol, w.w / 2)) return { type: 'window', obj: w };
    }
    return null;
  }

  function handleAt(r, wx, wy) {
    const pts = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(wx - pts[i][0]) * view.scale < 9 && Math.abs(wy - pts[i][1]) * view.scale < 9) return i;
    }
    return null;
  }

  function pickEdge(wx, wy) {
    let best = null;
    for (const r of plan.rooms) {
      for (const side of ['top', 'bottom', 'left', 'right']) {
        const g = edgeGeom(r, side);
        const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
        let t = ((wx - g.x1) * dx + (wy - g.y1) * dy) / (dx * dx + dy * dy);
        t = Math.min(1, Math.max(0, t));
        const px = g.x1 + dx * t, py = g.y1 + dy * t;
        const dist = Math.hypot(wx - px, wy - py);
        if (dist < 0.3 && (!best || dist < best.dist)) best = { room: r, side, dist, off: t * g.len };
      }
    }
    return best;
  }

  function select(s) { sel = s; draw(); renderPanel(); }

  // ---------- мышь ----------
  canvas.addEventListener('pointerdown', e => {
    const [wx, wy] = toWorld(e);

    if (tool === 'room') {
      const r = { id: 'r' + Date.now(), name: 'Новая комната', x: sn(wx - 1), y: sn(wy - 1), w: 2, h: 2,
                  color: PALETTE[plan.rooms.length % PALETTE.length] };
      plan.rooms.push(r);
      setTool(null); select({ type: 'room', obj: r });
      savePlanStorage(plan);
      return;
    }
    if (tool === 'door' || tool === 'window') {
      const hit = pickEdge(wx, wy);
      if (hit) {
        const obj = tool === 'door'
          ? { room: hit.room.id, side: hit.side, off: sn(Math.max(0, hit.off - 0.45)), w: 0.9, to: null }
          : { room: hit.room.id, side: hit.side, off: sn(Math.max(0, hit.off - 0.6)), w: 1.2 };
        (tool === 'door' ? plan.doors : plan.windows).push(obj);
        setTool(null); select({ type: tool, obj });
        savePlanStorage(plan);
      }
      return;
    }

    // ручки выделенной комнаты
    if (sel && sel.type === 'room') {
      const h = handleAt(sel.obj, wx, wy);
      if (h !== null) {
        drag = { kind: 'resize', corner: h, orig: Object.assign({}, sel.obj) };
        return;
      }
    }
    // двери и окна
    const op = openingAt(wx, wy);
    if (op) { select(op); drag = { kind: 'opening', obj: op.obj }; return; }
    // комнаты
    const r = roomAt(wx, wy);
    if (r) { select({ type: 'room', obj: r }); drag = { kind: 'move', dx: wx - r.x, dy: wy - r.y }; return; }
    // пустое место — панорама
    select(null);
    drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: view.ox, oy: view.oy };
  });

  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const [wx, wy] = toWorld(e);
    if (drag.kind === 'pan') {
      view.ox = drag.ox + (e.clientX - drag.sx);
      view.oy = drag.oy + (e.clientY - drag.sy);
    } else if (drag.kind === 'move') {
      sel.obj.x = sn(wx - drag.dx);
      sel.obj.y = sn(wy - drag.dy);
    } else if (drag.kind === 'resize') {
      const o0 = drag.orig, o = sel.obj, c = drag.corner;
      let x1 = o0.x, x2 = o0.x + o0.w, y1 = o0.y, y2 = o0.y + o0.h;
      if (c & 1) x2 = Math.max(x1 + 0.5, sn(wx)); else x1 = Math.min(x2 - 0.5, sn(wx));
      if (c & 2) y2 = Math.max(y1 + 0.5, sn(wy)); else y1 = Math.min(y2 - 0.5, sn(wy));
      o.x = x1; o.y = y1; o.w = sn(x2 - x1); o.h = sn(y2 - y1);
      clampAll(); refreshPanelNumbers();
    } else if (drag.kind === 'opening') {
      const r = roomById(plan, drag.obj.room); if (!r) return;
      const g = edgeGeom(r, drag.obj.side);
      const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
      let t = ((wx - g.x1) * dx + (wy - g.y1) * dy) / (dx * dx + dy * dy);
      t = Math.min(1, Math.max(0, t));
      drag.obj.off = sn(Math.min(Math.max(t * g.len - drag.obj.w / 2, 0), Math.max(g.len - drag.obj.w, 0)));
      refreshPanelNumbers();
    }
    draw();
  });

  canvas.addEventListener('pointerup', () => {
    if (drag && drag.kind !== 'pan') savePlanStorage(plan);
    drag = null;
  });

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const [wx, wy] = s2w(view, mx, my);
    const k = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    view.scale = Math.min(300, Math.max(15, view.scale * k));
    view.ox = mx - wx * view.scale;
    view.oy = my - wy * view.scale;
    draw();
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) deleteSelected();
  });

  // ---------- панель свойств ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  const SIDE_NAMES = { top: 'верхняя', bottom: 'нижняя', left: 'левая', right: 'правая' };

  function refreshPanelNumbers() {
    if (!sel) return;
    const o = sel.obj;
    const set = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; };
    if (sel.type === 'room') {
      set('pX', o.x); set('pY', o.y); set('pW', o.w); set('pH', o.h);
      const a = document.getElementById('pArea'); if (a) a.textContent = fmtArea(o.w * o.h) + ' м²';
    } else {
      set('pOff', o.off); set('pWd', o.w);
    }
  }

  function bindNum(id, fn) {
    const el = document.getElementById(id); if (!el) return;
    el.addEventListener('input', () => {
      const v = parseFloat(el.value);
      if (!isNaN(v)) { fn(v); clampAll(); draw(); savePlanStorage(plan); }
    });
  }
  function bindSel(id, fn) {
    const el = document.getElementById(id); if (!el) return;
    el.addEventListener('change', () => { fn(el.value); clampAll(); draw(); savePlanStorage(plan); });
  }

  function renderPanel() {
    if (!sel) {
      panel.innerHTML = '<p class="empty">Ничего не выбрано.<br><br>Кликните по комнате, двери или окну — появятся их настройки. Или возьмите инструмент «+ Комната», «+ Дверь», «+ Окно» и кликните на плане.</p>';
      return;
    }
    const o = sel.obj;
    if (sel.type === 'room') {
      panel.innerHTML =
        '<h3>Комната</h3>' +
        '<label>Название</label><input id="pName" value="' + esc(o.name) + '">' +
        '<div class="row"><div><label>X, м</label><input id="pX" type="number" step="0.1" value="' + o.x + '"></div>' +
        '<div><label>Y, м</label><input id="pY" type="number" step="0.1" value="' + o.y + '"></div></div>' +
        '<div class="row"><div><label>Ширина, м</label><input id="pW" type="number" step="0.1" min="0.5" value="' + o.w + '"></div>' +
        '<div><label>Глубина, м</label><input id="pH" type="number" step="0.1" min="0.5" value="' + o.h + '"></div></div>' +
        '<label>Цвет пола</label><input id="pColor" type="color" value="' + (o.color || '#f0ead9') + '">' +
        '<p class="empty">Площадь: <b id="pArea">' + fmtArea(o.w * o.h) + ' м²</b></p>';
      bind('pName', v => { o.name = v; draw(); });
      bindNum('pX', v => o.x = sn(v));
      bindNum('pY', v => o.y = sn(v));
      bindNum('pW', v => o.w = Math.max(0.5, sn(v)));
      bindNum('pH', v => o.h = Math.max(0.5, sn(v)));
      bind('pColor', v => { o.color = v; draw(); });
    } else if (sel.type === 'door') {
      panel.innerHTML =
        '<h3>Дверь</h3>' +
        '<label>В комнате</label><select id="pRoom">' + plan.rooms.map(r =>
          '<option value="' + r.id + '"' + (r.id === o.room ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select>' +
        '<label>Сторона</label><select id="pSide">' + ['top', 'bottom', 'left', 'right'].map(s =>
          '<option value="' + s + '"' + (s === o.side ? ' selected' : '') + '>' + SIDE_NAMES[s] + '</option>').join('') + '</select>' +
        '<div class="row"><div><label>Отступ, м</label><input id="pOff" type="number" step="0.1" min="0" value="' + o.off + '"></div>' +
        '<div><label>Ширина, м</label><input id="pWd" type="number" step="0.05" min="0.4" value="' + o.w + '"></div></div>' +
        '<label>Ведёт в</label><select id="pTo"><option value="">— улица / вход —</option>' + plan.rooms.filter(r => r.id !== o.room).map(r =>
          '<option value="' + r.id + '"' + (r.id === o.to ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select>' +
        '<p class="empty">Тяните дверь мышью вдоль стены, чтобы передвинуть.</p>';
      bindSel('pRoom', v => o.room = v);
      bindSel('pSide', v => o.side = v);
      bindNum('pOff', v => o.off = Math.max(0, sn(v)));
      bindNum('pWd', v => o.w = Math.max(0.4, v));
      bindSel('pTo', v => o.to = v || null);
    } else {
      panel.innerHTML =
        '<h3>Окно</h3>' +
        '<label>В комнате</label><select id="pRoom">' + plan.rooms.map(r =>
          '<option value="' + r.id + '"' + (r.id === o.room ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select>' +
        '<label>Сторона</label><select id="pSide">' + ['top', 'bottom', 'left', 'right'].map(s =>
          '<option value="' + s + '"' + (s === o.side ? ' selected' : '') + '>' + SIDE_NAMES[s] + '</option>').join('') + '</select>' +
        '<div class="row"><div><label>Отступ, м</label><input id="pOff" type="number" step="0.1" min="0" value="' + o.off + '"></div>' +
        '<div><label>Ширина, м</label><input id="pWd" type="number" step="0.05" min="0.4" value="' + o.w + '"></div></div>' +
        '<p class="empty">Тяните окно мышью вдоль стены, чтобы передвинуть.</p>';
      bindSel('pRoom', v => o.room = v);
      bindSel('pSide', v => o.side = v);
      bindNum('pOff', v => o.off = Math.max(0, sn(v)));
      bindNum('pWd', v => o.w = Math.max(0.4, v));
    }
  }
  function bind(id, fn) {
    const el = document.getElementById(id); if (!el) return;
    el.addEventListener('input', () => { fn(el.value); savePlanStorage(plan); });
  }

  // ---------- кнопки ----------
  function setTool(t) {
    tool = (tool === t) ? null : t;
    document.getElementById('btnRoom').classList.toggle('active', tool === 'room');
    document.getElementById('btnDoor').classList.toggle('active', tool === 'door');
    document.getElementById('btnWindow').classList.toggle('active', tool === 'window');
    canvas.style.cursor = tool ? 'crosshair' : 'default';
  }
  document.getElementById('btnRoom').onclick = () => setTool('room');
  document.getElementById('btnDoor').onclick = () => setTool('door');
  document.getElementById('btnWindow').onclick = () => setTool('window');

  function deleteSelected() {
    if (!sel) return;
    if (sel.type === 'room') {
      plan.rooms = plan.rooms.filter(r => r !== sel.obj);
      plan.doors = plan.doors.filter(d => d.room !== sel.obj.id);
      plan.windows = plan.windows.filter(w => w.room !== sel.obj.id);
    } else if (sel.type === 'door') plan.doors = plan.doors.filter(d => d !== sel.obj);
    else plan.windows = plan.windows.filter(w => w !== sel.obj);
    select(null);
    savePlanStorage(plan);
  }
  document.getElementById('btnDelete').onclick = deleteSelected;

  document.getElementById('btnSave').onclick = () => { savePlanStorage(plan); flash('Сохранено'); };
  document.getElementById('btnReset').onclick = () => {
    if (!confirm('Вернуть исходный план? Ваши изменения будут стёрты.')) return;
    resetPlanStorage();
    plan = loadPlan();
    select(null); draw();
  };

  document.getElementById('btnExport').onclick = () => {
    const data = JSON.stringify(plan, null, 1);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'plan.json';
    a.click();
    document.getElementById('ioText').value = data;
    document.getElementById('ioModal').hidden = false;
  };
  document.getElementById('btnImport').onclick = () => {
    document.getElementById('ioText').value = '';
    document.getElementById('ioModal').hidden = false;
  };
  document.getElementById('ioApply').onclick = () => {
    try {
      const p = JSON.parse(document.getElementById('ioText').value);
      if (!p.rooms || !Array.isArray(p.rooms)) throw new Error('нет rooms');
      plan = p;
      savePlanStorage(plan);
      select(null); draw();
      document.getElementById('ioModal').hidden = true;
    } catch (e) { alert('Не удалось прочитать JSON: ' + e.message); }
  };
  document.getElementById('ioClose').onclick = () => { document.getElementById('ioModal').hidden = true; };

  function flash(text) {
    const b = document.getElementById('btnSave');
    const old = b.textContent;
    b.textContent = text;
    setTimeout(() => b.textContent = old, 900);
  }

  addEventListener('resize', fit);
  fit();
  renderPanel();
})();
