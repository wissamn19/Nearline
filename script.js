const input = document.querySelector('#myInput');
const preview = document.querySelector('#preview');

const lists = {
  task: document.querySelector('#tasksList'),
  note: document.querySelector('#notesList'),
  link: document.querySelector('#linksList')
};

/* ---------- Storage ---------- */

// Older saved items stored CSS selectors as their type. Convert them once on load.
const OLD_TYPES = { '#tasksList': 'task', '#notesList': 'note', '#linksList': 'link' };

function loadItems() {
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem('items')) || [];
  } catch (err) {
    saved = [];
  }
  if (!Array.isArray(saved)) saved = [];
  return saved.map(function (item) {
    return {
      ...item,
      type: OLD_TYPES[item.type] || item.type,
      remindAt: typeof item.remindAt === 'number' ? item.remindAt : null
    };
  });
}

let items = loadItems();

let saveWarned = false;

// Saving can fail (private mode, full storage, blocked storage). Tell the person once,
// instead of letting the error break the app silently.
function saveItems() {
  try {
    localStorage.setItem('items', JSON.stringify(items));
    saveWarned = false;
    return true;
  } catch (err) {
    if (!saveWarned) {
      saveWarned = true;
      showMessage("Couldn't save to this browser (storage is full or blocked). Type /export to keep a copy of your entries.");
    }
    return false;
  }
}

// Another tab changed the list. Reload it, so this tab doesn't overwrite it later.
window.addEventListener('storage', function (e) {
  if (e.key !== 'items' && e.key !== null) return;   // null means storage was cleared
  items = loadItems();
  renderAll();
});

/* ---------- Export for training ---------- */

function exportCsv() {
  const blob = new Blob([buildCsv(items)], { type: 'text/csv;charset=utf-8' });   // a file that exists only in memory
  const url = URL.createObjectURL(blob);                              // a temporary address for that file
  const a = document.createElement('a');                              // a link nobody sees
  a.href = url;
  a.download = 'nearline-export.csv';                                 // "download" instead of "open"
  document.body.appendChild(a);
  a.click();                                                          // press it from code
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);        // clean up after the download has started
}

/* ---------- Classify and create ---------- */

// Shows where the text will land before you press Enter.
function updatePreview() {
  const text = input.value.trim();
  if (!text || text === '/export') { preview.hidden = true; return; }
  const type = classifyInput(text).type;
  preview.textContent = 'Files as ' + type[0].toUpperCase() + type.slice(1);
  preview.style.setProperty('--c', 'var(--' + type + ')');
  preview.hidden = false;
}

// predicted keeps the first decision, type is the current one (it changes if you move the item).
function createItem(text, type, source) {
  const reminder = parseReminder(text);
  return {
    id: Date.now() + Math.random(),
    text: reminder.text || text,
    type: type,
    predicted: type,
    source: source || 'manual',
    status: 'todo',
    createdAt: Date.now(),
    remindAt: reminder.remindAt,
    reminded: false
  };
}

/* ---------- Render ---------- */

function linkHref(text) {
  return /^https?:\/\//i.test(text) ? text : 'https://' + text;
}

function domainOf(href) {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch (err) {
    return '';
  }
}

function updateCounts() {
  document.querySelectorAll('.lane').forEach(function (lane) {
    const type = lane.dataset.type;
    const mine = items.filter(function (i) { return i.type === type; });
    const done = mine.filter(function (i) { return i.status === 'done'; }).length;
    // Tasks show progress (done/total), the rest show a plain count.
    lane.querySelector('.count').textContent =
      type === 'task' && mine.length ? done + '/' + mine.length : mine.length;
  });
}

function pulseNode(type) {
  const node = document.querySelector('.lane[data-type="' + type + '"] .node');
  node.classList.remove('pulse');
  void node.offsetWidth; // restart the animation
  node.classList.add('pulse');
}

const timeline = document.querySelector('.timeline');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const narrow = window.matchMedia('(max-width: 760px)');

const roadSvg = document.querySelector('.road');
const roadPath = document.querySelector('#roadPath');

// Finds how far along the path the road reaches a given x position.
function lengthAtX(path, x) {
  let lo = 0;
  let hi = path.getTotalLength();
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).x < x) lo = mid; else hi = mid;
  }
  return hi;
}

