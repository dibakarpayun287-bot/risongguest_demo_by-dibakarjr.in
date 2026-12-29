// Scroll animation, including the 3D card effects. The site still works if any library is missing.
(()=>{
if(!window.gsap||!window.ScrollTrigger||still)return;
gsap.registerPlugin(ScrollTrigger);
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches,P=1100;
const once=(trigger,start='top 88%')=>({trigger,start,once:true});
const bar=document.createElement('div');bar.className='progress';document.body.append(bar);
gsap.to(bar,{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:.3}});
// hero tips back in 3D as you scroll away
gsap.to('.frame',{rotationX:24,scale:.88,opacity:.35,transformPerspective:P,transformOrigin:'50% 100%',ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
// headings and text swing up
gsap.utils.toArray('section:not(#videos)>h2,section>.eyebrow,#majuli>p:not(.eyebrow)').forEach(h=>{h.classList.remove('rv');
  gsap.from(h,{y:70,rotationX:-70,opacity:0,transformPerspective:700,transformOrigin:'50% 100%',duration:1,ease:'power3.out',clearProps:'all',scrollTrigger:once(h,'top 92%')})});
gsap.from('.big b',{yPercent:80,rotationX:-90,opacity:0,transformPerspective:700,transformOrigin:'50% 100%',duration:1,ease:'back.out(1.4)',stagger:.14,scrollTrigger:once('.big','top 95%')});
['.fcols>div','.copy>*'].forEach(s=>gsap.from(s,{y:50,rotationX:-45,opacity:0,transformPerspective:P,duration:.8,stagger:.12,ease:'power2.out',clearProps:'all',scrollTrigger:once(s.split('>')[0],'top 98%')}));
gsap.to('#bigimg',{rotate:120,ease:'none',scrollTrigger:{trigger:'.stage',start:'top top',end:'bottom top',scrub:1}});
// cards, videos and dishes are drawn by app.js, so decorate them as they appear
function words(h,scrollTrigger){
  const text=h.textContent;h.setAttribute('aria-label',text);h.textContent='';
  const w=text.split(' ').map((x,i)=>{const n=document.createElement('span');n.textContent=x;n.style.display='inline-block';n.setAttribute('aria-hidden','true');if(i)h.append(' ');h.append(n);return n});
  gsap.fromTo(w,{y:70,rotationX:-100,opacity:0},{y:0,rotationX:0,opacity:1,transformPerspective:600,transformOrigin:'50% 100%',ease:'back.out(1.6)',stagger:.25,scrollTrigger});
}
{const h=document.querySelector('#videos>h2');if(h){h.classList.remove('rv');words(h,{trigger:h,start:'top 96%',end:'top 55%',scrub:.5})}}
const seen=new WeakSet();
const fresh=sel=>[...document.querySelectorAll(sel)].filter(x=>!seen.has(x)&&seen.add(x));
function decorate(){
  // Explore Majuli: each card flies in from depth and follows the scroll, both ways
  fresh('#places .card').forEach((c,i)=>{c.classList.remove('rv');c.style.transition='none';
    gsap.fromTo(c,{y:160,z:-320,rotationX:52,rotationY:i%2?-34:34,opacity:0},{y:0,z:0,rotationX:0,rotationY:0,opacity:1,transformPerspective:P,ease:'power2.out',scrollTrigger:{trigger:c.parentNode,start:()=>'top+='+c.offsetTop+' bottom',end:()=>'top+='+(c.offsetTop+Math.min(c.offsetHeight,innerHeight*.6))+' bottom',scrub:.6,invalidateOnRefresh:true}})});
  fresh('#rooms .card').forEach(c=>{c.classList.remove('rv');c.style.transition='none';
    gsap.from(c,{y:90,rotationX:35,rotationY:-14,opacity:0,transformPerspective:P,duration:.9,ease:'power3.out',clearProps:'transform,opacity',onComplete:()=>{c.style.transition='';if(fine&&window.VanillaTilt)VanillaTilt.init(c,{max:7,speed:600,glare:true,'max-glare':.25,scale:1.02})},scrollTrigger:once(c,'top 95%')})});
  // Experience videos: title words flip up and the video swings in, tied to the scroll both ways
  const tie=(trigger,start,end)=>({trigger,start,end,scrub:.5,invalidateOnRefresh:true});
  fresh('.vrow').forEach(r=>{r.classList.remove('rv');r.style.transition='none';
    const v=r.firstElementChild,t=r.lastElementChild,h=t.querySelector('h3'),phone=innerWidth<=700;
    gsap.fromTo(v,{x:phone?-60:-180,rotationY:65,rotationZ:-6,scale:.75,opacity:0},{x:0,rotationY:0,rotationZ:0,scale:1,opacity:1,transformPerspective:P,ease:'power1.out',scrollTrigger:tie(r,'top bottom','top 35%')});
    words(h,tie(h,'top 96%','top 55%'));
    [...t.children].filter(x=>x!==h).forEach(x=>gsap.fromTo(x,{y:60,rotationX:-55,opacity:0},{y:0,rotationX:0,opacity:1,transformPerspective:700,ease:'power1.out',scrollTrigger:tie(x,'top 98%','top 72%')}))});
  const d=fresh('.dish');d.forEach(x=>{x.style.animation='none';x.style.transition='none'});
  if(d.length){gsap.set(d,{opacity:0,y:60,rotationX:-50,transformPerspective:800});
    ScrollTrigger.batch(d,{once:true,start:'top 92%',onEnter:b=>gsap.to(b,{opacity:1,y:0,rotationX:0,duration:.7,ease:'back.out(1.5)',stagger:.08,clearProps:'all'})})}
}
let wait;const later=()=>{clearTimeout(wait);wait=setTimeout(()=>{decorate();ScrollTrigger.refresh()},120)};
['rooms','places','dishes','vids'].forEach(id=>{const n=document.getElementById(id);n&&new MutationObserver(later).observe(n,{childList:true})});
addEventListener('hashchange',later);addEventListener('load',later);later();
if(fine)document.addEventListener('pointermove',e=>{
  document.querySelectorAll('.badge,.go').forEach(b=>{const r=b.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,near=Math.hypot(x,y)<110;
    gsap.to(b,{x:near?x*.25:0,y:near?y*.25:0,duration:.4,overwrite:'auto'})})},{passive:true});
new MutationObserver(()=>{if(window.confetti&&document.querySelector('#dbody h3')?.textContent.startsWith('Request sent')){
  const c=document.createElement('canvas');c.className='party';document.getElementById('dlg').append(c);
  confetti.create(c,{resize:true})({particleCount:140,spread:90,origin:{y:.7}});setTimeout(()=>c.remove(),3500)}}).observe(document.getElementById('dbody'),{childList:true});
})();
