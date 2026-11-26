/* BUILD UP 스트레칭: 카테고리 > 부위 > 동작, 이번 주/달 추천, 앱 안 연속 재생 (app.js 다음에 불러와요) */
const STR={
  cats:[],parts:[],moves:[],feat:{week:[],month:[]},
  st:{src:'week',cat:null,part:null,stroke:'자유형',phase:'all',sel:null,play:null,open:null},
  AUTO:7,MAX:10,
  weekKey(){const d=new Date(S.today+'T00:00:00Z'),dow=(d.getUTCDay()+6)%7;return addDays(S.today,-dow);},
  monthKey(){return S.today.slice(0,7);},
  async load(){
   try{
    const wk=STR.weekKey(),mk=STR.monthKey();
    const[c,p,m,f]=await Promise.all([q(sb.from('stretch_cats').select('*').order('sort')),q(sb.from('stretch_parts').select('*').order('sort')),
      q(sb.from('stretch_moves').select('*').order('sort')),q(sb.from('stretch_featured').select('*').in('period',[wk,mk]))]);
    STR.cats=c;STR.parts=p;STR.moves=m;
    const get=(sc,pe)=>(f.find(x=>x.scope===sc&&x.period===pe)||{ids:[]}).ids||[];
    STR.feat={week:get('week',wk),month:get('month',mk)};
   }catch(e){console.warn('스트레칭 불러오기 실패',e);STR.cats=[];STR.parts=[];STR.moves=[];STR.feat={week:[],month:[]};}
  },
  mv(id){return STR.moves.find(m=>m.id===id);},
  partName(id){const p=STR.parts.find(x=>x.id===id);return p?p.name:null;},
  phaseLabel(p){return p==='pre'?'수업 전':p==='post'?'수업 후':'전·후';},
  ytId(u){
    const m=String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/);return m?m[1]:null;
  },
  mineInfo(){
    const mem=D.mem[S.me.id]||{prep:{}};let best=null;
    for(const sid in (mem.prep||{})){const x=sessById(sid);if(!x||x.date>S.today)continue;
      const ids=(mem.prep[sid]||[]).filter(i=>i.k==='stretch').map(i=>i.id);if(ids.length&&(!best||x.date>best.date))best={date:x.date,ids};}
    return best;
  },
  cands(){
    const st=STR.st,mv=STR.moves,byIds=ids=>ids.map(STR.mv).filter(Boolean);let list;
    if(st.src==='week')list=byIds(STR.feat.week);
    else if(st.src==='month')list=byIds(STR.feat.month);
    else if(st.src==='mine'){const i=STR.mineInfo();list=i?byIds(i.ids):[];}
    else{
      if(st.src==='cat'){const pids=new Set(STR.parts.filter(p=>p.cat_id===st.cat).map(p=>p.id));list=mv.filter(m=>(m.part_ids||[]).some(x=>pids.has(x)));}
      else if(st.src==='part')list=mv.filter(m=>(m.part_ids||[]).includes(st.part));
      else list=mv.filter(m=>(m.strokes||[]).includes(st.stroke)).concat(mv.filter(m=>!(m.strokes||[]).length));
      const rk={pre:0,both:1,post:2};list=list.slice().sort((a,b)=>(st.phase==='all'?rk[a.phase]-rk[b.phase]:0)||a.sort-b.sort);
    }
    if(st.phase!=='all')list=list.filter(m=>m.phase==='both'||m.phase===st.phase);
    return list;
  },
  reset(){STR.st.sel=STR.cands().slice(0,STR.AUTO).map(m=>m.id);},
  queue(){const s=new Set(STR.st.sel||[]);return STR.cands().filter(m=>s.has(m.id));},

  /* ---------- 회원 화면 ---------- */
  memberHtml(){
    const st=STR.st;if(st.play)return STR.playerHtml();
    if(!st.sel)STR.reset();
    const pill=(act,key,val,label,cur)=>`<button type="button" class="${cur===val?'on':''}" data-act="${act}" data-v="${esc(val)}">${esc(label)}</button>`;
    const srcs=[['week','이번 주 추천'],['month','이번 달 추천'],['mine','선생님 추천'],['cat','카테고리'],['part','부위'],['stroke','영법']];
    let sub='';
    if(st.src==='cat'){if(!st.cat&&STR.cats[0])st.cat=STR.cats[0].id;sub=`<div class="rng">${STR.cats.map(c=>pill('strcat','',c.id,c.name,st.cat)).join('')}</div>`;}
    if(st.src==='part'){
      if(!st.part&&STR.parts[0])st.part=STR.parts[0].id;
      sub=STR.cats.map(c=>{const ps=STR.parts.filter(p=>p.cat_id===c.id);return ps.length?`<div class="muted small" style="margin:4px 0 2px">${esc(c.name)}</div><div class="rng">${ps.map(p=>pill('strpart','',p.id,p.name,st.part)).join('')}</div>`:'';}).join('');
    }
    if(st.src==='stroke')sub=`<div class="rng">${STROKES.map(s=>pill('strstroke','',s,s,st.stroke)).join('')}</div>`;
    const list=STR.cands(),sel=new Set(st.sel),q=STR.queue(),tot=q.reduce((a,m)=>a+(m.sec||60),0);
    let note='';
    if(st.src==='mine'){const i=STR.mineInfo();note=i?`<p class="muted small" style="margin:0 0 8px">${fmt(i.date)} 수업에서 선생님이 추천한 스트레칭이에요</p>`:'<p class="muted small">아직 선생님이 추천한 스트레칭이 없어요.</p>';}
    if(st.src==='week')note=`<p class="muted small" style="margin:0 0 8px">${fmt(STR.weekKey())} 주 선생님 추천${STR.feat.week.length?'':' · 아직 없어요'}</p>`;
    if(st.src==='month')note=`<p class="muted small" style="margin:0 0 8px">${+STR.monthKey().slice(5)}월 선생님 추천${STR.feat.month.length?'':' · 아직 없어요'}</p>`;
    const rows=list.map(m=>{
      const parts=(m.part_ids||[]).map(STR.partName).filter(Boolean).join(' · ');
      return `<label class="srow3"><input type="checkbox" data-act="strtog" data-id="${m.id}" ${sel.has(m.id)?'checked':''}><span class="sn">${esc(m.name)}</span><span class="muted small">${STR.phaseLabel(m.phase)} · ${m.sec}초${parts?' · '+esc(parts):''}</span></label>`;}).join('');
    return `<section class="card"><div class="rng" role="group" aria-label="스트레칭 고르는 방법">${srcs.map(([k,l])=>pill('strsrc','',k,l,st.src)).join('')}</div>${sub}
      <div class="rng" role="group" aria-label="수업 전후">${[['all','전체'],['pre','수업 전'],['post','수업 후']].map(([k,l])=>pill('strphase','',k,l,st.phase)).join('')}</div>${note}
      ${rows?`<div class="slist">${rows}</div>`:'<div class="empty">조건에 맞는 스트레칭이 아직 없어요</div>'}
      <div class="row" style="margin-top:12px;justify-content:space-between"><span class="muted small">선택 ${q.length}/${STR.MAX}개 · 약 ${Math.max(1,Math.round(tot/60))}분 (처음엔 ${STR.AUTO}개가 자동으로 골라져요)</span>
      <button class="btn" data-act="strstart" ${q.length?'':'disabled'}>스트레칭 시작</button></div></section>`;
  },
  playerHtml(){
    const pl=STR.st.play;
    if(pl.done)return `<section class="card" style="text-align:center"><h2 style="margin:6px 0">수고하셨어요! 🙌</h2><p class="muted">${pl.q.length}개 스트레칭을 마쳤어요.</p><div class="row" style="justify-content:center"><button class="btn" data-act="strend">처음으로</button></div></section>`;
    const m=pl.q[pl.i],id=STR.ytId(m.url),next=pl.q[pl.i+1];
    const vid=id?`<iframe class="stv" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&rel=0&playsinline=1&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${esc(m.name)}"></iframe>`
      :`<div class="stv none">${m.url&&/^https?:\/\//i.test(m.url)?`<a class="btn sm" href="${esc(m.url)}" target="_blank" rel="noopener">영상 열기</a>`:'<span class="muted">영상이 아직 없어요</span>'}</div>`;
    return `<section class="card player"><div class="muted small">${pl.i+1} / ${pl.q.length} · ${STR.phaseLabel(m.phase)}</div><h2 style="margin:4px 0 10px">${esc(m.name)}</h2>${vid}
      <div class="clock"><span id="stc">${STR.fmtT(pl.paused?pl.remaining:Math.max(0,pl.deadline-Date.now()))}</span></div><div class="pbar"><i id="stp"></i></div>
      <div class="row" style="justify-content:center;gap:10px;margin-top:10px"><button class="btn ghost" data-act="strprev" aria-label="이전">⏮</button><button class="btn" data-act="strpause">${pl.paused?'▶ 계속':'⏸ 일시정지'}</button><button class="btn ghost" data-act="strnext" aria-label="다음">⏭</button></div>
      ${id?`<p class="small" style="text-align:center;margin:10px 0 0"><a class="muted" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">영상이 안 나오면 유튜브에서 보기</a></p>`:''}
      <p class="muted small" style="margin:12px 0 0">${next?'다음: '+esc(next.name):'마지막 스트레칭이에요'}</p>
      <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="strend">그만하기</button></div></section>`;
  },
  fmtT(ms){const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');},
  beep(){try{const a=STR.ac||(STR.ac=new (window.AudioContext||window.webkitAudioContext)()),o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.18);}catch(e){}try{navigator.vibrate&&navigator.vibrate(120);}catch(e){}},
  rerender(){const el=$('#str');if(el)el.innerHTML=STR.memberHtml();},
  startTimer(){
    clearInterval(STR.tm);const pl=STR.st.play;if(!pl||pl.done)return;
    STR.tm=setInterval(()=>{
      if(!STR.st.play||pl.paused)return;
      const left=pl.deadline-Date.now(),c=$('#stc'),b=$('#stp');
      if(c)c.textContent=STR.fmtT(Math.max(0,left));
      if(b)b.style.width=Math.min(100,100-left/ (pl.total||1)*100)+'%';
      if(left<=0)STR.go(pl.i+1,true);
    },250);
  },
  go(i,beep){
    const pl=STR.st.play;if(!pl)return;if(beep)STR.beep();
    if(i<0)i=0;
    if(i>=pl.q.length){pl.done=true;clearInterval(STR.tm);STR.rerender();return;}
    pl.i=i;pl.total=(pl.q[i].sec||60)*1000;pl.deadline=Date.now()+pl.total;pl.paused=false;pl.remaining=pl.total;
    STR.rerender();STR.startTimer();
  },
  stop(){clearInterval(STR.tm);STR.st.play=null;},

  /* ---------- 선생님 화면 ---------- */
  staffHtml(){
    const st=STR.st,partOpts=sel=>STR.cats.map(c=>{const ps=STR.parts.filter(p=>p.cat_id===c.id);return ps.length?`<div class="muted small" style="margin-top:4px">${esc(c.name)}</div><div class="tagrow">${ps.map(p=>`<label class="tg"><input type="checkbox" ${sel(p.id)} data-p="${p.id}"> ${esc(p.name)}</label>`).join('')}</div>`:'';}).join('');
    const catsHtml=STR.cats.map(c=>`<div class="catbox"><div class="row"><b>${esc(c.name)}</b><button type="button" class="chipx" data-act="sxdelcat" data-id="${c.id}" aria-label="${esc(c.name)} 카테고리 삭제">삭제</button></div>
      <div class="row" style="flex-wrap:wrap;gap:6px">${STR.parts.filter(p=>p.cat_id===c.id).map(p=>`<span class="chip">${esc(p.name)} <button type="button" class="chipx" data-act="sxdelpart" data-id="${p.id}" aria-label="${esc(p.name)} 부위 삭제">×</button></span>`).join('')}
      <input class="mini-in" style="width:7.5rem;text-align:left" maxlength="12" placeholder="새 부위" data-sxnp="${c.id}"><button class="btn ghost sm" data-act="sxaddpart" data-id="${c.id}">추가</button></div></div>`).join('');
    const movesHtml=STR.moves.map(m=>{
      const open=st.open===m.id,tags=(m.part_ids||[]).map(STR.partName).filter(Boolean).join(' · ')||'부위 없음',sts=(m.strokes||[]).length?m.strokes.join('·'):'모든 영법';
      return `<div class="mvrow"><div class="row" style="flex-wrap:wrap;gap:6px"><input class="mini-in" style="width:12rem;text-align:left" data-sxm="${m.id}" data-f="name" value="${esc(m.name)}" aria-label="이름">
        <select class="mini-in" style="width:5.5rem;text-align:left" data-sxm="${m.id}" data-f="phase" aria-label="수업 전후">${[['pre','수업 전'],['post','수업 후'],['both','전·후']].map(([k,l])=>`<option value="${k}" ${m.phase===k?'selected':''}>${l}</option>`).join('')}</select>
        <input class="mini-in" style="width:4rem" type="number" min="5" max="600" data-sxm="${m.id}" data-f="sec" value="${m.sec}" aria-label="시간(초)"><span class="muted small">초</span>
        <input class="mini-in" style="width:13rem;text-align:left" data-sxm="${m.id}" data-f="url" value="${esc(m.url)}" placeholder="https://youtu.be/..." aria-label="영상 링크">
        <button class="btn ghost sm" data-act="sxopen" data-id="${m.id}">${open?'태그 닫기':'태그'}</button><button class="btn ghost sm" style="color:var(--danger)" data-act="sxdelmove" data-id="${m.id}">삭제</button></div>
        <div class="muted small" style="margin:2px 0 0">${esc(tags)} · ${esc(sts)}</div>
        ${open?`<div class="tagbox"><div class="muted small">부위</div>${partOpts(id=>(m.part_ids||[]).includes(id)?'checked':'').replace(/data-p="([^"]+)"/g,`data-sxt="part" data-id="${m.id}" data-v="$1"`)}<div class="muted small" style="margin-top:6px">영법 (아무것도 안 고르면 모든 영법)</div><div class="tagrow">${STROKES.map(s=>`<label class="tg"><input type="checkbox" ${(m.strokes||[]).includes(s)?'checked':''} data-sxt="stroke" data-id="${m.id}" data-v="${s}"> ${s}</label>`).join('')}</div></div>`:''}</div>`;}).join('');
    const feat=(scope,title)=>{const ids=STR.feat[scope];return `<section class="card"><h1 style="font-size:1.05rem">${title}</h1><p class="muted small" style="margin:0 0 8px">누르는 순서대로 회원 화면에 나와요. 누를 때마다 바로 저장돼요.</p>
      <div class="pchips">${STR.moves.map(m=>{const n=ids.indexOf(m.id);return `<button type="button" class="chip pc ${n>=0?'gold':''}" data-act="sxfeat" data-scope="${scope}" data-id="${m.id}">${n>=0?(n+1)+'. ':'+ '}${esc(m.name)}</button>`;}).join('')||'<span class="muted small">아래에서 스트레칭을 먼저 등록해 주세요</span>'}</div></section>`;};
    return `<div class="sect">${feat('week',`이번 주 추천 (${fmt(STR.weekKey())} 시작)`)}${feat('month',`이번 달 추천 (${+STR.monthKey().slice(5)}월)`)}
      <section class="card"><h1 style="font-size:1.05rem">카테고리와 부위</h1><p class="muted small" style="margin:0 0 8px">카테고리 안에 부위를 만들어요. 스트레칭에 부위를 달면 카테고리는 자동으로 따라가요.</p>${catsHtml}
        <div class="row" style="margin-top:10px"><input id="sx-nc" class="mini-in" style="width:10rem;text-align:left" maxlength="12" placeholder="새 카테고리"><button class="btn sm" data-act="sxaddcat">카테고리 추가</button></div></section>
      <section class="card"><h1 style="font-size:1.05rem">스트레칭 등록</h1>
        <div class="fgrid"><div><label for="sx-n">이름</label><input id="sx-n" class="txt" maxlength="60"></div><div><label for="sx-u">영상 링크 (유튜브)</label><input id="sx-u" class="txt" placeholder="https://youtu.be/..."></div></div>
        <div class="fgrid"><div><label for="sx-ph">수업 전/후</label><select id="sx-ph" class="txt"><option value="both">전·후 둘 다</option><option value="pre">수업 전</option><option value="post">수업 후</option></select></div><div><label for="sx-s">시간(초)</label><input id="sx-s" class="txt" type="number" min="5" max="600" value="60"></div></div>
        <div class="muted small" style="margin-top:8px">부위</div>${partOpts(()=>'').replace(/data-p="([^"]+)"/g,'data-sxnewp="$1"')}
        <div class="muted small" style="margin-top:8px">영법 (아무것도 안 고르면 모든 영법)</div><div class="tagrow">${STROKES.map(s=>`<label class="tg"><input type="checkbox" data-sxnews="${s}"> ${s}</label>`).join('')}</div>
        <div class="row" style="margin-top:10px"><button class="btn" data-act="sxaddmove">스트레칭 추가</button></div></section>
      <section class="card"><h1 style="font-size:1.05rem">등록된 스트레칭 ${STR.moves.length}개</h1>${movesHtml||'<div class="empty">아직 없어요</div>'}</section></div>`;
  }
};
const STRH={
  strsrc(t){const st=STR.st;st.src=t.dataset.v;if(st.src==='cat'&&!st.cat&&STR.cats[0])st.cat=STR.cats[0].id;if(st.src==='part'&&!st.part&&STR.parts[0])st.part=STR.parts[0].id;STR.reset();STR.rerender();},
  strcat(t){STR.st.cat=t.dataset.v;STR.reset();STR.rerender();},
  strpart(t){STR.st.part=t.dataset.v;STR.reset();STR.rerender();},
  strstroke(t){STR.st.stroke=t.dataset.v;STR.reset();STR.rerender();},
  strphase(t){STR.st.phase=t.dataset.v;STR.reset();STR.rerender();},
  strtog(t){
    const id=t.dataset.id,sel=STR.st.sel||(STR.st.sel=[]),i=sel.indexOf(id);
    if(i>=0)sel.splice(i,1);else{if(sel.length>=STR.MAX){t.checked=false;toast(`스트레칭은 최대 ${STR.MAX}개까지 고를 수 있어요.`,true);return;}sel.push(id);}
    STR.rerender();
  },
  strstart(){const q=STR.queue();if(!q.length)return;STR.st.play={q,i:0,done:false};STR.go(0,false);},
  strpause(){const pl=STR.st.play;if(!pl)return;if(pl.paused){pl.deadline=Date.now()+pl.remaining;pl.paused=false;}else{pl.remaining=Math.max(0,pl.deadline-Date.now());pl.paused=true;}STR.rerender();},
  strnext(){const pl=STR.st.play;if(pl)STR.go(pl.i+1,false);},
  strprev(){const pl=STR.st.play;if(pl)STR.go(pl.i-1,false);},
  strend(){STR.stop();STR.rerender();},
  /* 선생님 */
  async sxaddcat(){const n=$('#sx-nc').value.trim();if(!n){toast('카테고리 이름을 적어 주세요.',true);return;}
    if(STR.cats.some(c=>c.name===n)){toast('이미 있는 카테고리예요.',true);return;}
    await q(sb.from('stretch_cats').insert({name:n,sort:STR.cats.length+1}));await STR.load();toast('추가했어요');await renderStaff();},
  async sxdelcat(t){if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='부위도 함께 삭제? 한 번 더';return;}
    await q(sb.from('stretch_cats').delete().eq('id',t.dataset.id));await STR.load();toast('삭제했어요');await renderStaff();},
  async sxaddpart(t){const el=$(`[data-sxnp="${t.dataset.id}"]`),n=el.value.trim();if(!n){toast('부위 이름을 적어 주세요.',true);return;}
    if(STR.parts.some(p=>p.cat_id===t.dataset.id&&p.name===n)){toast('이미 있는 부위예요.',true);return;}
    await q(sb.from('stretch_parts').insert({cat_id:t.dataset.id,name:n,sort:STR.parts.length+1}));await STR.load();toast('추가했어요');await renderStaff();},
  async sxdelpart(t){if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='삭제?';return;}
    await q(sb.from('stretch_parts').delete().eq('id',t.dataset.id));await STR.load();toast('삭제했어요');await renderStaff();},
  async sxaddmove(){
    const name=$('#sx-n').value.trim(),url=$('#sx-u').value.trim(),phase=$('#sx-ph').value,sec=Math.min(600,Math.max(5,+$('#sx-s').value||60));
    if(!name){toast('이름을 적어 주세요.',true);return;}
    if(url&&!/^https?:\/\//i.test(url)){toast('영상 링크는 http로 시작해야 해요.',true);return;}
    const part_ids=$$('[data-sxnewp]').filter(x=>x.checked).map(x=>x.dataset.sxnewp),strokes=$$('[data-sxnews]').filter(x=>x.checked).map(x=>x.dataset.sxnews);
    await q(sb.from('stretch_moves').insert({name,url,phase,sec,part_ids,strokes,sort:STR.moves.length+1}));await STR.load();toast('스트레칭을 추가했어요');await renderStaff();},
  sxopen(t){STR.st.open=STR.st.open===t.dataset.id?null:t.dataset.id;return renderStaff();},
  async sxdelmove(t){if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='삭제?';return;}
    await q(sb.from('stretch_moves').delete().eq('id',t.dataset.id));await STR.load();toast('삭제했어요');await renderStaff();},
  async sxfeat(t){
    const sc=t.dataset.scope,ids=STR.feat[sc].slice(),i=ids.indexOf(t.dataset.id);if(i>=0)ids.splice(i,1);else ids.push(t.dataset.id);
    const period=sc==='week'?STR.weekKey():STR.monthKey();
    await q(sb.from('stretch_featured').upsert({scope:sc,period,ids,author:S.me.id},{onConflict:'scope,period'}));STR.feat[sc]=ids;toast('저장했어요');await renderStaff();}
};
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.sxm!==undefined){
    guard(async()=>{
      const m=STR.mv(t.dataset.sxm),f=t.dataset.f;let v=t.value.trim();
      if(f==='name'&&!v){toast('이름은 비울 수 없어요.',true);t.value=m.name;return;}
      if(f==='url'&&v&&!/^https?:\/\//i.test(v)){toast('영상 링크는 http로 시작해야 해요.',true);t.value=m.url;return;}
      if(f==='sec')v=Math.min(600,Math.max(5,+v||60));
      await q(sb.from('stretch_moves').update({[f]:v}).eq('id',m.id));m[f]=v;toast('저장했어요');});
  }else if(t.dataset.sxt){
    guard(async()=>{
      const m=STR.mv(t.dataset.id),key=t.dataset.sxt==='part'?'part_ids':'strokes',cur=new Set(m[key]||[]);
      if(t.checked)cur.add(t.dataset.v);else cur.delete(t.dataset.v);
      const arr=[...cur];await q(sb.from('stretch_moves').update({[key]:arr}).eq('id',m.id));m[key]=arr;toast('저장했어요');await renderStaff();});
  }else if(t.matches&&t.matches('[data-act="strtog"]')){/* 클릭 핸들러가 처리 */}
});
