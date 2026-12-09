const path = require('node:path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const tasks = require('./controllers/TaskController');

const app = express();
if (process.env.PAGES_ORIGIN) app.use(cors({ origin: process.env.PAGES_ORIGIN }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'docs')));

const editable = ['title', 'description', 'status', 'priority', 'dueDate', 'parentTask'];
function taskData(body) {
  if (!body || Array.isArray(body) || typeof body !== 'object') {
    throw Object.assign(new Error('Очікується об’єкт JSON'), { status: 400 });
  }
  return Object.fromEntries(editable.filter(key => Object.hasOwn(body, key))
    .map(key => [key, body[key]]));
}

function respond(res, task) {
  if (!task) return res.status(404).json({ error: 'Справу не знайдено' });
  return res.json(task);
}

app.post('/api/tasks', async (req, res) => {
  res.status(201).json(await tasks.createTask(taskData(req.body)));
});
app.get('/api/tasks', async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && !['pending', 'completed'].includes(status)) {
    return res.status(400).json({ error: 'Невідомий статус' });
  }
  res.json(status === undefined ? await tasks.getAllTasks() : await tasks.getTasksByStatus(status));
});
app.get('/api/tasks/summary', async (req, res) => res.json(await tasks.getTasksSummary()));
app.get('/api/tasks/:id', async (req, res) => respond(res, await tasks.getTaskById(req.params.id)));
app.patch('/api/tasks/:id', async (req, res) =>
  respond(res, await tasks.updateTask(req.params.id, taskData(req.body))));
app.patch('/api/tasks/:id/complete', async (req, res) =>
  respond(res, await tasks.markAsCompleted(req.params.id)));
app.delete('/api/tasks/:id', async (req, res) =>
  respond(res, await tasks.deleteTask(req.params.id)));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (['ValidationError', 'CastError'].includes(err.name) || err.status === 400) {
    return res.status(400).json({ error: err.message });
  }
  return res.status(500).json({ error: 'Внутрішня помилка сервера' });
});

async function start() {
  if (!process.env.DB_URI) throw new Error('Укажіть DB_URI у файлі .env');
  await mongoose.connect(process.env.DB_URI, { serverSelectionTimeoutMS: 10000 });
  const port = process.env.PORT || 3000;
  return app.listen(port, () => console.log('Сервер запущено на порту', port));
}

if (require.main === module) {
  start().catch(error => {
    console.error('Помилка запуску:', error.name);
    process.exitCode = 1;
  });
}

module.exports = app;
