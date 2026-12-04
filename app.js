'use strict';
/* ---------- 연결 정보 (공개용 값이라 화면 코드에 들어가도 안전해요) ---------- */
const SB_URL='https://tcvfawnjyrzucjyffrbb.supabase.co';
const SB_KEY='sb_publishable_dqYXXtZHODeTCVAgXsvVCQ_iKyhblD-';
const sb=window.supabase.createClient(SB_URL,SB_KEY);

const STROKES=['자유형','배영','평영','접영'];
const PAIRS={A:['EN★','EN2'],B:['SP★','SP2']};
const PAIR_LABEL={A:'EN★ + EN2',B:'SP★ + SP2'};
const CONCEPTS=['코어 스트렝스','하체 킥 스트렝스','상체 풀 스트렝스','스타트·돌핀·브레이크아웃'];

/* ---------- 도우미 ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>(+d.slice(5,7))+'/'+(+d.slice(8,10));
const wd=d=>['일','월','화','수','목','금','토'][new Date(d+'T00:00:00').getDay()];
const kstToday=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const addDays=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10);};
const valid=x=>x!==''&&x!=null&&!isNaN(+x);
const sumSets=a=>{const v=(a||[]).filter(valid);return v.length?v.reduce((s,x)=>s+ +x,0):null;};
const avg=a=>{const v=(a||[]).filter(valid).map(Number).filter(x=>x>0);return v.length?Math.round(v.reduce((s,x)=>s+x,0)/v.length*10)/10:null;};
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,Math.round(+v)||lo));
const ordHtml=n=>{const s=['th','st','nd','rd'],v=n%100;return `<b>${n}</b><sup>${s[(v-20)%10]||s[v]||s[0]}</sup>`;};
const ordE=n=>{const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0]);};
const memberEmail=id=>`m-${id}@members.example.com`;
const pwOf=pin=>'bu-'+pin;
const staffEmail=v=>{v=String(v||'').trim();return v.includes('@')?v:`s-${v.toLowerCase()}@staff.example.com`;};
const phoneMask=mid=>mid?`010-${mid}-****`:'';
const swimLabel=(i,j)=>i===0?`${j+1}라운드`:`${ordE(j+1)} REP`;
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,20)||('x'+Date.now());
async function q(p){const{data,error}=await p;if(error)throw error;return data;}
function niceErr(e){
  const m=(e&&e.message)||String(e);
  if(/row-level security|permission denied/i.test(m))return '권한이 없거나 아직 열리지 않은 수업이에요.';
  if(/Invalid login|invalid_credentials/i.test(m))return '비밀번호가 맞지 않아요.';
  if(/Failed to fetch|NetworkError|network/i.test(m))return '인터넷 연결을 확인해 주세요.';
  return m;
}
let toastT;
function toast(msg,bad){const t=$('#toast');t.textContent=msg;t.className='toast'+(bad?' bad':'');t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true;},bad?4200:2600);}
async function guard(fn){try{await fn();}catch(e){console.error(e);toast(niceErr(e),true);}}

/* ---------- 상태 ---------- */
const S={view:'boot',me:null,tab:'dry',sid:null,prev:false,range:'8',open:{},swSel:null,swProg:null,swView:null,
  pending:null,fails:{},popup:false,today:kstToday(),
  st:{tab:'class',month:null,sid:null,mid:null,form:null,msg:''}};
const D={ex:{},exList:[],months:[],sessions:[],mem:{},members:[],roster:null,assign:null};
let F=null;
const monthById=id=>D.months.find(m=>m.id===id);
const sessById=id=>D.sessions.find(s=>s.id===id);
const monthOfSession=sid=>{const s=sessById(sid);return s?monthById(s.month_id):null;};
const cfgOf=(mem,monthId)=>mem.mm[monthId]||{stroke:'자유형',pair:'A',series_targets:{}};
const keysFor=(m,st)=>(m.skeys&&m.skeys[st])||m.keys;
const NAME_ORDER=['EN★','EN2','SP★','SP2'];
const nthAt=(p,mem,date)=>{const ids=new Set([...Object.keys(mem.dry),...Object.keys(mem.swim)]);let n=0;ids.forEach(id=>{const x=sessById(id);if(x&&x.date<date)n++;});return (p.base_count||0)+n+1;};
const nthOf=(p,mem)=>(p.base_count||0)+new Set([...Object.keys(mem.dry),...Object.keys(mem.swim)]).size;

/* ---------- 데이터 불러오기 ---------- */
async function loadBase(){
  const[ex,mo,me,se,gt,pm]=await Promise.all([
    q(sb.from('exercises').select('*').order('sort')),q(sb.from('months').select('*').order('ym')),
    q(sb.from('month_exercises').select('*').order('slot')),q(sb.from('sessions').select('*').order('date')),q(sb.from('gear_types').select('*').order('sort')),q(sb.from('prep_moves').select('*').order('sort'))]);
  D.gear=gt.map(g=>g.name);D.moves=pm;if(typeof STR!=='undefined')await STR.load();
  ex.forEach(e=>{if(!e.level_desc)e.level_desc={};});D.exList=ex;D.ex={};ex.forEach(e=>D.ex[e.key]=e);
  D.hasStroke=me.length?('stroke' in me[0]):true;
  D.months=mo.map(m=>{const rows=me.filter(x=>x.month_id===m.id).sort((a,b)=>a.slot-b.slot),sk={};
    STROKES.forEach(s=>{sk[s]=rows.filter(x=>!x.stroke||x.stroke===s).map(x=>x.exercise_key);});
    return{...m,skeys:sk,keys:sk['자유형']};});
  D.sessions=se;
}
async function loadMem(mid){
  const[sm,mm,pb,dl,sl,cm,pr,pl]=await Promise.all([
    q(sb.from('session_members').select('session_id').eq('member_id',mid)),
    q(sb.from('member_month').select('*').eq('member_id',mid)),
    q(sb.from('member_pb').select('*').eq('member_id',mid)),
    q(sb.from('dry_logs').select('*').eq('member_id',mid)),
    q(sb.from('swim_logs').select('*').eq('member_id',mid)),
    q(sb.from('session_comments').select('*').eq('member_id',mid)),
    q(sb.from('session_preps').select('*').eq('member_id',mid)),
    q(sb.from('member_pb_log').select('*').eq('member_id',mid))]);
  const m={pblog:pl,prep:Object.fromEntries(pr.map(x=>[x.session_id,x.items||[]])),cmt:Object.fromEntries(cm.map(x=>[x.session_id,x.body])),sm:new Set(sm.map(x=>x.session_id)),mm:{},pb:{},dry:{},swim:{}};
  mm.forEach(x=>m.mm[x.month_id]=x);pb.forEach(x=>m.pb[x.stroke]=x);
  dl.forEach(x=>{(m.dry[x.session_id]=m.dry[x.session_id]||{})[x.exercise_key]={level:x.level,sets:x.sets,by:x.entered_by,note:x.note};});
  sl.forEach(x=>{(m.swim[x.session_id]=m.swim[x.session_id]||{})[x.series]={stroke:x.stroke,sets:x.sets,by:x.entered_by};});
  D.mem[mid]=m;return m;
}
async function loadMembers(){D.members=await q(sb.from('profiles').select('*').eq('role','member').order('name'));}
async function loadRoster(sid){
  const[sm,dl,sl]=await Promise.all([
    q(sb.from('session_members').select('member_id').eq('session_id',sid)),
    q(sb.from('dry_logs').select('member_id,entered_by').eq('session_id',sid)),
    q(sb.from('swim_logs').select('member_id,entered_by').eq('session_id',sid))]);
  const rows=[...dl,...sl];
  D.roster={sid,list:sm.map(x=>{const mine=rows.filter(r=>r.member_id===x.member_id);
    return{id:x.member_id,done:mine.length>0,byStaff:mine.some(r=>r.entered_by!==x.member_id)};})};
}
async function loadAssign(monthId){
  const ids=D.sessions.filter(s=>s.month_id===monthId).map(s=>s.id);
  const[sm,mm]=await Promise.all([ids.length?q(sb.from('session_members').select('*').in('session_id',ids)):[],
    q(sb.from('member_month').select('*').eq('month_id',monthId))]);
  D.assign={monthId,sm:new Set(sm.map(x=>x.session_id+'|'+x.member_id)),mm:Object.fromEntries(mm.map(x=>[x.member_id,x]))};
}

/* ---------- 로그인 ---------- */
function brandHead(){return `<img class="logoimg" src="buildup-logo.png" alt="BUILD UP in CLOSED-CLASS">`;}
function footLogo(){return `<div class="foot"><img src="salane-logo.png" alt="SA LANE"></div>`;}
function renderLogin(){
  S.view='login';F=null;
  app.innerHTML=`<main class="login">${brandHead()}
   <section class="card"><h1>내 기록 들어가기</h1>
    <label for="q">이름</label>
    <input id="q" class="txt" type="search" placeholder="이름을 입력하세요" autocomplete="off">
    <div id="results" class="results"></div></section>
   <button class="linkbtn" data-act="stafflogin">선생님 로그인</button>${footLogo()}</main>`;
  updateResults('');
}
let searchSeq=0;
async function updateResults(text){
  const box=$('#results');if(!box)return;
  text=text.trim();
  if(!text){box.innerHTML='<span class="muted">이름 일부를 입력하면 회원 목록이 나와요.</span>';return;}
  const seq=++searchSeq;
  try{
    const list=await q(sb.rpc('search_members',{q:text}));
    if(seq!==searchSeq)return;
    box.innerHTML=list.length?list.map(m=>`<button class="pick" data-act="pick" data-id="${m.id}" data-name="${esc(m.name)}" data-mid="${esc(m.phone_mid)}"><span>${esc(m.name)}</span><span class="ph">${phoneMask(m.phone_mid)}</span></button>`).join(''):'<span class="muted">등록된 이름이 없어요. 선생님께 등록을 요청해 주세요.</span>';
  }catch(e){if(seq===searchSeq)box.innerHTML=`<span class="err">${esc(niceErr(e))}</span>`;}
}
function renderPw(){
  S.view='pw';const p=S.pending;
  app.innerHTML=`<main class="login">${brandHead()}
   <form class="card stack" data-form="login">
     <h1>${esc(p.name)} <span class="muted small">${phoneMask(p.mid)}</span></h1>
     <div><label for="pw">비밀번호</label><input id="pw" class="txt" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" placeholder="숫자 4~6자리"></div>
     <div class="err" id="msg"></div>
     <button class="btn" type="submit">들어가기</button>
     <button class="btn ghost" type="button" data-act="back">다른 이름 찾기</button>
   </form>${S.popup?`<div class="overlay"><div class="modal" role="dialog" aria-modal="true"><h2>비밀번호를 5번 틀렸어요</h2><p>선생님께 비밀번호 초기화를 요청해 주세요. 초기화되면 전화번호 뒤 4자리로 다시 들어올 수 있어요.</p><button class="btn" data-act="closepop">확인</button></div></div>`:''}</main>`;
  const el=$('#pw');if(el)el.focus();
}
function renderStaffLogin(){
  S.view='staffLogin';
  app.innerHTML=`<main class="login">${brandHead()}
   <form class="card stack" data-form="staff">
     <h1>선생님 로그인</h1>
     <div><label for="em">아이디</label><input id="em" class="txt" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></div>
     <div><label for="spw">비밀번호</label><input id="spw" class="txt" type="password" autocomplete="current-password"></div>
     <div class="err" id="msg"></div>
     <button class="btn" type="submit">들어가기</button>
     <button class="btn ghost" type="button" data-act="back">회원 로그인으로</button>
   </form></main>`;
}
function renderChange(){
  S.view='change';
  const st=S.me&&S.me.role!=='member';
  app.innerHTML=`<main class="login">${brandHead()}
   <form class="card stack" data-form="change">
     <h1>새 비밀번호 정하기</h1>
     <p class="muted" style="margin:0">${st?'처음 들어오셨어요. 임시 비밀번호 대신 나만의 비밀번호를 정해 주세요.':'처음 들어오셨어요. 전화번호 뒤 4자리 대신 나만의 비밀번호를 정해 주세요.'}</p>
     <div><label for="np">${st?'새 비밀번호 (6자 이상)':'새 비밀번호 (숫자 4~6자리)'}</label><input id="np" class="txt" type="password" ${st?'':'inputmode="numeric" maxlength="6"'} autocomplete="new-password"></div>
     <div><label for="np2">한 번 더 입력</label><input id="np2" class="txt" type="password" ${st?'':'inputmode="numeric" maxlength="6"'} autocomplete="new-password"></div>
     <div class="err" id="msg"></div>
     <button class="btn" type="submit">저장하고 시작하기</button>
   </form></main>`;
  $('#np').focus();
}
function renderLoading(){app.innerHTML='<div class="loading">불러오는 중…</div>';}
async function routeAfterLogin(){
  renderLoading();
  const{data:{user}}=await sb.auth.getUser();
  if(!user){renderLogin();return;}
  const p=await q(sb.from('profiles').select('*').eq('id',user.id).maybeSingle());
  if(!p){await sb.auth.signOut();toast('권한이 없는 계정이에요. 선생님께 문의해 주세요.',true);renderLogin();return;}
  S.me=p;
  if(p.role!=='member'&&p.active===false){await sb.auth.signOut();S.me=null;toast('사용할 수 없는 계정이에요. 총괄 선생님께 문의해 주세요.',true);renderLogin();return;}
  if(p.must_change){renderChange();return;}
  await loadBase();
  if(p.role==='member'){await loadMem(p.id);S.sid=null;S.tab='dry';renderMember();}
  else{await loadMembers();S.st.tab='class';S.st.month=defaultMonthId();S.st.sid=null;S.st.mid=null;await renderStaff();}
}
function defaultMonthId(){
  const ss=D.sessions.slice().sort((a,b)=>a.date<b.date?-1:1);
  const s=ss.find(x=>x.date>=S.today)||ss[ss.length-1];
  if(s)return s.month_id;
  const m=D.months[D.months.length-1];return m?m.id:null;
}

