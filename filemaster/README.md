# FileMaster

## Структура
    backend/main.py        точка входа
    backend/app/config.py  настройки и лимиты
    backend/app/db.py      подключение к MongoDB
    backend/app/security.py пароли, токены, роли
    backend/app/schemas.py модели запросов
    backend/app/routes/    auth, files, tickets
    backend/tests/         тесты (база в памяти, Atlas не трогают)
    src/                   сайт на Next.js
    android/, desktop/     появятся на этапах 9 и 10

## Локальный запуск
Backend:

    pip install -r backend/requirements-dev.txt
    MONGODB_URI=... SECRET_KEY=... ADMIN_EMAIL=... ADMIN_PASSWORD=... uvicorn main:app --app-dir backend

Сайт (в другом окне): `npm ci && npm run dev`, затем http://localhost:3000

Тесты: `pytest backend/tests`

## Переменные окружения
| Имя | Назначение |
|---|---|
| MONGODB_URI | строка подключения Atlas (секрет) |
| MONGODB_DB | имя базы, по умолчанию filemaster |
| SECRET_KEY | подпись токенов, длинная случайная строка (секрет) |
| ADMIN_EMAIL | email администратора |
| ADMIN_PASSWORD | пароль администратора, от 8 символов (секрет) |
| CORS_ORIGINS | адреса через запятую, если сайт размещён отдельно |

## Render
Если сервис уже есть, новый Blueprint не создавайте: укажите в существующем сервисе
репозиторий, тип Docker, переменные выше и Health Check Path `/api/health`.
