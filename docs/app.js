const form = document.querySelector('#task-form');
const list = document.querySelector('#tasks');
const filter = document.querySelector('#filter');
const message = document.querySelector('#message');
const cancel = document.querySelector('#cancel');
const base = new URLSearchParams(location.search).get('api');
const isDemo = location.hostname.endsWith('.github.io') && !base;
const cacheKey = 'lab8-demo-tasks';
const labels = { pending: 'Незавершені', completed: 'Завершені' };

document.querySelector('#mode').textContent = isDemo
  ? 'Демонстраційний режим · дані зберігаються в цьому браузері'
  : 'Режим MongoDB · дані зберігаються через API';

let editing = null;
let busy = false;

async function request(path = '', method = 'GET', body) {
  if (isDemo) return localRequest(path, method, body);
  const response = await fetch(new URL('/api/tasks' + path, base || location.origin), {
    method, headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Помилка API');
  return data;
}

function localRequest(path, method, body) {
  const tasks = JSON.parse(localStorage.getItem(cacheKey) || '[]');
  const { pathname, searchParams } = new URL('/tasks' + path, location.origin);
  const [, , id, action] = pathname.split('/');
  if (id === 'summary') {
    return tasks.reduce((total, task) => {
      total[task.status]++;
      return total;
    }, { pending: 0, completed: 0 });
  }
  if (!id && method === 'GET') {
    const status = searchParams.get('status');
    return tasks.filter(task => !status || task.status === status);
  }
  const index = tasks.findIndex(task => task._id === id);
  if (id && index === -1) throw new Error('Справу не знайдено');
  let task = tasks[index];
  if (method === 'GET') {
    return { ...task, parentTask: tasks.find(parent => parent._id === task.parentTask) };
  }
  if (method === 'POST') {
    task = { ...body, _id: crypto.randomUUID(), status: 'pending' };
    tasks.unshift(task);
  } else if (method === 'PATCH') {
    Object.assign(task, action === 'complete' ? { status: 'completed' } : body);
  } else if (method === 'DELETE') {
    tasks.splice(index, 1);
  }
  localStorage.setItem(cacheKey, JSON.stringify(tasks));
  return task;
}

function resetForm() {
  editing = null;
  form.reset();
  document.querySelector('#form-title').textContent = 'Нова справа';
  document.querySelector('#submit').textContent = 'Створити';
  cancel.hidden = true;
}

async function refresh() {
  const status = filter.value;
  const [all, tasks, summary] = await Promise.all([
    request(), request(status ? '?status=' + status : ''), request('/summary')
  ]);
  document.querySelector('#summary').textContent =
    `Незавершені: ${summary.pending} · Завершені: ${summary.completed}`;
  const select = form.elements.parentTask;
  const previous = select.value;
  select.replaceChildren(new Option('Без зв’язку', ''), ...all
    .filter(task => task._id !== editing)
    .map(task => new Option(task.title, task._id)));
  if ([...select.options].some(option => option.value === previous)) select.value = previous;
  list.replaceChildren(...tasks.map(renderTask));
  if (!tasks.length) list.append(Object.assign(document.createElement('li'), { textContent: 'Список порожній.' }));
}

function renderTask(task) {
  const item = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = task.title;
  const details = document.createElement('p');
  details.className = 'meta';
  details.textContent = [labels[task.status], task.priority && `Пріоритет ${task.priority}`,
    task.dueDate?.slice(0, 10), task.description].filter(Boolean).join(' · ');
  const actions = document.createElement('div');
  actions.className = 'actions';
  function button(text, action) {
    const element = document.createElement('button');
    element.textContent = text;
    element.addEventListener('click', () => run(action));
    actions.append(element);
  }
  button('Редагувати', async () => {
    const selected = await request('/' + task._id);
    editing = task._id;
    await refresh();
    for (const key of ['title', 'description', 'priority', 'dueDate', 'parentTask']) {
      const value = selected[key];
      form.elements[key].value = key === 'parentTask' ? value?._id ?? ''
        : key === 'dueDate' ? value?.slice(0, 10) ?? '' : value ?? '';
    }
    document.querySelector('#form-title').textContent = 'Редагування справи';
    document.querySelector('#submit').textContent = 'Зберегти';
    cancel.hidden = false;
    form.elements.title.focus();
  });
  if (task.status === 'pending') button('Завершити', async () => {
    await request('/' + task._id + '/complete', 'PATCH');
    await refresh();
  });
  button('Видалити', async () => {
    await request('/' + task._id, 'DELETE');
    if (editing === task._id) resetForm();
    await refresh();
  });
  item.append(title, details, actions);
  return item;
}

async function run(action) {
  if (busy) return;
  busy = true;
  filter.disabled = true;
  message.textContent = '';
  try {
    await action();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    filter.disabled = false;
    busy = false;
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  void run(async () => {
    const data = Object.fromEntries(new FormData(form));
    data.title = data.title.trim();
    if (!data.title) throw new Error('Укажіть назву справи.');
    data.priority = data.priority ? Number(data.priority) : null;
    data.dueDate ||= null;
    data.parentTask ||= null;
    await request(editing ? '/' + editing : '', editing ? 'PATCH' : 'POST', data);
    resetForm();
    await refresh();
  });
});
cancel.addEventListener('click', () => run(async () => { resetForm(); await refresh(); }));
filter.addEventListener('change', () => run(refresh));
void run(refresh);
