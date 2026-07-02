// ──────────────────────────────────────────────────────────────────────────────
// MOCK FIREBASE — local-only stand-in for the Firebase Realtime Database SDK.
// Nothing here ever leaves the visitor's browser: the whole "database" is a
// single JSON blob in localStorage. No network calls, no real project.
// Implements just the slice of the firebase-compat API this app uses:
// initializeApp / database().ref(path).on('value',cb)/.child()/.set()/.update()/.remove()/.push()
// ──────────────────────────────────────────────────────────────────────────────
(function () {
  var LS_KEY = 'demo-fb-tree-v1';
  var listeners = {}; // pathStr -> [cb, ...]

  function seedTree() {
    var now = Date.now();
    var day = 86400000;
    return {
      tasks: {
        'seed-ht-1': { id: 'seed-ht-1', text: 'Take out recycling', cat: 'house', priority: 'normal', type: 'repeat', freq: 'weekly', completions: [now - 6 * day, now - 13 * day], nextDue: now - day, at: now - 20 * day, urgent: false, todoistId: null },
        'seed-ht-2': { id: 'seed-ht-2', text: 'Refill water filter', cat: 'house', priority: 'normal', type: 'once', done: false, completions: [], nextDue: null, at: now - 3 * day, urgent: true, todoistId: null },
        'seed-ht-3': { id: 'seed-ht-3', text: 'Review monthly budget', cat: 'money', priority: 'high', type: 'repeat', freq: 'monthly', completions: [now - 28 * day], nextDue: now + 2 * day, at: now - 40 * day, urgent: false, todoistId: null },
        'seed-ht-4': { id: 'seed-ht-4', text: 'Cancel unused subscription', cat: 'money', priority: 'normal', type: 'once', done: true, completions: [], nextDue: null, at: now - 10 * day, urgent: false, todoistId: null },
        'seed-ht-5': { id: 'seed-ht-5', text: 'Evening walk', cat: 'health', priority: 'normal', type: 'repeat', freq: 'daily', completions: [now - 1 * day, now - 2 * day, now - 4 * day], nextDue: now - 0.2 * day, at: now - 15 * day, urgent: false, todoistId: null },
        'seed-ht-6': { id: 'seed-ht-6', text: 'Book annual checkup', cat: 'health', priority: 'high', type: 'once', done: false, completions: [], nextDue: null, at: now - 5 * day, urgent: false, todoistId: null }
      },
      'inboxzen-emails': {
        'seed-em-1': { id: 'seed-em-1', sender: 'Landlord', subject: 'Lease renewal — sign by end of month', priority: 'urgent', dateReceived: new Date(now - 3 * day).toLocaleDateString('en-CA'), dateAdded: now - 3 * day },
        'seed-em-2': { id: 'seed-em-2', sender: 'Dentist Office', subject: 'Reschedule cleaning appointment', priority: 'needs-reply', dateReceived: new Date(now - 1 * day).toLocaleDateString('en-CA'), dateAdded: now - 1 * day },
        'seed-em-3': { id: 'seed-em-3', sender: 'Insurance Co', subject: 'Waiting on claim update', priority: 'waiting', dateReceived: new Date(now - 5 * day).toLocaleDateString('en-CA'), dateAdded: now - 5 * day },
        'seed-em-4': { id: 'seed-em-4', sender: 'HOA', subject: 'Confirmed pool maintenance schedule', priority: 'done', dateReceived: new Date(now - 8 * day).toLocaleDateString('en-CA'), dateAdded: now - 8 * day }
      },
      gamification: {
        ledger: {
          'seed-l1': { ts: now - 6 * day, pts: 15, kind: 'loot', rarity: 'rare', label: 'Rare Find' },
          'seed-l2': { ts: now - 4 * day, pts: 20, kind: 'bounty', label: 'Overdue Bounty' },
          'seed-l3': { ts: now - 2 * day, pts: 20, kind: 'quest', label: 'Quest Reward' }
        },
        streak: { frozenDates: {} },
        quests: { claimed: {} }
      }
    };
  }

  var root = null;

  function loadRoot() {
    if (root) return root;
    try {
      var raw = localStorage.getItem(LS_KEY);
      root = raw ? JSON.parse(raw) : seedTree();
    } catch (e) {
      root = seedTree();
    }
    if (!raw_isValid(root)) root = seedTree();
    saveRoot();
    return root;
  }
  function raw_isValid(v) { return v && typeof v === 'object'; }

  function saveRoot() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(root)); } catch (e) {}
  }

  function getAtPath(segs) {
    var node = loadRoot();
    for (var i = 0; i < segs.length; i++) {
      if (node === null || node === undefined || typeof node !== 'object') return undefined;
      node = node[segs[i]];
    }
    return node === undefined ? null : node;
  }

  function setAtPath(segs, value) {
    if (segs.length === 0) { root = value; saveRoot(); return; }
    loadRoot();
    var node = root;
    for (var i = 0; i < segs.length - 1; i++) {
      var seg = segs[i];
      if (typeof node[seg] !== 'object' || node[seg] === null) node[seg] = {};
      node = node[seg];
    }
    var last = segs[segs.length - 1];
    if (value === null || value === undefined) delete node[last];
    else node[last] = value;
    saveRoot();
  }

  function notify(segs) {
    var pathStr = segs.join('/');
    Object.keys(listeners).forEach(function (lp) {
      if (lp === pathStr || pathStr.indexOf(lp + '/') === 0 || lp.indexOf(pathStr + '/') === 0) {
        var lsegs = lp ? lp.split('/') : [];
        var val = getAtPath(lsegs);
        listeners[lp].forEach(function (cb) { cb({ val: function () { return val === undefined ? null : val; } }); });
      }
    });
  }

  function Ref(segs) { this.segs = segs; }
  Ref.prototype.child = function (rel) {
    var parts = String(rel).split('/').filter(Boolean);
    return new Ref(this.segs.concat(parts));
  };
  Ref.prototype.on = function (event, cb) {
    if (event !== 'value') return;
    var key = this.segs.join('/');
    listeners[key] = listeners[key] || [];
    listeners[key].push(cb);
    // Real Firebase always fires the first 'value' callback asynchronously
    // (after a network round-trip). App init code relies on that ordering
    // (e.g. registers listeners before later top-level consts are assigned),
    // so defer here too instead of calling cb() synchronously.
    Promise.resolve().then(function () {
      var val = getAtPath(this.segs);
      cb({ val: function () { return val === undefined ? null : val; } });
    }.bind(this));
  };
  Ref.prototype.set = function (value) {
    setAtPath(this.segs, value === undefined ? null : value);
    notify(this.segs);
    return Promise.resolve();
  };
  Ref.prototype.update = function (updates) {
    var cur = getAtPath(this.segs);
    if (typeof cur !== 'object' || cur === null) cur = {};
    var merged = Object.assign({}, cur, updates);
    setAtPath(this.segs, merged);
    notify(this.segs);
    return Promise.resolve();
  };
  Ref.prototype.remove = function () {
    setAtPath(this.segs, null);
    notify(this.segs);
    return Promise.resolve();
  };
  Ref.prototype.push = function (value) {
    var key = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    var childRef = this.child(key);
    if (value !== undefined) childRef.set(value);
    childRef.key = key;
    return childRef;
  };

  window.firebase = {
    apps: [],
    initializeApp: function () { this.apps = [{ demo: true }]; },
    database: function () {
      return { ref: function (path) { return new Ref(String(path).split('/').filter(Boolean)); } };
    }
  };
})();
