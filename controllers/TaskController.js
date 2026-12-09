const Task = require('../models/Task');

async function createTask(data) {
  return Task.create(data);
}

async function getAllTasks() {
  return Task.find().sort({ createdAt: -1, _id: -1 });
}

async function getTaskById(id) {
  return Task.findById(id).populate('parentTask', 'title status');
}

async function getTasksByStatus(status) {
  return Task.find({ status }).sort({ createdAt: -1, _id: -1 });
}

async function updateTask(id, updateData) {
  return Task.findByIdAndUpdate(id, { $set: updateData }, {
    returnDocument: 'after',
    runValidators: true
  });
}

async function markAsCompleted(id) {
  return updateTask(id, { status: 'completed' });
}

async function deleteTask(id) {
  return Task.findByIdAndDelete(id);
}

async function getTasksSummary() {
  const counts = await Task.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
  const summary = { pending: 0, completed: 0 };
  for (const { _id, count } of counts) {
    if (Object.hasOwn(summary, _id)) summary[_id] = count;
  }
  return summary;
}

module.exports = {
  createTask, getAllTasks, getTaskById, getTasksByStatus,
  updateTask, markAsCompleted, deleteTask, getTasksSummary
};
