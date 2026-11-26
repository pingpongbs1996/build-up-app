/* BUILD UP 사진: 앨범(참가자만 보기) + 인스타 카드 만들기 + 카드 템플릿 (app.js, videos.js 다음에 불러와요) */

/* ================= 카드 그리기 =================
   카드 = 사진 + 글자 + 로고 …를 "층(layer)" 목록으로 그려요.
   나중에 그림·도형·이모티콘을 넣고 싶으면 층 종류만 늘리면 돼요. */
const CARD={
  GOLD:'#e8b431',
  TPLS:[{k:'classic',n:'CLASSIC'},{k:'frame',n:'FRAME'},{k:'month',n:'MONTH'},{k:'hand',n:'HANDWRITING'}],
  MON:['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],
  dots(d){return String(d||'').replace(/-/g,'.');},
  defaults(tpl,albumTitle,date){
    const base={v:1,tpl,size:'45',title:'',sub:'',date:CARD.dots(date),color:tpl==='hand'?'white':'gold',logo:true,zoom:1,ox:0,oy:0,edited:false};
    if(tpl==='classic'){base.title=albumTitle||'BUILD UP';base.sub='오늘도 수고했어요';}
    else if(tpl==='frame'){base.title='BUILD UP';base.sub=albumTitle||'';}
    else if(tpl==='month'){base.title='이번 달도 수고했어요';base.sub='BUILD UP';}
    else{base.title='오늘도 한 걸음 더!';base.sub=albumTitle||'';}
    return base;
  },
  dim(spec){return{W:1080,H:spec.size==='11'?1080:1350};},
  layers(sp){
    const{W,H}=CARD.dim(sp),c=sp.color==='gold'?CARD.GOLD:'#ffffff',L=[];
    const BH="'Black Han Sans','Noto Sans KR',sans-serif",NK="'Noto Sans KR',sans-serif",OS="Oswald,'Noto Sans KR',sans-serif",PEN="'Nanum Pen Script','Noto Sans KR',cursive";
    const logo=(x,y,w)=>{if(sp.logo)L.push({t:'logo',x,y,w});};
    if(sp.tpl==='classic'){
      L.push({t:'photo',x:0,y:0,w:W,h:H},{t:'grad',y0:H*.45,y1:H,c0:'rgba(5,24,18,0)',c1:'rgba(5,24,18,.92)'});
      L.push({t:'text',text:sp.title,x:64,y:H-210,font:BH,size:92,color:c,align:'left',maxW:W-128,anchor:'bottom',lh:1.12,shadow:1});
      L.push({t:'text',text:sp.sub,x:64,y:H-140,font:NK,w:500,size:40,color:'#ffffff',align:'left',maxW:W-128,shadow:1});
      L.push({t:'text',text:sp.date,x:64,y:H-80,font:OS,w:500,size:38,color:CARD.GOLD,align:'left',maxW:W-128,ls:4});
      logo(48,40,170);
    }else if(sp.tpl==='frame'){
      L.push({t:'fill',color:'#0b2a21'},{t:'rectStroke',x:28,y:28,w:W-56,h:H-56,color:CARD.GOLD,lw:6});
      L.push({t:'photo',x:70,y:70,w:W-140,h:H-70-290},{t:'rectStroke',x:70,y:70,w:W-140,h:H-70-290,color:CARD.GOLD,lw:3});
      L.push({t:'text',text:sp.title,x:W/2,y:H-205,font:BH,size:74,color:c,align:'center',maxW:W-160,anchor:'bottom',lh:1.1});
      L.push({t:'text',text:sp.sub,x:W/2,y:H-130,font:NK,w:500,size:36,color:'#ffffff',align:'center',maxW:W-160});
      L.push({t:'text',text:sp.date,x:W/2,y:H-80,font:OS,w:500,size:34,color:CARD.GOLD,align:'center',maxW:W-160,ls:4});
      logo(90,90,140);
    }else if(sp.tpl==='month'){
      const m=+String(sp.date).split('.')[1]||1;
      L.push({t:'photo',x:0,y:0,w:W,h:H},{t:'fill',color:'rgba(0,0,0,.3)'},{t:'grad',y0:H*.55,y1:H,c0:'rgba(5,24,18,0)',c1:'rgba(5,24,18,.9)'});
      L.push({t:'text',text:String(m),x:56,y:H*.5,font:OS,w:700,size:520,color:CARD.GOLD,align:'left',maxW:W,alpha:.95,noFit:1});
      L.push({t:'text',text:CARD.MON[m-1]||'',x:70,y:H*.5+118,font:OS,w:500,size:112,color:'#ffffff',align:'left',maxW:W,ls:14,noFit:1});
      L.push({t:'text',text:sp.title,x:64,y:H-170,font:BH,size:70,color:c,align:'left',maxW:W-128,anchor:'bottom',lh:1.12,shadow:1});
      L.push({t:'text',text:sp.sub,x:64,y:H-110,font:NK,w:500,size:38,color:'#ffffff',align:'left',maxW:W-128,shadow:1});
      L.push({t:'text',text:sp.date,x:64,y:H-56,font:OS,w:500,size:34,color:CARD.GOLD,align:'left',maxW:W-128,ls:4});
      logo(W-48-150,40,150);
    }else{
      L.push({t:'photo',x:0,y:0,w:W,h:H},{t:'fill',color:'rgba(0,0,0,.2)'},{t:'grad',y0:H*.4,y1:H,c0:'rgba(0,0,0,0)',c1:'rgba(0,0,0,.45)'});
      L.push({t:'text',text:sp.title,x:W/2,y:H*.6,font:PEN,size:170,color:c,align:'center',maxW:W-140,lh:1.0,shadow:1,anchor:'bottom'});
      L.push({t:'text',text:sp.date,x:W/2,y:H*.6+90,font:PEN,size:104,color:'#ffffff',align:'center',maxW:W-140,shadow:1});
      L.push({t:'text',text:sp.sub,x:W/2,y:H*.6+170,font:PEN,size:70,color:'#ffffff',align:'center',maxW:W-140,shadow:1});
      logo(W-48-150,H-48-155,150);
    }
    return L;
  },
  wrap(ctx,text,maxW){
    const out=[];String(text||'').split('\n').forEach(par=>{
      if(!par){out.push('');return;}
      let line='';par.split(' ').forEach(word=>{
        const t=line?line+' '+word:word;
        if(ctx.measureText(t).width<=maxW||!line){line=t;}else{out.push(line);line=word;}
        while(ctx.measureText(line).width>maxW&&line.length>1){let i=line.length;while(i>1&&ctx.measureText(line.slice(0,i)).width>maxW)i--;out.push(line.slice(0,i));line=line.slice(i);}
      });out.push(line);});
    return out;
  },
  /* 사진을 칸에 꽉 채우기(확대·이동 반영) */
  photoRect(img,r,sp){
    const s=Math.max(r.w/img.width,r.h/img.height)*(sp.zoom||1),dw=img.width*s,dh=img.height*s;
    const ox=Math.max(-1,Math.min(1,sp.ox||0)),oy=Math.max(-1,Math.min(1,sp.oy||0));
    return{x:r.x+(r.w-dw)/2+ox*(dw-r.w)/2,y:r.y+(r.h-dh)/2+oy*(dh-r.h)/2,dw,dh,ex:(dw-r.w)/2,ey:(dh-r.h)/2};
  },
  async fonts(){try{await Promise.all(["700 20px Oswald","500 20px Oswald","400 20px 'Black Han Sans'","400 20px 'Nanum Pen Script'","400 20px 'Noto Sans KR'","500 20px 'Noto Sans KR'"].map(f=>document.fonts.load(f,'가A0')));}catch(e){}},
  loadLogo(){return CARD._logo||(CARD._logo=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='buildup-logo.png';}));},
  async draw(cv,sp,img){
    await CARD.fonts();const logo=await CARD.loadLogo();
    const{W,H}=CARD.dim(sp);cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
    ctx.fillStyle='#0b2a21';ctx.fillRect(0,0,W,H);
    CARD.last=null;
    CARD.layers(sp).forEach(l=>{
      ctx.save();
      if(l.t==='fill'){ctx.fillStyle=l.color;ctx.fillRect(0,0,W,H);}
      else if(l.t==='grad'){const g=ctx.createLinearGradient(0,l.y0,0,l.y1);g.addColorStop(0,l.c0);g.addColorStop(1,l.c1);ctx.fillStyle=g;ctx.fillRect(0,l.y0,W,l.y1-l.y0);}
      else if(l.t==='rectStroke'){ctx.strokeStyle=l.color;ctx.lineWidth=l.lw;ctx.strokeRect(l.x,l.y,l.w,l.h);}
      else if(l.t==='photo'){
        if(img){const p=CARD.photoRect(img,l,sp);CARD.last=p;ctx.beginPath();ctx.rect(l.x,l.y,l.w,l.h);ctx.clip();ctx.drawImage(img,p.x,p.y,p.dw,p.dh);}
        else{ctx.fillStyle='#16392d';ctx.fillRect(l.x,l.y,l.w,l.h);}
      }
      else if(l.t==='logo'){if(logo){const h=l.w*logo.height/logo.width;ctx.drawImage(logo,l.x,l.y,l.w,h);}}
      else if(l.t==='text'&&String(l.text||'').trim()){
        let size=l.size,lines;
        const setF=()=>{ctx.font=`${l.w||400} ${size}px ${l.font}`;if('letterSpacing' in ctx)ctx.letterSpacing=(l.ls||0)+'px';};
        setF();lines=CARD.wrap(ctx,l.text,l.maxW);
        if(!l.noFit){let guard=0;while(guard++<20&&size>l.size*.55&&(lines.length>3||lines.some(x=>ctx.measureText(x).width>l.maxW))){size-=4;setF();lines=CARD.wrap(ctx,l.text,l.maxW);}}
        ctx.fillStyle=l.color;ctx.textAlign=l.align;ctx.textBaseline='alphabetic';ctx.globalAlpha=l.alpha||1;
        if(l.shadow){ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=14;ctx.shadowOffsetY=3;}
        const lh=size*(l.lh||1.2),n=lines.length;
        lines.forEach((ln,i)=>{const y=l.anchor==='bottom'?l.y-(n-1-i)*lh:l.y+i*lh;ctx.fillText(ln,l.x,y);});
      }
      ctx.restore();
    });
  }
};

