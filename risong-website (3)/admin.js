const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let S,tab='Rooms',openId='';
const say=t=>$('msg').textContent=t;
async function api(a,body){const r=await fetch('api.php?a='+a,body?{method:'POST',headers:{'X-App':'1'},body:body instanceof FormData?body:new URLSearchParams(body)}:{});const j=await r.json();if(!r.ok)throw new Error(j.error);return j}
async function act(a,body,note){try{await api(a,body);await load();say(note||'Saved ✓')}catch(e){say(e.message)}}
function form(fields,label,done){const f=el('form','f');fields.forEach(([n,l,v,type])=>{const w=el('label',type==='textarea'?'wide':'',l),i=el(type==='textarea'?'textarea':'input');i.name=n;if(type&&type!=='textarea')i.type=type;if(type==='checkbox'){i.checked=!!v;i.style.width='auto'}else i.value=v??'';w.append(i);f.append(w)});f.append(el('button','btn',label));f.onsubmit=e=>{e.preventDefault();done(Object.fromEntries(new FormData(f)),f)};return f}
async function shrink(file){const bm=await createImageBitmap(file),k=Math.min(1,1600/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=bm.width*k;c.height=bm.height*k;c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.82))}
function photos(target,list){const w=el('div'),t=el('div','th');list.forEach(p=>{const d=el('div'),i=el('img'),x=el('button','','✕');i.src=p;i.alt='';x.type='button';x.ariaLabel='Delete photo';x.onclick=()=>{if(x.textContent==='✕'){x.textContent='Delete?';return}act('delimg',{target,path:p},'Photo removed')};const rep=el('label','mini-b','Replace'),ri=el('input');ri.type='file';ri.accept='image/*';ri.hidden=true;rep.append(ri);
    ri.onchange=async()=>{if(!ri.files[0])return;try{say('Uploading…');const fd=new FormData();fd.append('target',target);fd.append('replace',p);fd.append('photo',await shrink(ri.files[0]),'p.jpg');await api('upload',fd);await load();say('Photo replaced ✓')}catch(e){say(e.message)}};
    const bar=el('p','bar'),mv=el('button','mini-b','◀ Move');mv.type='button';mv.onclick=()=>act('imgorder',{target,path:p},'Order changed');bar.append(mv,rep);
    d.append(i,x,bar);t.append(d)});
  const l=el('label','','Add photos (select many)'),i=el('input');i.type='file';i.accept='image/*';i.multiple=true;l.append(i);
  i.onchange=async()=>{let n=0;const all=[...i.files];try{for(const f of all){say(`Uploading ${++n} of ${all.length}…`);const d=new FormData();d.append('target',target);d.append('photo',await shrink(f),'p.jpg');await api('upload',d)}await load();say(all.length+' photo(s) added ✓')}catch(e){await load();say(e.message)}};
  w.append(t,l);return w}