// A dot drives along the road from the start to the node that owns the item.
function driveTo(type) {
  const node = document.querySelector('.lane[data-type="' + type + '"] .node');
  if (reduceMotion.matches) { pulseNode(type); return; }

  const car = document.createElement('div');
  car.className = 'car';
  car.style.background = 'var(--' + type + ')';
  timeline.appendChild(car);

  const frames = [];
  let duration = 600;

  if (narrow.matches) {
    const x = 34 - 9;
    const y1 = 40 - 9;
    const y2 = node.offsetTop + node.offsetHeight / 2 - 9;
    frames.push({ transform: 'translate(' + x + 'px,' + y1 + 'px)' });
    frames.push({ transform: 'translate(' + x + 'px,' + y2 + 'px)' });
  } else {
    const svgW = roadSvg.offsetWidth;
    const svgH = roadSvg.offsetHeight;
    const centerX = node.offsetLeft + node.offsetWidth / 2 - roadSvg.offsetLeft;
    const end = lengthAtX(roadPath, centerX * 1000 / svgW);
    for (let i = 0; i <= 40; i++) {
      const p = roadPath.getPointAtLength(end * i / 40);
      const x = roadSvg.offsetLeft + p.x * svgW / 1000 - 9;
      const y = roadSvg.offsetTop + p.y * svgH / 150 - 9;
      frames.push({ transform: 'translate(' + x + 'px,' + y + 'px)' });
    }
    duration = 500 + (end / 1000) * 700;
  }

  const run = car.animate(frames, { duration: duration, easing: 'linear', fill: 'forwards' });
  run.onfinish = function () {
    car.remove();
    pulseNode(type);
  };
}

// The dropdown that fixes a wrong sort. A correction is the best training data there is.
function makeMoveSelect(item) {
  const select = document.createElement('select');
  select.className = 'move';
  select.setAttribute('aria-label', 'Move to');
  ['task', 'note'].forEach(function (type) {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type;
    option.selected = type === item.type;
    select.appendChild(option);
  });
  select.addEventListener('change', function () {
    item.type = select.value;
    item.source = 'manual';
    item.corrected = true;
    saveItems();
    renderAll();
  });
  return select;
}

function renderItem(item, isNew) {
  const list = lists[item.type];
  if (!list) return;

  const li = document.createElement('li');
  li.className = 'item';
  li.classList.toggle('done', item.status === 'done');
  if (isNew) li.classList.add('drop');

  if (item.type === 'task') {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = item.status === 'done';
    checkbox.setAttribute('aria-label', 'Mark task done');
    checkbox.addEventListener('change', function () {
      item.status = checkbox.checked ? 'done' : 'todo';
      li.classList.toggle('done', checkbox.checked);
      saveItems();
      updateCounts();
    });
    li.appendChild(checkbox);
  }

  const body = document.createElement('div');
  body.className = 'body';

  if (item.type === 'link') {
    const href = linkHref(item.text);
    const a = document.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = item.text;
    body.appendChild(a);

    const domain = domainOf(href);
    if (domain) {
      const small = document.createElement('span');
      small.className = 'domain';
      small.textContent = domain;
      body.appendChild(small);
    }
  } else {
    body.appendChild(document.createTextNode(item.text));
  }

  if (item.remindAt !== null && !item.reminded) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.textContent = new Date(item.remindAt)
      .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    body.appendChild(chip);
  }

  li.appendChild(body);

  // Links are filed by a rule, so only tasks and notes can be moved.
  if (item.type !== 'link') li.appendChild(makeMoveSelect(item));

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'del';
  del.textContent = '\u00D7';
  del.setAttribute('aria-label', 'Delete');
  del.addEventListener('click', function () {
    const index = items.indexOf(item);
    items = items.filter(function (entry) { return entry.id !== item.id; });
    saveItems();
    li.remove();
    updateCounts();
    offerUndo(item, index);
  });
  li.appendChild(del);

  list.prepend(li);
  if (isNew) driveTo(item.type);
}

function renderAll() {
  Object.keys(lists).forEach(function (key) { lists[key].innerHTML = ''; });
  items.forEach(function (item) { renderItem(item, false); });
  updateCounts();
}

/* ---------- Capture ---------- */

function askPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

// forcedType comes from clicking a node. Without it, the text is auto-sorted.
function captureText(raw, forcedType) {
  const clean = raw.trim();
  if (!clean) return false;

  if (!forcedType && clean === '/export') {
    exportCsv();
    return true;   // clears the input, and nothing is saved as an item
  }

  let type = forcedType;
  let text = clean;
  let source = 'manual';
  if (!type) {
    const result = classifyInput(clean);
    type = result.type;
    text = result.text;
    source = result.source;
  }
  if (!text) return false;

  const item = createItem(text, type, source);
  items.push(item);
  saveItems();
  renderItem(item, true);
  updateCounts();
  if (item.remindAt !== null) askPermission();   // only ask when there is a reminder to deliver
  return true;
}

