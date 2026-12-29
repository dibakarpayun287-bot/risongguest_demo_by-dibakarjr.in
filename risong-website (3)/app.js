const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const still=false;
const rs=n=>'₹'+Number(n).toLocaleString('en-IN');
let D,live=false,busy=[],cat='all';
const io=new IntersectionObserver(es=>es.forEach(e=>{e.target.dataset.vis=e.isIntersecting?'1':'';if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.12});
function slider(images,name){
  const p=el('div','pic');io.observe(p);
  if(!images.length){const n=el('div','none',name);n.append(el('small','','Photos coming soon'));p.append(n);return p}
  const t=el('div','track');images.forEach(s=>{const i=el('img');i.src=s;i.alt=name;i.loading='lazy';t.append(i)});p.append(t);
  if(images.length>1){let k=0,hold=0;const go=n=>{k=(n+images.length)%images.length;t.style.transform=`translateX(-${k*100}%)`};
    [['l','‹',-1],['r','›',1]].forEach(([c,x,d])=>{const b=el('button','arw '+c,x);b.type='button';b.ariaLabel=d<0?'Previous photo':'Next photo';b.onclick=()=>{hold=Date.now()+8000;go(k+d)};p.append(b)});
    let sx=null;p.addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});p.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>40){hold=Date.now()+8000;go(k+(dx<0?1:-1))}});
    if(!still)setInterval(()=>{if(p.dataset.vis&&Date.now()>hold)go(k+1)},2600+Math.random()*900)}
  return p}
function reveal(e){e.classList.add('rv');io.observe(e);return e}
function drawRooms(){
  const box=$('rooms');box.textContent='';
  D.rooms.filter(r=>cat==='all'||r.cat===cat).forEach(r=>{
    const c=reveal(el('article','card')),p=slider(r.images,r.name),b=el('div','body'),row=el('div','row'),pr=el('div','price');
    if(r.offer){const k=el('span','sticker');k.append(el('b','',(r.discount||Math.round(100-r.offer*100/r.price))+'%'),el('small','','OFF'));p.append(k);if(r.offerText)p.append(el('span','tag',r.offerText))}
    b.append(el('p','eyebrow',r.type),el('h3','',r.name));if(r.about)b.append(el('p','',r.about));
    if(r.persons)b.append(el('p','','👤 Up to '+r.persons+' persons'));
    if(r.offer)pr.append(el('s','',rs(r.price)));pr.append(rs(r.offer||r.price),el('small','',' / night'));
    const gone=!r.open||busy.includes(r.id),btn=el('button','btn',gone?'Not available':'Book now');btn.disabled=gone;btn.onclick=()=>book(r);
    row.append(pr,btn);b.append(row);c.append(p,b);box.append(c)})}
