# КультурКвест

Привет! Мы сделали сайт, на котором можно выбрать московский музей на карте, пройти задания и собрать карточки в личную коллекцию. Сейчас в проекте три музея, девять заданий и 30 карточек. Каталог открыт всем, а для прохождения квестов и сохранения коллекции нужен аккаунт.

## Как запустить

Понадобятся Node.js 22.12 или новее и PostgreSQL 17 или новее. Откройте PowerShell в папке `app`, где лежит `package.json`.

1. Установите npm-пакеты из [requirements.txt](requirements.txt).

   ```powershell
   $packages = Get-Content .\requirements.txt
   npm install --include=dev --no-save @packages
   ```

   Те же версии можно установить из `package-lock.json` командой `npm ci --include=dev`.

2. При первом запуске на этом компьютере подготовьте локальную базу. Команда создаст `.env`, если его ещё нет, применит миграции и загрузит музеи, задания и карточки.

   ```powershell
   npm run setup:local
   ```

3. Запустите базу и приложение. При следующих запусках достаточно этих двух команд.

   ```powershell
   npm run db:start
   npm run dev
   ```

Откройте [каталог на localhost](http://localhost:5173/catalog). `npm run dev` запускает сайт и API вместе. Для интерактивной карты задайте `VITE_YANDEX_MAPS_API_KEY` в `.env` по [инструкции для карты](docs/yandex-map.md).

## Кто за что отвечает

- **Ульяна** ведёт команду и отвечает за запуск приложения, навигацию, формы входа и аккаунта, связь экранов с API.
  - Запуск клиента и маршруты — `index.html`, `src/main.tsx`, `src/App.tsx`, `src/routes/` и `src/pages/NotFoundPage.tsx`.
  - Вход и аккаунт — `src/auth.tsx`, `src/api.ts`, `src/pages/AuthPage.tsx`, `src/pages/AccountPage.tsx`, `src/components/auth/`, `src/components/account/`, `src/hooks/useAuthForm.ts` и `src/utils/`.
- **Софа** отвечает за регистрацию и вход на сервере, проверку паролей и сессии. Основные файлы — `server/app.ts`, `server/password.ts`, `server/session.ts` и `server/auth.test.ts`.
- **Ярик** отвечает за внешний вид сайта и мобильную версию. Его часть — `src/styles.css`, `src/components/layout/`, `src/components/ui/` и оформление карточек в `src/components/collection/`. По карточкам он может показать `CardArtwork`, `CardMotion`, `CardFoil`, `RarityBadge` и `card-effects.css`.
- **Ваня** отвечает за каталог, карту, страницы музеев, коллекцию и экран квеста.
  - Страницы — `src/pages/CatalogPage.tsx`, `src/pages/MuseumPage.tsx`, `src/pages/CollectionPage.tsx` и `src/pages/QuestPage.tsx`.
  - Компоненты — `src/components/catalog/`, `src/components/map/`, `src/components/museums/`, `src/components/quests/` и логика коллекции в `src/components/collection/`.
  - Загрузка данных, карты и отправка ответов — `src/hooks/useApiResource.ts`, `src/hooks/useYandexMapInstance.ts`, `src/hooks/useQuestAnswer.ts` и типы из `src/domain/`.
- **Полина** отвечает за PostgreSQL, данные музеев, сохранение прогресса и выдачу наград. Её часть — `migrations/`, `server/museums/`, `server/museums.test.ts` и `server/migrate.ts`, который запускается командой `db:migrate`.

### Админка

Для защиты работу панели можно объяснять по частям. Ниже предлагаемое распределение тем.

| Участник | Что объясняет |
| --- | --- |
| Ульяна | Как открывается `/admin`, где появляется ссылка «Управление» и как работает вход. Файлы `src/pages/AdminPage.tsx` и `src/components/admin/AdminLogin.tsx`. |
| Ваня | Как работают редактор музея и карточек, экран отчёта и выгрузка CSV. Компоненты лежат в `src/components/admin/`. |
| Ярик | Как оформлены поля редактора, сообщения об ошибках и отчёт на разных экранах. |
| Софа | Как сервер проверяет роль `admin` и как создаётся тестовый администратор. Это проверка в `server/admin/router.ts`, скрипт `scripts/create-admin.ts` и тесты доступа в `server/admin.test.ts`. |
| Полина | Как сервер сохраняет черновики, публикует и архивирует музеи и считает отчёт. Файлы `server/admin/content.ts`, `server/admin/router.ts`, `migrations/005_admin.sql` и тесты редактора и отчёта в `server/admin.test.ts`. |

### Служебные скрипты

| Файл | Что делает | Кто может показать |
| --- | --- | --- |
| `scripts/local-db.mjs` | Готовит, запускает и останавливает локальный PostgreSQL. Его вызывают `setup:local`, `db:start` и `db:stop`. | Полина |
| `scripts/seed.ts` | По команде `db:seed` применяет миграции и загружает начальные данные музеев. | Полина |
| `scripts/users.mjs` | По команде `db:users` выводит список последних аккаунтов из базы. | Софа |
| `scripts/create-admin.ts` | По команде `admin:create` создаёт тестовую учётную запись администратора. | Софа |
| `scripts/sync-card-assets.mjs` | Копирует исходные иллюстрации карточек в `public/museum-art/cards/` и обновляет пути к ним в `data/museums.json`. | Ярик |

### Запуск и сборка

Ульяна может показать, как `package.json` запускает клиент и API командами `dev`, `dev:web` и `dev:api`, а также что делают `check`, `build`, `start` и `test`. Сюда входят `vite.config.ts`, `tsconfig.json`, `tsconfig.server.json`, `tsconfig.server.build.json`, `server/index.ts`, `server/config.ts` и пример настроек `.env.example`. Сами тесты разбирают участники, за чьи модули они отвечают.

## Как устроен проект

В `src/` лежит интерфейс на React и TypeScript. Типы музеев, карточек и квестов находятся в `src/domain/`, а вспомогательные функции вроде возврата на нужную страницу после входа — в `src/utils/`. Интерфейс запрашивает данные у API на Express. Серверный код находится в `server/`, данные хранятся в PostgreSQL. Сервер проверяет ответы, сохраняет прогресс и выдаёт награды.

В `public/` лежат изображения для сайта, в `data/` — начальные данные, в `docs/` — инструкции и скриншоты. `node_modules/` заполняется при установке пакетов, `dist/` и `dist-server/` создаются при сборке, а в `.local/` хранятся данные локального запуска.

Подробности есть в [описании музеев и коллекций](docs/museums-and-collections.md) и [инструкции по панели управления](docs/admin.md).
