# FileMaster: запуск на Render
1. MongoDB Atlas: создайте бесплатный кластер и пользователя базы, в Network Access разрешите 0.0.0.0/0, скопируйте строку mongodb+srv://...
2. Загрузите эту папку в GitHub.
3. Render: New → Blueprint → выберите репозиторий.
4. Введите MONGODB_URI и ADMIN_PASSWORD (от 8 символов).
5. Войдите как mrgarderreddragon@gmail.com с этим паролем.

Локально: `MONGODB_URI=... ADMIN_PASSWORD=... uvicorn main:app --app-dir backend` и `npm run dev`.
