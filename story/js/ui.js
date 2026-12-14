/* S B & Sons — UI, scroll choreography, sections */
(function(){
  "use strict";
  var WA = "918126560338";
  var PRODUCTS = [
    {name:"Diamond Necklace Set", cat:"Diamond", desc:"Necklace with matching earrings", img:"diamond-necklace-1", tag:"New"},
    {name:"Antique Gold Jhumkas", cat:"Gold", desc:"Carved bells, emerald green drops", img:"gold-jhumka"},
    {name:"Diamond Line Necklace", cat:"Diamond", desc:"A cascade of natural diamonds", img:"diamond-necklace-2", tag:"New"},
    {name:"Gold Bridal Necklace Set", cat:"Gold", desc:"Layered necklace, earrings and ring", img:"gold-bridal", tag:"Bridal"},
    {name:"Solitaire Diamond Pendant", cat:"Diamond", desc:"One stone, nothing to hide", img:"diamond-pendant"},
    {name:"Gold Choker Set", cat:"Gold", desc:"Choker with earrings", img:"gold-choker"},
    {name:"Antique Silver Payal", cat:"Silver", desc:"Payal and bichhiya", img:"silver-payal", tag:"Silver"},
    {name:"Diamond Drop Necklace", cat:"Diamond", desc:"Natural diamonds, single drop", img:"diamond-necklace-3"},
    {name:"Silver Anklets & Toe Rings", cat:"Silver", desc:"Payal, bichhiya, toe rings", img:"silver-anklets"}
  ];
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function(s,c){return (c||document).querySelector(s)};
  var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  var clamp = function(v,a,b){return v<a?a:v>b?b:v};
  var vh = innerHeight, vw = innerWidth;

  window.__story = { t:0, mouseX:0, mouseY:0, mobile: vw < 980 };

  /* ---------- split text ---------- */
  $$("[data-split]").forEach(function(el){
    var i = 0;
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType === 3){
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function(word){
            if(!word) return;
            if(/^\s+$/.test(word)){ frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "w";
            word.split("").forEach(function(ch){
              var c = document.createElement("span"); c.className = "c"; c.textContent = ch;
              c.style.setProperty("--i", i++); w.appendChild(c);
            });
            frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if(n.nodeType === 1){ walk(n); }
      });
    })(el);
  });

  /* ---------- vault ---------- */
  var track = $("#vaultTrack");
  var arrow = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M3 13 13 3M5 3h8v8"/></svg>';
  PRODUCTS.forEach(function(p){
    var msg = encodeURIComponent("Hello SB & Sons, I'd like to know more about the " + p.name + ".");
    var el = document.createElement("article");
    el.className = "piece"; el.dataset.cat = p.cat;
    el.innerHTML =
      '<div class="piece__frame"><img src="img/'+p.img+'.webp" srcset="img/'+p.img+'-600.webp 600w, img/'+p.img+'.webp 1000w" sizes="(max-width: 1090px) 240px, (max-width: 1636px) 22vw, 360px" alt="'+p.name+'" loading="lazy" decoding="async">'+
      (p.tag?'<span class="piece__tag">'+p.tag+'</span>':'')+'</div>'+
      '<div class="piece__meta"><div><div class="piece__cat">'+p.cat+'</div><h3>'+p.name+'</h3><p class="piece__desc">'+p.desc+'</p></div>'+
      '<a class="piece__enq" href="https://wa.me/'+WA+'?text='+msg+'" target="_blank" rel="noopener" aria-label="Enquire about '+p.name+' on WhatsApp">'+arrow+'</a></div>';
    track.appendChild(el);
  });
  $("#vaultTotal").textContent = String(PRODUCTS.length).padStart(2,"0");
  var pieces = $$(".piece", track);
  var pieceImgs = pieces.map(function(p){return $("img",p)});
  var pieceFrames = pieces.map(function(p){return $(".piece__frame",p)});

  /* ---------- instagram wall ---------- */
  var plane = $("#wallPlane");
  var ig = []; for(var k=1;k<=20;k++) ig.push("img/ig"+String(k).padStart(2,"0")+".webp");
  for(var c=0;c<6;c++){
    var col = document.createElement("div"); col.className = "wall__col";
    col.style.animationDuration = (50 + c*9) + "s";
    var set = [];
    for(var r=0;r<5;r++) set.push(ig[(c*3 + r*7) % ig.length]);
    set = set.concat(set);
    col.innerHTML = set.map(function(s){return '<img src="'+s+'" srcset="'+s.replace(".webp","-480.webp")+' 480w, '+s+' 1080w" sizes="(max-width: 980px) 44vw, 30vw" alt="" loading="lazy" decoding="async">'}).join("");
    plane.appendChild(col);
  }

  /* ---------- quotes ---------- */
  var qs = $$("#quotes .q"), qdots = $("#qdots"), qi = 0, qTimer;
  qs.forEach(function(_,i){
    var b = document.createElement("button"); b.setAttribute("aria-label","Review "+(i+1));
    b.onclick = function(){ showQ(i) }; qdots.appendChild(b);
  });
  function showQ(i){
    qi = i; clearTimeout(qTimer);
    qs.forEach(function(q,j){ q.classList.toggle("is-on", j===i) });
    $$("button",qdots).forEach(function(b,j){ b.classList.remove("on"); void b.offsetWidth; if(j===i) b.classList.add("on") });
    qTimer = setTimeout(function(){ showQ((qi+1)%qs.length) }, 6000);
  }
  showQ(0);

  /* ---------- hours / open status (IST) ---------- */
  (function(){
    try{
      var parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(new Date());
      var get = function(t){ return (parts.find(function(p){return p.type===t})||{}).value };
      var dayMap = {Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
      var d = dayMap[get("weekday")], h = +get("hour") + (+get("minute"))/60;
      var li = $('#hours li[data-d="'+d+'"]'); if(li) li.classList.add("today");
      var open = d !== 1 && h >= 11 && h < 20;
      var st = $("#status");
      st.classList.toggle("open", open);
      $("span",st).textContent = open ? "Open now · until 8 PM" : (d===1 ? "Closed today · open Tuesday 11 AM" : (h < 11 ? "Opens today at 11 AM" : "Closed now · opens 11 AM"));
    }catch(e){}
  })();

  /* ---------- nav / menu ---------- */
  var nav = $("#nav"), burger = $("#burger"), menu = $("#menu");
  burger.addEventListener("click", function(){
    var o = burger.getAttribute("aria-expanded") !== "true";
    burger.setAttribute("aria-expanded", o); menu.classList.toggle("open", o);
  });
  $$("a", menu).forEach(function(a){ a.addEventListener("click", function(){ burger.setAttribute("aria-expanded",false); menu.classList.remove("open") }) });

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if(window.Lenis && !reduce){
    lenis = new Lenis({ lerp: .085, wheelMultiplier: .9, smoothWheel: true });
    lenis.stop();
    window.__lenis = lenis;
  }
  $$('a[href^="#"]').forEach(function(a){
    a.addEventListener("click", function(e){
      var id = a.getAttribute("href"); if(id.length < 2) id = "#top";
      var t = $(id); if(!t) return; e.preventDefault();
      if(lenis) lenis.scrollTo(t, { duration: 2.2, easing: function(x){ return 1 - Math.pow(1-x, 4) } });
      else t.scrollIntoView({behavior: reduce ? "auto" : "smooth"});
    });
  });

  /* ---------- cursor: gold diamond, context labels, sparkle trail ---------- */
  var fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  var cur = $(".cursor"), dot = $(".cursor__dot"), ring = $(".cursor__ring"), clabel = $(".cursor__label");
  var mx = vw/2, my = vh/2, rx = mx, ry = my, lastSX = mx, lastSY = my;
  if(fine) document.documentElement.classList.add("cur-on");
  var LABELS = [[".piece__enq","Enquire"],[".piece__frame","View"],[".house","Enter"],[".wall .btn","Follow"],["[href*='wa.me']","Chat"],["[href*='maps']","Map"],[".q, #quotes","Read"]];
  addEventListener("pointermove", function(e){
    mx = e.clientX; my = e.clientY;
    dot.style.transform = "translate3d("+mx+"px,"+my+"px,0)"; // the dot sits exactly on the pointer, every event
    window.__story.mouseX = (mx/vw)*2-1; window.__story.mouseY = (my/vh)*2-1;
    cur.classList.add("on");
    var dx = mx-lastSX, dy = my-lastSY;
    if(dx*dx+dy*dy > 260){ spark(mx, my); lastSX = mx; lastSY = my; }
  }, {passive:true});
  document.addEventListener("pointerover", function(e){
    var el = e.target;
    var link = el.closest && el.closest("a,button,[data-cursor]");
    var lab = "";
    for(var i=0;i<LABELS.length && !lab;i++){ if(el.closest && el.closest(LABELS[i][0])) lab = LABELS[i][1]; }
    cur.classList.toggle("is-link", !!link);
    cur.classList.toggle("has-label", !!lab);
    if(lab) clabel.textContent = lab;
  });
  document.addEventListener("mouseout", function(e){ if(!e.relatedTarget) cur.classList.remove("on") });
  addEventListener("pointerdown", function(){ cur.classList.add("down"); for(var i=0;i<10;i++) spark(mx, my, true) });
  addEventListener("pointerup", function(){ cur.classList.remove("down") });

  var sc = $("#sparks"), sx = sc.getContext("2d"), sparks = [], dpr = Math.min(devicePixelRatio||1, 2);
  function sizeSparks(){ sc.width = innerWidth*dpr; sc.height = innerHeight*dpr; sx.setTransform(dpr,0,0,dpr,0,0) }
  sizeSparks(); addEventListener("resize", sizeSparks);
  function spark(x, y, burst){
    if(!fine || reduce) return;
    var a = Math.random()*Math.PI*2, v = burst ? 1.5+Math.random()*2.5 : Math.random()*.6;
    sparks.push({x:x, y:y, vx:Math.cos(a)*v, vy:Math.sin(a)*v + (burst?0:.35), life:1, size: 2+Math.random()*(burst?4:3), rot:Math.random()*Math.PI, hue: Math.random()<.15});
    if(sparks.length > 70) sparks.shift();
  }
  function drawSparks(){
    sx.clearRect(0,0,innerWidth,innerHeight);
    for(var i=sparks.length-1;i>=0;i--){
      var p = sparks[i];
      p.life -= .022; if(p.life <= 0){ sparks.splice(i,1); continue }
      p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy *= .96; p.rot += .05;
      var r = p.size*p.life;
      sx.save(); sx.translate(p.x,p.y); sx.rotate(p.rot);
      sx.globalAlpha = p.life;
      sx.fillStyle = p.hue ? "#ffffff" : "#f4dca0";
      sx.shadowColor = "#d8b46a"; sx.shadowBlur = 8;
      sx.beginPath(); sx.moveTo(0,-r*2); sx.lineTo(r*.35,0); sx.lineTo(0,r*2); sx.lineTo(-r*.35,0); sx.closePath(); sx.fill();
      sx.beginPath(); sx.moveTo(-r*1.3,0); sx.lineTo(0,r*.3); sx.lineTo(r*1.3,0); sx.lineTo(0,-r*.3); sx.closePath(); sx.fill();
      sx.restore();
    }
  }

  /* ---------- custom scrollbar ---------- */
  var sbar = $("#sbar"), thumb = $("#sbarThumb"), sbPct = $("#sbarPct"), thumbH = 60, dragging = false, dragOff = 0, sbTimer;
  function docMax(){ return Math.max(1, document.documentElement.scrollHeight - innerHeight) }
  function scrollToY(y, smooth){ y = clamp(y, 0, docMax()); if(lenis) lenis.scrollTo(y, smooth ? {duration:1.2} : {immediate:true}); else scrollTo(0,y) }
  thumb.addEventListener("pointerdown", function(e){
    dragging = true; dragOff = e.clientY - thumb.getBoundingClientRect().top;
    sbar.classList.add("drag"); thumb.setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation();
  });
  thumb.addEventListener("pointermove", function(e){
    if(!dragging) return;
    var p = clamp((e.clientY - dragOff) / (innerHeight - thumbH), 0, 1);
    scrollToY(p*docMax(), false);
  });
  thumb.addEventListener("pointerup", function(){ dragging = false; sbar.classList.remove("drag") });
  sbar.addEventListener("pointerdown", function(e){
    if(e.target !== sbar) return;
    scrollToY((e.clientY - thumbH/2) / (innerHeight - thumbH) * docMax(), true);
  });
  function updateBar(y){
    thumbH = Math.max(48, innerHeight*innerHeight/document.documentElement.scrollHeight);
    var p = y/docMax();
    thumb.style.height = thumbH + "px";
    thumb.style.transform = "translateY(" + (p*(innerHeight - thumbH)) + "px)";
    sbPct.style.top = (p*(innerHeight - thumbH) + thumbH/2 - 11) + "px";
    sbPct.textContent = Math.round(p*100) + "%";
    sbar.classList.add("active"); clearTimeout(sbTimer); sbTimer = setTimeout(function(){ sbar.classList.remove("active") }, 900);
  }

  /* magnetic buttons */
  $$("[data-magnetic]").forEach(function(b){
    b.addEventListener("pointermove", function(e){
      var r = b.getBoundingClientRect();
      b.style.transform = "translate("+((e.clientX-r.left-r.width/2)*.25)+"px,"+((e.clientY-r.top-r.height/2)*.35)+"px)";
    });
    b.addEventListener("pointerleave", function(){ b.style.transform = "" });
  });

  /* ---------- reveal on view ---------- */
  $$(".sec-head, .agra__copy, .bespoke__copy, .visit__copy, .voices__score, .houses__row, .wall__copy").forEach(function(el){ el.classList.add("rv") });
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target) } });
  }, {threshold:.18});
  $$(".rv, .agra__photo").forEach(function(el){ io.observe(el) });

  /* ---------- hero: velvet spotlight + foil sheen follow the cursor ---------- */
  (function(){
    var h = $(".hero"), lines = $$(".hero__line"), tx = .5, ty = .45, cx = .5, cy = .45;

    addEventListener("pointermove", function(e){ tx = e.clientX / innerWidth; ty = e.clientY / innerHeight });
    (function loop(){
      // only the no-WebGL fallback uses this; with 3D on, check back rarely instead of working every frame
      if(!document.documentElement.classList.contains("no-gl")){ setTimeout(loop, 1500); return; }
      cx += (tx - cx) * .06; cy += (ty - cy) * .06;
      if(scrollY < innerHeight * 1.5){
        h.style.setProperty("--mx", (cx * 100).toFixed(2) + "%");
        h.style.setProperty("--my", (cy * 100).toFixed(2) + "%");
        var sh = (140 - cx * 180).toFixed(1) + "%";
        for(var i=0;i<lines.length;i++) lines[i].style.setProperty("--sheen", sh);
      }
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- pause looping CSS animations while their section is off screen ---------- */
  if("IntersectionObserver" in window){
    var pio = new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle("is-off", !e.isIntersecting) }) }, {rootMargin:"200px 0px"});
    $$(".wall, .marquee, .vault, .foot").forEach(function(el){ pio.observe(el) });
    // the vault's velvet texture is fetched only when the section is a screen or two away
    var nio = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("near"); nio.unobserve(e.target) } }) }, {rootMargin:"1500px 0px"});
    $$(".vault").forEach(function(el){ nio.observe(el) });
  }

  /* ---------- footer wordmark: reveal on view, light + tilt follow the cursor ---------- */
  (function(){
    var mark = $(".foot__mark"), g = mark && $(".foot__giant", mark), foot = $(".foot");
    if(!mark) return;
    if("IntersectionObserver" in window){
      new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting) mark.classList.add("in") }) }, {threshold:.25}).observe(mark);
    } else mark.classList.add("in");
    var raf = 0, px = .5, py = .4;
    foot.addEventListener("pointermove", function(e){
      var r = g.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width; py = (e.clientY - r.top) / r.height;
      if(!raf) raf = requestAnimationFrame(function(){
        raf = 0;
        g.style.setProperty("--fx", (px * 100).toFixed(1) + "%");
        g.style.setProperty("--fy", (py * 100).toFixed(1) + "%");
        g.style.setProperty("--tx", ((px - .5) * 6).toFixed(2) + "deg");
        g.style.setProperty("--ty", ((.5 - Math.max(0, Math.min(1, py))) * 5).toFixed(2) + "deg");
      });
    });
    foot.addEventListener("pointerleave", function(){
      g.style.setProperty("--fx", "50%"); g.style.setProperty("--fy", "40%");
      g.style.setProperty("--tx", "0deg"); g.style.setProperty("--ty", "0deg");
    });
  })();

  /* ---------- hero title finish: Mix / Gold / Silver ---------- */
  var heroTone = $(".hero__tone");
  (function(){
    if(!heroTone) return;
    var btns = $$("button", heroTone), saved = 0;
    try { saved = +localStorage.getItem("sbTone") || 0 } catch(e){}
    function setTone(n){
      window.__story.tone = n;
      btns.forEach(function(b){ b.setAttribute("aria-checked", String(+b.dataset.tone === n)) });
      try { localStorage.setItem("sbTone", n) } catch(e){}
    }
    btns.forEach(function(b){ b.addEventListener("click", function(){ setTone(+b.dataset.tone) }) });
    setTone(saved > 2 ? 0 : saved);
  })();

  /* ---------- measurements ---------- */
  var chapters = $$("[data-ch]"), mids = [], chText = [], chHindi = [];
  var vault = $("#vault"), vaultTop = 0, vaultH = 0, trackW = 0;
  var taj = $$(".taj path"), tajLens = [], agra = $("#agra"), agraTop = 0, agraH = 0;
  var parallaxEls = [$(".agra__frame img"), $(".bespoke__img img")];
  var rail = $("#rail"), railSpans = $$("span", rail);
  var heroWord = $(".hero__word"), heroTag = $(".hero__tag"), heroFoot = $(".hero__foot"), heroEye = $(".hero__eyebrow"), heroVel = $(".hero__velvet"), heroSub = $(".hero__sub"), heroCrest = $(".hero__crest");
  var wa = $(".wa-float");
  chapters.forEach(function(ch){ chText.push($(".chapter__text", ch)); chHindi.push($(".chapter__hindi", ch)) });
  taj.forEach(function(p){ var L = p.getTotalLength(); tajLens.push(L); p.style.strokeDasharray = L; p.style.strokeDashoffset = L });

  function absTop(el){ var y = 0; while(el){ y += el.offsetTop; el = el.offsetParent } return y }
  function measure(){
    vh = innerHeight; vw = innerWidth;
    window.__story.mobile = vw < 980;
    mids = chapters.map(function(ch, i){
      if(i === 0) return 0;
      return absTop(ch) + (ch.offsetHeight - vh) / 2;
    });
    vaultTop = absTop(vault); vaultH = vault.offsetHeight;
    trackW = track.scrollWidth;
    agraTop = absTop(agra); agraH = agra.offsetHeight;
  }
  measure();
  addEventListener("resize", function(){ measure() });
  addEventListener("load", measure);

  /* ---------- vault: swipe / drag / sideways trackpad, both ways ----------
     The rail is driven by the page scroll, so a sideways gesture is turned into page scroll over the
     vault's pinned range: everything stays in one place and in sync. Release glides on and settles on
     the nearest piece. Vertical swipes keep scrolling the page as usual. */
  (function(){
    var pin = $(".vault__pin"); if(!pin) return;
    function cur(){ return lenis ? lenis.scroll : scrollY }
    function range(){ return [vaultTop, vaultTop + vaultH - vh] }
    function perPx(){ return (vaultH - vh) / Math.max(1, trackW - vw) }   // page px per rail px
    function go(y, opt){
      var r = range(); y = clamp(y, r[0], r[1]);
      if(lenis) lenis.scrollTo(y, opt || { immediate: true, force: true });
      else scrollTo(0, y);
    }
    // the scroll position that puts piece p in the focus spot
    function yFor(p){
      var el = pieces[p], f = vw < 980 ? .5 : .62;
      var x = vw * f - (el.offsetLeft + el.offsetWidth / 2), maxX = Math.max(1, trackW - vw);
      return vaultTop + clamp(-x / maxX, 0, 1) * (vaultH - vh);
    }
    function nearest(y){
      var best = 0, bd = 1e9;
      for(var p = 0; p < pieces.length; p++){ var d = Math.abs(yFor(p) - y); if(d < bd){ bd = d; best = p } }
      return best;
    }
    function settle(y, dir, from){
      var best = nearest(y);
      // a clear swipe always moves at least one piece in its direction
      if(dir > 0 && best <= from) best = Math.min(pieces.length - 1, from + 1);
      if(dir < 0 && best >= from) best = Math.max(0, from - 1);
      go(yFor(best), lenis ? { duration: 1.1, easing: function(x){ return 1 - Math.pow(1 - x, 4) }, force: true } : null);
    }

    var down = false, dragging = false, moved = false, sx = 0, sy = 0, sY = 0, lastX = 0, lastT = 0, vel = 0, pid = null, from = 0;
    pin.addEventListener("pointerdown", function(e){
      if(e.pointerType === "mouse" && e.button !== 0) return;
      down = true; dragging = false; moved = false; pid = e.pointerId;
      sx = lastX = e.clientX; sy = e.clientY; sY = cur(); lastT = performance.now(); vel = 0; from = nearest(sY);
    });
    addEventListener("pointermove", function(e){
      if(!down || e.pointerId !== pid) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if(!dragging){
        if(Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2){ if(Math.abs(dy) > 12) down = false; return }
        dragging = moved = true; pin.classList.add("dragging");
        try { pin.setPointerCapture(pid) } catch(err){}
      }
      var now = performance.now(), dt = Math.max(1, now - lastT);
      vel = vel * .6 + ((e.clientX - lastX) / dt) * .4;                   // rail px per ms, smoothed
      lastX = e.clientX; lastT = now;
      go(sY - dx * perPx());
    }, { passive: true });
    function up(e){
      if(!down || (e && e.pointerId !== pid)) return;
      down = false;
      if(!dragging) return;
      dragging = false; pin.classList.remove("dragging");
      if(performance.now() - lastT > 120) vel = 0;                        // finger rested before letting go
      var dx = lastX - sx;
      settle(cur() - vel * 260 * perPx(), Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : 0, from);   // fling on, land on a piece
    }
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
    // a drag is not a click on the enquiry button underneath
    pin.addEventListener("click", function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); moved = false } }, true);
    pin.addEventListener("dragstart", function(e){ e.preventDefault() });

    // sideways trackpad / shift+wheel over the rail
    var wheelEnd = 0;
    pin.addEventListener("wheel", function(e){
      var dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if(Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      var base = lenis ? lenis.targetScroll : scrollY;
      go(base + dx * perPx(), lenis ? { lerp: .12, force: true } : null);
      clearTimeout(wheelEnd);
      wheelEnd = setTimeout(function(){ var y = lenis ? lenis.targetScroll : scrollY; settle(y, 0, nearest(y)) }, 180);
    }, { passive: false });
  })();

  function storyT(y){
    if(y <= mids[0]) return 0;
    for(var i=0;i<mids.length-1;i++){
      if(y < mids[i+1]) return i + (y - mids[i]) / (mids[i+1] - mids[i]);
    }
    return (mids.length-1) + (y - mids[mids.length-1]) / vh;
  }

  /* ---------- main loop ---------- */
  var lastY = -1;
  function frame(time){
    if(lenis) lenis.raf(time);
    var y = lenis ? lenis.scroll : scrollY;

    // cursor
    // ring: time-based, so it stays snappy even when frames are slow (was a fixed 38% per frame)
    var cdt = Math.min(.1, (time - (frame._t || time)) / 1000); frame._t = time;
    var ck = 1 - Math.exp(-cdt * 34);
    rx += (mx-rx)*ck; ry += (my-ry)*ck;
    dot.style.transform = "translate3d("+mx+"px,"+my+"px,0)";
    ring.style.transform = "translate3d("+rx+"px,"+ry+"px,0)";
    if(sparks.length) drawSparks(); else if(sc._dirty !== false){ sx.clearRect(0,0,innerWidth,innerHeight); sc._dirty = false }
    if(sparks.length) sc._dirty = true;

    if(y !== lastY){
      lastY = y;
      updateBar(y);
      var t = storyT(y);
      window.__story.t = t;
      nav.classList.toggle("is-scrolled", y > 40);
      wa.classList.toggle("show", y > vh*.8);

      // hero: the foil letters hand over to gold dust at the same pixels (scene.js), which then forms the diamond
      var wk = clamp((t - .008) / .03, 0, 1);
      heroWord.style.opacity = 1 - wk;
      var ok = clamp(t / .1, 0, 1);
      heroTag.style.opacity = heroEye.style.opacity = heroFoot.style.opacity = heroSub.style.opacity = heroCrest.style.opacity = 1 - ok;
      if(heroTone){ heroTone.style.opacity = 1 - ok; heroTone.style.pointerEvents = ok > .5 ? "none" : "" }
      heroVel.style.opacity = .3 * (1 - clamp(t / .3, 0, 1));

      // chapter text choreography
      for(var i=1;i<chapters.length;i++){
        var d = t - i; // -1..1 around chapter centre
        var a = 1 - clamp((Math.abs(d) - .18) / .34, 0, 1);
        var tx = chText[i];
        tx.style.opacity = a;
        // phones: the copy travels with the finger (half scroll speed) instead of sitting pinned
        tx.style.transform = "translate3d(0,"+(d * -(vw < 980 ? vh * .5 : 90))+"px,0)";
        tx.style.filter = a < .99 ? "blur("+((1-a)*8)+"px)" : "none";
        if(chHindi[i]){
          var base = chapters[i].classList.contains("chapter--center") && vw>=980 ? "translateX(-50%) " : "";
          if(vw < 980) base = "translateX(-50%) ";
          chHindi[i].style.transform = base + "translate3d("+(d*-120)+"px,"+(d*60)+"px,0)";
          chHindi[i].style.opacity = clamp(1 - Math.abs(d)*1.2, 0, 1);
        }
      }

      // rail
      var ri = Math.round(clamp(t,0,4));
      railSpans.forEach(function(s,j){ s.classList.toggle("on", j===ri) });
      rail.style.setProperty("--p", clamp(t/4,0,1));
      rail.classList.toggle("hide", t > 4.45 || t < 0.3);

      // vault
      var vp = clamp((y - vaultTop) / (vaultH - vh), 0, 1);
      var maxX = trackW - vw;
      var x = -vp * maxX;
      track.style.transform = "translate3d("+x+"px,0,0)";
      $("#vaultBar").style.transform = "scaleX("+vp+")";
      var best = 0, bestD = 1e9;
      for(var p=0;p<pieces.length;p++){
        var el = pieces[p];
        var cx = el.offsetLeft + x + el.offsetWidth/2;
        var off = (cx - vw*(vw < 980 ? .5 : .62)) / vw; // focus slightly right of centre (centred on phones)
        var ad = Math.abs(off);
        if(ad < bestD){ bestD = ad; best = p }
        var rot = clamp(-off*38, -55, 55);
        var z = -Math.min(ad,1.2)*420;
        var lift = Math.sin(p*1.7)*24;
        el.style.transform = "translate3d(0,"+lift+"px,"+z+"px) rotateY("+rot+"deg)";
        el.style.opacity = clamp(1.25 - ad*0.9, .25, 1);
        pieceImgs[p].style.transform = "scale(1.12) translateX("+(off*-30)+"px)";
        pieceFrames[p].style.setProperty("--sh", (off*-260)+"%");
      }
      $("#vaultIdx").textContent = String(best+1).padStart(2,"0");

      // taj drawing
      var ap = clamp((y + vh*.85 - agraTop) / (vh*1.1), 0, 1);
      for(var tj=0;tj<taj.length;tj++){
        var local = clamp(ap*1.6 - tj*0.035, 0, 1);
        taj[tj].style.strokeDashoffset = tajLens[tj] * (1 - local);
      }

      // parallax images
      parallaxEls.forEach(function(img){
        if(!img) return;
        var r = img.parentNode.getBoundingClientRect();
        var pr = (r.top + r.height/2 - vh/2) / vh;
        img.style.transform = "translate3d(0,"+(pr*-60 - 30)+"px,0)";
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- loader + title intro: one continuous opening ----------
     With the intro (html.intro, set in <head>), the old loader never shows: the polished metal title flies
     in on black at once, a fine gold line under it fills with the real loading progress and a soft light
     passes over the metal while it waits. Once everything is ready the black lifts, the hero builds up
     around the title, the particle title forms beneath the metal, and the metal morphs into it: it breaks up
     in organic patches into grains of its own colour that shrink, drift and twinkle into the glitter. Without the intro (reduced motion, deep link, no canvas) the classic loader runs. */
  var html = document.documentElement, finished = false;
  function revealHero(){ $(".hero").classList.add("revealed") }
  function pageReady(){ document.body.classList.remove("is-loading"); if(lenis) lenis.start(); measure() }
  function classicFinish(){
    $("#loader").classList.add("done");
    setTimeout(revealHero, 350);
    pageReady();
  }
  var intro = html.classList.contains("intro") ? titleIntro() : null;

  var bar = $("#loaderBar"), pct = $("#loaderPct"), shown = 0, target = 0, done = false;
  var start = performance.now();
  var fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  var sceneReady = new Promise(function(res){
    if(window.__sceneReady) res(); else addEventListener("scene-ready", res, {once:true});
    setTimeout(res, 9000);
  });
  fontsReady.then(function(){ target = Math.max(target, 40) });
  sceneReady.then(function(){ target = Math.max(target, 85) });
  Promise.all([fontsReady, sceneReady]).then(function(){ target = 100 });
  var lastTick = performance.now(), fullAt = 0;
  (function tick(){
    var now = performance.now(), dt = Math.min(.25, (now - lastTick)/1000); lastTick = now;
    if(!done && target < 30) target = Math.min(30, (now-start)/40);
    shown += (target - shown) * (1 - Math.pow(.004, dt));
    if(target === 100 && !fullAt) fullAt = now;
    bar.style.width = shown + "%"; pct.textContent = Math.round(shown);
    if(intro) intro.progress(shown / 100);
    if(fullAt && now - fullAt > 500 && now - start > 1200){ if(!done){ done = true; finish() } return; }
    requestAnimationFrame(tick);
  })();
  setTimeout(function(){ if(!done){ done = true; finish() } }, 12000);
  function finish(){
    finished = true;
    bar.style.width = "100%"; pct.textContent = "100";
    measure();
    if(intro && intro.alive()) intro.loaded();
    else classicFinish();
  }

  function titleIntro(){
    var mv = $("#marvel"), alive = true, prog = 0, loadedAt = 0;
    var api = {
      alive: function(){ return alive },
      progress: function(p){ prog = Math.max(prog, p) },
      loaded: function(){ if(!loadedAt) loadedAt = performance.now() }
    };
    function bail(){
      alive = false; html.classList.remove("intro");                     // the classic loader takes over
      if(mv && mv.parentNode) mv.parentNode.removeChild(mv);
      if(finished) classicFinish();
    }
    // the title must be measured in its real font, or the metal and the particles would not line up
    var fontLoad = document.fonts && document.fonts.load ? document.fonts.load("600 100px Manrope") : Promise.resolve();
    Promise.race([fontLoad, new Promise(function(r){ setTimeout(r, 3000) })]).then(function(){
      requestAnimationFrame(function(){ try { run() } catch(e){ bail() } });
    }, bail);
    return api;

    function run(){
    var lines = $$(".hero__line");
    if(!mv || reduce || !lines.length || scrollY > 40) return bail();
    var mob = vw < 980, dpr = Math.min(devicePixelRatio || 1, 1.5);
    var W = Math.round(vw * dpr), H = Math.round(innerHeight * dpr);
    var tone = 0; try { tone = +localStorage.getItem("sbTone") || 0 } catch(e){}

    // ---- letters, laid out exactly where the particle title draws them (scene.js buildWord)
    var L = [], x0 = 1e9, x1 = -1e9, mc = mctx(), capH = 0;
    lines.forEach(function(el){
      var cs = getComputedStyle(el), r = el.getBoundingClientRect(), fs = parseFloat(cs.fontSize);
      var ty = new DOMMatrix(cs.transform === "none" ? undefined : cs.transform).m42;  // ignore the reveal slide
      var font = cs.fontWeight + " " + fs + "px " + cs.fontFamily, ls = parseFloat(cs.letterSpacing) || 0;
      mc.font = font; if("letterSpacing" in mc) mc.letterSpacing = "0px";
      var m = mc.measureText("S"), asc = m.fontBoundingBoxAscent || fs * .9, desc = m.fontBoundingBoxDescent || fs * .25;
      var cap = m.actualBoundingBoxAscent || fs * .72;
      var pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
      var x = r.left + pl, base = r.top - ty + pt + (r.height - pt - pb - (asc + desc)) / 2 + asc;
      el.textContent.toUpperCase().split("").forEach(function(ch){
        var w = mc.measureText(ch).width;
        if(ch.trim()) L.push({ ch: ch, x: x, w: w, base: base, font: font, fs: fs, asc: asc, desc: desc, cap: cap });
        x0 = Math.min(x0, x); x1 = Math.max(x1, x + w);
        x += w + ls;
      });
      capH = Math.max(capH, cap);
    });
    if(!L.length) return bail();
    var ox = (x0 + x1) / 2, oy = L[0].base - capH / 2;

    // ---- metal palettes: mixed gold → silver across the word, or all gold / all silver as the visitor chose
    var GOLD = ["#fff6d8","#f7d68c","#c39443","#8e6324","#d6a752","#fff1c4","#b88a3c"];
    var SILV = ["#ffffff","#eef0f5","#a9aeb8","#767b86","#d1d4db","#ffffff","#a4a9b3"];
    var STOPS = [0,.2,.46,.56,.72,.93,1];
    function hx(h){ return [parseInt(h.substr(1,2),16), parseInt(h.substr(3,2),16), parseInt(h.substr(5,2),16)] }
    function mixc(a, b, k){ a = hx(a); b = hx(b); return "rgb(" + [0,1,2].map(function(i){ return Math.round(a[i] + (b[i] - a[i]) * k) }).join(",") + ")" }
    var toneAt = function(x){ return tone === 1 ? 0 : tone === 2 ? 1 : clamp((x - x0) / (x1 - x0) * 1.25 - .12, 0, 1) };

    // ---- pre-render each letter: bevelled metal body + fine bright rim, and a separate soft glow
    var R = Math.min(2.2, dpr * 1.5);
    L.forEach(function(o){
      var k = toneAt(o.x + o.w / 2);
      var pad = o.fs * .4, lw = o.w + pad * 2, lh = o.asc + o.desc + pad * 2;
      o.lw = lw; o.lh = lh; o.gx = pad + o.w / 2; o.gy = pad + o.asc - o.cap / 2;   // glyph centre inside the sprite
      o.cx = o.x + o.w / 2; o.cy = o.base - o.cap / 2;                            // glyph centre on screen
      function sprite(){ var s = document.createElement("canvas"); s.width = Math.ceil(lw * R); s.height = Math.ceil(lh * R);
        var x = s.getContext("2d"); x.scale(R, R); x.font = o.font; x.textBaseline = "alphabetic"; return [s, x] }
      var a = sprite(), c1 = a[1], by = pad + o.asc;
      var g = c1.createLinearGradient(0, by - o.cap, 0, by);
      STOPS.forEach(function(st, j){ g.addColorStop(st, mixc(GOLD[j], SILV[j], k)) });
      c1.fillStyle = g; c1.fillText(o.ch, pad, by);
      c1.globalCompositeOperation = "source-atop";                     // a soft sheen across the face
      var sh = c1.createLinearGradient(pad, by - o.cap, pad + o.w, by);
      sh.addColorStop(0, "rgba(255,255,255,.28)"); sh.addColorStop(.5, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(255,255,255,.12)");
      c1.fillStyle = sh; c1.fillRect(0, 0, lw, lh);
      c1.globalCompositeOperation = "source-over";
      c1.lineWidth = Math.max(.6, o.fs * .007); c1.strokeStyle = "rgba(255,250,236,.5)"; c1.strokeText(o.ch, pad, by);
      o.img = a[0];
      var b = sprite(), c2 = b[1];
      c2.shadowColor = mixc("#e9b764", "#dfe6f5", k); c2.shadowBlur = o.fs * .16 * R;
      c2.fillStyle = mixc("#e9b764", "#dfe6f5", k); c2.globalAlpha = .55; c2.fillText(o.ch, pad, by);
      o.glow = b[0];
    });
    // centre-out arrival order
    var order = L.map(function(o, i){ return i }).sort(function(a, b){ return Math.abs(L[a].cx - ox) - Math.abs(L[b].cx - ox) });
    order.forEach(function(idx, n){ L[idx].d = n * 50 });
    var LAND = 1750 + (L.length - 1) * 50;

    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; mv.appendChild(cv);
    var c = cv.getContext("2d");

    var S0 = mob ? 5.5 : 8, lnS0 = Math.log(S0), FLY = 1750, MORPH = 1700;
    var seg = function(t, a, b){ return clamp((t - a) / (b - a), 0, 1) };
    var outQ = function(p){ return 1 - Math.pow(1 - p, 5) };               // long, fluid glide into place
    var inOut = function(p){ return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2 };
    var band = (x1 - x0) * .16, lineY = oy + capH / 2 + Math.max(16, capH * .34), shownProg = 0;

    function letter(o, t){
      var p = seg(t - o.d, 0, FLY), e = outQ(p), s = Math.exp(lnS0 * (1 - e));
      var spread = 1 + .55 * (1 - e);                                     // letters arrive wide apart, then close up
      var X = ox + (o.cx - ox) * s * spread, Y = oy + (o.cy - oy) * s;
      var a = inOut(seg(t - o.d, 0, 520));
      if(a <= .003) return;
      var w = o.lw * s, h = o.lh * s, dx = X - o.gx * s, dy = Y - o.gy * s;
      if(dx > vw || dy > innerHeight || dx + w < 0 || dy + h < 0) return;  // off screen while still huge
      if(s < 2.2){ c.globalAlpha = a * .38 * (1 - (s - 1) / 1.2 * .5); c.drawImage(o.glow, dx * dpr, dy * dpr, w * dpr, h * dpr) }
      c.globalAlpha = a; c.drawImage(o.img, dx * dpr, dy * dpr, w * dpr, h * dpr);
    }
    function lightBand(u, alpha, width){                                  // a soft light passing over the metal only
      var gl = c.createLinearGradient(u - width, 0, u + width, 0);
      gl.addColorStop(0, "rgba(255,252,240,0)"); gl.addColorStop(.5, "rgba(255,252,240," + alpha + ")"); gl.addColorStop(1, "rgba(255,252,240,0)");
      c.globalCompositeOperation = "source-atop"; c.globalAlpha = 1; c.fillStyle = gl;
      c.fillRect(0, 0, vw, innerHeight); c.globalCompositeOperation = "source-over";
    }

    var t0 = performance.now() + 120, liftAt = 0, morphAt = 0, snap = null, grains = null, gone = false, lastBg = -1, skipping = false;
    function draw(t){
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      c.clearRect(0, 0, W, H);
      // black that lifts once loading is done, so the hero builds up behind the title
      var bg = liftAt ? 1 - inOut(seg(t, liftAt + 150, liftAt + 1100)) : 1;
      if(Math.abs(bg - lastBg) > .002){ mv.style.backgroundColor = "rgba(7,6,8," + bg.toFixed(3) + ")"; lastBg = bg }
      L.forEach(function(o){ letter(o, t) });
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      // while waiting: a soft light passes over the metal now and then
      if(!morphAt && t > LAND){
        var ph = ((t - LAND) % 2600) / 2600;
        if(ph < .55) lightBand(x0 - band + (x1 - x0 + band * 2) * inOut(ph / .55), .38, band * .8);
      }
      // the loading line under the title: a hairline track that fills from the centre with real progress
      shownProg += (prog - shownProg) * .12;
      var la = inOut(seg(t, 500, 1100)) * (liftAt ? 1 - seg(t, liftAt, liftAt + 500) : 1);
      if(la > .003){
        var half = (x1 - x0) * .32, fill = half * shownProg;
        c.globalAlpha = la * .5; c.fillStyle = "rgba(255,255,255,.14)"; c.fillRect(ox - half, lineY, half * 2, 1);
        var lg = c.createLinearGradient(ox - half, 0, ox + half, 0);
        lg.addColorStop(0, mixc("#c39443", "#a9aeb8", toneAt(x0))); lg.addColorStop(.5, "#fff3cf"); lg.addColorStop(1, mixc("#c39443", "#a9aeb8", toneAt(x1)));
        c.globalAlpha = la; c.fillStyle = lg; c.fillRect(ox - fill, lineY - .25, fill * 2, 1.5);
      }
    }

    // ---- the morph: the solid metal breaks up, in organic patches, into grains of its own colour that
    // shrink, drift and twinkle into glitter, while the particle title (same shape, underneath) takes over
    function buildGrains(){
      snap = document.createElement("canvas"); snap.width = W; snap.height = H;
      snap.getContext("2d").drawImage(cv, 0, 0);                            // the landed metal title, as is
      var pad = 6, bx = Math.max(0, Math.floor((x0 - pad) * dpr)), by = Math.max(0, Math.floor((oy - capH / 2 - pad) * dpr));
      var bw = Math.min(W - bx, Math.ceil((x1 - x0 + pad * 2) * dpr)), bh = Math.min(H - by, Math.ceil((capH + pad * 2) * dpr));
      var d = snap.getContext("2d").getImageData(bx, by, bw, bh).data, g = mob ? 2.6 : 3.2, step = g * dpr;
      grains = [];
      for(var yy = 0; yy < bh; yy += step) for(var xx = 0; xx < bw; xx += step){
        var i = ((yy | 0) * bw + (xx | 0)) * 4;
        if(d[i + 3] < 200) continue;
        var x = (bx + xx) / dpr, y = (by + yy) / dpr, r = Math.random(), ang = Math.random() * 6.283;
        var n = .5 + .25 * Math.sin(x * .045 + y * .03) + .25 * Math.sin(x * .013 - y * .07 + 1.7);
        grains.push({ x: x, y: y, r: r, n: clamp(n * .85 + Math.random() * .15, 0, 1), dx: Math.cos(ang), dy: Math.sin(ang) - .35,
          col: "rgb(" + d[i] + "," + d[i + 1] + "," + d[i + 2] + ")" });
      }
      return g;
    }
    var grainSize = 3;
    function morph(t){
      var m = seg(t, morphAt, morphAt + MORPH);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, W, H);
      var ma = 1 - inOut(seg(m, .04, .55));
      if(ma > .003){ c.globalAlpha = ma; c.drawImage(snap, 0, 0) }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var out = 1 - inOut(seg(m, .72, 1));
      for(var pass = 0; pass < 2; pass++){
        c.globalCompositeOperation = pass ? "lighter" : "source-over";
        for(var i = 0; i < grains.length; i++){
          var q = grains[i], mq = clamp((m - q.n * .38) / .62, 0, 1);
          if(mq <= 0 || (pass === 0) !== (mq < .55)) continue;
          var e = 1 - Math.pow(1 - mq, 3);
          var a = clamp(mq / .08, 0, 1) * out;
          if(mq > .45) a *= .62 + .38 * Math.sin(t * .019 + q.r * 40);
          if(a <= .01) continue;
          var sz = grainSize * 1.3 + ((.8 + q.r * 1.1) - grainSize * 1.3) * e;
          var push = Math.sin(Math.PI * mq) * (2 + 7 * q.r) + e * 2.5 * q.r;
          c.globalAlpha = a; c.fillStyle = q.col;
          c.fillRect(q.x + q.dx * push - sz / 2, q.y + q.dy * push - sz / 2, sz, sz);
        }
      }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    }

    draw(0);
    mv.classList.add("on");
    function skip(){ skipping = true }
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function(ev){ addEventListener(ev, skip, {passive:true, once:true}) });
    (function step(now){
      var t = Math.max(0, now - t0);
      if(skipping && loadedAt && t < LAND){ t0 -= LAND - t; t = LAND }        // a tap lands the letters at once
      // loading done and the letters have landed: lift the black and let the particles form underneath
      if(!liftAt && loadedAt && t >= LAND){ liftAt = t; revealHero() }
      // then morph, once the particle title is fully formed underneath (or straight away without WebGL)
      if(liftAt && !morphAt && t >= liftAt + 950 &&
         ((window.__heroIntro || 0) > .98 || html.classList.contains("no-gl") || t > liftAt + 4500)){
        draw(t); grainSize = buildGrains(); morphAt = t;
      }
      if(morphAt){
        // keep the black lifting even if the morph began early
        var bg = 1 - inOut(seg(t, liftAt + 150, liftAt + 1100));
        if(Math.abs(bg - lastBg) > .002){ mv.style.backgroundColor = "rgba(7,6,8," + bg.toFixed(3) + ")"; lastBg = bg }
        morph(t);
      } else draw(t);
      if(morphAt && t > morphAt + MORPH + 120){
        if(!gone){ gone = true; alive = false; mv.parentNode.removeChild(mv); pageReady() }
        return;
      }
      requestAnimationFrame(step);
    })(performance.now());
    }
  }
  var _mc; function mctx(){ return _mc || (_mc = document.createElement("canvas").getContext("2d")) }
})();