function fold(id,title,...kids){const d=el('details','box');d.open=openId===id;d.ontoggle=()=>{if(d.open)openId=id};d.append(el('summary','',title),...kids);return d}
function draw(){
  const a=$('app');a.textContent='';const nav=el('div','pills');
  ['Rooms','Dishes','Bookings','Photos','Settings'].forEach(n=>{const b=el('button',n===tab?'on':'',n+(n==='Bookings'?` (${S.bookings.filter(x=>x.status==='new').length} new)`:''));b.onclick=()=>{tab=n;say('');draw()};nav.append(b)});
  const out=el('button','','Log out');out.onclick=async()=>{await api('logout',{});location.reload()};nav.append(out);a.append(nav);
  if(tab==='Rooms')S.rooms.forEach(r=>a.append(fold(r.id,`${r.name} — ${r.type} — ₹${r.offer||r.price}${r.open?'':' (closed)'}`,
    form([['name','Room name',r.name],['price','Price ₹ / night',r.price,'number'],['discount','Discount % (0 = no sticker)',r.discount||0,'number'],['offerText','Offer line (optional)',r.offerText],['persons','Max persons (0 = hide)',r.persons,'number'],['open','Open for booking',r.open,'checkbox'],['about','Short description of the room',r.about,'textarea']],'Save room',v=>act('room',{...v,id:r.id,open:v.open?'1':'0'})),photos('room:'+r.id,r.images))));
  if(tab==='Dishes'){const q=el('input');q.placeholder='Search dish…';q.setAttribute('aria-label','Search dish');a.append(q);const list=el('div');a.append(list);
    [['tribal','Tribal Kitchen',[...S.menu.thalis,...S.menu.tribal.flatMap(c=>c.items)]],['modern','Modern Kitchen',S.menu.modern.flatMap(c=>c.items)]].forEach(([k,title,items])=>{list.append(el('h3','',title));
    items.forEach(([n,price])=>{const d=el('div','box'),have=S.dishes[n],t=el('div','th'),i=el('input');d.dataset.n=n.toLowerCase();d.append(el('b','',n),t);
      if(have){const w=el('div'),im=el('img'),x=el('button','','✕');im.src=have;im.alt=n;x.ariaLabel='Remove photo';x.onclick=()=>act('deldish',{name:n},'Photo removed');w.append(im,x);t.append(w)}
      d.append(el('label','',have?'Change photo':'Add photo'));i.type='file';i.accept='image/*';i.setAttribute('aria-label','Photo for '+n);i.onchange=async()=>{const f=i.files[0];if(!f)return;const y=scrollY;say('Uploading…');try{const fd=new FormData();fd.append('target','dish:'+n);fd.append('photo',await shrink(f),'p.jpg');await api('upload',fd);await load();say('Photo saved ✓');scrollTo(0,y)}catch(e){say(e.message)}};d.append(i);
      d.append(form([['price','Price ₹ (empty = "Ask us")',price==='Ask'?'':price,'number']],'Save price',async v=>{const y=scrollY;await act('dishprice',{kitchen:k,name:n,price:v.price},'Price saved ✓');scrollTo(0,y)}));list.append(d)})});
    q.oninput=()=>[...list.children].forEach(d=>d.hidden=d.dataset.n!==undefined&&!d.dataset.n.includes(q.value.toLowerCase()))}
  if(tab==='Bookings'){if(!S.bookings.length)a.append(el('p','','No bookings yet.'));
    [...S.bookings].reverse().forEach(b=>{const d=el('div','box');d.append(el('b','',`${b.roomName} · ${b.in} → ${b.out} · ${b.status.toUpperCase()}`),el('p','',`${b.name} · ${b.phone} · ${b.guests} guest(s) · ₹${b.total} · Ref ${b.id} · received ${b.at}`));
      [['confirmed','Confirm'],['cancelled','Cancel'],['delete','Delete']].forEach(([s,l])=>{const x=el('button','btn',l);x.style.marginRight='8px';x.onclick=()=>{if(s==='delete'&&x.textContent===l){x.textContent='Tap again';return}act('booking',{id:b.id,status:s})};d.append(x)});a.append(d)})}
  if(tab==='Photos'){a.append(fold('hero','Home page backgrounds (1st = slide 1, 2nd = slide 2)',photos('hero',S.hero)));S.places.forEach(p=>a.append(fold('p-'+p.id,'Place: '+p.name,photos('place:'+p.id,p.images))))}
  if(tab==='Settings'){const s=S.settings,d=el('div','box'),p=el('div','box');
    d.append(form([['phone','Phone',s.phone],['whatsapp','WhatsApp number with 91',s.whatsapp],['instagram','Instagram link',s.instagram],['youtube','YouTube link',s.youtube],['facebook','Facebook link',s.facebook],['map','Map search / location',s.map],['ownerPhone','Owner phone (footer; empty = hidden)',s.ownerPhone],['kitchenPhone','Kitchen line (empty = hidden)',s.kitchenPhone],['email','Email (empty = hidden)',s.email],['pin','PIN code',s.pin],['near','Near / facilities line',s.near],['reg','Registration line, only if registered',s.reg]],'Save contact details',v=>act('settings',v)));
    p.append(form([['old','Old password','','password'],['password','New password','','password']],'Change password',v=>act('password',v,'Password changed ✓')));a.append(d,p)}}
async function load(){S=await api('state',{});draw()}
(async()=>{
  let me;try{me=await api('me')}catch(e){say('The Manager Portal works after the website is uploaded to PHP hosting. It does not run in this preview.');return}
  if(me.login)return load();
  const f=[['username','Username'],['password','Password','','password']];if(me.setup)f.unshift(['code','Setup code (from config.php)']);
  if(me.setup)f.push(['question','Your personal question (only you know the answer)'],['answer','Answer','','password']);
  const box=el('div','box');box.append(el('h3','',me.setup?'Create the manager login':'Log in'),form(f,me.setup?'Create login':'Log in',async (v,fm)=>{try{const j=await api(me.setup?'setup':'login',v);say('');
    if(j.question){if(!fm.elements.answer){const w=el('label','wide',j.question),i=el('input');i.name='answer';i.type='password';i.required=true;w.append(i);fm.insertBefore(w,fm.lastChild);i.focus()}return}
    await load()}catch(e){say(e.message)}}));$('app').append(box)})();
