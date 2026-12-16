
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
__coapCountdown(Date.UTC(2027,1,1,9,0,0));