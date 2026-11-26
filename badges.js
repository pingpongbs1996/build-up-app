/* BUILD UP 배지 + 랭킹 (app.js, stretch.js 다음에 불러와요) */
const BDG={
  TYPES:{pb:'PB 갱신',goal:'PB 페이스',goald:'지상 목표',lvup:'레벨 업',best:'최고 평균',streak:'연속 성장',mile:'수업 마일스톤'},
  MILES:[10,25,50,100],
  st:{period:'month',kind:'join',stroke:'자유형',only:false,rows:null,loading:false,all:false,err:''},
  num(v){const n=parseFloat(String(v==null?'':v).replace(/[^0-9.]/g,''));return isNaN(n)?null:n;},
  av(sets){const v=(sets||[]).filter(x=>x!=null&&x!==''&&+x>0).map(Number);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null;},
  pbf(v){const n=BDG.num(v);if(n==null)return String(v||'');const[a,b]=n.toFixed(2).split('.');return a+'"'+b;},
  /* 한 회원의 모든 배지 (최신순) */
  compute(profile,mem){
    const out=[],add=(date,type,label,sid)=>out.push({date,type,label,sid:sid||null});
    const recIds=[...new Set([...Object.keys(mem.dry||{}),...Object.keys(mem.swim||{})])].map(sessById).filter(Boolean).sort((a,b)=>a.date<b.date?-1:1);
    const dateToSid=d=>{const s=recIds.find(x=>x.date>=d);return s&&(new Date(s.date)-new Date(d))<=14*864e5?s.id:null;};
    // PB 갱신
    const by={};(mem.pblog||[]).forEach(r=>(by[r.stroke]=by[r.stroke]||[]).push(r));
    for(const st in by){let prev=null;by[st].sort((a,b)=>a.set_on<b.set_on?-1:1).forEach(r=>{const v=BDG.num(r.pb);
      if(prev!=null&&v!=null&&v<prev)add(r.set_on,'pb',`${st} PB 갱신 ${BDG.pbf(r.pb)}`,dateToSid(r.set_on));if(v!=null)prev=v;});}
    // 수영: 최고 평균 갱신, 연속 성장, PB 페이스
    const groups={};
    recIds.forEach(s=>{const sw=mem.swim[s.id]||{};for(const n in sw){const r=sw[n],a=BDG.av(r.sets);if(a==null)continue;
      const key=r.stroke+'|'+n+'|'+(n.includes('★')?s.month_id:'');(groups[key]=groups[key]||[]).push({s,a,n,stroke:r.stroke});}});
    for(const key in groups){let min=null,prev=null,run=0;groups[key].forEach(p=>{
      if(min!=null&&p.a<min)add(p.s.date,'best',`${p.stroke} ${p.n} 최고 평균 갱신 ${p.a.toFixed(1)}`,p.s.id);
      if(prev!=null&&p.a<prev){run++;if(run===3){add(p.s.date,'streak',`${p.stroke} ${p.n} 3회 연속 성장`,p.s.id);run=0;}}else run=0;
      min=min==null?p.a:Math.min(min,p.a);prev=p.a;
      if(!p.n.includes('★')){const tg=BDG.num((mem.pb[p.stroke]||{}).target);
        if(tg!=null&&p.a<Math.floor(tg)+1)add(p.s.date,'goal',`${p.stroke} ${p.n} 평균 ${p.a.toFixed(2)} · 목표 페이스 ${tg}`,p.s.id);}
    });}
    // 지상운동: 레벨 업, 목표 달성
    const lastLv={};
    recIds.forEach(s=>{const dr=mem.dry[s.id]||{};let g=0;
      for(const k in dr){const r=dr[k],e=D.ex[k];if(!e)continue;
        if(lastLv[k]!=null&&r.level>lastLv[k])add(s.date,'lvup',`${exLabel(e)} Lv.${lastLv[k]}→${r.level}`,s.id);
        lastLv[k]=r.level;
        const v=(r.sets||[]).filter(x=>x!=null);if(v.length&&v.every(x=>+x>=e.targets[r.level]))g++;}
      if(g)add(s.date,'goald',`지상운동 목표 달성 ${g}종목`,s.id);});
    // 수업 마일스톤
    recIds.forEach((s,i)=>{const n=(profile.base_count||0)+i+1;if(BDG.MILES.includes(n))add(s.date,'mile',`${n}번째 수업`,s.id);});
    return out.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
  },
  chipsFor(profile,mem,sid){
    const l=BDG.compute(profile,mem).filter(b=>b.sid===sid);
    return l.length?`<section class="card badges"><div class="muted small" style="margin-bottom:6px">이 수업에서 받은 배지</div><div class="bchips">${l.map(b=>`<span class="bdg ${b.type}">${esc(b.label)}</span>`).join('')}</div></section>`:'';
  },
  /* ---------- 랭킹 ---------- */
  async load(){
    const st=BDG.st;st.loading=true;st.err='';
    try{st.rows=await q(sb.rpc('rank_board',{p_period:st.period,p_kind:st.kind,p_stroke:st.kind==='swim'?st.stroke:null}));}
    catch(e){console.error(e);st.rows=[];st.err='랭킹을 불러오지 못했어요. 새 SQL(11번)을 실행했는지 확인해 주세요.';}
    st.loading=false;
  },
  ranked(rows){
    const s=rows.slice().sort((a,b)=>b.score-a.score||b.score2-a.score2||(a.name<b.name?-1:1));
    return s.map(r=>({...r,rank:1+s.filter(o=>o.score>r.score||(o.score===r.score&&o.score2>r.score2)).length}));
  },
  unit(){const k=BDG.st.kind;return k==='join'?'회':k==='dry'?'회 레벨 업':'회 갱신';},
  ctrlHtml(){
    const st=BDG.st,pill=(act,v,l,cur)=>`<button type="button" class="${cur===v?'on':''}" data-act="${act}" data-v="${v}">${l}</button>`;
    return `<div class="rng" role="group" aria-label="기간">${pill('bdgperiod','month','이번 달',st.period)}${pill('bdgperiod','all','전체',st.period)}</div>
      <div class="rng" role="group" aria-label="랭킹 종류">${pill('bdgkind','join','참여 횟수',st.kind)}${pill('bdgkind','dry','지상운동 성장',st.kind)}${pill('bdgkind','swim','수영 성장',st.kind)}</div>
      ${st.kind==='swim'?`<div class="rng" role="group" aria-label="영법">${STROKES.map(s=>pill('bdgstroke',s,s,st.stroke)).join('')}</div>`:''}
      <p class="muted small" style="margin:0 0 8px">${st.kind==='join'?'수업에 참여한 횟수예요.':st.kind==='dry'?'지상운동 레벨이 올라간 횟수예요. 같으면 목표를 채운 횟수가 많은 순이에요.':'내 최고 평균 페이스를 새로 깬 횟수예요 (EN★는 같은 프로그램 안에서 비교해요). 같으면 PB 페이스 달성 횟수가 많은 순이에요.'}</p>`;
  },
  rowHtml(r,staff){
    return `<div class="rkrow ${r.is_me?'me':''}"><span class="rk">${r.rank}</span><span class="nm">${esc(r.name)}${r.is_me?' <span class="muted small">(나)</span>':''}${staff&&!r.is_public?' <span class="pill none">비공개</span>':''}</span><span class="sc"><b>${r.score}</b><span class="muted small"> ${BDG.unit()}${r.score2?` · 보조 ${r.score2}`:''}</span></span></div>`;
  },
  memberHtml(){
    const st=BDG.st,p=S.me,mem=D.mem[p.id],list=BDG.compute(p,mem);
    const counts=Object.entries(BDG.TYPES).map(([k,l])=>{const n=list.filter(b=>b.type===k).length;return n?`<span class="bdg ${k}">${l} ${n}</span>`:'';}).join('');
    const shown=st.all?list:list.slice(0,12);
    let board;
    if(st.loading||!st.rows)board='<div class="empty">불러오는 중…</div>';
    else if(st.err)board=`<div class="empty">${esc(st.err)}</div>`;
    else{
      const pub=BDG.ranked(st.rows.filter(r=>r.is_public)).filter(r=>r.score>0),top=pub.slice(0,10),me=st.rows.find(r=>r.is_me);
      let mine='';
      if(me&&p.rank_public){const mr=pub.find(r=>r.is_me);if(mr&&!top.some(r=>r.is_me))mine=`<div class="muted small" style="margin:10px 0 4px">내 순위</div>${BDG.rowHtml(mr)}`;
        else if(!mr)mine=`<div class="muted small" style="margin-top:10px">내 점수 <b>${me.score}${BDG.unit()}</b> · 아직 순위에 오르지 못했어요</div>`;}
      else if(me)mine=`<div class="muted small" style="margin-top:10px">내 점수 <b>${me.score}${BDG.unit()}</b> · 위 스위치를 켜면 순위에 내 이름이 나와요</div>`;
      board=(top.length?top.map(r=>BDG.rowHtml(r)).join(''):'<div class="empty">아직 순위가 없어요</div>')+mine;
    }
    return `<section class="card"><h2 style="margin:0 0 8px;font-size:1.05rem">내 배지</h2>
      ${counts?`<div class="bchips" style="margin-bottom:10px">${counts}</div>`:'<p class="muted small">아직 받은 배지가 없어요. 수업 기록이 쌓이면 자동으로 생겨요.</p>'}
      ${shown.map(b=>`<div class="pitem"><span><span class="bdg ${b.type}">${BDG.TYPES[b.type]}</span> ${esc(b.label)}</span><span class="muted small">${fmt(b.date)}</span></div>`).join('')}
      ${list.length>12?`<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="bdgall">${st.all?'접기':'전체 보기 ('+list.length+')'}</button></div>`:''}</section>
      <section class="card"><h2 style="margin:0 0 8px;font-size:1.05rem">랭킹 TOP 10</h2>
      <label class="switch"><input type="checkbox" data-act="bdgpub" ${p.rank_public?'checked':''}> <span>랭킹에 내 이름 공개 <span class="muted small">(켠 회원끼리만 순위가 보여요)</span></span></label>
      ${BDG.ctrlHtml()}${board}</section>`;
  },
  staffHtml(){
    const st=BDG.st;let board;
    if(st.loading||!st.rows)board='<div class="empty">불러오는 중…</div>';
    else if(st.err)board=`<div class="empty">${esc(st.err)}</div>`;
    else{const rows=BDG.ranked(st.only?st.rows.filter(r=>r.is_public):st.rows);board=rows.map(r=>BDG.rowHtml(r,true)).join('')||'<div class="empty">회원이 없어요</div>';}
    const nPub=st.rows?st.rows.filter(r=>r.is_public).length:0;
    return `<div class="sect"><section class="card"><h1 style="font-size:1.1rem">랭킹</h1>
      <p class="muted small" style="margin:0 0 8px">전체 회원(비공개 포함)의 순위예요. "공개한 회원만"을 누르면 회원들이 보는 것과 같은 기준으로 다시 순위를 매겨요${st.rows?` (현재 공개 ${nPub}명)`:''}.</p>
      ${BDG.ctrlHtml()}<div class="rng"><button type="button" class="${st.only?'on':''}" data-act="bdgonly">${st.only?'공개한 회원만 보는 중':'공개한 회원만 보기'}</button></div>${board}</section></div>`;
  },
  refresh(){const el=$('#rk');if(el)el.innerHTML=BDG.memberHtml();const sf=$('#rks');if(sf)sf.innerHTML=BDG.staffHtml();},
  async reload(){BDG.st.rows=null;BDG.refresh();await BDG.load();BDG.refresh();}
};
Object.assign(STRH,{
  bdgperiod(t){BDG.st.period=t.dataset.v;return BDG.reload();},
  bdgkind(t){BDG.st.kind=t.dataset.v;return BDG.reload();},
  bdgstroke(t){BDG.st.stroke=t.dataset.v;return BDG.reload();},
  bdgonly(){BDG.st.only=!BDG.st.only;BDG.refresh();},
  bdgall(){BDG.st.all=!BDG.st.all;BDG.refresh();},
  async bdgpub(t){
    const on=t.checked;await q(sb.rpc('set_rank_public',{on_off:on}));S.me.rank_public=on;toast(on?'랭킹에 이름을 공개했어요':'랭킹에서 이름을 숨겼어요');await BDG.reload();
  }
});
