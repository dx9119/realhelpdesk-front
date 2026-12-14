# Отчёт по безопасности клиента RealHelpDesk Front

Документ фиксирует потенциальные проблемы безопасности SPA-клиента к
`realhelpdesk-api`, результаты проверки и внесённые исправления. Список
сформирован до правок, затем каждый пункт проверен по коду.

## 1. Модель угроз и границы доверия

- Клиент — публичное SPA: OIDC Authorization Code + PKCE, токен Keycloak
  передаётся в `Authorization: Bearer`, cookie и `credentials: 'include'`
  не используются.
- Access/refresh-токены живут в памяти JS; API и серверная авторизация —
  единственная граница безопасности, проверки в UI нужны только для UX.
- В dev-режиме браузер обращается к API через Vite-прокси `/api`, то есть
  запросы к API same-origin; Keycloak — отдельный origin.
- Статическая сборка может размещаться на произвольном хостинге, поэтому
  часть мер (CSP, HSTS) относится к инфраструктуре, а не к коду SPA.

## 2. Методика проверки

- Ручной обзор всех файлов `src/**`, `vite.config.ts`, `public/_headers`,
  `package.json`, `package-lock.json`.
- Поиск опасных паттернов:
  `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function`,
  `javascript:`, `document.write`, `target="_blank"`, `localStorage`,
  `sessionStorage`, `document.cookie` — в `src/` не найдено.
- `npm audit` (prod и полный) — 0 уязвимостей.
- Проверка хранения токенов во внутренностях `keycloak-js`.
- `npm run build`, `npm run lint`.
- Проверка заголовков ответа dev-сервера через `curl -I`.

## 3. Сводный список

| ID | Категория | Потенциальная проблема | Итог | Действие |
|---|---|---|---|---|
| SEC-01 | XSS | Рендер пользовательских данных через HTML | Не обнаружено | React экранирует текст, `dangerouslySetInnerHTML` нет |
| SEC-02 | Заголовки | Нет `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | Исправлено | Добавлены в `vite.config.ts` и `public/_headers` |
| SEC-03 | CSP | Нет Content-Security-Policy | Рекомендация | CSP зависит от origin'ов API/Keycloak — задаётся на reverse-proxy (пример ниже) |
| SEC-04 | Токены | Access/refresh-токены в `localStorage`/cookie | Не обнаружено | Токены только в памяти; `keycloak-js` кладёт в `localStorage` лишь OIDC callback state на время редиректа |
| SEC-05 | Утечка токена | Токен в URL, логах, Referer | Исправлено/принято | Токен только в заголовке; добавлен `Referrer-Policy`; логирование ошибки Keycloak обезличено |
| SEC-06 | CSRF | Подделка межсайтовых запросов | Не применимо | Bearer-токен в заголовке, без cookie/CSRF-заголовка |
| SEC-07 | Open redirect | Подмена `redirectUri` после логина | Не обнаружено | `redirectUri = window.location.origin + '/'`, Keycloak сверяет со списком |
| SEC-08 | Path injection | URL-параметры `portalId`/`ticketId` без проверки попадают в путь API | Исправлено | Валидация положительного целого в `src/lib/routeId.ts` |
| SEC-09 | Сессия | При `401` клиент продолжает работу с недействительным токеном | Исправлено | Глобальный обработчик `401` сбрасывает токен и показывает вход |
| SEC-10 | Clickjacking | Приложение можно встроить во фрейм | Исправлено | `X-Frame-Options: DENY` |
| SEC-11 | Сторонний код | Внешние скрипты/CDN без SRI | Не обнаружено | Все зависимости бандлятся, внешних ресурсов нет |
| SEC-12 | Зависимости | Уязвимые пакеты, отсутствие lockfile | Не обнаружено | `npm audit` — 0; `package-lock.json` есть |
| SEC-13 | Секреты | Секреты в бандле/`.env` | Не обнаружено | `VITE_*` — только публичная конфигурация |
| SEC-14 | Артефакты | Source maps/отладочная информация в прод-сборке | Исправлено | `build.sourcemap: false` |
| SEC-15 | Авторизация | Скрытие действий в UI как защита | Не применимо | Права проверяет API; UI не является границей |
| SEC-16 | Загрузка файлов | Нет клиентской проверки размера/типа | Рекомендация | Ограничения обязательны на сервере; клиентские лимиты — только UX |
| SEC-17 | Скачивание | Опасный рендер вложения (например, HTML) | Не обнаружено | Скачивание через `blob` + атрибут `download` |
| SEC-18 | Dev-сервер | Доступ по сети, DNS rebinding | Принято | `host` не задан (localhost), `allowedHosts` по умолчанию; наружу не публиковать |
| SEC-19 | SSO-сессия | Не отслеживается logout в другой вкладке | Принято | `checkLoginIframe: false` как компромисс с блокировкой сторонних cookie; токен обновится/истечёт |
| SEC-20 | DoS | Клиент не ограничивает частоту запросов | Принято | Лимиты — на API; опрос счётчика раз в 30 с |

## 4. Детали исправлений

### SEC-08. Валидация идентификаторов из URL

Параметры маршрута (`/portals/:portalId/tickets/:ticketId`) подставлялись в
путь запроса как строки. Значения вида `..%2F..` теоретически могли изменить
целевой эндпоинт. Добавлен разбор только положительных целых — результат
имеет тип `number`, поэтому в шаблон пути не может попасть ничего, кроме
цифр.

- `src/lib/routeId.ts` — `parseRouteId`.
- `src/pages/PortalPage.tsx` — некорректный id даёт понятный экран ошибки,
  запросы не выполняются.
- `src/pages/TicketPage.tsx` — то же для пары `portalId`/`ticketId`.

### SEC-09. Обработка истёкшей/отозванной сессии

- `src/api/client.ts`: при ответе `401` вызывается зарегистрированный
  обработчик.
- `src/auth/AuthProvider.tsx`: обработчик делает `keycloak.clearToken()`,
  очищает профиль и переводит приложение на экран входа.
- Автоматический редирект на Keycloak по `401` намеренно не делается: при
  неверной конфигурации audience это могло бы зациклить вход. Пользователь
  повторно входит по кнопке.

### SEC-01/SEC-10. XSS и clickjacking

- Пользовательские данные (`title`, `body`, `messageText`, `fileName`,
  `additionalInfo`) выводятся как текст React; HTML не интерпретируется.
- Вложения не рендерятся: скачиваются объектным URL с атрибутом `download`.
- `X-Frame-Options: DENY` закрывает встраивание приложения во фрейм.

### SEC-02/SEC-14. Заголовки и сборка

- `vite.config.ts`: заголовки безопасности для dev-сервера и `preview`,
  `sourcemap: false`.
- `public/_headers`: те же заголовки для статических хостингов, понимающих
  формат `_headers` (Netlify, Cloudflare Pages). Для nginx/apache их нужно
  продублировать в конфигурации.

Проверка dev-сервера:

```
$ curl -sI http://127.0.0.1:5176/ | grep -iE "x-content-type|x-frame|referrer|permissions"
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

