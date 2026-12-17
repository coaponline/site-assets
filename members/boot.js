/* COAP new look on Kajabi's OWN member pages: course front pages, modules, lessons (and later the library and login).
   Loaded only when the switch is on in this browser (see members/loader.js, pasted into each theme's script box).
   Kajabi still draws every page. This script reads what Kajabi drew, rebuilds it in the mock's layout
   (learn.html, course.html, lesson.html in the site mock) and moves Kajabi's own working parts into it:
   the video player, Complete, downloads and the comments. Kajabi's own styles are switched off on these pages.
   If anything fails, the page is put back exactly as Kajabi drew it. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  var CDN = 'https://coaponline.github.io/site-assets/';
  var VER = Math.floor(Date.now() / 6e5);          /* changes every 10 minutes, like GitHub Pages' cache */
  function uncloak() { ['coap-nl-cloak', 'coap-nl-cloak0'].forEach(function (id) { var c = d.getElementById(id); if (c) c.parentNode.removeChild(c); }); }   /* cloak0: the early cover from the site's header code (members/head-cloak.html) */

  /* ---------- which page is this ---------- */
  var P = location.pathname.replace(/\/+$/, '') || '/', m, kind = null, prod = null, catId = null, postId = null;
  if ((m = P.match(/^\/products\/([^/]+)(?:\/categories\/(\d+)(?:\/posts\/(\d+))?)?$/)) && m[1] !== 'communities') {
    prod = m[1]; catId = m[2] || null; postId = m[3] || null;
    kind = postId ? 'lesson' : catId ? 'module' : 'course';
  }
  else if (P === '/library') kind = 'library';
  else if (P === '/login') kind = 'login';
  else if (P === '/blog') kind = 'blog';
  else if (/^\/blog\/[^/]+$/.test(P)) kind = 'post';
  else if (P === '/privacy-terms') kind = 'legal';
  if (!kind) { uncloak(); return; }
  /* The Ambassadors course has one page that matters: the writing page. Kajabi sends people to the course's front page after they log in,
     so the front page (and its one module) pass them straight on. */
  if (prod === 'ambassadors' && !postId) { location.replace('/products/ambassadors/categories/2161118010/posts/2201939021' + location.hash); return; }
  var LR = prod === 'learning-resources';          /* the Lessons course: its modules are grouped under the mock's shelves */

  /* ---------- names: what the site says now (site/map.html, "Old name, new name") ---------- */
  var RENAME = {
    'Learning Resources': 'Lessons', 'Edit Like A Pro': 'Lightroom masterclass', 'Create Like A Boss': 'Photoshop masterclass',
    'Showcase Like An Expert': 'The Portfolio Series', 'Write Like A Hero': 'Writing', 'Shoot Like An Ace': 'Shoot Like An Ace',
    'Live Workshop Replays': 'Live workshop replays', 'Light The Burners Blueprint': 'Guides and cheatsheets'
  };
  var SHELVES = [['shoot', 'Shoot it', /shoot/i], ['edit', 'Edit it', /edit like|create like/i], ['show', 'Show it', /showcase|write like/i], ['more', 'More', /[\s\S]/]];
  function nm(t) {
    t = (t || '').replace(/\s+/g, ' ').trim();
    if (RENAME[t]) return RENAME[t];
    var mm = t.match(/^Module\s*(\d+)\s*[-–—:]\s*(.+)$/i);
    return mm ? mm[1] + '. ' + mm[2].trim() : t;
  }
  function shelfOf(title) { for (var i = 0; i < SHELVES.length; i++) if (SHELVES[i][2].test(title)) return SHELVES[i]; return SHELVES[3]; }

  /* ---------- small helpers ---------- */
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  /* text only, without the hidden titles inside Kajabi's SVG icons ("video lesson icon ... Created with Sketch.") */
  function txt(e) {
    if (!e) return '';
    var t = '', w = d.createTreeWalker(e, 4, null), n;
    while ((n = w.nextNode())) if (!(n.parentNode && n.parentNode.closest && n.parentNode.closest('svg,style,script'))) t += n.nodeValue + ' ';
    return t.replace(/\s+/g, ' ').trim();
  }
  function rel(h) { return (h || '').replace(/^https?:\/\/[^/]+/, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function idOf(h, k) { var r = (h || '').match(new RegExp(k + '/(\\d+)')); return r ? r[1] : null; }
  function pct(e) { var r = e && (e.className || '').match(/progress-icon-(\d+)/); return r ? +r[1] : 0; }
  function addCSS(href) {
    return new Promise(function (ok) {
      var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.setAttribute('data-coap', '');
      l.onload = l.onerror = function () { ok(); }; d.head.appendChild(l); setTimeout(ok, 4000);
    });
  }
  function addJS(src) {
    return new Promise(function (ok) { var s = d.createElement('script'); s.src = src; s.onload = s.onerror = function () { ok(); }; d.head.appendChild(s); });
  }

  /* ---------- Kajabi's outline (the sidebar on every course page): categories, sub-categories, lessons ---------- */
  function outline() {
    var o = $('.product-outline'), cats = [], c = null, s = null, all = [];
    if (!o) return { cats: cats, posts: all };
    [].forEach.call(o.children, function (e) {
      if (e.matches('h3.product-outline-category')) {
        var a = $('a', e); c = { title: txt(e), href: a ? rel(a.getAttribute('href')) : null, id: a ? idOf(a.getAttribute('href'), 'categories') : null, subs: [], posts: [] };
        s = null; cats.push(c);
      } else if (e.matches('h3.product-outline-subcategory')) {
        var b = $('a', e); s = { title: txt(e), href: b ? rel(b.getAttribute('href')) : null, id: b ? idOf(b.getAttribute('href'), 'categories') : null, posts: [], parent: c };
        if (c) c.subs.push(s);
      } else if (e.matches('a.product-outline-post')) {
        var h = e.getAttribute('href'), p = { title: txt(e), href: rel(h), id: idOf(h, 'posts'), cat: c, sub: s };
        if (c) c.posts.push(p); if (s) s.posts.push(p); all.push(p);
      }
    });
    return { cats: cats, posts: all };
  }
  function findCat(o, id) {
    for (var i = 0; i < o.cats.length; i++) {
      var c = o.cats[i]; if (c.id === id) return { cat: c, sub: null };
      for (var j = 0; j < c.subs.length; j++) if (c.subs[j].id === id) return { cat: c, sub: c.subs[j] };
    }
    return { cat: null, sub: null };
  }

  /* ---------- the outline column (learn.html / course.html / lesson.html: .el-side) ---------- */
  function sideHTML(o, here, home, title) {
    var h = '<details class="el-side" open><summary>' + esc(title) + '</summary><nav class="el-out" aria-label="Every shelf and module">' +
      '<a class="home" href="' + esc(home) + '"' + (kind === 'course' ? ' aria-current="page"' : '') + '><i data-icon="grid"></i>All lessons</a>';
    function item(c) {
      var open = here.cat === c;
      if (c.subs.length) {
        return '<details' + (open ? ' open' : '') + '><summary>' + esc(nm(c.title)) + '<small>' + c.posts.length + '</small></summary><div>' +
          '<a href="' + esc(c.href) + '"' + (open && !here.sub && !here.post ? ' aria-current="page"' : '') + '>Everything in ' + esc(nm(c.title)) + '</a>' +
          c.subs.map(function (s) {
            var cur = here.sub === s;
            return '<a href="' + esc(s.href) + '"' + (cur && !here.post ? ' aria-current="page"' : '') + '>' + esc(nm(s.title)) + '<small>' + s.posts.length + '</small></a>' +
              (cur && here.post ? lessons(s.posts) : '');
          }).join('') + '</div></details>';
      }
      if (open && here.post && c.posts.length <= 60) {
        return '<details open><summary>' + esc(nm(c.title)) + '<small>' + c.posts.length + '</small></summary>' + lessons(c.posts) + '</details>';
      }
      return '<a href="' + esc(c.href) + '"' + (open && !here.post ? ' aria-current="page"' : '') + '>' + esc(nm(c.title)) + '<small>' + c.posts.length + '</small></a>';
    }
    function lessons(ps) {
      return '<div class="el-ls">' + ps.map(function (p) {
        return '<a href="' + esc(p.href) + '"' + (p === here.post ? ' aria-current="page"' : '') + '><span>' + esc(p.title) + '</span></a>';
      }).join('') + '</div>';
    }
    if (LR) {
      var used = [];
      SHELVES.forEach(function (sh) {
        var list = o.cats.filter(function (c) { return used.indexOf(c) < 0 && sh[2].test(c.title); });
        if (!list.length) return; list.forEach(function (c) { used.push(c); });
        h += '<h3>' + sh[1] + '</h3>' + list.map(item).join('');
      });
    } else {
      h += '<h3>In this course</h3>' + o.cats.map(item).join('');
    }
    return h + '</nav></details>';
  }

  /* ---------- course front page: learn.html (photo header, shelf buttons, one shelf at a time, Carry on rail) ---------- */
  function fetchDoc(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) { return new DOMParser().parseFromString(t, 'text/html'); }).catch(function () { return null; });
  }
  function catData(doc) {
    if (!doc) return { done: 0, total: 0, items: [] };
    var st = txt($('.category-progress-stats', doc)).match(/(\d+)\s*\/\s*(\d+)/);
    return {
      done: st ? +st[1] : 0, total: st ? +st[2] : 0,
      items: $$('.category-outline > a.category-post', doc).map(function (a) {
        var h = a.getAttribute('href'), i = $('img', a);
        return { href: rel(h), isSub: !/\/posts\//.test(h), title: txt($('.category-post-title', a)), img: i ? i.getAttribute('src') : '', p: pct($('.progress-icon', a)) };
      })
    };
  }
  var LSHELVES = [['shoot', 'Shoot it', /shoot/i], ['edit', 'Edit it', /edit like|create like/i], ['show', 'Show it', /showcase|write like/i], ['replays', 'Replays', /replay/i], ['tutorials', 'Tutorials', /tutorial/i], ['deep-dives', 'Deep dives', /deep dive/i], ['guides', 'Guides', /[\s\S]/]];
  function stateText(done, total) { return !done ? 'Not started' : done >= total ? 'Watched' : done + ' of ' + total; }
  function coursePage(o, prodTitle) {
    var sub = txt($('.dashboard-welcome-subtitle')), all = +((sub.match(/(\d+)\s*%/) || [0, 0])[1]);
    var resume = $('a.dashboard-welcome-btn'), rhref = resume ? rel(resume.getAttribute('href')) : '';
    var cimg = {}; $$('a.category').forEach(function (a) { var i = $('img', a); cimg[idOf(a.getAttribute('href'), 'categories')] = i ? i.getAttribute('src') : ''; });
    return Promise.all(o.cats.map(function (c) { return c.href ? fetchDoc(c.href) : Promise.resolve(null); })).then(function (docs) {
      var data = {}, imgOf = {};
      o.cats.forEach(function (c, i) { data[c.id] = catData(docs[i]); data[c.id].items.forEach(function (x) { imgOf[x.href] = x; }); });
      var bar = function (done, total) { var w = total ? Math.round(done / total * 100) : 0; return '<span class="p"><span class="el-bar"><i style="width:' + w + '%"></i></span>' + stateText(done, total) + '</span>'; };
      var card = function (href, img, title, m, p) {
        return '<a class="ln-c" href="' + esc(href) + '"><figure class="el-ph">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : '') +
          (p >= 100 ? '<span class="el-tick done"><span class="vh">Watched</span></span>' : '') + '</figure>' +
          '<span class="pad"><b>' + esc(title) + '</b>' + (m ? '<span class="m">' + esc(m) + '</span>' : '') + (p > 0 && p < 100 ? '<span class="p"><span class="el-bar"><i style="width:' + p + '%"></i></span>In progress</span>' : '') + '</span></a>';
      };
      var shelves = [], used = [];
      (LR ? LSHELVES : [['modules', 'In this course', /[\s\S]/]]).forEach(function (sh) {
        var list = o.cats.filter(function (c) { return used.indexOf(c) < 0 && sh[2].test(c.title); });
        if (list.length) { list.forEach(function (c) { used.push(c); }); shelves.push({ key: sh[0], title: sh[1], cats: list }); }
      });
      var sec = shelves.map(function (sh) {
        var n = sh.cats.reduce(function (t, c) { return t + c.posts.length; }, 0), body = '', note = n + ' lesson' + (n === 1 ? '' : 's');
        if (sh.key === 'edit') {
          note = n + ' lessons in ' + (sh.cats.length === 2 ? 'two courses' : sh.cats.length + ' courses');
          body = '<div class="ln-wide">' + sh.cats.map(function (c) {
            var dd = data[c.id];
            return '<div class="ln-m"><figure class="el-ph">' + (cimg[c.id] ? '<img src="' + esc(cimg[c.id]) + '" alt="" loading="lazy">' : '') + '</figure><div class="pad">' +
              '<h3 class="caps"><a href="' + esc(c.href) + '">' + esc(nm(c.title)) + '</a></h3><span class="m">' + c.posts.length + ' lessons' + (c.subs.length ? ' in ' + c.subs.length + ' parts' : '') + '.</span>' +
              bar(dd.done, dd.total || c.posts.length) +
              (c.subs.length ? '<ol>' + c.subs.map(function (s) {
                var x = imgOf[s.href] || {};
                return '<li><a href="' + esc(s.href) + '"><span class="el-tick' + (x.p >= 100 ? ' done' : '') + '"></span>' + esc(nm(s.title)) + '<small>' + s.posts.length + '</small></a></li>';
              }).join('') + '</ol>' : '') + '</div></div>';
          }).join('') + '</div>';
        } else if (sh.key === 'tutorials' || sh.key === 'deep-dives') {
          var dive = sh.key === 'deep-dives', c0 = sh.cats[0], every = [];
          sh.cats.forEach(function (c) { every = every.concat(data[c.id].items.filter(function (x) { return !x.isSub; })); });
          note = dive ? n + ' so far, a new one every Sunday' : 'Weekly aviation insight. A new one every Tuesday';
          body = (dive ? '<div class="dd-who"><span class="dd-av" aria-hidden="true">SW</span><p><b>Steven Wilson</b> <i class="tier amb">Ambassador</i><br>Step-by-step edits in Lightroom and Photoshop, written for members. Ask him anything in the comments on each one.</p></div>' : '') +
            '<div class="ln-cards">' + every.slice(0, 6).map(function (x) { var id = idOf(x.href, 'posts'); return card(x.href, x.img || (dive ? '' : CDN + 'tutorials/' + id + '.jpg'), x.title, '', x.p).replace('<figure class="el-ph">', '<figure class="el-ph"' + (dive && !x.img ? ' data-ddthumb="' + esc(x.href) + '"' : '') + '>'); }).join('') + '</div>' +
            (every.length > 6 ? '<p class="dd-all"><a class="tlink" href="' + esc(c0.href) + '">See all ' + every.length + ' ' + (dive ? 'deep dives' : 'tutorials') + '</a></p>' : '') + (dive ? '<p class="dd-send" data-dd-send hidden><a class="btn dark sm" href="/products/ambassadors"><i data-icon="pen"></i>Write a deep dive</a><span>Ambassadors only</span></p>' : '');
        } else {
          var cards = [];
          sh.cats.forEach(function (c) {
            if (c.subs.length) c.subs.forEach(function (s) { var x = imgOf[s.href] || {}; cards.push(card(s.href, x.img || cimg[c.id], nm(s.title), s.posts.length + ' ' + (sh.key === 'replays' ? 'replays' : 'lessons'), x.p || 0)); });
            else if (sh.key === 'shoot') data[c.id].items.filter(function (x) { return !x.isSub; }).forEach(function (x) { cards.push(card(x.href, x.img, x.title, '', x.p)); });
            else { var dd = data[c.id]; cards.push(card(c.href, cimg[c.id], nm(c.title), c.posts.length + ' ' + (/podcast/i.test(c.title) ? 'episodes' : /burner|guide/i.test(c.title) ? 'downloads' : 'lessons'), dd.total ? Math.round(dd.done / dd.total * 100) : 0)); }
          });
          if (sh.key === 'replays') note = sh.cats.reduce(function (t, c) { return t + c.posts.length; }, 0) + ' replays';
          body = '<div class="ln-cards">' + cards.join('') + '</div>';
        }
        return '<section id="' + sh.key + '" aria-labelledby="ln-' + sh.key + '-t"><div class="ln-h"><h2 class="caps" id="ln-' + sh.key + '-t">' + esc(sh.title) + '</h2><p>' + esc(note) + '</p></div>' + body + '</section>';
      }).join('');
      var doors = shelves.length > 1 ? '<div class="ln-pick"><h2 class="caps" id="ln-pick-t">Browse the learning</h2><p>Pick one to see what\'s in it.</p></div><nav class="ln-doors" aria-labelledby="ln-pick-t">' + shelves.map(function (sh) {
        var c = sh.cats[0], n = sh.cats.reduce(function (t, x) { return t + x.posts.length; }, 0);
        return '<a href="#' + sh.key + '" data-shelf="' + sh.key + '">' + (LR ? '<img class="bdg" src="' + CDN + 'members/doors/' + sh.key + '.svg" alt="">' : cimg[c.id] ? '<img src="' + esc(cimg[c.id]) + '" alt="" loading="lazy">' : '') + '<span><b>' + esc(sh.title) + '</b><small>' + n + ' ' + (sh.key === 'replays' ? 'replays' : sh.key === 'tutorials' ? 'tutorials' : sh.key === 'deep-dives' ? 'deep dives' : 'lessons') + '</small></span></a>';
      }).join('') + '</nav>' : '';
      var rp = o.posts.filter(function (p) { return p.href === rhref; })[0], rx = imgOf[rhref] || {};
      var go = resume ? '<a class="ln-go el-dark" href="' + esc(rhref) + '" id="resume"><figure class="el-ph">' + (rx.img ? '<img src="' + esc(rx.img) + '" alt="">' : '') + '</figure>' +
        '<span class="tx"><span class="kick">' + (all ? 'Carry on where you stopped' : 'Start here') + '</span><b>' + esc(rp ? rp.title : 'Your next lesson') + '</b>' +
        (rp ? '<span class="m">' + esc(nm((rp.sub || rp.cat || {}).title || '')) + '</span>' : '') +
        '<span class="row"><span class="el-bar"><i style="width:' + all + '%"></i></span>' + all + '% of ' + (LR ? 'the library' : 'this course') + ' watched</span>' +
        '<span class="btn sm"><i data-icon="play"></i>' + (all ? 'Carry on' : 'Start') + '</span></span></a>' : '';
      var first = o.cats[0];
      var lib = first ? '<div class="ln-lib"><h2 class="caps">' + (LR ? 'The full library' : 'Every lesson') + '</h2><p>All ' + o.posts.length + ' lessons, by ' + (LR ? 'course and ' : '') + 'module, with what you\'ve watched ticked off.</p><a class="btn dark sm" href="' + esc(first.href) + '"><i data-icon="grid"></i>' + (LR ? 'Open the library' : 'See every lesson') + '</a></div>' : '';
      var hero = LR ? '<section class="mh"><div class="mh-sky" aria-hidden="true"></div><img class="mh-ph" src="' + CDN + 'assets/shoot-f16.webp" alt="" fetchpriority="high"><div class="mh-in"><div class="mh-tx">' +
          '<p class="mtag"><b>Learn</b><span>Lessons and replays</span></p><h1 class="caps">Learn to shoot it, <em>edit it and show it</em></h1>' +
          '<p class="mh-sub">Masterclasses, Lightroom and Photoshop from Rich and Tom, plus every live replay.</p></div></div></section>'
        : '<section class="mh"><div class="mh-sky" aria-hidden="true"></div>' + (cimg[(o.cats[0] || {}).id] ? '<img class="mh-ph" src="' + esc(cimg[o.cats[0].id]) + '" alt="">' : '') + '<div class="mh-in"><div class="mh-tx"><p class="mtag"><b>Learn</b><span>' + o.posts.length + ' lessons</span></p><h1 class="caps">' + esc(nm(prodTitle)) + '</h1></div></div></section>';
      return hero + '<div class="el"><div class="el-main"><div class="ln-cols"><div class="ln-colmain">' + doors + sec + '</div><aside class="ln-rail" aria-label="Your lessons">' + go + lib + '</aside></div></div></div>';
    });
  }
  /* Tutorials and deep dives have no Kajabi poster. A tutorial's image is filed under its lesson number; a deep dive's cover is read from the lesson, once, and remembered. */
  function lessonThumbs(main) {
    $$('.el-ph img[src*="/tutorials/"]', main).forEach(function (im) { im.addEventListener('error', function () { im.remove(); }); });
    var known = {}, queue = Promise.resolve(); try { known = JSON.parse(localStorage.getItem('coap-dd-thumbs') || '{}') || {}; } catch (e) {}
    /* a part of a course has no image of its own in Kajabi: it borrows its first lesson's */
    $$('[data-ddthumb], [data-subthumb]', main).forEach(function (fig) {
      var sub = fig.hasAttribute('data-subthumb'), h = fig.getAttribute(sub ? 'data-subthumb' : 'data-ddthumb');
      function put(src) { if (src) fig.insertAdjacentHTML('afterbegin', '<img src="' + esc(src) + '" alt="" loading="lazy">'); }
      if (known[h]) return put(known[h]);
      queue = queue.then(function () { return fetchDoc(h); }).then(function (doc) {
        var im = doc && (sub ? $('.category-outline > a.category-post img', doc) : ($('.dd-cover img', doc) || $('section.dd img', doc) || $('.post-body img', doc))), src = im ? im.getAttribute('src') : '';
        if (!src) return;
        known[h] = src; try { localStorage.setItem('coap-dd-thumbs', JSON.stringify(known)); } catch (e) {}
        put(src);
      }).catch(function () {});
    });
  }
  /* Ambassadors also get "Write" links in the profile menu, on every member page. Whether someone is an ambassador is asked of Kajabi
     (can they open the Ambassadors course?) at most twice a day per browser, and remembered. Nobody else sees the links. */
  function ambMenu() {
    var KEY = 'coap-amb', c = null;
    try { c = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    function draw(href) {
      if (!href) return;
      var tries = 0, iv = setInterval(function () {
        var m = document.querySelector('.hdr .menu.mm');
        if (!m) { if (++tries > 40) clearInterval(iv); return; }
        clearInterval(iv); if (m.querySelector('.mm-amb')) return;
        var at = [].filter.call(m.querySelectorAll('h3'), function (h) { return /your account/i.test(h.textContent); })[0]; if (!at) return;
        var ic = (window.COAP && window.COAP.icon) ? window.COAP.icon('pen') : '';
        at.insertAdjacentHTML('beforebegin', '<h3 class="mm-amb">Ambassadors</h3><a href="' + href + '#blog">' + ic + 'Write a blog post</a><a href="' + href + '">' + ic + 'Write a deep dive</a>');
      }, 300);
    }
    if (c && c.t && Date.now() - c.t < 432e5) { draw(c.h); return; }
    fetch('/products/ambassadors', { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok || !/\/products\/ambassadors\/?$/.test(new URL(r.url).pathname)) return '';
      return r.text();
    }).then(function (t) {
      var a = t ? new DOMParser().parseFromString(t, 'text/html').querySelector('a[href*="/posts/2201939021"]') : null, href = a ? rel(a.getAttribute('href')) : '';
      try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), h: href })); } catch (e) {}
      draw(href);
    }).catch(function () {});
  }
  ambMenu();
  /* Ambassadors (people Kajabi lets into the Ambassadors course) get a way into their send page from the Deep dives shelf. Nobody else sees it. */
  function sendLink(main) {
    var slots = $$('[data-dd-send]', main); if (!slots.length) return;
    fetch('/products/ambassadors', { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok || !/\/products\/ambassadors\/?$/.test(new URL(r.url).pathname)) return '';
      return r.text();
    }).then(function (t) {
      if (!t) return;
      var a = $('a[href*="/posts/2201939021"]', new DOMParser().parseFromString(t, 'text/html')), href = a ? rel(a.getAttribute('href')) : '';
      slots.forEach(function (p) { if (href) $('a', p).setAttribute('href', href); p.hidden = false; });
    }).catch(function () {});
  }
  function shelvesOneAtATime(main) {
    var ids = $$('.ln-colmain > section[id]', main).map(function (s) { return s.id; }); if (ids.length < 2) return;
    function show(id, jump) {
      if (ids.indexOf(id) < 0) id = ids[0];
      ids.forEach(function (x) { var el = d.getElementById(x); if (el) el.hidden = x !== id; });
      $$('[data-shelf]', main).forEach(function (a) { if (a.getAttribute('data-shelf') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (jump) { var dr = $('.ln-doors', main); if (dr) dr.scrollIntoView({ block: 'start' }); }
    }
    main.addEventListener('click', function (e) { var a = e.target.closest ? e.target.closest('[data-shelf]') : null; if (a) { e.preventDefault(); history.replaceState(null, '', '#' + a.getAttribute('data-shelf')); show(a.getAttribute('data-shelf')); } });
    show(location.hash.slice(1), !!location.hash);
  }

  /* ---------- a module (Kajabi category or sub-category): course.html ---------- */
  function modulePage(o, here) {
    var title = txt($('.category-banner-title')) || (here.sub || here.cat || {}).title || '';
    var bimg = $('img.category-banner-img'), stats = txt($('.category-progress-stats'));
    var st = stats.match(/(\d+)\s*\/\s*(\d+)/), done = st ? +st[1] : 0, total = st ? +st[2] : 0;
    var items = $$('.category-outline > a.category-post').map(function (a) {
      var h = a.getAttribute('href'), i = $('img', a);
      return { href: rel(h), isSub: !/\/posts\//.test(h), title: txt($('.category-post-title', a)), img: i ? i.getAttribute('src') : '', p: pct($('.progress-icon', a)) };
    });
    var lessons = items.filter(function (x) { return !x.isSub; }), subs = items.filter(function (x) { return x.isSub; });
    var next = lessons.filter(function (x) { return x.p < 100; })[0] || lessons[0];
    var kick = '';
    if (here.sub) {
      var k = here.cat.subs.indexOf(here.sub);
      kick = (LR ? shelfOf(here.cat.title)[1] + '. ' : '') + nm(here.cat.title) + ', part ' + (k + 1) + ' of ' + here.cat.subs.length + '.';
    } else if (here.cat) kick = LR ? shelfOf(here.cat.title)[1] + '.' : '';
    /* the catch-all shelf has no name worth printing; tutorials and deep dives say what they are */
    var isTut = LR && here.cat && /tutorial/i.test(here.cat.title), isDive = LR && here.cat && /deep dive/i.test(here.cat.title);
    if (isTut) kick = 'Weekly aviation insight. A new one every Tuesday.';
    else if (isDive) kick = 'Step-by-step edits from Steven Wilson. A new one every Sunday.';
    else if (LR && here.cat && shelfOf(here.cat.title)[0] === 'more') kick = here.sub ? nm(here.cat.title) + ', part ' + (here.cat.subs.indexOf(here.sub) + 1) + ' of ' + here.cat.subs.length + '.' : '';
    /* neither has a Kajabi poster: a tutorial's image is filed under its lesson number, a deep dive's cover is read from the lesson */
    if (isTut) lessons.forEach(function (x) { if (!x.img) x.img = CDN + 'tutorials/' + idOf(x.href, 'posts') + '.jpg'; });
    var topImg = bimg ? bimg.getAttribute('src') : isTut && lessons[0] ? lessons[0].img : '';
    var w = total ? Math.round(done / total * 100) : 0;
    var h = '<div class="cs-top" id="module"><div class="tx">' + (kick ? '<span class="kick">' + esc(kick) + '</span>' : '') +
      '<h1 class="caps">' + esc(nm(title)) + '</h1>' +
      (total ? '<span class="row"><span class="el-bar"><i style="width:' + w + '%"></i></span>' + done + ' of ' + total + (isTut || isDive ? ' read' : ' watched') + '</span>' : '') +
      (next ? '<a class="btn" href="' + esc(next.href) + '"><i data-icon="play"></i>' + (done ? 'Carry on' : 'Start') + '</a>' : '') +
      '</div>' + (topImg ? '<figure class="el-ph"><img src="' + esc(topImg) + '" alt=""></figure>' : isDive && lessons[0] ? '<figure class="el-ph" data-ddthumb="' + esc(lessons[0].href) + '"></figure>' : '') + '</div>' + (isDive ? '<p class="dd-send" data-dd-send hidden><a class="btn dark sm" href="/products/ambassadors"><i data-icon="pen"></i>Write a deep dive</a><span>Ambassadors only</span></p>' : '');
    if (subs.length) {
      h += '<ol class="cs-list" aria-label="Parts of ' + esc(nm(title)) + '">' + subs.map(function (x) {
        var s = (here.cat ? here.cat.subs : []).filter(function (y) { return y.href === x.href; })[0];
        var n = s ? s.posts.length : 0;
        return '<li><a href="' + esc(x.href) + '"><span class="el-tick' + (x.p >= 100 ? ' done' : '') + '"><span class="vh">' + (x.p >= 100 ? 'Watched' : 'Not finished yet') + '</span></span>' +
          '<figure class="el-ph"' + (x.img ? '' : ' data-subthumb="' + esc(x.href) + '"') + '>' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + '</figure>' +
          '<span><b>' + esc(nm(x.title)) + '</b><small>' + (n ? n + ' lessons' : '') + '</small></span></a></li>';
      }).join('') + '</ol>';
    }
    var loose = here.cat && here.cat.subs.length && !here.sub ? lessons.filter(function (x) {
      var p = o.posts.filter(function (y) { return y.href === x.href; })[0]; return !p || !p.sub;
    }) : lessons;
    if (loose.length) {
      h += '<ol class="cs-list" aria-label="Lessons in ' + esc(nm(title)) + '">' + loose.map(function (x, i) {
        var now = x === next && done > 0;
        return '<li' + (now ? ' class="now"' : '') + '><a href="' + esc(x.href) + '"><span class="el-tick' + (x.p >= 100 ? ' done' : '') + '"><span class="vh">' + (x.p >= 100 ? 'Watched' : 'Not watched yet') + '</span></span>' +
          '<figure class="el-ph"' + (isDive && !x.img ? ' data-ddthumb="' + esc(x.href) + '"' : '') + '>' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + '</figure>' +
          '<span><b>' + esc(x.title) + '</b><small>' + (now ? 'Carry on here' : isTut ? 'Tutorial' : isDive ? 'Deep dive' : 'Lesson ' + (i + 1)) + '</small></span></a></li>';
      }).join('') + '</ol>';
    }
    /* next part of the same course */
    if (here.sub) {
      var nx = here.cat.subs[here.cat.subs.indexOf(here.sub) + 1];
      if (nx) h += '<a class="cs-next" href="' + esc(nx.href) + '"><span><small>Next part</small><b>' + esc(nm(nx.title)) + '</b><span>' + nx.posts.length + ' lessons</span></span><i data-icon="next"></i></a>';
    }
    return h;
  }

  /* ---------- a lesson: lesson.html ---------- */
  function lessonPage(o, here, parts) {
    var title = txt($('.post-body-title')) || (here.post || {}).title || '';
    var dur = txt($('.post-actions-duration')) || ((txt($('.post-actions')).match(/\d+\s+minutes?/) || [''])[0]);
    var group = here.sub || here.cat, list = group ? group.posts : [], i = list.indexOf(here.post);
    var where = group && i > -1 ? 'Lesson ' + (i + 1) + ' of ' + list.length + '.' : '';
    var flat = o.posts, fi = flat.indexOf(here.post);
    var pg = $$('.post-actions-pagination a');
    var prevA = pg.filter(function (a) { return $('.fa-angle-left', a); })[0], nextA = pg.filter(function (a) { return $('.fa-angle-right', a); })[0];
    var prev = fi > 0 ? flat[fi - 1] : null, next = fi > -1 ? flat[fi + 1] : null;
    var h = '';
    if (parts.tut) {
      var pvt = (prevA || prev) ? '<a href="' + esc(prevA ? rel(prevA.getAttribute('href')) : prev.href) + '"><i data-icon="prev"></i><span><small>Previous</small><b>' + esc(prev ? prev.title : 'Previous lesson') + '</b></span></a>' : '<span></span>';
      var nvt = (nextA || next) ? '<a class="nx" href="' + esc(nextA ? rel(nextA.getAttribute('href')) : next.href) + '"><span><small>Next</small><b>' + esc(next ? next.title : 'Next lesson') + '</b></span><i data-icon="next"></i></a>' : '';
      h = '<div class="ls-tutw"><div class="ls-tut-top"><a class="tu-back" href="' + esc(group ? group.href : '/products/learning-resources') + '"><i data-icon="prev"></i>' + esc(group ? nm(group.title) : 'Learn') + '</a></div>' +
        '<div data-kjb-slot="body"></div>' +
        '<div class="ls-tut-end"><div class="ls-tut-bar"><span data-kjb-slot="done"></span><nav class="ls-pn2" aria-label="Previous and next lesson">' + pvt + nvt + '</nav></div>' +
        (parts.comments ? '<section class="ls-com" id="comments" aria-labelledby="ls-com-t"><h2 class="caps" id="ls-com-t">' + (parts.dd ? 'Questions' : 'Questions on this tutorial') + '</h2><div data-kjb-slot="comments"></div></section>' : '') + '</div></div>';
      return h;
    }
    if (parts.video) h += '<div class="el-ph ls-video kv" id="lesson" data-kjb-slot="video"></div>';
    else if (parts.audio) h += '<div class="ls-audio" id="lesson" data-kjb-slot="audio"></div>';
    h += '<div class="ls-head"><h1 class="caps">' + esc(title) + '</h1><div class="row">' +
      '<div class="person"><div><b>' + esc(group ? nm(group.title) : '') + '</b><span>' + esc([dur ? dur.replace(/^(\d+) minutes?$/, '$1 min') + '.' : '', where].join(' ').trim()) + '</span></div></div>' +
      '<span data-kjb-slot="done"></span></div></div>';
    h += '<div class="ls-desc ls-rich" data-kjb-slot="body"></div>';
    var dl = parts.downloads.map(function (a) {
      return '<a class="ls-chip" href="' + esc(a.getAttribute('href')) + '" target="_blank" rel="noopener"><i data-icon="print"></i>' + esc(txt(a) || 'Download') + '</a>';
    }).join('');
    var pv = (prevA || prev) ? '<a href="' + esc(prevA ? rel(prevA.getAttribute('href')) : prev.href) + '"><i data-icon="prev"></i><span><small>Previous</small><b>' + esc(prev ? prev.title : 'Previous lesson') + '</b></span></a>' : '<span></span>';
    var nv = (nextA || next) ? '<a class="nx" href="' + esc(nextA ? rel(nextA.getAttribute('href')) : next.href) + '"><span><small>Next</small><b>' + esc(next ? next.title : 'Next lesson') + '</b></span><i data-icon="next"></i></a>' : '';
    h += '<div class="ls-bar">' + (dl ? '<div class="ls-dls">' + dl + '</div>' : '<span></span>') + '<nav class="ls-pn2" aria-label="Previous and next lesson">' + pv + nv + '</nav></div>';
    if (parts.comments) h += '<section class="ls-com" id="comments" aria-labelledby="ls-com-t"><h2 class="caps" id="ls-com-t">Questions on this lesson</h2><div data-kjb-slot="comments"></div></section>';
    return h;
  }

  /* ---------- a written lesson (weekly tutorials, Steven's older deep dives) ----------
     These are typed as plain paragraphs with bold lines for headings. Here they become an article: an opening line, one card per
     heading, a number on each step, tips set apart, photographs at full width. Nothing is reworded. */
  function article(body, o) {
    var kids = [].slice.call(body.children);
    function bare(el) { return txt(el).replace(/\s+/g, ' ').trim(); }
    function boldOnly(el) {
      if (el.querySelector('img,iframe,video,audio')) return false;
      var c = el.cloneNode(true); [].forEach.call(c.querySelectorAll('strong,b'), function (b) { b.remove(); });
      return !!el.querySelector('strong,b') && !c.textContent.replace(/[\s:.…]+/g, '');
    }
    /* empty lines out; a line that is only a photograph becomes a figure; "• " lines become a list */
    kids.forEach(function (el) {
      if (/^(P|DIV|H[1-6])$/.test(el.tagName) && !bare(el) && !el.querySelector('img,iframe,video,audio')) el.remove();
    });
    kids = [].slice.call(body.children);
    var run = null;
    kids.forEach(function (el) {
      var t = bare(el);
      if (el.tagName === 'P' && /^[•·▪]\s*/.test(t) && !el.querySelector('img')) {
        if (!run) { run = d.createElement('ul'); body.insertBefore(run, el); }
        var li = d.createElement('li'); li.innerHTML = el.innerHTML.replace(/^\s*(<[^>]+>\s*)*[•·▪]\s*/, '$1'); run.appendChild(li); el.remove(); return;
      }
      run = null;
      if (el.tagName === 'P' && el.querySelector('img') && !t) {
        var f = d.createElement('figure'); f.className = 'art-fig'; var im = el.querySelector('img'); im.removeAttribute('style'); f.appendChild(im);
        body.replaceChild(f, el);
      }
    });
    /* a link printed as its own address reads as the lesson's name instead */
    [].forEach.call(body.querySelectorAll('a[href]'), function (a) {
      var t = bare(a); if (!/^https?:\/\//.test(t)) return;
      var id = idOf(a.getAttribute('href'), 'posts'), hit = id && o.posts.filter(function (x) { return idOf(x.href, 'posts') === id; })[0];
      a.textContent = hit ? hit.title : t.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
      if (hit) a.setAttribute('href', hit.href);
    });
    /* headings: a line that is all bold and short. The first line of the lesson is its opening, never a heading. */
    kids = [].slice.call(body.children);
    var first = kids[0], out = d.createDocumentFragment(), sec = null, n = 0;
    kids.forEach(function (el) {
      var t = bare(el), isH = /^H[1-6]$/.test(el.tagName) || (el.tagName === 'P' && boldOnly(el));
      /* a bold line that is nothing but a link is a pointer to another lesson, not a heading for what follows */
      var lk = el.querySelector('a[href]'); if (isH && lk && bare(lk).length >= t.replace(/[\s:.…]+$/, '').length - 2) isH = false;
      var tip = el.tagName === 'P' && t.length < 420 && t.match(/^(top tip|tip|note|quick check|remember|a word of caution)\s*[:.…!]+\s*/i);
      if (tip) {
        /* the label comes off the front of the text, wherever the bold starts and stops */
        var left = tip[0].length, w = d.createTreeWalker(el, 4, null), nd;
        while (left > 0 && (nd = w.nextNode())) { var take = Math.min(left, nd.nodeValue.length); nd.nodeValue = nd.nodeValue.slice(take); left -= take; }
        [].forEach.call(el.querySelectorAll('strong,b,em,u,i'), function (x) { if (!x.textContent.trim()) x.remove(); });
        el.className = 'art-tip'; el.insertAdjacentHTML('afterbegin', '<b class="art-tl">' + esc(tip[1]) + '</b>');
        (sec ? sec.lastChild : out).appendChild(el); return;
      }
      if (el === first && (el.tagName === 'P' || /^H[1-6]$/.test(el.tagName)) && t.length > 40) {
        var l = d.createElement('p'); l.className = 'art-lede'; l.innerHTML = el.innerHTML.replace(/<\/?(strong|b)\b[^>]*>/gi, ''); out.appendChild(l); return;
      }
      if (isH && t.length <= 110) {
        var m = t.match(/^(?:step\s*)?(\d{1,2})\s*[:.)]\s*(.+)$/i), sub = !m && sec && /^(mask|option|part)\s+\w{1,3}\b/i.test(t);
        if (sub) { var h4 = d.createElement('h3'); h4.className = 'art-sub'; h4.textContent = t.replace(/[:.]$/, ''); sec.lastChild.appendChild(h4); return; }
        sec = d.createElement('section'); sec.className = 'art-sec' + (m ? ' art-step' : ''); sec.id = 'a' + (++n);
        sec.innerHTML = (m ? '<div class="art-n" aria-hidden="true">' + esc(m[1]) + '</div>' : '') + '<div class="art-b"><h2 class="caps">' + esc((m ? m[2] : t).replace(/[:.…]+$/, '')) + '</h2></div>';
        out.appendChild(sec); return;
      }
      (sec ? sec.lastChild : out).appendChild(el);
    });
    /* a heading with nothing under it (it only introduces the steps that follow) stands on its own, not in a card */
    [].forEach.call(out.querySelectorAll('.art-sec:not(.art-step)'), function (x) {
      if (x.lastChild.children.length > 1) return;
      var h = x.querySelector('h2'); h.className = 'caps art-h'; x.parentNode.replaceChild(h, x);
    });
    body.innerHTML = ''; body.appendChild(out);
    body.className = 'ls-art';
  }

  /* ---------- a challenge tutorial's working parts: the Try it slider (the same code as the mock), and Enter ---------- */
  function tutorial(main) {
    /* deep dives: the before and after you drag across */
    [].forEach.call(main.querySelectorAll('.dd-ba'), function (f) {
      var r = f.querySelector('input'); if (!r) return;
      function set() { f.style.setProperty('--x', r.value + '%'); }
      r.addEventListener('input', set); set();
    });
    /* Enter goes to the challenge on Shots. Until Shots is live, it goes to the library. */
    [].forEach.call(main.querySelectorAll('a[href="#enter-challenge"]'), function (a) { a.setAttribute('href', ROUTE_SHOTS); });
    var r = main.querySelector('#try-ev'); if (!r) return;
    var img = main.querySelector('#try-img'), air = main.querySelector('#try-air'), sky = main.querySelector('#try-sky'), v = main.querySelector('#try-v');
    var SAY = [
      [-3, 'Three stops under.', "The aircraft has joined the pile on the left. There's nothing to recover at home without a lot of noise."],
      [-2, 'Two stops under.', "The aircraft's hump is buried in the pile on the left. This is the shot that looked fine on the back of the camera."],
      [-1, 'A stop under.', 'The hump is clear of the pile, only just. Lifting it at home will bring noise with it.'],
      [-0.5, 'Nearly there.', 'The hump is clear of the pile. Half a stop more would give you room to edit.'],
      [0, 'About right.', 'The hump sits well clear of the pile and the sky is still on the left edge, so it still looks like night.'],
      [0.5, 'Still fine.', 'A little bright, and you can bring it down at home without losing anything.'],
      [1, 'A stop over.', 'The sky has started to lift off the left edge. The lights on the aircraft are close to clipping.'],
      [2, 'Two stops over.', 'The night has gone grey and the lights have clipped at the right edge. It no longer looks like night.']
    ];
    function set() {
      var ev = parseFloat(r.value), line = SAY[0];
      SAY.forEach(function (x) { if (ev >= x[0]) line = x; });
      if (img) img.style.filter = 'brightness(' + Math.pow(1.55, ev).toFixed(2) + ')' + (ev > 0 ? ' contrast(' + (1 - ev * 0.12).toFixed(2) + ')' : '');
      if (air) air.setAttribute('transform', 'translate(' + Math.round(ev * 74) + ' 0)');
      if (sky) sky.setAttribute('transform', 'translate(' + Math.round(Math.max(ev, -1) * 22) + ' 0)');
      if (v) { v.innerHTML = '<b>' + line[1] + '</b> ' + line[2]; v.className = 'tu-try-v' + (ev >= -0.5 && ev <= 0.5 ? ' ok' : ''); }
    }
    r.addEventListener('input', set); set();
  }

  /* ---------- the library (Kajabi's /library, where every login lands): library.html ---------- */
  function libraryPage() {
    /* Kajabi lists what this person owns, 12 to a page: read every page */
    function grab(doc) {
      return $$('.product', doc).map(function (pr) {
        var a = $('.product__title', pr), l = a && a.closest('a'), i = $('.product__image img', pr), bar = $('.progress__inner', pr);
        return { title: txt(a), href: l ? rel(l.getAttribute('href')) : '', img: i ? i.getAttribute('src') : '', p: bar ? parseInt(bar.style.width, 10) || 0 : null };
      }).filter(function (x) { return x.href; });
    }
    var pages = $$('.pag a.pag__link').map(function (a) { return rel(a.getAttribute('href')); })
      .filter(function (h, i, arr) { return h && /page=\d+/.test(h) && arr.indexOf(h) === i && !/[?&]page=1\b/.test(h); });
    var member = fetch('/products/learning-resources', { credentials: 'same-origin' })
      .then(function (r) { return r.ok && /\/products\/learning-resources\/?$/.test(new URL(r.url).pathname); }).catch(function () { return false; });
    return Promise.all([member, Promise.all(pages.map(fetchDoc))]).then(function (res) {
      var isMember = res[0], items = grab(d), seen = {};
      res[1].forEach(function (doc) { if (doc) items = items.concat(grab(doc)); });
      /* the old Kajabi community is not offered here: The Merge now lives on its own address */
      items = items.filter(function (x) { if (seen[x.href] || /\/products\/ambassadors\b/.test(x.href) || /\/products\/communities\b/.test(x.href) || /\/communities\/v2\/access_groups\/community\/?$/.test(x.href)) return false; seen[x.href] = 1; return true; });
      if (!isMember) html.classList.add('lb-cust');
      var merge = '<a class="lb-merge" href="https://community.coaponline.com/"><img class="patch" src="' + CDN + 'assets/merge-patch.webp" alt="">' +
        '<span class="lb-addr"><i data-icon="people"></i>Members\' community</span><b>The Merge</b><span>Talk, shots, the challenge and High Roller.</span></a>';
      var h = '<div class="wrap"><div class="lb-top"><h1 class="caps">Your library</h1></div>';
      if (isMember) h += '<div id="doors" class="on" data-who="member"><div class="lb-doors on" data-who="member">' + merge + '</div></div>';
      h += '<section id="owned" aria-labelledby="lb-own-t"><h2 class="lb-k" id="lb-own-t">Everything you own</h2><ul class="lb-own on" data-who="member">' + items.map(function (x) {
        var short = x.title.match(/^Aviation Photography (.+?) (Masterclass|Fundamentals)$/i);
        var t = short ? short[1] : nm(x.title), small = x.p == null ? '' : x.p >= 100 ? 'Finished' : x.p > 0 ? x.p + '% watched' : 'Not started';
        if (short) small = short[2] + (small ? '. ' + small : '');
        if (/learning-resources/.test(x.href)) small = 'Every lesson';
        return '<li><a class="lb-p" href="' + esc(x.href) + '">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + (small ? '<small>' + esc(small) + '</small>' : '') + '<b>' + esc(t) + '</b></a></li>';
      }).join('') + '</ul>' + (items.length ? '' : '<p>Nothing here yet. Anything you buy shows here.</p>') + '</section>';
      h += '<div class="lb-more on" id="more" data-who="member"><div class="on" data-who="member">' + (isMember
        ? '<a class="lb-ac" href="' + ROUTE_ACADEMY + '"><span class="lb-route" aria-hidden="true"><div><em>Shoot it</em><i>1</i><i>2</i><i>3</i><i>4</i></div><div><em>Edit it</em><i>5</i><i>6</i><i>7</i><i>8</i></div><div><em>Show it</em><i>9</i><i>10</i><i>11</i><i>12</i></div></span>' +
          '<span class="lb-tag">Cohort 3 starts Mon 1 February</span><b>The Academy</b><span>12 weeks of feedback on your shots from Rich or Tom.</span></a>'
        : '<a class="lb-merge" href="' + ROUTE_ACADEMY + '"><img class="patch" src="' + CDN + 'assets/merge-patch.webp" alt=""><span class="lb-tag">Comes with the Academy</span><b>The Merge</b><span>Members\' talk, shots, challenges and High Roller. Yours for life when you join the Academy.</span></a>') +
        '</div></div>';
      h += '<div class="lb-foot"><span><b>Something missing?</b> <a class="tlink" href="mailto:team@coaponline.com?subject=Something%20is%20missing%20from%20my%20library">Email us</a> from the address you bought with.</span></div></div>';
      return h;
    });
  }

  /* ---------- login: login.html, with Kajabi's own sign-in form moved in ----------
     The photograph behind the form is a member's shot from Inspire (Kolab mission 345, open to see), a different one each visit.
     [Kolab post number, photographer, what it shows]. Files: assets/inspire/<post>.jpg (1920 wide) and <post>-m.jpg (1080 wide).
     One shot per member, and only shots whose owner lets them be featured (mayFeature in Kolab's feed).
     To add or drop a shot, change this list and the folder together. */
  var LOGIN_SHOTS = [
    [40770, 'David Townsend', 'An Antonov An-124 head-on, climbing off the runway'],
    [40703, 'Bob Everett', 'A Coastguard AW189 helicopter on the apron at night'],
    [40679, 'Richard Bryant', 'A B-52 taxiing in with its brake chute out'],
    [40014, 'Alexandre Fabbrini', 'A silver T-33 touching down, the trees behind it blurred by the pan'],
    [39631, 'William Ellison', 'An F-35 climbing at first light with its afterburner lit'],
    [39582, 'Jason Cross', 'A Typhoon diving over the Welsh coast, shot from another aircraft'],
    [39462, 'Dougie Monk', 'A jet in front of a low red sun'],
    [39495, 'Mark Sutherland', 'Four warbirds in formation under heavy cloud'],
    [39144, 'Niall Grant', 'A Puma helicopter head-on, firing flares'],
    [36730, 'Dave Griffiths', 'A Typhoon in D-Day stripes climbing with its afterburners lit'],
    [39130, 'Paul Keogh', 'A Wildcat on the grass at night'],
    [38564, 'Ron Malec', 'Warbirds in formation over a lake at golden hour, shot from the lead aircraft'],
    [40005, 'Alasdair Fraser', 'A freighter on approach, small against shafts of golden light'],
    [39171, 'Matt Birch', 'A business jet climbing away in front of snow-covered mountains'],
    [39388, 'Alan Bland', 'A B-17 on the runway, in black and white'],
    [39690, 'Stephen Lefley', 'A Typhoon on its take-off run with the afterburners lit'],
    [37128, 'Dave Lockwood', 'A 747 freighter about to touch down'],
    [36794, 'Keiran Wilkinson', 'A DHL freighter on a wet apron under floodlights'],
    [39783, 'Joseph Evans', 'A MiG-17 showing its topside against a blue sky'],
    [38203, 'Andy S', 'An A400M in a steep bank, seen from above']
  ];
  function loginShot() {
    var last = '', i;
    try { last = localStorage.getItem('coap-login-shot') || ''; } catch (e) {}
    do { i = Math.floor(Math.random() * LOGIN_SHOTS.length); } while (LOGIN_SHOTS.length > 1 && String(LOGIN_SHOTS[i][0]) === last);   /* never the same one twice running */
    try { localStorage.setItem('coap-login-shot', LOGIN_SHOTS[i][0]); } catch (e) {}
    return LOGIN_SHOTS[i];
  }
  function loginPage() {
    var s = loginShot(), src = CDN + 'assets/inspire/' + s[0];
    return '<section class="lg-stage"><img src="' + src + '.jpg" srcset="' + src + '-m.jpg 1080w, ' + src + '.jpg 1920w" sizes="100vw" alt="' + esc(s[2]) + '">' +
      '<a class="credit" href="https://kolab.social/post/' + s[0] + '" target="_blank" rel="noopener">' + esc(s[1]) + ', from Inspire</a>' +
      '<div class="wrap lg-grid"><div class="lg-form"><h1 class="caps h-lg">Log in</h1><div data-kjb-slot="flash"></div><div data-kjb-slot="form"></div></div>' +
      '</div></section>';
  }
  function loginForm(main) {
    var f = $('form#new_member_session') || $('form[action*="sign_in"]'); if (!f) throw new Error('no login form');
    var flash = $$('.alert, .flash, [class*="flash"], .auth__error').filter(function (e) { return !main.contains(e) && txt(e); });
    flash.forEach(function (e) { e.className = 'lg-flash'; main.querySelector('[data-kjb-slot="flash"]').appendChild(e); });
    var em = $('#member_email', f), pw = $('#member_password', f), rm = $('#member_remember_me', f), btn = $('button[type="submit"], button', f);
    $$('label', f).forEach(function (l) { if (/email/i.test(l.textContent) && !$('input', l)) l.textContent = 'Email'; if (/password/i.test(l.textContent) && !$('input', l)) l.textContent = 'Password'; });
    [em, pw].forEach(function (i) { if (i) { i.className = 'input'; var g = i.closest('.form-group'); if (g) g.className = 'field'; } });
    if (em) { em.setAttribute('placeholder', 'you@example.com'); em.setAttribute('autocomplete', 'email'); var hint = d.createElement('span'); hint.className = 'hint'; hint.textContent = 'The email you joined with.'; em.insertAdjacentElement('afterend', hint); }
    if (pw) pw.setAttribute('autocomplete', 'current-password');
    if (rm) { var rl = rm.closest('label'); if (rl) { rl.className = 'lg-keep'; var sp = $('span', rl); if (sp) sp.textContent = 'Keep me logged in on this device'; var g2 = rl.closest('.form-group'); if (g2) g2.className = 'field lg-keepf'; } }
    if (btn) { btn.className = 'btn block'; btn.textContent = 'Log in'; }
    main.querySelector('[data-kjb-slot="form"]').replaceWith(f);
    var fp = $$('a').filter(function (a) { return /forgot/i.test(a.textContent) && !main.contains(a); })[0];
    if (fp) { fp.className = 'tlink lg-forgot'; fp.textContent = 'Forgotten it?'; f.insertAdjacentElement('afterend', fp); }
    var gg = $$('a, button').filter(function (a) { return /google/i.test(a.textContent + ' ' + (a.getAttribute('href') || '')) && !main.contains(a); })[0];
    if (gg) { gg.className = 'btn block line lg-google'; f.insertAdjacentElement('afterend', gg); }   /* Google sign-in, if it's switched on in Kajabi */
  }

  /* ---------- the blog: blog.html (index) and blog-post.html (article), both public ----------
     Kajabi still serves every post at its own address with its own text, so search traffic is kept.
     The index reads Kajabi's own listing pages (12 posts each) and joins them into one searchable list.
     The article moves Kajabi's post body into the mock's layout: numbered headings and a contents list,
     photographs shown whole, a guide mention as a card, the members' line as a note.
     Kajabi's old opt-in form, its Accelerator button and its exit pop-up are not carried over. */
  var BLOG_GROUPS = { tut: 'Tutorial', trip: 'Trip report', talk: 'Kit and opinion', win: 'Winner spotlight', '': 'Article' };
  /* Kajabi's tags to the three tabs. A post with no tag is a tutorial; a winner spotlight sits under Everything only. */
  function blogGroup(tags, title) {
    var t = (tags || []).join('|').toLowerCase();
    if (/winner spotlight/i.test(title || '')) return 'win';
    if (/relentless pursuit|trip report/.test(t)) return 'trip';
    if (/tutorial|editing|technique/.test(t)) return 'tut';
    if (/hot topics|user reviews|review|opinion/.test(t)) return 'talk';
    return 'tut';
  }
  /* the old "Tutorial Tuesday" cover graphics, used on many posts: never shown, the post gets the plain tile (or its own first photograph) */
  var BLOG_COVERS = ['31d9b40d17887059721325b0ac213b88.jpg', '258d7d8b-b54f-4d3f-9c05-c0a46f868f66.jpg', 'atsApp_Image_2026-02-03_at_18.49.15.jpeg'];
  function imgBase(u) { return (u || '').split('?')[0].split('/').pop(); }
  function isCover(u) { var b = imgBase(u); return !!b && BLOG_COVERS.some(function (c) { return b.slice(-c.length) === c; }); }
  /* and any picture that three or more posts share is a cover too, so a new one is caught without a change here */
  function dropShared(list) {
    var n = {}; list.forEach(function (p) { if (p.i) { var b = imgBase(p.i); n[b] = (n[b] || 0) + 1; } });
    list.forEach(function (p) { if (p.i && (n[imgBase(p.i)] >= 3 || isCover(p.i))) p.i = ''; });
    return list;
  }
  function blogListings(root) {
    return $$('.blog-listing', root).map(function (el) {
      var a = $('a.blog-listing__title', el) || $('.blog-listing__media a', el); if (!a) return null;
      var slug = rel(a.getAttribute('href')).replace(/[?#].*$/, '').replace(/^\/blog\//, '').replace(/\/+$/, '');
      var img = $('.blog-listing__media img', el), tags = $$('.blog-listing__tags a', el).map(function (x) { return txt(x); });
      var ttl = txt($('a.blog-listing__title', el)) || txt(a), g = blogGroup(tags, ttl);
      return { s: slug, t: ttl, i: img ? (img.getAttribute('src') || '') : '', g: g, k: BLOG_GROUPS[g],
        d: txt($('.blog-listing__date', el)), x: txt($('.blog-listing__content', el)).slice(0, 190) };
    }).filter(function (p) { return p && p.s && p.t; });
  }
  var THUMBS = {}, thumbQ = [], thumbBusy = 0;
  try { THUMBS = JSON.parse(localStorage.getItem('coap-blog-thumbs') || '{}') || {}; } catch (e) {}
  function thumbFor(slug) {
    return fetch('/blog/' + slug, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
      var doc = new DOMParser().parseFromString(h, 'text/html'), im = $('.blog-post-body__content img', doc), src = im ? im.getAttribute('src') || '' : '';
      THUMBS[slug] = src && !isCover(src) ? src : '-';
      try { localStorage.setItem('coap-blog-thumbs', JSON.stringify(THUMBS)); } catch (e) {}
      return THUMBS[slug];
    }).catch(function () { return '-'; });
  }
  function thumbPump() {
    while (thumbBusy < 3 && thumbQ.length) (function (job) {
      thumbBusy++;
      thumbFor(job.s).then(function (src) {
        thumbBusy--;
        $$('[data-thumb="' + job.s.replace(/["\\]/g, '') + '"]').forEach(function (fig) {
          fig.removeAttribute('data-thumb');
          if (src && src !== '-') fig.innerHTML = '<img src="' + esc(src) + '" alt="" loading="lazy">';
        });
        thumbPump();
      });
    })(thumbQ.shift());
  }
  function thumbs(root) {
    $$('[data-thumb]', root).forEach(function (fig) {
      var slug = fig.getAttribute('data-thumb'), known = THUMBS[slug];
      if (known) { fig.removeAttribute('data-thumb'); if (known !== '-') fig.innerHTML = '<img src="' + esc(known) + '" alt="" loading="lazy">'; return; }
      if (!thumbQ.some(function (j) { return j.s === slug; })) thumbQ.push({ s: slug });
    });
    thumbPump();
  }
  function blogCard(p) {
    return '<a class="bl-c" href="/blog/' + esc(p.s) + '"><figure' + (p.i ? '' : ' data-thumb="' + esc(p.s) + '"') + '>' + (p.i ? '<img src="' + esc(p.i) + '" alt="" loading="lazy">' : '<span class="bl-nt"><b>' + esc(p.k) + '</b></span>') + '</figure>' +
      '<span class="pad"><span class="k' + (p.g === 'trip' ? ' trip' : '') + '">' + esc(p.k) + '</span><b>' + esc(p.t) + '</b><p>' + esc(p.x) + '</p><small>' + esc(p.d) + '</small></span></a>';
  }
  /* Clifton Cameras, our retail partner: on every article (the partnership agreement asks for it). No discount figures on a public page.
     The link is COAP's Awin tracking link; clickref says which placement sent the click. Keep the "Affiliate link" line with it. */
  var CLIFTON = 'https://www.awin1.com/cread.php?awinmid=25687&awinaffid=2987585&clickref=blog';
  function blogClifton() {
    return '<aside class="bp-clifton" aria-label="Our retail partner, Clifton Cameras"><img src="' + CDN + 'assets/logo-clifton.png" alt="Clifton Cameras" width="600" height="107" loading="lazy">' +
      '<div><b>Member prices on kit</b>' +
      '<p>COAP Online members get discounts on cameras, lenses and accessories through our retail partner, Clifton Cameras. T&amp;Cs apply per brand.</p>' +
      '<a class="btn dark sm" href="' + esc(CLIFTON) + '" target="_blank" rel="sponsored noopener">Visit Clifton Cameras</a>' +
      '<small>Affiliate link. We earn commission if you buy through it.</small></div></aside>';
  }
  /* the free guide, in place of Kajabi's old opt-in form: one card that leads to the sign-up on the home page */
  function blogGuide() {
    return '<div class="bp-guide bl-free"><img src="' + CDN + 'assets/guides/perfect-props.jpg" alt="The cover of the Perfect Props field guide" loading="lazy">' +
      '<div><small>Free field guide</small><b>Perfect Props</b>' +
      '<p>Learn the exact shutter speeds you need to nail perfect props for over 30 aircraft. Free, instant download!</p>' +
      '<a class="btn sm" href="' + PUBLIC['index.html'] + '#top-form">Send me the guide</a></div></div>';
  }
  function blogPage() {
    return '<section class="sec"><div class="wrap">' +
      '<div class="bl-hero"><p class="mtag gold"><b>The COAP blog</b><span>Free</span></p>' +
      '<h1 class="caps">Tutorials and <em>trip reports</em></h1><p id="bl-count">Articles from Rich, Tom and the members.</p>' +
      '<label class="bl-find"><i data-icon="search"></i><input type="search" id="bl-q" placeholder="Search the articles, for example night or Duxford" aria-label="Search the articles"></label></div>' +
      '<div id="bl-top"></div>' +
      '<div class="bl-tabs" role="group" aria-label="Show">' +
      [['all', 'Everything'], ['tut', 'Tutorials'], ['trip', 'Trip reports'], ['talk', 'Kit and opinion']].map(function (b, i) {
        return '<button type="button" data-g="' + b[0] + '" aria-pressed="' + (i ? 'false' : 'true') + '">' + b[1] + '<small></small></button>'; }).join('') + '</div>' +
      '<div class="bl-grid" id="bl-grid"></div><p class="bl-none" id="bl-none" hidden>Nothing matches that. Try another word.</p>' +
      '<div class="bl-more" hidden><button class="btn ghost" type="button" id="bl-more">Show more</button></div>' +
      blogGuide() + '</div></section>';
  }
  /* every listing page, a few at a time, kept for half an hour so a second visit is instant */
  function blogAll(first, onMore) {
    var KEY = 'coap-blog-1', all = first.slice(), seen = {};
    all.forEach(function (p) { seen[p.s] = 1; });
    try { var c = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (c && Date.now() - c.at < 18e5 && c.list && c.list.length >= all.length && (!all.length || c.list[0].s === all[0].s)) { onMore(c.list, true); return; } } catch (e) {}
    var page = first.length ? 2 : 1, stop = false;
    function one(n) {
      return fetch('/blog?page=' + n, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
        var got = blogListings(new DOMParser().parseFromString(h, 'text/html')).filter(function (p) { return !seen[p.s]; });
        if (!got.length) { stop = true; return; }
        got.forEach(function (p) { seen[p.s] = 1; }); return got;
      }).catch(function () { stop = true; });
    }
    (function next() {
      if (stop || page > 40) { try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), list: all })); } catch (e) {} onMore(all, true); return; }
      var ns = [page, page + 1, page + 2]; page += 3;
      Promise.all(ns.map(one)).then(function (rs) { rs.forEach(function (g) { if (g) all = all.concat(g); }); onMore(all, false); next(); });
    })();
  }
  function blogStart(main) {
    var qs = location.search, filtered = /[?&](tag|q|page)=/.test(qs);
    var list = filtered ? [] : blogListings(d), g = 'all', shown = 18;
    var grid = $('#bl-grid', main), q = $('#bl-q', main), more = $('#bl-more', main), none = $('#bl-none', main), top = $('#bl-top', main), count = $('#bl-count', main);
    var tq = qs.match(/[?&]q=([^&]*)/), tt = qs.match(/[?&]tag=([^&]*)/);
    if (tq) try { q.value = decodeURIComponent(tq[1].replace(/\+/g, ' ')); } catch (e) {}
    if (tt) try { g = blogGroup([decodeURIComponent(tt[1].replace(/\+/g, ' '))]); } catch (e) {}
    function draw(done) {
      var w = q.value.trim().toLowerCase(), lead = !w && g === 'all' ? list[0] : null;
      var rows = list.filter(function (p) { return p !== lead && (g === 'all' || p.g === g) && (!w || (p.t + ' ' + p.x).toLowerCase().indexOf(w) > -1); });
      top.innerHTML = lead ? '<a class="bl-top" href="/blog/' + esc(lead.s) + '">' + (lead.i ? '<img src="' + esc(lead.i) + '" alt="">' : '<span class="bl-topfig" data-thumb="' + esc(lead.s) + '"><span class="bl-nt big"><b>' + esc(lead.k) + '</b></span></span>') +
        '<span class="t"><small>Latest, ' + esc(lead.d) + '</small><b>' + esc(lead.t) + '</b><p>' + esc(lead.x) + '</p><span class="btn sm">Read it</span></span></a>' : '';
      grid.innerHTML = rows.slice(0, shown).map(blogCard).join(''); thumbs(top); thumbs(grid);
      more.parentNode.hidden = rows.length <= shown; none.hidden = rows.length > 0 || !done;
      $$('.bl-tabs button', main).forEach(function (b) {
        var k = b.getAttribute('data-g'); b.setAttribute('aria-pressed', k === g ? 'true' : 'false');
        $('small', b).textContent = done ? (k === 'all' ? list.length : list.filter(function (p) { return p.g === k; }).length) : '';
      });
      if (done && list.length) count.textContent = list.length + ' articles from Rich, Tom and the members.';
    }
    var finished = false;
    $$('.bl-tabs button', main).forEach(function (b) { b.addEventListener('click', function () { g = b.getAttribute('data-g'); shown = 18; draw(finished); }); });
    q.addEventListener('input', function () { shown = 18; draw(finished); });
    more.addEventListener('click', function () { shown += 18; draw(finished); });
    dropShared(list); draw(false);
    blogAll(list, function (all, done) { list = dropShared(all); finished = done; draw(done); });
  }

  var BLOG_GUIDES = { 'own the night': 'own-the-night', 'own the scene': 'own-the-scene', 'own the show': 'own-the-show' };
  function longDate(s) {
    var M = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
    var r = (s || '').match(/^([A-Z][a-z]{2})[a-z]*\s+(\d{1,2}),\s*(\d{4})$/); return r && M[r[1]] ? (+r[2]) + ' ' + M[r[1]] + ' ' + r[3] : (s || '');
  }
  function postPage() {
    var title = txt($('h1.blog-post-body__title')) || d.title, date = txt($('.blog-post-body__date'));
    var tags = $$('.blog-post-body__tags a').map(function (x) { return txt(x); }), g = blogGroup(tags, title);
    var body = $('.blog-post-body__content'); if (!body) throw new Error('no blog post body');
    var mins = Math.max(1, Math.round(txt(body).split(/\s+/).length / 220));
    return '<section class="sec"><div class="wrap">' +
      '<div class="bp-top"><a class="bp-back" href="/blog"><i data-icon="back"></i>All articles</a>' +
      '<p class="mtag gold bp-tag"><b>' + esc(BLOG_GROUPS[g]) + '</b><span>Free</span></p>' +
      '<h1 class="caps">' + esc(title) + '</h1>' +
      '<p class="bp-meta">' + (date ? '<span>' + esc(longDate(date)) + '</span>' : '') + '<span>' + mins + ' minute read</span></p>' +
      '<figure class="bp-hero" hidden></figure></div>' +
      '<div class="bp-cols"><nav class="bp-toc" aria-label="In this article" hidden><h2>In this article</h2><ol></ol></nav><article class="bp-body"></article></div>' +
      blogClifton() +
      '<div class="bp-next" hidden><h2 class="caps">Keep reading</h2><div class="bl-grid" id="bp-more"></div></div>' +
      blogGuide() + '</div></section>';
  }
  function postStart(main) {
    var src = $('.blog-post-body__content'), art = $('.bp-body', main), hero = $('.bp-hero', main), toc = $('.bp-toc', main);
    var tags = $$('.blog-post-body__tags a').map(function (x) { return txt(x); }), g = blogGroup(tags, txt($('h1', main)));
    /* the large photograph: Kajabi's post image, or else the first photograph in the post */
    var lead = $('.blog-post-body__media img');
    while (src.firstChild) art.appendChild(src.firstChild);
    var firstImg = $('img', art);
    if (lead && isCover(lead.getAttribute('src'))) lead = null;
    var use = firstImg || lead;
    if (use) {
      if (use === firstImg) {
        var holder = firstImg.closest('p,figure,div'); hero.appendChild(firstImg);
        if (holder && holder !== art && art.contains(holder) && !txt(holder) && !$('img,iframe,video', holder)) holder.parentNode.removeChild(holder);
      } else hero.appendChild(use);
      use.removeAttribute('style'); use.removeAttribute('class'); use.removeAttribute('width'); use.removeAttribute('height'); hero.hidden = false;
    }
    /* Kajabi's editor indents with blockquotes: one that holds only photographs is not a quotation, so its photographs come out */
    $$('blockquote', art).forEach(function (q) {
      if (txt(q) || !$('img', q)) return;
      while (q.firstChild) q.parentNode.insertBefore(q.firstChild, q);
      q.parentNode.removeChild(q);
    });
    /* headings: "1. Something" becomes a numbered heading and a line in the contents list */
    var heads = [];
    [].slice.call(art.children).forEach(function (el) {
      var t = txt(el), isH = /^H[1-6]$/.test(el.tagName);
      var boldOnly = el.tagName === 'P' && t && t.length < 90 && el.children.length === 1 && /^(STRONG|B)$/.test(el.children[0].tagName) && txt(el.children[0]) === t;
      if (!isH && !(boldOnly && /^\d{1,2}[.)]\s+\S/.test(t))) return;
      if (!t) { el.parentNode.removeChild(el); return; }
      var num = t.match(/^(\d{1,2})[.)]\s+(.+)$/), h = d.createElement('h2');
      if (num) { var i = d.createElement('i'); i.textContent = num[1]; h.appendChild(i); h.appendChild(d.createTextNode(num[2])); }
      else h.textContent = t;
      h.id = 's' + (heads.length + 1); if (!num) h.className = 'plain';
      el.parentNode.replaceChild(h, el); heads.push({ el: h, n: num ? num[1] : '', t: num ? num[2] : t });
    });
    /* the first paragraph reads as the introduction */
    var p1 = [].filter.call(art.children, function (el) { return el.tagName === 'P' && txt(el); })[0]; if (p1) p1.classList.add('bp-lead');
    /* photographs and videos get their own block, shown whole */
    $$('img', art).forEach(function (im) {
      im.removeAttribute('style'); im.removeAttribute('width'); im.removeAttribute('height'); im.setAttribute('loading', 'lazy');
      var par = im.parentNode, f = d.createElement('figure');
      if (par.tagName === 'A' && par.children.length === 1) { im = par; par = par.parentNode; }
      if (par.tagName === 'FIGURE') return;
      par.insertBefore(f, im); f.appendChild(im);
      if (par !== art && par.tagName === 'P' && !txt(par)) { art.insertBefore(f, par); par.parentNode.removeChild(par); }
    });
    $$('iframe, .kjb-video-responsive, .wistia_responsive_padding, video', art).forEach(function (v) {
      if (v.closest('.bp-video')) return;
      var f = d.createElement('figure'); f.className = 'bp-video'; v.parentNode.insertBefore(f, v); f.appendChild(v);
    });
    /* a guide's own section becomes the guide card; the members' line becomes the note */
    heads.forEach(function (h) {
      var slug = BLOG_GUIDES[h.t.toLowerCase().replace(/[^a-z ]/g, '').trim()]; if (!slug) return;
      var ps = [], n = h.el.nextElementSibling;
      while (n && n.tagName === 'P' && ps.length < 3 && !/^Inside COAP Online\b/.test(txt(n))) { ps.push(n); if ($('a[href]', n)) break; n = n.nextElementSibling; }
      var link = null, words = [];
      ps.forEach(function (p) { var a = $('a[href]', p); if (a && !link) link = a.getAttribute('href'); if (!a || txt(p).length > 90) words.push(p.innerHTML); });
      if (!link || !words.length) return;
      var card = d.createElement('div'); card.className = 'bp-guide';
      card.innerHTML = '<img src="' + CDN + 'assets/guides/' + slug + '.jpg" alt="The cover of the ' + esc(h.t) + ' guide" loading="lazy"><div><small>Field guide</small><b>' + esc(h.t) + '</b><p>' + words[0] + '</p><a class="btn sm" href="' + esc(link) + '">Get the guide</a></div>';
      h.el.parentNode.insertBefore(card, h.el); ps.forEach(function (p) { p.parentNode.removeChild(p); }); h.el.parentNode.removeChild(h.el); h.gone = true;
    });
    $$('p', art).forEach(function (p) {
      if (p.parentNode !== art || !/^Inside COAP Online\b/.test(txt(p))) return;
      p.className = 'bp-mem'; p.innerHTML = '<i data-icon="lock"></i><span>' + p.innerHTML + '</span>';
    });
    heads = heads.filter(function (h) { return !h.gone; });
    if (heads.length >= 3) {
      $('ol', toc).innerHTML = heads.map(function (h) { return '<li><a href="#' + h.el.id + '">' + (h.n ? '<i>' + esc(h.n) + '</i>' : '') + esc(h.t) + '</a></li>'; }).join('');
      toc.hidden = false;
    } else $('.bp-cols', main).classList.add('one');
    /* three more of the same kind, newest first */
    fetch('/blog', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
      var me = P.replace(/^\/blog\//, ''), all = dropShared(blogListings(new DOMParser().parseFromString(h, 'text/html'))).filter(function (p) { return p.s !== me; });
      var same = all.filter(function (p) { return p.g === g; }), pick = (same.length >= 3 ? same : all).slice(0, 3);
      if (!pick.length) return;
      $('#bp-more', main).innerHTML = pick.map(blogCard).join(''); thumbs($('#bp-more', main)); $('.bp-next', main).hidden = false;
    }).catch(function () {});
  }

  /* ---------- put it together ---------- */
  function build() {
    /* the ambassadors' send page: drawn whatever the course theme (the Ambassadors course is on Premier) */
    var send = kind === 'lesson' && d.querySelector('[data-coap-send]');
    if (send) {
      var sm = d.createElement('main'); sm.id = 'coap-main';
      sm.appendChild(send.closest('section') || send);
      [].forEach.call(d.body.children, function (c) { c.setAttribute('data-kjb-hide', ''); });
      d.body.appendChild(sm);
      d.body.setAttribute('data-area', 'member'); d.body.setAttribute('data-page', 'learn'); d.body.setAttribute('data-nosubnav', '');
      d.body.classList.add('coap-nl-on');
      d.title = 'Write a deep dive | COAP Online';
      return Promise.resolve();
    }
    /* Privacy and terms: Kajabi's page holds the words (a text block, class coap-legal). They're moved into the mock's layout unchanged. */
    if (kind === 'legal') {
      var src = $('.coap-legal'); if (!src) return Promise.reject(new Error('no legal text'));
      var body = src.cloneNode(true), h = $('h1', body), intro = h && h.nextElementSibling;
      if (intro && intro.tagName === 'P') intro.remove(); if (h) h.remove();
      var lm = d.createElement('main'); lm.id = 'coap-main';
      lm.innerHTML = '<section class="lg-top"><div class="wrap narrow"><span class="eyebrow">COAP Online</span><h1 class="caps h-xl">Privacy and terms</h1>' +
        '<p>Two documents in plain English: the terms you agree to when you use COAP Online, and how we look after your personal data.</p>' +
        '<div class="lg-jump"><a class="btn dark sm" href="#terms">Terms</a><a class="btn dark sm" href="#privacy">Privacy notice</a></div></div></section>' +
        '<section class="lg"><div class="wrap narrow">' + body.innerHTML + '</div></section>';
      [].forEach.call(d.body.children, function (c) { c.setAttribute('data-kjb-hide', ''); });
      d.body.appendChild(lm);
      d.body.setAttribute('data-area', 'public'); d.body.setAttribute('data-page', 'about'); d.body.setAttribute('data-nosubnav', '');
      d.body.classList.add('coap-nl-on');
      d.title = 'Privacy and terms | COAP Online';
      return Promise.resolve();
    }
    if (kind === 'blog' || kind === 'post') {
      var bm = d.createElement('main'); bm.id = 'coap-main';
      bm.innerHTML = kind === 'blog' ? blogPage() : postPage();
      [].forEach.call(d.body.children, function (c) { c.setAttribute('data-kjb-hide', ''); });
      d.body.appendChild(bm);
      if (kind === 'blog') blogStart(bm); else postStart(bm);
      d.body.setAttribute('data-area', 'public'); d.body.setAttribute('data-page', 'blog'); d.body.setAttribute('data-nosubnav', '');
      d.body.classList.add('coap-nl-on');
      return Promise.resolve();
    }
    var o = outline();
    /* the open course's own lessons, for the search (site.js): a lesson added today is found before the index file is refreshed */
    try { window.COAP_OUTLINE = o.posts.map(function (p) { return { k: 'Lesson', t: p.title, u: p.href, w: (p.cat ? p.cat.title : '') + (p.sub ? ', ' + p.sub.title : '') }; }); } catch (e) {}
    if (kind !== 'library' && kind !== 'login' && !o.cats.length && !o.posts.length) throw new Error('not a layout this script knows (no course outline)');   /* another Kajabi product theme: leave Kajabi's page as it is */
    var pt = $('.product-title h1');
    var prodTitle = txt(pt) || 'Lessons';
    var home = '/products/' + prod;
    var here = { cat: null, sub: null, post: null };
    if (catId) { var f = findCat(o, catId); here.cat = f.cat; here.sub = f.sub; }
    if (postId) { here.post = o.posts.filter(function (p) { return p.id === postId; })[0] || null; if (here.post) { here.cat = here.post.cat; here.sub = here.post.sub; } }

    /* Kajabi's working parts, collected before anything moves */
    var parts = {
      video: $('.main-content-video'),
      audio: $('.main-content-audio'),   /* a podcast episode: Kajabi's audio player sits in its own block, not the video one */
      body: $('.post-body .main-content-container'),
      done: $('a.post-actions-complete'),
      downloads: $$('a.downloads-link'),
      comments: $('.comments .main-content-container')
    };
    /* a challenge tutorial: the lesson body carries the tutorial's own layout (section.ch-tut), so it gets the whole width */
    parts.tut = !!(parts.body && parts.body.querySelector('section.ch-tut'));
    /* a deep dive (Steven's Deep Dive Sunday or Slider Sunday): the same wide layout, plus its before and after */
    parts.dd = !!(parts.body && parts.body.querySelector('section.dd'));

    var main = d.createElement('main'); main.id = 'coap-main';
    if (kind === 'library' || kind === 'login') {
      return Promise.resolve(kind === 'library' ? libraryPage() : loginPage()).then(function (inn) {
        if (kind === 'library') main.className = 'lib';
        main.innerHTML = inn;
        [].forEach.call(d.body.children, function (c) { c.setAttribute('data-kjb-hide', ''); });
        d.body.appendChild(main);
        if (kind === 'login') loginForm(main);
        d.body.setAttribute('data-area', kind === 'login' ? 'public' : 'member'); d.body.setAttribute('data-page', kind); d.body.setAttribute('data-nosubnav', '');
        d.body.classList.add('coap-nl-on');
        d.title = (kind === 'login' ? 'Log in' : 'Your library') + ' | COAP Online';
      });
    }
    var inner = kind === 'course' ? coursePage(o, prodTitle) : Promise.resolve(kind === 'module' ? modulePage(o, here) : lessonPage(o, here, parts));
    return inner.then(function (inn) {
    main.innerHTML = kind === 'course' || (kind === 'lesson' && parts.tut && !parts.dd) ? inn : '<div class="el">' + sideHTML(o, here, home, LR ? 'The library' : nm(prodTitle)) + '<div class="el-main' + (kind === 'lesson' && parts.dd ? ' el-dd' : '') + '">' + inn + '</div></div>';

    /* hide everything Kajabi drew, then show ours */
    [].forEach.call(d.body.children, function (c) { c.setAttribute('data-kjb-hide', ''); });
    d.body.appendChild(main);

    /* move Kajabi's own working parts into their slots */
    function slot(n) { return main.querySelector('[data-kjb-slot="' + n + '"]'); }
    if (kind === 'lesson') {
      if (parts.video && slot('video')) slot('video').appendChild(parts.video);
      if (parts.audio && slot('audio')) slot('audio').appendChild(parts.audio);
      if (parts.body && slot('body')) {
        [].slice.call(parts.body.childNodes).forEach(function (n) {
          if (n.nodeType === 1 && (n.matches('h1.post-body-title') || (n.tagName === 'HR' && !n.nextElementSibling))) return;
          slot('body').appendChild(n);
        });
        var hr = slot('body').querySelector(':scope > hr:first-child'); if (hr) hr.remove();
        if (!slot('body').textContent.trim() && !slot('body').querySelector('img,iframe,audio,video')) slot('body').remove();
        else if (!parts.tut && LR && here.cat && /tutorial|deep dive/i.test(here.cat.title)) article(slot('body'), o);
      }
      if (parts.tut) tutorial(main);
      if (parts.done && slot('done')) {
        /* Kajabi swaps the label between these two attributes and keeps the state in data-post-completion-toggle */
        var b = parts.done; b.className = 'btn sm dark ls-done post-actions-complete';
        b.setAttribute('data-complete-text', 'Mark as complete'); b.setAttribute('data-incomplete-text', 'Completed');
        var label = function () {
          var on = b.getAttribute('data-post-completion-toggle') === 'true';
          b.setAttribute('aria-pressed', String(on));
          var want = on ? 'Completed' : 'Mark as complete'; if (b.textContent.trim() !== want) b.textContent = want;
        };
        label(); slot('done').replaceWith(b);
        if (window.MutationObserver) new MutationObserver(function () { setTimeout(label, 0); }).observe(b, { attributes: true, attributeFilter: ['data-post-completion-toggle'] });
      } else if (slot('done')) slot('done').remove();
      if (parts.comments && slot('comments')) [].slice.call(parts.comments.children).forEach(function (n) { slot('comments').appendChild(n); });
      var ta = main.querySelector('.ls-com textarea'); if (ta) ta.setAttribute('placeholder', 'Ask a question about this lesson');
      var cb = main.querySelector('.ls-com .comments-btn'); if (cb && /post comment/i.test(cb.textContent)) cb.textContent = 'Post';
      /* Kajabi adds a reply box under a comment when Reply is pressed: same wording as ours */
      main.addEventListener('focusin', function (e) {
        var t = e.target; if (!t.matches || !t.matches('.ls-com .comment textarea')) return;
        if (/say something/i.test(t.getAttribute('placeholder') || '')) t.setAttribute('placeholder', 'Write a reply');
      });
      main.addEventListener('input', function (e) { var t = e.target; if (t.matches && t.matches('.ls-com textarea')) t.classList.toggle('has-text', !!t.value); });
    }

    d.body.setAttribute('data-area', 'member'); d.body.setAttribute('data-page', 'learn'); d.body.setAttribute('data-nosubnav', '');
    d.body.classList.add('coap-nl-on');
    d.title = (kind === 'course' ? (LR ? 'Learn' : nm(prodTitle)) : txt($('.el-main h1', main)) || nm(prodTitle)) + ' | COAP Online';
    /* the outline is open on a desktop and folded on a phone, as in the mock */
    var side = $('.el-side', main); if (side && window.matchMedia && !matchMedia('(min-width:1040px)').matches) side.open = false;
    if (kind === 'course') shelvesOneAtATime(main);
    if (kind === 'course' || kind === 'module') { lessonThumbs(main); sendLink(main); }
    });
  }

  function kajabiStyles(on) {
    $$('link[rel~="stylesheet"], style').forEach(function (s) {
      if (s.hasAttribute('data-coap') || s.id === 'coap-nl-cloak' || s.id === 'coap-nl-cloak0') return;
      if (s.closest && s.closest('[data-kjb-slot="audio"]')) return;   /* the podcast player's own styles (Kajabi's and Wistia's) travel with it: without them it has dark text and bare buttons */
      if (s.sheet) try { s.sheet.disabled = !on; } catch (e) {}
      s.disabled = !on;
    });
  }

  function undo(err) {
    try {
      var mm = d.getElementById('coap-main'); if (mm) mm.parentNode.removeChild(mm);
      $$('[data-kjb-hide]').forEach(function (e) { e.removeAttribute('data-kjb-hide'); });
      kajabiStyles(true); html.classList.remove('coap-nl');
    } catch (e) {}
    if (window.console) console.warn('COAP new look stopped, Kajabi page kept:', err);
    uncloak();
  }

  /* The new public pages are still drafts at these addresses. On launch day they move to /academy, /workshop and so on:
     change these and PUBLIC below (the same list as kajabi-build/build.py ROUTES). */
  var ROUTE_ACADEMY = '/academy', ROUTE_SHOTS = '/library', ROUTE_WORKSHOP = '/new-workshop';   /* live since 1 Dec 2026; workshop, community and partners are still drafts */
  var PUBLIC = {
    'academy.html': ROUTE_ACADEMY, 'workshop-optin.html': ROUTE_WORKSHOP, 'index.html': '/', 'lessons.html': '/learning', 'learning.html': '/learning',
    'community-preview.html': '/new-community', 'about.html': '/about-us', 'partners.html': '/new-partners', 'guides.html': '/guides',
    'free-props-thanks.html': '/free-guide', 'map.html#blog': '/blog', 'map.html#store': '/store', 'map.html#terms': '/privacy-terms', 'map.html': '/',
    'login.html': '/login', 'signin.html': '/login'
  };
  /* the community (The Merge, Inspire, Missions, Events) runs on its own address */
  var COMMUNITY = 'https://community.coaponline.com';
  window.COAP_SITE = {
    live: true, assets: CDN + 'assets/', member: true,
    routes: {
      'home.html': COMMUNITY + '/', 'inspire.html': COMMUNITY + '/inspire', 'shots.html': COMMUNITY + '/shots', 'learn.html#live': COMMUNITY + '/events',
      'learn.html': '/products/learning-resources', 'library.html': '/library', 'login.html': '/login',
      'perks.html': '/clifton', 'account.html': '/settings/account', 'account.html#help': '/contact', 'challenge.html': COMMUNITY + '/shots',
      'challenge-academy.html': COMMUNITY + '/shots', 'high-roller.html': COMMUNITY + '/shots', 'wings.html': '/library', 'my-academy.html': '/library',
      'live.html': '/products/learning-resources', 'course.html': '/products/learning-resources', 'lesson.html': '/products/learning-resources'
    }
  };
  if (kind === 'login' || kind === 'blog' || kind === 'post' || kind === 'legal') { for (var k in PUBLIC) window.COAP_SITE.routes[k] = PUBLIC[k]; if (kind !== 'login') window.COAP_SITE.member = false; }

  var css = Promise.all([
    addCSS('https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@600;700;800;900&family=Instrument+Serif:ital@0;1&family=Hanken+Grotesk:wght@400;500;600;700;800&display=swap'),
    addCSS(CDN + 'site.css?v=' + VER), addCSS(CDN + 'members/el.css?v=' + VER),
    addCSS(CDN + 'members/' + ({ course: 'learn', module: 'course', lesson: 'lesson', library: 'library', login: 'login', blog: 'blog', post: 'blog', legal: 'legal' })[kind] + '.css?v=' + VER), addCSS(CDN + 'members/members.css?v=' + VER)
  ].concat(kind === 'lesson' ? [addCSS(CDN + 'members/tutorial.css?v=' + VER), addCSS(CDN + 'members/deepdive.css?v=' + VER)] : []));
  /* The switch sits at the bottom of Kajabi's page, so a fresh page paints the old design for a moment before this script runs
     (the theme's head is closed to us: Kajabi's code editor is a paid extra). Where the browser can, the next member page is
     loaded and rebuilt in the background as soon as its link is hovered or pressed, so it opens already in the new look.
     Chrome and Edge do this; other browsers ignore it. */
  function speculate() {
    try {
      if (!(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
      var sp = d.createElement('script'); sp.type = 'speculationrules';
      sp.textContent = JSON.stringify({ prerender: [{ where: { and: [
        { href_matches: ['/products/*', '/library', '/blog', '/blog/*'] },
        { not: { href_matches: ['/products/communities/*', '/logout*', '/*\\?*newlook=*'] } }
      ] }, eagerness: 'moderate' }] });
      d.head.appendChild(sp);
    } catch (e) {}
  }
  function start() {
    css.then(function () {
      return build().then(function () { kajabiStyles(false); }).then(function () { addJS(CDN + 'members/coap-index.js?v=' + VER); return addJS(CDN + 'site.js?v=' + VER); })
        /* the ambassadors' send page (a hidden lesson): the lesson index, then the page itself */
        .then(function () { return d.querySelector('[data-coap-send]') ? addJS(CDN + 'members/coap-index.js?v=' + VER).then(function () { return addJS(CDN + 'members/send.js?v=' + VER); }) : null; })
        .then(function () { requestAnimationFrame(uncloak); speculate(); });
    }).catch(undo);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
