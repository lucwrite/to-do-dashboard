// ──────────────────────────────────────────────────────────────────────────────
// DEMO TODOIST — local-only stand-in for the real Todoist API calls.
// No network requests, no token. Everything lives in localStorage, scoped to
// the visitor's own browser, seeded with fake sample projects/tasks on first
// load. Mirrors the shape app.js expects back from /api/projects,/api/tasks,
// /api/completed,/api/close/[id].
// ──────────────────────────────────────────────────────────────────────────────
(function () {
  var LS_KEY = 'demo-todoist-v1';
  var EMAIL_PROJECT_ID = 'demo-email-project';

  function seedDB() {
    var now = Date.now();
    var day = 86400000;
    var iso = function (offsetDays, hour) {
      var d = new Date(now - offsetDays * day);
      d.setHours(hour || 10, 0, 0, 0);
      return d.toISOString();
    };
    var dateStr = function (offsetDays) {
      return new Date(now + offsetDays * day).toLocaleDateString('en-CA');
    };

    var projects = [
      { id: 'inbox', name: 'Inbox', is_inbox_project: true },
      { id: 'proj-personal', name: 'Personal' },
      { id: 'proj-work', name: 'Work' },
      { id: 'proj-groceries', name: 'Groceries' },
      { id: 'proj-home', name: 'Home' },
      { id: EMAIL_PROJECT_ID, name: 'Email Triage' }
    ];

    var tasks = [
      { id: 'seed-t1', content: 'Renew car registration', project_id: 'proj-personal', due: dateStr(-3), priority: 3 },
      { id: 'seed-t2', content: 'Finish quarterly report', project_id: 'proj-work', due: dateStr(0), priority: 4 },
      { id: 'seed-t3', content: 'Pick up dry cleaning', project_id: 'proj-personal', due: dateStr(1), priority: 1 },
      { id: 'seed-t4', content: 'Plan weekend trip', project_id: 'proj-personal', due: dateStr(6), priority: 1 },
      { id: 'seed-t5', content: 'Reply to team feedback thread', project_id: 'proj-work', due: null, priority: 2 },
      { id: 'seed-t6', content: 'Buy milk, eggs, bread', project_id: 'proj-groceries', due: dateStr(0), priority: 1 },
      { id: 'seed-t7', content: 'Buy coffee filters', project_id: 'proj-groceries', due: null, priority: 1 },
      { id: 'seed-t8', content: 'Fix leaky faucet', project_id: 'proj-home', due: dateStr(-2), priority: 3 },
      { id: 'seed-t9', content: 'Schedule HVAC service', project_id: 'proj-home', due: dateStr(2), priority: 2 },
      { id: 'seed-t10', content: 'Reply to landlord about lease renewal', project_id: EMAIL_PROJECT_ID, due: null, priority: 3 }
    ];

    var completed = [
      { project_id: 'proj-work', task_id: 'seed-c1', content: 'Send invoice to client', completed_at: iso(1, 9) },
      { project_id: 'proj-personal', task_id: 'seed-c2', content: 'Pay credit card bill', completed_at: iso(1, 14) },
      { project_id: 'proj-groceries', task_id: 'seed-c3', content: 'Weekly grocery run', completed_at: iso(2, 11) },
      { project_id: 'proj-home', task_id: 'seed-c4', content: 'Mow the lawn', completed_at: iso(2, 16) },
      { project_id: 'proj-work', task_id: 'seed-c5', content: 'Team standup notes', completed_at: iso(3, 9) },
      { project_id: 'proj-personal', task_id: 'seed-c6', content: 'Call mom', completed_at: iso(3, 19) },
      { project_id: 'proj-work', task_id: 'seed-c7', content: 'Code review for teammate', completed_at: iso(4, 10) },
      { project_id: 'proj-home', task_id: 'seed-c8', content: 'Clean kitchen', completed_at: iso(5, 8) },
      { project_id: 'proj-groceries', task_id: 'seed-c9', content: 'Order pet food', completed_at: iso(6, 12) },
      { project_id: 'proj-personal', task_id: 'seed-c10', content: 'Renew gym membership', completed_at: iso(7, 17) },
      { project_id: 'proj-work', task_id: 'seed-c11', content: 'Draft project proposal', completed_at: iso(8, 10) },
      { project_id: 'proj-home', task_id: 'seed-c12', content: 'Replace air filter', completed_at: iso(9, 13) },
      { project_id: 'proj-personal', task_id: 'seed-c13', content: 'Book dentist appointment', completed_at: iso(10, 9) },
      { project_id: 'proj-work', task_id: 'seed-c14', content: 'Update resume', completed_at: iso(12, 15) },
      { project_id: 'proj-groceries', task_id: 'seed-c15', content: 'Restock pantry staples', completed_at: iso(13, 11) }
    ];

    return { projects: projects, tasks: tasks, completed: completed };
  }

  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var db = JSON.parse(raw);
        if (db && db.projects && db.tasks && db.completed) return db;
      }
    } catch (e) {}
    var seeded = seedDB();
    save(seeded);
    return seeded;
  }

  function save(db) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch (e) {}
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  window.DemoTodoist = {
    EMAIL_PROJECT_ID: EMAIL_PROJECT_ID,
    getProjects: function () { return Promise.resolve(load().projects); },
    getTasks: function () { return Promise.resolve(load().tasks); },
    getCompleted: function () {
      var since = Date.now() - 60 * 86400000;
      var items = load().completed.filter(function (t) { return new Date(t.completed_at).getTime() >= since; });
      return Promise.resolve({ items: items });
    },
    addTask: function (payload) {
      var db = load();
      var task = {
        id: uid('t'),
        content: payload.content,
        project_id: payload.project_id || 'proj-personal',
        due: payload.due_date || null,
        priority: payload.priority || 1
      };
      db.tasks.push(task);
      save(db);
      return Promise.resolve(task);
    },
    closeTask: function (id) {
      var db = load();
      var idx = db.tasks.findIndex(function (t) { return t.id === id; });
      if (idx >= 0) {
        var task = db.tasks[idx];
        db.tasks.splice(idx, 1);
        db.completed.push({ project_id: task.project_id, task_id: task.id, content: task.content, completed_at: new Date().toISOString() });
        save(db);
      }
      return Promise.resolve();
    }
  };
})();
