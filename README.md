# Hata Karavaevyh

Планировщик ремонта и перестановки мебели для двухкомнатной квартиры: интерактивный план, отдельные разделы каждой комнаты, задачи ремонта и список мебели.

## Комнаты

Прихожая (хаб) · Зал · Спальня · Лоджия · Кухня · Туалет · Ванная — у каждой свой адрес вида `#/kuhnya`.

## Как устроено

Одностраничное приложение `index.html`: SVG-план квартиры, навигация по клику на комнату или по соседям, хеш-маршруты (работают «назад/вперёд» и прямые ссылки). Задачи и мебель хранятся в `localStorage` этого браузера; кнопки **Экспорт** и **Импорт** сохраняют и загружают весь план одним JSON-файлом.

## Публикация на GitHub Pages

1. Создайте репозиторий, например `hata-karavaevyh`.
2. Положите в корень файл `hata-karavaevyh.html` и переименуйте его в `index.html` (или скопируйте `moya-kvartira-src/index.html`).

```bash
git init
git add index.html README.md
git commit -m "Hata Karavaevyh: план квартиры"
git branch -M main
git remote add origin https://github.com/<ваш-логин>/hata-karavaevyh.git
git push -u origin main
```

3. В репозитории: **Settings → Pages → Source: Deploy from a branch → main / (root)** → Save.
4. Через пару минут сайт откроется по адресу `https://<ваш-логин>.github.io/hata-karavaevyh/`.

## Файлы

- `hata-karavaevyh.html` — готовый сайт (самодостаточный, без зависимостей и сети).
- `moya-kvartira-src/index.html` — исходник для правок; после изменений пересоберите экспорт.
