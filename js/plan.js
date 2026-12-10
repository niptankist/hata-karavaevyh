// ============================================================
// ЕДИНЫЙ ИСТОЧНИК ПРАВДЫ по геометрии квартиры.
// Все размеры в МЕТРАХ.
// 2D: начало отсчёта — левый ВЕРХНИЙ угол, X — вправо, Y — вниз.
// В 3D ось Y плана превращается в глубину Z.
// ВАЖНО: все числа примерные (каркас). Реальные обмеры
// подставьте здесь — и весь сайт (план + 3D) обновится сам.
// Прихожая на плане справа снизу срезана наклонной стеной —
// в каркасе она упрощена до прямоугольника.
// ============================================================

const HOUSE = { w: 9.6, h: 6.6, wall: 0.12, wallHeight: 2.7 };

const ROOM_DEFS = {
  room144: {
    name: 'Комната 14,4 м²',
    x: 0, y: 1.3, w: 3.2, h: 4.5,
    page: 'room144.html',
    doors: [
      { wall: 'S', pos: 1.6, width: 0.9, to: 'hallway' },
      { wall: 'E', pos: 1.2, width: 0.9, to: 'zal' }
    ],
    windows: [
      { wall: 'W', pos: 2.2, width: 1.5, sill: 0.9, height: 1.4 }
    ]
  },
  room127: {
    name: 'Спальня 12,7 м²',
    x: 3.2, y: 0, w: 3.85, h: 3.3,
    page: 'room127.html',
    doors: [
      { wall: 'S', pos: 3.0, width: 0.9, to: 'zal' }
    ],
    windows: [
      { wall: 'N', pos: 1.9, width: 1.6, sill: 0.9, height: 1.4 }
    ]
  },
  zal: {
    name: 'Зал 15,0 м²',
    x: 3.2, y: 3.3, w: 3.85, h: 2.5,
    page: 'zal.html',
    doors: [
      { wall: 'S', pos: 1.9, width: 0.9, to: 'hallway' },
      { wall: 'E', pos: 1.2, width: 0.9, to: 'kitchen' },
      { wall: 'W', pos: 1.2, width: 0.9, to: 'room144' }
    ],
    windows: [] // пока пусто — уточните по плану, где окно у зала
  },
  bath: {
    name: 'Ванная 2,6 м²',
    x: 7.05, y: 0, w: 2.55, h: 1.02,
    page: 'bath.html',
    doors: [
      { wall: 'S', pos: 0.6, width: 0.7, to: 'gard' }
    ],
    windows: []
  },
  gard: {
    name: 'Гардероб 1,3 м²',
    x: 7.05, y: 1.02, w: 2.55, h: 1.0,
    page: 'gard.html',
    doors: [
      { wall: 'N', pos: 0.6, width: 0.7, to: 'bath' },
      { wall: 'S', pos: 1.2, width: 0.7, to: 'kitchen' }
    ],
    windows: []
  },
  kitchen: {
    name: 'Кухня 7,6 м²',
    x: 7.05, y: 2.02, w: 2.55, h: 3.78,
    page: 'kitchen.html',
    doors: [
      { wall: 'N', pos: 1.2, width: 0.7, to: 'gard' },
      { wall: 'W', pos: 1.2, width: 0.9, to: 'zal' },
      { wall: 'S', pos: 1.2, width: 0.9, to: 'hallway' }
    ],
    windows: [
      { wall: 'E', pos: 1.9, width: 1.2, sill: 0.9, height: 1.3 }
    ]
  },
  hallway: {
    name: 'Прихожая 4,4 м²',
    x: 0, y: 5.8, w: 9.6, h: 0.8,
    page: 'hallway.html',
    doors: [
      { wall: 'S', pos: 1.2, width: 1.0, to: null }, // входная дверь — перехода нет
      { wall: 'N', pos: 1.6, width: 0.9, to: 'room144' },
      { wall: 'N', pos: 5.1, width: 0.9, to: 'zal' },
      { wall: 'N', pos: 8.25, width: 0.9, to: 'kitchen' }
    ],
    windows: []
  }
};
