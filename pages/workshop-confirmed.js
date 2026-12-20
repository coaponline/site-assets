
(function(){
  function pad(n){return (n>9?'':'0')+n;}
  window.__coapCountdown=function(end,root){
    function tick(){var t=Math.floor(Math.max(0,end-Date.now())/1000),m=Math.floor(t/60);
      document.querySelectorAll(root?'[data-cd="'+root+'"]':'[data-cd=""]').forEach(function(c){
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

__coapCountdown(Date.UTC(2027,0,11,19,0,0));
__coapCountdown(Date.UTC(2027,0,17,23,59,0),'rp');
(function(){var bar=document.querySelector('[data-rpbar]'),hero=document.querySelector('.hero'),pass=document.getElementById('pass'),end=document.querySelector('.rp-end');if(!bar||!('IntersectionObserver' in window)){return;}
  var seen={};function upd(){bar.classList.toggle('off',!!(seen.hero||seen.pass||seen.end));}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){seen[e.target===hero?'hero':e.target===pass?'pass':'end']=e.isIntersecting;});upd();},{threshold:0});
  [hero,pass,end].forEach(function(el){if(el){io.observe(el);}});})();
__coapCurrency({GBP:{rp:'\u00a337',co:{rp:'rjMwWydM'}},USD:{rp:'$49',co:{rp:'oE4tuR29'}},EUR:{rp:'\u20ac44',co:{rp:'4mpJu2Gp'}}});
(function(){var N=[['20270111','Day one: Shoot it'],['20270112','Day two: Edit it'],['20270113','Day three: Show it']];
  var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//COAP Online//Workshop//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  N.forEach(function(n,i){L.push('BEGIN:VEVENT','UID:coap-ws-jan27-'+i+'@coaponline.com','DTSTAMP:20261216T000000Z','DTSTART:'+n[0]+'T190000Z','DTEND:'+n[0]+'T203000Z',
    'SUMMARY:Aviation Photography Workshop. '+n[1],'LOCATION:Live on Zoom','DESCRIPTION:7pm UK\\, 90 minutes. Your Zoom link is in your confirmation email.',
    'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:Starting in 15 minutes','END:VALARM','END:VEVENT');});
  L.push('END:VCALENDAR');var uri='data:text/calendar;charset=utf-8,'+encodeURIComponent(L.join('\r\n'));
  document.querySelectorAll('[data-ics]').forEach(function(a){a.href=uri;a.setAttribute('download','aviation-photography-workshop.ics');});})();