/* ---------- 입력 폼 (회원 / 선생님 공용) ---------- */
function mountForm(root,profile,sid,writer){
  const mem=D.mem[profile.id],month=monthOfSession(sid),cfg=cfgOf(mem,month.id),ses=sessById(sid);
  const draft={dry:{},swim:{}},ns=month.dry_sets;
  const base=keysFor(month,cfg.stroke),keys=[...base,...Object.keys(mem.dry[sid]||{}).filter(k=>D.ex[k]&&!base.includes(k))];
  const sw0=mem.swim[sid]||{},nm0=Object.keys(sw0);
  const pair=nm0.some(n=>PAIRS.A.includes(n))?'A':nm0.some(n=>PAIRS.B.includes(n))?'B':cfg.pair;
  const istroke=(Object.values(sw0)[0]||{}).stroke||cfg.stroke;
  keys.forEach(k=>{
    const ex=mem.dry[sid]&&mem.dry[sid][k],p=prevDry(mem,k,ses.date);
    draft.dry[k]={lv:ex?ex.level:(p?p.rec.level:1),sets:Array.from({length:ns},(_,i)=>ex&&ex.sets[i]!=null?String(ex.sets[i]):'')};
  });
  draft.swim=swimDraft(mem,sid,month,pair);
  F={root,profile,mem,sid,ses,month,cfg,writer,draft,keys,base,pair,istroke,pairChanged:false,view:S.swView||istroke};
  renderForm();
}
function swimDraft(mem,sid,month,pair){
  const out={};
  PAIRS[pair].forEach((n,i)=>{
    const sw=mem.swim[sid]&&mem.swim[sid][n],c=i===0?month.rounds:month.reps;
    out[n]=Array.from({length:c},(_,j)=>sw&&sw.sets[j]!=null?String(sw.sets[j]):'');
  });
  return out;
}
const lvDesc=(e,l)=>{const x=e.level_desc&&e.level_desc[l];return x&&(x.v||'')?(x.t?x.t+' ':'')+x.v:'';};
function cycleOpts(cur){
  const l=[];for(let s=40;s<=180;s+=10)l.push(Math.floor(s/60)+':'+String(s%60).padStart(2,'0'));
  if(cur&&!l.includes(cur))l.push(cur);
  return '<option value="">—</option>'+l.map(c=>`<option ${c===cur?'selected':''}>${c}</option>`).join('');
}
function cmtHtml(mem,sid,edit){
  const c=(mem.cmt&&mem.cmt[sid])||'';
  if(edit)return `<section class="card cmt"><label for="cmt-t" style="margin-top:0"><b>선생님 코멘트</b> <span class="muted small">회원에게 보여요</span></label><textarea id="cmt-t" class="txt" rows="3" maxlength="600" placeholder="오늘 수업에 대한 한마디를 남겨 주세요">${esc(c)}</textarea><div class="row" style="margin-top:8px"><button class="btn sm" data-act="savecmt">코멘트 저장</button></div></section>`;
  return c?`<section class="card cmt"><div class="muted small" style="margin-bottom:4px">선생님 코멘트</div><div class="hand">${esc(c)}</div></section>`:'';
}
const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';
function prepView(items){
  const grp=(k,t)=>{const l=items.filter(x=>x.k===k);return l.length?`<div class="pgrp"><div class="ptit">▶ ${t}</div>${l.map(x=>`<div class="pitem"><span>${esc(x.name)}${x.amount?` <span class="pamt">| ${esc(x.amount)}</span>`:''}</span>${safeUrl(x.url)?`<a class="pvid" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">▶ 영상</a>`:''}</div>`).join('')}</div>`:'';};
  return grp('dry','dryland')+grp('swim','swim')+grp('stretch','stretch');
}
function prepHtml(mem,sid,edit){
  const items=edit?S.st.prep.items:((mem.prep&&mem.prep[sid])||[]);
  if(!edit)return items.length?`<section class="card prep"><div class="muted small" style="margin-bottom:6px">SELF PREP · 다음 수업 전에 해 보세요</div>${prepView(items)}</section>`:'';
  const grp=(k,t)=>`<div class="pgrp"><div class="ptit">▶ ${t}</div>
    <div class="pchips">${(k==='stretch'?STR.moves:D.moves.filter(m=>m.kind===k)).map(m=>`<button type="button" class="chip pc" data-act="addprep" data-id="${m.id}">+ ${esc(m.name)}</button>`).join('')||`<span class="muted small">${k==='stretch'?'"스트레칭" 탭에서 스트레칭을 먼저 등록해 주세요':'"동작" 탭에서 동작을 먼저 등록해 주세요'}</span>`}</div>
    ${items.map((x,i)=>x.k!==k?'':`<div class="prow"><span class="pname">${esc(x.name)}</span>${x.k==='stretch'?'':`<input class="mini-in" style="width:11rem;text-align:left" data-pa="${i}" value="${esc(x.amount)}" aria-label="${esc(x.name)} 분량">`}<button type="button" class="chipx" data-act="delprep" data-i="${i}" aria-label="${esc(x.name)} 빼기">×</button></div>`).join('')}</div>`;
  return `<section class="card prep"><label style="margin-top:0"><b>SELF PREP</b> <span class="muted small">버튼을 눌러 담고 숫자만 고쳐요. 회원에게 보여요</span></label>${grp('dry','dryland')}${grp('swim','swim')}${grp('stretch','stretch · 스트레칭 추천')}<div class="row" style="margin-top:8px"><button class="btn sm" data-act="saveprep">SELF PREP 저장</button></div></section>`;
}
function pvHtml(mem,sid){
  const prof=D.members.find(x=>x.id===S.st.mid),c=(prof?BDG.chipsFor(prof,mem,sid):'')+cmtHtml(mem,sid,false),pp=prepHtml(mem,sid,false);
  return `<section class="card pv"><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="muted small"><b>회원이 보게 될 화면</b> · 저장한 내용 기준</span><button class="btn sm" data-act="repshow" data-who="st">수업 리포트 이미지 보기</button></div>${c+pp||'<div class="empty">아직 저장된 코멘트나 SELF PREP이 없어요</div>'}<div id="rep"></div></section>`;
}
const STK_PFX={'자유형':'','배영':'BK. ','평영':'BR. ','접영':'FLY. '};
function reportData(profile,mem,sid){
  const ses=sessById(sid),month=monthById(ses.month_id),cfg=cfgOf(mem,month.id),pbo=mem.pb[cfg.stroke]||{};
  const rbase=keysFor(month,cfg.stroke),rkeys=[...rbase,...Object.keys(mem.dry[sid]||{}).filter(k=>D.ex[k]&&!rbase.includes(k))];
  const dry=rkeys.map(k=>{const e=D.ex[k],r=mem.dry[sid]&&mem.dry[sid][k],lv=r?r.level:null;
    return{cat:e.cat,name:e.name,level:lv,desc:lv?lvDesc(e,lv):'',target:lv?e.targets[lv]:null,actual:r?avg(r.sets):null};});
  const pts={},dset=new Set(),order=[];
  for(const id in mem.swim){const x=sessById(id);if(!x||x.date>ses.date)continue;
    for(const n in mem.swim[id]){const r=mem.swim[id][n],a=avg(r.sets);if(a==null)continue;const key=(STK_PFX[r.stroke]||'')+n;
      if(!pts[key]){pts[key]={};order.push({key,name:n,pfx:STK_PFX[r.stroke]||''});}pts[key][x.date]=a;dset.add(x.date);}}
  const dates=[...dset].sort().slice(-9);
  const tgs=cfg.series_targets||{},curP=STK_PFX[cfg.stroke]||'';
  order.sort((a,b)=>(b.name.includes('★')-a.name.includes('★'))||0);
  const series=order.map(o=>({label:o.key,vals:dates.map(d=>pts[o.key][d]??null),target:o.pfx===curP&&tgs[o.name]!==undefined&&tgs[o.name]!==''?+tgs[o.name]:null})).filter(s=>s.vals.some(v=>v!=null));
  const ids=new Set([...mem.sm,...Object.keys(mem.dry),...Object.keys(mem.swim)]);let first=ses.date;ids.forEach(id=>{const x=sessById(id);if(x&&x.date<first)first=x.date;});
  const L=d=>{const[y,m,dd]=d.split('-');return `${y}. ${+m}. ${+dd}.`;};
  return{name:profile.name,dived:L(first),pbStroke:cfg.stroke,pb:pbo.pb,target:pbo.target,date:L(ses.date),nth:nthAt(profile,mem,ses.date),
    badges:BDG.compute(profile,mem).filter(b=>b.sid===sid).map(b=>b.label),dry,swim:{dates:dates.map(fmt),series},prep:(mem.prep&&mem.prep[sid])||[],comment:(mem.cmt&&mem.cmt[sid])||''};
}
const exLabel=e=>e.cat.endsWith('+')?e.cat:e.cat+'-'+e.name;
function prevDry(mem,k,date){
  let best=null;
  for(const sid in mem.dry){const s=sessById(sid);if(!s||s.date>=date||!mem.dry[sid][k])continue;if(!best||s.date>best.date)best={date:s.date,rec:mem.dry[sid][k]};}
  return best;
}
function prevSwim(mem,stroke,date,series){
  let best=null;
  for(const sid in mem.swim){const s=sessById(sid),r=mem.swim[sid][series];if(!s||s.date>=date||!r||r.stroke!==stroke||avg(r.sets)==null||(series.includes('★')&&s.month_id!==F.month.id))continue;if(!best||s.date>best.date)best={date:s.date,avg:avg(r.sets)};}
  return best;
}
function inRange(list){
  if(S.range==='8')return list.slice(-8);
  if(S.range==='3m'){const cs=addDays(S.today,-92);return list.filter(x=>x.d>=cs);}
  return list;
}
function rngHtml(){return `<div class="rng" role="group" aria-label="기간">${[['all','전체'],['3m','3개월'],['8','최근 8회']].map(([r,l])=>`<button type="button" data-act="range" data-r="${r}" class="${S.range===r?'on':''}">${l}</button>`).join('')}</div>`;}
function renderForm(){
  const tab=S.tab==='swim'?'swim':'dry';
  const has=F.mem.dry[F.sid]||F.mem.swim[F.sid];
  const dr=has&&Object.values(F.mem.dry[F.sid]||{})[0],sw=has&&Object.values(F.mem.swim[F.sid]||{})[0],ent=dr||sw;
  const byStaff=ent&&ent.by&&ent.by!==F.profile.id;
  F.root.innerHTML=`<div class="form">
   ${F.writer==='staff'?`<div class="seg" role="tablist"><button data-act="tab" data-tab="dry" class="${tab==='dry'?'on':''}" role="tab">지상운동</button><button data-act="tab" data-tab="swim" class="${tab==='swim'?'on':''}" role="tab">수영</button></div>`:''}
   ${has?`<div class="banner">${fmt(F.ses.date)} 기록이 있어요 · ${byStaff?'선생님이 입력':'본인이 입력'} · 고쳐서 다시 저장할 수 있어요</div>`:''}
   ${tab==='dry'?dryHtml():swimHtml()}
   <div class="savebar"><span class="hint">${F.writer==='staff'?'선생님이 회원 대신 입력하는 중이에요':'저장하면 그래프와 지난번 비교가 바로 바뀌어요'}</span><button class="btn" data-act="save" id="savebtn">저장</button></div></div>`;
  if(tab==='dry'){F.keys.forEach(k=>{updateDry(k);if(S.open[k])drawDryChart(k);});}
  else{PAIRS[F.pair].forEach(updateSwim);drawChart();}
}
function dryHtml(){
  const ns=F.month.dry_sets;
  const rest=D.exList.filter(e=>!F.keys.includes(e.key));
  const addBox=F.writer==='staff'&&rest.length?`<section class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="muted small" for="addex-k" style="margin:0">종목 추가</label><select id="addex-k" class="mini-in" style="width:auto;text-align:left">${rest.map(e=>`<option value="${e.key}">${esc(exLabel(e))}</option>`).join('')}</select><button type="button" class="btn sm" data-act="addexrow">추가</button></div><div class="muted small" style="margin-top:6px">이 회원의 이 수업에만 더해져요. 값을 넣고 저장하면 기록에 남아요.</div></section>`:'';
  const stBar=F.writer==='staff'?`<section class="card"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="muted small" style="margin-right:4px">이번 달 영법</span>${STROKES.map(s=>`<button type="button" class="btn sm ${s===F.cfg.stroke?'':'ghost'}" data-act="dstroke" data-s="${s}" aria-pressed="${s===F.cfg.stroke}">${s}</button>`).join('')}</div><div class="muted small" style="margin-top:6px">영법을 바꾸면 이 회원의 이번 달 지상운동 종목이 그 영법 기준으로 바뀌어요. 추가한 종목은 그대로 남아요.</div></section>`:'';
  if(!F.keys.length)return `${stBar}<div class="empty">${esc(F.cfg.stroke)} 종목이 아직 정해지지 않았어요.</div>${addBox}`;
  const head=`<div class="srow2"><span></span><div class="sghead">${Array.from({length:ns},(_,i)=>`<span>${i+1}세트</span>`).join('')}</div><span></span></div>`;
  const sum=F.keys.map(k=>{const e=D.ex[k];return `<div class="srow2"><span>${esc(exLabel(e))}</span><div class="segtrack">${Array.from({length:ns},(_,i)=>`<div class="sg"><i data-sf="${k}-${i}"></i><em data-so="${k}-${i}"></em></div>`).join('')}</div><span data-sval="${k}"></span></div>`;}).join('');
  const cards=F.keys.map(k=>{
    const e=D.ex[k],d=F.draft.dry[k],open=!!S.open[k];
    const inputs=d.sets.map((_,i)=>`<div><div class="setlabel">${i+1}세트</div><div class="stepper"><button type="button" data-act="step" data-k="${k}" data-i="${i}" data-d="-1" aria-label="${esc(e.name)} ${i+1}세트 1 줄이기">−</button><input class="num f-in" data-kind="dry" data-k="${k}" data-i="${i}" type="number" inputmode="numeric" min="0" placeholder="-" value="${esc(d.sets[i])}" aria-label="${esc(e.name)} ${i+1}세트 개수"><button type="button" data-act="step" data-k="${k}" data-i="${i}" data-d="1" aria-label="${esc(e.name)} ${i+1}세트 1 늘리기">+</button></div></div>`).join('');
    return `<article class="card ex"><header><div><h3>${esc(exLabel(e))}${F.base.includes(k)?'':' <span class="chip">추가</span>'}${(!F.base.includes(k)&&F.writer==='staff')?` <button type="button" class="btn ghost sm" data-act="rmex" data-k="${k}" aria-label="${esc(exLabel(e))} 종목 삭제">삭제</button>`:''}</h3></div>
      <div class="lvwrap"><span class="lvlab">Lv</span><div class="lvseg" role="group" aria-label="${esc(e.name)} 레벨">${[1,2,3,4,5].map(l=>`<button type="button" class="lvbtn ${l===+d.lv?'on':''}" data-act="lv" data-k="${k}" data-lv="${l}" aria-pressed="${l===+d.lv}">${l}</button>`).join('')}</div></div></header>
      <div class="tgt">Lv.<span data-lvt="${k}">${d.lv}</span> 목표 <b data-tgt="${k}">${e.targets[d.lv]}</b>개 × ${ns}세트<span class="lvd" data-lvd="${k}">${lvDesc(e,d.lv)?' · '+esc(lvDesc(e,d.lv)):''}</span></div>
      ${(F.mem.dry[F.sid]&&F.mem.dry[F.sid][k]&&F.mem.dry[F.sid][k].note)?`<div class="note">메모: ${esc(F.mem.dry[F.sid][k].note)}</div>`:''}<div class="sets">${inputs}</div><div class="dlt" data-delta="${k}"></div>
      <button type="button" class="more" data-act="hist" data-k="${k}" aria-expanded="${open}"><span>그동안의 변화 보기</span><span class="arr">▾</span></button>
      <div class="hpanel" data-hp="${k}" ${open?'':'hidden'}>${rngHtml()}<div class="legend" data-dl="${k}"></div><div class="dchart" data-dc="${k}"></div></div></article>`;
  }).join('');
  return `${stBar}<section class="card sum"><h2>오늘 달성 (세트별 · 합계 / 목표)</h2>${head}${sum}</section><div class="exlist">${cards}</div>${addBox}`;
}
function dryDelta(k){
  const d=F.draft.dry[k],p=prevDry(F.mem,k,F.ses.date),t=sumSets(d.sets),lv=+d.lv;
  let h='';
  if(!p)h='<span class="first">첫 기록 · 이 종목은 이번에 새로 시작해요</span>';
  else{
    const pl=p.rec.level,pt=sumSets(p.rec.sets);
    let cls='same',txt=`Lv.${lv} 유지`;
    if(lv>pl){cls='up';txt=`Lv.${pl} → Lv.${lv} ▲`;}else if(lv<pl){cls='down';txt=`Lv.${pl} → Lv.${lv} ▼`;}
    let r=`지난번(${fmt(p.date)}) <b>${pt}</b>개`;
    if(t!=null){const df=t-pt;r+=` → 오늘 <b>${t}</b>개 <span class="df">${df>0?'▲ +'+df:df<0?'▼ '+df:'= 동일'}</span>`;}else r+=' → 오늘 <span class="muted">입력 전</span>';
    h=`<span class="lvb ${cls}">${txt}</span><span>${r}</span>`;
  }
  const ent=d.sets.filter(valid).map(Number);
  if(ent.length){
    const e=D.ex[k],tg=e.targets[lv],a=ent.reduce((s,x)=>s+x,0)/ent.length;
    if(a>=tg*e.promo_pct/100)h+=lv<5?`<span class="promo up">세트 평균 ${Math.round(a*10)/10}개로 목표를 크게 넘었어요. 다음 레벨(Lv.${lv+1})로 진행해 주세요 ▲</span>`:'<span class="promo ok">최고 레벨에서 목표를 크게 넘겼어요!</span>';
    else if(ent.length===d.sets.length&&ent.every(x=>x>=tg))h+='<span class="promo ok">목표 달성!</span>';
  }
  return h;
}
function updateDry(k){
  const d=F.draft.dry[k],e=D.ex[k],tg=e.targets[d.lv],t=sumSets(d.sets)||0,r=F.root;
  const a=r.querySelector(`[data-delta="${k}"]`);if(a)a.innerHTML=dryDelta(k);
  d.sets.forEach((x,i)=>{const v=valid(x)?+x:0,f=r.querySelector(`[data-sf="${k}-${i}"]`),o=r.querySelector(`[data-so="${k}-${i}"]`);
    if(f)f.style.width=Math.min(100,v/tg*100)+'%';if(o)o.textContent=v>tg?'+'+(v-tg):'';});
  const v=r.querySelector(`[data-sval="${k}"]`);if(v)v.textContent=t+' / '+(tg*d.sets.length);
  const g=r.querySelector(`[data-tgt="${k}"]`);if(g)g.textContent=tg;
  const l=r.querySelector(`[data-lvt="${k}"]`);if(l)l.textContent=d.lv;const ld=r.querySelector(`[data-lvd="${k}"]`);if(ld){const t=lvDesc(e,d.lv);ld.textContent=t?' · '+t:'';}
}
function dryRecs(k){
  const out=[];for(const sid in F.mem.dry){const s=sessById(sid);if(s&&F.mem.dry[sid][k])out.push({d:s.date,r:F.mem.dry[sid][k]});}
  return inRange(out.sort((a,b)=>a.d<b.d?-1:1));
}
function drawDryChart(k){
  const el=F.root.querySelector(`[data-dc="${k}"]`),lg=F.root.querySelector(`[data-dl="${k}"]`);if(!el)return;
  const recs=dryRecs(k);
  if(!recs.length){el.innerHTML='<div class="empty">아직 기록이 없어요</div>';lg.innerHTML='';return;}
  const ex=D.ex[k],tot=x=>sumSets(x.r.sets)||0,tt=x=>ex.targets[x.r.level]*x.r.sets.length;
  const W=Math.max(280,el.clientWidth),H=210,L=34,R=18,T=26,B=28;
  const hi=Math.ceil((Math.max(...recs.map(x=>Math.max(tot(x),tt(x))))*1.12+1)/4)*4;
  const x=i=>recs.length===1?L+(W-L-R)/2:L+i*(W-L-R)/(recs.length-1),y=v=>T+(H-T-B)*(1-v/hi);
  let g='';
  for(let i=0;i<=4;i++){const v=hi/4*i;g+=`<line class="gl" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L-6}" y="${y(v)+3}" text-anchor="end">${Math.round(v*10)/10}</text>`;}
  recs.forEach((p,i)=>{g+=`<text class="ax" x="${x(i)}" y="${H-8}" text-anchor="middle">${fmt(p.d)}</text>`;});
  if(recs.length>1)g+=`<polyline class="lnm" points="${recs.map((p,i)=>x(i)+','+y(tot(p))).join(' ')}"/>`;
  recs.forEach((p,i)=>{g+=`<line class="tmark" x1="${x(i)-13}" x2="${x(i)+13}" y1="${y(tt(p))}" y2="${y(tt(p))}"/><circle cx="${x(i)}" cy="${y(tot(p))}" r="6" style="fill:var(--lv${p.r.level});stroke:var(--panel);stroke-width:2"/><text class="vl" x="${x(i)}" y="${y(tot(p))-11}">${tot(p)}</text>`;});
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ex.name)} 회차별 합계 개수">${g}</svg>`;
  lg.innerHTML=[...new Set(recs.map(p=>p.r.level))].sort().map(l=>`<span><i class="dot" style="background:var(--lv${l})"></i>Lv.${l}</span>`).join('')+'<span>점선 = 그날 목표 합계</span>';
}
/* ----- 수영 ----- */
function swNames(view){
  const u=new Set();for(const sid in F.mem.swim){for(const n in F.mem.swim[sid])if(F.mem.swim[sid][n].stroke===view)u.add(n);}
  const rk=n=>{const i=NAME_ORDER.indexOf(n);return i<0?9:i;};
  return u.size?[...u].sort((a,b)=>rk(a)-rk(b)):PAIRS[F.pair];
}
function swCur(names){return S.swSel==='all'||names.includes(S.swSel)?S.swSel:'all';}
function swProgs(view,n){
  const ids=new Set();for(const sid in F.mem.swim){const r=F.mem.swim[sid][n];if(r&&r.stroke===view){const x=sessById(sid);if(x)ids.add(x.month_id);}}
  return D.months.filter(m=>ids.has(m.id));
}
function swProgCur(list){if(S.swProg&&S.swProg!=='all'&&list.some(m=>m.id===S.swProg))return S.swProg;return 'all';}
function swSelInner(){
  const names=swNames(F.view),cur=swCur(names);
  let h=`<div class="rng" role="group" aria-label="보기 선택">${['all',...names].map(n=>`<button type="button" data-act="swsel" data-s="${n}" class="${cur===n?'on':''}">${n==='all'?'종합':n}</button>`).join('')}</div>`;
  if(cur!=='all'&&cur.includes('★')){
    const pl=swProgs(F.view,cur);
    if(pl.length>1){const pc=swProgCur(pl);h+=`<div class="rng sub" role="group" aria-label="프로그램 선택">${pl.map(m=>`<button type="button" data-act="swprog" data-p="${m.id}" class="${pc===m.id?'on':''}">${esc(m.concept)}</button>`).join('')}<button type="button" data-act="swprog" data-p="all" class="${pc==='all'?'on':''}">전체</button></div>`;}
  }
  return h;
}
function swSelHtml(){return `<div id="swselbox">${swSelInner()}</div>`;}
function swimHtml(){
  const view=F.view,names=PAIRS[F.pair],pbo=F.mem.pb[view]||{};
  const cnt=s=>{let n=0;for(const sid in F.mem.swim){const v=Object.values(F.mem.swim[sid]);if(v.length&&v[0].stroke===s)n++;}return n;};
  const strokes=STROKES.map(s=>`<button data-act="stroke" data-s="${s}" class="${s===view?'on':''}">${s}<small>${s===F.cfg.stroke?'이번 달':(cnt(s)?cnt(s)+'회 기록':'기록 없음')}</small></button>`).join('');
  const pb=`<div class="pbbar"><span class="pb">PB <b>${esc(pbo.pb||'—')}</b></span><span class="tp">목표 페이스 <b>${esc(pbo.target||'—')}</b></span>${pbo.cycle?`<span class="tp">사이클 <b>${esc(pbo.cycle)}</b></span>`:''}<span class="muted">${view} 50m 기준</span></div>`;
  let body;
  if(view===F.istroke){
    const tg=F.cfg.series_targets||{};
    const pairBar=`<div class="rng" role="group" aria-label="오늘 한 것"><span class="muted small" style="align-self:center;margin-right:6px">오늘 한 것</span>${['A','B'].map(k=>`<button type="button" data-act="setpair" data-p="${k}" class="${F.pair===k?'on':''}">${k==='A'?'EN':'SP'}</button>`).join('')}</div>`;
    const stSel=F.writer==='staff'?`<label class="muted small" style="display:flex;gap:6px;align-items:center;margin:8px 0 0">그날 한 영법 <select class="mini-in" style="width:auto;text-align:left" data-istroke="1">${STROKES.map(s=>`<option ${s===F.istroke?'selected':''}>${s}</option>`).join('')}</select></label>`:'';
    body=`<section class="card">${pairBar}${stSel}${names.map((n,i)=>`<div class="srow"><div class="shead"><span class="dot c${i}"></span><b>${n}</b>${tg[n]?`<span class="tg">목표 ${tg[n]}</span>`:''}<span class="avg" data-avg="${n}">평균 —</span></div>
      <div class="sgrid">${F.draft.swim[n].map((v,j)=>`<label><span>${swimLabel(i,j)}</span><input class="f-in" data-kind="swim" data-n="${n}" data-i="${j}" type="text" inputmode="decimal" placeholder="-" value="${esc(v)}" aria-label="${n} ${swimLabel(i,j)} 페이스"></label>`).join('')}</div>
      <div class="dlt" data-sdelta="${n}"></div></div>`).join('')}</section>`;
  }else body=`<div class="note">이 수업의 영법은 <b>${F.istroke}</b>이에요. ${view}은 지난 기록만 볼 수 있어요.${F.writer==='staff'?' 영법을 바꾸려면 위 영법 칸에서 '+F.istroke+'을 눌러 주세요.':''}</div>`;
  const rows=[];for(const sid in F.mem.swim){const s=sessById(sid),v=F.mem.swim[sid],f=Object.values(v)[0];if(s&&f&&f.stroke===view)rows.push({d:s.date,v});}
  const hist=rows.sort((a,b)=>a.d<b.d?1:-1).map(r=>`<div class="hrow"><b>${fmt(r.d)}</b>${swNames(F.view).map(n=>{const a=r.v[n]?avg(r.v[n].sets):null;return `<span>${n} <b>${a==null?'-':a.toFixed(1)}</b></span>`;}).join('')}<span class="by">${Object.values(r.v)[0].by&&Object.values(r.v)[0].by!==F.profile.id?'선생님 입력':'본인 입력'}</span></div>`).join('');
  return `<div class="strokes">${strokes}</div>${pb}${body}<section class="card chartbox">${swSelHtml()}${rngHtml()}<div class="legend" id="legend"></div><div id="chart"></div></section><div class="hist">${hist}</div>`;
}
function swimDelta(n){
  const p=prevSwim(F.mem,F.view,F.ses.date,n),a=avg(F.draft.swim[n]);
  if(!p)return `<span class="first">첫 기록 · ${F.view}은 이번에 새로 시작해요</span>`;
  let r=`지난번(${fmt(p.date)}) 평균 <b>${p.avg.toFixed(1)}</b>`;
  if(a!=null){const df=Math.round((a-p.avg)*10)/10;r+=` → 오늘 <b>${a.toFixed(1)}</b> <span class="df">${df>0?'▲ +'+df:df<0?'▼ '+df:'= 동일'}</span>`;}else r+=' → 오늘 <span class="muted">입력 전</span>';
  return `<span>${r}</span>`;
}
function updateSwim(n){
  const r=F.root,a=avg(F.draft.swim[n]),e=r.querySelector(`[data-avg="${n}"]`);
  if(e)e.innerHTML='평균 <b>'+(a==null?'—':a.toFixed(1))+'</b>';
  const d=r.querySelector(`[data-sdelta="${n}"]`);if(d)d.innerHTML=swimDelta(n);
}
function drawChart(){
  const el=F.root.querySelector('#chart'),lg=F.root.querySelector('#legend');if(!el)return;
  const raw=[];for(const sid in F.mem.swim){const s=sessById(sid),v=F.mem.swim[sid],f=Object.values(v)[0];if(s&&f&&f.stroke===F.view)raw.push({d:s.date,m:s.month_id,sets:Object.fromEntries(Object.entries(v).map(([n,x])=>[n,x.sets]))});}
  const allNames=swNames(F.view),sel=swCur(allNames),single=sel!=='all',names=single?[sel]:allNames;
  let src=raw.sort((a,b)=>a.d<b.d?-1:1);
  if(single){
    src=src.filter(r=>r.sets[sel]);
    if(sel.includes('★')){const pc=swProgCur(swProgs(F.view,sel));if(pc!=='all')src=src.filter(r=>r.m===pc);}
  }
  const recs=inRange(src);
  if(!recs.length){el.innerHTML=`<div class="empty">${F.view} 기록이 아직 없어요</div>`;lg.innerHTML='';return;}
  const avgOf=(r,n)=>r.sets[n]?avg(r.sets[n]):null,tgs=F.cfg.series_targets||{};
  const vals=[];recs.forEach(r=>names.forEach(n=>{const a=avgOf(r,n);if(a!=null)vals.push(a);}));
  if(!vals.length){el.innerHTML='<div class="empty">이 시리즈 기록이 아직 없어요</div>';lg.innerHTML='';return;}
  let lo,hi,ticks=[],tgNote='',showTg={};
  if(single){
    const mn=Math.min(...vals),mx=Math.max(...vals),span=Math.max(mx-mn,1),tg=tgs[sel];
    let a=mn,b=mx;
    if(tg!=null&&tg!==''){if(tg>=mn-span&&tg<=mx+span){a=Math.min(a,tg);b=Math.max(b,tg);showTg[sel]=true;}else tgNote=`목표 ${tg} (그래프 범위 밖)`;}
    const pad=Math.max((b-a)*0.2,0.5),rough=(b-a+2*pad)/4,step=[0.5,1,2,5,10,20].find(x=>x>=rough)||20;
    lo=Math.floor((a-pad)/step)*step;hi=Math.ceil((b+pad)/step)*step;if(hi<=lo)hi=lo+step;
    for(let v=lo;v<=hi+1e-9;v+=step)ticks.push(v);
  }else{
    names.forEach(n=>{if(tgs[n]){vals.push(+tgs[n]);showTg[n]=true;}});
    lo=Math.floor((Math.min(...vals)-3)/5)*5;hi=Math.ceil((Math.max(...vals)+3)/5)*5;if(hi<=lo)hi=lo+5;
    for(let i=0;i<=4;i++)ticks.push(lo+(hi-lo)/4*i);
  }
  const cOf=n=>{const i=NAME_ORDER.indexOf(n);return i<0?allNames.indexOf(n)%2:i;};
  const W=Math.max(280,el.clientWidth),H=230,L=38,R=16,T=22,B=28;
  const x=i=>recs.length===1?L+(W-L-R)/2:L+i*(W-L-R)/(recs.length-1),y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  let g='';
  ticks.forEach(v=>{g+=`<line class="gl" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L-6}" y="${y(v)+3}" text-anchor="end">${Math.round(v*10)/10}</text>`;});
  const stepL=Math.ceil(recs.length/Math.max(2,Math.floor((W-L-R)/46)));
  recs.forEach((r,i)=>{if(i%stepL===0)g+=`<text class="ax" x="${x(i)}" y="${H-8}" text-anchor="middle">${fmt(r.d)}</text>`;});
  recs.forEach((r,i)=>{if(i>0&&r.m!==recs[i-1].m){const mx=(x(i)+x(i-1))/2,mo=monthById(r.m);g+=`<line class="mk" x1="${mx}" x2="${mx}" y1="${T}" y2="${H-B}"/><text class="mkt" x="${mx+3}" y="${T+9}">${mo?(+mo.ym.slice(5))+'월':''}</text>`;}});
  names.forEach(n=>{
    const c=cOf(n);
    if(showTg[n])g+=`<line class="tl${c}" x1="${L}" x2="${W-R}" y1="${y(tgs[n])}" y2="${y(tgs[n])}"/>`;
    const pts=recs.map((r,i)=>{const a=avgOf(r,n);return a==null?null:{x:x(i),y:y(a),a,i};}).filter(Boolean);
    if(pts.length>1)g+=`<polyline class="ln${c}" points="${pts.map(p=>p.x+','+p.y).join(' ')}"/>`;
    pts.forEach(p=>{g+=`<circle class="pt${c}" cx="${p.x}" cy="${p.y}" r="4"/>`+(recs.length<=10||p.i===recs.length-1?`<text class="vl" x="${p.x}" y="${p.y+(single||c%2===0?-9:15)}">${p.a.toFixed(1)}</text>`:'');});
  });
  lg.innerHTML=names.map(n=>`<span><i class="dot c${cOf(n)}"></i>${n}</span>`).join('')+(single?`<span>${tgNote||'점선 = 목표'}</span><span>시리즈별 확대 그래프 · 세로축을 이 시리즈 기록 범위에 맞췄어요</span>`:'<span>점선 = 목표</span>');
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${F.view} 평균 페이스 추이">${g}</svg>`;
}
async function saveForm(){
  const btn=$('#savebtn');if(btn)btn.disabled=true;
  try{
    const mid=F.profile.id,dry=[],swim=[],delDry=[],delSw=[],exD=F.mem.dry[F.sid]||{},exS=F.mem.swim[F.sid]||{};
    F.keys.forEach(k=>{const d=F.draft.dry[k];if(d.sets.some(valid))dry.push({member_id:mid,session_id:F.sid,exercise_key:k,level:+d.lv,sets:d.sets.map(x=>valid(x)?+x:null)});else if(exD[k])delDry.push(k);});
    if(F.removed)F.removed.forEach(k=>{if(exD[k]&&!delDry.includes(k)&&!dry.some(r=>r.exercise_key===k))delDry.push(k);});
    PAIRS[F.pair].forEach(n=>{const s=F.draft.swim[n];if(s.some(valid))swim.push({member_id:mid,session_id:F.sid,series:n,stroke:F.istroke,sets:s.map(x=>valid(x)?+x:null)});else if(exS[n])delSw.push(n);});
    if(F.pairChanged){const other=PAIRS[F.pair==='A'?'B':'A'];other.forEach(n=>{if(exS[n])delSw.push(n);});}
    // 이 수업의 다른 영법 기록이 남아 있으면 새 영법으로 맞춰요
    Object.keys(exS).forEach(n=>{if(exS[n].stroke!==F.istroke&&!swim.some(x=>x.series===n)&&!delSw.includes(n)&&PAIRS[F.pair].includes(n))delSw.push(n);});
    if(!dry.length&&!swim.length&&!delDry.length&&!delSw.length){toast('입력된 값이 없어요. 개수나 페이스를 먼저 넣어 주세요.',true);return;}
    if(delDry.length)await q(sb.from('dry_logs').delete().eq('member_id',mid).eq('session_id',F.sid).in('exercise_key',delDry));
    if(delSw.length)await q(sb.from('swim_logs').delete().eq('member_id',mid).eq('session_id',F.sid).in('series',delSw));
    if(dry.length)await q(sb.from('dry_logs').upsert(dry,{onConflict:'member_id,session_id,exercise_key'}));
    if(swim.length)await q(sb.from('swim_logs').upsert(swim,{onConflict:'member_id,session_id,series'}));
    const me=F.mem;
    delDry.forEach(k=>{if(me.dry[F.sid])delete me.dry[F.sid][k];if(me.dry[F.sid]&&!Object.keys(me.dry[F.sid]).length)delete me.dry[F.sid];});
    delSw.forEach(n=>{if(me.swim[F.sid])delete me.swim[F.sid][n];if(me.swim[F.sid]&&!Object.keys(me.swim[F.sid]).length)delete me.swim[F.sid];});
    dry.forEach(r=>{(me.dry[F.sid]=me.dry[F.sid]||{})[r.exercise_key]={level:r.level,sets:r.sets,by:S.me.id};});
    swim.forEach(r=>{(me.swim[F.sid]=me.swim[F.sid]||{})[r.series]={stroke:r.stroke,sets:r.sets,by:S.me.id};});
    toast('저장했어요');
    if(S.me.role==='member')renderMember();else{await loadRoster(F.sid);await renderStaff();}
  }catch(e){console.error(e);toast(niceErr(e),true);}
  finally{const b=$('#savebtn');if(b)b.disabled=false;}
}

