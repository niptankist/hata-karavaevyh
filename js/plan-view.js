// ===== Общая отрисовка плана (используется index.html и edit.html) =====
// Система координат: метры, X вправо, Y вниз (как на экране).

function edgeGeom(room, side) {
  switch (side) {
    case 'top':    return { x1: room.x,         y1: room.y,         x2: room.x + room.w, y2: room.y,         len: room.w };
    case 'bottom': return { x1: room.x,         y1: room.y + room.h, x2: room.x + room.w, y2: room.y + room.h, len: room.w };
    case 'left':   return { x1: room.x,         y1: room.y,         x2: room.x,          y2: room.y + room.h, len: room.h };
    case 'right':  return { x1: room.x + room.w, y1: room.y,         x2: room.x + room.w, y2: room.y + room.h, len: room.h };
  }
}

// Центр открытия (двери/окна) в мировых координатах
function openingCenter(room, side, off, ow) {
  const e = edgeGeom(room, side);
  const t = Math.min(Math.max(off, 0), Math.max(e.len - ow, 0)) + ow / 2;
  return { x: e.x1 + (e.x2 - e.x1) * (t / e.len), y: e.y1 + (e.y2 - e.y1) * (t / e.len) };
}

function openingAngle(side) {
  return { top: 0, bottom: 0, left: Math.PI / 2, right: Math.PI / 2 }[side];
}

function w2s(view, x, y) { return [view.ox + x * view.scale, view.oy + y * view.scale]; }
function s2w(view, sx, sy) { return [(sx - view.ox) / view.scale, (sy - view.oy) / view.scale]; }

function fmtArea(v) { return v.toFixed(1).replace('.', ','); }

// Главный отрисовщик плана
function drawPlan(ctx, plan, view, opts) {
  opts = opts || {};
  const s = view.scale, t = Math.max(2, plan.wallT * s);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = '#eef1f4';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // полы комнат
  for (const r of plan.rooms) {
    const [x, y] = w2s(view, r.x, r.y);
    ctx.fillStyle = r.color || '#f0ead9';
    ctx.fillRect(x, y, r.w * s, r.h * s);
  }

  // стены
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = t;
  for (const r of plan.rooms) {
    const [x, y] = w2s(view, r.x, r.y);
    ctx.strokeRect(x, y, r.w * s, r.h * s);
  }

  // двери
  for (const d of plan.doors) {
    const r = roomById(plan, d.room); if (!r) continue;
    const c = openingCenter(r, d.side, d.off, d.w);
    const [cx, cy] = w2s(view, c.x, c.y);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(openingAngle(d.side));
    ctx.fillStyle = '#8a5a2b';
    const dw = Math.max(4, d.w * s), dh = Math.max(6, t + 4);
    ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  // окна
  for (const wnd of plan.windows) {
    const r = roomById(plan, wnd.room); if (!r) continue;
    const c = openingCenter(r, wnd.side, wnd.off, wnd.w);
    const [cx, cy] = w2s(view, c.x, c.y);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(openingAngle(wnd.side));
    ctx.strokeStyle = '#3f78c9';
    ctx.lineWidth = Math.max(3, t);
    const dw = Math.max(4, wnd.w * s);
    ctx.beginPath(); ctx.moveTo(-dw / 2, 0); ctx.lineTo(dw / 2, 0); ctx.stroke();
    ctx.restore();
  }

  // подписи
  if (opts.showLabels !== false) {
    for (const r of plan.rooms) {
      const [x, y] = w2s(view, r.x, r.y);
      ctx.fillStyle = '#333';
      ctx.textAlign = 'center';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(r.name, x + r.w * s / 2, y + r.h * s / 2);
      ctx.font = '12px sans-serif';
      ctx.fillText(fmtArea(r.w * r.h) + ' м²', x + r.w * s / 2, y + r.h * s / 2 + 16);
    }
  }

  // рамка выделенной комнаты
  if (opts.selectedId) {
    const r = roomById(plan, opts.selectedId);
    if (r) {
      const [x, y] = w2s(view, r.x, r.y);
      ctx.strokeStyle = '#e0552f';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x - 3, y - 3, r.w * s + 6, r.h * s + 6);
      ctx.setLineDash([]);
    }
  }
}

// Поиск двери рядом с точкой (для клика на плане)
function doorAt(plan, wx, wy, tolM) {
  for (const d of plan.doors) {
    const r = roomById(plan, d.room); if (!r) continue;
    const c = openingCenter(r, d.side, d.off, d.w);
    if (Math.hypot(wx - c.x, wy - c.y) <= Math.max(tolM, d.w / 2)) return d;
  }
  return null;
}