/* ================= 사진 화면 ================= */
const PH={
  KINDS:{class:'수업',drone:'드론',event:'행사',etc:'기타'},
  st:{loaded:false,loading:false,err:'',albums:[],photos:{},tpls:[],cards:[],mains:[],sub:'albums',open:null,view:null,ed:null,
      sloaded:false,sloading:false,serr:'',sall:[],sphotos:{},smembers:{},scards:[],ssub:'albums',sopen:null,busy:'',
      f:{kind:'class',date:'',title:'',titleAuto:true,members:new Set()}},
  cache:{},
  reset(){PH.cache={};PH.st.sloaded=PH.st.sloading=PH.st.loaded=PH.st.loading=false;
    Object.assign(PH.st,{err:'',albums:[],photos:{},tpls:[],cards:[],mains:[],sub:'albums',open:null,view:null,ed:null,serr:'',sall:[],sphotos:{},smembers:{},scards:[],ssub:'albums',sopen:null,busy:'',
      f:{kind:'class',date:'',title:'',titleAuto:true,members:new Set()}});PH.banner=null;},
  kindLabel:k=>PH.KINDS[k]||'기타',
  bucket(){return sb.storage.from('photos');},
  async sign(paths){
    const now=Date.now(),need=[...new Set(paths.filter(p=>p&&!(PH.cache[p]&&PH.cache[p].exp>now)))];
    if(need.length){const{data,error}=await PH.bucket().createSignedUrls(need,3600);if(error)throw error;
      (data||[]).forEach(r=>{if(r.signedUrl)PH.cache[r.path]={url:r.signedUrl,exp:now+50*60e3};});}
  },
  url(p){return PH.cache[p]?PH.cache[p].url:'';},
  async dlUrl(p,name){const{data,error}=await PH.bucket().createSignedUrl(p,600,{download:name});if(error)throw error;return data.signedUrl;},
  download(url,name){const a=document.createElement('a');a.href=url;if(name)a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();},
  async compress(file){
    let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'});}catch(e){bmp=await createImageBitmap(file);}
    const mk=async(max,qual)=>{const s=Math.min(1,max/Math.max(bmp.width,bmp.height)),w=Math.round(bmp.width*s),h=Math.round(bmp.height*s);
      const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bmp,0,0,w,h);
      return{blob:await new Promise(r=>c.toBlob(r,'image/jpeg',qual)),w,h};};
    const full=await mk(1600,.82),th=await mk(480,.75);if(bmp.close)bmp.close();
    return{full:full.blob,thumb:th.blob,w:full.w,h:full.h};
  },
  uid(){return (crypto.randomUUID?crypto.randomUUID():'x'+Date.now()+Math.random().toString(16).slice(2));},

  /* ---------- 회원: 불러오기 ---------- */
  async load(){
    const s=PH.st;s.loading=true;s.err='';
    try{
      const me=S.me.id;
      const sm=await q(sb.from('photo_album_members').select('*').eq('member_id',me));
      const ids=sm.map(x=>x.album_id);let albums=[],photos=[];
      if(ids.length){albums=await q(sb.from('photo_albums').select('*').in('id',ids));photos=await q(sb.from('photos').select('*').in('album_id',ids));}
      s.albums=albums.sort((a,b)=>a.held_on<b.held_on?1:a.held_on>b.held_on?-1:0);
      s.photos={};photos.sort((a,b)=>a.created_at<b.created_at?-1:1).forEach(p=>(s.photos[p.album_id]=s.photos[p.album_id]||[]).push(p));
      s.cards=(await q(sb.from('photo_cards').select('*').eq('member_id',me))).sort((a,b)=>a.created_at<b.created_at?1:-1);
      s.mains=(await q(sb.from('photo_cards').select('*').eq('is_main',true))).sort((a,b)=>String(a.main_at)<String(b.main_at)?1:-1);
      s.tpls=await PH.loadTpls();
      await PH.sign(s.mains.map(c=>c.image_path)).catch(()=>{});
      s.loaded=true;
    }catch(e){console.warn('사진 불러오기 실패',e);s.err='사진 기능을 아직 쓸 수 없어요. 선생님께 문의해 주세요.';s.loaded=true;}
    s.loading=false;
  },
  async loadTpls(){try{return (await q(sb.from('card_templates').select('*'))).sort((a,b)=>a.created_at<b.created_at?-1:1);}catch(e){return [];}},
  rerender(){const el=$('#ph');if(el)el.innerHTML=PH.memberHtml();},
  subHtml(){const v=PH.st.sub;return `<div class="row" style="margin:0 0 12px;gap:8px"><button class="btn sm ${v==='albums'?'':'ghost'}" data-act="phsub" data-v="albums">앨범</button><button class="btn sm ${v==='cards'?'':'ghost'}" data-act="phsub" data-v="cards">내 카드${PH.st.cards.length?` (${PH.st.cards.length})`:''}</button></div>`;},
  memberHtml(){
    const s=PH.st;
    if(!s.loaded)return '<div class="empty">불러오는 중…</div>';
    if(s.err)return `<div class="empty">${esc(s.err)}</div>`;
    if(s.ed)return PH.editorHtml();
    return PH.subHtml()+(s.sub==='cards'?PH.myCardsHtml():PH.albumsHtml());
  },
  albumsHtml(){
    const s=PH.st;
    if(!s.albums.length)return '<div class="empty">아직 올라온 사진이 없어요. 수업이나 행사 후에 선생님이 올려 드려요.</div>';
    return s.albums.map(a=>{
      const list=s.photos[a.id]||[],open=s.open===a.id,main=s.mains.find(c=>c.album_id===a.id);
      return `<div class="card vset"><button class="vhead" data-act="phopen" data-id="${a.id}" aria-expanded="${open}">
        ${main&&PH.url(main.image_path)?`<img class="pcover" src="${PH.url(main.image_path)}" alt="">`:''}
        <span class="chip ${a.kind==='drone'?'gold':''}">${PH.kindLabel(a.kind)}</span><b>${esc(a.title)}</b><span class="muted small">${fmt(a.held_on)} · 사진 ${list.length}장</span><span class="sp"></span><span>${open?'▲':'▼'}</span></button>
        ${open?(list.length?`<div class="pgrid">${list.map(p=>`<button class="pth" data-act="phview" data-id="${p.id}"><img src="${PH.url(p.thumb_path)}" alt="사진" loading="lazy"></button>`).join('')}</div>`:'<p class="muted small">아직 사진이 없어요.</p>'):''}
        ${open&&s.view?PH.viewerHtml(a):''}</div>`;
    }).join('');
  },
  viewerHtml(a){
    const p=(PH.st.photos[a.id]||[]).find(x=>x.id===PH.st.view);if(!p)return '';
    return `<div class="pview"><img src="${PH.url(p.path)}" alt="사진"><div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
      <button class="btn sm" data-act="phmake" data-id="${p.id}">인스타 카드 만들기</button>
      <button class="btn ghost sm" data-act="phdl" data-id="${p.id}">사진 저장</button>
      <button class="btn ghost sm" data-act="phclose">닫기</button></div></div>`;
  },
  myCardsHtml(){
    const s=PH.st;
    if(!s.cards.length)return '<div class="empty">만든 카드가 없어요. 앨범에서 사진을 눌러 "인스타 카드 만들기"를 해 보세요.</div>';
    return `<div class="card"><div class="muted small" style="margin-bottom:8px">저장한 카드는 총괄 선생님께 함께 전달돼요. 여기서 PNG로 내려받아 인스타그램에 올려 보세요.</div>
      <div class="pgrid c">${s.cards.map(c=>`<div class="pcard"><img src="${PH.url(c.image_path)}" alt="카드">${c.is_main?'<span class="chip gold pmain">메인</span>':''}
        <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn sm" data-act="phcdl" data-id="${c.id}">저장</button><button class="btn ghost sm" data-act="phcedit" data-id="${c.id}">수정</button><button class="btn ghost sm" data-act="phcdel" data-id="${c.id}">삭제</button></div></div>`).join('')}</div></div>`;
  },

  /* ---------- 카드 편집기 ---------- */
  chip(act,attr,on,label){return `<button class="chip ${on?'gold pc':''}" data-act="${act}" ${attr}>${label}</button>`;},
  editorHtml(){
    const e=PH.st.ed,sp=e.spec,me=S.me.id;
    const mine=PH.st.tpls.filter(t=>t.owner_id===me),others=PH.st.tpls.filter(t=>t.owner_id!==me&&t.shared);
    const tbtn=t=>`<span class="tplchip"><button class="chip" data-act="phtpl" data-id="${t.id}">${esc(t.name)}${t.owner_id!==me?` · ${esc(t.owner_name)}`:''}</button>${t.owner_id===me?`<button class="chip x" data-act="phtpldel" data-id="${t.id}" aria-label="삭제">×</button>`:''}</span>`;
    return `<div class="card cedit"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b>인스타 카드 만들기</b><button class="btn ghost sm" data-act="phedclose">닫기</button></div>
      <div class="cvwrap"><canvas id="cv" aria-label="카드 미리보기"></canvas><div class="muted small" style="margin-top:4px">사진을 손가락·마우스로 끌어서 위치를 맞춰요.</div></div>
      <div class="cfield"><span class="small muted">템플릿</span><div class="row" style="gap:6px;flex-wrap:wrap">${CARD.TPLS.map(t=>PH.chip('phbase',`data-k="${t.k}"`,sp.tpl===t.k,t.n)).join('')}</div></div>
      ${mine.length||others.length?`<div class="cfield"><span class="small muted">저장된 템플릿</span><div class="row" style="gap:6px;flex-wrap:wrap">${mine.concat(others).map(tbtn).join('')}</div></div>`:''}
      <div class="cfield"><span class="small muted">크기</span><div class="row" style="gap:6px">${PH.chip('phsize','data-v="45"',sp.size==='45','세로 4:5')}${PH.chip('phsize','data-v="11"',sp.size==='11','정사각 1:1')}</div></div>
      <label class="cfield small muted">큰 문구 (줄바꿈 가능)<textarea data-ed="title" rows="2" maxlength="80" style="width:100%">${esc(sp.title)}</textarea></label>
      <label class="cfield small muted">작은 문구<input type="text" data-ed="sub" maxlength="60" value="${esc(sp.sub)}" style="width:100%"></label>
      <label class="cfield small muted">날짜<input type="text" data-ed="date" maxlength="20" value="${esc(sp.date)}" style="width:100%"></label>
      <div class="cfield"><span class="small muted">글자 색</span><div class="row" style="gap:6px">${PH.chip('phcolor','data-v="white"',sp.color==='white','흰색')}${PH.chip('phcolor','data-v="gold"',sp.color==='gold','금색')}
        <label class="small" style="margin-left:10px;display:flex;gap:6px;align-items:center"><input type="checkbox" data-ed="logo" ${sp.logo?'checked':''} style="width:20px;height:20px;accent-color:var(--gold)"> 로고</label></div></div>
      <label class="cfield small muted">사진 확대<input type="range" data-ed="zoom" min="1" max="3" step="0.02" value="${sp.zoom}" style="width:100%"></label>
      <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" data-act="phsavecard">${e.cardId?'수정 저장':'저장'} (총괄 선생님께 제출)</button><button class="btn ghost" data-act="phpng">PNG 다운로드</button></div>
      <div class="cfield" style="margin-top:12px;border-top:1px dashed var(--line);padding-top:10px"><span class="small muted">이 모양을 템플릿으로 저장</span>
        <div class="row" style="gap:8px;flex-wrap:wrap"><input type="text" id="ptn" maxlength="20" placeholder="템플릿 이름" style="flex:1 1 140px"><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pts" checked style="width:20px;height:20px;accent-color:var(--gold)"> 모두와 공유</label><button class="btn ghost sm" data-act="phsavetpl">저장</button></div></div></div>`;
  },
  async paint(){
    const e=PH.st.ed;if(!e)return;const cv=$('#cv');if(!cv)return;
    const tk=PH.tk=(PH.tk||0)+1;await CARD.draw(cv,e.spec,e.img);if(tk!==PH.tk)return;
  },
  async openEditor(photo,album,card){
    toast('사진을 불러오는 중…');
    await PH.sign([photo.path]);
    const r=await fetch(PH.url(photo.path));if(!r.ok)throw new Error('사진을 불러오지 못했어요.');
    const img=await createImageBitmap(await r.blob());
    const spec=card?{...CARD.defaults('classic','',''),...card.spec}:CARD.defaults('classic',album.title,album.held_on);
    PH.st.ed={photo,album,img,spec,cardId:card?card.id:null};
    PH.st.tpls=await PH.loadTpls();
    PH.rerender();await PH.paint();window.scrollTo({top:0});
  },
  async specBlob(type,q2){const cv=$('#cv');return new Promise(r=>cv.toBlob(r,type,q2));},
  pngName(){const e=PH.st.ed;return `BUILDUP_${String(e.album.held_on).replace(/-/g,'')}.png`;},

  /* ---------- 선생님 ---------- */
  async loadStaff(){
    const s=PH.st;s.sloading=true;s.serr='';
    try{
      const [al,ph,ms,cd]=await Promise.all([q(sb.from('photo_albums').select('*')),q(sb.from('photos').select('*')),q(sb.from('photo_album_members').select('*')),q(sb.from('photo_cards').select('*'))]);
      s.sall=al.sort((a,b)=>a.held_on<b.held_on?1:a.held_on>b.held_on?-1:0);
      s.sphotos={};ph.sort((a,b)=>a.created_at<b.created_at?-1:1).forEach(p=>(s.sphotos[p.album_id]=s.sphotos[p.album_id]||[]).push(p));
      s.smembers={};ms.forEach(m=>(s.smembers[m.album_id]=s.smembers[m.album_id]||new Set()).add(m.member_id));
      s.scards=cd.sort((a,b)=>a.created_at<b.created_at?1:-1);
      s.tpls=await PH.loadTpls();
      await PH.sign([...s.scards.map(c=>c.image_path),...(s.sopen?(s.sphotos[s.sopen]||[]).map(p=>p.thumb_path):[])]).catch(()=>{});
      if(!s.f.date){s.f.date=S.today;await PH.autofill(true);}
      s.sloaded=true;
    }catch(e){console.warn(e);s.serr='사진 기능을 쓰려면 SQL 14번을 먼저 실행해야 해요.';s.sloaded=true;}
    s.sloading=false;PH.srender();
  },
  defTitle(kind,date){return `${fmt(date)} ${kind==='class'?'빌드업 수업':kind==='drone'?'드론 촬영':kind==='event'?'행사':'사진'}`;},
  async autofill(both){
    const f=PH.st.f;if(f.titleAuto||both)f.title=PH.defTitle(f.kind,f.date);
    if(f.kind==='class'){
      const ses=D.sessions.find(x=>x.date===f.date);f.members=new Set();
      if(ses){try{const sm=await q(sb.from('session_members').select('*').eq('session_id',ses.id));
        const act=new Set(D.members.filter(m=>m.active!==false).map(m=>m.id));sm.forEach(x=>{if(act.has(x.member_id))f.members.add(x.member_id);});}catch(e){console.warn(e);}}
    }
  },
  srender(){const el=$('#phs');if(el)el.innerHTML=PH.staffHtml();},
  staffHtml(){
    const s=PH.st;
    if(!s.sloaded)return '<div class="empty">불러오는 중…</div>';
    if(s.serr)return `<div class="empty">${esc(s.serr)}</div>`;
    const sub=s.ssub;
    const nav=`<div class="row" style="margin:0 0 12px;gap:8px">${[['albums','앨범'],['cards',`제출된 카드 (${s.scards.length})`],['tpls','공유 템플릿']].map(([k,l])=>`<button class="btn sm ${sub===k?'':'ghost'}" data-act="phssub" data-v="${k}">${l}</button>`).join('')}</div>`;
    if(sub==='cards')return nav+PH.staffCards();
    if(sub==='tpls')return nav+PH.staffTpls();
    const f=s.f;
    return nav+`<div class="card"><h3 style="margin:0 0 10px">새 앨범</h3>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="small muted">종류<br><select data-pf="kind">${Object.entries(PH.KINDS).map(([k,l])=>`<option value="${k}" ${f.kind===k?'selected':''}>${l}</option>`).join('')}</select></label>
        <label class="small muted">날짜<br><input type="date" data-pf="date" value="${esc(f.date)}"></label></div>
      <label class="small muted" style="display:block;margin-top:8px">앨범 이름<br><input type="text" data-pf="title" value="${esc(f.title)}" style="width:100%" maxlength="60"></label>
      <div style="margin-top:10px"><b class="small">참가 회원 (${f.members.size}명)</b> <span class="small"><button class="btn ghost sm" data-act="phall" data-on="1">전체 선택</button> <button class="btn ghost sm" data-act="phall" data-on="0">전체 해제</button></span>
        <div class="muted small">${f.kind==='class'?'수업은 그날 배정된 회원이 자동으로 체크돼요. 바꿔도 돼요.':'참가하는 회원만 체크하세요. 체크한 회원에게만 보여요.'}</div>
        ${VID.pickHtml(f.members,'data-pm')}</div>
      <div class="row" style="margin-top:10px"><button class="btn" data-act="phmakealbum">앨범 만들기</button></div></div>
      ${s.sall.length?s.sall.map(a=>PH.albumCard(a)).join(''):'<div class="empty">아직 만든 앨범이 없어요.</div>'}`;
  },
  albumCard(a){
    const s=PH.st,list=s.sphotos[a.id]||[],mem=s.smembers[a.id]||new Set(),open=s.sopen===a.id;
    return `<div class="card vset"><button class="vhead" data-act="phsopen" data-id="${a.id}"><span class="chip ${a.kind==='drone'?'gold':''}">${PH.kindLabel(a.kind)}</span><b>${esc(a.title)}</b><span class="muted small">${fmt(a.held_on)} · ${mem.size}명 · 사진 ${list.length}장</span><span class="sp"></span><span>${open?'▲':'▼'}</span></button>
      ${open?`<div style="margin-top:10px">
        <div class="uploadbox"><label class="btn sm" style="display:inline-block;cursor:pointer">사진 올리기 (여러 장 선택 가능)<input type="file" accept="image/*" multiple data-pup="${a.id}" style="display:none"></label>
          <span class="muted small" id="pupst">${esc(s.busy)}</span></div>
        <label class="small muted" style="display:block;margin-top:10px">앨범 이름<br><input type="text" data-pset="${a.id}" value="${esc(a.title)}" style="width:100%" maxlength="60"></label>
        <div style="margin-top:10px"><b class="small">참가 회원</b>${VID.pickHtml(mem,'data-pmx')}</div>
        <div style="margin-top:10px"><b class="small">사진</b>${list.length?`<div class="pgrid">${list.map(p=>`<div class="pth s"><img src="${PH.url(p.thumb_path)}" alt="사진" loading="lazy"><button class="btn ghost sm" data-act="phdelp" data-id="${p.id}">삭제</button></div>`).join('')}</div>`:'<p class="muted small">사진이 없어요.</p>'}</div>
        <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-act="phdelalbum" data-id="${a.id}" style="margin-left:auto">이 앨범 삭제</button></div></div>`:''}</div>`;
  },
  staffCards(){
    const s=PH.st,isB=boss();
    if(!s.scards.length)return '<div class="empty">아직 제출된 카드가 없어요.</div>';
    return `<div class="card"><div class="muted small" style="margin-bottom:8px">회원이 저장한 카드가 여기에 모여요. ${isB?'"메인 선정"을 누르면 그달 앨범 대표와 회원 앱 첫 화면 배너로 쓰여요. 선정하지 않은 카드는 회원에게 아무 표시도 없어요.':'메인 선정은 총괄 선생님이 해요.'}</div>
      <div class="pgrid c">${s.scards.map(c=>{const m=D.members.find(x=>x.id===c.member_id),al=s.sall.find(a=>a.id===c.album_id);
        return `<div class="pcard"><img src="${PH.url(c.image_path)}" alt="카드">${c.is_main?'<span class="chip gold pmain">메인</span>':''}
        <div class="small" style="margin-top:4px">${esc(m?m.name:'(삭제된 회원)')} · ${al?esc(al.title):''}</div>
        <div class="row" style="gap:6px;margin-top:4px;flex-wrap:wrap">${isB?`<button class="btn sm ${c.is_main?'ghost':''}" data-act="phmain" data-id="${c.id}">${c.is_main?'메인 해제':'메인 선정'}</button>`:''}<button class="btn ghost sm" data-act="phcdl" data-id="${c.id}" data-staff="1">저장</button></div></div>`;}).join('')}</div></div>`;
  },
  staffTpls(){
    const list=PH.st.tpls;
    if(!list.length)return '<div class="empty">저장된 템플릿이 없어요.</div>';
    return `<div class="card"><div class="muted small" style="margin-bottom:8px">회원과 선생님이 만든 템플릿이에요. 공유된 템플릿은 모든 회원이 쓸 수 있어요.${boss()?'':' 삭제는 총괄 선생님이 해요.'}</div>
      ${list.map(t=>`<div class="srow3" style="cursor:default"><span class="chip">${(CARD.TPLS.find(x=>x.k===(t.spec||{}).tpl)||{}).n||''}</span><span class="sn">${esc(t.name)}</span><span class="muted small">${esc(t.owner_name)} · ${t.shared?'공유':'비공개'}</span><span class="sp"></span>${boss()?`<button class="btn ghost sm" data-act="phtpladm" data-id="${t.id}">삭제</button>`:''}</div>`).join('')}</div>`;
  },

  /* ---------- 메인 배너 (회원 첫 화면 위쪽) ---------- */
  async mountBanner(){
    const el=$('#pbn');if(!el)return;
    try{
      if(PH.banner===undefined||PH.banner===null){
        const rows=(await q(sb.from('photo_cards').select('*').eq('is_main',true))).sort((a,b)=>String(a.main_at)<String(b.main_at)?1:-1);
        PH.banner=rows[0]||false;if(PH.banner)await PH.sign([PH.banner.image_path]);
      }
      const b=PH.banner,el2=$('#pbn');if(!b||!el2||!PH.url(b.image_path))return;
      el2.innerHTML=`<div class="pbanner"><img src="${PH.url(b.image_path)}" alt="이달의 BUILD UP"><button class="btn sm" data-act="phbdl">저장</button></div>`;
    }catch(e){console.warn('배너 불러오기 실패',e);}
  }
};

