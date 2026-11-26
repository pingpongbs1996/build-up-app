/* BUILD UP 영상: 수업·드론 영상 모음(참가자만 보기) + MY SWIMMING FORM (app.js 다음에 불러와요) */
const VID={
  KINDS:{class:'수업',drone:'드론',etc:'기타'},
  st:{loaded:false,loading:false,err:'',sets:[],vids:{},forms:[],view:'sets',open:null,play:null,saving:null,fstroke:'전체',
      sloaded:false,sloading:false,serr:'',all:[],cnt:{},members:{},sopen:null,
      f:{kind:'class',date:'',title:'',titleAuto:true,members:new Set(),links:''}},
  reset(){const f={kind:'class',date:'',title:'',titleAuto:true,members:new Set(),links:''};
    Object.assign(VID.st,{loaded:false,loading:false,err:'',sets:[],vids:{},forms:[],view:'sets',open:null,play:null,saving:null,fstroke:'전체',
      sloaded:false,sloading:false,serr:'',all:[],cnt:{},members:{},sopen:null,f});},
  ytId(u){const m=String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/);return m?m[1]:null;},
  /* 링크 여러 개: 쉼표·공백·줄바꿈·세미콜론 어느 것으로 붙여도 따로 인식해요 */
  parse(text){
    const toks=String(text||'').replace(/https?:\/\//gi,' $&').split(/[\s,;，、]+/).filter(Boolean);
    const ids=[];let bad=0;
    toks.forEach(t=>{const id=VID.ytId(t);if(!id){bad++;return;}if(!ids.includes(id))ids.push(id);});
    return{ids,bad};
  },
  async fetchTitle(id){
    const url='https://www.youtube.com/watch?v='+id;
    const tryUrl=async u=>{const c=new AbortController(),tm=setTimeout(()=>c.abort(),6000);
      try{const r=await fetch(u,{signal:c.signal});if(!r.ok)return '';const j=await r.json();return String(j.title||'').trim();}catch(e){return '';}finally{clearTimeout(tm);}};
    return (await tryUrl('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(url)))
        || (await tryUrl('https://noembed.com/embed?url='+encodeURIComponent(url)));
  },
  thumb:id=>`https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  embed:id=>`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1`,
  kindLabel(k){return VID.KINDS[k]||'기타';},
  today(){return S.today;},

  /* ================= 회원 ================= */
  async load(){
    const s=VID.st;s.loading=true;s.err='';
    try{
      const me=S.me.id;
      const sm=await q(sb.from('video_set_members').select('*').eq('member_id',me));
      const ids=sm.map(x=>x.set_id);
      let sets=[],vids=[];
      if(ids.length){
        sets=await q(sb.from('video_sets').select('*').in('id',ids));
        vids=await q(sb.from('videos').select('*').in('set_id',ids));
      }
      const forms=await q(sb.from('member_forms').select('*').eq('member_id',me));
      s.sets=sets.sort((a,b)=>a.held_on<b.held_on?1:a.held_on>b.held_on?-1:0);
      s.vids={};vids.sort((a,b)=>(a.sort||0)-(b.sort||0)).forEach(v=>(s.vids[v.set_id]=s.vids[v.set_id]||[]).push(v));
      s.forms=forms;s.loaded=true;
    }catch(e){console.warn('영상 불러오기 실패',e);s.err='영상 기능을 아직 쓸 수 없어요. 선생님께 문의해 주세요.';s.loaded=true;}
    s.loading=false;
  },
  formOf(yt){return VID.st.forms.find(f=>f.yt_id===yt);},
  rerender(){const el=$('#vid');if(el)el.innerHTML=VID.memberHtml();},
  subHtml(){const v=VID.st.view;
    return `<div class="row" style="margin:0 0 12px;gap:8px"><button class="btn sm ${v==='sets'?'':'ghost'}" data-act="vidview" data-v="sets">영상 모음</button><button class="btn sm ${v==='form'?'':'ghost'}" data-act="vidview" data-v="form">MY SWIMMING FORM${VID.st.forms.length?` (${VID.st.forms.length})`:''}</button></div>`;},
  playerHtml(yt){return `<iframe class="stv" src="${VID.embed(yt)}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen title="영상"></iframe>`;},
  mediaHtml(yt){
    if(VID.st.play===yt)return VID.playerHtml(yt);
    return `<button class="vthumb" data-act="vidplay" data-yt="${yt}" aria-label="재생"><img src="${VID.thumb(yt)}" alt="" loading="lazy"><span class="vplay">▶</span></button>`;
  },
  formBox(yt,title,setTitle,heldOn){
    const f=VID.formOf(yt)||{held_on:heldOn,stroke:'자유형',drill:false,memo:''};
    return `<div class="vform" data-yt="${yt}">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="small muted">날짜<br><input id="vf-date" type="date" value="${esc(f.held_on)}"></label>
        <label class="small muted">영법<br><select id="vf-stroke">${STROKES.map(s=>`<option ${s===f.stroke?'selected':''}>${s}</option>`).join('')}</select></label>
        <label class="small muted" style="display:flex;gap:6px;align-items:flex-end"><input id="vf-drill" type="checkbox" ${f.drill?'checked':''} style="width:22px;height:22px;accent-color:var(--gold)"> 드릴</label>
      </div>
      <label class="small muted" style="display:block;margin-top:8px">메모<br><input id="vf-memo" type="text" maxlength="200" value="${esc(f.memo)}" placeholder="예: 입수할 때 손 위치 확인" style="width:100%"></label>
      <div class="row" style="margin-top:8px;gap:8px"><button class="btn sm" data-act="vidsavego" data-yt="${yt}" data-title="${esc(title)}" data-st="${esc(setTitle)}">저장</button><button class="btn ghost sm" data-act="vidcancel">취소</button></div></div>`;
  },
  memberHtml(){
    const s=VID.st;
    if(!s.loaded)return '<div class="empty">불러오는 중…</div>';
    if(s.err)return `<div class="empty">${esc(s.err)}</div>`;
    return VID.subHtml()+(s.view==='form'?VID.formView():VID.setsView());
  },
  setsView(){
    const s=VID.st;
    if(!s.sets.length)return '<div class="empty">아직 올라온 영상이 없어요. 수업이나 촬영이 끝나면 선생님이 올려 드려요.</div>';
    return s.sets.map(set=>{
      const list=s.vids[set.id]||[],open=s.open===set.id;
      return `<div class="card vset"><button class="vhead" data-act="vidopen" data-id="${set.id}" aria-expanded="${open}">
        <span class="chip ${set.kind==='drone'?'gold':''}">${VID.kindLabel(set.kind)}</span><b>${esc(set.title)}</b><span class="muted small">${fmt(set.held_on)} · 영상 ${list.length}개</span><span class="sp"></span><span>${open?'▲':'▼'}</span></button>
        ${open?(list.length?list.map(v=>{const saved=VID.formOf(v.yt_id);
          return `<div class="vrow"><div class="vmedia">${VID.mediaHtml(v.yt_id)}</div>
            <div class="vmeta"><div class="vt">${esc(v.title||'영상')}</div>
            <div class="row" style="gap:8px;margin-top:6px"><button class="btn sm ${saved?'ghost':''}" data-act="vidsave" data-yt="${v.yt_id}">${saved?'담김 ✓ 수정':'내 폼에 담기'}</button>
            <a class="pvid" href="https://youtu.be/${v.yt_id}" target="_blank" rel="noopener">YouTube</a></div></div>
            ${s.saving===v.yt_id?VID.formBox(v.yt_id,v.title,set.title,set.held_on):''}</div>`;}).join(''):'<p class="muted small">아직 영상이 없어요.</p>'):''}</div>`;
    }).join('');
  },
  formView(){
    const s=VID.st,chips=['전체',...STROKES,'드릴'];
    let list=s.forms.slice().sort((a,b)=>a.held_on<b.held_on?1:a.held_on>b.held_on?-1:0);
    if(s.fstroke==='드릴')list=list.filter(f=>f.drill);else if(s.fstroke!=='전체')list=list.filter(f=>f.stroke===s.fstroke);
    return `<div class="card"><div class="muted small" style="margin-bottom:8px">영상 모음에서 "내 폼에 담기"를 누르면 여기에 쌓여요. 날짜·영법·드릴·메모는 직접 적어요.</div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">${chips.map(c=>`<button class="chip ${s.fstroke===c?'gold pc':''}" data-act="vidfilter" data-c="${c}">${c}</button>`).join('')}</div>
      ${list.length?list.map(f=>`<div class="vrow"><div class="vmedia">${VID.mediaHtml(f.yt_id)}</div>
        <div class="vmeta"><div class="vt">${esc(f.title||'영상')}</div>
        <div class="small muted">${fmt(f.held_on)} · <span class="chip">${esc(f.stroke)}</span>${f.drill?' <span class="chip gold">드릴</span>':''}</div>
        ${f.memo?`<div class="small" style="margin-top:4px">${esc(f.memo)}</div>`:''}
        <div class="row" style="gap:8px;margin-top:6px"><button class="btn ghost sm" data-act="vidsave" data-yt="${f.yt_id}">수정</button><button class="btn ghost sm" data-act="vidrm" data-yt="${f.yt_id}">빼기</button><a class="pvid" href="https://youtu.be/${f.yt_id}" target="_blank" rel="noopener">YouTube</a></div></div>
        ${s.saving===f.yt_id?VID.formBox(f.yt_id,f.title,f.set_title,f.held_on):''}</div>`).join(''):'<div class="empty">담은 영상이 없어요.</div>'}</div>`;
  },

  /* ================= 선생님 ================= */
  async loadStaff(){
    const s=VID.st;s.sloading=true;s.serr='';
    try{
      const sets=await q(sb.from('video_sets').select('*'));
      const [vs,ms]=await Promise.all([q(sb.from('videos').select('*')),q(sb.from('video_set_members').select('*'))]);
      s.all=sets.sort((a,b)=>a.held_on<b.held_on?1:a.held_on>b.held_on?-1:0);
      s.vids={};vs.sort((a,b)=>(a.sort||0)-(b.sort||0)).forEach(v=>(s.vids[v.set_id]=s.vids[v.set_id]||[]).push(v));
      s.members={};ms.forEach(m=>(s.members[m.set_id]=s.members[m.set_id]||new Set()).add(m.member_id));
      if(!s.f.date){s.f.date=S.today;await VID.autofill(true);}
      s.sloaded=true;
    }catch(e){console.warn(e);s.serr='영상 기능을 쓰려면 SQL 13번을 먼저 실행해야 해요.';s.sloaded=true;}
    s.sloading=false;VID.srender();
  },
  defTitle(kind,date){return `${fmt(date)} ${kind==='class'?'빌드업 수업':kind==='drone'?'드론 촬영':'영상'}`;},
  async autofill(both){
    const f=VID.st.f;
    if(f.titleAuto||both)f.title=VID.defTitle(f.kind,f.date);
    if(f.kind==='class'){
      const ses=D.sessions.find(x=>x.date===f.date);f.members=new Set();
      if(ses){try{const sm=await q(sb.from('session_members').select('*').eq('session_id',ses.id));
        const act=new Set(D.members.filter(m=>m.active!==false).map(m=>m.id));sm.forEach(x=>{if(act.has(x.member_id))f.members.add(x.member_id);});}catch(e){console.warn(e);}}
    }
  },
  srender(){const el=$('#vids');if(el)el.innerHTML=VID.staffHtml();},
  mLabel(m){return `${esc(m.name)}${m.phone_mid?` (${esc(m.phone_mid)})`:''}`;},
  pickHtml(set,attr){
    const act=D.members.filter(m=>m.active!==false);
    return `<div class="vpick">${act.map(m=>`<label class="tg"><input type="checkbox" ${attr}="${m.id}" ${set.has(m.id)?'checked':''}> ${VID.mLabel(m)}</label>`).join('')||'<span class="muted small">등록된 회원이 없어요.</span>'}</div>`;
  },
  staffHtml(){
    const s=VID.st,f=s.f;
    if(!s.sloaded)return '<div class="empty">불러오는 중…</div>';
    if(s.serr)return `<div class="empty">${esc(s.serr)}</div>`;
    const p=VID.parse(f.links);
    return `<div class="card"><h3 style="margin:0 0 10px">새 영상 모음</h3>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="small muted">종류<br><select data-vf="kind">${Object.entries(VID.KINDS).map(([k,l])=>`<option value="${k}" ${f.kind===k?'selected':''}>${l}</option>`).join('')}</select></label>
        <label class="small muted">날짜<br><input type="date" data-vf="date" value="${esc(f.date)}"></label>
      </div>
      <label class="small muted" style="display:block;margin-top:8px">프로그램명<br><input type="text" data-vf="title" value="${esc(f.title)}" style="width:100%" maxlength="60"></label>
      <div style="margin-top:10px"><b class="small">참가 회원 (${f.members.size}명)</b>
        <span class="small"> <button class="btn ghost sm" data-act="vidall" data-on="1">전체 선택</button> <button class="btn ghost sm" data-act="vidall" data-on="0">전체 해제</button></span>
        ${f.kind==='class'?'<div class="muted small">수업은 그날 배정된 회원이 자동으로 체크돼요. 바꿔도 돼요.</div>':'<div class="muted small">참가하는 회원만 체크하세요. 체크한 회원에게만 보여요.</div>'}
        ${VID.pickHtml(f.members,'data-vm')}</div>
      <label class="small muted" style="display:block;margin-top:10px">YouTube 링크 (여러 개는 쉼표(,)·띄어쓰기·줄바꿈으로 구분)<br>
        <textarea data-vf="links" rows="4" style="width:100%" placeholder="https://youtu.be/AAAA..., https://youtu.be/BBBB...">${esc(f.links)}</textarea></label>
      <div class="muted small">${p.ids.length?`영상 ${p.ids.length}개 인식`:'아직 인식된 링크가 없어요.'}${p.bad?` · 링크가 아닌 것 ${p.bad}개는 건너뛰어요`:''}</div>
      <div class="row" style="margin-top:10px"><button class="btn" data-act="vidmake">모음 만들기</button></div></div>
      ${s.all.length?s.all.map(set=>VID.setCard(set)).join(''):'<div class="empty">아직 만든 영상 모음이 없어요.</div>'}`;
  },
  setCard(set){
    const s=VID.st,list=s.vids[set.id]||[],mem=s.members[set.id]||new Set(),open=s.sopen===set.id;
    return `<div class="card vset"><button class="vhead" data-act="vidsopen" data-id="${set.id}">
      <span class="chip ${set.kind==='drone'?'gold':''}">${VID.kindLabel(set.kind)}</span><b>${esc(set.title)}</b><span class="muted small">${fmt(set.held_on)} · ${mem.size}명 · 영상 ${list.length}개</span><span class="sp"></span><span>${open?'▲':'▼'}</span></button>
      ${open?`<div style="margin-top:10px">
        <label class="small muted">프로그램명<br><input type="text" data-sett="${set.id}" value="${esc(set.title)}" style="width:100%" maxlength="60"></label>
        <div style="margin-top:10px"><b class="small">참가 회원</b>${VID.pickHtml(mem,'data-vmx')}</div>
        <div style="margin-top:10px"><b class="small">영상</b>${list.map(v=>`<div class="vrow"><div class="vmedia"><img class="vsmall" src="${VID.thumb(v.yt_id)}" alt="" loading="lazy"></div>
          <div class="vmeta"><input type="text" data-vt="${v.id}" value="${esc(v.title)}" style="width:100%" maxlength="120">
          <div class="row" style="gap:8px;margin-top:6px"><a class="pvid" href="https://youtu.be/${v.yt_id}" target="_blank" rel="noopener">열기</a><button class="btn ghost sm" data-act="viddelv" data-id="${v.id}">삭제</button></div></div></div>`).join('')||'<p class="muted small">영상이 없어요.</p>'}</div>
        <label class="small muted" style="display:block;margin-top:10px">영상 더 추가 (링크 여러 개, 쉼표·줄바꿈 구분)<br><textarea id="vadd-${set.id}" rows="2" style="width:100%"></textarea></label>
        <div class="row" style="margin-top:8px;gap:8px"><button class="btn sm" data-act="vidaddv" data-id="${set.id}">추가</button><button class="btn ghost sm" data-act="viddelset" data-id="${set.id}" style="margin-left:auto">이 모음 삭제</button></div></div>`:''}</div>`;
  },
  /* 링크 목록 → 제목을 가져와 videos 행으로 */
  async rowsFor(setId,ids,startSort){
    const titles=await Promise.all(ids.map(id=>VID.fetchTitle(id)));
    return ids.map((id,i)=>({set_id:setId,yt_id:id,title:titles[i]||('영상 '+(startSort+i+1)),sort:startSort+i}));
  }
};

Object.assign(STRH,{
  /* ---- 회원 ---- */
  vidview(t){VID.st.view=t.dataset.v;VID.st.saving=null;VID.rerender();},
  vidopen(t){VID.st.open=VID.st.open===t.dataset.id?null:t.dataset.id;VID.st.saving=null;VID.rerender();},
  vidplay(t){VID.st.play=t.dataset.yt;VID.rerender();},
  vidfilter(t){VID.st.fstroke=t.dataset.c;VID.rerender();},
  vidsave(t){VID.st.saving=VID.st.saving===t.dataset.yt?null:t.dataset.yt;VID.rerender();},
  vidcancel(){VID.st.saving=null;VID.rerender();},
  async vidsavego(t){
    const row={member_id:S.me.id,yt_id:t.dataset.yt,title:t.dataset.title||'',set_title:t.dataset.st||'',
      held_on:$('#vf-date').value||S.today,stroke:$('#vf-stroke').value,drill:$('#vf-drill').checked,memo:$('#vf-memo').value.trim()};
    await q(sb.from('member_forms').upsert(row,{onConflict:'member_id,yt_id'}));
    const i=VID.st.forms.findIndex(f=>f.yt_id===row.yt_id);if(i>=0)VID.st.forms[i]={...VID.st.forms[i],...row};else VID.st.forms.push(row);
    VID.st.saving=null;VID.rerender();toast('MY SWIMMING FORM에 담았어요');
  },
  async vidrm(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 빼기?';return;}
    await q(sb.from('member_forms').delete().eq('member_id',S.me.id).eq('yt_id',t.dataset.yt));
    VID.st.forms=VID.st.forms.filter(f=>f.yt_id!==t.dataset.yt);VID.rerender();toast('뺐어요');
  },
  /* ---- 선생님 ---- */
  vidall(t){const f=VID.st.f;f.members=new Set(t.dataset.on==='1'?D.members.filter(m=>m.active!==false).map(m=>m.id):[]);VID.srender();},
  async vidmake(){
    const f=VID.st.f,p=VID.parse(f.links);
    if(!f.title.trim()){toast('프로그램명을 적어 주세요.',true);return;}
    if(!f.date){toast('날짜를 골라 주세요.',true);return;}
    if(!p.ids.length){toast('YouTube 링크를 붙여 넣어 주세요.',true);return;}
    toast('제목을 가져오는 중…');
    const set=await q(sb.from('video_sets').insert({kind:f.kind,title:f.title.trim(),held_on:f.date}).select().single());
    if(f.members.size)await q(sb.from('video_set_members').insert([...f.members].map(m=>({set_id:set.id,member_id:m}))));
    await q(sb.from('videos').insert(await VID.rowsFor(set.id,p.ids,0)));
    const keep={kind:f.kind,date:f.date};
    VID.st.f={kind:keep.kind,date:keep.date,title:'',titleAuto:true,members:new Set(),links:''};
    await VID.autofill(true);await VID.loadStaff();VID.st.sopen=set.id;VID.srender();
    toast(`영상 ${p.ids.length}개를 올렸어요. 참가 회원 ${f.members.size}명에게 보여요`);
  },
  vidsopen(t){VID.st.sopen=VID.st.sopen===t.dataset.id?null:t.dataset.id;VID.srender();},
  async vidaddv(t){
    const id=t.dataset.id,p=VID.parse(($('#vadd-'+id)||{}).value);
    if(!p.ids.length){toast('YouTube 링크를 붙여 넣어 주세요.',true);return;}
    const have=(VID.st.vids[id]||[]).map(v=>v.yt_id),ids=p.ids.filter(x=>!have.includes(x));
    if(!ids.length){toast('이미 들어 있는 영상이에요.',true);return;}
    toast('제목을 가져오는 중…');
    await q(sb.from('videos').insert(await VID.rowsFor(id,ids,have.length)));
    await VID.loadStaff();VID.st.sopen=id;VID.srender();toast(`영상 ${ids.length}개를 추가했어요`);
  },
  async viddelv(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제?';return;}
    await q(sb.from('videos').delete().eq('id',t.dataset.id));
    for(const k in VID.st.vids)VID.st.vids[k]=VID.st.vids[k].filter(v=>v.id!==t.dataset.id);VID.srender();
  },
  async viddelset(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제? 영상 목록도 함께 지워져요';return;}
    await q(sb.from('video_sets').delete().eq('id',t.dataset.id));
    VID.st.all=VID.st.all.filter(s=>s.id!==t.dataset.id);delete VID.st.vids[t.dataset.id];delete VID.st.members[t.dataset.id];VID.st.sopen=null;VID.srender();toast('삭제했어요');
  }
});

document.addEventListener('input',e=>{
  const t=e.target;if(!t.dataset)return;
  if(t.dataset.vf==='links'||t.dataset.vf==='title'){
    VID.st.f[t.dataset.vf]=t.value;if(t.dataset.vf==='title')VID.st.f.titleAuto=false;
    if(t.dataset.vf==='links'){clearTimeout(VID.lt);VID.lt=setTimeout(()=>{const el=t.closest('.card');const p=VID.parse(VID.st.f.links);
      const info=el&&[...el.querySelectorAll('.muted.small')].find(x=>/인식/.test(x.textContent));if(info)info.textContent=(p.ids.length?`영상 ${p.ids.length}개 인식`:'아직 인식된 링크가 없어요.')+(p.bad?` · 링크가 아닌 것 ${p.bad}개는 건너뛰어요`:'');},250);}
  }
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t.dataset)return;
  const run=fn=>guard(fn);
  if(t.dataset.vf==='kind'||t.dataset.vf==='date'){run(async()=>{const f=VID.st.f;f[t.dataset.vf]=t.value;if(f.kind!=='class'&&t.dataset.vf==='kind')f.members=new Set();await VID.autofill();VID.srender();});}
  else if(t.dataset.vm!==undefined){const m=VID.st.f.members;t.checked?m.add(t.dataset.vm):m.delete(t.dataset.vm);const h=t.closest('.card').querySelector('b.small');if(h)h.textContent=`참가 회원 (${m.size}명)`;}
  else if(t.dataset.vmx!==undefined){run(async()=>{
    const set=VID.st.sopen,mid=t.dataset.vmx,ms=VID.st.members[set]=VID.st.members[set]||new Set();
    if(t.checked){await q(sb.from('video_set_members').insert({set_id:set,member_id:mid}));ms.add(mid);}
    else{await q(sb.from('video_set_members').delete().eq('set_id',set).eq('member_id',mid));ms.delete(mid);}
    const hd=document.querySelector('#vids .vset .vhead .muted.small');VID.srender();toast('참가 회원을 바꿨어요');});}
  else if(t.dataset.vt!==undefined){run(async()=>{await q(sb.from('videos').update({title:t.value.trim()||'영상'}).eq('id',t.dataset.vt));
    for(const k in VID.st.vids)VID.st.vids[k].forEach(v=>{if(v.id===t.dataset.vt)v.title=t.value.trim()||'영상';});toast('제목을 바꿨어요');});}
  else if(t.dataset.sett!==undefined){run(async()=>{const v=t.value.trim();if(!v)return;await q(sb.from('video_sets').update({title:v}).eq('id',t.dataset.sett));
    const s=VID.st.all.find(x=>x.id===t.dataset.sett);if(s)s.title=v;toast('이름을 바꿨어요');});}
});