function book(r){
  const d=$('dbody');d.textContent='';
  d.append(el('p','eyebrow',r.type),el('h3','',r.name));
  const f=el('form');const field=(l,n,type,val)=>{const w=el('label','',l),i=el('input');i.name=n;i.type=type;i.value=val||'';i.required=true;w.append(i);f.append(w);return i};
  field('Your name','name','text');field('Phone','phone','tel');
  const a=field('Check-in','in','date',$('din').value),b=field('Check-out','out','date',$('dout').value),g=field('Guests','guests','number',$('gst').value);
  a.min=b.min=today();g.min=1;g.max=r.persons||20;
  const sum=el('p'),msg=el('p','err'),go=el('button','btn',live?'Send booking request':'Book on WhatsApp');f.append(sum,go,msg);d.append(f);
  const nights=()=>Math.round((new Date(b.value)-new Date(a.value))/864e5);
  const upd=()=>{const n=nights();sum.textContent=n>0?`${n} night(s) · Total ${rs(n*(r.offer||r.price))}`:''};f.oninput=upd;upd();
  f.onsubmit=async ev=>{ev.preventDefault();msg.textContent='';const v=Object.fromEntries(new FormData(f));
    if(nights()<1){msg.textContent='Check-out must be after check-in.';return}
    if(!live){const text=`Hello, I am ${v.name} (${v.phone}). I want to book ${r.name} (${r.type}) from ${v.in} to ${v.out} for ${v.guests} guest(s).`;
      d.textContent='';const x=el('textarea');x.rows=5;x.readOnly=true;x.value=text;const l=el('a','btn','Open WhatsApp');l.href=`https://wa.me/${D.settings.whatsapp}?text=${encodeURIComponent(text)}`;l.target='_blank';l.rel='noopener';
      d.append(el('h3','','Send this to our manager'),x,l,el('p','','Or call '+D.settings.phone));return}
    go.disabled=true;
    try{const res=await fetch('api.php?a=book',{method:'POST',headers:{'X-App':'1'},body:new URLSearchParams({...v,room:r.id})}),j=await res.json();if(!res.ok)throw new Error(j.error);
      d.textContent='';d.append(el('h3','','Request sent ✓'),el('p','',`Reference ${j.id} · Total ${rs(j.total)}. Our manager will call you to confirm. Your room is booked only after that call.`));
      const w=el('a','btn','WhatsApp the manager'),c=el('a','btn','Call '+D.settings.phone);w.href=`https://wa.me/${D.settings.whatsapp}?text=${encodeURIComponent(`Hello, booking request ${j.id}: ${r.name}, ${v.in} to ${v.out}, ${v.name}.`)}`;w.target='_blank';w.rel='noopener';c.href='tel:'+D.settings.phone;c.style.marginLeft='8px';d.append(w,c)}
    catch(e){msg.textContent=e.message;go.disabled=false}};
  $('dlg').showModal()}
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
function plate(name){
  const src=D.dishes&&D.dishes[name],w=el('div','round');
  if(src){const i=el('img');i.src=src;i.alt=name;i.loading='lazy';w.append(i)}else{w.classList.add('wait');w.append(el('span','','🍽️'),el('small','','Photo soon'))}
  return w}
const price=p=>p==='Ask'?'Ask us':'₹'+p;
let kitchen='tribal';
const groups=()=>kitchen==='tribal'?[{title:'Signature tribal thalis',items:D.menu.thalis},...D.menu.tribal]:D.menu.modern;
function feature(n,p){
  const src=D.dishes&&D.dishes[n],i=$('bigimg'),f=i.parentNode;f.classList.toggle('wait',!src);
  if(src){i.src=src;i.alt=n}else{i.removeAttribute('src');i.alt=''}
  $('bigcap').textContent=n+' · '+price(p);f.classList.remove('spin');void f.offsetWidth;f.classList.add('spin')}
function drawMenu(){
  const box=$('dishes'),rail=$('rail'),q=$('q').value.trim().toLowerCase();box.textContent=rail.textContent='';rail.scrollLeft=0;
  const all=[];
  groups().forEach(g=>{
    const items=g.items.filter(x=>x[0].toLowerCase().includes(q));if(!items.length)return;all.push(...items);
    const grid=el('div','dgrid');
    items.forEach(([n,p,x])=>{const c=el('article','dish'),b=el('div');b.append(el('h4','',n));if(x){c.classList.add('thali');const u=el('ul');x.split(', ').forEach(y=>u.append(el('li','',y[0].toUpperCase()+y.slice(1))));b.append(el('p','','All served in one thali'),u)}b.append(el('b','',price(p)));c.append(plate(n),b);grid.append(c)});
    box.append(el('h3','gh',g.title),grid)});
  if(!all.length)box.append(el('p','nores','No dish found. Try another name or switch the menu.'));
  const has=n=>D.dishes&&D.dishes[n]?0:1;
  [...all].sort((a,b)=>has(a[0])-has(b[0])).forEach(([n,p])=>{const c=el('article','mini'),b=el('div'),btn=el('button','','Click Here');btn.type='button';btn.onclick=()=>{feature(n,p);$('menu').scrollIntoView({behavior:still?'auto':'smooth'})};b.append(el('h4','',n),el('span','',price(p)),btn);c.append(plate(n),b);rail.append(c)})}