Object.assign(STRH,{
  /* ---- 회원 ---- */
  phsub(t){PH.st.sub=t.dataset.v;PH.st.open=null;PH.st.view=null;PH.rerender();if(PH.st.sub==='cards')PH.sign(PH.st.cards.map(c=>c.image_path)).then(PH.rerender).catch(()=>{});},
  async phopen(t){const s=PH.st,id=t.dataset.id;s.view=null;
    if(s.open===id){s.open=null;PH.rerender();return;}
    s.open=id;await PH.sign([...(s.photos[id]||[]).map(p=>p.thumb_path),...s.mains.filter(c=>c.album_id===id).map(c=>c.image_path)]);PH.rerender();},
  async phview(t){const s=PH.st;s.view=t.dataset.id;const p=Object.values(s.photos).flat().find(x=>x.id===s.view);await PH.sign([p.path]);PH.rerender();},
  phclose(){PH.st.view=null;PH.rerender();},
  async phdl(t){const p=Object.values(PH.st.photos).flat().find(x=>x.id===t.dataset.id);PH.download(await PH.dlUrl(p.path,'BUILDUP_photo.jpg'));},
  async phmake(t){const p=Object.values(PH.st.photos).flat().find(x=>x.id===t.dataset.id),a=PH.st.albums.find(x=>x.id===p.album_id);await PH.openEditor(p,a,null);},
  async phcdl(t){
    const s=PH.st,c=[...s.cards,...s.scards].find(x=>x.id===t.dataset.id);if(!c)return;
    PH.download(await PH.dlUrl(c.image_path,'BUILDUP_card.jpg'));
  },
  async phcedit(t){
    const c=PH.st.cards.find(x=>x.id===t.dataset.id),p=Object.values(PH.st.photos).flat().find(x=>x.id===c.photo_id),a=PH.st.albums.find(x=>x.id===c.album_id);
    if(!p||!a){toast('원본 사진이 없어서 수정할 수 없어요. 새로 만들어 주세요.',true);return;}
    await PH.openEditor(p,a,c);
  },
  async phcdel(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제?';return;}
    const c=PH.st.cards.find(x=>x.id===t.dataset.id);
    await q(sb.from('photo_cards').delete().eq('id',c.id));await PH.bucket().remove([c.image_path]).catch(()=>{});
    PH.st.cards=PH.st.cards.filter(x=>x.id!==c.id);PH.banner=null;PH.rerender();toast('삭제했어요');
  },
  phbdl:async()=>{const b=PH.banner;if(b)PH.download(await PH.dlUrl(b.image_path,'BUILDUP_main.jpg'));},
  /* ---- 편집기 ---- */
  phedclose(){PH.st.ed=null;PH.rerender();},
  phbase(t){const e=PH.st.ed,old=e.spec,n=CARD.defaults(t.dataset.k,e.album.title,e.album.held_on);
    e.spec={...old,tpl:t.dataset.k};
    if(!old.edited){e.spec.title=n.title;e.spec.sub=n.sub;e.spec.color=n.color;}
    PH.rerender();PH.paint();},
  phsize(t){PH.st.ed.spec.size=t.dataset.v;PH.rerender();PH.paint();},
  phcolor(t){PH.st.ed.spec.color=t.dataset.v;PH.rerender();PH.paint();},
  phtpl(t){const e=PH.st.ed,tp=PH.st.tpls.find(x=>x.id===t.dataset.id);if(!tp)return;
    e.spec={...CARD.defaults('classic','',''),...tp.spec,date:e.spec.date,zoom:1,ox:0,oy:0,edited:true};PH.rerender();PH.paint();},
  async phtpldel(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='삭제?';return;}
    await q(sb.from('card_templates').delete().eq('id',t.dataset.id));PH.st.tpls=PH.st.tpls.filter(x=>x.id!==t.dataset.id);PH.rerender();PH.paint();
  },
  async phsavetpl(){
    const name=($('#ptn').value||'').trim();if(!name){toast('템플릿 이름을 적어 주세요.',true);return;}
    const e=PH.st.ed,sp=e.spec,spec={v:1,tpl:sp.tpl,size:sp.size,title:sp.title,sub:sp.sub,color:sp.color,logo:sp.logo};
    const row={owner_id:S.me.id,owner_name:S.me.name||'',name,spec,shared:$('#pts').checked};
    await q(sb.from('card_templates').insert(row));PH.st.tpls=await PH.loadTpls();PH.rerender();PH.paint();toast(row.shared?'템플릿을 저장하고 모두와 공유했어요':'내 템플릿으로 저장했어요');
  },
  async phpng(){
    await PH.paint();const b=await PH.specBlob('image/png');PH.download(URL.createObjectURL(b),PH.pngName());
  },
  async phsavecard(){
    const e=PH.st.ed;await PH.paint();
    const id=e.cardId||PH.uid(),path=`cards/${S.me.id}/${id}.jpg`,blob=await PH.specBlob('image/jpeg',.9);
    const up=await PH.bucket().upload(path,blob,{contentType:'image/jpeg',upsert:true});if(up.error)throw up.error;
    const row={id,member_id:S.me.id,album_id:e.album.id,photo_id:e.photo.id,spec:e.spec,image_path:path};
    await q(sb.from('photo_cards').upsert(row,{onConflict:'id'}));
    const i=PH.st.cards.findIndex(c=>c.id===id);const full={...(i>=0?PH.st.cards[i]:{is_main:false,created_at:new Date().toISOString()}),...row};
    if(i>=0)PH.st.cards[i]=full;else PH.st.cards.unshift(full);
    delete PH.cache[path];await PH.sign([path]).catch(()=>{});PH.banner=null;
    PH.st.ed=null;PH.st.sub='cards';PH.rerender();toast('카드를 저장했고 총괄 선생님께 전달했어요');
  },
  /* ---- 선생님 ---- */
  async phssub(t){PH.st.ssub=t.dataset.v;PH.srender();if(t.dataset.v==='cards')await PH.sign(PH.st.scards.map(c=>c.image_path)).then(()=>PH.srender()).catch(()=>{});},
  phall(t){PH.st.f.members=new Set(t.dataset.on==='1'?D.members.filter(m=>m.active!==false).map(m=>m.id):[]);PH.srender();},
  async phmakealbum(){
    const f=PH.st.f;if(!f.title.trim()){toast('앨범 이름을 적어 주세요.',true);return;}if(!f.date){toast('날짜를 골라 주세요.',true);return;}
    const a=await q(sb.from('photo_albums').insert({kind:f.kind,title:f.title.trim(),held_on:f.date}).select().single());
    if(f.members.size)await q(sb.from('photo_album_members').insert([...f.members].map(m=>({album_id:a.id,member_id:m}))));
    const keep={kind:f.kind,date:f.date};PH.st.f={kind:keep.kind,date:keep.date,title:'',titleAuto:true,members:new Set()};await PH.autofill(true);
    PH.st.sopen=a.id;await PH.loadStaff();toast('앨범을 만들었어요. 사진을 올려 보세요');
  },
  async phsopen(t){const s=PH.st;s.sopen=s.sopen===t.dataset.id?null:t.dataset.id;
    if(s.sopen)await PH.sign((s.sphotos[s.sopen]||[]).map(p=>p.thumb_path)).catch(()=>{});PH.srender();},
  async phdelp(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말?';return;}
    const all=Object.values(PH.st.sphotos).flat(),p=all.find(x=>x.id===t.dataset.id);
    await q(sb.from('photos').delete().eq('id',p.id));await PH.bucket().remove([p.path,p.thumb_path]).catch(()=>{});
    PH.st.sphotos[p.album_id]=PH.st.sphotos[p.album_id].filter(x=>x.id!==p.id);PH.srender();
  },
  async phdelalbum(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말 삭제? 사진도 함께 지워져요';return;}
    const id=t.dataset.id,ph=PH.st.sphotos[id]||[];
    await q(sb.from('photo_albums').delete().eq('id',id));if(ph.length)await PH.bucket().remove(ph.flatMap(p=>[p.path,p.thumb_path])).catch(()=>{});
    PH.st.sall=PH.st.sall.filter(a=>a.id!==id);delete PH.st.sphotos[id];delete PH.st.smembers[id];PH.st.sopen=null;PH.srender();toast('삭제했어요');
  },
  async phmain(t){
    const c=PH.st.scards.find(x=>x.id===t.dataset.id),on=!c.is_main;
    await q(sb.from('photo_cards').update({is_main:on}).eq('id',c.id));c.is_main=on;PH.banner=null;PH.srender();toast(on?'메인으로 선정했어요':'메인을 해제했어요');
  },
  async phtpladm(t){
    if(t.dataset.confirm!=='1'){t.dataset.confirm='1';t.textContent='정말?';return;}
    await q(sb.from('card_templates').delete().eq('id',t.dataset.id));PH.st.tpls=PH.st.tpls.filter(x=>x.id!==t.dataset.id);PH.srender();
  }
});

