
(function(){
  function pad(n){return (n>9?'':'0')+n;}
  window.__coapCountdown=function(end,root){
    function tick(){var t=Math.floor(Math.max(0,end-Date.now())/1000),m=Math.floor(t/60);
      (root||document).querySelectorAll('[data-cd]').forEach(function(c){
        c.querySelector('.d').textContent=pad(Math.floor(m/1440));c.querySelector('.h').textContent=pad(Math.floor((m%1440)/60));
        c.querySelector('.m').textContent=pad(m%60);var s=c.querySelector('.s');if(s){s.textContent=pad(t%60);}});}
    tick();setInterval(tick,1000);};
  window.__coapCurrency=function(P){
    function set(c){var p=P[c];if(!p){return;}
      document.querySelectorAll('[data-p]').forEach(function(el){var k=el.getAttribute('data-p');if(p[k]!==undefined){el.textContent=p[k];}});
      document.querySelectorAll('[data-co]').forEach(function(a){var k=a.getAttribute('data-co');if(p.co&&p.co[k]){a.href='https://www.coaponline.com/offers/'+p.co[k]+'/checkout';}});
      document.querySelectorAll('.seg [data-cur]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-cur')===c?'true':'false');});
      try{localStorage.setItem('apa-cur',c);}catch(e){}}
    document.querySelectorAll('.seg [data-cur]').forEach(function(b){b.addEventListener('click',function(){set(b.getAttribute('data-cur'));});});
    var saved=null;try{saved=localStorage.getItem('apa-cur');}catch(e){}
    if(!saved){var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}
      if(tz.indexOf('America/')===0){saved='USD';}else if(tz.indexOf('Europe/')===0){saved=tz==='Europe/London'?'GBP':'EUR';}}
    set(saved||'GBP');};
  var els=[].slice.call(document.querySelectorAll('.step,.day,.offer,.vid,.head'));
  if('IntersectionObserver' in window){els.forEach(function(e){e.classList.add('reveal');});
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
    els.forEach(function(e){io.observe(e);});}
})();

;

__coapCountdown(Date.UTC(2027,0,17,23,59,0));
__coapCurrency({GBP:{rp:'\u00a337',co:{rp:'rjMwWydM'}},USD:{rp:'$49',co:{rp:'oE4tuR29'}},EUR:{rp:'\u20ac44',co:{rp:'4mpJu2Gp'}}});
document.querySelectorAll('[data-after]').forEach(function(s){if(Date.now()>=Date.parse(s.getAttribute('data-after'))||/[?&]preview=1/.test(location.search)){s.hidden=false;}});
/* Replay embeds: paste each Bunny embed URL here once the evening's recording is up. */
var REPLAYS={1:'',2:'',3:''};
Object.keys(REPLAYS).forEach(function(k){var u=REPLAYS[k],f=document.querySelector('[data-replay="'+k+'"]');if(!u||!f){return;}
  f.innerHTML='<iframe src="'+u+'" title="Workshop replay, day '+k+'" loading="lazy" style="border:0;position:absolute;inset:0;width:100%;height:100%" allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture" allowfullscreen></iframe>';});
if(Date.now()>Date.UTC(2027,0,17,23,59,0)){document.querySelectorAll('[data-replay]').forEach(function(f){f.querySelector('.soon')&&(f.querySelector('.soon span').textContent='The free replays have come down. The Replay Pass keeps them for good.');});}
