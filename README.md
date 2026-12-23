# RealHelpDesk Front

SPA-клиент к API [`realhelpdesk-api`](../realhelpdesk-api) на React 19 + Vite + TypeScript.

## Возможности

- Вход через Keycloak (OIDC, PKCE `S256`, `check-sso`): токен автоматически обновляется и подставляется в `Authorization: Bearer`; при 401 сессия сбрасывается и показывается экран входа.
- Порталы: доступные (собственные, доверенные, публичные), создание, массовое удаление; вкладки заявок, настроек, передачи владения, истории, базы знаний и ИИ-ассистента. Права владельца/доверенного/оператора определяются по доступности управленческих эндпоинтов.
- Заявки: единый поиск по всем порталам (строка, даты, статус, приоритет, «мои», сортировка), карточка заявки со статусом, приоритетом, сообщениями (включая сообщения ИИ-ассистента), вложениями и панелью ИИ.
- База знаний: категории и статьи, глобальные и портальные, поиск и фильтры.
- ИИ-ассистент портала: настройки провайдера и промптов, правила оповещений, персональные ИИ-оповещения, пакетный анализ, черновики ответов, журналы и чат.
- Уведомления: лента, счётчик непрочитанных, фильтр непрочитанных, живой канал (SSE через `fetch`, фолбэк на long polling `/notifications/wait`), настройки событий и повторных напоминаний.
- Email и уведомления: подтверждение адреса с капчей (виджет `RealHelpCaptcha`, действия `register` и `email-code`), управление email-рассылкой.
- Профиль: просмотр и частичное обновление через `PATCH` с `If-Match` (ETag), отображение платформы учётной записи (локальная, Telegram, Keycloak).
- Ленивая загрузка страниц (`React.lazy`), общий `ErrorBoundary` и всплывающие уведомления (toast).
- Тема оформления: системная, светлая или тёмная; выбор сохраняется в `localStorage`, переключатель — в навбаре.

## Запуск

Запустите API (`make run-local` в каталоге `realhelpdesk-api`) и Keycloak из его
`infrastructure/`, затем:

```bash
npm install
cp .env.example .env   # при необходимости поправьте адреса
npm run dev
```

Приложение откроется на <http://localhost:5173>.

## Конфигурация

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `VITE_API_BASE_URL` | `/api/v1` | Базовый путь API в браузере |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Куда Vite проксирует `/api` и `/captcha` в dev-режиме |
| `VITE_KEYCLOAK_URL` | `http://localhost:8180` | Адрес Keycloak |
| `VITE_KEYCLOAK_REALM` | `realhelpdesk` | Realm |
| `VITE_KEYCLOAK_CLIENT_ID` | `realhelpdesk-api` | Публичный клиент (PKCE) |
| `VITE_CAPTCHA_WIDGET_URL` | `/captcha/widget.js` | Скрипт виджета капчи (раздаётся API вне `/api`) |

### CORS и прокси

В dev-режиме Vite проксирует `/api` и `/captcha` на API (`VITE_API_PROXY_TARGET`), поэтому
браузер обращается только к `localhost:5173` и CORS для API не требуется. Клиент
Keycloak `realhelpdesk-api` уже разрешает origin `http://localhost:5173`.

Если вызывать API напрямую (без прокси), добавьте origin фронта в
`CORS_ALLOWED_ORIGINS` окружения API.

## Скрипты

```bash
npm run dev         # dev-сервер Vite (порт 5173, прокси /api и /captcha)
npm run build       # проверка типов (tsc -b) + production-сборка
npm run preview     # предпросмотр сборки
npm run lint        # oxlint
npm run test        # однократный прогон тестов (Vitest)
npm run test:watch  # тесты в режиме наблюдения
```

## Тестирование

Тесты написаны на [Vitest](https://vitest.dev/) с окружением `jsdom` и
`@testing-library/react`; конфигурация — в `vite.config.ts` (`test`), тесты
лежат рядом с модулями (`src/**/*.test.{ts,tsx}`). Покрыты API-клиент, канал
уведомлений, хуки загрузки/форм, разбор query-параметров, переключение темы
и базовые UI-примитивы (`Modal`, `Tabs`).

## Маршруты

| Маршрут | Страница |
|---|---|
| `/` | Порталы (доступные и собственные) |
| `/tickets` | Единый поиск заявок |
| `/knowledgebase` | База знаний |
| `/notifications` | Лента уведомлений |
| `/notify-settings` | Настройки уведомлений и email |
| `/profile` | Профиль |
| `/portals/:portalId` | Портал: заявки |
| `/portals/:portalId/settings` | Настройки портала |
| `/portals/:portalId/transfer` | Передача владения |
| `/portals/:portalId/history` | История портала |
| `/portals/:portalId/knowledge` | База знаний портала |
| `/portals/:portalId/ai` | ИИ-ассистент портала |
| `/portals/:portalId/tickets/:ticketId` | Карточка заявки |
| `*` | Редирект на `/` |

## Безопасность

- Dev-сервер и preview отдают заголовки `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy` (см. `vite.config.ts`).
- Для статических хостингов с форматом `_headers` (Netlify, Cloudflare Pages и др.)
  те же заголовки заданы в `public/_headers`.
- Source maps в production-сборку не включаются (`build.sourcemap: false`).
- CSP намеренно не задаётся в репозитории: её директивы зависят от реальных origin'ов
  API и Keycloak. Пример конфигурации и рекомендации — в [`SECURITY_REVIEW.md`](SECURITY_REVIEW.md).

## Структура

```
src/
├── api/           fetch-клиент, типы DTO, разбор problem+json, SSE-уведомления
├── auth/          инициализация Keycloak (PKCE) и контекст авторизации
├── components/    layout, error boundary и переиспользуемые элементы интерфейса
├── hooks/         загрузка страниц/ресурсов, формы, права в портале
├── lib/           форматирование, query-параметры, разбор id маршрута, капча
├── notifications/ контекст и SSE/long-polling провайдер уведомлений
├── toast/         всплывающие уведомления
└── pages/         порталы, portal/ (вкладки и ai/), ticket/, kb/, заявки, БЗ, уведомления, профиль, вход
```
