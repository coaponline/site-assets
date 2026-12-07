/* The send page: an ambassador (Steven) writes a Deep Dive or a Slider Sunday, it's built and published as a lesson in Learn (no approval step, Tom 16 Nov 2026).
   He can also choose "Blog post": the same page sends an article that's built and published on the public COAP blog (ops/jobs/blog/ROUTINE.md, Tom 21 Nov 2026).
   The Blog option only shows once the back end says it can take one (?action=ping), so an older back end can never file an article as a deep dive.
   A blog post is written in the section builder (Tom, 2 Dec 2026): title, kind, author, a main photograph, then text, heading and images
   sections in the order they should appear. It is sent to the same back end as marked-up text (see blogPayload), so Code.gs didn't change.
   Lives in a hidden Kajabi lesson (the "Ambassadors" course) whose body is:
     <section class="ch-tut wd-page"><div data-coap-send data-endpoint="APPS SCRIPT URL" data-key="SEND_KEY from the Apps Script" data-author="Steven Wilson"></div></section>
   boot.js loads this file and members/coap-index.js when it sees [data-coap-send].
   Back end: ops/jobs/deep-dives/apps-script/Code.gs. The draft is made by the Claude routine (ops/jobs/deep-dives/ROUTINE.md). */
(function () {
  var d = document, root = d.querySelector('[data-coap-send]'); if (!root) return;
  var END = root.getAttribute('data-endpoint'), KEY = root.getAttribute('data-key') || root.getAttribute('data-coap-send') || '',   /* the key may sit on either attribute */ AUTHOR = root.getAttribute('data-author') || 'Steven Wilson';
  var INI = AUTHOR.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  var IX = window.COAP_INDEX || [], DRAFT = 'coap-wd-draft', LAST = 'coap-wd-last';
  function he(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9#]+/g, ' ').trim(); }
  function $(id) { return d.getElementById(id); }
  /* site.js is loaded first, so its icons are ready */
  function icons(el) { if (!window.COAP || !window.COAP.icon) return; [].forEach.call(el.querySelectorAll('[data-icon]'), function (i) { if (!i.firstChild) i.innerHTML = window.COAP.icon(i.getAttribute('data-icon')); }); }
  function get(q) { return fetch(END + '?' + q).then(function (r) { return r.json(); }); }
  /* text/plain keeps it a simple request, which Apps Script accepts from another site */
  function post(o) { return fetch(END, { method: 'POST', body: JSON.stringify(o) }).then(function (r) { return r.json(); }); }
  var store = { get: function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  var link = d.createElement('link'); link.rel = 'stylesheet'; link.href = (window.COAP_CDN || 'https://coaponline.github.io/site-assets/') + 'members/send.css?v=' + Math.floor(Date.now() / 6e5); d.head.appendChild(link);

  var PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
      UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
      DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
      BIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>';
  root.innerHTML =
    '<div class="wd"><div class="wd-top"><h2 class="caps" style="font-size:clamp(44px,6vw,76px);line-height:.9;font-style:italic;font-weight:900;transform:skewX(-8deg);transform-origin:left bottom">Write a <em id="wd-hd" style="font:inherit;color:var(--gold-d)">deep dive</em></h2>' +
      '<div class="wd-pick"><div class="wd-ser" role="radiogroup" aria-label="What are you writing?">' +
        '<label id="wd-blab" hidden><input type="radio" name="ser" value="blog">Blog post</label>' +
        '<label><input type="radio" name="ser" value="dd" checked>Deep Dive Sunday <b id="wd-ndd">#</b></label>' +
        '<label><input type="radio" name="ser" value="ss">Slider Sunday <b id="wd-nss">#</b></label></div>' +
        '<p class="wd-help" id="wd-nh" hidden>The number fills itself in. <button type="button" class="tlink" id="wd-nch" style="background:none;border:0;padding:0;font:inherit;cursor:pointer">Change it</button></p>' +
        '<input class="wd-in" id="wd-no" type="number" min="1" max="999" hidden aria-label="Number"></div>' +
    '</div>' +
    '<div class="wd-cols"><aside class="wd-rail" aria-label="Your post at a glance">' +
      '<div class="wd-box"><h2 class="caps">Outline</h2><ol class="wd-ol" id="wd-ol"></ol></div></aside>' +
    '<div class="wd-mid">' +
    '<form class="wd-form" id="wd-form" onsubmit="return false">' +
      '<p class="wd-editing" id="wd-ed" hidden></p>' +
      '<div class="wd-f" id="wd-ty" hidden><span class="wd-lb">What kind of article?</span><div class="wd-ser" role="radiogroup" aria-label="What kind of article">' +
        '<label><input type="radio" name="ty" value="tutorial" checked>Tutorial</label><label><input type="radio" name="ty" value="trip">Trip report</label><label><input type="radio" name="ty" value="kit">Kit and opinion</label></div>' +
        '<p class="wd-help">Blog posts are public: anyone can read them, and they show up in Google.</p></div>' +
      '<div class="wd-row"><div class="wd-f"><label for="wd-t">Title</label><input class="wd-in" id="wd-t" autocomplete="off" placeholder="For example: Point Color and range masks"></div>' +
      '<div class="wd-f" id="wb-auf"><label for="wb-au">Author</label><input class="wd-in" id="wb-au" autocomplete="name" placeholder="Your name"></div></div>' +
      '<div class="wd-row two"><div class="wd-f" id="wb-cf"><span class="wd-lb"><span id="wb-cl">Main image</span> <small id="wb-cs">It sits at the top</small></span><div class="wb-cover" id="wb-cv"></div>' +
        '<label class="wd-drop wb-one" id="wb-cd"><input type="file" accept="image/*" id="wb-cfile"><span>Drop the image here, or click to choose it</span></label></div>' +
      '<div class="wd-f" id="wb-bef"><span class="wd-lb">Before image <small>Optional. The same shot, unedited</small></span><div class="wb-cover" id="wb-bv"></div>' +
        '<label class="wd-drop wb-one" id="wb-bd"><input type="file" accept="image/*" id="wb-bfile"><span>Drop the before image here, or click to choose it</span></label></div></div>' +
      '<div class="wd-f" id="wb-bf"><span class="wd-lb"><span id="wb-bl">Your post</span></span><ol class="wb-list" id="wb-list"></ol>' +
        '<div class="wb-add"><button type="button" data-add="text">' + PLUS + 'Text</button><button type="button" data-add="head">' + PLUS + 'Heading</button><button type="button" data-add="img">' + PLUS + 'Images</button></div>' +
        '<p class="wd-saved" id="wb-saved" aria-live="polite"></p></div>' +
      '<div class="wd-f" id="wd-xf" hidden><label for="wd-x">Your post</label><textarea class="wd-ta" id="wd-x" spellcheck="true" placeholder="Paste or write your post here."></textarea>' +
        '<p class="wd-help" id="wd-xh">Put each heading on its own line. Write "Refer to Image 3" where a photo goes, and the photo will sit right there in the lesson.</p><p class="wd-saved" id="wd-saved" aria-live="polite"></p></div>' +
      '<div class="wd-f" id="wd-pf" hidden><span class="wd-lb">Photos <small id="wd-pc">No photos yet</small></span><ul class="wd-ph" id="wd-ph"></ul>' +
        '<label class="wd-drop" id="wd-drop"><input type="file" accept="image/*" multiple id="wd-file"><span>Drop your photos here, or click to choose them</span><small>Add them in order. Drag to change the order.</small></label>' +
        '<p class="wd-help" id="wd-phh">Photo 1 is the After and photo 2 the Before. Together they make the drag-across slider at the top of the lesson. You don\'t need to write "Image 1" on the photos.</p></div>' +
      '<div class="wd-f" id="wd-lf"><span class="wd-lb">Lessons it goes with</span><div class="wd-lsn" id="wd-lsn"></div>' +
        '<div class="wd-sug" id="wd-sug" hidden><span>Mentioned in your post:</span></div>' +
        '<div class="wd-cb"><i data-icon="search"></i><input class="wd-in" id="wd-la" type="search" role="combobox" aria-expanded="false" aria-controls="wd-res" aria-autocomplete="list" autocomplete="off" placeholder="Search ' + IX.length + ' lessons, deep dives and articles"><ul class="wd-res" id="wd-res" role="listbox" hidden></ul></div></div>' +
      '<p class="wd-err" id="wd-err" role="alert"></p>' +
      '<p class="wd-help" id="wd-gn">It goes live in Learn under Deep dives as soon as it\'s built, usually within ten minutes. If anything needs changing, edit your post and send it again: it updates the same lesson.</p>' +
      '<div class="wd-go"><button class="btn" type="button" id="wd-make"><i data-icon="upload"></i>Publish my deep dive</button></div>' +
    '</form>' +
    '<section class="wd-run" id="wd-run" aria-live="polite"><h2 class="caps" id="wd-rh">Building your deep dive</h2><p style="margin:0;font-size:16px">You can close this page. It\'ll be here when you come back.</p>' +
      '<ol class="wd-steps"><li>Sending your post and photos</li><li>Claude is sorting it into steps and placing the photos</li><li>Building the lesson in the COAP layout</li><li>Publishing it in Learn</li></ol></section>' +
    '<section class="wd-draft" id="wd-draft" aria-label="Your draft"></section>' +
    '<div class="wd-sent" id="wd-sent" role="status"></div>' +
    '</div><aside class="wd-side"><div class="wd-box"><h2 class="caps">Posts to edit</h2><input class="wd-in" id="wd-ms" type="search" placeholder="Search by title" aria-label="Search the posts" style="margin-bottom:10px"><ul class="wd-mine" id="wd-mine"><li class="none">Loading…</li></ul></div></aside></div></div>' +
    '<div class="wd-pv" id="wd-pv" role="dialog" aria-modal="true" aria-label="Your deep dive"><div class="wd-pv-bar"><span id="wd-pvt">Your deep dive, as members see it</span><button class="btn sm" type="button" id="wd-close">Close</button></div><iframe title="The draft lesson" src="about:blank" id="wd-if"></iframe></div>';
  icons(root);

  /* ---- deep dive or blog post: the same form, with different words ---- */
  var TXT = {
    dd: { tips: ['One technique in each deep dive. If it needs two, write two.', 'Start with the finished image, so people can see where they\'re heading.', 'Give each stage a heading, then put its steps underneath.', 'Screenshot the panel you\'re talking about and put it straight after the words.', 'Write menu paths in full, like Right click > Stacking > Group into Stack.'],
          hd: 'deep dive', btn: 'Publish my deep dive', rh: 'Building your deep dive', pvt: 'Your deep dive, as members see it', tp: 'For example: Point Color and range masks',
          xh: 'Put each heading on its own line. Write "Refer to Image 3" where a photo goes, and the photo will sit right there in the lesson.',
          phh: 'Photo 1 is the After and photo 2 the Before. Together they make the drag-across slider at the top of the lesson. You don\'t need to write "Image 1" on the photos.',
          gn: 'It goes live in Learn under Deep dives as soon as it\'s built, usually within ten minutes.',
          steps: ['Sending your post and images', 'Claude is sorting it into steps and placing the images', 'Building the lesson in the COAP layout', 'Publishing it in Learn'] },
    ss: { tips: ['One slider or one tool.', 'Say what it does, when you\'d reach for it and when you\'d leave it alone.', 'Show it on one shot, with a before image so people can drag across.', 'Describe which way to move it and what to watch for. Skip exact numbers, because every shot needs something different.', 'List any shortcut keys at the end.'],
          hd: 'Slider Sunday', btn: 'Publish my Slider Sunday', rh: 'Building your Slider Sunday', pvt: 'Your Slider Sunday, as members see it', tp: 'For example: Contrast in Lightroom',
          xh: '', phh: '',
          gn: 'It goes live in Learn under Deep dives as soon as it\'s built, usually within ten minutes.',
          steps: ['Sending your post and images', 'Claude is sorting it into steps and placing the images', 'Building the lesson in the COAP layout', 'Publishing it in Learn'] },
    blog: { tips: ['Anyone can find a blog post in Google, so write for someone who\'s never heard of COAP.', 'Open with the problem you\'re solving or the place you went.', 'Add a heading every few paragraphs so it\'s easy to scan.', 'Put each image right after the paragraph that talks about it.', 'Use only photographs you took yourself.'],
          hd: 'blog post', btn: 'Publish my blog post', rh: 'Building your blog post', pvt: 'Your blog post, in the new article design', tp: 'For example: How to focus in the dark',
          xh: 'Put each heading on its own line. Write "Image 3" where a photo goes, and the photo will sit right there in the article.',
          phh: 'Photo 1 is the main photograph at the top of the article. Only send photographs you took yourself.',
          gn: 'It goes live on the COAP blog as soon as it\'s built, usually within ten minutes.',
          steps: ['Sending your post and photos', 'Claude is sorting it and placing the photos', 'Building the article in the COAP layout', 'Publishing it on the blog'] }
  };
  function kind() { return d.querySelector('input[name=ser]:checked').value; }   /* dd, ss or blog */
  function isBlog() { return kind() === 'blog'; }
  function mode() {
    var b = isBlog(), T = TXT[kind()];
    $('wd-hd').textContent = T.hd; $('wd-make').lastChild.textContent = T.btn; $('wd-rh').textContent = T.rh; $('wd-pvt').textContent = T.pvt;
    $('wd-t').placeholder = T.tp; $('wd-xh').textContent = T.xh; $('wd-phh').textContent = T.phh; $('wd-gn').textContent = T.gn;
    $('wd-run').querySelectorAll('li').forEach(function (li, i) { li.textContent = T.steps[i]; });
    $('wd-ty').hidden = !b; $('wd-lf').hidden = b; $('wd-nh').hidden = true; if (b) $('wd-no').hidden = true;
    $('wb-bef').hidden = b;
    if (typeof refresh === 'function') refresh();
    $('wb-cl').textContent = b ? 'Main photograph' : 'Finished image'; $('wb-cs').textContent = b ? 'It sits at the top of the article' : 'Your finished edit. It sits at the top of the lesson';
    $('wb-bl').textContent = b ? 'Your article' : 'Your ' + T.hd;
    if (typeof renumber === 'function') renumber();
    goesAs();
  }
  /* say plainly what it's about to be published as: Steven sent Slider Sunday #4 with Deep Dive Sunday still picked and only saw it afterwards (Dec 2026) */
  function goesAs() {
    var k = kind(), no = +$('wd-no').value;
    $('wd-gn').textContent = k === 'blog' || !no ? TXT[k].gn : 'It goes live in Learn as ' + (k === 'ss' ? 'Slider Sunday' : 'Deep Dive Sunday') + ' #' + no + ' as soon as it\'s built, usually within ten minutes. Not right? Change it at the top of the page.';
  }
  /* the Blog option appears only when the back end can take a blog post */
  get('action=ping').then(function (r) {
    if (!(r && r.ok && r.blog)) return;
    $('wd-blab').hidden = false; loadBlog();
    if (/^#blog\b/.test(location.hash)) { d.querySelector('input[name=ser][value=blog]').checked = true; CUR = 'blog'; $('wd-no').hidden = true; mode(); }
  }).catch(function () {});

  /* ---- numbers: one more than the highest so far in each series ---- */
  var EDIT = null;   /* the post being edited, or null for a new one */
  var mine = [], blogs = [], next = { dd: 40, ss: 4 };   /* the next numbers (2 Dec 2026): 39 deep dives exist, counting the 15 that began as Tutorial Tuesdays, and Slider Sunday #3; posts made here raise them */
  function setNo() {
    $('wd-ndd').textContent = '#' + next.dd; $('wd-nss').textContent = '#' + next.ss;
    var s = d.querySelector('input[name=ser]:checked').value;
    if (EDIT && EDIT.k === s && EDIT.no) $('wd-no').value = EDIT.no; else if ($('wd-no').hidden && next[s]) $('wd-no').value = next[s];
    goesAs();
  }
  $('wd-no').addEventListener('input', goesAs);
  /* a title that names the series ("Slider Sunday #4 ...") picks that series, and its number, by itself */
  var TSER = '';
  function fromTitle() {
    if (isBlog()) return;
    var m = /^\s*(?:(slider)\s+sunday|deep\s+dive\s+sunday|deep\s+dive(?=\s*(?:#|no\.?)?\s*\d))\s*(?:#|no\.?)?\s*(\d{1,3})?/i.exec($('wd-t').value);
    if (!m) { TSER = ''; return; }
    var s = m[1] ? 'ss' : 'dd', key = s + (m[2] || '');
    if (key === TSER) return; TSER = key;   /* once for each thing the title says, so the writer can still overrule it */
    if (kind() !== s) { var r = d.querySelector('input[name=ser][value=' + s + ']'); r.checked = true; r.dispatchEvent(new Event('change')); }
    if (m[2] && +$('wd-no').value !== +m[2]) { $('wd-no').value = +m[2]; $('wd-no').hidden = false; goesAs(); }
  }
  $('wd-t').addEventListener('input', fromTitle);
  d.querySelectorAll('input[name=ser]').forEach(function (r) { r.addEventListener('change', function () { swap(kind()); $('wd-no').hidden = true; setNo(); mode(); }); });
  function loadBlog() { get('action=mine&kind=blog').then(function (r) { blogs = ((r && r.posts) || []).filter(function (p) { return p.kind === 'blog'; }); drawMine(); }).catch(function () {}); }
  $('wd-nch').addEventListener('click', function () { $('wd-no').hidden = false; $('wd-no').focus(); });
  function drawMine() {
    var KIND = { tutorial: 'Tutorial', trip: 'Trip report', kit: 'Kit and opinion' };
    var bl = blogs.slice().reverse().map(function (p) {
      return '<li><a href="' + he(p.kajabiSlug ? '/blog/' + p.kajabiSlug : '#') + '">' + (p.cover ? '<img src="' + he(p.cover) + '" alt="">' : '<span></span>') +
        '<span><small>Blog: ' + he(KIND[p.type] || 'Article') + '</small><b>' + he(p.card) + '</b><em>' + he(p.date || '') + '. <i class="' + (p.state === 'live' ? 'ok' : 'st') + '">' + (p.state === 'live' ? 'Live' : 'Draft') + '</i></em></span></a>' + edBtn(p, 'blog') + '</li>';
    }).join('');
    $('wd-mine').innerHTML = (mine.length || blogs.length) ? bl + mine.slice().reverse().map(function (p) {
      return '<li><a href="' + he(p.lessonId ? '/products/learning-resources/categories/2161117943/posts/' + p.lessonId : '#') + '">' + (p.cover ? '<img src="' + he(p.cover) + '" alt="">' : '<span></span>') +
        '<span><small>' + (p.series === 'ss' ? 'Slider Sunday #' : 'Deep Dive #') + p.no + '</small><b>' + he(p.card) + '</b><em>' + he(p.date || '') + '. <i class="' + (p.state === 'live' ? 'ok' : 'st') + '">' + (p.state === 'live' ? 'Live' : 'Draft') + '</i></em></span></a>' + edBtn(p, p.series === 'ss' ? 'ss' : 'dd') + '</li>';
    }).join('') : '<li class="none">Posts made here will show in this list.</li>';
  }
  /* a post can be edited when we hold what was sent (p.src, read through the send script with the key) and its images sit in our own storage */
  function edBtn(p, k) {
    var m = /^(https:\/\/coaponline\.github\.io\/site-assets\/(?:deep-dives|blog)\/[\w-]+\/)(\d+)\.jpg$/.exec(p.cover || '');
    return m && p.src ? '<button type="button" class="wd-edb" data-src="' + he(p.src) + '" data-cv="' + (m[2] | 0) + '" data-bf="' + (p.before | 0) + '" data-dir="' + he(m[1]) + '" data-k="' + k + '" data-no="' + he(p.no || '') + '" data-t="' + he(p.card || '') + '" data-ty="' + he(p.type || '') + '">Edit</button>' : '';
  }
  get('action=mine').then(function (r) {
    mine = (r && r.posts) || [];
    mine.forEach(function (p) { if (p.no >= next[p.series]) next[p.series] = p.no + 1; });
    drawMine(); setNo();
  }).catch(function () { $('wd-mine').innerHTML = '<li class="none">Couldn\'t load your posts just now.</li>'; setNo(); });

  /* ---- saved as he types ---- */
  var x = $('wd-x'), t = $('wd-t'), tm, sv = store.get(DRAFT);
  if (sv) { x.value = sv.x || ''; t.value = sv.t || ''; }
  function keep() { clearTimeout(tm); tm = setTimeout(function () { store.set(DRAFT, { x: x.value, t: t.value }); $('wd-saved').textContent = 'Saved on this computer'; }, 500); }
  x.addEventListener('input', keep); t.addEventListener('input', keep);

  /* ---- photos: resized here (2000px, JPEG) so they send quickly; drag to reorder ---- */
  var ph = $('wd-ph'), dragEl = null, shots = [];   /* shots[i] = data URL, in the order shown */
  function renumber() {
    shots = [];
    ph.querySelectorAll('li').forEach(function (el, i) {
      shots.push(el.getAttribute('data-src'));
      el.querySelector('b').textContent = i + 1;
      var tag = el.querySelector('i'); if (tag) tag.remove();
      var bm = isBlog();
      if (i < (bm ? 1 : 2)) { var n = d.createElement('i'); n.className = i === 0 ? 'a' : ''; n.textContent = bm ? 'Main' : i === 0 ? 'After' : 'Before'; el.insertBefore(n, el.querySelector('.x')); }
    });
    $('wd-pc').textContent = shots.length ? shots.length + (shots.length === 1 ? ' photo' : ' photos') : 'No photos yet';
  }
  function shrink(file) {
    return new Promise(function (ok, bad) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var m = 2000, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        var c = d.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = function () { bad(new Error(file.name)); }; img.src = url;
    });
  }
  function add(files) {
    var list = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type); });
    list.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    Promise.all(list.map(shrink)).then(function (urls) {
      urls.forEach(function (u) {
        var li = d.createElement('li'); li.draggable = true; li.setAttribute('data-src', u);
        li.innerHTML = '<img alt="" src="' + u + '"><b></b><button type="button" class="x" aria-label="Remove this photo">&times;</button>';
        ph.appendChild(li);
      });
      renumber();
    }).catch(function (e) { $('wd-err').textContent = 'Couldn\'t read ' + e.message + '. Try saving it as a JPEG.'; });
  }
  ph.addEventListener('dragstart', function (e) { dragEl = e.target.closest('li'); if (dragEl) dragEl.classList.add('drag'); });
  ph.addEventListener('dragend', function () { if (dragEl) dragEl.classList.remove('drag'); ph.querySelectorAll('.over').forEach(function (o) { o.classList.remove('over'); }); dragEl = null; renumber(); });
  ph.addEventListener('dragover', function (e) { if (!dragEl) return; e.preventDefault(); var o = e.target.closest('li'); ph.querySelectorAll('.over').forEach(function (z) { if (z !== o) z.classList.remove('over'); }); if (o && o !== dragEl) { o.classList.add('over'); var r = o.getBoundingClientRect(); ph.insertBefore(dragEl, e.clientX < r.left + r.width / 2 ? o : o.nextSibling); } });
  ph.addEventListener('click', function (e) { var b = e.target.closest('.x'); if (b) { b.closest('li').remove(); renumber(); } });
  var drop = $('wd-drop');
  $('wd-file').addEventListener('change', function (e) { add(e.target.files); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach(function (k) { drop.addEventListener(k, function (e) { if (e.dataTransfer && [].indexOf.call(e.dataTransfer.types, 'Files') > -1) { e.preventDefault(); drop.classList.add('on'); } }); });
  drop.addEventListener('dragleave', function () { drop.classList.remove('on'); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('on'); add(e.dataTransfer.files); });

  /* ---- lessons: search the index; suggest the ones named in the post ---- */
  var box = $('wd-lsn'), inp = $('wd-la'), res = $('wd-res'), sug = $('wd-sug'), hits = [], sel = -1, picked = [];
  function cls(k) { return k === 'Deep dive' ? 'dd' : k === 'Article' ? 'ar' : ''; }
  function has(it) { return picked.indexOf(it) > -1; }
  function drawPicked() {
    box.innerHTML = picked.map(function (it, i) { return '<span><em>' + he(it.k) + '</em><b>' + he(it.t) + '</b><button type="button" data-i="' + i + '" aria-label="Remove ' + he(it.t) + '">&times;</button><small>' + he(it.w) + '</small></span>'; }).join('');
    suggest();
  }
  function addIt(it) { if (!has(it)) { picked.push(it); drawPicked(); } }
  box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { picked.splice(+b.getAttribute('data-i'), 1); drawPicked(); } });
  function find(q) {
    var w = norm(q).split(' ').filter(Boolean); if (!w.length) return [];
    var out = [];
    IX.forEach(function (it) {
      var tt = norm(it.t), all = tt + ' ' + norm(it.w + ' ' + it.a), sc = 0;
      for (var i = 0; i < w.length; i++) { if (all.indexOf(w[i]) < 0) return; sc += tt.indexOf(w[i]) > -1 ? (tt.indexOf(w[i]) === 0 ? 3 : 2) : 1; }
      sc += it.k === 'Lesson' ? 1 : 0; out.push([sc, it]);
    });
    return out.sort(function (a, b) { return b[0] - a[0]; }).slice(0, 8).map(function (z) { return z[1]; });
  }
  /* words are only letters, digits and # after norm(), so they're safe in a pattern */
  function mark(s, q) { var h = he(s); norm(q).split(' ').filter(function (z) { return z.length > 1; }).forEach(function (w) { h = h.replace(new RegExp('(' + w + ')', 'ig'), '<mark>$1</mark>'); }); return h; }
  function draw() {
    hits = find(inp.value); sel = hits.length ? 0 : -1;
    res.innerHTML = hits.length ? hits.map(function (it, i) { return '<li role="option" id="wd-o' + i + '" aria-selected="' + (i === sel) + '"><em class="' + cls(it.k) + '">' + he(it.k) + '</em><b>' + mark(it.t, inp.value) + '</b><small>' + he(it.w) + '</small></li>'; }).join('') : '<li class="none">Nothing called that. Try one word, like masking or noise.</li>';
    var open = inp.value.trim().length > 0; res.hidden = !open; inp.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (sel > -1) inp.setAttribute('aria-activedescendant', 'wd-o0'); else inp.removeAttribute('aria-activedescendant');
  }
  function pick(i) { if (hits[i]) { addIt(hits[i]); inp.value = ''; draw(); inp.focus(); } }
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', function (e) {
    if (res.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!hits.length) return; sel = (sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; res.querySelectorAll('li').forEach(function (li, i) { li.setAttribute('aria-selected', i === sel); }); inp.setAttribute('aria-activedescendant', 'wd-o' + sel); res.children[sel].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
    else if (e.key === 'Escape') { inp.value = ''; draw(); }
  });
  res.addEventListener('mousedown', function (e) { var li = e.target.closest('li[role=option]'); if (li) { e.preventDefault(); pick([].indexOf.call(res.children, li)); } });
  d.addEventListener('click', function (e) { if (!e.target.closest('.wd-cb')) { res.hidden = true; inp.setAttribute('aria-expanded', 'false'); } });
  function suggest() {
    var tx = norm(allText()), found = IX.filter(function (it) { return it.k !== 'Article' && it.t.length > 14 && tx.indexOf(norm(it.t)) > -1 && norm(t.value).indexOf(norm(it.t)) < 0 && !has(it); }).slice(0, 4);
    sug.querySelectorAll('button').forEach(function (b) { b.remove(); });
    found.forEach(function (it) { var b = d.createElement('button'); b.type = 'button'; b.textContent = '+ ' + it.t; b.title = it.w; b.addEventListener('click', function () { addIt(it); }); sug.appendChild(b); });
    sug.hidden = !found.length;
  }
  var st; $('wb-bf').addEventListener('input', function () { clearTimeout(st); st = setTimeout(suggest, 600); }); suggest();

  /* ---- the blog section builder ----
     Sections are kept in the page (li.wb-b); text is saved on this computer as it's typed, photographs are not (too big to keep). */
  var wl = $('wb-list'), cover = '', WBD = 'coap-wb-draft', wbt;
  var KLBL = { text: 'Text', head: 'Heading', img: 'Images' };
  var WHO = 'coap-wd-author'; $('wb-au').value = store.get(WHO) || '';
  $('wb-au').addEventListener('change', function () { store.set(WHO, $('wb-au').value.trim()); });
  function blk(kind, val, cap) {
    var li = d.createElement('li'); li.className = 'wb-b'; li.setAttribute('data-k', kind);
    var bar = '<div class="wb-bar"><b>' + KLBL[kind] + '</b><span class="wb-wc"></span><button type="button" data-mv="-1" aria-label="Move this section up">' + UP + '</button><button type="button" data-mv="1" aria-label="Move this section down">' + DOWN + '</button><button type="button" data-rm aria-label="Remove this section">' + BIN + '</button></div>';
    if (kind === 'head') li.innerHTML = bar + '<input class="wd-in" placeholder="A heading for the next part" aria-label="Heading">';
    else if (kind === 'text') li.innerHTML = bar + '<textarea class="wd-ta wb-ta" spellcheck="true"  placeholder="Write or paste this part." aria-label="Text"></textarea>';
    else li.innerHTML = bar + '<ul class="wd-ph wb-ph"></ul><label class="wd-drop"><input type="file" accept="image/*" multiple><span>Drop images here, or click to choose them</span><small>Add one, or several to sit side by side.</small></label><input class="wd-in" placeholder="Caption (optional): what the images show" aria-label="Caption">';
    var f = li.querySelector('input.wd-in, textarea'); if (kind === 'img') f = li.querySelector('input.wd-in');
    if (kind === 'img') { if (cap) f.value = cap; } else if (val) f.value = val;
    li.insertAdjacentHTML('beforeend', '<div class="wb-ins" role="group" aria-label="Add a section below this one"><button type="button" data-ins="text">' + PLUS + 'Text</button><button type="button" data-ins="head">' + PLUS + 'Heading</button><button type="button" data-ins="img">' + PLUS + 'Images</button></div>');
    li.id = 'wb-s' + (++SEQ);
    wl.appendChild(li); return li;
  }
  var SEQ = 0;
  /* an images section holds one or more images, in the order they were added */
  function addShots(li, files) {
    var list = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type); });
    list.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    return Promise.all(list.map(shrink)).then(function (urls) {
      var ul = li.querySelector('.wb-ph');
      urls.forEach(function (u) {
        var t = d.createElement('li'); t.setAttribute('data-src', u);
        t.innerHTML = '<img alt="" src="' + u + '"><button type="button" class="x" aria-label="Remove this image">&times;</button>';
        ul.appendChild(t);
      });
    }).catch(function (er) { $('wd-err').textContent = 'Couldn\'t read ' + er.message + '. Try saving it as a JPEG.'; });
  }
  function wbKeep() {
    clearTimeout(wbt);
    wbt = setTimeout(function () {
      store.set(WBD, { au: $('wb-au').value, b: [].map.call(wl.children, function (li) {
        var k = li.getAttribute('data-k'); return { k: k, v: k === 'img' ? '' : (li.querySelector('input.wd-in, textarea').value), c: k === 'img' ? li.querySelector('input.wd-in').value : '' };
      }) });
      $('wb-saved').textContent = 'Your words are saved on this computer. Photographs are not, so add those last.';
    }, 500);
  }
  var wsv = store.get(WBD);
  if (wsv && wsv.b && wsv.b.length) { wsv.b.forEach(function (z) { blk(z.k, z.v, z.c); }); } else blk('text');
  $('wb-bf').addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]'); if (a) { var n = blk(a.getAttribute('data-add')); var f = n.querySelector('textarea, input.wd-in'); if (f && n.getAttribute('data-k') !== 'img') f.focus(); wbKeep(); return; }
    var li = e.target.closest('.wb-b'); if (!li) return;
    var ins = e.target.closest('[data-ins]');
    if (ins) { var nb = blk(ins.getAttribute('data-ins')); wl.insertBefore(nb, li.nextSibling); var nf = nb.querySelector('textarea, input.wd-in'); if (nf && nb.getAttribute('data-k') !== 'img') nf.focus(); wbKeep(); return; }
    var mv = e.target.closest('[data-mv]');
    if (mv) { var up = mv.getAttribute('data-mv') === '-1', o = up ? li.previousElementSibling : li.nextElementSibling; if (o) wl.insertBefore(up ? li : o, up ? o : li); wbKeep(); return; }
    if (e.target.closest('[data-rm]')) { li.remove(); wbKeep(); return; }
    var rx = e.target.closest('.wb-ph .x'); if (rx) rx.closest('li').remove();
  });
  $('wb-bf').addEventListener('input', wbKeep); $('wb-au').addEventListener('input', wbKeep);
  $('wb-bf').addEventListener('change', function (e) {
    var inp = e.target; if (inp.type !== 'file' || !inp.files[0]) return;
    addShots(inp.closest('.wb-b'), inp.files); inp.value = '';
  });
  /* a photograph dropped on a photograph section, or on the main photograph box */
  $('wd-form').addEventListener('dragover', function (e) { if (e.target.closest('.wb-b[data-k=img] .wd-drop, #wb-cd, #wb-bd')) e.preventDefault(); });
  $('wd-form').addEventListener('drop', function (e) {
    var z = e.target.closest('.wb-b[data-k=img] .wd-drop, #wb-cd, #wb-bd'); if (!z || !e.dataTransfer || !e.dataTransfer.files[0]) return;
    e.preventDefault();
    if (z.id === 'wb-cd' || z.id === 'wb-bd') shrink(e.dataTransfer.files[0]).then(z.id === 'wb-cd' ? setCover : setBefore).catch(function () {}); else addShots(z.closest('.wb-b'), e.dataTransfer.files);
  });
  var before = '';
  function one(box, drop, u, rm) {
    $(box).innerHTML = u ? '<img alt="" src="' + u + '"><button type="button" class="tlink" data-rm1="' + rm + '" style="background:none;border:0;padding:0;font:inherit;cursor:pointer">' + (rm === 'b' ? 'Remove it, or choose a different image' : 'Choose a different image') + '</button>' : '';
    $(drop).hidden = !!u;
  }
  function setCover(u) { cover = u || ''; one('wb-cv', 'wb-cd', cover, 'c'); }
  function setBefore(u) { before = u || ''; one('wb-bv', 'wb-bd', before, 'b'); }
  function pickOne(inp, set) { inp.addEventListener('change', function (e) { if (e.target.files[0]) shrink(e.target.files[0]).then(set).catch(function (er) { $('wd-err').textContent = 'Couldn\'t read ' + er.message + '. Try saving it as a JPEG.'; }); e.target.value = ''; }); }
  pickOne($('wb-cfile'), setCover); pickOne($('wb-bfile'), setBefore);
  $('wd-form').addEventListener('click', function (e) { var r = e.target.closest('[data-rm1]'); if (r) (r.getAttribute('data-rm1') === 'b' ? setBefore : setCover)(''); });
  function allText() { return !wl ? '' : [].map.call(wl.querySelectorAll('textarea, .wb-b[data-k=head] input.wd-in'), function (f) { return f.value; }).join('\n'); }
  /* What goes to the back end: the photographs in order (the main one first) and the sections as marked-up text.
     ops/jobs/blog/ROUTINE.md tells the job how to read the marks. */
  function blogPayload() {
    var photos = [cover], lines = ['[[SECTION BUILDER]]'], len = 0, empty = 0;
    if (!isBlog() && before) { photos.push(before); lines.push('[[AFTER: photo 1]]', '[[BEFORE: photo 2]]'); } else lines.push('[[COVER: photo 1]]');
    [].forEach.call(wl.children, function (li) {
      var k = li.getAttribute('data-k');
      if (k === 'img') {
        var th = li.querySelectorAll('.wb-ph li'); if (!th.length) { empty++; return; }
        var nums = [].map.call(th, function (t) { photos.push(t.getAttribute('data-src')); return photos.length; });
        var c = li.querySelector('input.wd-in').value.trim();
        lines.push((nums.length > 1 ? '[[PHOTOS ' + nums.join(', ') + ']]' : '[[PHOTO ' + nums[0] + ']]') + (c ? ' caption: ' + c : ''));
      } else {
        var v = li.querySelector('input.wd-in, textarea').value.trim(); if (!v) return;
        if (k === 'head') lines.push('[[HEADING]] ' + v.replace(/\s+/g, ' ')); else { lines.push('[[TEXT]]\n' + v); len += v.length; }
      }
    });
    /* an edit sent under another series or number says which post it was, so the job updates that lesson and doesn't make a second one */
    if (EDIT && EDIT.k !== 'blog' && !isBlog() && +EDIT.no && (EDIT.k !== kind() || +EDIT.no !== +$('wd-no').value)) lines.splice(1, 0, '[[WAS: ' + EDIT.k + ' ' + (+EDIT.no) + ']]');
    return { text: lines.join('\n\n'), photos: photos, len: len, empty: empty };
  }

  var run = $('wd-run');
  /* ---- edit a post that's already published ----
     What was sent stays in the private ops repo. Edit asks the send script for it (with the key) and reads it back into the builder; publishing again with the same number (or, for a blog post, the same title) updates the same lesson or article. */
  function dataUrl(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('image'); return r.blob(); }).then(function (b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(b); }); }); }
  function endEdit() { EDIT = null; showEd(); setNo(); }
  /* ---- each kind (blog post, deep dive, Slider Sunday) keeps its own work ----
     Picking another kind puts what's on the page aside and shows that kind's own work, or a blank form. Picking the first
     kind again brings it back. A dot on the picker marks a kind with work put aside. */
  function fam(k) { return k === 'blog' ? 'blog' : 'lesson'; }   /* a deep dive and a Slider Sunday are the same piece of work under another name: switching between them keeps what's on the page */
  var CUR = fam(kind()), STASH = {};
  function hasWork() { return !!(EDIT || t.value.trim() || cover || allText().trim() || wl.querySelector('.wb-ph li')); }
  function showEd() {
    var ed = $('wd-ed'); if (!EDIT) { ed.hidden = true; return; }
    ed.hidden = false;
    ed.innerHTML = '<b>Editing: ' + he(EDIT.title || 'your post') + '</b> Make your changes, then publish. It updates the same ' + (EDIT.k === 'blog' ? 'article, as long as the title stays the same' : 'lesson') + '. <button type="button" class="tlink" id="wd-edx" style="background:none;border:0;padding:0;font:inherit;cursor:pointer">Start a new one instead</button>';
  }
  function dots() { d.querySelectorAll('input[name=ser]').forEach(function (r) { r.parentNode.classList.toggle('has', r.value === 'blog' ? !!STASH.blog : !!STASH.lesson && CUR === 'blog' && r.value === (STASH.lesson.k || 'dd')); }); }
  function swap(k) {
    k = fam(k);
    if (k === CUR) return;
    if (hasWork()) { var f = d.createDocumentFragment(); while (wl.firstChild) f.appendChild(wl.firstChild); STASH[CUR] = { t: t.value, c: cover, b: before, e: EDIT, f: f, k: LASTK }; } else delete STASH[CUR];
    var z = STASH[k]; delete STASH[k]; CUR = k; wl.innerHTML = '';
    if (z) { t.value = z.t; setCover(z.c); setBefore(z.b); EDIT = z.e; wl.appendChild(z.f); }
    else { t.value = ''; setCover(''); setBefore(''); EDIT = null; blk('text'); }
    showEd(); dots(); $('wd-err').textContent = '';
  }
  var LASTK = kind();   /* which of deep dive / Slider Sunday was picked last, so work put aside for a blog post comes back under the right one */
  d.querySelectorAll('input[name=ser]').forEach(function (r) { r.addEventListener('change', function () { if (kind() !== 'blog') LASTK = kind(); }); });
  /* leaving the page with images or an edit on it: the browser asks first (typed words are saved on this computer, images aren't) */
  var SENT = false; $('wd-form').addEventListener('input', function () { SENT = false; });
  window.addEventListener('beforeunload', function (e) { if (!SENT && (EDIT || cover || wl.querySelector('.wb-ph li') || Object.keys(STASH).length)) { e.preventDefault(); e.returnValue = ''; } });
  function startEdit(btn) {
    var dir = btn.getAttribute('data-dir'), k = btn.getAttribute('data-k'), err = $('wd-err'); err.textContent = '';
    if ((fam(k) === CUR ? hasWork() : STASH[fam(k)]) && !window.confirm('Open "' + btn.getAttribute('data-t') + '" to edit? It replaces the ' + TXT[k].hd + ' you have open here.')) return;
    btn.disabled = true; btn.textContent = 'Opening…';
    post({ action: 'source', key: KEY, id: btn.getAttribute('data-src') }).then(function (r) { if (!r || !r.ok || !r.post) throw new Error('nosource'); return r.post; }).then(function (src) {
      var n = src.photos | 0, urls = []; for (var i = 1; i <= n; i++) urls.push(dir + i + '.jpg');
      return Promise.all(urls.map(dataUrl)).then(function (imgs) { return { src: src, imgs: imgs }; });
    }).then(function (o) {
      var src = o.src, im = function (n) { return o.imgs[n - 1] || ''; }, text = String(src.text || '');
      d.querySelector('input[name=ser][value=' + k + ']').checked = true; if (k !== 'blog') LASTK = k; delete STASH[fam(k)]; swap(k);
      EDIT = { k: k, no: src.no || btn.getAttribute('data-no') || 0, title: src.title || btn.getAttribute('data-t') };
      if (k === 'blog' && src.type) { var ty = d.querySelector('input[name=ty][value=' + src.type + ']'); if (ty) ty.checked = true; }
      mode(); setNo();
      t.value = src.title || ''; if (src.author) $('wb-au').value = src.author;
      wl.innerHTML = ''; setCover(''); setBefore('');
      if (/^\s*\[\[SECTION BUILDER\]\]/.test(text)) {
        text.split(/\n\n(?=\[\[)/).forEach(function (c) {
          var m;
          if ((m = /^\[\[(?:COVER|AFTER): photo (\d+)\]\]/.exec(c))) setCover(im(+m[1]));
          else if ((m = /^\[\[BEFORE: photo (\d+)\]\]/.exec(c))) setBefore(im(+m[1]));
          else if ((m = /^\[\[HEADING\]\]\s*([\s\S]*)$/.exec(c))) blk('head', m[1].trim());
          else if ((m = /^\[\[TEXT\]\]\n?([\s\S]*)$/.exec(c))) blk('text', m[1]);
          else if ((m = /^\[\[PHOTOS? ([\d, ]+)\]\](?: caption: ([\s\S]*))?$/.exec(c))) {
            var li = blk('img', '', (m[2] || '').trim()), ul = li.querySelector('.wb-ph');
            m[1].split(',').forEach(function (z) { var u = im(+z); if (!u) return; var th = d.createElement('li'); th.setAttribute('data-src', u); th.innerHTML = '<img alt="" src="' + u + '"><button type="button" class="x" aria-label="Remove this image">&times;</button>'; ul.appendChild(th); });
          }
        });
      } else {
        /* written before the section builder. Its top image is whichever one was used when it was built (not always photo 1), and
           there's a before image only if it was built with one. The words go in one text section and the other images in one images
           section. Sending renumbers the images (top image first), so "Image 6" in the words is renumbered to match. */
        var cv = +btn.getAttribute('data-cv') || 1, bf = k === 'blog' ? 0 : +btn.getAttribute('data-bf') || 0, map = {}, nx = 1, rest = [];
        map[cv] = nx++; if (bf && bf !== cv) map[bf] = nx++;
        for (var q = 1; q <= o.imgs.length; q++) if (!map[q]) { map[q] = nx++; rest.push(im(q)); }
        text = text.replace(/(images?\s+)(\d+(?:\s*(?:,|&|and|to|-)\s*\d+)*)/gi, function (all, w, nums) { return w + nums.replace(/\d+/g, function (z) { return map[+z] || z; }); });
        setCover(im(cv)); if (bf && bf !== cv) setBefore(im(bf));
        blk('text', text);
        if (rest.length) { var li2 = blk('img'), ul2 = li2.querySelector('.wb-ph'); rest.forEach(function (u) { var th = d.createElement('li'); th.setAttribute('data-src', u); th.innerHTML = '<img alt="" src="' + u + '"><button type="button" class="x" aria-label="Remove this image">&times;</button>'; ul2.appendChild(th); }); }
      }
      if (!wl.children.length) blk('text');
      showEd(); dots();
      $('wd-draft').classList.remove('on'); $('wd-form').hidden = false; run.classList.remove('on');
      $('wd-form').scrollIntoView({ block: 'start' });
    }).catch(function (e) {
      err.textContent = e.message === 'nosource' ? 'This one can\'t be opened for editing yet. Message Tom and he\'ll sort it.' : 'Couldn\'t open that post just now. Try again in a minute.';
      $('wd-form').scrollIntoView({ block: 'start' });
    }).then(function () { btn.disabled = false; btn.textContent = 'Edit'; });
  }
  $('wd-mine').addEventListener('click', function (e) { var b = e.target.closest('.wd-edb'); if (b) startEdit(b); });
  $('wd-ms').addEventListener('input', function () { var q = $('wd-ms').value.trim().toLowerCase(); $('wd-mine').querySelectorAll('li').forEach(function (li) { li.hidden = !!q && li.textContent.toLowerCase().indexOf(q) < 0; }); });
  $('wd-form').addEventListener('click', function (e) {
    if (!e.target.closest('#wd-edx')) return;
    endEdit(); t.value = ''; wl.innerHTML = ''; blk('text'); setCover(''); setBefore('');
  });

  /* ---- the outline (left), the checklist, and what's left to do beside the publish button ----
     All three are redrawn from the form whenever it changes. */
  function words(v) { v = v.trim(); return v ? v.split(/\s+/).length : 0; }
  /* A text box grows with its words. Its height is measured on a hidden copy of the box, never by collapsing the box itself:
     collapsing it shortened the page for a moment, so the page jumped after every key press and the words under the cursor moved (Steven, Dec 2026). */
  var sizer = null;
  function fit(ta) {
    var w = ta.clientWidth; if (!w) return;   /* not on show yet */
    if (ta._fv === ta.value && ta._fw === w) return;
    if (!sizer) {
      sizer = d.createElement('textarea'); sizer.className = 'wd-ta wb-ta'; sizer.tabIndex = -1; sizer.readOnly = true; sizer.setAttribute('aria-hidden', 'true');
      sizer.style.cssText = 'position:fixed;left:-9999px;top:0;height:0;min-height:0;visibility:hidden;pointer-events:none';
      root.appendChild(sizer);   /* outside the form, so the form's observer doesn't see it */
    }
    sizer.style.width = getComputedStyle(ta).width; sizer.value = ta.value;
    var h = Math.max(120, sizer.scrollHeight + 2) + 'px';
    if (ta.style.height !== h) ta.style.height = h;
    /* if the hidden copy measured short in this browser, the box itself says by how much: grow it by that. Words must never sit
       out of sight inside the box, where the browser scrolls them about as you click and select (Steven, Dec 2026). */
    var over = ta.scrollHeight - ta.clientHeight;
    if (over > 0) ta.style.height = (ta.offsetHeight + over + 2) + 'px';
    if (ta.scrollTop) ta.scrollTop = 0;
    ta._fv = ta.value; ta._fw = w;
  }
  /* the stylesheet or the fonts arriving changes how the words wrap, so measure again */
  function refit() { if (wl) [].forEach.call(wl.querySelectorAll('textarea'), function (ta) { ta._fv = null; }); soon(); }
  link.addEventListener('load', refit);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(refit);
  function refresh() {
    if (!wl || !$('wd-ol')) return;
    function put(el, v) { if (el && el.textContent !== v) el.textContent = v; }
    var b = isBlog(), h = '', total = 0, pics = (cover ? 1 : 0) + (!b && before ? 1 : 0), emptyImg = 0;
    function row(id, cls, label, meta) { return '<li class="' + cls + '"><button type="button" data-go="' + id + '"><b>' + he(label) + '</b>' + (meta ? '<small>' + he(meta) + '</small>' : '') + '</button></li>'; }
    h += row('wd-t', 'k-top' + (t.value.trim() ? '' : ' no'), t.value.trim() || 'No title yet', '');
    h += row('wb-cf', 'k-top' + (cover ? '' : ' no'), cover ? (b ? 'Main photograph' : (before ? 'Finished and before images' : 'Finished image')) : (b ? 'No main photograph yet' : 'No finished image yet'), '');
    [].forEach.call(wl.children, function (li) {
      var k = li.getAttribute('data-k'), wc = li.querySelector('.wb-wc');
      if (k === 'head') { var hv = li.querySelector('input.wd-in').value.trim(); h += row(li.id, 'k-head' + (hv ? '' : ' no'), hv || 'Heading with no words yet', ''); }
      else if (k === 'text') {
        var ta = li.querySelector('textarea'), v = ta.value, w = words(v); total += w;
        fit(ta);
        put(wc, w ? w + (w === 1 ? ' word' : ' words') : '');
        h += row(li.id, 'k-text' + (w ? '' : ' no'), w ? v.trim().split(/\s+/).slice(0, 7).join(' ') + (w > 7 ? '…' : '') : 'Empty text section', w ? w + (w === 1 ? ' word' : ' words') : '');
      } else {
        var n = li.querySelectorAll('.wb-ph li').length; pics += n; if (!n) emptyImg++;
        put(wc, n ? n + (n === 1 ? ' image' : ' images') : '');
        h += row(li.id, 'k-img' + (n ? '' : ' no'), n ? n + (n === 1 ? ' image' : ' images') + (n > 1 ? ', side by side' : '') : 'No images added yet', li.querySelector('input.wd-in').value.trim());
      }
    });
    $('wd-ol').innerHTML = h;
  }
  var rft; function soon() { clearTimeout(rft); rft = setTimeout(refresh, 120); }
  $('wd-form').addEventListener('input', soon);
  if (window.MutationObserver) new MutationObserver(soon).observe($('wd-form'), { childList: true, subtree: true });
  window.addEventListener('resize', soon);
  root.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]'); if (!g) return;
    var el = $(g.getAttribute('data-go')); if (!el) return;
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
    var f = el.matches('input, textarea') ? el : el.querySelector('textarea, input:not([type=file])'); if (f) f.focus({ preventScroll: true });
  });
  refresh();

  /* ---- send, then wait for the draft ---- */
  var steps = run.querySelectorAll('li'), poll;
  function stepTo(i) { steps.forEach(function (s, j) { s.className = j < i ? 'done' : j === i ? 'now' : ''; }); }
  function waiting(id) {
    $('wd-form').hidden = true; run.classList.add('on'); stepTo(1);
    var n = 0;
    clearInterval(poll);
    poll = setInterval(function () {
      n++; if (n === 4) stepTo(2); if (n === 9) stepTo(3);
      get('action=status&id=' + encodeURIComponent(id)).then(function (r) {
        var s = r && r.status; if (!s) return;
        if (s.state === 'live' || s.state === 'held' || s.state === 'ready' || s.state === 'checked' || s.state === 'changes') { clearInterval(poll); run.classList.remove('on'); showDraft(s); }
        if (s.state === 'failed') { clearInterval(poll); run.classList.remove('on'); $('wd-form').hidden = false; $('wd-err').textContent = 'It didn\'t work this time (' + (s.error || 'unknown') + '). Tom has been told. Your post is still here.'; store.set(LAST, null); }
      }).catch(function () {});
      if (n > 180) { clearInterval(poll); }   /* an hour: the email still arrives */
    }, 20000);
  }
  function showDraft(s) {
    var dr = $('wd-draft');
    dr.innerHTML = '<div class="wd-card">' + (s.cover || s.previewUrl ? '<img src="' + he(s.cover || s.previewUrl.replace(/preview\.html$/, '1.jpg')) + '" alt="">' : '') + '<div>' +
      '<p class="mtag"><b>' + (s.state === 'live' ? (s.kind === 'blog' ? 'Live on the blog' : 'Live in Learn') : (s.state === 'held' ? 'With Tom to check' : 'Draft ready')) + '</b><span>' + (s.kind === 'blog' ? 'Blog' : '#' + he(s.no)) + '</span></p><h3 class="caps">' + he(s.card || s.title) + '</h3><ul class="wd-chk">' +
      (s.steps ? '<li>' + s.steps.length + ' steps, from your headings: ' + he(s.steps.join(', ')) + '</li>' : '') +
      (s.photos ? '<li>' + s.photos + ' photos placed</li>' : '') +
      (s.lessons && s.lessons.length ? '<li>' + s.lessons.length + ' lesson' + (s.lessons.length > 1 ? 's' : '') + ' linked: ' + he(s.lessons.join(', ')) + '</li>' : '') +
      (s.flags || []).map(function (f) { return '<li class="q">' + he(f) + '</li>'; }).join('') + '</ul>' +
      '<div class="wd-btns"><button class="btn" type="button" id="wd-open"><i data-icon="ext"></i>See how it looks</button><button class="btn ghost" type="button" id="wd-edit">Change something</button></div></div></div>' +
      (s.kolab ? '<div class="wd-kolab"><b>For The Merge on Kōlab</b><p>' + he(s.kolab) + '</p><div class="wd-btns"><button class="btn sm ghost" type="button" id="wd-copy">Copy the text</button></div></div>' : '') +
      '<div id="wd-chg" hidden style="display:grid;gap:10px"><label class="wd-lb" for="wd-nt">What should change?</label><textarea class="wd-note" id="wd-nt" placeholder="For example: step 2 should come before step 1, and photo 5 is the wrong one."></textarea>' +
      '<div class="wd-btns"><button class="btn" type="button" id="wd-snd">Send to Tom</button><button class="btn ghost" type="button" id="wd-fix">Edit my post and send it again</button></div></div>' +
      '<div class="wd-go" id="wd-ok"><button class="btn" type="button" id="wd-send"><i data-icon="check"></i>Looks right, send it to Tom and Rich</button><p>They get an email and publish it.</p></div>';
    dr.classList.add('on'); icons(dr);
    if (s.state === 'live' || s.state === 'held') $('wd-ok').hidden = true;   /* published already: nothing to approve */
    var see = s.previewUrl || '', live = s.url || (s.lessonId ? '/products/learning-resources/categories/2161117943/posts/' + s.lessonId : '');
    if (!see && !live) $('wd-open').hidden = true;
    $('wd-open').onclick = function () { if (see) { $('wd-if').src = see; $('wd-pv').classList.add('on'); } else window.open(live, '_blank'); };
    $('wd-edit').onclick = function () { $('wd-chg').hidden = false; $('wd-ok').hidden = true; $('wd-nt').focus(); };
    $('wd-fix').onclick = function () { dr.classList.remove('on'); $('wd-form').hidden = false; store.set(LAST, null); };
    if ($('wd-copy')) $('wd-copy').onclick = function (e) { try { navigator.clipboard.writeText(s.kolab); e.target.textContent = 'Copied'; } catch (er) {} };
    function checked(note) {
      post({ action: 'checked', id: s.id, note: note || '' }).then(function (r) {
        if (!r.ok) throw new Error(r.error);
        dr.classList.remove('on'); store.set(LAST, null);
        $('wd-sent').innerHTML = note ? '<b>Sent to Tom</b>He\'ll make the change, or send it back to you.' : '<b>With Tom and Rich</b>They\'ll publish it and let you know. It shows in Learn under Deep dives.';
        $('wd-sent').classList.add('on');
      }).catch(function (e) { alertBox(e.message); });
    }
    $('wd-send').onclick = function () { checked(''); };
    $('wd-snd').onclick = function () { var v = $('wd-nt').value.trim(); if (v) checked(v); };
  }
  function alertBox(m) { var p = d.createElement('p'); p.className = 'wd-err'; p.textContent = m; $('wd-draft').prepend(p); }
  $('wd-close').addEventListener('click', function () { $('wd-pv').classList.remove('on'); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('wd-pv').classList.remove('on'); });

  $('wd-make').addEventListener('click', function () {
    var err = $('wd-err'); err.textContent = '';
    var blog = isBlog(), bp = blogPayload(), miss = [], first = null;
    function need(what, el) { miss.push(what); if (!first) first = el; }
    if (!t.value.trim()) need('a title', t);
    if (!$('wb-au').value.trim()) need('your name under Author', $('wb-au'));
    if (!cover) need(blog ? 'the main photograph' : 'the finished image', $('wb-cf'));
    if (bp.len < 80) need('some text', wl.querySelector('textarea') || $('wb-bf'));
    if (bp.empty) need('an image in the empty images section (or remove that section)', $('wb-bf'));
    if (miss.length) {
      err.textContent = 'Before you publish, add ' + (miss.length > 1 ? miss.slice(0, -1).join(', ') + ' and ' + miss[miss.length - 1] : miss[0]) + '.';
      if (first.focus && first.matches('input, textarea')) first.focus(); else first.scrollIntoView({ block: 'center' });
      return;
    }
    store.set(WHO, $('wb-au').value.trim());
    var b = $('wd-make'), LBL = TXT[kind()].btn; b.disabled = true; b.lastChild.textContent = 'Sending…';
    run.classList.add('on'); $('wd-form').hidden = true; stepTo(0);
    post(blog ? { action: 'send', kind: 'blog', key: KEY, type: d.querySelector('input[name=ty]:checked').value, title: t.value.trim(), text: bp.text, author: $('wb-au').value.trim(), photos: bp.photos }
              : { action: 'send', key: KEY, series: d.querySelector('input[name=ser]:checked').value, no: +$('wd-no').value, title: t.value.trim(), text: bp.text,
           author: $('wb-au').value.trim(), lessons: picked.map(function (it) { return { t: it.t, w: it.w, u: it.u }; }), photos: bp.photos })
      .then(function (r) {
        b.disabled = false; b.lastChild.textContent = LBL;
        if (!r.ok) throw new Error(r.error || 'not sent');
        store.set(LAST, r.id); store.set(WBD, null); endEdit(); SENT = true; waiting(r.id);
      })
      .catch(function (e) { b.disabled = false; b.lastChild.textContent = LBL; run.classList.remove('on'); $('wd-form').hidden = false; err.textContent = 'It didn\'t send: ' + e.message + ' Your post is still here, so try again in a minute.'; });
  });

  /* came back to the page while a draft was being made */
  var last = store.get(LAST); if (last) waiting(last);
})();