/* ---------- 회원 화면 ---------- */
function mySessions(){const mem=D.mem[S.me.id];return D.sessions.filter(s=>mem.sm.has(s.id)).sort((a,b)=>a.date<b.date?1:-1);}
function dchip(s,mem){
  if(s.date>S.today)return `<button class="dchip lock" data-act="locked" data-d="${s.date}">${fmt(s.date)} (${wd(s.date)})<small>잠김</small></button>`;
  return `<button class="dchip ${s.id===S.sid?'on':''}" data-act="date" data-sid="${s.id}">${fmt(s.date)} (${wd(s.date)})${mem.dry[s.id]||mem.swim[s.id]?'<i>●</i>':''}</button>`;
}
const segHtml=()=>`<div class="seg" role="tablist"><button role="tab" data-act="tab" data-tab="dry" class="${S.tab==='dry'?'on':''}">지상운동</button><button role="tab" data-act="tab" data-tab="swim" class="${S.tab==='swim'?'on':''}">수영</button><button role="tab" data-act="tab" data-tab="str" class="${S.tab==='str'?'on':''}">스트레칭</button><button role="tab" data-act="tab" data-tab="rank" class="${S.tab==='rank'?'on':''}">랭킹·배지</button><button role="tab" data-act="tab" data-tab="vid" class="${S.tab==='vid'?'on':''}">영상</button><button role="tab" data-act="tab" data-tab="ph" class="${S.tab==='ph'?'on':''}">사진</button></div>`;
function renderMember(){
  S.view='member';F=null;
  const p=S.me,mem=D.mem[p.id],all=mySessions();
  if(!S.sid||!all.find(s=>s.id===S.sid&&s.date<=S.today))S.sid=(all.find(s=>s.date<=S.today)||{}).id||null;
  const ses=S.sid?sessById(S.sid):null,month=ses?monthById(ses.month_id):null,cfg=month?cfgOf(mem,month.id):null;
  const curYm=S.today.slice(0,7);
  const groups={};all.forEach(s=>{const m=monthById(s.month_id);(groups[m.id]=groups[m.id]||{m,list:[]}).list.push(s);});
  const gl=Object.values(groups).sort((a,b)=>a.m.ym<b.m.ym?1:-1);
  const cur=gl.find(g=>g.m.ym===curYm)||gl[0],others=gl.filter(g=>g!==cur);
  if(S.tab!=='str'&&typeof STR!=='undefined')STR.stop();
  if(S.tab!=='vid'&&typeof VID!=='undefined')VID.st.play=null;
  if(S.tab==='ph'){
    app.innerHTML=`<div class="wrap"><header class="top"><div class="who"><img class="mini" src="buildup-logo.png" alt="BUILD UP"><span class="muted">${esc(p.name)} 님</span></div><button class="btn ghost sm" data-act="logout">나가기</button></header>
     ${segHtml()}<div id="ph">${PH.memberHtml()}</div>${footLogo()}</div>`;
    if(!PH.st.loaded&&!PH.st.loading)PH.load().then(PH.rerender);
    return;
  }
  if(S.tab==='vid'){
    app.innerHTML=`<div class="wrap"><header class="top"><div class="who"><img class="mini" src="buildup-logo.png" alt="BUILD UP"><span class="muted">${esc(p.name)} 님</span></div><button class="btn ghost sm" data-act="logout">나가기</button></header>
     ${segHtml()}<div id="vid">${VID.memberHtml()}</div>${footLogo()}</div>`;
    if(!VID.st.loaded&&!VID.st.loading)VID.load().then(VID.rerender);
    return;
  }
  if(S.tab==='rank'){
    app.innerHTML=`<div class="wrap"><header class="top"><div class="who"><img class="mini" src="buildup-logo.png" alt="BUILD UP"><span class="muted">${esc(p.name)} 님</span></div><button class="btn ghost sm" data-act="logout">나가기</button></header>
     ${segHtml()}<div id="rk">${BDG.memberHtml()}</div>${footLogo()}</div>`;
    if(!BDG.st.rows&&!BDG.st.loading)BDG.reload();
    return;
  }
  if(S.tab==='str'){
    app.innerHTML=`<div class="wrap"><header class="top"><div class="who"><img class="mini" src="buildup-logo.png" alt="BUILD UP"><span class="muted">${esc(p.name)} 님</span></div><button class="btn ghost sm" data-act="logout">나가기</button></header>
     ${segHtml()}<div id="str">${STR.memberHtml()}</div>${footLogo()}</div>`;
    return;
  }
  app.innerHTML=`<div class="wrap">
   <header class="top"><div class="who"><img class="mini" src="buildup-logo.png" alt="BUILD UP"><span class="muted">${esc(p.name)} 님</span></div><button class="btn ghost sm" data-act="logout">나가기</button></header>
   <div id="pbn"></div>
   <div class="me"><div class="nth">${ordHtml(ses?nthAt(p,mem,ses.date):nthOf(p,mem))}<span class="muted">번째 수업</span></div>
     ${month?`<span class="chip gold">${esc(month.ym.slice(5).replace(/^0/,''))}월 · ${esc(month.concept)}</span><span class="chip">${cfg.stroke} · ${PAIR_LABEL[cfg.pair]}</span>`:''}</div>
   ${all.length?`${segHtml()}
   <div class="dates" role="group" aria-label="수업 날짜">${cur.list.map(s=>dchip(s,mem)).join('')}</div>
   ${S.prev?others.map(g=>`<div class="mgroup"><span class="mlabel">${+g.m.ym.slice(5)}월</span>${g.list.map(s=>dchip(s,mem)).join('')}</div>`).join(''):''}
   <div class="datebar">${others.length?`<button class="btn ghost sm" data-act="prev">${S.prev?'이전 달 접기':'이전 달 보기'}</button>`:''}<span class="sp"></span><label for="jump">날짜로 찾기</label><input id="jump" type="date"><button class="btn ghost sm" data-act="jump">보기</button></div>
   ${all.some(s=>s.date>S.today)?'<p class="muted small" style="margin:0 0 12px">잠긴 수업은 그날 0시에 열려요.</p>':''}`
   :'<div class="empty">아직 배정된 수업이 없어요. 선생님께 문의해 주세요.</div>'}
   ${ses?`<div class="row" style="margin:0 0 12px"><button class="btn sm" data-act="repshow" data-who="me">이 날 수업 리포트 이미지 보기·저장</button></div><div id="rep"></div>`:''}
   <div id="cmt">${ses?BDG.chipsFor(p,mem,ses.id)+cmtHtml(mem,ses.id,false)+prepHtml(mem,ses.id,false):''}</div>
   <div id="form">${all.length&&!ses?'<div class="empty">아직 열린 수업이 없어요. 첫 수업 날짜 0시에 열려요.</div>':''}</div>${footLogo()}</div>`;
  if(ses)mountForm($('#form'),p,S.sid,'member');
  if(typeof PH!=='undefined')PH.mountBanner();
}

