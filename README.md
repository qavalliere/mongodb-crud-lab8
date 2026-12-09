# Практична робота № 8 — CRUD та агрегація

Менеджер справ на Node.js, Express і Mongoose. Схема Task містить назву, опис, статус, пріоритет, термін і необов’язкове посилання на батьківську справу. Mongoose додає `createdAt` і `updatedAt` автоматично.

## Запуск з MongoDB Atlas

1. Створіть кластер Atlas, користувача бази даних і додайте IP сервера до **Network Access**.
2. Виконайте `npm ci` (Node.js 22 або новіша версія).
3. Скопіюйте `.env.example` у `.env` та заповніть `DB_URI` рядком Atlas для бази `lab8`.
4. Виконайте `npm start` і відкрийте http://localhost:3000.

## API

| Запит | Функція |
|---|---|
| POST /api/tasks | createTask |
| GET /api/tasks | getAllTasks |
| GET /api/tasks/:id | getTaskById із populate |
| GET /api/tasks?status=completed | getTasksByStatus |
| PATCH /api/tasks/:id | updateTask |
| PATCH /api/tasks/:id/complete | markAsCompleted |
| DELETE /api/tasks/:id | deleteTask |
| GET /api/tasks/summary | getTasksSummary |

У JSON-запиті на створення передайте щонайменше `{"title":"Підготувати звіт"}`. Для зв’язку справ передайте `parentTask` з ідентифікатором іншої справи. Валідні статуси — `pending` і `completed`, пріоритет — від 1 до 5.

## Перевірка

`npm test` тимчасово запускає процес MongoDB і перевіряє функції контролера, валідацію, populate та агрегацію. Під час першого запуску потрібен доступ до завантаження бінарного файлу MongoDB.

## GitHub Pages

[Відкрити застосунок](https://qavalliere.github.io/mongodb-crud-lab8/). На GitHub Pages працює демонстраційний режим із localStorage. Версія з MongoDB працює через Express. Щоб відкрити статичну сторінку з власним HTTPS API, додайте до її URL параметр `?api=https://адреса-вашого-api` та встановіть на сервері `PAGES_ORIGIN=https://qavalliere.github.io`. Для публічного API використовуйте окрему тестову базу.
