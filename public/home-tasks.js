// ──────────────────────────────────────────────────────────────────────────────
// DATA
// ──────────────────────────────────────────────────────────────────────────────

// mock firebase — see /mock-firebase.js, purely local to this browser
if (!firebase.apps.length) firebase.initializeApp({ demo: true });
var tasksRef = firebase.database().ref('tasks');

var items = [];

function persist() {
  var obj = {};
  items.forEach(function(item) { obj[item.id] = item; });
  tasksRef.set(Object.keys(obj).length > 0 ? obj : null);
}

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }

var CAT = {
  house:  { label: 'House',     dot: 'dot-house',  bar: 'bar-house',  color: 'var(--house)'  },
  money:  { label: 'Financial', dot: 'dot-money',  bar: 'bar-money',  color: 'var(--money)'  },
  health: { label: 'Health',    dot: 'dot-health', bar: 'bar-health', color: 'var(--health)' },
};

var FREQ_LABEL = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };

function monthStart() {
  var d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d.getTime();
}
function monthEnd() {
  var d = new Date(); d.setMonth(d.getMonth()+1); d.setDate(0); d.setHours(23,59,59,999);
  return d.getTime();
}

function isDue(item) {
  if (item.type === 'once') return !item.done;
  if (!item.nextDue) return true;
  return item.nextDue <= Date.now();
}

function freqMs(freq) {
  return { daily: 86400000, weekly: 604800000, monthly: 30*86400000 }[freq] || 86400000;
}

// ──────────────────────────────────────────────────────────────────────────────
// PAGE NAV
// ──────────────────────────────────────────────────────────────────────────────

function showPage(name) {
  document.querySelectorAll('.ht-page').forEach(function(p) { p.classList.remove('active'); });
  document.querySelectorAll('.ht-tab').forEach(function(t) { t.classList.remove('active'); });
  document.getElementById('page-' + name).classList.add('active');
  document.querySelectorAll('.ht-tab').forEach(function(t) {
    if (t.textContent.toLowerCase().includes(name === 'dashboard' ? 'dash' : 'task')) t.classList.add('active');
  });
  render();
}

// ──────────────────────────────────────────────────────────────────────────────
// RENDER
// ──────────────────────────────────────────────────────────────────────────────

function render() {
  renderUrgent();
  renderRightNow();
  renderMonthly();
  renderOverall();
  renderTasks();
  renderClear();
}

function renderUrgent() {
  var el = document.getElementById('urgentSection');
  var urgent = items.find(function(i) { return i.urgent; });

  if (!urgent) {
    el.innerHTML = '<div class="ht-urgent-none">No urgent task set — tap 🚩 on any task to mark it</div>';
    return;
  }

  var done = isDoneNow(urgent);
  el.innerHTML =
    '<div class="ht-urgent-banner ' + (done ? 'complete' : 'pending') + '">' +
      '<div style="font-size:22px">' + (done ? '✅' : '🚨') + '</div>' +
      '<div class="ht-urgent-info">' +
        '<div class="ht-urgent-text">' + esc(urgent.text) + '</div>' +
        '<div class="ht-urgent-badge ' + (done ? 'complete' : 'pending') + '">' +
          (done ? 'Done — great work' : 'Needs doing this month') + ' · ' + CAT[urgent.cat].label +
        '</div>' +
      '</div>' +
      '<button class="ht-check ' + (done ? 'checked' : '') + '" onclick="toggle(\'' + urgent.id + '\')"></button>' +
    '</div>';
}

function renderRightNow() {
  var el = document.getElementById('rightNow');
  var due = items.filter(function(i) { return isDue(i); });
  var top = due.filter(function(i) { return i.priority === 'high'; })
    .concat(due.filter(function(i) { return i.priority === 'normal'; }))
    .slice(0, 3);

  if (!top.length) {
    el.innerHTML = '<div class="ht-empty-card">Nothing pressing right now. Nice.</div>';
    return;
  }

  el.innerHTML = top.map(function(item) {
    return '<div class="ht-focus-card">' +
      '<span class="ht-dot ' + CAT[item.cat].dot + '"></span>' +
      '<div class="ht-focus-info">' +
        '<div class="ht-focus-text">' + esc(item.text) + '</div>' +
        '<div class="ht-focus-meta">' + CAT[item.cat].label + (item.type==='repeat' ? ' · ' + FREQ_LABEL[item.freq] : '') + '</div>' +
      '</div>' +
      '<button class="ht-check ' + (isDoneNow(item) ? 'checked' : '') + '" onclick="toggle(\'' + item.id + '\')"></button>' +
    '</div>';
  }).join('');
}

