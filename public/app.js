(function(){
  // ── STATE ─────────────────────────────────────────────────────
  var projects=[],tasks=[],completed=[],charts={},currentTab='tasks';
  var htItems=[],htMigrated=false;
  var htActiveCat='house',htActivePri='normal',htActiveType='once',htActiveFreq='weekly',htEditingId=null,htLinkId=null;

  // ── FIREBASE (mock — see /mock-firebase.js, purely local to this browser) ──
  var EMAIL_PROJECT_ID=DemoTodoist.EMAIL_PROJECT_ID;
  if(!firebase.apps.length){
    firebase.initializeApp({demo:true});
  }
  var emailsRef=firebase.database().ref('inboxzen-emails');
  var htTasksRef=firebase.database().ref('tasks');
  var izEmails=[],izView='action',izSelP=null,izEditId=null;
  var IZ_PINFO={urgent:{emoji:'🔴'},'needs-reply':{emoji:'🟡'},waiting:{emoji:'🔵'},done:{emoji:'✅'}};

  emailsRef.on('value',function(snap){
    var data=snap.val();
    izEmails=data?Object.values(data):[];
    renderInbox();
  });

  htTasksRef.on('value',function(snap){
    var val=snap.val();
    if(!val&&!htMigrated){
      htMigrated=true;
      try{
        var local=JSON.parse(localStorage.getItem('focus-v2')||'[]');
        if(local.length>0){
          var obj={};local.forEach(function(i){obj[i.id]=i;});
          htTasksRef.set(obj);return;
        }
      }catch(e){}
    }
    htMigrated=true;
    htItems=val?Object.values(val).sort(function(a,b){return a.at-b.at;}):[];
    if(currentTab==='home') renderHomeTasks();
    renderHtStatsDials();
    renderRewards();
  });

  // ── GAMIFICATION STATE (Firebase-backed ledger) ────────────────
  var gamRef=firebase.database().ref('gamification');
  var gamLedger={},gamFrozen={},gamQuestClaims={};
  var FREEZE_LIMIT=2;
  gamRef.child('ledger').on('value',function(snap){gamLedger=snap.val()||{};renderRewards();});
  gamRef.child('streak/frozenDates').on('value',function(snap){gamFrozen=snap.val()||{};renderRewards();});
  gamRef.child('quests/claimed').on('value',function(snap){gamQuestClaims=snap.val()||{};renderRewards();});

  var RANKS=[
    {min:1, title:'Rookie',      emoji:'🌱'},
    {min:3, title:'Apprentice',  emoji:'🔰'},
    {min:6, title:'Operator',    emoji:'⚔️'},
    {min:10,title:'Specialist',  emoji:'🛡️'},
    {min:15,title:'Machine',     emoji:'🚀'},
    {min:20,title:'Legend',      emoji:'👑'},
    {min:30,title:'Grandmaster', emoji:'🌟'}
  ];
  function rankFor(level){var r=RANKS[0];RANKS.forEach(function(x){if(level>=x.min)r=x;});return r;}
  function levelForPoints(points){
    var level=1,remaining=points,req=80;
    while(remaining>=req){remaining-=req;level++;req=Math.round(req*1.18)+8;}
    return{level:level,into:remaining,need:req};
  }

  var LOOT_TABLE=[
    {w:50,pts:0},
    {w:26,pts:5, label:'Bonus Coins',emoji:'🎁',rarity:'common'},
    {w:15,pts:15,label:'Rare Find',  emoji:'💎',rarity:'rare'},
    {w:7, pts:35,label:'Epic Haul',  emoji:'🌟',rarity:'epic'},
    {w:2, pts:75,label:'JACKPOT!',   emoji:'👑',rarity:'legendary'}
  ];
  function rollLoot(){
    var total=0;LOOT_TABLE.forEach(function(x){total+=x.w;});
    var r=Math.random()*total;
    for(var i=0;i<LOOT_TABLE.length;i++){r-=LOOT_TABLE[i].w;if(r<=0)return LOOT_TABLE[i];}
    return LOOT_TABLE[0];
  }

  function computeBounty(kind,meta){
    var overdueDays=0,today0=new Date();today0.setHours(0,0,0,0);
    if(kind==='todoist'&&meta.due){
      overdueDays=Math.floor((today0-new Date(meta.due+'T00:00:00'))/86400000);
    }else if(kind==='ht-once'){
      overdueDays=Math.floor((Date.now()-meta.at)/86400000)-2;
    }else if(kind==='ht-repeat'&&meta.nextDue){
      overdueDays=Math.floor((Date.now()-meta.nextDue)/86400000);
    }
    overdueDays=Math.max(0,overdueDays);
    if(overdueDays<1)return 0;
    return Math.min(60,overdueDays*4);
  }

  function awardCompletion(kind,meta){
    var loot=rollLoot(),bounty=computeBounty(kind,meta);
    var updates={},pieces=[];
    var baseId=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    if(loot.pts>0){
      updates[baseId+'l']={ts:Date.now(),pts:loot.pts,kind:'loot',rarity:loot.rarity,label:loot.label};
      pieces.push({emoji:loot.emoji,label:loot.label,pts:loot.pts,cls:loot.rarity});
    }
    if(bounty>0){
      updates[baseId+'b']={ts:Date.now(),pts:bounty,kind:'bounty',label:'Overdue Bounty'};
      pieces.push({emoji:'🎯',label:'Overdue Bounty',pts:bounty,cls:'bounty'});
    }
    if(Object.keys(updates).length) gamRef.child('ledger').update(updates);
    if(pieces.length) showRewardToast(pieces);
  }

  function showRewardToast(pieces){
    var host=document.getElementById('reward-toast-host');if(!host)return;
    pieces.forEach(function(p,idx){
      var el=document.createElement('div');
      el.className='reward-toast rt-'+p.cls;
      el.innerHTML='<span class="rt-emoji">'+p.emoji+'</span><span class="rt-label">'+p.label+'</span><span class="rt-pts">+'+p.pts+'</span>';
      host.appendChild(el);
      setTimeout(function(){el.classList.add('show');},20+idx*140);
      setTimeout(function(){el.classList.remove('show');el.classList.add('hide');},2600+idx*140);
      setTimeout(function(){el.remove();},3100+idx*140);
    });
  }

  function useFreeze(dateKey){
    var s=gamStats();
    if(s.freezesLeft<=0||gamFrozen[dateKey])return;
    gamRef.child('streak/frozenDates/'+dateKey).set(true);
  }

  function dayOfYear(d){var start=new Date(d.getFullYear(),0,0);return Math.floor((d-start)/86400000);}

  function buildDayCatIndex(){
    var idx={};
    htItems.forEach(function(item){
      if(item.type!=='repeat')return;
      (item.completions||[]).forEach(function(ts){
        var k=ldk(new Date(ts));
        if(!idx[k])idx[k]={house:0,money:0,health:0};
        idx[k][item.cat]++;
      });
    });
    return idx;
  }

  function questContext(s){
    var todayKey=ldk(new Date());
    var dayCat=buildDayCatIndex();
    var todayCat=dayCat[todayKey]||{house:0,money:0,health:0};
    var weekStart=monday(new Date()),weekEnd=new Date(weekStart.getTime()+7*86400000);
    var weekCount=0,weekCat={house:0,money:0,health:0};
    var d=new Date(weekStart);
    while(d<weekEnd){
      var k=ldk(d);
      weekCount+=s.dateMap[k]||0;
      var dc=dayCat[k];
      if(dc){weekCat.house+=dc.house;weekCat.money+=dc.money;weekCat.health+=dc.health;}
      d.setDate(d.getDate()+1);
    }
    var overdueCount=tasks.filter(function(t){var due=taskDue(t);return due&&due<todayKey;}).length;
    var todayBounty=Object.keys(gamLedger).some(function(k){var e=gamLedger[k];return e&&e.kind==='bounty'&&ldk(new Date(e.ts))===todayKey;});
    var beforeNoonDone=false;
    completed.forEach(function(t){
      if(ck(t)===todayKey&&new Date(t.completed_at).getHours()<12) beforeNoonDone=true;
    });
    htItems.forEach(function(item){
      if(item.type==='repeat'){
        (item.completions||[]).forEach(function(ts){if(ldk(new Date(ts))===todayKey&&new Date(ts).getHours()<12) beforeNoonDone=true;});
      }
    });
    var catRotationId=['house','money','health'][dayOfYear(new Date())%3];
    return{todayKey:todayKey,todayCount:s.dateMap[todayKey]||0,todayCat:todayCat,weekCount:weekCount,weekCat:weekCat,overdueCount:overdueCount,todayBounty:todayBounty,beforeNoonDone:beforeNoonDone,catRotationId:catRotationId};
  }

  function buildQuests(s){
    var ctx=questContext(s);
    var weekKey=ldk(monday(new Date()));
    var daily=[
      {id:'d-clear3-'+ctx.todayKey,   label:'Complete 3 tasks today',              reward:20,target:3,progress:ctx.todayCount},
      {id:'d-earlybird-'+ctx.todayKey,label:'Complete a task before 11am',         reward:15,target:1,progress:ctx.beforeNoonDone?1:0},
      {id:'d-noover-'+ctx.todayKey,   label:'End today with zero overdue tasks',   reward:25,target:1,progress:ctx.overdueCount===0?1:0},
      {id:'d-bounty-'+ctx.todayKey,   label:'Clear an overdue/avoided task today', reward:20,target:1,progress:ctx.todayBounty?1:0},
      {id:'d-cat-'+ctx.todayKey,      label:'Complete a '+htCAT[ctx.catRotationId].label+' task today',reward:15,target:1,progress:ctx.todayCat[ctx.catRotationId]>0?1:0,emoji:htCAT[ctx.catRotationId].emoji}
    ];
    var weekly=[
      {id:'w-clear15-'+weekKey,label:'Complete 15 tasks this week',                          reward:60,target:15,progress:ctx.weekCount},
      {id:'w-allcats-'+weekKey,label:'Complete 3+ tasks in every home category this week',   reward:70,target:3, progress:Math.min(ctx.weekCat.house,ctx.weekCat.money,ctx.weekCat.health)}
    ];
    return{daily:daily,weekly:weekly};
  }

  function claimQuest(id,reward){
    if(gamQuestClaims[id])return;
    gamRef.child('quests/claimed/'+id).set(true);
    gamRef.child('ledger').push({ts:Date.now(),pts:reward,kind:'quest',label:'Quest Reward'});
    showRewardToast([{emoji:'📜',label:'Quest Complete',pts:reward,cls:'quest'}]);
  }

  function streakDangerInfo(s){
    var yKey=ldk(new Date(Date.now()-86400000));
    var yesterdayMissed=!s.dateMap[yKey]&&!gamFrozen[yKey];
    if(!yesterdayMissed||s.freezesLeft<=0)return{show:false};
    var dd=new Date(Date.now()-2*86400000),priorStreak=0;
    while(s.dateMap[ldk(dd)]||gamFrozen[ldk(dd)]){priorStreak++;dd.setDate(dd.getDate()-1);}
    if(priorStreak<=0)return{show:false};
    return{show:true,dateKey:yKey,wouldSave:priorStreak};
  }

  // ── HOME TASK CONSTANTS ───────────────────────────────────────
  var htCAT={
    house: {label:'House',    emoji:'🏠',dot:'ht-dot-house', bar:'ht-bar-house' },
    money: {label:'Financial',emoji:'💳',dot:'ht-dot-money', bar:'ht-bar-money' },
    health:{label:'Health',   emoji:'🌿',dot:'ht-dot-health',bar:'ht-bar-health'},
  };
  var htFREQ={daily:'Daily',weekly:'Weekly',monthly:'Monthly'};

  // ── UTILS ─────────────────────────────────────────────────────
  function ldk(d){return d.toLocaleDateString('en-CA');}
  function ck(item){return item.completed_at?ldk(new Date(item.completed_at)):null;}
  function taskDue(t){if(!t.due)return null;return typeof t.due==='string'?t.due:t.due.date||null;}
  function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function monday(d){var date=new Date(d),day=date.getDay();date.setDate(date.getDate()+(day===0?-6:1-day));date.setHours(0,0,0,0);return date;}
  function htUid(){return Date.now().toString(36)+Math.random().toString(36).slice(2);}

  // ── HOME TASK HELPERS ─────────────────────────────────────────
  function htIsDue(item){
    if(item.type==='once') return !item.done;
    return !item.nextDue||item.nextDue<=Date.now();
  }
  function htIsDoneNow(item){
    if(item.type==='once') return !!item.done;
    return !!(item.nextDue&&item.nextDue>Date.now());
  }
  function htFreqMs(f){return{daily:86400000,weekly:604800000,monthly:30*86400000}[f]||86400000;}
  function htPersist(){
    var obj={};htItems.forEach(function(i){obj[i.id]=i;});
    htTasksRef.set(Object.keys(obj).length>0?obj:null);
  }
  function htCompletionsOnDay(d){
    var key=ldk(d),count=0;
    htItems.forEach(function(item){
      (item.completions||[]).forEach(function(ts){if(ldk(new Date(ts))===key)count++;});
    });
    return count;
  }
  function htCompletionsInWeek(ws,we){
    var s=ldk(ws),e=ldk(we),count=0;
    htItems.forEach(function(item){
      (item.completions||[]).forEach(function(ts){var k=ldk(new Date(ts));if(k>=s&&k<e)count++;});
    });
    return count;
  }
  function htMonthStart(){var d=new Date();d.setDate(1);d.setHours(0,0,0,0);return d.getTime();}
  function htMonthEnd(){var d=new Date();d.setMonth(d.getMonth()+1);d.setDate(0);d.setHours(23,59,59,999);return d.getTime();}
  function htExpectedThisMonth(item){
    if(!item.freq)return 1;
    var days=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate();
    return Math.max(1,{daily:days,weekly:Math.round(days/7),monthly:1}[item.freq]||1);
  }

  // ── TAB SWITCHING ─────────────────────────────────────────────
  function showTab(name){
    currentTab=name;
    ['tasks','stats','inbox','home','rewards'].forEach(function(t){
      var el=document.getElementById('tab-'+t);
      if(el) el.classList.toggle('active',t===name);
    });
    document.getElementById('pane-tasks').style.display=name==='tasks'?'block':'none';
    document.getElementById('pane-stats').style.display=name==='stats'?'block':'none';
    document.getElementById('pane-inbox').style.display=name==='inbox'?'block':'none';
    document.getElementById('pane-home').style.display=name==='home'?'block':'none';
    document.getElementById('pane-rewards').style.display=name==='rewards'?'block':'none';
    if(name==='home') renderHomeTasks();
    if(name==='stats'){renderCharts();renderProjectDials();renderHtStatsDials();}
    if(name==='rewards') renderRewards();
  }

  // ── INIT ──────────────────────────────────────────────────────
  async function init(){
    document.getElementById('loading').style.display='block';
    document.getElementById('main').style.display='none';
    document.getElementById('err').innerHTML='';
    try{
      var res=await Promise.all([DemoTodoist.getProjects(),DemoTodoist.getTasks()]);
      projects=res[0]||[];
      tasks=res[1]||[];
      var cd=await DemoTodoist.getCompleted();
      completed=cd.items||[];
      renderTasks();
      renderStats();
      renderRewards();
      syncEmailsFromTodoist();
      if(currentTab==='home') renderHomeTasks();
      document.getElementById('updated').textContent='Updated '+new Date().toLocaleTimeString();
    }catch(e){
      document.getElementById('err').innerHTML='<div class="err-box">'+e.message+'</div>';
    }finally{
      document.getElementById('loading').style.display='none';
      document.getElementById('main').style.display='block';
    }
  }

  // ── TODOIST → FIREBASE INBOX SYNC ────────────────────────────
  function syncEmailsFromTodoist(){
    var emailTasks=tasks.filter(function(t){return t.project_id===EMAIL_PROJECT_ID;});
    emailTasks.forEach(function(task){
      var emailId='td_'+task.id;
      var exists=izEmails.find(function(e){return e.id===emailId||e.todoistId===task.id;});
      if(!exists){
        emailsRef.child(emailId).set({
          id:emailId,sender:'',subject:task.content,
          priority:'needs-reply',dateReceived:ldk(new Date()),
          dateAdded:Date.now(),todoistId:task.id
        });
      }
    });
  }

  // ── INBOX HELPERS ─────────────────────────────────────────────
  function izDaysAgo(ds){var d=new Date(ds+'T00:00:00'),n=new Date();n.setHours(0,0,0,0);return Math.max(0,Math.floor((n-d)/86400000));}
  function izIsOverdue(e){return(e.priority==='needs-reply'||e.priority==='urgent')&&izDaysAgo(e.dateReceived)>2;}
  function izAgeBadge(days,priority){
    if(priority==='done')   return{cls:'iz-age-0',text:days===0?'Today':days+'d ago'};
    if(priority==='waiting')return{cls:'iz-age-1',text:days===0?'Today':days+'d'};
    if(days===0)return{cls:'iz-age-0',text:'Today'};
    if(days===1)return{cls:'iz-age-1',text:'1 day'};
    if(days===2)return{cls:'iz-age-2',text:'2 days'};
    if(days===3)return{cls:'iz-age-3',text:'3 days'};
    if(days<=5) return{cls:'iz-age-4',text:days+' days'};
    return{cls:'iz-age-5p',text:days+' days'};
  }
  function izHealthScore(){
    if(!izEmails.length)return 100;
    var overdue=izEmails.filter(izIsOverdue).length;
    var urgent=izEmails.filter(function(e){return e.priority==='urgent'&&izDaysAgo(e.dateReceived)<=2;}).length;
    var pending=izEmails.filter(function(e){return e.priority==='needs-reply'&&izDaysAgo(e.dateReceived)>0&&!izIsOverdue(e);}).length;
    return Math.max(0,Math.min(100,100-overdue*18-urgent*8-pending*3));
  }

  // ── RENDER INBOX ──────────────────────────────────────────────
  function renderInbox(){renderIzGauge();renderIzHeatmap();renderIzSplit();renderIzTabCounts();renderIzCards();}

  function renderIzGauge(){
    var arc=document.getElementById('iz-g-arc');if(!arc)return;
    var score=izHealthScore(),PI=Math.PI,R=80,CX=100,CY=100,totalArc=PI*R;
    var theta=PI*(1-score/100),dotX=CX+R*Math.cos(theta),dotY=CY-R*Math.sin(theta);
    var filled=(score/100)*totalArc;
    var color=score>=80?'#3fb950':score>=55?'#d4a017':score>=35?'#ff8800':'#ff4444';
    var lbl=score>=80?'Great shape':score>=55?'Some attention':score>=35?'Falling behind':'Needs focus';
    arc.setAttribute('stroke-dasharray',filled.toFixed(1)+' '+(totalArc+10).toFixed(1));
    arc.setAttribute('stroke',color);
    document.getElementById('iz-g-dot').setAttribute('cx',dotX.toFixed(1));
    document.getElementById('iz-g-dot').setAttribute('cy',dotY.toFixed(1));
    document.getElementById('iz-g-dot').setAttribute('fill',color);
    document.getElementById('iz-g-score').textContent=score;
    document.getElementById('iz-g-score').setAttribute('fill',color);
    document.getElementById('iz-g-label').textContent=lbl;
  }

  function renderIzHeatmap(){
    var el=document.getElementById('iz-heatmap');if(!el)return;
    var counts=[0,0,0,0,0,0,0],days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    izEmails.forEach(function(e){counts[(new Date(e.dateReceived+'T00:00:00').getDay()+6)%7]++;});
    var max=Math.max.apply(null,counts.concat([1]));
    var html='<div class="iz-hmap-grid"><div class="iz-hmap-rlabel"></div>';
    days.forEach(function(d){html+='<div class="iz-hmap-dlabel">'+d+'</div>';});
    html+='</div><div class="iz-hmap-grid" style="margin-top:3px"><div class="iz-hmap-rlabel">#</div>';
    counts.forEach(function(c){
      var t=c===0?0:Math.ceil((c/max)*5),alphas=[0,.12,.25,.42,.62,.82];
      var bg=c===0?'rgba(255,255,255,0.04)':'rgba(99,102,241,'+alphas[Math.min(t,5)]+')';
      html+='<div class="iz-hmap-cell'+(c>0?' has-data':'')+'" style="background:'+bg+'">'+(c||'')+'</div>';
    });
    el.innerHTML=html+'</div>';
  }

  function renderIzSplit(){
    var barEl=document.getElementById('iz-split-bar'),legEl=document.getElementById('iz-split-leg');if(!barEl)return;
    var action=izEmails.filter(function(e){return e.priority==='urgent'||e.priority==='needs-reply';}).length;
    var waiting=izEmails.filter(function(e){return e.priority==='waiting';}).length;
    var done=izEmails.filter(function(e){return e.priority==='done';}).length;
    var total=izEmails.length||1;
    barEl.innerHTML='<div class="iz-split-seg" style="width:'+(action/total*100).toFixed(1)+'%;background:#d4a017;opacity:.85"></div><div class="iz-split-seg" style="width:'+(waiting/total*100).toFixed(1)+'%;background:#4488ff;opacity:.85"></div><div class="iz-split-seg" style="width:'+(done/total*100).toFixed(1)+'%;background:#3fb950;opacity:.85"></div>';
    legEl.innerHTML='<div class="iz-split-leg-row"><div class="iz-split-dot" style="background:#d4a017"></div>Action: <strong>'+action+'</strong></div><div class="iz-split-leg-row"><div class="iz-split-dot" style="background:#4488ff"></div>Waiting: <strong>'+waiting+'</strong></div><div class="iz-split-leg-row"><div class="iz-split-dot" style="background:#3fb950"></div>Done: <strong>'+done+'</strong></div>';
  }

  function renderIzTabCounts(){
    var ac=document.getElementById('iz-tc-action');if(!ac)return;
    ac.textContent=izEmails.filter(function(e){return e.priority==='urgent'||e.priority==='needs-reply';}).length;
    document.getElementById('iz-tc-waiting').textContent=izEmails.filter(function(e){return e.priority==='waiting';}).length;
    document.getElementById('iz-tc-done').textContent=izEmails.filter(function(e){return e.priority==='done';}).length;
  }

  function renderIzCards(){
    var el=document.getElementById('iz-cards');if(!el)return;
    var list=[];
    if(izView==='action'){
      list=izEmails.filter(function(e){return e.priority==='urgent'||e.priority==='needs-reply';});
      list.sort(function(a,b){
        var ao=izIsOverdue(a)?1:0,bo=izIsOverdue(b)?1:0;if(bo!==ao)return bo-ao;
        var ap=a.priority==='urgent'?1:0,bp=b.priority==='urgent'?1:0;if(bp!==ap)return bp-ap;
        return a.dateReceived<b.dateReceived?-1:1;
      });
    }else if(izView==='waiting'){
      list=izEmails.filter(function(e){return e.priority==='waiting';}).sort(function(a,b){return a.dateReceived<b.dateReceived?-1:1;});
    }else{
      list=izEmails.filter(function(e){return e.priority==='done';}).sort(function(a,b){return a.dateReceived<b.dateReceived?1:-1;});
    }
    if(!list.length){
      var msgs={action:'✅ Nothing needs action.',waiting:'🔵 No emails waiting.',done:'📁 Done pile is empty.'};
      el.innerHTML='<div class="iz-empty">'+msgs[izView]+'</div>';return;
    }
    el.innerHTML=list.map(function(email){
      var days=izDaysAgo(email.dateReceived),overdue=izIsOverdue(email);
      var badge=izAgeBadge(days,email.priority),info=IZ_PINFO[email.priority];
      return '<div class="iz-ecard p-'+email.priority+'" data-izid="'+email.id+'">'+
        '<div class="iz-ecard-icon">'+info.emoji+'</div>'+
        '<div class="iz-ecard-info">'+
          '<div class="iz-ecard-sender">'+esc(email.sender||'—')+'</div>'+
          '<div class="iz-ecard-subject">'+esc(email.subject)+(overdue?' 🚨':'')+'</div>'+
        '</div>'+
        '<div class="iz-age-badge '+badge.cls+'">'+badge.text+'</div>'+
        '<div class="iz-ecard-btns">'+
          '<button class="iz-ibtn" data-izaction="edit" data-izid="'+email.id+'" title="Edit">✎</button>'+
          (email.priority!=='done'
            ?'<button class="iz-ibtn" data-izaction="done" data-izid="'+email.id+'" title="Done">✓</button>'
            :'<button class="iz-ibtn" data-izaction="unarchive" data-izid="'+email.id+'" title="Needs reply">↩</button>')+
          '<button class="iz-ibtn" data-izaction="delete" data-izid="'+email.id+'" title="Delete">✕</button>'+
        '</div></div>';
    }).join('');
  }

  document.addEventListener('click',function(e){
    var btn=e.target.closest('[data-izaction]');if(!btn)return;
    var id=btn.dataset.izid,action=btn.dataset.izaction;
    if(action==='edit'){izOpenPanel(id);}
    else if(action==='delete'){emailsRef.child(id).remove();}
    else if(action==='done'){izMarkDone(id);}
    else if(action==='unarchive'){emailsRef.child(id).update({priority:'needs-reply'});}
  });

  // ── INBOX ↔ TASKS/TODOIST SYNC ─────────────────────────────────
  async function izMarkDone(id){
    var email=izEmails.find(function(e){return e.id===id;});if(!email)return;
    emailsRef.child(id).update({priority:'done'});
    if(!email.todoistId)return;
    var task=tasks.find(function(t){return t.id===email.todoistId;});
    if(!task)return;
    try{
      await DemoTodoist.closeTask(email.todoistId);
      tasks=tasks.filter(function(t){return t.id!==email.todoistId;});
      completed.push({project_id:task.project_id,completed_at:new Date().toISOString(),task_id:task.id});
      renderTasks();renderProjectDials();renderCharts();renderRewards();
      if(currentTab==='home') renderHtTodoistSection();
    }catch(e){/* todoist sync failed */}
  }
  function izSyncDoneFromTodoistId(todoistId){
    var email=izEmails.find(function(e){return e.todoistId===todoistId;});
    if(email&&email.priority!=='done') emailsRef.child(email.id).update({priority:'done'});
  }

  function izSetTab(v){
    izView=v;
    ['action','waiting','done'].forEach(function(t){
      var el=document.getElementById('iz-tab-'+t);if(el)el.classList.toggle('active',t===v);
    });
    renderIzCards();
  }

  function izOpenPanel(id){
    izEditId=id||null;izSelP=null;
    document.querySelectorAll('.iz-pbtn').forEach(function(b){b.className='iz-pbtn';});
    if(id){
      var email=izEmails.find(function(em){return em.id===id;});if(!email)return;
      document.getElementById('iz-f-sender').value=email.sender||'';
      document.getElementById('iz-f-subject').value=email.subject||'';
      document.getElementById('iz-f-date').value=email.dateReceived||'';
      izSelectPriority(email.priority);
      document.getElementById('email-sheet-title').textContent='Edit Email';
      document.getElementById('iz-submit-btn').textContent='Save Changes →';
    }else{
      document.getElementById('iz-f-sender').value='';
      document.getElementById('iz-f-subject').value='';
      document.getElementById('iz-f-date').value=ldk(new Date());
      document.getElementById('email-sheet-title').textContent='Add Email';
      document.getElementById('iz-submit-btn').textContent='Save Email →';
    }
    document.getElementById('email-overlay').classList.add('open');
    setTimeout(function(){document.getElementById('iz-f-sender').focus();},150);
  }

  function izClosePanel(){
    document.getElementById('email-overlay').classList.remove('open');
    izEditId=null;izSelP=null;
  }

  function izSelectPriority(p){
    izSelP=p;
    document.querySelectorAll('.iz-pbtn').forEach(function(b){b.className=b.dataset.p===p?'iz-pbtn sel-'+p:'iz-pbtn';});
  }

  document.addEventListener('click',function(e){
    var btn=e.target.closest('.iz-pbtn');if(btn)izSelectPriority(btn.dataset.p);
  });

  async function izSubmit(){
    var sender=document.getElementById('iz-f-sender').value.trim();
    var subject=document.getElementById('iz-f-subject').value.trim();
    var date=document.getElementById('iz-f-date').value||ldk(new Date());
    if(!subject){document.getElementById('iz-f-subject').focus();return;}
    if(!izSelP)return;
    var btn=document.getElementById('iz-submit-btn');
    btn.textContent='Saving…';btn.disabled=true;
    try{
      if(izEditId){
        await emailsRef.child(izEditId).update({sender:sender,subject:subject,priority:izSelP,dateReceived:date});
      }else{
        var newId=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
        await emailsRef.child(newId).set({id:newId,sender:sender,subject:subject,priority:izSelP,dateReceived:date,dateAdded:Date.now()});
        try{
          var content=sender?sender+' — '+subject:subject;
          var tdPriority=izSelP==='urgent'?4:izSelP==='needs-reply'?3:2;
          var t=await DemoTodoist.addTask({content:content,project_id:EMAIL_PROJECT_ID,priority:tdPriority});
          if(t&&t.id){await emailsRef.child(newId).update({todoistId:t.id});tasks.push(t);renderTasks();renderProjectDials();}
        }catch(e){/* todoist sync failed */}
      }
      izClosePanel();
    }catch(e){alert('Failed: '+e.message);}
    finally{btn.textContent='Save Email →';btn.disabled=false;}
  }

  // ── TASKS TAB ─────────────────────────────────────────────────
  function renderTasks(){
    var today=ldk(new Date());
    var wk=ldk(new Date(Date.now()-7*24*60*60*1000));
    var container=document.getElementById('projects-container');
    container.innerHTML='';
    var others=projects.filter(function(p){
      return !p.is_inbox_project && p.name.toLowerCase()!=='home';
    }).sort(function(a,b){return a.name.localeCompare(b.name);});
    others.forEach(function(p){
      var ptasks=tasks.filter(function(t){return t.project_id===p.id;});
      var done=completed.filter(function(t){var k=ck(t);return t.project_id===p.id&&k&&k>=wk;}).length;
      var section=document.createElement('div');
      section.className='proj-section';
      section.id='ps-'+p.id;
      var pct=(ptasks.length+done)===0?0:done/(ptasks.length+done);
      var circ=2*Math.PI*22,offset=circ*(1-pct);
      var col=pct>=0.7?'#4ade80':pct>=0.35?'#facc15':'#6366f1';
      section.innerHTML=
        '<div class="ps-hdr">'+
          '<div class="ps-left">'+
            '<div class="mini-dial">'+
              '<svg viewBox="0 0 60 60" width="38" height="38">'+
                '<circle cx="30" cy="30" r="22" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="7"/>'+
                '<circle cx="30" cy="30" r="22" fill="none" stroke="'+col+'" stroke-width="7" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+offset.toFixed(1)+'" stroke-linecap="round" transform="rotate(-90 30 30)"/>'+
              '</svg>'+
              '<div class="mini-dial-lbl" style="color:'+col+'">'+done+'</div>'+
            '</div>'+
            '<div><div class="ps-name">'+esc(p.name)+'</div><div class="ps-meta">'+ptasks.length+' active · '+done+' done this week</div></div>'+
          '</div>'+
          '<button class="add-proj-btn" onclick="window._openAdd(\''+p.id+'\',\''+esc(p.name)+'\')">+ Add</button>'+
        '</div>'+
        '<div class="ps-tasks" id="ptasks-'+p.id+'"></div>';
      container.appendChild(section);
      var listEl=document.getElementById('ptasks-'+p.id);
      if(!ptasks.length){
        listEl.innerHTML='<div class="ps-empty">No active tasks</div>';
      }else{
        ptasks.slice().sort(function(a,b){
          var ad=taskDue(a),bd=taskDue(b);
          if(ad&&!bd)return -1;if(!ad&&bd)return 1;
          if(ad&&bd)return ad.localeCompare(bd);
          return 0;
        }).forEach(function(task){
          var due=taskDue(task),badge='',dueStr='';
          if(due){
            if(due<today)badge='<span class="badge over">OVERDUE</span>';
            else if(due===today)badge='<span class="badge tod">TODAY</span>';
            dueStr='<div class="t-due">'+new Date(due+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</div>';
          }
          var row=document.createElement('div');
          row.className='t-row';row.id='ti-'+task.id;
          row.innerHTML='<div class="t-body"><div class="t-title">'+esc(task.content)+badge+'</div>'+dueStr+'</div><button class="done-btn" onclick="window._mc(\''+task.id+'\')">✓</button>';
          listEl.appendChild(row);
        });
      }
    });
  }

  // ── STATS TAB ─────────────────────────────────────────────────
  function renderStats(){
    renderCharts();
    renderProjectDials();
    renderHtStatsDials();
  }

  function renderCharts(){
    var linked={};htItems.forEach(function(i){if(i.todoistId)linked[i.todoistId]=true;});
    var labels=[],data=[];
    for(var i=6;i>=0;i--){
      var d=new Date();d.setDate(d.getDate()-i);
      labels.push(i===0?'Today':d.toLocaleDateString('en-US',{weekday:'short'}));
      data.push(completed.filter(function(t){return ck(t)===ldk(d)&&!linked[t.task_id];}).length+htCompletionsOnDay(d));
    }
    makeBar('dailyChart',labels,data,'rgba(99,102,241,');
    var wl=[],wd=[];
    for(var j=7;j>=0;j--){
      var ws=monday(new Date(Date.now()-j*7*24*60*60*1000));
      var we=new Date(ws.getTime()+7*24*60*60*1000);
      var s=ldk(ws),e=ldk(we);
      wd.push(completed.filter(function(t){var k=ck(t);return k&&k>=s&&k<e&&!linked[t.task_id];}).length+htCompletionsInWeek(ws,we));
      wl.push(j===0?'This wk':ws.toLocaleDateString('en-US',{month:'short',day:'numeric'}));
    }
    makeBar('weeklyChart',wl,wd,'rgba(16,185,129,');
  }

  function makeBar(id,labels,data,color){
    if(charts[id])charts[id].destroy();
    charts[id]=new Chart(document.getElementById(id),{
      type:'bar',
      data:{labels:labels,datasets:[{data:data,backgroundColor:data.map(function(_,i){return i===data.length-1?color+'0.9)':color+'0.4)';}),borderRadius:6,borderSkipped:false}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{color:'#64748b',font:{size:11}}},y:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#64748b',font:{size:11},stepSize:1},beginAtZero:true}}}
    });
  }

  function renderProjectDials(){
    var wk=ldk(new Date(Date.now()-7*24*60*60*1000));
    var grid=document.getElementById('dials-grid');
    grid.innerHTML='';
    var others=projects.filter(function(p){return !p.is_inbox_project;}).sort(function(a,b){return a.name.localeCompare(b.name);});
    others.forEach(function(p){
      var active=tasks.filter(function(t){return t.project_id===p.id;}).length;
      var done=completed.filter(function(t){var k=ck(t);return t.project_id===p.id&&k&&k>=wk;}).length;
      var total=active+done;
      var pct=total===0?0:done/total;
      var circ=2*Math.PI*48,offset=circ*(1-pct);
      var col=pct>=0.7?'#4ade80':pct>=0.35?'#facc15':'#6366f1';
      var pctLabel=total===0?'—':Math.round(pct*100)+'%';
      var card=document.createElement('div');
      card.className='dial-card';
      card.innerHTML=
        '<div class="big-dial">'+
          '<svg viewBox="0 0 120 120" width="110" height="110">'+
            '<circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="10"/>'+
            '<circle cx="60" cy="60" r="48" fill="none" stroke="'+col+'" stroke-width="10" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+offset.toFixed(1)+'" stroke-linecap="round" transform="rotate(-90 60 60)"/>'+
          '</svg>'+
          '<div class="big-dial-lbl">'+
            '<div class="dial-pct" style="color:'+col+'">'+pctLabel+'</div>'+
            '<div class="dial-sub">'+done+' / '+total+'</div>'+
          '</div>'+
        '</div>'+
        '<div class="dial-name">'+esc(p.name)+'</div>'+
        '<div class="dial-detail">'+active+' active · '+done+' done this wk</div>';
      grid.appendChild(card);
    });
    if(!grid.children.length) grid.innerHTML='<p style="color:#475569;font-size:13px">No projects with tasks.</p>';
  }

  function renderHtStatsDials(){
    var grid=document.getElementById('ht-dials-grid');if(!grid)return;
    grid.innerHTML='';
    var ms=htMonthStart(),me=htMonthEnd();
    ['house','money','health'].forEach(function(cat){
      var catItems=htItems.filter(function(i){return i.cat===cat;});
      var total=0,done=0;
      catItems.forEach(function(item){
        if(item.type==='once'){
          if(item.at>=ms){total++;if(item.done)done++;}
        }else{
          var comps=(item.completions||[]).filter(function(t){return t>=ms&&t<=me;}).length;
          var expected=htExpectedThisMonth(item);
          total+=expected;done+=Math.min(comps,expected);
        }
      });
      var pct=total>0?Math.round((done/total)*100):0;
      var circ=2*Math.PI*48,offset=circ*(1-pct/100);
      var col=pct>=70?'#4ade80':pct>=35?'#facc15':'#6366f1';
      var pctLabel=total===0?'—':pct+'%';
      var card=document.createElement('div');
      card.className='dial-card';
      card.innerHTML=
        '<div class="big-dial">'+
          '<svg viewBox="0 0 120 120" width="110" height="110">'+
            '<circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="10"/>'+
            '<circle cx="60" cy="60" r="48" fill="none" stroke="'+col+'" stroke-width="10" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+offset.toFixed(1)+'" stroke-linecap="round" transform="rotate(-90 60 60)"/>'+
          '</svg>'+
          '<div class="big-dial-lbl">'+
            '<div class="dial-pct" style="color:'+col+'">'+pctLabel+'</div>'+
            '<div class="dial-sub">'+done+'/'+total+'</div>'+
          '</div>'+
        '</div>'+
        '<div class="dial-name">'+htCAT[cat].emoji+' '+htCAT[cat].label+'</div>'+
        '<div class="dial-detail">'+catItems.length+' task'+(catItems.length!==1?'s':'')+' · this month</div>';
      grid.appendChild(card);
    });
    if(!grid.children.length) grid.innerHTML='<p style="color:#475569;font-size:13px">No home tasks yet.</p>';
  }

  // ── REWARDS TAB ───────────────────────────────────────────────
  var BADGES=[
    {id:'first',  emoji:'🌱',name:'First Steps',   desc:'Complete 1 task',        check:function(s){return s.totalCompletions>=1;}},
    {id:'ten',    emoji:'⭐',name:'Getting Going',  desc:'Complete 10 tasks',      check:function(s){return s.totalCompletions>=10;}},
    {id:'fifty',  emoji:'🥈',name:'Half Century',   desc:'Complete 50 tasks',      check:function(s){return s.totalCompletions>=50;}},
    {id:'hundred',emoji:'🥇',name:'Century Club',   desc:'Complete 100 tasks',     check:function(s){return s.totalCompletions>=100;}},
    {id:'streak3',emoji:'🔥',name:'On Fire',        desc:'3-day streak',           check:function(s){return s.longestStreak>=3;}},
    {id:'streak7',emoji:'💪',name:'Consistent',     desc:'7-day streak',           check:function(s){return s.longestStreak>=7;}},
    {id:'streak30',emoji:'🏔️',name:'Unstoppable',   desc:'30-day streak',          check:function(s){return s.longestStreak>=30;}},
    {id:'busyday',emoji:'⚡',name:'Speed Runner',    desc:'5 tasks in one day',     check:function(s){return s.maxDay>=5;}},
    {id:'house',  emoji:'🏠',name:'House Hero',     desc:'20 house tasks done',    check:function(s){return s.catCounts.house>=20;}},
    {id:'money',  emoji:'💳',name:'Money Master',   desc:'20 financial tasks done',check:function(s){return s.catCounts.money>=20;}},
    {id:'health', emoji:'🌿',name:'Health Nut',     desc:'20 health tasks done',   check:function(s){return s.catCounts.health>=20;}},
    {id:'level5', emoji:'👑',name:'Level 5',        desc:'Reach level 5',          check:function(s){return s.level>=5;}},
    {id:'jackpot',emoji:'🎰',name:'Jackpot!',       desc:'Hit a Legendary loot drop',     check:function(s){return s.jackpotHit;}},
    {id:'questmaster',emoji:'📜',name:'Quest Master',desc:'Claim 10 quests',             check:function(s){return s.questsClaimed>=10;}},
    {id:'bountyhunter',emoji:'🎯',name:'Bounty Hunter',desc:'Earn 200 pts from bounties', check:function(s){return s.bountyTotal>=200;}},
    {id:'iceman',emoji:'🧊',name:'Ice Cold',        desc:'Use a streak freeze',    check:function(s){return s.freezesUsedEver>=1;}}
  ];

  function gamStats(){
    var linked={};htItems.forEach(function(i){if(i.todoistId)linked[i.todoistId]=true;});
    var dateMap={};
    completed.forEach(function(t){
      if(linked[t.task_id])return;
      var k=ck(t);if(k)dateMap[k]=(dateMap[k]||0)+1;
    });
    var catCounts={house:0,money:0,health:0};
    var htRepeatTotal=0,htOnceTotal=0;
    htItems.forEach(function(item){
      if(item.type==='repeat'){
        (item.completions||[]).forEach(function(ts){
          var k=ldk(new Date(ts));dateMap[k]=(dateMap[k]||0)+1;
          catCounts[item.cat]=(catCounts[item.cat]||0)+1;
        });
        htRepeatTotal+=(item.completions||[]).length;
      }else if(item.done){
        htOnceTotal++;
        catCounts[item.cat]=(catCounts[item.cat]||0)+1;
      }
    });
    var todoistTotal=completed.filter(function(t){return !linked[t.task_id];}).length;
    var totalCompletions=todoistTotal+htRepeatTotal+htOnceTotal;
    var basePoints=totalCompletions*10;

    var ledgerBonus=0,jackpotHit=false,bountyTotal=0,lootTotal=0,questPoints=0,questsClaimed=0;
    Object.keys(gamLedger).forEach(function(k){
      var e=gamLedger[k];if(!e)return;
      ledgerBonus+=e.pts||0;
      if(e.kind==='loot'){lootTotal+=e.pts||0;if(e.rarity==='legendary')jackpotHit=true;}
      if(e.kind==='bounty')bountyTotal+=e.pts||0;
      if(e.kind==='quest'){questPoints+=e.pts||0;questsClaimed++;}
    });
    var points=basePoints+ledgerBonus;

    var today=new Date();today.setHours(0,0,0,0);
    var d=new Date(today);
    if(!dateMap[ldk(d)]&&!gamFrozen[ldk(d)]) d.setDate(d.getDate()-1);
    var currentStreak=0;
    while(dateMap[ldk(d)]||gamFrozen[ldk(d)]){currentStreak++;d.setDate(d.getDate()-1);}

    var keys=Object.keys(dateMap).concat(Object.keys(gamFrozen)).filter(function(k,i,arr){return arr.indexOf(k)===i;}).sort();
    var longestStreak=0,run=0,prev=null;
    keys.forEach(function(k){
      if(prev){
        var diff=Math.round((new Date(k+'T00:00:00')-new Date(prev+'T00:00:00'))/86400000);
        run=diff===1?run+1:1;
      }else run=1;
      longestStreak=Math.max(longestStreak,run);
      prev=k;
    });
    longestStreak=Math.max(longestStreak,currentStreak);

    var maxDay=0;
    Object.keys(dateMap).forEach(function(k){maxDay=Math.max(maxDay,dateMap[k]);});

    var levelInfo=levelForPoints(points);
    var rank=rankFor(levelInfo.level);

    var monthPrefix=ldk(new Date()).slice(0,7);
    var freezesUsedThisMonth=Object.keys(gamFrozen).filter(function(k){return k.slice(0,7)===monthPrefix;}).length;
    var freezesLeft=Math.max(0,FREEZE_LIMIT-freezesUsedThisMonth);
    var freezesUsedEver=Object.keys(gamFrozen).length;

    return{
      points:points,level:levelInfo.level,pointsIntoLevel:levelInfo.into,pointsForLevel:levelInfo.need,rank:rank,
      basePoints:basePoints,ledgerBonus:ledgerBonus,lootTotal:lootTotal,bountyTotal:bountyTotal,questPoints:questPoints,questsClaimed:questsClaimed,jackpotHit:jackpotHit,
      totalCompletions:totalCompletions,todoistTotal:todoistTotal,htTotal:htRepeatTotal+htOnceTotal,
      currentStreak:currentStreak,longestStreak:longestStreak,maxDay:maxDay,catCounts:catCounts,
      freezesLeft:freezesLeft,freezeLimit:FREEZE_LIMIT,freezesUsedEver:freezesUsedEver,
      dateMap:dateMap
    };
  }

  function renderRewards(){
    var grid=document.getElementById('rw-badges-grid');if(!grid)return;
    var s=gamStats();
    document.getElementById('rw-level-num').textContent=s.level;
    document.getElementById('rw-level-title-num').textContent=s.level;
    document.getElementById('rw-rank-name').textContent=s.rank.emoji+' '+s.rank.title;
    document.getElementById('rw-level-bar').style.width=s.pointsForLevel>0?Math.round((s.pointsIntoLevel/s.pointsForLevel)*100)+'%':'0%';
    document.getElementById('rw-level-sub').textContent=s.pointsIntoLevel+' / '+s.pointsForLevel+' pts to Level '+(s.level+1);
    document.getElementById('rw-streak-num').textContent=s.currentStreak;
    document.getElementById('rw-streak-best').textContent='Best: '+s.longestStreak+' day'+(s.longestStreak!==1?'s':'');
    document.getElementById('rw-streak-flame').classList.toggle('lit',s.currentStreak>0);

    var freezeEl=document.getElementById('rw-freeze-info');
    if(freezeEl) freezeEl.textContent='🧊 '+s.freezesLeft+'/'+s.freezeLimit+' freezes left this month';
    var bannerEl=document.getElementById('rw-freeze-banner');
    if(bannerEl){
      var danger=streakDangerInfo(s);
      if(danger.show){
        bannerEl.style.display='flex';
        bannerEl.innerHTML='<div class="rw-freeze-msg">You missed yesterday — use a freeze to keep your '+danger.wouldSave+'-day streak?</div><button class="rw-freeze-btn" onclick="window._useFreeze(\''+danger.dateKey+'\')">🧊 Use Freeze</button>';
      }else{
        bannerEl.style.display='none';bannerEl.innerHTML='';
      }
    }

    document.getElementById('rw-stats-row').innerHTML=
      '<div class="rw-stat-card"><div class="rw-stat-num">'+s.points+'</div><div class="rw-stat-lbl">Total Points</div></div>'+
      '<div class="rw-stat-card"><div class="rw-stat-num">'+s.totalCompletions+'</div><div class="rw-stat-lbl">Tasks Done</div></div>'+
      '<div class="rw-stat-card"><div class="rw-stat-num">'+s.longestStreak+'</div><div class="rw-stat-lbl">Best Streak</div></div>'+
      '<div class="rw-stat-card"><div class="rw-stat-num">'+s.lootTotal+'</div><div class="rw-stat-lbl">Loot Points</div></div>'+
      '<div class="rw-stat-card"><div class="rw-stat-num">'+s.bountyTotal+'</div><div class="rw-stat-lbl">Bounty Points</div></div>'+
      '<div class="rw-stat-card"><div class="rw-stat-num">'+s.questsClaimed+'</div><div class="rw-stat-lbl">Quests Claimed</div></div>';

    var quests=buildQuests(s);
    renderQuestList('rw-daily-quests',quests.daily);
    renderQuestList('rw-weekly-quests',quests.weekly);

    grid.innerHTML=BADGES.map(function(b){
      var unlocked=b.check(s);
      return '<div class="rw-badge'+(unlocked?'':' locked')+'">'+
        '<div class="rw-badge-emoji">'+(unlocked?b.emoji:'🔒')+'</div>'+
        '<div class="rw-badge-name">'+b.name+'</div>'+
        '<div class="rw-badge-desc">'+b.desc+'</div>'+
      '</div>';
    }).join('');
  }

  function renderQuestList(elId,quests){
    var el=document.getElementById(elId);if(!el)return;
    el.innerHTML=quests.map(function(q){
      var pct=Math.min(100,Math.round((q.progress/q.target)*100));
      var done=q.progress>=q.target;
      var claimed=!!gamQuestClaims[q.id];
      return '<div class="rw-quest'+(done?' done':'')+(claimed?' claimed':'')+'">'+
        '<div class="rw-quest-info">'+
          '<div class="rw-quest-label">'+(q.emoji?q.emoji+' ':'')+esc(q.label)+'</div>'+
          '<div class="rw-quest-bar-track"><div class="rw-quest-bar-fill" style="width:'+pct+'%"></div></div>'+
          '<div class="rw-quest-sub">'+q.progress+' / '+q.target+' · +'+q.reward+' pts</div>'+
        '</div>'+
        (claimed?'<div class="rw-quest-claimed-tag">✓ Claimed</div>':
          done?'<button class="rw-quest-claim" onclick="window._claimQuest(\''+q.id+'\','+q.reward+')">Claim</button>':
          '<div class="rw-quest-locked">🔒</div>')+
      '</div>';
    }).join('');
  }

  // ── HOME TASKS TAB ────────────────────────────────────────────
  function renderHomeTasks(){
    renderHtUrgent();
    renderHtTodoistSection();
    renderHtCategories();
    renderHtClear();
  }

  function renderHtUrgent(){
    var el=document.getElementById('ht-urgent');if(!el)return;
    var urgent=htItems.find(function(i){return i.urgent;});
    if(!urgent){
      el.innerHTML='<div class="ht-urgent-none">No urgent task — tap 🚩 on a task to mark one</div>';
      return;
    }
    var done=htIsDoneNow(urgent);
    el.innerHTML='<div class="ht-urgent-banner '+(done?'complete':'pending')+'">'+
      '<div style="font-size:22px">'+(done?'✅':'🚨')+'</div>'+
      '<div class="ht-urgent-info">'+
        '<div class="ht-urgent-text">'+esc(urgent.text)+'</div>'+
        '<div class="ht-urgent-badge '+(done?'complete':'pending')+'">'+(done?'Done — great work':'Needs doing this month')+' · '+htCAT[urgent.cat].label+'</div>'+
      '</div>'+
      '<button class="ht-check '+(done?'checked':'')+'" onclick="window._htToggle(\''+urgent.id+'\')"></button>'+
    '</div>';
  }

  function renderHtTodoistSection(){
    var el=document.getElementById('ht-todoist-tasks');if(!el)return;
    var homeProject=projects.find(function(p){return p.name.toLowerCase()==='home';});
    if(!homeProject){
      el.innerHTML='<div class="ht-empty-card">No "Home" project found in Todoist</div>';
      return;
    }
    var homeTasks=tasks.filter(function(t){return t.project_id===homeProject.id;});
    var today=ldk(new Date());
    var rows=homeTasks.length?homeTasks.slice().sort(function(a,b){
      var ad=taskDue(a),bd=taskDue(b);
      if(ad&&!bd)return -1;if(!ad&&bd)return 1;
      if(ad&&bd)return ad.localeCompare(bd);
      return 0;
    }).map(function(task){
      var due=taskDue(task),badge='',dueStr='';
      if(due){
        if(due<today)badge='<span class="badge over">OVERDUE</span>';
        else if(due===today)badge='<span class="badge tod">TODAY</span>';
        dueStr='<div class="t-due">'+new Date(due+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</div>';
      }
      return '<div class="t-row" id="ti-'+task.id+'">'+
        '<div class="t-body"><div class="t-title">'+esc(task.content)+badge+'</div>'+dueStr+'</div>'+
        '<button class="done-btn" onclick="window._mc(\''+task.id+'\')">✓</button>'+
      '</div>';
    }).join(''):'<div class="ps-empty">No active tasks</div>';
    el.innerHTML='<div class="proj-section">'+
      '<div class="ps-hdr">'+
        '<div class="ps-left"><div class="ps-name">📋 Todoist · Home</div><div class="ps-meta">'+homeTasks.length+' active</div></div>'+
        '<button class="add-proj-btn" onclick="window._openAdd(\''+homeProject.id+'\',\'Home\')">+ Add</button>'+
      '</div>'+
      '<div class="ps-tasks">'+rows+'</div>'+
    '</div>';
  }

  function renderHtCategories(){
    var el=document.getElementById('ht-task-blocks');if(!el)return;
    el.innerHTML=['house','money','health'].map(function(cat){
      var mine=htItems.filter(function(i){return i.cat===cat;});
      var active=mine.filter(htIsDue);
      var inactive=mine.filter(function(i){return !htIsDue(i);});
      var sorted=active.filter(function(i){return i.priority==='high';})
        .concat(active.filter(function(i){return i.priority==='normal';}))
        .concat(inactive);
      var rows=sorted.length?sorted.map(function(item){
        var doneNow=htIsDoneNow(item);
        var rBadge=item.type==='repeat'?'<span class="ht-repeat-badge">'+htFREQ[item.freq]+'</span>':'';
        var hTag=item.priority==='high'&&!doneNow?'<span class="ht-high-tag">High</span>':'';
        var cc=(item.completions||[]).length;
        var sub=item.type==='repeat'?(cc+' completion'+(cc!==1?'s':'')+' total'):(item.done?'Done':'');
        return '<div class="ht-task '+(doneNow?'done-task':'')+'">'+
          '<button class="ht-check '+(doneNow?'checked':'')+'" onclick="window._htToggle(\''+item.id+'\')"></button>'+
          '<div class="ht-task-body">'+
            '<div class="ht-task-text">'+esc(item.text)+rBadge+hTag+'</div>'+
            (sub?'<div class="ht-task-sub">'+sub+'</div>':'')+
          '</div>'+
          '<div class="ht-task-actions">'+
            '<button class="ht-flag-btn '+(item.urgent?'active':'')+'" onclick="window._htSetUrgent(\''+item.id+'\')" title="Mark urgent">🚩</button>'+
            '<button class="ht-action-btn" onclick="window._htOpenEdit(\''+item.id+'\')" title="Edit">✏️</button>'+
            '<button class="ht-action-btn del" onclick="window._htDelete(\''+item.id+'\')" title="Delete">✕</button>'+
          '</div>'+
        '</div>';
      }).join(''):'<div class="ht-empty-note">Nothing here yet</div>';
      return '<div class="ht-cat-block">'+
        '<div class="ht-cat-head">'+
          '<div class="ht-cat-title">'+htCAT[cat].emoji+' '+htCAT[cat].label+'</div>'+
          '<button class="ht-add-cat-btn" onclick="window._htOpenModal(\''+cat+'\')">+</button>'+
        '</div>'+
        '<div class="ht-task-list">'+rows+'</div>'+
      '</div>';
    }).join('');
  }

  function renderHtClear(){
    var n=htItems.filter(function(i){return i.type==='once'&&i.done;}).length;
    var el=document.getElementById('ht-clear-area');if(!el)return;
    el.innerHTML=n?'<button class="ht-clear-btn" onclick="window._htClearDone()">Remove '+n+' completed one-off task'+(n>1?'s':'')+'</button>':'';
  }

  // ── HOME TASK ACTIONS ─────────────────────────────────────────
  function htToggle(id){
    var htItem=htItems.find(function(i){return i.id===id;});if(!htItem)return;
    var wasDone=htIsDoneNow(htItem);
    htItems=htItems.map(function(i){
      if(i.id!==id)return i;
      if(i.type==='once') return Object.assign({},i,{done:!i.done});
      var comps=i.completions||[];
      var wd=i.nextDue&&i.nextDue>Date.now();
      if(wd) return Object.assign({},i,{completions:comps.slice(0,-1),nextDue:null});
      var now=Date.now();
      return Object.assign({},i,{completions:comps.concat([now]),nextDue:now+htFreqMs(i.freq)});
    });
    htPersist();renderHomeTasks();renderHtStatsDials();renderRewards();
    if(!wasDone) awardCompletion(htItem.type==='once'?'ht-once':'ht-repeat',htItem);
    if(htItem.todoistId&&!wasDone){
      var linked=tasks.find(function(t){return t.id===htItem.todoistId;});
      DemoTodoist.closeTask(htItem.todoistId).then(function(){
        tasks=tasks.filter(function(t){return t.id!==htItem.todoistId;});
        if(linked) completed.push({project_id:linked.project_id,completed_at:new Date().toISOString(),task_id:linked.id});
        izSyncDoneFromTodoistId(htItem.todoistId);
        renderHtTodoistSection();renderProjectDials();renderCharts();
        if(currentTab==='tasks') renderTasks();
      }).catch(function(){});
    }
  }

  function htSetUrgent(id){
    htItems=htItems.map(function(i){return Object.assign({},i,{urgent:i.id===id?!i.urgent:false});});
    htPersist();renderHtUrgent();renderHtCategories();
  }

  function htClearDone(){
    htItems=htItems.filter(function(i){return!(i.type==='once'&&i.done);});
    htPersist();renderHomeTasks();renderHtStatsDials();
  }

  function htDelete(id){
    if(!confirm('Delete this task?'))return;
    htItems=htItems.filter(function(i){return i.id!==id;});
    htPersist();renderHomeTasks();renderHtStatsDials();
  }

  // ── HOME TASK MODAL ───────────────────────────────────────────
  function htOpenModal(cat){
    htEditingId=null;htActiveCat=cat;htActivePri='normal';htActiveType='once';htActiveFreq='weekly';htLinkId=null;
    document.getElementById('ht-text-input').value='';
    document.getElementById('ht-modal-title').textContent='Add task';
    document.getElementById('ht-save-btn').textContent='Add task';
    htRefreshModalUI();
    document.getElementById('ht-overlay').classList.add('open');
    setTimeout(function(){document.getElementById('ht-text-input').focus();},80);
  }

  function htOpenEdit(id){
    var item=htItems.find(function(i){return i.id===id;});if(!item)return;
    htEditingId=id;htActiveCat=item.cat;
    htActivePri=item.urgent?'urgent':item.priority;
    htActiveType=item.type;htActiveFreq=item.freq||'weekly';htLinkId=item.todoistId||null;
    document.getElementById('ht-text-input').value=item.text;
    document.getElementById('ht-modal-title').textContent='Edit task';
    document.getElementById('ht-save-btn').textContent='Save changes';
    htRefreshModalUI();
    document.getElementById('ht-overlay').classList.add('open');
    setTimeout(function(){document.getElementById('ht-text-input').focus();},80);
  }

  function htRefreshModalUI(){
    document.querySelectorAll('[data-ht-c]').forEach(function(b){
      b.classList.toggle('sel-'+b.dataset.htC,b.dataset.htC===htActiveCat);
    });
    document.getElementById('ht-pri-n').className='ht-opt-btn'+(htActivePri==='normal'?' sel-normal':'');
    document.getElementById('ht-pri-h').className='ht-opt-btn'+(htActivePri==='high'?' sel-high':'');
    document.getElementById('ht-pri-u').className='ht-opt-btn'+(htActivePri==='urgent'?' sel-urgent':'');
    document.getElementById('ht-type-once').className='ht-opt-btn'+(htActiveType==='once'?' sel-once':'');
    document.getElementById('ht-type-repeat').className='ht-opt-btn'+(htActiveType==='repeat'?' sel-repeat':'');
    document.getElementById('ht-freq-row').style.display=htActiveType==='repeat'?'block':'none';
    document.querySelectorAll('[data-ht-f]').forEach(function(b){
      b.classList.toggle('sel-repeat',b.dataset.htF===htActiveFreq);
    });
    var sel=document.getElementById('ht-todoist-select');
    if(sel){
      sel.innerHTML='<option value="">— No Todoist link —</option>';
      tasks.slice().sort(function(a,b){return a.content.localeCompare(b.content);}).forEach(function(t){
        var proj=projects.find(function(p){return p.id===t.project_id;});
        var opt=document.createElement('option');
        opt.value=t.id;
        opt.textContent=t.content+(proj?' ('+proj.name+')':'');
        if(t.id===htLinkId)opt.selected=true;
        sel.appendChild(opt);
      });
    }
  }

  function htPickCat(c){htActiveCat=c;htRefreshModalUI();}
  function htPickPri(p){htActivePri=p;htRefreshModalUI();}
  function htPickType(t){htActiveType=t;htRefreshModalUI();}
  function htPickFreq(f){htActiveFreq=f;htRefreshModalUI();}
  function htCloseModal(){document.getElementById('ht-overlay').classList.remove('open');}

  function htSave(){
    var text=document.getElementById('ht-text-input').value.trim();if(!text)return;
    var isUrgent=htActivePri==='urgent';
    var realPri=isUrgent?'high':htActivePri;
    var sel=document.getElementById('ht-todoist-select');
    var todoistId=sel?(sel.value||null):null;
    if(htEditingId){
      if(isUrgent)htItems=htItems.map(function(i){return Object.assign({},i,{urgent:false});});
      htItems=htItems.map(function(item){
        if(item.id!==htEditingId)return item;
        return Object.assign({},item,{text:text,cat:htActiveCat,priority:realPri,type:htActiveType,freq:htActiveType==='repeat'?htActiveFreq:null,urgent:isUrgent,todoistId:todoistId});
      });
      htEditingId=null;
    }else{
      if(isUrgent)htItems=htItems.map(function(i){return Object.assign({},i,{urgent:false});});
      htItems.push({id:htUid(),text:text,cat:htActiveCat,priority:realPri,type:htActiveType,freq:htActiveType==='repeat'?htActiveFreq:null,done:false,completions:[],nextDue:null,at:Date.now(),urgent:isUrgent,todoistId:todoistId});
    }
    htPersist();htCloseModal();renderHomeTasks();renderHtStatsDials();
  }

  function htExportCSV(){
    var headers=['Task','Category','Priority','Type','Frequency','Status','Urgent','Completions','Added'];
    var rows=htItems.map(function(item){
      return [item.text,htCAT[item.cat].label,item.priority,item.type==='repeat'?'Repeating':'One-off',item.type==='repeat'?htFREQ[item.freq]:'',htIsDoneNow(item)?'Done':'Pending',item.urgent?'Yes':'No',(item.completions||[]).length,new Date(item.at).toLocaleDateString()]
        .map(function(cell){return'"'+String(cell).replace(/"/g,'""')+'"';}).join(',');
    });
    var csv=[headers.join(',')].concat(rows).join('\n');
    var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    var url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='Home Tasks '+new Date().toLocaleString('default',{month:'long',year:'numeric'})+'.csv';
    a.click();URL.revokeObjectURL(url);
  }

  // ── ADD TODOIST TASK ──────────────────────────────────────────
  function openAdd(projectId,projectName){
    document.getElementById('add-content').value='';
    document.getElementById('add-due').value='';
    document.getElementById('add-proj-hidden').value=projectId||'';
    document.getElementById('add-sheet-title').textContent=projectName?'Add to '+projectName:'Add Task';
    document.getElementById('add-overlay').classList.add('open');
    setTimeout(function(){document.getElementById('add-content').focus();},150);
  }

  async function submitTask(){
    var content=document.getElementById('add-content').value.trim();
    if(!content)return;
    var projectId=document.getElementById('add-proj-hidden').value;
    var dueDate=document.getElementById('add-due').value;
    var btn=document.getElementById('add-submit');
    btn.textContent='Adding…';btn.disabled=true;
    try{
      var body={content:content};
      if(projectId)body.project_id=projectId;
      if(dueDate)body.due_date=dueDate;
      var t=await DemoTodoist.addTask(body);
      if(t)tasks.push(t);
      if(t&&t.id&&projectId===EMAIL_PROJECT_ID){
        var emailId='td_'+t.id;
        emailsRef.child(emailId).set({id:emailId,sender:'',subject:content,priority:'needs-reply',dateReceived:ldk(new Date()),dateAdded:Date.now(),todoistId:t.id});
      }
      closeModal('add-overlay');
      renderTasks();renderProjectDials();
      if(currentTab==='home') renderHtTodoistSection();
    }catch(e){alert('Failed: '+e.message);}
    finally{btn.textContent='Add Task';btn.disabled=false;}
  }

  async function markComplete(id){
    var el=document.getElementById('ti-'+id);
    if(!el||el.dataset.done)return;
    el.dataset.done='1';
    var btn=el.querySelector('.done-btn');
    btn.textContent='…';btn.disabled=true;
    var task=tasks.find(function(t){return t.id===id;});
    try{
      await DemoTodoist.closeTask(id);
      tasks=tasks.filter(function(t){return t.id!==id;});
      if(task) completed.push({project_id:task.project_id,completed_at:new Date().toISOString(),task_id:id});
      izSyncDoneFromTodoistId(id);
      var linkedHt=htItems.find(function(i){return i.todoistId===id;});
      if(linkedHt&&!htIsDoneNow(linkedHt)){
        awardCompletion(linkedHt.type==='once'?'ht-once':'ht-repeat',linkedHt);
        htItems=htItems.map(function(i){
          if(i.id!==linkedHt.id)return i;
          if(i.type==='once') return Object.assign({},i,{done:true});
          var comps=i.completions||[];var now=Date.now();
          return Object.assign({},i,{completions:comps.concat([now]),nextDue:now+htFreqMs(i.freq)});
        });
        htPersist();
        if(currentTab==='home') renderHomeTasks();
        renderHtStatsDials();
      }else if(task){
        awardCompletion('todoist',{due:taskDue(task)});
      }
      el.style.opacity='0';el.style.transition='opacity 0.25s';
      renderRewards();
      setTimeout(function(){
        renderTasks();renderProjectDials();renderCharts();
        if(currentTab==='home') renderHtTodoistSection();
      },280);
    }catch(e){
      delete el.dataset.done;btn.textContent='✓';btn.disabled=false;
      alert('Failed: '+e.message);
    }
  }

  function closeModal(id){document.getElementById(id).classList.remove('open');}

  // ── PDF REPORT EXPORT ────────────────────────────────────────
  var PR_PALETTE=['#6366f1','#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6'];
  function prColorFor(key){
    var h=0;for(var i=0;i<key.length;i++){h=(h*31+key.charCodeAt(i))>>>0;}
    return PR_PALETTE[h%PR_PALETTE.length];
  }
  function htCatColor(cat){return{house:'#e8923a',money:'#34c478',health:'#a78bfa'}[cat]||'#6366f1';}
  function prFmtDate(key){
    return new Date(key+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  }

  function pdfOpen(){
    var to=new Date(),from=new Date(Date.now()-6*86400000);
    document.getElementById('pdf-from').value=ldk(from);
    document.getElementById('pdf-to').value=ldk(to);
    document.getElementById('pdf-overlay').classList.add('open');
  }
  function pdfPreset(kind){
    var to=new Date(),from=new Date();
    if(kind==='7')from=new Date(Date.now()-6*86400000);
    else if(kind==='30')from=new Date(Date.now()-29*86400000);
    else if(kind==='month')from=new Date(to.getFullYear(),to.getMonth(),1);
    document.getElementById('pdf-from').value=ldk(from);
    document.getElementById('pdf-to').value=ldk(to);
  }

  function pdfBuildByDate(fromKey,toKey){
    var linked={};htItems.forEach(function(i){if(i.todoistId)linked[i.todoistId]=true;});
    var byDate={};
    function push(key,entry){
      if(!key||key<fromKey||key>toKey)return;
      (byDate[key]=byDate[key]||[]).push(entry);
    }
    completed.forEach(function(t){
      if(linked[t.task_id])return;
      var proj=projects.find(function(p){return p.id===t.project_id;});
      push(ck(t),{text:t.content||'(untitled task)',tag:proj?proj.name:'Todoist',color:prColorFor(t.project_id||'x')});
    });
    htItems.forEach(function(item){
      if(item.type==='repeat'){
        (item.completions||[]).forEach(function(ts){
          push(ldk(new Date(ts)),{text:item.text,tag:htCAT[item.cat].label,color:htCatColor(item.cat)});
        });
      }
    });
    return byDate;
  }

  function pdfBuildBreakdown(byDate,oneOffs){
    var counts={};
    function bump(tag,color){counts[tag]=counts[tag]||{n:0,color:color};counts[tag].n++;}
    Object.keys(byDate).forEach(function(k){byDate[k].forEach(function(it){bump(it.tag,it.color);});});
    oneOffs.forEach(function(it){bump(it.tag,it.color);});
    return Object.keys(counts).map(function(tag){return{tag:tag,n:counts[tag].n,color:counts[tag].color};}).sort(function(a,b){return b.n-a.n;});
  }

  function pdfGenerate(){
    var fromV=document.getElementById('pdf-from').value;
    var toV=document.getElementById('pdf-to').value;
    if(!fromV||!toV||fromV>toV){alert('Pick a valid date range.');return;}
    var byDate=pdfBuildByDate(fromV,toV);
    var oneOffs=[];
    htItems.forEach(function(item){
      if(item.type==='once'&&item.done)oneOffs.push({text:item.text,tag:htCAT[item.cat].label,color:htCatColor(item.cat)});
    });
    var dateKeys=Object.keys(byDate).sort().reverse();
    var total=dateKeys.reduce(function(s,k){return s+byDate[k].length;},0)+oneOffs.length;
    var days=Math.max(1,Math.round((new Date(toV+'T00:00:00')-new Date(fromV+'T00:00:00'))/86400000)+1);
    var breakdown=pdfBuildBreakdown(byDate,oneOffs);
    var busiest=dateKeys.reduce(function(b,k){return byDate[k].length>(b?byDate[b].length:0)?k:b;},null);

    var html='<div class="pr-page">';
    html+='<div class="pr-hdr"><div><div class="pr-title">Task Completion Report</div><div class="pr-subtitle">'+prFmtDate(fromV)+' – '+prFmtDate(toV)+'</div></div><div class="pr-gen">Generated '+new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+'</div></div>';

    html+='<div class="pr-summary">';
    html+='<div class="pr-stat"><div class="pr-stat-num">'+total+'</div><div class="pr-stat-lbl">Tasks Completed</div></div>';
    html+='<div class="pr-stat"><div class="pr-stat-num">'+breakdown.length+'</div><div class="pr-stat-lbl">Areas Touched</div></div>';
    html+='<div class="pr-stat"><div class="pr-stat-num">'+(total/days).toFixed(1)+'</div><div class="pr-stat-lbl">Avg / Day</div></div>';
    html+='<div class="pr-stat"><div class="pr-stat-num">'+(busiest?byDate[busiest].length:0)+'</div><div class="pr-stat-lbl">Busiest Day'+(busiest?' ('+new Date(busiest+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})+')':'')+'</div></div>';
    html+='</div>';

    if(breakdown.length){
      var maxN=breakdown[0].n;
      html+='<div class="pr-section-lbl">Breakdown by Area</div><div class="pr-breakdown">';
      breakdown.forEach(function(b){
        html+='<div class="pr-bd-row"><div class="pr-bd-tag">'+esc(b.tag)+'</div><div class="pr-bd-track"><div class="pr-bd-fill" style="width:'+(b.n/maxN*100).toFixed(0)+'%;background:'+b.color+'"></div></div><div class="pr-bd-n">'+b.n+'</div></div>';
      });
      html+='</div>';
    }

    html+='<div class="pr-section-lbl">Daily Detail</div>';
    if(!dateKeys.length)html+='<div class="pr-empty">No tasks completed in this range.</div>';
    dateKeys.forEach(function(k){
      var items=byDate[k];
      html+='<div class="pr-day"><div class="pr-day-hdr"><span class="pr-day-date">'+prFmtDate(k)+'</span><span class="pr-day-count">'+items.length+' completed</span></div><div class="pr-day-items">';
      items.forEach(function(it){
        html+='<div class="pr-item"><span class="pr-item-dot" style="background:'+it.color+'"></span><span class="pr-item-text">'+esc(it.text)+'</span><span class="pr-item-tag" style="color:'+it.color+';border-color:'+it.color+'">'+esc(it.tag)+'</span></div>';
      });
      html+='</div></div>';
    });

    if(oneOffs.length){
      html+='<div class="pr-section-lbl">Also Completed <span class="pr-section-note">(one-off Home Tasks — completion date not tracked)</span></div>';
      html+='<div class="pr-day"><div class="pr-day-items">';
      oneOffs.forEach(function(it){
        html+='<div class="pr-item"><span class="pr-item-dot" style="background:'+it.color+'"></span><span class="pr-item-text">'+esc(it.text)+'</span><span class="pr-item-tag" style="color:'+it.color+';border-color:'+it.color+'">'+esc(it.tag)+'</span></div>';
      });
      html+='</div></div>';
    }

    html+='<div class="pr-footer">Prepared from Todoist Dashboard · '+new Date().toLocaleString('en-US',{month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+'</div>';
    html+='</div>';

    document.getElementById('print-report').innerHTML=html;
    closeModal('pdf-overlay');
    setTimeout(function(){window.print();},150);
  }

  // ── MARKDOWN / AI DATA EXPORT ────────────────────────────────
  function mdEsc(s){return(s||'').replace(/\|/g,'\\|').replace(/\n/g,' ');}
  var MD_PRI={4:'P1 · Urgent',3:'P2 · High',2:'P3 · Medium',1:'P4 · Normal'};

  function mdBuildExport(){
    var lines=[];
    lines.push('# Personal Task & Productivity Data Export');
    lines.push('');
    lines.push('_Generated '+new Date().toLocaleString('en-US',{month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+' from Todoist Dashboard_');
    lines.push('');
    lines.push('## Suggested Prompt');
    lines.push('');
    lines.push('Paste this whole file into your AI assistant, then use (or adapt) this prompt:');
    lines.push('');
    lines.push('> Here is an export of my task and productivity data (active tasks, completed history, recurring home tasks, and gamification stats). Please: (1) give me a short, honest read on my current workload and any risk areas — overdue clusters, neglected categories, a stalling streak; (2) build a prioritized plan for today and this week; (3) summarize trends over the recent history — what\'s improving, what\'s slipping; (4) flag if House/Financial/Health look lopsided and suggest a rebalance. Present it however makes the patterns clearest — table, narrative, or dashboard-style summary — and ask me anything that\'s ambiguous in the data.');
    lines.push('');
    lines.push('---');
    lines.push('');

    lines.push('## Active Tasks ('+tasks.length+')');
    lines.push('');
    var byProj={};
    tasks.forEach(function(t){
      var proj=projects.find(function(p){return p.id===t.project_id;});
      var pname=proj?proj.name:'(no project)';
      (byProj[pname]=byProj[pname]||[]).push(t);
    });
    Object.keys(byProj).sort().forEach(function(pname){
      lines.push('### '+pname);
      lines.push('');
      lines.push('| Task | Due | Priority |');
      lines.push('|---|---|---|');
      byProj[pname].forEach(function(t){
        lines.push('| '+mdEsc(t.content)+' | '+(taskDue(t)||'—')+' | '+(MD_PRI[t.priority]||MD_PRI[1])+' |');
      });
      lines.push('');
    });

    lines.push('## Completed Tasks — Last ~60 Days ('+completed.length+')');
    lines.push('');
    lines.push('| Date | Project | Task |');
    lines.push('|---|---|---|');
    completed.slice().sort(function(a,b){return (b.completed_at||'').localeCompare(a.completed_at||'');}).forEach(function(t){
      var proj=projects.find(function(p){return p.id===t.project_id;});
      lines.push('| '+(ck(t)||'—')+' | '+(proj?mdEsc(proj.name):'—')+' | '+mdEsc(t.content||'')+' |');
    });
    lines.push('');

    lines.push('## Home Tasks');
    lines.push('');
    lines.push('| Category | Task | Type | Status | Completions |');
    lines.push('|---|---|---|---|---|');
    htItems.forEach(function(item){
      lines.push('| '+htCAT[item.cat].label+' | '+mdEsc(item.text)+' | '+(item.type==='repeat'?htFREQ[item.freq]:'One-off')+' | '+(htIsDoneNow(item)?'Done':'Pending')+' | '+(item.completions||[]).length+' |');
    });
    lines.push('');

    var s=gamStats();
    lines.push('## Gamification Snapshot');
    lines.push('');
    lines.push('- Level '+s.level+' ('+s.rank.title+'), '+s.points+' total points');
    lines.push('- Current streak: '+s.currentStreak+' days (longest: '+s.longestStreak+')');
    lines.push('- Streak freezes left this month: '+s.freezesLeft+'/'+s.freezeLimit);
    lines.push('- Total completions tracked: '+s.totalCompletions+' (Todoist: '+s.todoistTotal+', Home Tasks: '+s.htTotal+')');
    lines.push('- Category completions — House: '+(s.catCounts.house||0)+', Financial: '+(s.catCounts.money||0)+', Health: '+(s.catCounts.health||0));
    lines.push('');

    return lines.join('\n');
  }

  function mdExport(){
    var md=mdBuildExport();
    var blob=new Blob([md],{type:'text/markdown;charset=utf-8;'});
    var url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='task-data-export-'+ldk(new Date())+'.md';
    a.click();URL.revokeObjectURL(url);
  }

  // ── EXPORTS ───────────────────────────────────────────────────
  window._init=init;
  window._showTab=showTab;
  window._openAdd=openAdd;
  window._submitTask=submitTask;
  window._mc=markComplete;
  window._closeModal=closeModal;
  window._izTab=izSetTab;
  window._izOpenPanel=izOpenPanel;
  window._izClosePanel=izClosePanel;
  window._izSubmit=izSubmit;
  window._htToggle=htToggle;
  window._htSetUrgent=htSetUrgent;
  window._htClearDone=htClearDone;
  window._htDelete=htDelete;
  window._htOpenModal=htOpenModal;
  window._htOpenEdit=htOpenEdit;
  window._htPickCat=htPickCat;
  window._htPickPri=htPickPri;
  window._htPickType=htPickType;
  window._htPickFreq=htPickFreq;
  window._htSave=htSave;
  window._htCloseModal=htCloseModal;
  window._htExportCSV=htExportCSV;
  window._useFreeze=useFreeze;
  window._claimQuest=claimQuest;
  window._pdfOpen=pdfOpen;
  window._pdfPreset=pdfPreset;
  window._pdfGenerate=pdfGenerate;
  window._mdExport=mdExport;

  init();
})();
