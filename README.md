# DevOps КТ3 — CI/CD pipeline

Учебный проект: Node.js 20, Express, Jest, ESLint, PostgreSQL 16, Docker и GitHub Actions.

## Запуск

```bash
npm ci
npm run lint
npm test
npm start
```

Node.js должен быть версии 20 (`.nvmrc`). Откройте http://localhost:3000/ — ответ `KT3 App`;
http://localhost:3000/health — ответ `{"status":"ok"}`.

Два теста маршрутов запускаются без базы. Дополнительный интеграционный тест
включается переменной `TEST_DATABASE=true`; параметры подключения берутся из
`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`.
В CI этот тест обязателен и выполняет `SELECT 1` в PostgreSQL.

## Docker

```bash
docker build -t devops-kt3 .
docker run --rm -p 3000:3000 devops-kt3
```

Образ использует `node:20-alpine`, устанавливает только production-зависимости,
запускается от пользователя `node` и проверяет `/health`.

## Ветки и pipeline

```text
feature/kt3 --PR--> develop --PR--> main --push--> GHCR
                      lint -> test -> build-and-push
```

Workflow: `.github/workflows/ci-cd.yml`.

| Событие | lint | test + PostgreSQL | build-and-push |
|---|---|---|---|
| PR в main или develop | Да | После lint | Пропущен |
| push в develop | Да | После lint | Пропущен |
| push в main | Да | После lint | После успешного test |
| push в feature без PR | Нет | Нет | Нет |

При открытом PR новые коммиты feature запускают событие `pull_request`.
`needs` останавливает цепочку при ошибке. Проверки `lint` и `test` должны быть
обязательными в Branch protection rule для `main`.

Публикуются теги `ghcr.io/artandree/devops-kt3:latest` и полный 40-символьный SHA
коммита. Имя образа переводится в нижний регистр. `packages: write` выдано только
job публикации; пароль — автоматический `GITHUB_TOKEN`, вручную создавать PAT
для Actions не требуется. После публикации job скачивает образ и проверяет оба
HTTP-маршрута в запущенном контейнере.

```bash
docker pull ghcr.io/artandree/devops-kt3:latest
docker run --rm -p 3000:3000 ghcr.io/artandree/devops-kt3:latest
```

Если пакет приватный, перед скачиванием требуется `docker login ghcr.io`
с разрешённым доступом к пакету. Публичность репозитория не гарантирует
публичность пакета GHCR.

## Проверка отказа

1. В feature-ветке заменить ожидаемую строку в `tests/app.test.js`
   с `KT3 App` на `BROKEN EXPECTATION`, не меняя приложение.
2. Закоммитить, запушить и открыть PR в `develop`.
3. Дождаться: `lint` успешен, `test` упал, `build-and-push` пропущен.
4. Сохранить скриншот графа jobs и лога Jest.
5. Восстановить ожидание `KT3 App`, закоммитить и дождаться зелёного CI.

Проверка на PR подтверждает отказ теста и отсутствие публикации на PR.
Защиту публикации при ошибке в main дополнительно обеспечивает `needs: test`;
сломанный тест намеренно не вливается в main.

## Критерии (25 баллов)

| № | Критерий | Баллы | Где проверять |
|---|---|---:|---|
| 1 | Репозиторий, main/develop, защита main | 2 | Branches, Settings → Branches |
| 2 | Два корректных HTTP-маршрута | 3 | src/app.js; smoke test образа |
| 3 | Два проходящих теста Jest | 3 | tests/app.test.js; Actions test |
| 4 | ESLint и npm run lint | 2 | eslint.config.js; Actions lint |
| 5 | Корректная сборка Docker | 2 | Dockerfile; Actions build-and-push |
| 6 | Три jobs и needs | 4 | ci-cd.yml; граф Actions |
| 7 | postgres:16-alpine с health check | 3 | services.postgres; SELECT 1 |
| 8 | GHCR только на push main | 4 | if; теги пакета; лог публикации |
| 9 | Скриншот упавшего pipeline | 2 | Скриншоты реального запуска |

Таблица описывает критерии, а не утверждает их прохождение. Фактические
результаты, ссылки на запуски и ограничения фиксируются в отчёте о проверке.

## Документация

- [Публикация Docker-образов](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images)
- [Сервис PostgreSQL](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers)