function isDoneNow(item) {
  if (item.type === 'once') return item.done;
  return item.nextDue && item.nextDue > Date.now();
}

function renderMonthly() {
  var el = document.getElementById('monthlyBars');
  var ms = monthStart(), me = monthEnd();
  var now = new Date();
  var monthName = now.toLocaleString('default', { month: 'long' });

  el.innerHTML = ['house','money','health'].map(function(cat) {
    var catItems = items.filter(function(i) { return i.cat === cat; });
    var total = 0, done = 0;

    catItems.forEach(function(item) {
      if (item.type === 'once') {
        if (item.at >= ms) { total++; if (item.done) done++; }
      } else {
        var completions = (item.completions || []).filter(function(t) { return t >= ms && t <= me; }).length;
        var expected = expectedThisMonth(item);
        total += expected;
        done  += Math.min(completions, expected);
      }
    });

    var pct = total > 0 ? Math.round((done / total) * 100) : 0;
    var width = total > 0 ? (done / total * 100) : 0;

    return '<div class="ht-prog-card">' +
      '<div class="ht-prog-top">' +
        '<div class="ht-prog-title">' +
          '<span class="ht-dot ' + CAT[cat].dot + '"></span>' +
          CAT[cat].label +
        '</div>' +
        '<div class="ht-prog-nums"><strong>' + pct + '%</strong> · ' + done + '/' + total + ' this month</div>' +
      '</div>' +
      '<div class="ht-bar-wrap">' +
        '<div class="ht-bar-fill ' + CAT[cat].bar + '" style="width:' + width + '%"></div>' +
      '</div>' +
      '<div class="ht-bar-labels"><span>' + monthName + '</span><span>' + (total > 0 ? total + ' tasks' : 'No tasks yet') + '</span></div>' +
    '</div>';
  }).join('');
}

function expectedThisMonth(item) {
  if (!item.freq) return 1;
  var days = new Date(new Date().getFullYear(), new Date().getMonth()+1, 0).getDate();
  return Math.max(1, { daily: days, weekly: Math.round(days/7), monthly: 1 }[item.freq] || 1);
}

function renderOverall() {
  var total = items.length;
  var done  = items.filter(function(i) { return i.type === 'once' ? i.done : (i.completions||[]).length > 0; }).length;
  var pct   = total > 0 ? Math.round((done / total) * 100) : 0;

  var circ = 226.2;
  var offset = circ - (pct / 100) * circ;
  document.getElementById('donutArc').setAttribute('stroke-dashoffset', offset);
  document.getElementById('donutPct').textContent = pct + '%';

  var catStats = ['house','money','health'].map(function(cat) {
    var n = items.filter(function(i) { return i.cat === cat; }).length;
    return '<div class="ht-stat-row">' +
      '<span class="ht-dot ' + CAT[cat].dot + '"></span>' +
      '<span style="font-size:14px">' + CAT[cat].label + '</span>' +
      '<span style="margin-left:auto;font-size:14px;color:var(--ht-muted)">' + n + ' task' + (n!==1?'s':'') + '</span>' +
    '</div>';
  }).join('');

  document.getElementById('overallStats').innerHTML = catStats;
  document.getElementById('allTimeSub').textContent =
    total > 0 ? (done + ' of ' + total + ' tasks completed all time') : 'Add your first task to get started';
}

