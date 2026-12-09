const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const tasks = require('./controllers/TaskController');

async function main() {
  const mongo = await MongoMemoryServer.create();
  try {
    await mongoose.connect(mongo.getUri('lab8'));
    console.log('MongoDB ' + (await mongoose.connection.db.admin().serverInfo()).version);
    assert.deepEqual(await tasks.getTasksSummary(), { pending: 0, completed: 0 });

    const parent = await tasks.createTask({ title: '  Підготувати звіт  ', priority: 2 });
    assert.equal(parent.title, 'Підготувати звіт');
    assert.equal(parent.status, 'pending');
    await new Promise(resolve => setTimeout(resolve, 10));
    const child = await tasks.createTask({
      title: 'Перевірити CRUD', parentTask: parent.id,
      description: 'Перевірка контролера', priority: 4, dueDate: '2026-12-20'
    });
    console.log('CREATE createTask →', parent.title, '|', child.title);
    console.log('ID →', child.id);

    const all = await tasks.getAllTasks();
    assert.deepEqual(all.map(task => task.id), [child.id, parent.id]);
    console.log('READ getAllTasks →', all.map(task => task.title).join(' → '));

    const found = await tasks.getTaskById(child.id);
    assert.equal(found.parentTask.title, parent.title);
    console.log('READ getTaskById →', found.title);
    console.log('populate parentTask →', found.parentTask.title, '|', found.parentTask.status);

    const updated = await tasks.updateTask(child.id, { priority: 5 });
    assert.equal(updated.priority, 5);
    console.log('UPDATE updateTask → priority =', updated.priority);

    const completed = await tasks.markAsCompleted(child.id);
    assert.equal(completed.status, 'completed');
    console.log('UPDATE markAsCompleted →', completed.status);

    const filtered = await tasks.getTasksByStatus('completed');
    assert.deepEqual(filtered.map(task => task.id), [child.id]);
    console.log('READ getTasksByStatus(completed) →', filtered[0].title);

    const summary = await tasks.getTasksSummary();
    assert.deepEqual(summary, { pending: 1, completed: 1 });
    console.log('AGGREGATE getTasksSummary →', JSON.stringify(summary));

    const deleted = await tasks.deleteTask(child.id);
    assert.equal(deleted.id, child.id);
    assert.equal(await tasks.getTaskById(child.id), null);
    console.log('DELETE deleteTask →', deleted.title, '| getTaskById → null');

    const final = await tasks.getTasksSummary();
    assert.deepEqual(final, { pending: 1, completed: 0 });
    console.log('AGGREGATE після видалення →', JSON.stringify(final));

    await assert.rejects(tasks.createTask({ title: ' ', priority: 6, status: 'other' }),
      { name: 'ValidationError' });
    await assert.rejects(tasks.updateTask(parent.id, { priority: 6 }), { name: 'ValidationError' });
    console.log('VALIDATION → OK');
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
