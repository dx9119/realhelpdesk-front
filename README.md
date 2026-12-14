# RealHelpDesk Front

Простой SPA-клиент к API [`realhelpdesk-api`](../realhelpdesk-api) на React + Vite + TypeScript.

## Возможности

- Вход через Keycloak (OIDC, PKCE) — токен автоматически подставляется в `Authorization: Bearer`.
- Порталы: список доступных, создание, переход к заявкам.
- Заявки: список с фильтром по статусу, создание, смена статуса и приоритета, удаление.
- Сообщения заявки: лента и отправка.
- Вложения: список, загрузка (`multipart/form-data`) и скачивание с авторизацией.
- Уведомления: список, счётчик непрочитанных, отметка прочитанными.
- Профиль: просмотр и частичное обновление через `PATCH` с `If-Match` (ETag).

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
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Куда Vite проксирует `/api` в dev-режиме |
| `VITE_KEYCLOAK_URL` | `http://localhost:8180` | Адрес Keycloak |
| `VITE_KEYCLOAK_REALM` | `realhelpdesk` | Realm |
| `VITE_KEYCLOAK_CLIENT_ID` | `realhelpdesk-api` | Публичный клиент (PKCE) |

### CORS и прокси

В dev-режиме Vite проксирует `/api` на API (`VITE_API_PROXY_TARGET`), поэтому
браузер обращается только к `localhost:5173` и CORS для API не требуется. Клиент
Keycloak `realhelpdesk-api` уже разрешает origin `http://localhost:5173`.

Если вызывать API напрямую (без прокси), добавьте origin фронта в
`CORS_ALLOWED_ORIGINS` окружения API.

## Скрипты

```bash
npm run dev      # dev-сервер Vite
npm run build    # проверка типов + production-сборка
npm run preview  # предпросмотр сборки
npm run lint     # oxlint
```

## Структура

```
src/
├── api/        клиент fetch, типы DTO, разбор problem+json
├── auth/       инициализация Keycloak и контекст авторизации
├── components/ layout и переиспользуемые элементы интерфейса
├── lib/        форматирование дат/размеров, подписи enum
└── pages/      порталы, портал, заявка, уведомления, профиль, вход
```