function setKitchen(k){
  kitchen=k;$('q').value='';
  $('switch').querySelectorAll('button').forEach(x=>{const on=x.dataset.k===k;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
  $('mtitle').textContent=k==='tribal'?'Tribal Family Kitchen':'Modern Family Kitchen';
  $('badge').textContent=k==='tribal'?'🔥 Smoked and steamed over wood fire':'🍽️ Breakfast, Indian and Chinese dishes';
  if(k==='tribal')feature(D.menu.thalis[0][0],D.menu.thalis[0][1]);else{const x=D.menu.modern[0].items[0];feature(x[0],x[1])}
  drawMenu()}
function step(){const r=$('rail');r.scrollTo({left:r.scrollLeft+r.clientWidth>=r.scrollWidth-4?0:r.scrollLeft+250,behavior:still?'auto':'smooth'})}
function route(){
  const h=location.hash,on=h==='#menu',bk=h==='#booking';document.body.classList.toggle('on-menu',on);document.body.classList.toggle('on-booking',bk);
  document.querySelector('.top').classList.toggle('solid',on||bk||scrollY>60);
  if(on||bk)scrollTo({top:0,behavior:'instant'});else if(h.length>1)$(h.slice(1))?.scrollIntoView({behavior:'instant'});
  dispatchEvent(new Event('scroll'))}
const SOCIAL={Instagram:'<path d="M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zM12 8a4 4 0 100 8 4 4 0 000-8zM17.500 6.500h.01"/>',WhatsApp:'<path d="M4 20l1.300-4A8.500 8.500 0 1112 20.500a8.500 8.500 0 01-4-1zM9 9c0 3 3 6 6 6l1-1.500-2-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1-1-2z"/>',Facebook:'<path d="M14 21v-7h3l.500-3H14V9c0-1 .500-2 2-2h2V4h-3c-2.500 0-4 1.500-4 4v3H8v3h3v7"/>',YouTube:'<path d="M3 8c0-2 1-2.500 3-2.500h12c2 0 3 .500 3 2.500v8c0 2-1 2.500-3 2.500H6c-2 0-3-.500-3-2.500zM10 9l5 3-5 3z"/>'};
const pretty=p=>{const d=String(p).replace(/\D/g,'');return d.length===10?`+91 ${d.slice(0,5)} ${d.slice(5)}`:p};
function contact(){
  const S=D.settings,set=(id,v,href)=>{const e=$(id);e.textContent=v;e.href=href};
  set('tel',pretty(S.phone),'tel:'+S.phone);
  [['rowOwner','ownerTel',S.ownerPhone],['rowKitchen','kitTel',S.kitchenPhone]].forEach(([row,id,v])=>{if(v){$(row).hidden=false;set(id,pretty(v),'tel:'+v)}});
  if(S.email){$('rowMail').hidden=false;set('mail',S.email,'mailto:'+S.email)}
  if(S.pin)$('pin').textContent=S.pin+',';if(S.near){$('near').hidden=false;$('near').textContent=S.near}
  if(S.reg)$('reg').textContent=' · '+S.reg;
  [['Instagram',S.instagram],['WhatsApp',S.whatsapp&&'https://wa.me/'+S.whatsapp],['Facebook',S.facebook],['YouTube',S.youtube]].forEach(([n,u])=>{const a=el(u?'a':'span');a.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${SOCIAL[n]}</svg>`;a.title=a.ariaLabel=n;if(u){a.href=u;a.target='_blank';a.rel='noopener'}$('social').append(a)});
  const l=el('a','btn','Get Directions ↗');l.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(S.map);l.target='_blank';l.rel='noopener';$('map').append(l);
  $('dCall').href='tel:'+S.phone;$('dWa').href='https://wa.me/'+S.whatsapp;
  document.querySelector('.legal').onclick=e=>{const k=e.target.dataset.info;if(k)info(k)}}
// Short, factual pages behind the footer links
function info(k){
  const d=$('dbody'),S=D.settings;d.textContent='';
  const pages={terms:['Terms of Service',['A booking request is confirmed only after our manager calls or messages you.','Room rates are per night. The website does not take online payment.','For changes or cancellation, contact the manager on '+pretty(S.phone)+'.']],
   privacy:['Privacy Policy',['The booking form asks for your name, phone number, dates and number of guests.','We use these details only to handle your booking.','To have your details removed, contact the manager on '+pretty(S.phone)+'.']],
   faq:['FAQ',['How do I book? Choose a room, pick your dates and send the request.','How do I reach you? Travel to Jorhat, drive to Nimati Ghat, take the ferry to Kamalabari Ghat, then continue by road to Garamur Chariali.','Do you serve tribal food? Yes, at Do:ko Okoum – The Family Restaurant.']],
   map:['Sitemap',[['Home','#home'],['Booking','#booking'],['Menu','#menu'],['Videos','#videos'],['Explore Majuli','#majuli'],['Contact','#contact']]]};
  const [t,rows]=pages[k];d.append(el('h3','',t));
  rows.forEach(r=>{if(Array.isArray(r)){const a=el('a','',r[0]);a.href=r[1];a.onclick=()=>$('dlg').close();const p=el('p');p.append(a);d.append(p)}else d.append(el('p','',r))});
  $('dlg').showModal()}
async function dates(){
  const a=$('din').value,b=$('dout').value;$('dout').min=a||today();busy=[];
  if(live&&a&&b>a){try{busy=(await(await fetch(`api.php?a=busy&in=${a}&out=${b}`)).json()).busy||[]}catch(e){}}
  drawRooms()}
(async()=>{
  try{const r=await fetch('api.php?a=data');D=await r.json();if(!D.rooms)throw 0;live=true}catch(e){D=await(await fetch('defaults.json')).json()}
  hero();drawRooms();setKitchen('tribal');contact();$('yr').textContent=new Date().getFullYear();
  const names=D.rooms.filter(r=>r.cat!=='enchanting').map(r=>r.name).join('  ✦  ')+'  ✦  ';$('marq').textContent=names+names;
  D.places.forEach(p=>{const c=reveal(el('article','card')),b=el('div','body');b.append(el('h3','',p.name),el('p','',p.text));c.append(slider(p.images,p.name),b);$('places').append(c)});
  videos();
  document.querySelectorAll('section>h2,section>.rv,.feature').forEach(reveal);
  $('din').min=$('dout').min=today();$('din').onchange=$('dout').onchange=dates;$('search').onsubmit=e=>e.preventDefault();
  $('filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;cat=b.dataset.c;[...$('filters').children].forEach(x=>x.classList.toggle('on',x===b));drawRooms()};
  $('switch').onclick=e=>{const b=e.target.closest('button');if(b)setKitchen(b.dataset.k)};
  $('q').oninput=drawMenu;$('finder').onsubmit=e=>{e.preventDefault();$('dishlist').scrollIntoView({behavior:still?'auto':'smooth'})};
  let held=0;$('rail').parentNode.addEventListener('pointerdown',()=>held=Date.now()+9000);$('rnext').onclick=step;
  if(!still)setInterval(()=>{if(document.body.classList.contains('on-menu')&&Date.now()>held&&scrollY<200)step()},3000);
  document.querySelector('.x').onclick=()=>$('dlg').close();
  const top=document.querySelector('.top'),sc=()=>{const on=document.body.classList.contains('on-menu'),bk=document.body.classList.contains('on-booking');top.classList.toggle('solid',on||bk||scrollY>60);let cur=on?'menu':bk?'booking':'';['contact'].forEach(i=>{if($(i).getBoundingClientRect().top<innerHeight*.45)cur=i});top.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+cur))};addEventListener('scroll',sc,{passive:true});addEventListener('hashchange',route);route();
})();
