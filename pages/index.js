import Head from 'next/head';
import Script from 'next/script';

export default function Home() {
  return (
    <>
      <Head>
        <title>Todoist Dashboard — Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>{`
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #111118; color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; min-height: 100vh; }

header { background: #1c1c2e; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.1); position: sticky; top: 0; z-index: 10; }
header h1 { font-size: 18px; font-weight: 800; color: #f8fafc; }
#updated { font-size: 11px; color: #94a3b8; margin-top: 2px; }
.hdr-btn { background: rgba(99,102,241,0.2); border: 1px solid rgba(99,102,241,0.5); border-radius: 9px; padding: 8px 14px; color: #c7d2fe; font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit; }

.tabs { display: flex; background: #1c1c2e; border-bottom: 1px solid rgba(255,255,255,0.1); padding: 0 16px; position: sticky; top: 53px; z-index: 9; }
.tab { padding: 12px 20px; font-size: 14px; font-weight: 700; color: #94a3b8; cursor: pointer; border-bottom: 2.5px solid transparent; transition: color 0.15s; user-select: none; }
.tab.active { color: #c7d2fe; border-bottom-color: #6366f1; }

main { max-width: 900px; margin: 0 auto; padding: 18px 16px 60px; }
.err-box { background: rgba(220,38,38,0.15); border: 1px solid rgba(239,68,68,0.4); border-radius: 10px; padding: 12px 16px; color: #fca5a5; margin-bottom: 14px; font-size: 13px; }
#loading { text-align: center; padding: 60px 0; color: #94a3b8; }

/* ── TASKS TAB ── */
.proj-section { margin-bottom: 10px; background: #1c1c2e; border-radius: 14px; border: 1px solid rgba(255,255,255,0.1); overflow: hidden; }
.ps-hdr { display: flex; align-items: center; justify-content: space-between; padding: 13px 16px; border-bottom: 1px solid rgba(255,255,255,0.08); }
.ps-left { display: flex; align-items: center; gap: 10px; }
.mini-dial { position: relative; display: flex; align-items: center; justify-content: center; }
.mini-dial-lbl { position: absolute; font-size: 12px; font-weight: 800; }
.ps-name { font-size: 15px; font-weight: 800; color: #f8fafc; }
.ps-meta { font-size: 11px; color: #94a3b8; margin-top: 1px; }
.add-proj-btn { background: rgba(99,102,241,0.2); border: 1px solid rgba(99,102,241,0.5); border-radius: 8px; padding: 7px 13px; color: #c7d2fe; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; }
.add-proj-btn:active { transform: scale(0.96); }
.ps-tasks { }
.ps-empty { padding: 11px 16px; font-size: 13px; color: #64748b; }
.t-row { display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.06); transition: opacity 0.25s; }
.t-row:last-child { border-bottom: none; }
.t-body { flex: 1; min-width: 0; }
.t-title { font-size: 14px; color: #e2e8f0; line-height: 1.4; }
.t-due { font-size: 12px; color: #94a3b8; margin-top: 3px; }
.badge { display: inline-block; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; margin-left: 6px; vertical-align: middle; }
.badge.over { background: rgba(239,68,68,0.2); border: 1px solid rgba(239,68,68,0.5); color: #fca5a5; }
.badge.tod { background: rgba(249,115,22,0.2); border: 1px solid rgba(249,115,22,0.5); color: #fdba74; }
.done-btn { width: 34px; height: 34px; border-radius: 50%; border: 2px solid rgba(99,102,241,0.6); background: transparent; color: #a5b4fc; font-size: 15px; cursor: pointer; flex-shrink: 0; margin-left: 10px; transition: background 0.15s; font-family: inherit; }
.done-btn:hover { background: rgba(99,102,241,0.25); border-color: #6366f1; }
.done-btn:disabled { opacity: 0.35; cursor: default; }

/* ── STATS TAB ── */
.charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
@media(max-width:600px){ .charts-row { grid-template-columns: 1fr; } }
.card { background: #1c1c2e; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); padding: 14px 16px; }
.card-label { font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
.chart-wrap { position: relative; height: 160px; }
.dials-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px,1fr)); gap: 12px; }
.dial-card { background: #1c1c2e; border-radius: 14px; border: 1px solid rgba(255,255,255,0.1); padding: 20px 16px 16px; text-align: center; }
.big-dial { position: relative; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 10px; }
.big-dial-lbl { position: absolute; display: flex; flex-direction: column; align-items: center; }
.dial-pct { font-size: 22px; font-weight: 800; line-height: 1; }
.dial-sub { font-size: 10px; color: #94a3b8; margin-top: 2px; }
.dial-name { font-size: 13px; font-weight: 700; color: #f1f5f9; margin-bottom: 3px; }
.dial-detail { font-size: 11px; color: #94a3b8; }

/* ── MODAL ── */
.overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.75); z-index: 100; align-items: flex-end; }
.overlay.open { display: flex; }
.sheet { background: #1c1c2e; border-radius: 20px 20px 0 0; width: 100%; padding: 20px 20px 40px; border-top: 1px solid rgba(99,102,241,0.4); }
.sheet-hdr { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.sheet-title { font-size: 17px; font-weight: 800; color: #f8fafc; }
.x-btn { background: rgba(255,255,255,0.1); border: none; border-radius: 50%; width: 30px; height: 30px; font-size: 14px; cursor: pointer; color: #cbd5e1; font-family: inherit; }
.fg { margin-bottom: 12px; }
.fg label { display: block; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 5px; }
.fg input { width: 100%; padding: 13px 14px; background: rgba(255,255,255,0.07); border: 1.5px solid rgba(99,102,241,0.4); border-radius: 10px; color: #f1f5f9; font-size: 16px; font-family: inherit; outline: none; }
.fg input::placeholder { color: #64748b; }
.submit-btn { width: 100%; padding: 15px; border-radius: 11px; border: none; background: linear-gradient(135deg,#059669,#10b981); color: white; font-size: 16px; font-weight: 800; cursor: pointer; font-family: inherit; margin-top: 4px; }
.submit-btn:disabled { opacity: 0.5; cursor: default; }

/* ── INBOX TAB ── */
#pane-inbox { padding-bottom: 20px; }
.iz-stats { display:grid; grid-template-columns:190px 1fr 170px; gap:12px; margin-bottom:14px; }
.iz-scard { background:#1c1c2e; border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:14px 16px; }
.iz-scard-label { font-size:11px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#94a3b8; margin-bottom:10px; }
.iz-gauge-wrap { display:flex; flex-direction:column; align-items:center; }
.iz-hmap-grid { display:grid; grid-template-columns:22px repeat(7,1fr); gap:3px; align-items:center; }
.iz-hmap-dlabel { font-size:10px; font-weight:600; color:#94a3b8; text-align:center; }
.iz-hmap-rlabel { font-size:10px; color:#94a3b8; text-align:right; padding-right:3px; }
.iz-hmap-cell { height:26px; border-radius:4px; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; color:transparent; }
.iz-hmap-cell.has-data { color:rgba(255,255,255,.7); }
.iz-split-bar { height:14px; border-radius:7px; overflow:hidden; display:flex; background:rgba(255,255,255,0.05); margin-bottom:10px; }
.iz-split-seg { height:100%; }
.iz-split-leg { display:flex; flex-direction:column; gap:6px; }
.iz-split-leg-row { display:flex; align-items:center; gap:8px; font-size:12px; }
.iz-split-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
.iz-tabs { display:flex; gap:8px; margin-bottom:12px; }
.iz-tab { padding:6px 16px; border-radius:20px; border:1px solid rgba(255,255,255,0.15); background:transparent; color:#94a3b8; font-size:13px; font-weight:600; cursor:pointer; font-family:inherit; }
.iz-tab:hover { border-color:#6366f1; color:#e2e8f0; }
.iz-tab.active { background:#6366f1; border-color:#6366f1; color:#fff; }
.iz-tab-count { background:rgba(255,255,255,.2); border-radius:10px; padding:0 5px; font-size:11px; margin-left:3px; }
.iz-tab.active .iz-tab-count { background:rgba(0,0,0,.25); }
.iz-cards { display:flex; flex-direction:column; gap:8px; }
.iz-empty { text-align:center; padding:40px 20px; color:#64748b; font-size:14px; }
.iz-ecard { border-radius:10px; border:1px solid rgba(255,255,255,0.1); padding:12px 12px 12px 16px; display:grid; grid-template-columns:24px 1fr auto auto; gap:10px; align-items:center; position:relative; overflow:hidden; background:#1c1c2e; }
.iz-ecard::before { content:''; position:absolute; left:0; top:0; bottom:0; width:3px; }
.iz-ecard.p-urgent::before { background:#ff4444; }
.iz-ecard.p-needs-reply::before { background:#d4a017; }
.iz-ecard.p-waiting::before { background:#4488ff; }
.iz-ecard.p-done::before { background:#3fb950; }
.iz-ecard-icon { font-size:17px; }
.iz-ecard-info { min-width:0; }
.iz-ecard-sender { font-size:14px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px; color:#f1f5f9; }
.iz-ecard-subject { font-size:12px; color:#94a3b8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.iz-age-badge { font-size:11px; font-weight:700; padding:3px 9px; border-radius:20px; white-space:nowrap; }
.iz-age-0 { background:rgba(63,185,80,.15); color:#3fb950; }
.iz-age-1 { background:rgba(88,166,255,.15); color:#58a6ff; }
.iz-age-2 { background:rgba(212,160,23,.2); color:#d4a017; }
.iz-age-3 { background:rgba(255,100,0,.2); color:#ff8844; }
.iz-age-4 { background:rgba(255,68,68,.25); color:#ff6666; }
.iz-age-5p { background:rgba(255,68,68,.4); color:#ff4444; }
.iz-ecard-btns { display:flex; gap:4px; }
.iz-ibtn { background:transparent; border:1px solid rgba(255,255,255,0.12); border-radius:5px; color:#94a3b8; width:27px; height:27px; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:13px; font-family:inherit; }
.iz-ibtn:hover { background:rgba(255,255,255,0.07); color:#f1f5f9; }
.iz-add-btn { width:100%; margin-top:14px; padding:13px; background:rgba(99,102,241,0.15); border:1px solid rgba(99,102,241,0.4); border-radius:10px; color:#c7d2fe; font-size:14px; font-weight:700; cursor:pointer; font-family:inherit; }
.iz-add-btn:hover { background:rgba(99,102,241,0.28); }
.iz-psel { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; }
.iz-pbtn { padding:10px 4px 8px; border:2px solid rgba(255,255,255,0.12); border-radius:8px; background:rgba(255,255,255,0.04); color:#94a3b8; cursor:pointer; font-size:11px; font-weight:700; text-align:center; display:flex; flex-direction:column; align-items:center; gap:4px; line-height:1.2; font-family:inherit; }
.iz-pbtn .iz-pe { font-size:19px; }
.iz-pbtn:hover { border-color:#6366f1; color:#e2e8f0; }
.iz-pbtn.sel-urgent { border-color:#ff4444; background:rgba(255,68,68,.15); color:#ff4444; }
.iz-pbtn.sel-needs-reply { border-color:#d4a017; background:rgba(212,160,23,.15); color:#d4a017; }
.iz-pbtn.sel-waiting { border-color:#4488ff; background:rgba(68,136,255,.15); color:#4488ff; }
.iz-pbtn.sel-done { border-color:#3fb950; background:rgba(63,185,80,.15); color:#3fb950; }
@media(max-width:600px){ .iz-stats { grid-template-columns:1fr; } .iz-psel { grid-template-columns:repeat(2,1fr); } }

/* ── HOME TASKS TAB ── */
:root { --ht-house:#e8923a; --ht-house-bg:rgba(232,146,58,0.15); --ht-money:#34c478; --ht-money-bg:rgba(52,196,120,0.15); --ht-health:#a78bfa; --ht-health-bg:rgba(167,139,250,0.15); }
.ht-urgent-banner { border-radius:12px; padding:14px 16px; display:flex; align-items:center; gap:12px; border:1.5px solid; margin-bottom:16px; }
.ht-urgent-banner.pending { background:rgba(239,68,68,0.1); border-color:rgba(239,68,68,0.4); }
.ht-urgent-banner.complete { background:rgba(52,196,120,0.1); border-color:rgba(52,196,120,0.4); }
.ht-urgent-info { flex:1; min-width:0; }
.ht-urgent-text { font-size:15px; font-weight:600; color:#e2e8f0; }
.ht-urgent-badge { font-size:10px; font-weight:700; letter-spacing:1.2px; text-transform:uppercase; margin-top:3px; }
.ht-urgent-badge.pending { color:#fca5a5; }
.ht-urgent-badge.complete { color:#34c478; }
.ht-urgent-none { background:#1c1c2e; border-radius:12px; padding:12px 16px; font-size:13px; color:#64748b; border:1.5px dashed rgba(255,255,255,0.1); text-align:center; margin-bottom:16px; }
.ht-section-hdr { font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:1px; margin:18px 0 8px; }
.ht-empty-card { background:#1c1c2e; border-radius:12px; padding:14px 16px; font-size:13px; color:#64748b; border:1px solid rgba(255,255,255,0.08); text-align:center; margin-bottom:10px; }
.ht-cat-block { background:#1c1c2e; border-radius:14px; border:1px solid rgba(255,255,255,0.1); overflow:hidden; margin-bottom:10px; }
.ht-cat-head { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid rgba(255,255,255,0.07); }
.ht-cat-title { display:flex; align-items:center; gap:7px; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.3px; color:#94a3b8; }
.ht-add-cat-btn { background:rgba(99,102,241,0.2); border:1px solid rgba(99,102,241,0.4); border-radius:7px; color:#c7d2fe; font-size:20px; font-weight:400; cursor:pointer; font-family:inherit; line-height:1; padding:2px 10px; }
.ht-task-list { display:flex; flex-direction:column; }
.ht-task { padding:11px 16px; display:flex; align-items:flex-start; gap:10px; border-bottom:1px solid rgba(255,255,255,0.05); }
.ht-task:last-child { border-bottom:none; }
.ht-task.done-task { opacity:0.35; }
.ht-task.done-task .ht-task-text { text-decoration:line-through; }
.ht-task-body { flex:1; min-width:0; }
.ht-task-text { font-size:14px; color:#e2e8f0; line-height:1.4; }
.ht-task-sub { font-size:12px; color:#94a3b8; margin-top:3px; }
.ht-repeat-badge { display:inline-block; font-size:10px; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(255,255,255,0.07); color:#94a3b8; margin-left:5px; vertical-align:middle; }
.ht-high-tag { display:inline-block; font-size:10px; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(232,146,58,0.2); border:1px solid rgba(232,146,58,0.3); color:var(--ht-house); margin-left:5px; vertical-align:middle; }
.ht-check { width:26px; height:26px; min-width:26px; border-radius:50%; border:2px solid rgba(99,102,241,0.5); background:transparent; cursor:pointer; position:relative; transition:all 0.15s; margin-top:1px; }
.ht-check:hover { border-color:#6366f1; }
.ht-check.checked { background:#059669; border-color:#059669; }
.ht-check.checked::after { content:'✓'; color:white; font-size:12px; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); }
.ht-task-actions { display:flex; align-items:center; }
.ht-action-btn { background:none; border:none; cursor:pointer; font-size:13px; padding:3px 4px; line-height:1; opacity:0.2; transition:opacity 0.15s; color:#f1f5f9; font-family:inherit; }
.ht-action-btn:hover { opacity:0.6; }
.ht-action-btn.del:hover { opacity:1; color:#fca5a5; }
.ht-flag-btn { background:none; border:none; cursor:pointer; font-size:14px; padding:3px 4px; opacity:0.2; transition:opacity 0.15s; }
.ht-flag-btn:hover { opacity:0.6; }
.ht-flag-btn.active { opacity:1; }
.ht-empty-note { font-size:13px; color:#64748b; padding:10px 16px; }
.ht-clear-btn { background:none; border:none; color:#64748b; font-size:13px; cursor:pointer; font-family:inherit; text-decoration:underline; text-underline-offset:3px; }
.ht-opt-btn { padding:7px 12px; border-radius:8px; border:1.5px solid rgba(255,255,255,0.1); background:rgba(255,255,255,0.04); font-size:12px; font-weight:600; cursor:pointer; font-family:inherit; color:#94a3b8; transition:all 0.15s; margin-right:6px; margin-bottom:6px; display:inline-block; }
.ht-opt-btn.sel-house { border-color:var(--ht-house); background:var(--ht-house-bg); color:var(--ht-house); }
.ht-opt-btn.sel-money { border-color:var(--ht-money); background:var(--ht-money-bg); color:var(--ht-money); }
.ht-opt-btn.sel-health { border-color:var(--ht-health); background:var(--ht-health-bg); color:var(--ht-health); }
.ht-opt-btn.sel-high { border-color:var(--ht-house); background:var(--ht-house-bg); color:var(--ht-house); font-weight:700; }
.ht-opt-btn.sel-normal,.ht-opt-btn.sel-once { border-color:rgba(99,102,241,0.5); background:rgba(99,102,241,0.12); color:#c7d2fe; }
.ht-opt-btn.sel-repeat { border-color:#6366f1; background:rgba(99,102,241,0.2); color:#c7d2fe; }
.ht-opt-btn.sel-urgent { border-color:#ef4444; background:rgba(239,68,68,0.15); color:#fca5a5; font-weight:700; }
.fg select { width:100%; padding:11px 14px; background:rgba(255,255,255,0.07); border:1.5px solid rgba(99,102,241,0.4); border-radius:10px; color:#f1f5f9; font-size:14px; font-family:inherit; outline:none; }
.ht-dot-house { background:var(--ht-house); }
.ht-dot-money { background:var(--ht-money); }
.ht-dot-health { background:var(--ht-health); }
.stats-section-label { font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:1px; margin:20px 0 10px; }

/* ── REWARDS TAB ── */
.rw-top-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px; }
@media(max-width:600px){ .rw-top-row { grid-template-columns:1fr; } }
.rw-card { background:#1c1c2e; border-radius:14px; border:1px solid rgba(255,255,255,0.1); padding:16px; }
.rw-level-card { display:flex; align-items:center; gap:14px; }
.rw-level-badge { width:52px; height:52px; border-radius:50%; background:linear-gradient(135deg,#6366f1,#a78bfa); display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:800; color:#fff; flex-shrink:0; box-shadow:0 0 0 3px rgba(99,102,241,0.25); }
.rw-level-info { flex:1; min-width:0; }
.rw-level-title { font-size:14px; font-weight:800; color:#f8fafc; margin-bottom:6px; }
.rw-level-bar-track { height:8px; border-radius:5px; background:rgba(255,255,255,0.08); overflow:hidden; }
.rw-level-bar-fill { height:100%; background:linear-gradient(90deg,#6366f1,#a78bfa); border-radius:5px; transition:width 0.4s ease; }
.rw-level-sub { font-size:11px; color:#94a3b8; margin-top:6px; }
.rw-streak-card { display:flex; align-items:center; gap:4px; flex-direction:column; text-align:center; justify-content:center; }
.rw-streak-flame { font-size:30px; line-height:1; filter:grayscale(1); opacity:0.35; }
.rw-streak-flame.lit { filter:none; opacity:1; }
.rw-streak-num { font-size:26px; font-weight:800; color:#f8fafc; margin-top:2px; }
.rw-streak-lbl { font-size:11px; color:#94a3b8; text-transform:uppercase; letter-spacing:0.5px; }
.rw-streak-best { font-size:11px; color:#64748b; margin-top:4px; }
.rw-stats-row { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-bottom:6px; }
@media(max-width:600px){ .rw-stats-row { grid-template-columns:1fr 1fr; } }
.rw-stat-card { background:#1c1c2e; border-radius:12px; border:1px solid rgba(255,255,255,0.1); padding:14px 12px; text-align:center; }
.rw-stat-num { font-size:20px; font-weight:800; color:#c7d2fe; }
.rw-stat-lbl { font-size:10px; color:#94a3b8; text-transform:uppercase; letter-spacing:0.5px; margin-top:3px; }
.rw-badges-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(140px,1fr)); gap:10px; }
.rw-badge { background:#1c1c2e; border-radius:12px; border:1px solid rgba(255,255,255,0.1); padding:14px 10px; text-align:center; }
.rw-badge.locked { opacity:0.4; }
.rw-badge-emoji { font-size:26px; margin-bottom:6px; }
.rw-badge-name { font-size:12px; font-weight:700; color:#f1f5f9; }
.rw-badge-desc { font-size:10px; color:#94a3b8; margin-top:3px; }
.rw-rank-name { font-size:11px; font-weight:700; color:#a78bfa; margin-left:6px; vertical-align:middle; }
.rw-freeze-info { font-size:10px; color:#64748b; margin-top:8px; }
.rw-freeze-banner { display:flex; align-items:center; justify-content:space-between; gap:12px; background:rgba(88,166,255,0.12); border:1.5px solid rgba(88,166,255,0.4); border-radius:12px; padding:12px 16px; margin-bottom:14px; }
.rw-freeze-msg { font-size:13px; color:#e2e8f0; font-weight:600; flex:1; }
.rw-freeze-btn { background:linear-gradient(135deg,#3b82f6,#60a5fa); border:none; border-radius:9px; padding:9px 14px; color:#fff; font-size:13px; font-weight:800; cursor:pointer; font-family:inherit; white-space:nowrap; }
.rw-quest-list { display:flex; flex-direction:column; gap:8px; margin-bottom:6px; }
.rw-quest { background:#1c1c2e; border-radius:12px; border:1px solid rgba(255,255,255,0.1); padding:12px 14px; display:flex; align-items:center; gap:12px; }
.rw-quest.done { border-color:rgba(52,196,120,0.4); }
.rw-quest.claimed { opacity:0.55; }
.rw-quest-info { flex:1; min-width:0; }
.rw-quest-label { font-size:13px; font-weight:700; color:#f1f5f9; margin-bottom:6px; }
.rw-quest-bar-track { height:6px; border-radius:4px; background:rgba(255,255,255,0.08); overflow:hidden; }
.rw-quest-bar-fill { height:100%; background:linear-gradient(90deg,#6366f1,#a78bfa); border-radius:4px; transition:width 0.4s ease; }
.rw-quest-sub { font-size:11px; color:#94a3b8; margin-top:5px; }
.rw-quest-claim { background:linear-gradient(135deg,#059669,#10b981); border:none; border-radius:9px; padding:8px 14px; color:#fff; font-size:12px; font-weight:800; cursor:pointer; font-family:inherit; flex-shrink:0; }
.rw-quest-claimed-tag { font-size:11px; font-weight:700; color:#3fb950; flex-shrink:0; }
.rw-quest-locked { font-size:14px; opacity:0.3; flex-shrink:0; }

/* ── REWARD TOASTS ── */
#reward-toast-host { position:fixed; bottom:20px; left:50%; transform:translateX(-50%); z-index:200; display:flex; flex-direction:column; gap:8px; align-items:center; pointer-events:none; }
.reward-toast { display:flex; align-items:center; gap:8px; background:#1c1c2e; border:1.5px solid rgba(99,102,241,0.5); border-radius:30px; padding:10px 18px; box-shadow:0 8px 24px rgba(0,0,0,0.4); opacity:0; transform:translateY(16px) scale(0.9); transition:all 0.3s cubic-bezier(.34,1.56,.64,1); }
.reward-toast.show { opacity:1; transform:translateY(0) scale(1); }
.reward-toast.hide { opacity:0; transform:translateY(-10px) scale(0.95); }
.reward-toast .rt-emoji { font-size:18px; }
.reward-toast .rt-label { font-size:13px; font-weight:700; color:#e2e8f0; }
.reward-toast .rt-pts { font-size:13px; font-weight:800; color:#4ade80; }
.reward-toast.rt-rare { border-color:rgba(88,166,255,0.6); }
.reward-toast.rt-epic { border-color:rgba(167,139,250,0.7); box-shadow:0 8px 24px rgba(167,139,250,0.35); }
.reward-toast.rt-legendary { border-color:rgba(250,204,21,0.8); box-shadow:0 8px 30px rgba(250,204,21,0.4); background:linear-gradient(135deg,#1c1c2e,#2a2410); }
.reward-toast.rt-bounty { border-color:rgba(239,68,68,0.6); }
.reward-toast.rt-quest { border-color:rgba(52,196,120,0.6); }

/* ── HEADER ACTIONS ── */
.hdr-actions { display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
@media(max-width:600px){ header{ flex-wrap:wrap; gap:10px; } .hdr-btn{ padding:7px 11px; font-size:12px; } }

/* ── PDF REPORT (print-only) ── */
#print-report { display:none; }
@media print {
  body * { visibility:hidden; }
  #print-report, #print-report * { visibility:visible; }
  #print-report { display:block !important; position:absolute; left:0; top:0; width:100%; }
  @page { size:A4; margin:16mm; }
}
.pr-page { background:#fff; color:#1e293b; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
.pr-hdr { display:flex; align-items:flex-end; justify-content:space-between; border-bottom:2.5px solid #4f46e5; padding-bottom:12px; margin-bottom:18px; }
.pr-title { font-size:26px; font-weight:800; color:#0f172a; letter-spacing:-0.3px; }
.pr-subtitle { font-size:13px; color:#475569; margin-top:4px; font-weight:600; }
.pr-gen { font-size:11px; color:#94a3b8; }
.pr-summary { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:22px; }
.pr-stat { background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px 10px; text-align:center; }
.pr-stat-num { font-size:22px; font-weight:800; color:#4f46e5; }
.pr-stat-lbl { font-size:10px; color:#64748b; text-transform:uppercase; letter-spacing:0.4px; margin-top:3px; font-weight:700; }
.pr-section-lbl { font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.6px; margin:20px 0 8px; border-bottom:1px solid #e2e8f0; padding-bottom:5px; }
.pr-section-note { font-size:10px; color:#94a3b8; text-transform:none; font-weight:600; letter-spacing:0; }
.pr-breakdown { display:flex; flex-direction:column; gap:6px; margin-bottom:6px; }
.pr-bd-row { display:grid; grid-template-columns:110px 1fr 24px; align-items:center; gap:8px; }
.pr-bd-tag { font-size:11px; font-weight:700; color:#334155; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.pr-bd-track { height:9px; background:#f1f5f9; border-radius:5px; overflow:hidden; }
.pr-bd-fill { height:100%; border-radius:5px; }
.pr-bd-n { font-size:11px; font-weight:800; color:#334155; text-align:right; }
.pr-day { break-inside:avoid; margin-bottom:12px; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; }
.pr-day-hdr { display:flex; align-items:center; justify-content:space-between; background:#f8fafc; padding:9px 14px; border-bottom:1px solid #e2e8f0; }
.pr-day-date { font-size:13px; font-weight:800; color:#0f172a; }
.pr-day-count { font-size:11px; font-weight:700; color:#4f46e5; }
.pr-day-items { padding:2px 14px; }
.pr-item { display:flex; align-items:center; gap:9px; padding:7px 0; border-bottom:1px solid #f1f5f9; }
.pr-item:last-child { border-bottom:none; }
.pr-item-dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; }
.pr-item-text { font-size:12.5px; color:#1e293b; flex:1; }
.pr-item-tag { font-size:9.5px; font-weight:700; padding:2px 7px; border-radius:20px; border:1px solid; white-space:nowrap; }
.pr-empty { font-size:13px; color:#94a3b8; padding:16px 0; text-align:center; }
.pr-footer { margin-top:22px; padding-top:10px; border-top:1px solid #e2e8f0; font-size:10px; color:#94a3b8; text-align:center; }
        `}</style>
      </Head>

      <div style={{background:'#3730a3',color:'#e0e7ff',fontSize:'12px',fontWeight:600,textAlign:'center',padding:'7px 10px',lineHeight:1.4}}>
        🎭 Demo — sample data only, stored in your browser (localStorage). Nothing is saved to a server or shared with anyone. Add/complete tasks freely, it&apos;s just for you.
      </div>

      <header>
        <div>
          <h1>Todoist Dashboard <span style={{color:'#a5b4fc',fontWeight:600}}>(Demo)</span></h1>
          <div id="updated">Loading…</div>
        </div>
        <div className="hdr-actions">
          <button className="hdr-btn" title="Export a polished PDF report" onClick={() => window._pdfOpen && window._pdfOpen()}>📄 Report</button>
          <button className="hdr-btn" title="Export data + prompt for an AI assistant" onClick={() => window._mdExport && window._mdExport()}>🤖 AI Export</button>
          <button className="hdr-btn" onClick={() => window._init && window._init()}>↻ Refresh</button>
        </div>
      </header>

      <div className="tabs">
        <div className="tab active" id="tab-tasks" onClick={() => window._showTab && window._showTab('tasks')}>Tasks</div>
        <div className="tab" id="tab-stats" onClick={() => window._showTab && window._showTab('stats')}>Stats</div>
        <div className="tab" id="tab-inbox" onClick={() => window._showTab && window._showTab('inbox')}>📬 Inbox</div>
        <div className="tab" id="tab-home" onClick={() => window._showTab && window._showTab('home')}>Home Tasks</div>
        <div className="tab" id="tab-rewards" onClick={() => window._showTab && window._showTab('rewards')}>🏆 Rewards</div>
      </div>

      <main>
        <div id="err"></div>
        <div id="loading">Loading your tasks…</div>
        <div id="main" style={{ display: 'none' }}>

          {/* Tasks tab */}
          <div id="pane-tasks">
            <div id="projects-container"></div>
          </div>

          {/* Stats tab */}
          <div id="pane-stats" style={{ display: 'none' }}>
            <div className="charts-row">
              <div className="card">
                <div className="card-label">Completed — Last 7 Days</div>
                <div className="chart-wrap"><canvas id="dailyChart"></canvas></div>
              </div>
              <div className="card">
                <div className="card-label">Completed — Last 8 Weeks</div>
                <div className="chart-wrap"><canvas id="weeklyChart"></canvas></div>
              </div>
            </div>
            <div className="stats-section-label">Todoist Projects</div>
            <div className="dials-grid" id="dials-grid" style={{marginBottom:'8px'}}></div>
            <div className="stats-section-label">Home Tasks — This Month</div>
            <div className="dials-grid" id="ht-dials-grid"></div>
          </div>

          {/* Home Tasks tab */}
          <div id="pane-home" style={{ display: 'none' }}>
            <div id="ht-urgent"></div>
            <div className="ht-section-hdr">Todoist · Home Project</div>
            <div id="ht-todoist-tasks" style={{marginBottom:'4px'}}></div>
            <div className="ht-section-hdr">Personal Tasks</div>
            <div id="ht-task-blocks"></div>
            <div id="ht-clear-area" style={{textAlign:'center',marginTop:'8px'}}></div>
            <div style={{textAlign:'center',marginTop:'16px',paddingBottom:'20px'}}>
              <button onClick={() => window._htExportCSV && window._htExportCSV()} style={{background:'none',border:'1px solid rgba(255,255,255,0.12)',borderRadius:'8px',padding:'8px 18px',fontSize:'13px',cursor:'pointer',color:'#94a3b8',fontFamily:'inherit'}}>⬇ Export CSV</button>
            </div>
          </div>

          {/* Rewards tab */}
          <div id="pane-rewards" style={{ display: 'none' }}>
            <div className="rw-freeze-banner" id="rw-freeze-banner" style={{display:'none'}}></div>
            <div className="rw-top-row">
              <div className="rw-card rw-level-card">
                <div className="rw-level-badge" id="rw-level-num">1</div>
                <div className="rw-level-info">
                  <div className="rw-level-title">Level <span id="rw-level-title-num">1</span> <span className="rw-rank-name" id="rw-rank-name">🌱 Rookie</span></div>
                  <div className="rw-level-bar-track"><div className="rw-level-bar-fill" id="rw-level-bar" style={{width:'0%'}}></div></div>
                  <div className="rw-level-sub" id="rw-level-sub">0 / 80 pts</div>
                </div>
              </div>
              <div className="rw-card rw-streak-card">
                <div className="rw-streak-flame" id="rw-streak-flame">🔥</div>
                <div className="rw-streak-num" id="rw-streak-num">0</div>
                <div className="rw-streak-lbl">Day Streak</div>
                <div className="rw-streak-best" id="rw-streak-best">Best: 0 days</div>
                <div className="rw-freeze-info" id="rw-freeze-info">🧊 2/2 freezes left this month</div>
              </div>
            </div>
            <div className="rw-stats-row" id="rw-stats-row"></div>
            <div className="stats-section-label">🗓️ Daily Quests</div>
            <div className="rw-quest-list" id="rw-daily-quests"></div>
            <div className="stats-section-label">📅 Weekly Quests</div>
            <div className="rw-quest-list" id="rw-weekly-quests"></div>
            <div className="stats-section-label">Achievements</div>
            <div className="rw-badges-grid" id="rw-badges-grid"></div>
          </div>

          {/* Inbox tab */}
          <div id="pane-inbox" style={{ display: 'none' }}>
            <div className="iz-stats">
              <div className="iz-scard">
                <div className="iz-scard-label">Health Score</div>
                <div className="iz-gauge-wrap">
                  <svg id="iz-gauge-svg" viewBox="0 0 200 115" style={{width:'100%',maxWidth:'180px'}}>
                    <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="16" strokeLinecap="round"/>
                    <path id="iz-g-arc" d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#3fb950" strokeWidth="16" strokeLinecap="round" strokeDasharray="0 300"/>
                    <circle id="iz-g-dot" cx="20" cy="100" r="8" fill="#f1f5f9"/>
                    <text id="iz-g-score" x="100" y="93" textAnchor="middle" fontSize="38" fontWeight="800" fill="#f1f5f9" fontFamily="system-ui,sans-serif">—</text>
                    <text id="iz-g-label" x="100" y="112" textAnchor="middle" fontSize="12" fill="#94a3b8" fontFamily="system-ui,sans-serif">No emails yet</text>
                  </svg>
                </div>
              </div>
              <div className="iz-scard">
                <div className="iz-scard-label">Emails by Day</div>
                <div id="iz-heatmap"></div>
              </div>
              <div className="iz-scard">
                <div className="iz-scard-label">Inbox Split</div>
                <div className="iz-split-bar" id="iz-split-bar"></div>
                <div className="iz-split-leg" id="iz-split-leg"></div>
              </div>
            </div>
            <div className="iz-tabs">
              <button className="iz-tab active" id="iz-tab-action" onClick={() => window._izTab && window._izTab('action')}>Action<span className="iz-tab-count" id="iz-tc-action">0</span></button>
              <button className="iz-tab" id="iz-tab-waiting" onClick={() => window._izTab && window._izTab('waiting')}>Waiting<span className="iz-tab-count" id="iz-tc-waiting">0</span></button>
              <button className="iz-tab" id="iz-tab-done" onClick={() => window._izTab && window._izTab('done')}>Done<span className="iz-tab-count" id="iz-tc-done">0</span></button>
            </div>
            <div className="iz-cards" id="iz-cards"></div>
            <button className="iz-add-btn" onClick={() => window._izOpenPanel && window._izOpenPanel()}>+ Add Email</button>
          </div>

        </div>
      </main>

      <div className="overlay" id="add-overlay" onClick={(e) => { if(e.target===document.getElementById('add-overlay')) window._closeModal&&window._closeModal('add-overlay'); }}>
        <div className="sheet">
          <div className="sheet-hdr">
            <div className="sheet-title" id="add-sheet-title">Add Task</div>
            <button className="x-btn" onClick={() => window._closeModal && window._closeModal('add-overlay')}>✕</button>
          </div>
          <div className="fg">
            <label>Task</label>
            <input type="text" id="add-content" placeholder="What needs doing?" />
          </div>
          <div className="fg">
            <label>Due Date (optional)</label>
            <input type="date" id="add-due" />
          </div>
          <input type="hidden" id="add-proj-hidden" />
          <button className="submit-btn" id="add-submit" onClick={() => window._submitTask && window._submitTask()}>Add Task</button>
        </div>
      </div>

      <div className="overlay" id="email-overlay" onClick={(e) => { if(e.target===document.getElementById('email-overlay')) window._izClosePanel&&window._izClosePanel(); }}>
        <div className="sheet">
          <div className="sheet-hdr">
            <div className="sheet-title" id="email-sheet-title">Add Email</div>
            <button className="x-btn" onClick={() => window._izClosePanel && window._izClosePanel()}>✕</button>
          </div>
          <div className="fg">
            <label>Sender</label>
            <input type="text" id="iz-f-sender" placeholder="Who sent it?" autoComplete="off" />
          </div>
          <div className="fg">
            <label>Subject / Task</label>
            <input type="text" id="iz-f-subject" placeholder="What's it about?" autoComplete="off" />
          </div>
          <div className="fg">
            <label>Date Received</label>
            <input type="date" id="iz-f-date" />
          </div>
          <div className="fg">
            <label>Priority</label>
            <div className="iz-psel">
              <button className="iz-pbtn" data-p="urgent"><span className="iz-pe">🔴</span>Urgent</button>
              <button className="iz-pbtn" data-p="needs-reply"><span className="iz-pe">🟡</span>Needs Reply</button>
              <button className="iz-pbtn" data-p="waiting"><span className="iz-pe">🔵</span>Waiting</button>
              <button className="iz-pbtn" data-p="done"><span className="iz-pe">✅</span>Done</button>
            </div>
          </div>
          <button className="submit-btn" id="iz-submit-btn" onClick={() => window._izSubmit && window._izSubmit()}>Save Email →</button>
        </div>
      </div>

      <div className="overlay" id="ht-overlay" onClick={(e) => { if(e.target===document.getElementById('ht-overlay')) window._htCloseModal&&window._htCloseModal(); }}>
        <div className="sheet">
          <div className="sheet-hdr">
            <div className="sheet-title" id="ht-modal-title">Add task</div>
            <button className="x-btn" onClick={() => window._htCloseModal && window._htCloseModal()}>✕</button>
          </div>
          <div className="fg">
            <label>Task</label>
            <input type="text" id="ht-text-input" placeholder="e.g. Check blood pressure" onKeyDown={(e) => { if(e.key==='Enter') window._htSave&&window._htSave(); if(e.key==='Escape') window._htCloseModal&&window._htCloseModal(); }} />
          </div>
          <div className="fg">
            <label>Category</label>
            <div>
              <button className="ht-opt-btn" data-ht-c="house" onClick={() => window._htPickCat && window._htPickCat('house')}>🏠 House</button>
              <button className="ht-opt-btn" data-ht-c="money" onClick={() => window._htPickCat && window._htPickCat('money')}>💳 Financial</button>
              <button className="ht-opt-btn" data-ht-c="health" onClick={() => window._htPickCat && window._htPickCat('health')}>🌿 Health</button>
            </div>
          </div>
          <div className="fg">
            <label>Priority</label>
            <div>
              <button className="ht-opt-btn" id="ht-pri-n" onClick={() => window._htPickPri && window._htPickPri('normal')}>Normal</button>
              <button className="ht-opt-btn" id="ht-pri-h" onClick={() => window._htPickPri && window._htPickPri('high')}>High</button>
              <button className="ht-opt-btn" id="ht-pri-u" onClick={() => window._htPickPri && window._htPickPri('urgent')}>🚨 Urgent</button>
            </div>
          </div>
          <div className="fg">
            <label>Type</label>
            <div>
              <button className="ht-opt-btn" id="ht-type-once" onClick={() => window._htPickType && window._htPickType('once')}>One-off</button>
              <button className="ht-opt-btn" id="ht-type-repeat" onClick={() => window._htPickType && window._htPickType('repeat')}>Repeating</button>
            </div>
          </div>
          <div className="fg" id="ht-freq-row" style={{display:'none'}}>
            <label>Repeats every</label>
            <div>
              <button className="ht-opt-btn" data-ht-f="daily" onClick={() => window._htPickFreq && window._htPickFreq('daily')}>Day</button>
              <button className="ht-opt-btn" data-ht-f="weekly" onClick={() => window._htPickFreq && window._htPickFreq('weekly')}>Week</button>
              <button className="ht-opt-btn" data-ht-f="monthly" onClick={() => window._htPickFreq && window._htPickFreq('monthly')}>Month</button>
            </div>
          </div>
          <div className="fg">
            <label>Sync with Todoist task (optional)</label>
            <select id="ht-todoist-select">
              <option value="">— No Todoist link —</option>
            </select>
          </div>
          <button className="submit-btn" id="ht-save-btn" onClick={() => window._htSave && window._htSave()}>Add task</button>
        </div>
      </div>

      <div className="overlay" id="pdf-overlay" onClick={(e) => { if(e.target===document.getElementById('pdf-overlay')) window._closeModal&&window._closeModal('pdf-overlay'); }}>
        <div className="sheet">
          <div className="sheet-hdr">
            <div className="sheet-title">Export PDF Report</div>
            <button className="x-btn" onClick={() => window._closeModal && window._closeModal('pdf-overlay')}>✕</button>
          </div>
          <div className="fg">
            <label>Quick range</label>
            <div>
              <button className="ht-opt-btn" onClick={() => window._pdfPreset && window._pdfPreset('7')}>Last 7 days</button>
              <button className="ht-opt-btn" onClick={() => window._pdfPreset && window._pdfPreset('30')}>Last 30 days</button>
              <button className="ht-opt-btn" onClick={() => window._pdfPreset && window._pdfPreset('month')}>This month</button>
            </div>
          </div>
          <div className="fg">
            <label>From</label>
            <input type="date" id="pdf-from" />
          </div>
          <div className="fg">
            <label>To</label>
            <input type="date" id="pdf-to" />
          </div>
          <button className="submit-btn" onClick={() => window._pdfGenerate && window._pdfGenerate()}>Generate Report →</button>
        </div>
      </div>

      <div id="print-report"></div>

      <div id="reward-toast-host"></div>

      <Script src="/mock-firebase.js" strategy="beforeInteractive" />
      <Script src="/demo-todoist.js" strategy="beforeInteractive" />
      <Script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js" strategy="beforeInteractive" />
      <Script src="/app.js" strategy="afterInteractive" />
    </>
  );
}