### SEC-05. Логи и Referer

- Токен не пишется в `console`, не попадает в URL.
- Ошибка инициализации Keycloak логируется без объекта ошибки (в нём могут
  быть URL с параметрами OIDC-редиректа).
- `Referrer-Policy: strict-origin-when-cross-origin` не даёт утекать полному
  URL (включая query) на сторонние origin'ы.

## 5. Проверено и признано безопасным

- **Хранение токенов.** `keycloak-js` держит access/refresh-токены в памяти.
  В `localStorage` он сохраняет только `kc-callback-*` (state, nonce,
  `pkceCodeVerifier`) на время OIDC-редиректа; запись одноразовая, старые
  значения очищаются по сроку. Это принятый риск: verifier/nonce утратили бы
  смысл только при XSS в момент входа, который закрывается CSP и отсутствием
  HTML-инъекций.
- **CSRF.** Нет cookie-аутентификации и `credentials: 'include'` — браузер не
  прикладывает учётные данные автоматически, подделка запроса без токена
  невозможна.
- **Open redirect.** Единственные редиректы — `keycloak.login/logout` с
  `redirectUri` из `window.location.origin`; Keycloak валидирует его по
  `redirectUris`/`post.logout.redirect.uris`.
- **Секреты.** В бандле нет client secret (клиент публичный, PKCE S256).
  `VITE_*`-переменные по определению публичны и не содержат секретов.
- **Зависимости.** `npm audit` — 0 уязвимостей (prod и dev), lockfile
  зафиксирован.

## 6. Остаточные риски и рекомендации (инфраструктура)

1. **HTTPS и HSTS.** В продакшене только HTTPS; добавить
   `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
2. **CSP на reverse-proxy.** Пример (замените origin'ы на реальные; при
   необходимости уберите `'unsafe-inline'` из `style-src`):

   ```
   Content-Security-Policy:
     default-src 'self';
     script-src 'self';
     style-src 'self' 'unsafe-inline';
     img-src 'self' data: blob:;
     font-src 'self' data:;
     connect-src 'self' https://api.example.ru https://kc.example.ru;
     frame-ancestors 'none';
     base-uri 'none';
     form-action 'self';
     object-src 'none'
   ```

3. **Ограничения загрузок на сервере.** Клиент не должен быть единственной
   защитой: API обязан ограничивать размер, число и типы файлов.
4. **Keycloak.** Короткие сроки жизни access-токена, проверка audience,
   ротация ключей; ужесточить `redirectUris`/`post.logout.redirect.uris` под
   реальные домены вместо `localhost`.
5. **SCA в CI.** Регулярный `npm audit`/Dependabot и блокировка сборки при
   high/critical.
6. **Не публиковать dev-сервер** в сеть; для демонстраций использовать
   собранный `preview`/reverse-proxy.
7. Опционально — Trusted Types и более строгая CSP после стабилизации
   директив.

## 7. Изменённые файлы

- `src/lib/routeId.ts` — новый безопасный разбор id из URL.
- `src/pages/PortalPage.tsx`, `src/pages/TicketPage.tsx` — проверка id,
  экраны ошибок, запросы только с валидными путями.
- `src/api/client.ts` — обработчик `401`.
- `src/auth/AuthProvider.tsx` — сброс сессии при `401`, обезличенное
  логирование ошибки инициализации.
- `vite.config.ts` — заголовки безопасности, отключение source maps.
- `public/_headers` — заголовки для статических хостингов.

## 8. Воспроизведение проверок

```bash
npm audit
grep -rn "dangerouslySetInnerHTML\|innerHTML\|eval(\|new Function\|javascript:\|document.write\|localStorage\|sessionStorage\|document.cookie" src
npm run build
npm run lint
```