/* 편집기 입력·끌기, 선생님 폼 */
document.addEventListener('input',e=>{
  const t=e.target;if(!t.dataset)return;
  if(t.dataset.ed&&PH.st.ed){const sp=PH.st.ed.spec,k=t.dataset.ed;
    if(k==='zoom')sp.zoom=+t.value;else if(k==='logo')sp.logo=t.checked;else{sp[k]=t.value;sp.edited=true;}
    clearTimeout(PH.pt);PH.pt=setTimeout(PH.paint,60);}
  else if(t.dataset.pf==='title'){PH.st.f.title=t.value;PH.st.f.titleAuto=false;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t.dataset)return;
  if(t.dataset.ed==='logo'&&PH.st.ed){PH.st.ed.spec.logo=t.checked;PH.paint();}
  else if(t.dataset.pf==='kind'||t.dataset.pf==='date'){guard(async()=>{const f=PH.st.f;f[t.dataset.pf]=t.value;if(f.kind!=='class'&&t.dataset.pf==='kind')f.members=new Set();await PH.autofill();PH.srender();});}
  else if(t.dataset.pm!==undefined){const m=PH.st.f.members;t.checked?m.add(t.dataset.pm):m.delete(t.dataset.pm);const h=t.closest('.card').querySelector('b.small');if(h)h.textContent=`참가 회원 (${m.size}명)`;}
  else if(t.dataset.pmx!==undefined){guard(async()=>{const id=PH.st.sopen,mid=t.dataset.pmx,ms=PH.st.smembers[id]=PH.st.smembers[id]||new Set();
    if(t.checked){await q(sb.from('photo_album_members').insert({album_id:id,member_id:mid}));ms.add(mid);}
    else{await q(sb.from('photo_album_members').delete().eq('album_id',id).eq('member_id',mid));ms.delete(mid);}
    PH.srender();toast('참가 회원을 바꿨어요');});}
  else if(t.dataset.pset!==undefined){guard(async()=>{const v=t.value.trim();if(!v)return;await q(sb.from('photo_albums').update({title:v}).eq('id',t.dataset.pset));
    const a=PH.st.sall.find(x=>x.id===t.dataset.pset);if(a)a.title=v;toast('이름을 바꿨어요');});}
  else if(t.dataset.pup!==undefined){guard(async()=>{
    const id=t.dataset.pup,files=[...t.files];t.value='';if(!files.length)return;
    let ok=0,fail=0;const set=m=>{PH.st.busy=m;const el=$('#pupst');if(el)el.textContent=m;};
    for(let i=0;i<files.length;i++){
      set(`${i+1}/${files.length} 올리는 중…`);
      try{
        const c=await PH.compress(files[i]),pid=PH.uid(),p=`photos/${id}/${pid}.jpg`,tp=`photos/${id}/${pid}_t.jpg`;
        let r=await PH.bucket().upload(p,c.full,{contentType:'image/jpeg'});if(r.error)throw r.error;
        r=await PH.bucket().upload(tp,c.thumb,{contentType:'image/jpeg'});if(r.error)throw r.error;
        const row=await q(sb.from('photos').insert({album_id:id,path:p,thumb_path:tp,w:c.w,h:c.h,uploaded_by:S.me.id}).select().single());
        (PH.st.sphotos[id]=PH.st.sphotos[id]||[]).push(row);ok++;
      }catch(err){console.warn(err);fail++;}
    }
    set('');await PH.sign((PH.st.sphotos[id]||[]).map(p=>p.thumb_path)).catch(()=>{});PH.srender();
    toast(fail?`${ok}장 올렸고 ${fail}장은 실패했어요. (아이폰 HEIC 사진은 JPG로 바꿔 주세요)`:`사진 ${ok}장을 올렸어요`,!!fail);
  });}
});
(function(){
  let drag=null;
  document.addEventListener('pointerdown',e=>{if(e.target.id!=='cv'||!PH.st.ed||!CARD.last)return;drag={x:e.clientX,y:e.clientY,sx:PH.st.ed.spec.ox,sy:PH.st.ed.spec.oy,rect:e.target.getBoundingClientRect(),W:e.target.width};e.target.setPointerCapture(e.pointerId);});
  document.addEventListener('pointermove',e=>{if(!drag||!PH.st.ed||!CARD.last)return;
    const k=drag.W/drag.rect.width,L=CARD.last,sp=PH.st.ed.spec;
    sp.ox=Math.max(-1,Math.min(1,drag.sx+(L.ex>1?(e.clientX-drag.x)*k/L.ex:0)));
    sp.oy=Math.max(-1,Math.min(1,drag.sy+(L.ey>1?(e.clientY-drag.y)*k/L.ey:0)));
    clearTimeout(PH.pt);PH.pt=setTimeout(PH.paint,16);});
  document.addEventListener('pointerup',()=>{drag=null;});
})();