function renderTasks() {
  var el = document.getElementById('taskBlocks');
  el.innerHTML = ['house','money','health'].map(function(cat) {
    var mine = items.filter(function(i) { return i.cat === cat; });
    var active = mine.filter(function(i) { return isDue(i); });
    var inactive = mine.filter(function(i) { return !isDue(i); });
    var sorted = active.filter(function(i) { return i.priority === 'high'; })
      .concat(active.filter(function(i) { return i.priority === 'normal'; }))
      .concat(inactive);

    var rows = sorted.length
      ? sorted.map(function(item) {
          var doneNow = isDoneNow(item);
          var repeatInfo = item.type === 'repeat'
            ? '<span class="ht-repeat-badge">' + FREQ_LABEL[item.freq] + '</span>' : '';
          var highTag = item.priority === 'high' && !doneNow
            ? '<span class="ht-high-tag">High</span>' : '';
          var completionCount = (item.completions||[]).length;
          var sub = item.type === 'repeat'
            ? (completionCount + ' completion' + (completionCount!==1?'s':'') + ' total')
            : (item.done ? 'Done' : '');

          return '<div class="ht-task ' + (doneNow ? 'done-task' : '') + '">' +
            '<button class="ht-check ' + (doneNow ? 'checked' : '') + '" onclick="toggle(\'' + item.id + '\')"></button>' +
            '<div class="ht-task-body">' +
              '<div class="ht-task-text">' + esc(item.text) + repeatInfo + highTag + '</div>' +
              (sub ? '<div class="ht-task-sub">' + sub + '</div>' : '') +
            '</div>' +
            '<div class="ht-task-actions">' +
              '<button class="ht-flag-btn ' + (item.urgent ? 'active' : '') + '" onclick="setUrgent(\'' + item.id + '\')" title="' + (item.urgent ? 'Remove urgent' : 'Mark as urgent this month') + '">🚩</button>' +
              '<button class="ht-action-btn" onclick="openEdit(\'' + item.id + '\')" title="Edit task">✏️</button>' +
              '<button class="ht-action-btn del" onclick="deleteTask(\'' + item.id + '\')" title="Delete task">✕</button>' +
            '</div>' +
          '</div>';
        }).join('')
      : '<div class="ht-empty-note">Nothing here yet</div>';

    return '<div class="ht-cat-block">' +
      '<div class="ht-cat-head">' +
        '<div class="ht-cat-title"><span class="ht-dot ' + CAT[cat].dot + '"></span>' + CAT[cat].label + '</div>' +
        '<button class="ht-add-btn" onclick="openModal(\'' + cat + '\')">+</button>' +
      '</div>' +
      '<div class="ht-task-list">' + rows + '</div>' +
    '</div>';
  }).join('');
}

function renderClear() {
  var n = items.filter(function(i) { return i.type === 'once' && i.done; }).length;
  var el = document.getElementById('clearArea');
  el.innerHTML = n
    ? '<button class="ht-clear-btn" onclick="clearDone()">Remove ' + n + ' completed one-off task' + (n>1?'s':'') + '</button>'
    : '';
}

// ──────────────────────────────────────────────────────────────────────────────
// ACTIONS
// ──────────────────────────────────────────────────────────────────────────────

function toggle(id) {
  items = items.map(function(item) {
    if (item.id !== id) return item;

    if (item.type === 'once') {
      return Object.assign({}, item, { done: !item.done });
    }

    var completions = item.completions || [];
    var wasDone = item.nextDue && item.nextDue > Date.now();

    if (wasDone) {
      return Object.assign({}, item, { completions: completions.slice(0, -1), nextDue: null });
    } else {
      var now = Date.now();
      return Object.assign({}, item, {
        completions: completions.concat([now]),
        nextDue: now + freqMs(item.freq),
      });
    }
  });
  persist();
  render();
}

function setUrgent(id) {
  items = items.map(function(i) { return Object.assign({}, i, { urgent: i.id === id ? !i.urgent : false }); });
  persist();
  render();
}

function clearDone() {
  items = items.filter(function(i) { return !(i.type === 'once' && i.done); });
  persist();
  render();
}

function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  items = items.filter(function(i) { return i.id !== id; });
  persist();
  render();
}

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ──────────────────────────────────────────────────────────────────────────────
// MODAL
// ──────────────────────────────────────────────────────────────────────────────

var activeCat = 'house';
var activePri = 'normal';
var activeType = 'once';
var activeFreq = 'weekly';
var editingId = null;

function openModal(cat) {
  editingId = null;
  activeCat = cat; activePri = 'normal'; activeType = 'once'; activeFreq = 'weekly';
  document.getElementById('htTextInput').value = '';
  document.getElementById('htModalTitle').textContent = 'Add task';
  document.getElementById('htSaveBtn').textContent = 'Add task';
  refreshModalUI();
  document.getElementById('htOverlay').classList.add('open');
  setTimeout(function() { document.getElementById('htTextInput').focus(); }, 80);
}

function openEdit(id) {
  var item = items.find(function(i) { return i.id === id; });
  if (!item) return;
  editingId = id;
  activeCat = item.cat;
  activePri = item.urgent ? 'urgent' : item.priority;
  activeType = item.type;
  activeFreq = item.freq || 'weekly';
  document.getElementById('htTextInput').value = item.text;
  document.getElementById('htModalTitle').textContent = 'Edit task';
  document.getElementById('htSaveBtn').textContent = 'Save changes';
  refreshModalUI();
  document.getElementById('htOverlay').classList.add('open');
  setTimeout(function() { document.getElementById('htTextInput').focus(); }, 80);
}

