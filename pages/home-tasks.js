import Head from 'next/head';
import Script from 'next/script';

export default function HomeTasks() {
  return (
    <>
      <Head>
        <title>Home Tasks — Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
        <style>{`
* { box-sizing: border-box; margin: 0; padding: 0; }

body { background: #111118; color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; min-height: 100vh; }

:root {
  --ht-house:  #e8923a;
  --ht-house-bg: rgba(232,146,58,0.15);
  --ht-money:  #34c478;
  --ht-money-bg: rgba(52,196,120,0.15);
  --ht-health: #a78bfa;
  --ht-health-bg: rgba(167,139,250,0.15);
  --ht-muted: #94a3b8;
  --ht-border: rgba(255,255,255,0.1);
  --ht-surface: #1c1c2e;
  --ht-radius: 14px;
}

/* ── Header ── */
.ht-header { background: #1c1c2e; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.1); position: sticky; top: 0; z-index: 10; }
.ht-header h1 { font-size: 18px; font-weight: 800; color: #f8fafc; }
.ht-back { font-size: 13px; color: #94a3b8; text-decoration: none; padding: 8px 14px; background: rgba(255,255,255,0.07); border-radius: 9px; border: 1px solid rgba(255,255,255,0.1); transition: background 0.15s; }
.ht-back:hover { background: rgba(255,255,255,0.12); }

/* ── Nav tabs ── */
.ht-tabs { display: flex; background: #1c1c2e; border-bottom: 1px solid rgba(255,255,255,0.1); padding: 0 16px; position: sticky; top: 53px; z-index: 9; }
.ht-tab { padding: 12px 20px; font-size: 14px; font-weight: 700; color: #94a3b8; cursor: pointer; border-bottom: 2.5px solid transparent; transition: color 0.15s; user-select: none; background: none; border-top: none; border-left: none; border-right: none; font-family: inherit; }
.ht-tab.active { color: #c7d2fe; border-bottom-color: #6366f1; }

/* ── Pages ── */
.ht-page { display: none; max-width: 900px; margin: 0 auto; padding: 18px 16px 80px; }
.ht-page.active { display: block; }

/* ── Section label ── */
.ht-label { font-size: 11px; font-weight: 700; letter-spacing: 1.8px; text-transform: uppercase; color: #94a3b8; margin-bottom: 10px; }

/* ── Right Now cards ── */
.ht-focus-card { background: #1c1c2e; border-radius: var(--ht-radius); padding: 16px; margin-bottom: 8px; border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 12px; }
.ht-focus-info { flex: 1; min-width: 0; }
.ht-focus-text { font-size: 15px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #e2e8f0; }
.ht-focus-meta { font-size: 12px; color: #94a3b8; margin-top: 2px; }
.ht-empty-card { background: #1c1c2e; border-radius: var(--ht-radius); padding: 20px; text-align: center; color: #64748b; font-size: 14px; border: 1px solid rgba(255,255,255,0.08); }

/* ── Urgent bar ── */
.ht-urgent-banner { border-radius: var(--ht-radius); padding: 16px 18px; display: flex; align-items: center; gap: 12px; border: 1.5px solid; margin-bottom: 24px; }
.ht-urgent-banner.pending  { background: rgba(239,68,68,0.1); border-color: rgba(239,68,68,0.4); }
.ht-urgent-banner.complete { background: rgba(52,196,120,0.1); border-color: rgba(52,196,120,0.4); }
.ht-urgent-info { flex: 1; min-width: 0; }
.ht-urgent-text { font-size: 15px; font-weight: 600; color: #e2e8f0; }
.ht-urgent-badge { font-size: 10px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; margin-top: 3px; }
.ht-urgent-badge.pending  { color: #fca5a5; }
.ht-urgent-badge.complete { color: #34c478; }
.ht-urgent-none { background: #1c1c2e; border-radius: var(--ht-radius); padding: 14px 16px; font-size: 14px; color: #64748b; border: 1.5px dashed rgba(255,255,255,0.12); text-align: center; margin-bottom: 24px; }

/* ── Progress cards ── */
.ht-progress-cards { display: flex; flex-direction: column; gap: 10px; margin-bottom: 28px; }
.ht-prog-card { background: #1c1c2e; border-radius: var(--ht-radius); padding: 16px 18px; border: 1px solid rgba(255,255,255,0.1); }
.ht-prog-top { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px; flex-wrap: wrap; gap: 4px; }
.ht-prog-title { display: flex; align-items: center; gap: 7px; font-weight: 600; font-size: 15px; color: #f1f5f9; }
.ht-prog-nums { font-size: 13px; color: #94a3b8; }
.ht-prog-nums strong { color: #f1f5f9; font-size: 15px; }
.ht-bar-wrap { background: rgba(255,255,255,0.08); border-radius: 6px; height: 8px; overflow: hidden; margin-bottom: 6px; }
.ht-bar-fill { height: 100%; border-radius: 6px; transition: width 0.4s ease; }
.bar-house  { background: var(--ht-house); }
.bar-money  { background: var(--ht-money); }
.bar-health { background: var(--ht-health); }
.ht-bar-labels { display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }

/* ── Overall donut ── */
.ht-overall-card { background: #1c1c2e; border-radius: var(--ht-radius); padding: 20px; border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 20px; margin-bottom: 10px; }
.ht-donut-wrap { flex-shrink: 0; position: relative; width: 90px; height: 90px; }
.ht-donut-wrap svg { transform: rotate(-90deg); }
.ht-donut-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.ht-donut-pct { font-size: 22px; font-weight: 700; color: #f1f5f9; }
.ht-donut-sub { font-size: 10px; color: #94a3b8; margin-top: -2px; }
.ht-overall-stats { flex: 1; }
.ht-stat-row { display: flex; align-items: center; gap: 8px; font-size: 14px; margin-bottom: 6px; }
.ht-stat-row:last-child { margin-bottom: 0; }

/* ── Dots ── */
.ht-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; display: inline-block; }
.dot-house  { background: var(--ht-house); }
.dot-money  { background: var(--ht-money); }
.dot-health { background: var(--ht-health); }

/* ── Task list ── */
.ht-cat-block { margin-bottom: 24px; background: #1c1c2e; border-radius: var(--ht-radius); border: 1px solid rgba(255,255,255,0.1); overflow: hidden; }
.ht-cat-head { display: flex; align-items: center; justify-content: space-between; padding: 13px 16px; border-bottom: 1px solid rgba(255,255,255,0.08); }
.ht-cat-title { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; color: #94a3b8; }
.ht-add-btn { background: rgba(99,102,241,0.2); border: 1px solid rgba(99,102,241,0.5); border-radius: 8px; padding: 4px 12px; color: #c7d2fe; font-size: 22px; font-weight: 400; cursor: pointer; font-family: inherit; line-height: 1.4; transition: background 0.15s; }
.ht-add-btn:hover { background: rgba(99,102,241,0.35); }
.ht-task-list { display: flex; flex-direction: column; }
.ht-task { background: transparent; padding: 12px 16px; display: flex; align-items: flex-start; gap: 10px; border-bottom: 1px solid rgba(255,255,255,0.06); }
.ht-task:last-child { border-bottom: none; }
.ht-task.done-task { opacity: 0.38; }
.ht-task.done-task .ht-task-text { text-decoration: line-through; }
.ht-task-body { flex: 1; min-width: 0; }
.ht-task-text { font-size: 14px; color: #e2e8f0; line-height: 1.4; }
.ht-task-sub { font-size: 12px; color: #94a3b8; margin-top: 3px; }
.ht-repeat-badge { display: inline-block; font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: rgba(255,255,255,0.08); color: #94a3b8; margin-left: 5px; vertical-align: middle; }
.ht-high-tag { display: inline-block; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: rgba(232,146,58,0.2); border: 1px solid rgba(232,146,58,0.4); color: var(--ht-house); margin-left: 5px; vertical-align: middle; }
.ht-check { width: 28px; height: 28px; min-width: 28px; border-radius: 50%; border: 2px solid rgba(99,102,241,0.5); background: transparent; cursor: pointer; position: relative; transition: all 0.15s; margin-top: 1px; }
.ht-check:hover { border-color: #6366f1; }
.ht-check.checked { background: #059669; border-color: #059669; }
.ht-check.checked::after { content: '✓'; color: white; font-size: 13px; position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); }
.ht-empty-note { font-size: 13px; color: #64748b; padding: 12px 16px; }
.ht-clear-area { text-align: center; margin-top: 8px; }
.ht-clear-btn { background: none; border: none; color: #64748b; font-size: 13px; cursor: pointer; font-family: inherit; text-decoration: underline; text-underline-offset: 3px; }
.ht-task-actions { display: flex; align-items: center; }
.ht-action-btn { background: none; border: none; cursor: pointer; font-size: 13px; padding: 3px 5px; line-height: 1; opacity: 0.2; transition: opacity 0.15s; font-family: inherit; color: #f1f5f9; }
.ht-action-btn:hover { opacity: 0.6; }
.ht-action-btn.del:hover { opacity: 1; color: #fca5a5; }
.ht-flag-btn { background: none; border: none; cursor: pointer; font-size: 14px; padding: 3px 5px; opacity: 0.25; transition: opacity 0.15s; line-height: 1; }
.ht-flag-btn:hover { opacity: 0.6; }
.ht-flag-btn.active { opacity: 1; }

/* ── Modal ── */
.ht-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.75); display: flex; align-items: flex-end; justify-content: center; z-index: 100; opacity: 0; pointer-events: none; transition: opacity 0.2s; }
.ht-overlay.open { opacity: 1; pointer-events: all; }
.ht-modal { background: #1c1c2e; border-radius: 20px 20px 0 0; padding: 24px 20px 48px; width: 100%; max-width: 900px; transform: translateY(16px); transition: transform 0.2s; max-height: 92vh; overflow-y: auto; border-top: 1px solid rgba(99,102,241,0.4); }
.ht-overlay.open .ht-modal { transform: translateY(0); }
.ht-modal-title { font-size: 17px; font-weight: 800; margin-bottom: 16px; color: #f8fafc; }
.ht-field-label { font-size: 11px; font-weight: 700; color: #94a3b8; margin-bottom: 6px; letter-spacing: 0.5px; text-transform: uppercase; }
.ht-text-input { width: 100%; font-size: 16px; padding: 13px 14px; background: rgba(255,255,255,0.07); border: 1.5px solid rgba(99,102,241,0.4); border-radius: 10px; outline: none; font-family: inherit; margin-bottom: 16px; color: #f1f5f9; transition: border-color 0.15s; }
.ht-text-input:focus { border-color: #6366f1; }
.ht-text-input::placeholder { color: #64748b; }
.ht-btn-row { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
.ht-opt-btn { padding: 8px 14px; border-radius: 9px; border: 2px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.05); font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.15s; font-family: inherit; color: #94a3b8; }
.ht-opt-btn.sel-house   { border-color: var(--ht-house);  background: var(--ht-house-bg);  color: var(--ht-house); }
.ht-opt-btn.sel-money   { border-color: var(--ht-money);  background: var(--ht-money-bg);  color: var(--ht-money); }
.ht-opt-btn.sel-health  { border-color: var(--ht-health); background: var(--ht-health-bg); color: var(--ht-health); }
.ht-opt-btn.sel-high    { border-color: var(--ht-house);  background: var(--ht-house-bg); color: var(--ht-house); font-weight: 700; }
.ht-opt-btn.sel-normal  { border-color: rgba(99,102,241,0.5); background: rgba(99,102,241,0.1); color: #c7d2fe; }
.ht-opt-btn.sel-once    { border-color: rgba(99,102,241,0.5); background: rgba(99,102,241,0.1); color: #c7d2fe; }
.ht-opt-btn.sel-repeat  { border-color: #6366f1; background: rgba(99,102,241,0.2); color: #c7d2fe; }
.ht-opt-btn.sel-urgent  { border-color: #ef4444; background: rgba(239,68,68,0.15); color: #fca5a5; font-weight: 700; }
.ht-freq-row { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
.freq-hide { display: none; }
.ht-save-btn { width: 100%; padding: 14px; background: linear-gradient(135deg,#059669,#10b981); color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: 800; cursor: pointer; font-family: inherit; transition: opacity 0.15s; margin-top: 4px; }
.ht-save-btn:hover { opacity: 0.9; }

/* ── Export button ── */
.ht-export-btn { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); border-radius: 10px; padding: 10px 20px; font-size: 13px; cursor: pointer; color: #94a3b8; font-family: inherit; transition: all 0.15s; }
.ht-export-btn:hover { background: rgba(255,255,255,0.12); color: #f1f5f9; }
        `}</style>
      </Head>

      <div style={{background:'#3730a3',color:'#e0e7ff',fontSize:'12px',fontWeight:600,textAlign:'center',padding:'7px 10px',lineHeight:1.4}}>
        🎭 Demo — sample data only, stored in your browser (localStorage). Nothing is saved to a server or shared with anyone.
      </div>

      <div className="ht-header">
        <h1>Home Tasks <span style={{color:'#a5b4fc',fontWeight:600}}>(Demo)</span></h1>
        <a className="ht-back" href="/">← Dashboard</a>
      </div>

      <div className="ht-tabs">
        <button className="ht-tab active" onClick={() => window.showPage && window.showPage('dashboard')}>Dashboard</button>
        <button className="ht-tab" onClick={() => window.showPage && window.showPage('tasks')}>Tasks</button>
      </div>

      {/* DASHBOARD PAGE */}
      <div className="ht-page active" id="page-dashboard">
        <div className="ht-label" style={{marginBottom:'10px'}}>Urgent this month</div>
        <div id="urgentSection"></div>

        <div className="ht-label" style={{marginBottom:'10px'}}>Right now</div>
        <div id="rightNow" style={{marginBottom:'28px'}}></div>

        <div className="ht-label" style={{marginBottom:'10px'}}>This month</div>
        <div className="ht-progress-cards" id="monthlyBars"></div>

        <div className="ht-label" style={{marginBottom:'10px'}}>All time</div>
        <div className="ht-overall-card">
          <div className="ht-donut-wrap">
            <svg width="90" height="90" viewBox="0 0 90 90">
              <circle cx="45" cy="45" r="36" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="11"/>
              <circle cx="45" cy="45" r="36" fill="none" stroke="#6366f1" strokeWidth="11"
                strokeDasharray="226.2" id="donutArc" strokeDashoffset="226.2" strokeLinecap="round"/>
            </svg>
            <div className="ht-donut-center">
              <div className="ht-donut-pct" id="donutPct">0%</div>
              <div className="ht-donut-sub">done</div>
            </div>
          </div>
          <div className="ht-overall-stats" id="overallStats"></div>
        </div>
        <div style={{fontSize:'12px',color:'#64748b',textAlign:'center',marginBottom:'8px',marginTop:'4px'}} id="allTimeSub"></div>
      </div>

      {/* TASKS PAGE */}
      <div className="ht-page" id="page-tasks">
        <div id="taskBlocks"></div>
        <div className="ht-clear-area" id="clearArea"></div>
        <div style={{textAlign:'center',marginTop:'24px'}}>
          <button className="ht-export-btn" onClick={() => window.exportCSV && window.exportCSV()}>
            ⬇ Export to CSV
          </button>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}
      <div className="ht-overlay" id="htOverlay" onClick={e => window.overlayClick && window.overlayClick(e)}>
        <div className="ht-modal">
          <div className="ht-modal-title" id="htModalTitle">Add task</div>

          <div className="ht-field-label">What is it?</div>
          <input className="ht-text-input" id="htTextInput" type="text"
            placeholder="e.g. Check blood pressure"
            onKeyDown={e => window.inputKey && window.inputKey(e)} />

          <div className="ht-field-label">Category</div>
          <div className="ht-btn-row">
            <button className="ht-opt-btn" data-ht-c="house"  onClick={() => window.pickCat && window.pickCat('house')}>🏠 House</button>
            <button className="ht-opt-btn" data-ht-c="money"  onClick={() => window.pickCat && window.pickCat('money')}>💳 Financial</button>
            <button className="ht-opt-btn" data-ht-c="health" onClick={() => window.pickCat && window.pickCat('health')}>🌿 Health</button>
          </div>

          <div className="ht-field-label">Priority</div>
          <div className="ht-btn-row">
            <button className="ht-opt-btn" id="htPriN" onClick={() => window.pickPri && window.pickPri('normal')}>Normal</button>
            <button className="ht-opt-btn" id="htPriH" onClick={() => window.pickPri && window.pickPri('high')}>High</button>
            <button className="ht-opt-btn" id="htPriU" onClick={() => window.pickPri && window.pickPri('urgent')}>🚨 Urgent this month</button>
          </div>

          <div className="ht-field-label">Type</div>
          <div className="ht-btn-row">
            <button className="ht-opt-btn" id="htTypeOnce"   onClick={() => window.pickType && window.pickType('once')}>One-off</button>
            <button className="ht-opt-btn" id="htTypeRepeat" onClick={() => window.pickType && window.pickType('repeat')}>Repeating</button>
          </div>

          <div id="htFreqRow" className="ht-freq-row freq-hide">
            <div className="ht-field-label" style={{width:'100%',marginBottom:0}}>Repeats every</div>
            <button className="ht-opt-btn" data-ht-f="daily"   onClick={() => window.pickFreq && window.pickFreq('daily')}>Day</button>
            <button className="ht-opt-btn" data-ht-f="weekly"  onClick={() => window.pickFreq && window.pickFreq('weekly')}>Week</button>
            <button className="ht-opt-btn" data-ht-f="monthly" onClick={() => window.pickFreq && window.pickFreq('monthly')}>Month</button>
          </div>

          <button className="ht-save-btn" id="htSaveBtn" onClick={() => window.save && window.save()}>Add task</button>
        </div>
      </div>

      <Script src="/mock-firebase.js" strategy="beforeInteractive" />
      <Script src="/home-tasks.js" strategy="afterInteractive" />
    </>
  );
}
