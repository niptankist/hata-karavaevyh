
// Хата Каравaeвых — данные плана (версия 2)
// Геометрия в метрах. Площади сверены с планом БТИ: 14,4 / 15,0 / 12,7 / 7,6 / 2,6 / 1,3 / 4,4 = 58,0
// Шкаф-купе в прихожей: 4,5 м длина, 0,8 м глубина, вдоль верхней стены у входа.
window.PLAN_DATA = {
  "version": 2,
  "units": "m",
  "rooms": [
    {
      "id": "prihozhaya",
      "name": "Прихожая",
      "area": 12.7,
      "color": "#fde8d7",
      "polygon": [
        [
          3.2,
          0
        ],
        [
          8.6,
          0
        ],
        [
          8.6,
          2.35
        ],
        [
          3.2,
          2.35
        ]
      ],
      "doors": [
        {
          "wall": "top",
          "from": 3.3,
          "to": 4.2,
          "type": "entrance",
          "opens": "left",
          "label": "вход"
        },
        {
          "wall": "left",
          "from": 1.7,
          "to": 2.3,
          "toRoom": "spalnya"
        },
        {
          "wall": "bottom",
          "from": 4.3,
          "to": 5.3,
          "toRoom": "zal",
          "type": "opening"
        },
        {
          "wall": "right",
          "from": 0.5,
          "to": 1.2,
          "toRoom": "vannaya"
        },
        {
          "wall": "right",
          "from": 2.0,
          "to": 2.6,
          "toRoom": "sanuzel"
        }
      ],
      "windows": []
    },
    {
      "id": "spalnya",
      "name": "Спальня",
      "area": 14.4,
      "color": "#fbe3c0",
      "polygon": [
        [
          0,
          1.6
        ],
        [
          3.2,
          1.6
        ],
        [
          3.2,
          6.1
        ],
        [
          0,
          6.1
        ]
      ],
      "doors": [
        {
          "wall": "right",
          "from": 1.7,
          "to": 2.3,
          "toRoom": "prihozhaya"
        }
      ],
      "windows": [
        {
          "wall": "left",
          "from": 2.5,
          "to": 4.0
        }
      ]
    },
    {
      "id": "zal",
      "name": "Зал",
      "area": 15.0,
      "color": "#e6efd9",
      "polygon": [
        [
          3.2,
          2.35
        ],
        [
          7.1,
          2.35
        ],
        [
          7.1,
          6.2
        ],
        [
          3.2,
          6.2
        ]
      ],
      "doors": [
        {
          "wall": "top",
          "from": 4.3,
          "to": 5.3,
          "toRoom": "prihozhaya",
          "type": "opening"
        },
        {
          "wall": "right",
          "from": 4.3,
          "to": 5.2,
          "toRoom": "kuhnya"
        },
        {
          "wall": "bottom",
          "from": 4.4,
          "to": 5.3,
          "toRoom": "lodzhiya",
          "type": "balcony"
        }
      ],
      "windows": []
    },
    {
      "id": "kuhnya",
      "name": "Кухня",
      "area": 7.6,
      "color": "#fde8d7",
      "polygon": [
        [
          7.1,
          3.5
        ],
        [
          9.9,
          3.5
        ],
        [
          9.9,
          6.2
        ],
        [
          7.1,
          6.2
        ]
      ],
      "doors": [
        {
          "wall": "left",
          "from": 4.3,
          "to": 5.2,
          "toRoom": "zal"
        },
        {
          "wall": "bottom",
          "from": 8.2,
          "to": 9.0,
          "toRoom": "lodzhiya",
          "type": "balcony"
        }
      ],
      "windows": [
        {
          "wall": "right",
          "from": 4.0,
          "to": 5.0
        }
      ]
    },
    {
      "id": "vannaya",
      "name": "Ванная",
      "area": 2.6,
      "color": "#dbe9f6",
      "polygon": [
        [
          8.6,
          0
        ],
        [
          10.0,
          0
        ],
        [
          10.0,
          1.86
        ],
        [
          8.6,
          1.86
        ]
      ],
      "doors": [
        {
          "wall": "left",
          "from": 0.5,
          "to": 1.2,
          "toRoom": "prihozhaya"
        }
      ],
      "windows": []
    },
    {
      "id": "sanuzel",
      "name": "Санузел",
      "area": 1.3,
      "color": "#dbe9f6",
      "polygon": [
        [
          8.6,
          1.86
        ],
        [
          10.0,
          1.86
        ],
        [
          10.0,
          2.79
        ],
        [
          8.6,
          2.79
        ]
      ],
      "doors": [
        {
          "wall": "left",
          "from": 2.0,
          "to": 2.6,
          "toRoom": "prihozhaya"
        }
      ],
      "windows": []
    },
    {
      "id": "lodzhiya",
      "name": "Лоджия (застеклённая)",
      "area": 4.4,
      "color": "#eef3fa",
      "polygon": [
        [
          4.2,
          6.2
        ],
        [
          9.9,
          6.2
        ],
        [
          9.2,
          7.03
        ],
        [
          4.2,
          7.03
        ]
      ],
      "doors": [
        {
          "wall": "top",
          "from": 4.4,
          "to": 5.3,
          "toRoom": "zal",
          "type": "balcony"
        },
        {
          "wall": "top",
          "from": 8.2,
          "to": 9.0,
          "toRoom": "kuhnya",
          "type": "balcony"
        }
      ],
      "windows": [
        {
          "wall": "bottom",
          "from": 0.3,
          "to": 4.7,
          "type": "glazing"
        }
      ]
    }
  ],
  "furniture": [
    {
      "type": "wardrobe",
      "room": "prihozhaya",
      "wall": "top",
      "from": 4.2,
      "length": 4.5,
      "depth": 0.8,
      "label": "Шкаф-купе 4,5×0,8 (самодельный)"
    }
  ]
};