/* ---------- 선생님 화면 ---------- */
const boss=()=>S.me&&S.me.role==='boss';
async function renderStaff(){
  S.view='staff';
  const t=S.st.tab;
  const tabs=[['class','수업'],['recs','회원별 기록'],['moves','동작'],['str','스트레칭'],['vid','영상'],['photo','사진'],['rank','랭킹']].concat(boss()?[['members','회원'],['teachers','선생님'],['months','달 설정'],['exs','종목']]:[]);
  let body='';
  try{
    if(t==='class')body=await staffClass();
    else if(t==='recs')body=await staffRecords();
    else if(t==='moves')body=staffMoves();
    else if(t==='str')body=STR.staffHtml();
    else if(t==='vid')body=`<div id="vids">${VID.staffHtml()}</div>`;
    else if(t==='photo')body=`<div id="phs">${PH.staffHtml()}</div>`;
    else if(t==='rank')body=`<div id="rks">${BDG.staffHtml()}</div>`;
    else if(t==='members')body=staffMembers();
    else if(t==='teachers')body=await staffTeachers();
    else if(t==='months')body=await staffMonths();
    else body=staffExercises();
  }catch(e){console.error(e);body=`<div class="empty">${esc(niceErr(e))}</div>`;}
  app.innerHTML=`<div class="wrap">
   <header class="top"><div class="who"><img class="mini" src="buildup-logo.png" alt="BUILD UP"><span class="muted">관리자</span><span class="chip gold">${boss()?'총괄 선생님':'담당 선생님'}</span></div><button class="btn ghost sm" data-act="logout">나가기</button></header>
   ${tabs.length>1?`<div class="seg" role="tablist">${tabs.map(([k,l])=>`<button role="tab" data-act="sttab" data-t="${k}" class="${t===k?'on':''}">${l}</button>`).join('')}</div>`:''}
   ${S.st.msg?`<div class="banner">${esc(S.st.msg)}</div>`:''}${body}${footLogo()}</div>`;
  if(t==='rank'&&!BDG.st.rows&&!BDG.st.loading)BDG.reload();
  if(t==='vid'&&!VID.st.sloaded&&!VID.st.sloading)VID.loadStaff();
  if(t==='photo'&&!PH.st.sloaded&&!PH.st.sloading)PH.loadStaff();
  if(typeof FB!=='undefined'){if(t==='class'&&S.st.mid&&S.st.sid&&$('#fbn'))FB.mount();else FB.stop();}
  if(t==='class'&&S.st.mid&&S.st.sid&&$('#form')){const p=D.members.find(x=>x.id===S.st.mid);if(p&&D.mem[p.id])mountForm($('#form'),p,S.st.sid,'staff');}
}
async function staffRecords(){
  if(!D.members.length)return '<div class="empty">아직 등록된 회원이 없어요.</div>';
  if(!D.members.find(x=>x.id===S.st.rm))S.st.rm=D.members[0].id;
  const id=S.st.rm;if(!D.mem[id])await loadMem(id);
  const mem=D.mem[id],log=await q(sb.from('member_pb_log').select('*').eq('member_id',id).order('set_on'));
  const sids=new Set([...mem.sm,...Object.keys(mem.dry),...Object.keys(mem.swim)]);
  const rows=[...sids].map(sessById).filter(Boolean).sort((a,b)=>a.date<b.date?1:-1).map(s=>{
    const m=monthById(s.month_id),dn=Object.keys(mem.dry[s.id]||{}).length,sw=mem.swim[s.id]||{};
    const sv=Object.keys(sw).map(n=>`${n} ${avg(sw[n].sets)==null?'-':avg(sw[n].sets).toFixed(1)}`).join(' · ')||'수영 -';
    return `<button class="hrow" style="width:100%;text-align:left;cursor:pointer" data-act="gorec" data-sid="${s.id}" data-mid="${id}"><b>${fmt(s.date)} (${wd(s.date)})</b><span>${esc(m?m.concept:'')}</span><span>지상 ${dn?dn+'종목':'-'}</span><span>${sw[Object.keys(sw)[0]]?esc(Object.values(sw)[0].stroke)+' ':''}${esc(sv)}</span></button>`;}).join('');
  let fbHtml='';
  try{
    const fl=await q(sb.from('feedback_lines').select('*').eq('member_id',id));
    const by={};fl.forEach(l=>{const x=sessById(l.session_id);if(x&&(l.note||(l.tags||[]).length))(by[l.stroke]=by[l.stroke]||[]).push({d:x.date,l});});
    const blocks=STROKES.filter(st=>by[st]).map(st=>`<div style="margin-bottom:12px"><div class="ptit">▶ ${st}</div>${by[st].sort((a,b)=>a.d<b.d?1:-1).map(({d,l})=>`<div class="pitem"><span><b>${fmt(d)}</b> ${(l.tags||[]).map(t=>`<span class="chip">${esc(t)}</span>`).join(' ')} ${esc(l.note||'')}</span><span class="muted small">${esc(l.by_name||'')}</span></div>`).join('')}</div>`).join('');
    fbHtml=`<section class="card"><p class="sh3">영법별 문제점 누적 (선생님만 보여요)</p>${blocks||'<div class="empty">아직 남긴 메모가 없어요</div>'}</section>`;
  }catch(e){fbHtml='';}
  const lg=log.map(r=>`<tr><td>${r.stroke}</td><td>${fmt(r.set_on)}</td><td>${esc(r.pb||'—')}</td><td>${esc(r.target||'—')}</td><td>${esc(r.cycle||'—')}</td></tr>`).join('');
  return `<div class="sect"><section class="card"><div class="row"><label for="rm" style="margin:0">회원</label><select id="rm" class="mini-in" style="width:auto;text-align:left" data-sel="recmem">${D.members.map(m=>`<option value="${m.id}" ${m.id===id?'selected':''}>${esc(m.name)} (${esc(m.phone_mid||'')})</option>`).join('')}</select></div></section>
   <section class="card"><p class="sh3">날짜를 누르면 그날 기록을 보고 고칠 수 있어요</p><div class="hist">${rows||'<div class="empty">기록이 아직 없어요</div>'}</div></section>
   <section class="card"><p class="sh3">PB · 목표 페이스 · 사이클 변경 기록 (바뀔 때마다 날짜별로 남아요)</p><div class="tw"><table class="plan"><thead><tr><th>영법</th><th>날짜</th><th>PB</th><th>목표 페이스</th><th>사이클</th></tr></thead><tbody>${lg||'<tr><td colspan="5">아직 없어요</td></tr>'}</tbody></table></div></section>${fbHtml}</div>`;
}
async function staffClass(){
  if(!D.months.length)return `<div class="empty">아직 만들어진 달이 없어요.${boss()?' 위에서 "달 설정"을 눌러 첫 달을 만들어 주세요.':' 총괄 선생님이 달을 만들면 여기에 나와요.'}</div>`;
  if(!monthById(S.st.month))S.st.month=defaultMonthId();
  const month=monthById(S.st.month),sess=D.sessions.filter(s=>s.month_id===month.id).sort((a,b)=>a.date<b.date?1:-1);
  if(!sess.find(s=>s.id===S.st.sid))S.st.sid=(sess.find(s=>s.date<=S.today)||sess[0]||{}).id||null;
  if(S.st.sid&&(!D.roster||D.roster.sid!==S.st.sid))await loadRoster(S.st.sid);
  const roster=S.st.sid?D.roster.list:[];
  if(!roster.find(r=>r.id===S.st.mid))S.st.mid=roster[0]?roster[0].id:null;
  const ses=S.st.sid?sessById(S.st.sid):null;
  const prof=S.st.mid?D.members.find(x=>x.id===S.st.mid):null;
  let detail='<div class="empty">이 날짜에 참여하는 회원이 없어요. "달 설정"에서 참여 날짜를 체크해 주세요.</div>';
  if(prof){
    if(!D.mem[prof.id])await loadMem(prof.id);
    const mem=D.mem[prof.id],cfg=cfgOf(mem,month.id),pbo=mem.pb[cfg.stroke]||{pb:'',target:'',cycle:''},tg=cfg.series_targets||{},b=boss();
    detail=`<div class="dhead"><div><h2>${esc(prof.name)}</h2><span class="muted small">${phoneMask(prof.phone_mid)} · </span><span class="nth" style="display:inline-flex">${ordHtml(ses?nthAt(prof,mem,ses.date):nthOf(prof,mem))}</span> <span class="muted small">번째 수업</span></div>
      <div class="assign"><div><label for="sk">${+month.ym.slice(5)}월 영법</label><select id="sk" data-sel="stroke" ${b?'':'disabled'}>${STROKES.map(s=>`<option ${s===cfg.stroke?'selected':''}>${s}</option>`).join('')}</select></div>
      <div><label for="pr">시리즈 구성</label><select id="pr" data-sel="pair" ${b?'':'disabled'}>${Object.keys(PAIR_LABEL).map(k=>`<option value="${k}" ${k===cfg.pair?'selected':''}>${PAIR_LABEL[k]}</option>`).join('')}</select></div></div></div>
      <div class="pbrow"><div><label for="pb1">${cfg.stroke} PB</label><input id="pb1" data-pb="pb" value="${esc(pbo.pb)}" ${b?'':'disabled'} inputmode="decimal"></div><div><label for="pb2">목표 페이스</label><input id="pb2" data-pb="target" value="${esc(pbo.target)}" ${b?'':'disabled'} inputmode="decimal"></div><div><label for="pb3">사이클</label><select id="pb3" data-pb="cycle" ${b?'':'disabled'}>${cycleOpts(pbo.cycle)}</select></div>
      ${PAIRS[cfg.pair].map(n=>`<div><label for="st-${n}">${n} 목표</label><input id="st-${n}" data-stg="${n}" value="${esc(tg[n]??'')}" ${b?'':'disabled'} inputmode="decimal"></div>`).join('')}</div>${S.st.sid?(S.st.prep={mid:prof.id,sid:S.st.sid,items:JSON.parse(JSON.stringify((mem.prep&&mem.prep[S.st.sid])||[]))},''):''}<div id="fbn"></div><div id="cmt">${S.st.sid?cmtHtml(mem,S.st.sid,true):''}</div><div id="prep">${S.st.sid?prepHtml(mem,S.st.sid,true):''}</div><div id="form"></div><div id="pv">${S.st.sid?pvHtml(mem,S.st.sid):''}</div>`;
  }
  const mopts=D.months.slice().reverse().map(m=>`<option value="${m.id}" ${m.id===month.id?'selected':''}>${m.ym.replace('-','년 ').replace(/ 0/,' ')}월</option>`).join('');
  return `<section class="card" style="margin-bottom:12px"><div class="row"><label for="mon" style="margin:0">월</label><select id="mon" class="mini-in" style="width:auto;text-align:left" data-sel="month">${mopts}</select><span class="chip gold">${esc(month.concept)}</span>${(()=>{const same=STROKES.every(s=>keysFor(month,s).join()===keysFor(month,'자유형').join());return same?keysFor(month,'자유형').map(k=>`<span class="chip">${esc(exLabel(D.ex[k]))}</span>`).join(''):STROKES.map(s=>`<span class="chip">${s}: ${keysFor(month,s).map(k=>esc(D.ex[k].name)).join(' · ')||'—'}</span>`).join('');})()}</div>
    <div class="dates" style="margin:12px 0 0">${sess.map(s=>`<button class="dchip ${s.id===S.st.sid?'on':''}" data-act="stses" data-sid="${s.id}">${fmt(s.date)} (${wd(s.date)})${s.date>S.today?'<small>예정</small>':''}</button>`).join('')||'<span class="muted">수업 날짜가 없어요</span>'}</div></section>
   <div class="admin"><section class="card list"><h2>${ses?fmt(ses.date):''} 수업${ses&&ses.date>S.today?' · 예정 (미리 준비)':''} · 입력 ${roster.filter(r=>r.done).length}/${roster.length}명</h2>
   ${roster.map(r=>{const m=D.members.find(x=>x.id===r.id)||{name:'?'};const c=D.mem[r.id]?cfgOf(D.mem[r.id],month.id).stroke:'';return `<button class="mrow ${r.id===S.st.mid?'on':''}" data-act="stmem" data-id="${r.id}"><span><b>${esc(m.name)}</b> <small>${phoneMask(m.phone_mid)}${c?' · '+c:''}</small></span><span class="pill ${r.done?'done':'none'}">${r.done?(r.byStaff?'선생님 입력':'입력 완료'):'미입력'}</span></button>`;}).join('')||'<div class="empty" style="margin-top:8px">참여 회원이 없어요</div>'}</section>
   <section class="card detail">${detail}</section></div>`;
}
function staffMoves(){
  const rows=D.moves.map(m=>`<tr><td>${m.kind==='dry'?'dryland':'swim'}</td><td><input class="mini-in" style="width:11rem;text-align:left" data-pm="${m.id}" data-f="name" value="${esc(m.name)}" aria-label="동작 이름"></td><td><input class="mini-in" style="width:10rem;text-align:left" data-pm="${m.id}" data-f="amount" value="${esc(m.amount)}" aria-label="기본 분량"></td><td><input class="mini-in" style="width:14rem;text-align:left" data-pm="${m.id}" data-f="video_url" value="${esc(m.video_url)}" placeholder="https://youtu.be/..." aria-label="영상 링크"></td><td><button class="btn ghost sm" style="color:var(--danger)" data-act="delmove" data-id="${m.id}">삭제</button></td></tr>`).join('');
  return `<div class="sect"><section class="card"><h1 style="font-size:1.1rem">SELF PREP 동작 등록</h1><p class="muted small" style="margin:0 0 10px">여기에 등록해 둔 동작을 수업 화면에서 버튼으로 눌러 담아요. 영상 링크를 넣으면 회원이 동작 옆 "▶ 영상"을 눌러 볼 수 있어요.</p>
   <div class="fgrid"><div><label for="nm-k">구분</label><select id="nm-k" class="txt"><option value="dry">dryland</option><option value="swim">swim</option></select></div><div><label for="nm-n">동작 이름</label><input id="nm-n" class="txt" maxlength="60"></div></div>
   <div class="fgrid"><div><label for="nm-a">기본 분량 (예: 15개, 2세트)</label><input id="nm-a" class="txt" maxlength="60"></div><div><label for="nm-u">영상 링크 (선택)</label><input id="nm-u" class="txt" placeholder="https://youtu.be/..."></div></div>
   <div class="row" style="margin-top:10px"><button class="btn" data-act="addmove">동작 추가</button></div></section>
   <section class="card"><h1 style="font-size:1.1rem">등록된 동작 ${D.moves.length}개</h1><div class="tw"><table class="plan"><thead><tr><th>구분</th><th>이름</th><th>기본 분량</th><th>영상 링크</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="muted">아직 없어요</td></tr>'}</tbody></table></div></section></div>`;
}
async function staffTeachers(){
  if(!D.teachers)D.teachers=(await q(sb.from('profiles').select('*').eq('role','teacher'))).sort((a,b)=>a.name<b.name?-1:1);
  const T=D.teachers;
  return `<div class="sect"><section class="card"><h1 style="font-size:1.1rem">선생님 추가</h1>
   <p class="muted small" style="margin:0 0 10px">아이디와 임시 비밀번호를 정해서 선생님께 알려 주세요. 선생님은 처음 로그인할 때 새 비밀번호를 정해요. 추가한 선생님은 "담당 선생님" 권한이에요.</p>
   <div class="stack"><div><label for="tn">이름</label><input id="tn" class="txt" type="text" maxlength="20" placeholder="예: 김코치"></div>
   <div><label for="tl">아이디 (영어 소문자·숫자 3~20자)</label><input id="tl" class="txt" type="text" maxlength="20" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="예: coach1"></div>
   <div><label for="tp">임시 비밀번호 (6자 이상)</label><input id="tp" class="txt" type="text" maxlength="30" autocapitalize="none" autocomplete="off"></div>
   <div class="row"><button class="btn" data-act="addteacher">추가하기</button></div></div></section>
   <section class="card"><h1 style="font-size:1.1rem">담당 선생님 ${T.length}명</h1>
   ${T.length?T.map(t=>`<div class="srow3" style="cursor:default;align-items:flex-start"><div style="flex:1 1 180px"><b>${esc(t.name)}</b>${t.must_change?' <span class="pill none">첫 로그인 전</span>':''}${t.active===false?' <span class="pill none">비활성</span>':''}
     <div class="muted small">아이디: ${t.login_id?esc(t.login_id):'(이메일로 만든 계정)'}</div></div>
     <div class="row" style="gap:6px;flex-wrap:wrap"><input class="mini-in" style="width:130px" type="text" data-tp="${t.id}" placeholder="새 임시 비밀번호" aria-label="${esc(t.name)} 새 임시 비밀번호" autocomplete="off"><button class="btn ghost sm" data-act="resettp" data-id="${t.id}">비밀번호 초기화</button>
     <button class="btn ghost sm" data-act="acttp" data-id="${t.id}" data-on="${t.active===false?1:0}">${t.active===false?'다시 사용':'사용 중지'}</button>
     <button class="btn ghost sm" data-act="deltp" data-id="${t.id}">삭제</button></div></div>`).join(''):'<div class="empty">추가한 담당 선생님이 없어요.</div>'}
   </section></div>`;
}
function staffMembers(){
  return `<div class="sect"><section class="card"><h1 style="font-size:1.1rem">회원 등록</h1>
   <p class="muted small" style="margin:0 0 10px">한 줄에 한 명씩 "이름, 전화번호"로 적어 주세요. 엑셀에서 두 칸을 복사해 붙여넣어도 돼요. 끝에 ", 이전 참여 횟수"를 붙일 수도 있어요. 첫 비밀번호는 전화번호 뒤 4자리예요.</p>
   <textarea id="bulk" class="txt" placeholder="김민수, 010-1234-5678&#10;이서연, 010-2345-6789, 3"></textarea>
   <div class="row" style="margin-top:10px"><button class="btn" data-act="addmembers">등록하기</button></div></section>
   <section class="card"><h1 style="font-size:1.1rem">회원 ${D.members.length}명</h1>
   <div class="tw"><table class="plan"><thead><tr><th>이름</th><th>전화(가운데)</th><th>이전 참여</th><th>상태</th><th>비밀번호</th><th>삭제</th></tr></thead><tbody>
   ${D.members.map(m=>`<tr><td>${esc(m.name)}${m.must_change?' <span class="pill none">첫 로그인 전</span>':''}</td><td>${esc(m.phone_mid)}</td><td><input class="mini-in" type="number" min="0" value="${m.base_count}" data-base="${m.id}" aria-label="${esc(m.name)} 이전 참여 횟수"></td><td><button class="btn ghost sm" data-act="toggleactive" data-id="${m.id}">${m.active?'활동 중':'쉬는 중'}</button></td><td><span class="row" style="flex-wrap:nowrap"><input class="mini-in" inputmode="numeric" maxlength="4" placeholder="뒤4자리" data-rp="${m.id}" aria-label="${esc(m.name)} 새 비밀번호(전화번호 뒤 4자리)"><button class="btn ghost sm" data-act="resetpw" data-id="${m.id}">초기화</button></span></td><td><button class="btn ghost sm" style="color:var(--danger)" data-act="delmember" data-id="${m.id}">삭제</button></td></tr>`).join('')||'<tr><td colspan="6" class="muted">아직 등록된 회원이 없어요</td></tr>'}
   </tbody></table></div></section></div>`;
}
function freshForm(m){
  const cl=o=>Object.fromEntries(STROKES.map(s=>[s,[...((o&&o[s])||[])]]));
  if(m)return{id:m.id,ym:m.ym,concept:m.concept,sk:cl(m.skeys||{'자유형':m.keys}),sst:'자유형',dry_sets:m.dry_sets,rounds:m.rounds,reps:m.reps};
  const d=new Date(Date.now()+9*36e5);d.setUTCMonth(d.getUTCMonth()+1);
  const last=D.months.length?D.months[D.months.length-1]:null;
  return{id:null,ym:d.toISOString().slice(0,7),concept:'',sk:cl(last&&(last.skeys||{'자유형':last.keys})),sst:'자유형',dry_sets:2,rounds:6,reps:6};
}
async function staffMonths(){
  const f=S.st.form;
  const cur=monthById(S.st.month)||D.months[D.months.length-1];
  let sect='';
  if(cur){
    if(!D.assign||D.assign.monthId!==cur.id)await loadAssign(cur.id);
    if(!D.members.length)await loadMembers();
    const sess=D.sessions.filter(s=>s.month_id===cur.id).sort((a,b)=>a.date<b.date?-1:1),A=D.assign;
    sect=`<section class="card"><div class="row" style="justify-content:space-between"><h1 style="font-size:1.1rem;margin:0">${cur.ym.replace('-','년 ').replace(/ 0/,' ')}월 · ${esc(cur.concept)}</h1>
      <div class="row"><label for="mon2" style="margin:0">달 선택</label><select id="mon2" class="mini-in" style="width:auto;text-align:left" data-sel="month2">${D.months.slice().reverse().map(m=>`<option value="${m.id}" ${m.id===cur.id?'selected':''}>${m.ym}</option>`).join('')}</select><button class="btn ghost sm" data-act="editmonth">이 달 고치기</button></div></div></section>
     <section class="card"><p class="sh3">수업 날짜</p><div class="dates">${sess.map(s=>`<span class="dchip">${fmt(s.date)} (${wd(s.date)}) <button class="linkbtn" style="padding:0 0 0 6px" data-act="delses" data-sid="${s.id}" aria-label="${fmt(s.date)} 수업 삭제">삭제</button></span>`).join('')||'<span class="muted">수업 날짜가 없어요</span>'}</div>
      <div class="row"><label for="nd" style="margin:0">날짜 추가</label><input id="nd" type="date" value="${cur.ym}-01"><button class="btn sm" data-act="addses">추가</button></div></section>
     <section class="card"><p class="sh3">회원별 참여 날짜, 영법, 시리즈</p><div class="tw"><table class="plan"><thead><tr><th>회원</th>${sess.map(s=>`<th>${fmt(s.date)}</th>`).join('')}<th>횟수</th><th>영법</th><th>시리즈</th></tr></thead><tbody>
      ${D.members.filter(m=>m.active).map(m=>{const c=A.mm[m.id]||{stroke:'자유형',pair:'A'};const n=sess.filter(s=>A.sm.has(s.id+'|'+m.id)).length;return `<tr><td>${esc(m.name)} <small class="muted">${esc(m.phone_mid)}</small></td>${sess.map(s=>`<td><input type="checkbox" data-plan="${s.id}|${m.id}" ${A.sm.has(s.id+'|'+m.id)?'checked':''} aria-label="${esc(m.name)} ${fmt(s.date)} 참여"></td>`).join('')}<td>${n}회</td>
        <td><select data-mmf="stroke" data-mid="${m.id}">${STROKES.map(x=>`<option ${x===c.stroke?'selected':''}>${x}</option>`).join('')}</select></td>
        <td><select data-mmf="pair" data-mid="${m.id}">${Object.keys(PAIR_LABEL).map(k=>`<option value="${k}" ${k===c.pair?'selected':''}>${PAIR_LABEL[k]}</option>`).join('')}</select></td></tr>`;}).join('')||'<tr><td colspan="9" class="muted">활동 중인 회원이 없어요</td></tr>'}
      </tbody></table></div></section>`;
  }
  const form=f?`<section class="card"><h1 style="font-size:1.1rem">${f.id?'달 고치기':'새 달 만들기'}</h1><div class="stack">
    <div class="fgrid"><div><label for="f-ym">월</label><input id="f-ym" type="month" data-mf="ym" value="${esc(f.ym)}" ${f.id?'disabled':''}></div>
    <div><label for="f-concept">컨셉</label><input id="f-concept" class="txt" list="concepts" data-mf="concept" value="${esc(f.concept)}" placeholder="예: 하체 킥 스트렝스"><datalist id="concepts">${CONCEPTS.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div></div>
    <div><p class="sh3">지상운동 종목 (영법별로 정해요 · 칸마다 하나씩)</p>
      <div class="rng" role="group" aria-label="영법">${STROKES.map(s=>`<button type="button" data-act="mfstroke" data-s="${s}" class="${f.sst===s?'on':''}">${s}${f.sk[s].filter(Boolean).length?'':' (비어 있음)'}</button>`).join('')}</div>
      ${f.sst!=='자유형'?`<div style="margin:6px 0"><button type="button" class="btn ghost sm" data-act="mfcopy">자유형과 똑같이 채우기</button></div>`:''}
      <div class="fgrid" style="margin-top:8px">${[0,1,2,3,4].map(i=>`<div><label for="f-ex${i}">${f.sst} ${i+1}번째</label><select id="f-ex${i}" class="txt" data-mfk="${i}"><option value="">선택 안 함</option>${D.exList.map(e=>`<option value="${e.key}" ${f.sk[f.sst][i]===e.key?'selected':''}>${esc(e.cat)} · ${esc(e.name)}</option>`).join('')}</select></div>`).join('')}</div></div>
    <div class="fgrid"><div><label for="f-ds">지상운동 세트 수</label><input id="f-ds" class="txt" type="number" min="1" max="5" data-mf="dry_sets" value="${f.dry_sets}"></div>
    <div><label for="f-ro">라운드 수 (EN★·SP★)</label><input id="f-ro" class="txt" type="number" min="1" max="12" data-mf="rounds" value="${f.rounds}"></div>
    <div><label for="f-re">REP 수 (EN2·SP2)</label><input id="f-re" class="txt" type="number" min="1" max="12" data-mf="reps" value="${f.reps}"></div></div>
    <div class="row"><button class="btn" data-act="savemonth">${f.id?'저장':'달 만들기'}</button><button class="btn ghost" data-act="cancelmonth">취소</button></div></div></section>`:'';
  return `<div class="sect">${f?form:`<div class="row"><button class="btn" data-act="newmonth">새 달 만들기</button></div>`}${sect||(f?'':'<div class="empty">아직 만들어진 달이 없어요.</div>')}</div>`;
}
function staffExercises(){
  return `<div class="sect"><section class="card"><p class="sh3">종목별 레벨 목표 개수 (세트당)와 다음 레벨 안내 기준</p><div class="tw"><table class="plan"><thead><tr><th>종목</th><th>Lv1</th><th>Lv2</th><th>Lv3</th><th>Lv4</th><th>Lv5</th><th>안내 %</th></tr></thead><tbody>
   ${D.exList.map(e=>`<tr><td>${esc(e.cat)} · ${esc(e.name)}</td>${[1,2,3,4,5].map(l=>`<td><input class="mini-in" type="number" min="1" data-ex="${e.key}" data-lv="${l}" value="${e.targets[l]}" aria-label="${esc(e.name)} Lv${l} 목표"></td>`).join('')}<td><input class="mini-in" type="number" min="100" max="300" data-exp="${e.key}" value="${e.promo_pct}" aria-label="${esc(e.name)} 안내 기준"></td></tr>`).join('')}</tbody></table></div></section>
   <section class="card"><p class="sh3">레벨별 준비물 (종류를 고르고 내용을 적어요. 예: 무게 · 0kg / 밴드 · 노랑)</p><div class="tw"><table class="plan"><thead><tr><th>종목</th>${[1,2,3,4,5].map(l=>`<th>Lv${l}</th>`).join('')}</tr></thead><tbody>
   ${D.exList.map(e=>`<tr><td>${esc(exLabel(e))}</td>${[1,2,3,4,5].map(l=>{const x=(e.level_desc&&e.level_desc[l])||{};return `<td><select class="mini-in" style="width:5.2rem;text-align:left" data-ldt="${e.key}" data-lv="${l}" aria-label="${esc(e.name)} Lv${l} 준비물 종류"><option value="">—</option>${D.gear.concat(x.t&&!D.gear.includes(x.t)?[x.t]:[]).map(g=>`<option ${g===x.t?'selected':''}>${esc(g)}</option>`).join('')}</select><input class="mini-in" style="width:5.2rem;text-align:left" type="text" maxlength="20" data-ldv="${e.key}" data-lv="${l}" value="${esc(x.v||'')}" placeholder="0kg" aria-label="${esc(e.name)} Lv${l} 준비물 내용"></td>`;}).join('')}</tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:10px;flex-wrap:wrap"><span class="muted">준비물 종류:</span>${D.gear.map(g=>`<span class="chip">${esc(g)} <button type="button" class="chipx" data-act="delgear" data-g="${esc(g)}" aria-label="${esc(g)} 종류 삭제">×</button></span>`).join('')}<input id="ng" class="mini-in" style="width:8rem;text-align:left" maxlength="10" placeholder="새 종류 (예: 박스)"><button class="btn sm" data-act="addgear">추가</button></div></section>
   <section class="card"><h1 style="font-size:1.1rem">종목 추가</h1><div class="stack"><div class="fgrid"><div><label for="ne-cat">구분 (예: CORE)</label><input id="ne-cat" class="txt"></div><div><label for="ne-name">이름 (예: ABS)</label><input id="ne-name" class="txt"></div></div>
   <div class="row">${[1,2,3,4,5].map(l=>`<div><label for="ne-${l}">Lv${l} 목표</label><input id="ne-${l}" class="mini-in" type="number" min="1" value="12"></div>`).join('')}</div>
   <div class="row"><button class="btn" data-act="addex">종목 추가</button></div></div></section></div>`;
}

/* ---------- 이벤트 ---------- */
const H={
  async pick(t){S.pending={id:t.dataset.id,name:t.dataset.name,mid:t.dataset.mid};S.popup=false;renderPw();},
  back(){renderLogin();},
  stafflogin(){renderStaffLogin();},
  closepop(){S.popup=false;renderPw();},
  async logout(){D.teachers=null;if(typeof PH!=='undefined')PH.reset();if(typeof VID!=='undefined')VID.reset();if(typeof STR!=='undefined')STR.stop();if(typeof FB!=='undefined')FB.stop();if(typeof BDG!=='undefined'){BDG.st.rows=null;BDG.st.loading=false;BDG.st.all=false;}await sb.auth.signOut();Object.keys(D.mem).forEach(k=>delete D.mem[k]);D.roster=null;D.assign=null;S.me=null;S.sid=null;S.open={};S.swSel=null;S.swView=null;S.prev=false;S.st.msg='';renderLogin();},
  date(t){S.sid=t.dataset.sid;S.swView=null;renderMember();},
  locked(t){toast(fmt(t.dataset.d)+' 수업은 그날 0시에 열려요.');},
  prev(){S.prev=!S.prev;renderMember();},
  jump(){
    const v=$('#jump').value;if(!v){toast('날짜를 골라 주세요.',true);return;}
    const s=mySessions().find(x=>x.date===v);
    if(!s){toast('그 날짜에는 내 수업이 없어요.',true);return;}
    if(s.date>S.today){toast(fmt(v)+' 수업은 그날 0시에 열려요.');return;}
    S.prev=true;S.sid=s.id;S.swView=null;renderMember();
  },
  tab(t){S.tab=t.dataset.tab;S.swView=null;if(S.view==='member')renderMember();else renderForm();},
  stroke(t){S.swView=t.dataset.s;F.view=S.swView;S.swSel=null;S.swProg=null;renderForm();},
  swsel(t){S.swSel=t.dataset.s;F.root.querySelector('#swselbox').innerHTML=swSelInner();drawChart();},
  swprog(t){S.swProg=t.dataset.p;F.root.querySelector('#swselbox').innerHTML=swSelInner();drawChart();},
  lv(t){const k=t.dataset.k,d=F.draft.dry[k];d.lv=+t.dataset.lv;t.parentElement.querySelectorAll('.lvbtn').forEach(b=>{const on=+b.dataset.lv===d.lv;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});updateDry(k);},
  step(t){const k=t.dataset.k,i=+t.dataset.i,d=F.draft.dry[k],v=Math.max(0,(valid(d.sets[i])?+d.sets[i]:0)+ +t.dataset.d);d.sets[i]=String(v);F.root.querySelector(`input[data-kind="dry"][data-k="${k}"][data-i="${i}"]`).value=v;updateDry(k);},
  save(){return saveForm();},
  hist(t){const k=t.dataset.k;S.open[k]=!S.open[k];t.setAttribute('aria-expanded',!!S.open[k]);F.root.querySelector(`[data-hp="${k}"]`).hidden=!S.open[k];if(S.open[k])drawDryChart(k);},
  range(t){S.range=t.dataset.r;$$('[data-act="range"]').forEach(b=>b.classList.toggle('on',b.dataset.r===S.range));if(!F)return;if(S.tab==='swim')drawChart();else F.keys.forEach(k=>{if(S.open[k])drawDryChart(k);});},
  /* 선생님 */
  sttab(t){S.st.tab=t.dataset.t;S.st.msg='';S.st.form=null;return renderStaff();},
  gorec(t){const s=sessById(t.dataset.sid);S.st.month=s.month_id;S.st.sid=s.id;S.st.mid=t.dataset.mid;S.st.tab='class';S.swView=null;return renderStaff();},
  stses(t){S.st.sid=t.dataset.sid;S.swView=null;return renderStaff();},
  stmem(t){S.st.mid=t.dataset.id;S.swView=null;return renderStaff();},
  async addmembers(){
    const lines=$('#bulk').value.split('\n').map(l=>l.trim()).filter(Boolean);
    if(!lines.length){toast('등록할 회원을 적어 주세요.',true);return;}
    const rows=lines.map(l=>{const p=l.split(/[,\t]/).map(x=>x.trim());return{name:p[0],phone:p[1]||'',base:p[2]?+p[2]:0};});
    const bad=rows.find(r=>!r.name||r.phone.replace(/\D/g,'').length<10);
    if(bad){toast(`"${bad.name||'(이름 없음)'}" 줄의 전화번호를 확인해 주세요.`,true);return;}
    const dup=rows.filter(r=>D.members.some(m=>m.name===r.name&&m.phone_mid===r.phone.replace(/\D/g,'').slice(3,-4)));
    if(dup.length){toast(`이미 등록된 회원이 있어요: ${dup.map(d=>d.name).join(', ')}`,true);return;}
    await q(sb.rpc('admin_add_members',{rows}));
    await loadMembers();S.st.msg=`${rows.length}명을 등록했어요. 첫 비밀번호는 전화번호 뒤 4자리예요.`;toast('등록했어요');await renderStaff();
  },
  async toggleactive(t){const m=D.members.find(x=>x.id===t.dataset.id);await q(sb.rpc('admin_set_active',{mid:m.id,on_off:!m.active}));m.active=!m.active;toast(m.active?'활동 중으로 바꿨어요':'쉬는 중으로 바꿨어요');await renderStaff();},
  async savecmt(){
    const mid=S.st.mid,sid=S.st.sid,body=$('#cmt-t').value.trim(),mem=D.mem[mid];
    if(body)await q(sb.from('session_comments').upsert({member_id:mid,session_id:sid,body,author:S.me.id},{onConflict:'member_id,session_id'}));
    else await q(sb.from('session_comments').delete().eq('member_id',mid).eq('session_id',sid));
    mem.cmt=mem.cmt||{};if(body)mem.cmt[sid]=body;else delete mem.cmt[sid];
    const pv=$('#pv');if(pv)pv.innerHTML=pvHtml(mem,sid);
    toast(body?'코멘트를 저장했어요':'코멘트를 지웠어요');
  },
  addprep(t){const m=D.moves.find(x=>x.id===t.dataset.id);
    if(m)S.st.prep.items.push({k:m.kind,name:m.name,amount:m.amount,url:m.video_url||''});
    else{const sm=STR.mv(t.dataset.id);if(!sm)return;S.st.prep.items.push({k:'stretch',id:sm.id,name:sm.name,amount:'',url:sm.url||''});}$('#prep').innerHTML=prepHtml(null,null,true);},
  delprep(t){S.st.prep.items.splice(+t.dataset.i,1);$('#prep').innerHTML=prepHtml(null,null,true);},
  async saveprep(){
    const {mid,sid,items}=S.st.prep,mem=D.mem[mid];
    if(items.length)await q(sb.from('session_preps').upsert({member_id:mid,session_id:sid,items,author:S.me.id},{onConflict:'member_id,session_id'}));
    else await q(sb.from('session_preps').delete().eq('member_id',mid).eq('session_id',sid));
    mem.prep=mem.prep||{};if(items.length)mem.prep[sid]=JSON.parse(JSON.stringify(items));else delete mem.prep[sid];
    $('#pv').innerHTML=pvHtml(mem,sid);toast('SELF PREP을 저장했어요');
  },
  async addmove(){
    const kind=$('#nm-k').value,name=$('#nm-n').value.trim(),amount=$('#nm-a').value.trim(),url=$('#nm-u').value.trim();
    if(!name){toast('동작 이름을 적어 주세요.',true);return;}
    if(url&&!safeUrl(url)){toast('영상 링크는 http로 시작해야 해요.',true);return;}
    await q(sb.from('prep_moves').insert({kind,name,amount,video_url:url,sort:D.moves.length+1}));
    D.moves=await q(sb.from('prep_moves').select('*').order('sort'));toast('동작을 추가했어요');await renderStaff();
  },
  async delmove(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='삭제?';return;}
    await q(sb.from('prep_moves').delete().eq('id',t.dataset.id));D.moves=D.moves.filter(x=>x.id!==t.dataset.id);toast('삭제했어요');await renderStaff();
  },
  async repshow(t){
    const me=t.dataset.who==='me',profile=me?S.me:D.members.find(x=>x.id===S.st.mid),sid=me?S.sid:S.st.sid,mem=D.mem[profile.id];
    const box=$('#rep');box.innerHTML='<div class="muted small" style="padding:8px">이미지를 만드는 중…</div>';
    const c=await window.BUreport.render(reportData(profile,mem,sid)),url=c.toDataURL('image/png'),ses=sessById(sid);
    box.innerHTML=`<section class="card" style="margin-bottom:12px"><img class="repimg" src="${url}" alt="${esc(profile.name)} 님 ${fmt(ses.date)} 수업 리포트"><div class="row" style="margin-top:10px"><a class="btn sm" href="${url}" download="BUILDUP_${esc(profile.name)}_${ses.date}.png">PNG로 저장</a><span class="muted small">폰에서는 이미지를 길게 눌러 저장할 수도 있어요</span></div></section>`;
  },
  setpair(t){F.pair=t.dataset.p;F.pairChanged=true;F.draft.swim=swimDraft(F.mem,F.sid,F.month,F.pair);renderForm();},
  rmex(t){
    const k=t.dataset.k;if(!k||F.base.includes(k))return;
    const saved=F.mem.dry[F.sid]&&F.mem.dry[F.sid][k];
    if(saved&&!confirm('이 종목의 저장된 기록도 삭제돼요. 삭제할까요?'))return;
    F.keys=F.keys.filter(x=>x!==k);delete F.draft.dry[k];(F.removed=F.removed||new Set()).add(k);renderForm();
    toast(saved?'삭제했어요. 저장을 눌러야 기록에서 지워져요':'삭제했어요');
  },
  async dstroke(t){
    const st=t.dataset.s;if(!st||st===F.cfg.stroke)return;
    try{
      const extras=F.keys.filter(k=>!F.base.includes(k));
      await saveMM(F.profile.id,F.month.id,{stroke:st});
      F.cfg=cfgOf(F.mem,F.month.id);F.base=keysFor(F.month,st);
      F.keys=[...F.base,...extras.filter(k=>!F.base.includes(k))];
      F.keys.forEach(k=>{if(!F.draft.dry[k]){const p=prevDry(F.mem,k,F.ses.date);F.draft.dry[k]={lv:p?p.rec.level:1,sets:Array.from({length:F.month.dry_sets},()=>'')};}});
      renderForm();toast(st+'로 바꿨어요');
    }catch(e){console.error(e);toast(niceErr(e),true);}
  },
  addexrow(){
    const k=($('#addex-k')||{}).value;if(!k||F.keys.includes(k))return;
    const p=prevDry(F.mem,k,F.ses.date);F.keys.push(k);if(F.removed)F.removed.delete(k);
    F.draft.dry[k]={lv:p?p.rec.level:1,sets:Array.from({length:F.month.dry_sets},()=>'')};renderForm();
  },
  mfstroke(t){S.st.form.sst=t.dataset.s;return renderStaff();},
  mfcopy(){const f=S.st.form;f.sk[f.sst]=[...f.sk['자유형']];return renderStaff();},
  async addteacher(){
    const name=$('#tn').value.trim(),lid=$('#tl').value.trim().toLowerCase(),pw=$('#tp').value;
    if(!name){toast('이름을 적어 주세요.',true);return;}
    if(!/^[a-z0-9][a-z0-9._-]{2,19}$/.test(lid)){toast('아이디는 영어 소문자·숫자·점·밑줄·하이픈 3~20자로 적어 주세요.',true);return;}
    if(pw.length<6){toast('임시 비밀번호는 6자 이상으로 적어 주세요.',true);return;}
    await q(sb.rpc('admin_add_teacher',{login:lid,tname:name,pw}));D.teachers=null;
    S.st.msg=`${name} 선생님을 추가했어요. 아이디 ${lid} / 임시 비밀번호 ${pw} — 선생님께 전해 주세요.`;toast('추가했어요');await renderStaff();
  },
  async resettp(t){
    const id=t.dataset.id,v=($(`[data-tp="${id}"]`).value||'');
    if(v.length<6){toast('새 임시 비밀번호를 6자 이상으로 적어 주세요.',true);return;}
    await q(sb.rpc('admin_reset_teacher_password',{tid:id,pw:v}));const m=D.teachers.find(x=>x.id===id);
    D.teachers=null;S.st.msg=`${m.name} 선생님 비밀번호를 초기화했어요. 임시 비밀번호: ${v} (다음 로그인 때 새로 정해요)`;toast('초기화했어요');await renderStaff();
  },
  async acttp(t){
    const id=t.dataset.id,on=t.dataset.on==='1';await q(sb.rpc('admin_set_teacher_active',{tid:id,on_off:on}));
    D.teachers=null;S.st.msg=on?'다시 쓸 수 있게 했어요.':'사용을 중지했어요. 이 선생님은 로그인해도 아무것도 할 수 없어요.';toast(on?'다시 사용':'사용 중지');await renderStaff();
  },
  async deltp(t){
    const id=t.dataset.id,m=D.teachers.find(x=>x.id===id);
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제? 남긴 메모·사진은 그대로예요';t.style.fontWeight='700';return;}
    await q(sb.rpc('admin_delete_teacher',{tid:id}));D.teachers=null;S.st.msg=`${m.name} 선생님을 삭제했어요. 남긴 메모와 사진은 그대로 있어요.`;toast('삭제했어요');await renderStaff();
  },
  async delmember(t){
    const id=t.dataset.id,m=D.members.find(x=>x.id===id);
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제? 모든 기록도 지워져요';t.style.fontWeight='700';return;}
    await q(sb.rpc('admin_delete_member',{mid:id}));
    D.members=D.members.filter(x=>x.id!==id);delete D.mem[id];D.roster=null;D.assign=null;
    S.st.msg=`${m.name} 님을 삭제했어요.`;toast('삭제했어요');await renderStaff();
  },
  async resetpw(t){
    const id=t.dataset.id,v=$(`[data-rp="${id}"]`).value.trim();
    if(!/^\d{4}$/.test(v)){toast('그 회원 전화번호의 뒤 4자리를 숫자로 넣어 주세요.',true);return;}
    await q(sb.rpc('admin_reset_password',{mid:id,last4:v}));
    const m=D.members.find(x=>x.id===id);m.must_change=true;S.st.msg=`${m.name} 님 비밀번호를 초기화했어요. 다음 로그인 때 새로 정하게 돼요.`;toast('초기화했어요');await renderStaff();
  },
  newmonth(){S.st.form=freshForm(null);return renderStaff();},
  editmonth(){S.st.form=freshForm(monthById(S.st.month));return renderStaff();},
  cancelmonth(){S.st.form=null;return renderStaff();},
  async savemonth(){
    const f=S.st.form,sk=Object.fromEntries(STROKES.map(s=>[s,f.sk[s].filter(Boolean)]));
    if(!/^\d{4}-\d{2}$/.test(f.ym)){toast('월을 골라 주세요.',true);return;}
    if(!f.concept.trim()){toast('컨셉을 적어 주세요.',true);return;}
    const dupS=STROKES.find(s=>new Set(sk[s]).size!==sk[s].length);
    if(dupS){toast(`${dupS}에 같은 종목이 두 번 들어갔어요.`,true);return;}
    if(!D.hasStroke&&STROKES.some(s=>s!=='자유형'&&sk[s].join()!==sk['자유형'].join())){toast('영법별로 다르게 정하려면 SQL 16번을 먼저 실행해 주세요.',true);return;}
    if(!f.id&&D.months.some(m=>m.ym===f.ym)){toast('이미 만들어진 달이에요. "이 달 고치기"를 써 주세요.',true);return;}
    const row={concept:f.concept.trim(),dry_sets:clamp(f.dry_sets,1,5),rounds:clamp(f.rounds,1,12),reps:clamp(f.reps,1,12)};
    let id=f.id;
    if(id)await q(sb.from('months').update(row).eq('id',id));
    else{const r=await q(sb.from('months').insert({ym:f.ym,...row}).select().single());id=r.id;}
    await q(sb.from('month_exercises').delete().eq('month_id',id));
    const mrows=[];
    if(D.hasStroke)STROKES.forEach(s=>sk[s].forEach((k,i)=>mrows.push({month_id:id,stroke:s,slot:i+1,exercise_key:k})));
    else sk['자유형'].forEach((k,i)=>mrows.push({month_id:id,slot:i+1,exercise_key:k}));
    if(mrows.length)await q(sb.from('month_exercises').insert(mrows));
    await loadBase();S.st.month=id;S.st.form=null;D.assign=null;toast('저장했어요');await renderStaff();
  },
  async addses(){
    const v=$('#nd').value,m=monthById(S.st.month);
    if(!v){toast('날짜를 골라 주세요.',true);return;}
    if(D.sessions.some(s=>s.date===v)){toast('이미 있는 날짜예요.',true);return;}
    await q(sb.from('sessions').insert({month_id:m.id,date:v}));await loadBase();D.assign=null;toast(fmt(v)+' 수업을 추가했어요');await renderStaff();
  },
  async addgear(){
    const v=$('#ng').value.trim();if(!v){toast('종류 이름을 적어 주세요.',true);return;}
    if(D.gear.includes(v)){toast('이미 있는 종류예요.',true);return;}
    await q(sb.from('gear_types').insert({name:v,sort:D.gear.length+1}));D.gear.push(v);toast('추가했어요');await renderStaff();
  },
  async delgear(t){
    const g=t.dataset.g;
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='삭제?';return;}
    await q(sb.from('gear_types').delete().eq('name',g));D.gear=D.gear.filter(x=>x!==g);toast('삭제했어요');await renderStaff();
  },
  async delses(t){
    const s=sessById(t.dataset.sid);
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제? 기록도 함께 지워져요';t.style.color='var(--danger)';return;}
    await q(sb.from('sessions').delete().eq('id',s.id));await loadBase();D.assign=null;D.roster=null;Object.keys(D.mem).forEach(k=>delete D.mem[k]);toast('삭제했어요');await renderStaff();
  }
};
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');if(!t)return;
  const a=t.dataset.act;
  if(['stroke','lv','step','save','hist','swsel'].includes(a)&&!(F&&F.root.contains(t)))return;
  if(H[a])guard(()=>H[a](t));
  else if(typeof STRH!=='undefined'&&STRH[a])guard(()=>STRH[a](t));
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='q'){updateResults(t.value);return;}
  if(t.dataset.pa!==undefined&&S.st.prep){S.st.prep.items[+t.dataset.pa].amount=t.value;return;}
  if(F&&t.classList.contains('f-in')){
    if(t.dataset.kind==='dry'){F.draft.dry[t.dataset.k].sets[+t.dataset.i]=t.value;updateDry(t.dataset.k);}
    else{F.draft.swim[t.dataset.n][+t.dataset.i]=t.value;updateSwim(t.dataset.n);}
    return;
  }
  const f=S.st.form;
  if(f&&t.dataset.mf){f[t.dataset.mf]=t.value;}
});
document.addEventListener('change',e=>{
  const t=e.target;
  guard(async()=>{
    const f=S.st.form;
    if(t.dataset.pm){
      const m=D.moves.find(x=>x.id===t.dataset.pm),fld=t.dataset.f,v=t.value.trim();
      if(fld==='video_url'&&v&&!safeUrl(v)){toast('영상 링크는 http로 시작해야 해요.',true);t.value=m.video_url;return;}
      if(fld==='name'&&!v){toast('이름은 비울 수 없어요.',true);t.value=m.name;return;}
      await q(sb.from('prep_moves').update({[fld]:v}).eq('id',m.id));m[fld]=v;toast('저장했어요');return;}
    if(f&&t.dataset.mf){f[t.dataset.mf]=t.value;return;}
    if(f&&t.dataset.mfk!==undefined){f.sk[f.sst][+t.dataset.mfk]=t.value;return;}
    if(t.dataset.sel==='recmem'){S.st.rm=t.value;await renderStaff();}
    else if(t.dataset.sel==='month'){S.st.month=t.value;S.st.sid=null;S.st.mid=null;D.roster=null;await renderStaff();}
    else if(t.dataset.sel==='month2'){S.st.month=t.value;D.assign=null;await renderStaff();}
    else if(t.dataset.sel==='stroke'||t.dataset.sel==='pair'){
      await saveMM(S.st.mid,S.st.month,{[t.dataset.sel]:t.value});toast('저장했어요');await renderStaff();}
    else if(t.dataset.mmf){await saveMM(t.dataset.mid,S.st.month,{[t.dataset.mmf]:t.value});toast('저장했어요');}
    else if(t.dataset.pb){
      const mem=D.mem[S.st.mid],cfg=cfgOf(mem,S.st.month),cur=mem.pb[cfg.stroke]||{pb:'',target:''},row={member_id:S.st.mid,stroke:cfg.stroke,pb:cur.pb||'',target:cur.target||'',cycle:cur.cycle||''};
      row[t.dataset.pb]=t.value.trim();await q(sb.from('member_pb').upsert(row,{onConflict:'member_id,stroke'}));mem.pb[cfg.stroke]=row;toast('저장했어요');await renderStaff();}
    else if(t.dataset.stg){
      const mem=D.mem[S.st.mid],cfg=cfgOf(mem,S.st.month),tg={...(cfg.series_targets||{})};
      if(t.value.trim()==='')delete tg[t.dataset.stg];else tg[t.dataset.stg]=+t.value;
      await saveMM(S.st.mid,S.st.month,{series_targets:tg});toast('저장했어요');await renderStaff();}
    else if(t.dataset.plan){
      const[sid,mid]=t.dataset.plan.split('|');
      if(t.checked)await q(sb.from('session_members').insert({session_id:sid,member_id:mid}));
      else await q(sb.from('session_members').delete().eq('session_id',sid).eq('member_id',mid));
      D.assign=null;delete D.mem[mid];D.roster=null;await renderStaff();}
    else if(t.dataset.base){
      const id=t.dataset.base,v=clamp(t.value,0,999);
      await q(sb.from('profiles').update({base_count:v}).eq('id',id));D.members.find(m=>m.id===id).base_count=v;toast('저장했어요');}
    else if(t.dataset.ex){
      const e=D.ex[t.dataset.ex],tg={...e.targets};tg[t.dataset.lv]=clamp(t.value,1,999);
      await q(sb.from('exercises').update({targets:tg}).eq('key',e.key));e.targets=tg;toast('저장했어요');}
    else if(t.dataset.ldt!==undefined||t.dataset.ldv!==undefined){
      const key=t.dataset.ldt??t.dataset.ldv,e=D.ex[key],ld={...(e.level_desc||{})},cur={...(ld[t.dataset.lv]||{})};
      if(t.dataset.ldt!==undefined)cur.t=t.value;else cur.v=t.value.trim();
      if(!cur.t&&!cur.v)delete ld[t.dataset.lv];else ld[t.dataset.lv]=cur;
      await q(sb.from('exercises').update({level_desc:ld}).eq('key',key));e.level_desc=ld;toast('저장했어요');}
    else if(t.dataset.exp){
      const e=D.ex[t.dataset.exp],v=clamp(t.value,100,300);
      await q(sb.from('exercises').update({promo_pct:v}).eq('key',e.key));e.promo_pct=v;toast('저장했어요');}
  });
});
async function saveMM(mid,monthId,patch){
  if(!D.mem[mid])await loadMem(mid);
  const cur=D.assign&&D.assign.monthId===monthId&&D.assign.mm[mid]?D.assign.mm[mid]:(D.mem[mid]?cfgOf(D.mem[mid],monthId):{stroke:'자유형',pair:'A',series_targets:{}});
  const row={member_id:mid,month_id:monthId,stroke:cur.stroke||'자유형',pair:cur.pair||'A',series_targets:cur.series_targets||{},...patch};
  await q(sb.from('member_month').upsert(row,{onConflict:'member_id,month_id'}));
  if(D.mem[mid])D.mem[mid].mm[monthId]=row;
  if(D.assign&&D.assign.monthId===monthId)D.assign.mm[mid]=row;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act="addex"]');if(!t)return;
  guard(async()=>{
    const cat=$('#ne-cat').value.trim(),name=$('#ne-name').value.trim();
    if(!cat||!name){toast('구분과 이름을 적어 주세요.',true);return;}
    let key=slug(name),n=1;while(D.ex[key]){key=slug(name)+(++n);}
    const targets={};[1,2,3,4,5].forEach(l=>targets[l]=clamp($('#ne-'+l).value,1,999));
    await q(sb.from('exercises').insert({key,cat,name,targets,sort:D.exList.length+1}));
    await loadBase();toast('종목을 추가했어요');await renderStaff();
  });
});
document.addEventListener('submit',e=>{
  const f=e.target.closest('[data-form]');if(!f)return;e.preventDefault();
  guard(async()=>{
    const msg=$('#msg'),btn=$('button[type=submit]',f);btn.disabled=true;
    try{
      if(f.dataset.form==='login'){
        const pin=$('#pw').value.trim(),p=S.pending;
        if(!/^\d{4,6}$/.test(pin)){msg.textContent='숫자 4~6자리로 입력해 주세요.';return;}
        const{error}=await sb.auth.signInWithPassword({email:memberEmail(p.id),password:pwOf(pin)});
        if(error){
          S.fails[p.id]=(S.fails[p.id]||0)+1;
          if(S.fails[p.id]>=5){S.popup=true;renderPw();return;}
          msg.textContent=`비밀번호가 맞지 않아요 (${S.fails[p.id]}/5)`;$('#pw').select();return;
        }
        S.fails[p.id]=0;await routeAfterLogin();
      }else if(f.dataset.form==='staff'){
        const{error}=await sb.auth.signInWithPassword({email:staffEmail($('#em').value),password:$('#spw').value});
        if(error){msg.textContent='아이디나 비밀번호가 맞지 않아요.';return;}
        await routeAfterLogin();
      }else{
        const staff=S.me&&S.me.role!=='member',a=staff?$('#np').value:$('#np').value.trim(),b=staff?$('#np2').value:$('#np2').value.trim();
        if(staff){if(a.length<6){msg.textContent='6자 이상으로 정해 주세요.';return;}}
        else if(!/^\d{4,6}$/.test(a)){msg.textContent='숫자 4~6자리로 정해 주세요.';return;}
        if(a!==b){msg.textContent='두 번 입력한 비밀번호가 달라요.';return;}
        const{error}=await sb.auth.updateUser({password:staff?a:pwOf(a)});
        if(error){msg.textContent='비밀번호를 바꾸지 못했어요. '+niceErr(error);return;}
        await q(sb.rpc('clear_must_change'));S.me.must_change=false;toast('비밀번호를 바꿨어요');await routeAfterLogin();
      }
    }finally{if(btn.isConnected)btn.disabled=false;}
  });
});
let rz;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!F)return;if(S.tab==='swim')drawChart();else F.keys.forEach(k=>{if(S.open[k])drawDryChart(k);});},150);});

/* ---------- 시작 ---------- */
(async()=>{
  renderLoading();
  try{
    const{data:{session}}=await sb.auth.getSession();
    if(session)await routeAfterLogin();else renderLogin();
  }catch(e){console.error(e);renderLogin();}
})();

document.addEventListener('change',e=>{
  const t=e.target;if(!t.dataset||t.dataset.istroke===undefined||!F)return;
  F.istroke=t.value;F.view=t.value;S.swView=t.value;S.swSel=null;S.swProg=null;renderForm();
});