function refreshModalUI() {
  document.querySelectorAll('[data-ht-c]').forEach(function(b) {
    b.classList.toggle('sel-' + b.dataset.htC, b.dataset.htC === activeCat);
  });
  document.getElementById('htPriN').className = 'ht-opt-btn' + (activePri==='normal' ? ' sel-normal' : '');
  document.getElementById('htPriH').className = 'ht-opt-btn' + (activePri==='high'   ? ' sel-high'   : '');
  document.getElementById('htPriU').className = 'ht-opt-btn' + (activePri==='urgent' ? ' sel-urgent'  : '');
  document.getElementById('htTypeOnce').className   = 'ht-opt-btn' + (activeType==='once'   ? ' sel-once'   : '');
  document.getElementById('htTypeRepeat').className = 'ht-opt-btn' + (activeType==='repeat' ? ' sel-repeat' : '');
  document.getElementById('htFreqRow').className = 'ht-freq-row' + (activeType==='repeat' ? '' : ' freq-hide');
  document.querySelectorAll('[data-ht-f]').forEach(function(b) {
    b.classList.toggle('sel-repeat', b.dataset.htF === activeFreq);
  });
}

function pickCat(c)  { activeCat  = c; refreshModalUI(); }
function pickPri(p)  { activePri  = p; refreshModalUI(); }
function pickType(t) { activeType = t; refreshModalUI(); }
function pickFreq(f) { activeFreq = f; refreshModalUI(); }

function overlayClick(e) {
  if (e.target === document.getElementById('htOverlay')) closeModal();
}
function closeModal() { document.getElementById('htOverlay').classList.remove('open'); }
function inputKey(e) { if (e.key==='Enter') save(); if (e.key==='Escape') closeModal(); }

function save() {
  var text = document.getElementById('htTextInput').value.trim();
  if (!text) return;

  var isUrgent = activePri === 'urgent';
  var realPriority = isUrgent ? 'high' : activePri;

  if (editingId) {
    if (isUrgent) items = items.map(function(i) { return Object.assign({}, i, { urgent: false }); });
    items = items.map(function(item) {
      if (item.id !== editingId) return item;
      return Object.assign({}, item, {
        text: text, cat: activeCat, priority: realPriority,
        type: activeType, freq: activeType === 'repeat' ? activeFreq : null,
        urgent: isUrgent,
      });
    });
    editingId = null;
  } else {
    if (isUrgent) items = items.map(function(i) { return Object.assign({}, i, { urgent: false }); });
    items.push({
      id: uid(), text: text, cat: activeCat, priority: realPriority,
      type: activeType, freq: activeType==='repeat' ? activeFreq : null,
      done: false, completions: [], nextDue: null, at: Date.now(),
      urgent: isUrgent,
    });
  }
  persist();
  closeModal();
  render();
}

// ──────────────────────────────────────────────────────────────────────────────
// EXPORT
// ──────────────────────────────────────────────────────────────────────────────

function exportCSV() {
  var headers = ['Task', 'Category', 'Priority', 'Type', 'Frequency', 'Status', 'Urgent This Month', 'Times Completed', 'Date Added'];

  var rows = items.map(function(item) {
    var status = isDoneNow(item) ? 'Done' : 'Pending';
    var freq   = item.type === 'repeat' ? FREQ_LABEL[item.freq] : '';
    var date   = new Date(item.at).toLocaleDateString();
    var completions = (item.completions || []).length;
    var priority = item.priority.charAt(0).toUpperCase() + item.priority.slice(1);

    return [
      item.text,
      CAT[item.cat].label,
      priority,
      item.type === 'repeat' ? 'Repeating' : 'One-off',
      freq,
      status,
      item.urgent ? 'Yes' : 'No',
      completions,
      date,
    ].map(function(cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(',');
  });

  var csv = [headers.join(',')].concat(rows).join('\n');
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  var month = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  a.href     = url;
  a.download = 'Focus Tasks - ' + month + '.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// ──────────────────────────────────────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────────────────────────────────────

var migrated = false;
tasksRef.on('value', function(snapshot) {
  var val = snapshot.val();
  if (!val && !migrated) {
    migrated = true;
    try {
      var local = JSON.parse(localStorage.getItem('focus-v2') || '[]');
      if (local.length > 0) {
        items = local;
        persist();
        return;
      }
    } catch(e) {}
  }
  migrated = true;
  items = val ? Object.values(val).sort(function(a, b) { return a.at - b.at; }) : [];
  render();
});
