/* BUILD UP 2단계 피드백: 선생님 공유 메모(실시간) + 코멘트 임시저장/확정 (badges.js 다음에 불러와요) */
const FB={
  tags:[],tagsLoaded:false,lines:[],draft:null,key:null,ch:null,poll:null,stale:false,showTags:false,sig:'',saveT:{},
  mid(){return S.st.mid;},sid(){return S.st.sid;},
  async loadTags(){
    try{FB.tags=(await q(sb.from('feedback_tags').select('*').order('sort'))).map(t=>t.name);FB.tagsLoaded=true;}
    catch(e){console.warn('태그 불러오기 실패',e);FB.tags=[];}
  },
  async fetch(){
    const mid=FB.mid(),sid=FB.sid();
    const[l,d]=await Promise.all([q(sb.from('feedback_lines').select('*').eq('member_id',mid).eq('session_id',sid).order('created_at')),
      q(sb.from('comment_drafts').select('*').eq('member_id',mid).eq('session_id',sid).maybeSingle())]);
    FB.lines=l||[];FB.draft=d||null;
  },
  signature(){return JSON.stringify([FB.lines.map(l=>[l.id,l.stroke,l.tags,l.note,l.updated_at]),FB.draft&&FB.draft.body,FB.draft&&FB.draft.updated_at]);},
  editing(){const a=document.activeElement;return !!(a&&(a.closest('#fbn')||a.id==='cmt-t')&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)&&a.type!=='checkbox');},
  /* 선생님 "수업" 화면에서 회원/날짜가 정해질 때마다 호출 */
  async mount(){
    const mid=FB.mid(),sid=FB.sid();
    if(!mid||!sid||!$('#fbn')){FB.stop();return;}
    const key=mid+'|'+sid;
    if(!FB.tagsLoaded)await FB.loadTags();
    try{await FB.fetch();}catch(e){console.warn(e);FB.lines=[];FB.draft=null;const el=$('#fbn');if(el)el.innerHTML='<div class="empty">공유 메모를 불러오지 못했어요. 새 SQL(12번)을 실행했는지 확인해 주세요.</div>';return;}
    FB.key=key;FB.sig=FB.signature();FB.render();FB.subscribe();FB.startPoll();
  },
  stop(){FB.unsub();clearInterval(FB.poll);FB.poll=null;FB.key=null;},
  unsub(){if(FB.ch){try{sb.removeChannel(FB.ch);}catch(e){}FB.ch=null;}},
  subscribe(){
    FB.unsub();if(typeof sb.channel!=='function')return;
    try{
      const f='member_id=eq.'+FB.mid(),on=()=>FB.refresh();
      FB.ch=sb.channel('fb-'+FB.mid()+'-'+Date.now())
        .on('postgres_changes',{event:'*',schema:'public',table:'feedback_lines',filter:f},on)
        .on('postgres_changes',{event:'*',schema:'public',table:'comment_drafts',filter:f},on).subscribe();
    }catch(e){console.warn('실시간 연결 실패 (자동 새로고침으로 대신해요)',e);}
  },
  startPoll(){
    clearInterval(FB.poll);
    FB.poll=setInterval(()=>{
      if(S.view!=='staff'||S.st.tab!=='class'||FB.key!==FB.mid()+'|'+FB.sid()){FB.stop();return;}
      FB.refresh();
    },6000);
  },
  async refresh(){
    if(FB.key!==FB.mid()+'|'+FB.sid())return;
    try{await FB.fetch();}catch(e){return;}
    const sg=FB.signature();if(sg===FB.sig)return;
    if(FB.editing()){FB.stale=true;return;}
    FB.sig=sg;FB.render();
  },
  /* ---------- 화면 ---------- */
  fmtT(iso){if(!iso)return '';const d=new Date(iso);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;},
  linesHtml(){
    const rows=FB.lines.map(l=>`<div class="fbl" data-lid="${l.id}">
      <div class="row" style="justify-content:space-between;gap:8px"><select class="mini-in" style="width:6rem;text-align:left" data-fbf="stroke" data-id="${l.id}" aria-label="영법">${STROKES.map(s=>`<option ${s===l.stroke?'selected':''}>${s}</option>`).join('')}</select>
        <span class="muted small">${esc(l.by_name||'')} ${FB.fmtT(l.updated_at)}</span><button type="button" class="chipx" data-act="fbdelline" data-id="${l.id}" aria-label="이 줄 삭제">삭제</button></div>
      <div class="tagrow" style="margin:6px 0">${FB.tags.map(t=>`<label class="tg"><input type="checkbox" data-fbtag="${esc(t)}" data-id="${l.id}" ${(l.tags||[]).includes(t)?'checked':''}> ${esc(t)}</label>`).join('')||'<span class="muted small">태그가 없어요. 아래 "태그 관리"에서 추가해 주세요</span>'}</div>
      <textarea class="txt" rows="2" maxlength="800" data-fbf="note" data-id="${l.id}" placeholder="이 영법에서 눈에 띈 문제점과 메모">${esc(l.note||'')}</textarea></div>`).join('');
    const tm=FB.showTags?`<div class="tagbox" style="margin-top:8px"><div class="row" style="flex-wrap:wrap;gap:6px">${FB.tags.map(t=>`<span class="chip">${esc(t)} <button type="button" class="chipx" data-act="fbdeltag" data-v="${esc(t)}" aria-label="${esc(t)} 태그 삭제">×</button></span>`).join('')}
      <input id="fb-nt" class="mini-in" style="width:8rem;text-align:left" maxlength="16" placeholder="새 태그"><button class="btn ghost sm" data-act="fbaddtag">추가</button></div></div>`:'';
    return `<label style="margin-top:0"><b>선생님 메모</b> <span class="muted small">총괄·담당 선생님이 함께 보고 고쳐요 · 회원에게는 절대 안 보여요</span></label>
      ${rows||'<p class="muted small" style="margin:4px 0 8px">아직 메모가 없어요. 영법을 골라 줄을 추가해 주세요.</p>'}
      <div class="row" style="margin-top:6px;flex-wrap:wrap"><select id="fb-ns" class="mini-in" style="width:6rem;text-align:left" aria-label="추가할 영법">${STROKES.map(s=>`<option ${s===((D.mem[FB.mid()]&&cfgOf(D.mem[FB.mid()],S.st.month||'').stroke)||'')?'selected':''}>${s}</option>`).join('')}</select>
        <button class="btn sm" data-act="fbaddline">+ 영법 줄 추가</button><button class="btn ghost sm" data-act="fbtags">태그 관리</button><button class="btn ghost sm" data-act="fbmake">메모로 코멘트 만들기</button></div>${tm}`;
  },
  commentHtml(){
    const mem=D.mem[FB.mid()]||{cmt:{}},pub=(mem.cmt&&mem.cmt[FB.sid()])||'',txt=FB.draft?FB.draft.body:pub;
    const same=pub&&pub===txt;
    const st=!pub?'<span class="pill none">확정 전 · 회원에게 안 보여요</span>':same?'<span class="pill ok">확정됨 · 회원에게 보여요</span>':'<span class="pill none">확정한 내용과 달라요 · 확정하기를 눌러야 바뀌어요</span>';
    return `<label for="cmt-t" style="margin-top:0"><b>선생님 코멘트</b> <span class="muted small">확정해야 회원에게 보여요</span> ${st}</label>
      <textarea id="cmt-t" class="txt" rows="4" maxlength="600" placeholder="회원에게 보낼 코멘트를 적어 주세요. 쓰는 동안은 자동으로 임시 저장돼요">${esc(txt)}</textarea>
      <div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn sm" data-act="fbpublish">확정하기 (회원에게 보내기)</button>${pub?'<button class="btn ghost sm" data-act="fbunpublish">확정 취소</button>':''}<span class="muted small" id="fb-ds"></span></div>`;
  },
  render(){
    const a=$('#fbn'),c=$('#cmt');
    if(a)a.innerHTML=`<section class="card fbn">${FB.linesHtml()}</section>`;
    if(c)c.innerHTML=`<section class="card cmt">${FB.commentHtml()}</section>`;
    FB.stale=false;
  },
  /* ---------- 저장 ---------- */
  by(){return S.me&&S.me.name?S.me.name:'선생님';},
  async saveDraft(body){
    await q(sb.from('comment_drafts').upsert({member_id:FB.mid(),session_id:FB.sid(),body,by_name:FB.by()},{onConflict:'member_id,session_id'}));
    FB.draft={...(FB.draft||{}),member_id:FB.mid(),session_id:FB.sid(),body,by_name:FB.by(),updated_at:new Date().toISOString()};
    FB.sig=FB.signature();
  },
  async patchLine(id,patch){
    const l=FB.lines.find(x=>x.id===id);if(!l)return;
    Object.assign(l,patch,{by_name:FB.by(),updated_at:new Date().toISOString()});
    await q(sb.from('feedback_lines').update({...patch,by_name:FB.by()}).eq('id',id));
    FB.sig=FB.signature();
  },
  compose(){
    return FB.lines.filter(l=>l.note||(l.tags||[]).length).map(l=>`[${l.stroke}] ${(l.tags||[]).join(', ')}${(l.tags||[]).length&&l.note?' — ':''}${l.note||''}`).join('\n');
  }
};
Object.assign(STRH,{
  async fbaddline(){
    const stroke=$('#fb-ns').value;
    const row={member_id:FB.mid(),session_id:FB.sid(),stroke,tags:[],note:'',by_name:FB.by()};
    await q(sb.from('feedback_lines').insert(row));await FB.fetch();FB.sig=FB.signature();FB.render();
  },
  async fbdelline(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제?';return;}
    await q(sb.from('feedback_lines').delete().eq('id',t.dataset.id));FB.lines=FB.lines.filter(l=>l.id!==t.dataset.id);FB.sig=FB.signature();FB.render();
  },
  fbtags(){FB.showTags=!FB.showTags;FB.render();},
  async fbaddtag(){
    const n=$('#fb-nt').value.trim();if(!n){toast('태그 이름을 적어 주세요.',true);return;}
    if(FB.tags.includes(n)){toast('이미 있는 태그예요.',true);return;}
    await q(sb.from('feedback_tags').insert({name:n,sort:FB.tags.length+1}));FB.tags.push(n);FB.render();
  },
  async fbdeltag(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='삭제?';return;}
    await q(sb.from('feedback_tags').delete().eq('name',t.dataset.v));FB.tags=FB.tags.filter(x=>x!==t.dataset.v);FB.render();
  },
  async fbmake(){
    const m=FB.compose();if(!m){toast('먼저 메모를 적어 주세요.',true);return;}
    const ta=$('#cmt-t'),cur=ta.value.trim();ta.value=(cur?cur+'\n\n':'')+m;
    await FB.saveDraft(ta.value);toast('메모를 코멘트 칸에 넣었어요. 다듬은 뒤 확정해 주세요');
  },
  async fbpublish(){
    const mid=FB.mid(),sid=FB.sid(),body=$('#cmt-t').value.trim(),mem=D.mem[mid];
    await FB.saveDraft(body);
    if(body)await q(sb.from('session_comments').upsert({member_id:mid,session_id:sid,body,author:S.me.id},{onConflict:'member_id,session_id'}));
    else await q(sb.from('session_comments').delete().eq('member_id',mid).eq('session_id',sid));
    mem.cmt=mem.cmt||{};if(body)mem.cmt[sid]=body;else delete mem.cmt[sid];
    FB.render();const pv=$('#pv');if(pv)pv.innerHTML=pvHtml(mem,sid);
    toast(body?'확정했어요. 회원에게 보여요':'코멘트를 비워서 회원 화면에서 지웠어요');
  },
  async fbunpublish(){
    const mid=FB.mid(),sid=FB.sid(),mem=D.mem[mid];
    await q(sb.from('session_comments').delete().eq('member_id',mid).eq('session_id',sid));delete (mem.cmt||{})[sid];
    FB.render();const pv=$('#pv');if(pv)pv.innerHTML=pvHtml(mem,sid);toast('확정을 취소했어요. 회원에게 더 이상 안 보여요');
  }
});
/* 입력 처리: 메모/코멘트는 쓰는 동안 자동 저장, 영법/태그는 바로 저장 */
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.fbf==='note'){
    const id=t.dataset.id;clearTimeout(FB.saveT[id]);
    FB.saveT[id]=setTimeout(()=>guard(()=>FB.patchLine(id,{note:t.value})),700);
  }else if(t.id==='cmt-t'&&FB.key){
    clearTimeout(FB.saveT.cmt);const ds=$('#fb-ds');if(ds)ds.textContent='저장 중…';
    FB.saveT.cmt=setTimeout(()=>guard(async()=>{await FB.saveDraft(t.value);const d=$('#fb-ds');if(d)d.textContent='임시 저장됨';}),800);
  }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.fbf==='stroke')guard(()=>FB.patchLine(t.dataset.id,{stroke:t.value}));
  else if(t.dataset&&t.dataset.fbtag!==undefined)guard(async()=>{
    const l=FB.lines.find(x=>x.id===t.dataset.id),s=new Set(l.tags||[]);
    if(t.checked)s.add(t.dataset.fbtag);else s.delete(t.dataset.fbtag);await FB.patchLine(t.dataset.id,{tags:[...s]});});
});
document.addEventListener('focusout',()=>{setTimeout(()=>{if(FB.stale&&!FB.editing()&&FB.key){FB.sig=FB.signature();FB.render();}},200);});
