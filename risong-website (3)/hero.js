// Hero and videos. The hero background is the first photo in D.hero, so the Manager Portal can change it.
const low=c=>Math.min(...D.rooms.filter(r=>r.cat===c).map(r=>+(r.offer||r.price)));
const SHOW=[
 {title:['Explore','Majuli’s','Serenity'],text:'Bamboo stays, tribal food and misty sunrise boat rides at Garamur Chariali.',name:'Bamboo Stay',back:'img/deck-1-back.jpg',front:'img/deck-1-front.jpg',sub:'Sewali & Keteki  ·  per night',price:()=>rs(low('bamboo')),cat:'bamboo',link:'#booking'},
 {title:['Experience','Majuli’s','Heritage'],text:'Living traditions, village walks and evenings by the hearth at Garamur Chariali.',name:'Tribal Feast',back:'img/deck-2-front.jpg',front:'img/deck-2-dance.jpg',sub:'Do:ko Okoum  ·  Majuli culture',price:()=>rs(D.menu.thalis[0][1]),cat:'all',link:'#videos'}];
function hero(){
  const root=$('home'),move=!still&&window.gsap,cardsEls=['#dback','#dfront'],foot=['#dname','#dsub','#dprice'];
  let k=0,timer,seen=true;
  const bgs=SHOW.map((s,i)=>{const d=el('div'),src=D.hero[i]||D.hero[0];if(src)d.style.backgroundImage=`url("${src}")`;$('slides').append(d);return d});
  function fill(){const s=SHOW[k];bgs.forEach((b,i)=>b.classList.toggle('on',i===k));
    $('htitle').textContent='';$('htitle').setAttribute('aria-label',s.title.join(' '));s.title.forEach(t=>{const l=el('span','',t);l.ariaHidden='true';$('htitle').append(l)});$('htext').querySelector('span').textContent=s.text;$('dback').src=s.back;$('dfront').src=s.front;$('dfront').classList.toggle('square',s.cat==='all');$('dname').textContent=s.name;$('dsub').textContent=s.sub;$('dprice').textContent=s.price();$('dlink').href=s.link}
  // as in the reference: each card grows out of a point and turns into place
  function cards(){return gsap.timeline()
    .fromTo('#dback',{scale:0,rotate:-42,xPercent:30,yPercent:4,opacity:1,filter:'brightness(1)'},{scale:1,rotate:-8,xPercent:0,yPercent:0,duration:.75,ease:'power3.out'},0)
    .fromTo('#dfront',{scale:0,rotate:38,xPercent:-25,yPercent:-10,opacity:1,filter:'brightness(1)'},{scale:1,rotate:7,xPercent:0,yPercent:0,duration:.75,ease:'power3.out'},.4)
    .fromTo(foot,{opacity:0,y:10},{opacity:1,y:0,duration:.55,stagger:.06},.35)}
  const words=()=>gsap.fromTo('#htitle span',{opacity:0,y:24,filter:'blur(18px)'},{opacity:1,y:0,filter:'blur(0px)',duration:.75,stagger:.07,ease:'power2.out',clearProps:'filter'});
  function show(i){k=(i+SHOW.length)%SHOW.length;clearTimeout(timer);
    if(!move){fill();return later()}
    gsap.timeline().to(cardsEls,{opacity:0,filter:'brightness(.2)',duration:.4,ease:'power1.in',overwrite:true}).to([...foot,'#htitle span','#htext span'],{opacity:0,duration:.35},0).add(()=>{fill();words();gsap.to('#htext span',{opacity:1,duration:.6,delay:.3});cards();later()})}
  function later(){clearTimeout(timer);if(!still)timer=setTimeout(()=>seen&&!document.hidden?show(k+1):later(),3600)}
  fill();
  if(move){
    gsap.set([...cardsEls,...foot],{opacity:0});
    gsap.timeline()
      .fromTo('#mask',{opacity:1},{opacity:0,duration:.6,ease:'power1.inOut'},.3)
      .fromTo('#slides',{filter:'blur(16px)',scale:1.1,opacity:.2},{filter:'blur(0px)',scale:1,opacity:1,duration:1,ease:'power2.out',clearProps:'filter'},.35)
      .from('.htop>*',{opacity:0,duration:.5,stagger:.08},.5)
      .fromTo('#htitle span',{opacity:0,y:24,filter:'blur(18px)'},{opacity:1,y:0,filter:'blur(0px)',duration:.75,stagger:.07,ease:'power2.out',clearProps:'filter'},.55)
      .from('#htext>*',{opacity:0,x:-14,duration:.5,stagger:.12},1.35)
      .from('#strip>label',{opacity:0,y:14,duration:.45,stagger:.08},1.75)
      .fromTo('#strip .book',{opacity:0,backgroundColor:'rgba(255,255,255,.2)'},{opacity:1,backgroundColor:'rgba(255,255,255,1)',duration:.9,clearProps:'backgroundColor'},1.7)
      .fromTo('.drawer',{clipPath:'inset(0 0 100% 0 round 22px)'},{clipPath:'inset(0 0 0% 0 round 22px)',duration:.7,ease:'power3.inOut',clearProps:'clipPath'},2.25)
      .add(cards,2.85).add(later,3.3);
  }else later();
  new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(root);
  $('prev').onclick=()=>show(k-1);$('nxt').onclick=()=>show(k+1);
  let x=null;const d=root.querySelector('.drawer');d.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});d.addEventListener('touchend',e=>{const n=e.changedTouches[0].clientX-x;if(Math.abs(n)>50)show(k+(n<0?1:-1))});
  $('dlink').onclick=()=>pick(SHOW[k].cat);
  ['hin','hout'].forEach(id=>{const i=$(id);i.onfocus=()=>{i.type='date';i.min=id==='hout'&&$('hin').value||today();try{i.showPicker()}catch(e){}};i.onblur=()=>{if(!i.value)i.type='text'}});
  $('strip').onsubmit=e=>{e.preventDefault();$('din').value=$('hin').value;$('dout').value=$('hout').value;$('gst').value=$('hg').value;pick($('hcat').value);dates();location.hash='booking';$('booking').scrollIntoView({behavior:still?'auto':'smooth'})};
}
const pick=c=>$('filters').querySelector(`[data-c="${c}"]`)?.click();
function videos(){
  const play=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.play().catch(()=>{});else e.target.pause()}),{threshold:.25});
  CLIPS.forEach(([f,h,short,head,desc,list,cta])=>{const row=el('article','vrow'),v=el('video'),b=el('div');
    v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.preload='none';v.poster=`img/v-${f}.jpg`;v.src=`vid/${f}.mp4`;v.ariaLabel=h;
    v.disablePictureInPicture=true;v.setAttribute('controlslist','nodownload noremoteplayback');v.oncontextmenu=e=>e.preventDefault();play.observe(v);
    b.append(el('h3','',h),el('p','short',short));const more=el('div','more'),btn=el('button','readmore','Read more');btn.type='button';btn.onclick=()=>{btn.textContent=b.classList.toggle('open')?'Show less':'Read more';window.ScrollTrigger&&ScrollTrigger.refresh()};if(head)more.append(el('h4','',head));more.append(el('p','',desc));
    const u=el('ul');list.forEach(x=>u.append(el('li','',x)));more.append(u);b.append(btn,more);
    if(cta){const a=el('a','btn',cta);a.href='https://wa.me/'+D.settings.whatsapp;a.target='_blank';a.rel='noopener';b.append(a)}
    row.append(v,b);$('vids').append(reveal(row))})}