input.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter') return;
  if (captureText(input.value)) input.value = '';
  updatePreview();
});

input.addEventListener('input', updatePreview);

document.querySelector('#captureBtn').addEventListener('click', function () {
  if (captureText(input.value)) input.value = '';
  updatePreview();
  input.focus();
});

const examples = ["What's on your mind?", 'buy milk', '!idea for the landing page', 'call mom @17:30', 'https://github.com'];
let exampleIndex = 0;
setInterval(function () {
  if (input.value) return;
  exampleIndex = (exampleIndex + 1) % examples.length;
  input.placeholder = examples[exampleIndex];
}, 2800);

// Press / anywhere to jump to the capture bar.
document.addEventListener('keydown', function (e) {
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    input.focus();
  }
});

document.querySelectorAll('.lane').forEach(function (lane) {
  const node = lane.querySelector('.node');
  const field = lane.querySelector('.node-input');

  node.addEventListener('click', function () {
    field.hidden = !field.hidden;
    if (!field.hidden) field.focus();
  });

  field.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      field.hidden = true;
      node.focus();
      return;
    }
    if (e.key !== 'Enter') return;
    if (captureText(field.value, lane.dataset.type)) field.value = '';
  });
});

/* ---------- Reminders ---------- */

function makeButton(label, className, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

// A hand-drawn card in the corner. It stays until you answer it.
function showToast(item) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'alert');
  toast.style.setProperty('--c', 'var(--' + item.type + ')');

  const title = document.createElement('div');
  title.className = 'toast-title';
  title.textContent = 'Reminder';

  const text = document.createElement('div');
  text.className = 'toast-text';
  text.textContent = item.text;

  const actions = document.createElement('div');
  actions.className = 'toast-actions';

  actions.appendChild(makeButton(item.type === 'task' ? 'Done' : 'Got it', 'primary', function () {
    if (item.type === 'task') {
      item.status = 'done';
      saveItems();
      renderAll();
    }
    toast.remove();
  }));

  actions.appendChild(makeButton('Snooze 10 min', '', function () {
    item.remindAt = Date.now() + 10 * 60 * 1000;
    item.reminded = false;
    saveItems();
    renderAll();
    toast.remove();
  }));

  toast.appendChild(title);
  toast.appendChild(text);
  toast.appendChild(actions);
  document.querySelector('#toasts').appendChild(toast);
}

// A small card in the corner with some buttons. It closes itself after a while.
function showCard(titleText, message, buttons, seconds) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.setProperty('--c', 'var(--note)');

  const title = document.createElement('div');
  title.className = 'toast-title';
  title.textContent = titleText;

  const text = document.createElement('div');
  text.className = 'toast-text';
  text.textContent = message;

  const actions = document.createElement('div');
  actions.className = 'toast-actions';
  buttons.forEach(function (b) {
    actions.appendChild(makeButton(b.label, b.className, function () {
      toast.remove();
      if (b.onClick) b.onClick();
    }));
  });

  toast.appendChild(title);
  toast.appendChild(text);
  toast.appendChild(actions);
  document.querySelector('#toasts').appendChild(toast);
  setTimeout(function () { toast.remove(); }, seconds * 1000);
  return toast;
}

// A plain message (for example, when saving fails).
function showMessage(message) {
  showCard('Heads up', message, [{ label: 'OK', className: 'primary' }], 12);
}

// After a delete: bring the item back, in the same place, for a few seconds.
function offerUndo(item, index) {
  const shown = item.text.length > 40 ? item.text.slice(0, 40) + '\u2026' : item.text;
  showCard('Deleted', '\u201C' + shown + '\u201D', [{
    label: 'Undo',
    className: 'primary',
    onClick: function () {
      if (items.some(function (entry) { return entry.id === item.id; })) return;   // already back
      items.splice(Math.min(index, items.length), 0, item);
      saveItems();
      renderAll();
    }
  }], 7);
}

// The card always shows. A system notification is added when the tab is in the background.
function notify(item) {
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    new Notification('Nearline reminder', { body: item.text, tag: String(item.id) });
  }
  showToast(item);
}

function checkReminders() {
  const now = Date.now();
  items.forEach(function (item) {
    const isDue = item.remindAt !== null && item.remindAt <= now;
    if (isDue && item.status !== 'done' && !item.reminded) {
      notify(item);
      item.reminded = true;
      saveItems();
    }
  });
}

/* ---------- Start ---------- */

renderAll();
checkReminders();
setInterval(checkReminders, 30000);