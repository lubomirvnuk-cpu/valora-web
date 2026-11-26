// Vila Vita — interaktivita webu
(function(){
  var raf = window.requestAnimationFrame || function(cb){ return setTimeout(cb,16); };
  function each(n,cb){ Array.prototype.forEach.call(n,cb); }

  /* ---------- HERO spotlight ---------- */
  var hero = document.getElementById('hero'), spot = document.getElementById('heroSpot');
  if(hero && spot){
    var tx=50,ty=40,cx=50,cy=40,rafId=null;
    var mv = window.PointerEvent ? 'pointermove' : 'mousemove';
    var lv = window.PointerEvent ? 'pointerleave' : 'mouseleave';
    hero.addEventListener(mv,function(e){ var r=hero.getBoundingClientRect(); tx=((e.clientX-r.left)/r.width)*100; ty=((e.clientY-r.top)/r.height)*100; if(!rafId) rafId=raf(upd); });
    hero.addEventListener(lv,function(){ tx=50; ty=40; if(!rafId) rafId=raf(upd); });
    function upd(){ cx+=(tx-cx)*0.08; cy+=(ty-cy)*0.08; spot.style.setProperty('--mx',cx+'%'); spot.style.setProperty('--my',cy+'%'); if(Math.abs(tx-cx)>0.1||Math.abs(ty-cy)>0.1){ rafId=raf(upd); } else { rafId=null; } }
  }

  /* ---------- počítadlá ---------- */
  var nums = document.querySelectorAll('.strip-num[data-count]');
  function setNum(el,v){ el.innerHTML = v + '<em>' + (el.getAttribute('data-suffix')||'') + '</em>'; }
  // Reálne číslo je už v HTML (funguje aj bez JS). Ak JS beží, spustíme jemné
  // odpočítavanie od 0 po cieľ až keď je pruh v zábere — bez „spätného skoku".
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(window.IntersectionObserver && !reduce){
    var cio = new IntersectionObserver(function(ents){ ents.forEach(function(en){ if(!en.isIntersecting) return; var el=en.target, target=parseInt(el.getAttribute('data-count'),10), cur=0, step=Math.max(1,Math.ceil(target/45)); setNum(el,0); var t=setInterval(function(){ cur+=step; if(cur>=target){ cur=target; clearInterval(t);} setNum(el,cur); },28); cio.unobserve(el); }); },{threshold:0.6});
    each(nums,function(el){ cio.observe(el); });
  } // inak ostáva reálne číslo z HTML

  /* ---------- reveal pri scrollovaní (progresívne, len s JS) ---------- */
  // Kalkulačka je nástroj, nie dekorácia — nikdy ju neschovávame za scroll animáciu.
  var revSel='.block:not(.calc), .prose, .cases > .case, .pricing, .faq, .related, .contact, .sgrid > *, .rgrid > *';
  var rev=document.querySelectorAll(revSel);
  if(window.IntersectionObserver && !location.hash.toLowerCase().includes('upravit')){
    each(rev,function(el){ el.classList.add('reveal'); });
    var onSeen=function(ents,obs){ ents.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('on'); obs.unobserve(en.target);} }); };
    var io=new IntersectionObserver(onSeen,{threshold:0.08,rootMargin:'0px 0px -8% 0px'});
    // Blok vyšší ako obrazovka by pri 8 % prahu ostal skrytý, aj keď je jeho vrch na obrazovke
    // (na mobile typicky kalkulačka) — pre taký stačí, aby sa objavil ktorýkoľvek jeho kúsok.
    var ioTall=new IntersectionObserver(onSeen,{threshold:0,rootMargin:'0px 0px -5% 0px'});
    each(rev,function(el){ (el.offsetHeight > window.innerHeight*0.8 ? ioTall : io).observe(el); });
    setTimeout(function(){ each(rev,function(el){ el.classList.add('on'); }); },2500);
  }

  /* ---------- mobilné menu ---------- */
  var burger=document.getElementById('vvBurger'), sheet=document.getElementById('vvSheet');
  if(burger && sheet){
    function open(){ sheet.classList.add('open'); burger.classList.add('open'); document.body.style.overflow='hidden'; }
    function close(){ sheet.classList.remove('open'); burger.classList.remove('open'); document.body.style.overflow=''; }
    burger.addEventListener('click',function(){ sheet.classList.contains('open')?close():open(); });
    each(sheet.querySelectorAll('a'),function(a){ a.addEventListener('click',close); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
  }

  /* ---------- kontaktný formulár (FormSubmit AJAX + potvrdenie) ---------- */
  var form=document.getElementById('vvForm');
  if(form){
    var loadedAt=Date.now();
    var hj=document.createElement('input'); hj.type='hidden'; hj.name='js_ok'; hj.value='1'; form.appendChild(hj);
    var he=document.createElement('input'); he.type='hidden'; he.name='elapsed'; he.value='0'; form.appendChild(he);
    form.addEventListener('submit',function(e){
      he.value=String(Math.floor((Date.now()-loadedAt)/1000));
      var act=form.action||'';
      if(act.indexOf('formsubmit.co/')===-1){ return; } // nenastavený endpoint -> nechaj default
      e.preventDefault();
      var msg=document.getElementById('vvFormMsg'), btn=form.querySelector('button[type=submit]');
      var done=function(){ form.reset(); msg.textContent='Ďakujeme, správa bola odoslaná. Čoskoro sa ozveme.'; msg.className='formmsg ok'; };
      // ochrana pred botmi: vyplnené skryté pole alebo odoslanie do 3 s -> tváriť sa, že prešlo, ale nič neposlať
      var hp=form.querySelector('input[name=website]');
      if((hp&&hp.value) || (Date.now()-loadedAt)<3000){ done(); return; }
      btn.disabled=true; btn.textContent='Odosielam…';
      var data={}; new FormData(form).forEach(function(v,k){ if(k!=='website'&&k!=='js_ok'&&k!=='elapsed') data[k]=v; });
      data._subject='Nový dopyt z webu: '+(data.predmet||'Kontaktný formulár')+(data.lokalita?' · '+data.lokalita:'');
      data._template='table'; data._captcha='false';
      fetch(act.replace('formsubmit.co/','formsubmit.co/ajax/'),{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
        .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){ if(r.ok && (j.success===true||j.success==='true')) done(); else throw 0; }); })
        .catch(function(){ msg.textContent='Správu sa nepodarilo odoslať. Skúste e-mail alebo telefón.'; msg.className='formmsg err'; })
        .finally(function(){ btn.disabled=false; btn.textContent='Odoslať →'; });
    });
  }

  /* ---------- telefón chránený pred botmi (zobrazí sa po kliknutí) ---------- */
  each(document.querySelectorAll('.phone-reveal'),function(btn){
    btn.addEventListener('click',function(){
      var num=['+421',' 908',' 714',' 517'].join('');
      var a=document.createElement('a');
      a.href='tel:'+'+421908714517';
      a.className='phone-link';
      a.textContent=num;
      if(btn.parentNode) btn.parentNode.replaceChild(a,btn);
    });
  });

  /* ---------- pop-up okná služieb ---------- */
  var modalRoot=document.getElementById('vvModals');
  if(modalRoot && location.hash.toLowerCase().indexOf('upravit')===-1){
    function openModal(id){
      var m=document.getElementById('modal-'+id); if(!m) return;
      m.hidden=false; m.classList.add('open'); document.body.classList.add('modal-open');
      var x=m.querySelector('.modal-x'); if(x) x.focus();
    }
    function closeModal(m){ m.classList.remove('open'); m.hidden=true; document.body.classList.remove('modal-open'); }
    each(document.querySelectorAll('[data-modal]'),function(btn){
      btn.addEventListener('click',function(){ openModal(btn.getAttribute('data-modal')); });
    });
    each(modalRoot.querySelectorAll('.modal'),function(m){
      m.addEventListener('click',function(e){ if(e.target===m || (e.target.classList&&e.target.classList.contains('modal-x'))) closeModal(m); });
    });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ var o=modalRoot.querySelector('.modal.open'); if(o) closeModal(o); } });
    // priame otvorenie cez hash, napr. /sluzby/#elektroinstalacie
    var h=location.hash.replace(/^#(modal-)?/,'');
    if(h && document.getElementById('modal-'+h)) openModal(h);
  }

  /* ================= REŽIM ÚPRAV (klikateľná editácia textov) ================= */
  if(location.hash.toLowerCase().indexOf('upravit')>-1){ startEditor(); }
  window.addEventListener('hashchange',function(){ if(location.hash.toLowerCase().indexOf('upravit')>-1 && !document.querySelector('.vv-bar')) startEditor(); });

  function startEditor(){
    document.documentElement.classList.add('vv-edit');
    var SEL='h1,h2,h3,h4,p,li,figcaption,em,b,strong,blockquote,summary,.eyebrow,.kick,.lead,.hero-lede,.strip-lbl,.case-meta,.case-inv,.scard em,.btn,.hbtn';
    var key='vvedit:'+(location.pathname||'index');
    var saved={}; try{ saved=JSON.parse(localStorage.getItem(key)||'{}'); }catch(e){}
    var i=0;
    each(document.querySelectorAll(SEL),function(el){
      if(el.closest('.vv-bar')) return;
      if(el.closest('.hero-h1')) return;                 // veľký nadpis nechávame
      if(el.querySelector('h1,h2,h3,h4,p,ul,ol,img,div,section,table,form')) return; // len textové „listy"
      el.classList.add('vv-ed'); el.setAttribute('contenteditable','true');
      var id='n'+(i++); el.setAttribute('data-vid',id);
      if(saved[id]!==undefined) el.innerHTML=saved[id];
      el.addEventListener('input',function(){ saved[id]=el.innerHTML; localStorage.setItem(key,JSON.stringify(saved)); });
    });
    // klik na editovateľný odkaz/tlačidlo nech nenaviguje
    document.addEventListener('click',function(e){ if(e.target.closest('.vv-ed')) e.preventDefault(); },true);
    var bar=document.createElement('div'); bar.className='vv-bar';
    bar.innerHTML='<span class="vv-bar-h">Režim úprav — klikni na text a prepíš ho.</span>'+
      '<button id="vvSave">⬇ Uložiť stránku</button>'+
      '<button id="vvReset">↺ Vrátiť pôvodné</button>'+
      '<button id="vvExit">✕ Zavrieť</button>';
    document.body.appendChild(bar);
    document.getElementById('vvSave').onclick=savePage;
    document.getElementById('vvReset').onclick=function(){ localStorage.removeItem(key); location.reload(); };
    document.getElementById('vvExit').onclick=function(){ location.hash='#'; location.reload(); };

    function savePage(){
      var clone=document.documentElement.cloneNode(true);
      clone.classList.remove('vv-edit');
      each(clone.querySelectorAll('[data-vid]'),function(el){ el.removeAttribute('contenteditable'); el.removeAttribute('data-vid'); el.classList.remove('vv-ed'); });
      var b=clone.querySelector('.vv-bar'); if(b) b.remove();
      var name=(location.pathname.split('/').pop()||''); if(!/\.html$/.test(name)) name='index.html';
      var html='<!DOCTYPE html>\n'+clone.outerHTML;
      var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([html],{type:'text/html'})); a.download=name; document.body.appendChild(a); a.click(); a.remove();
    }
  }

  /* ---------- kontaktný formulár: predvyplnenie „Predmet záujmu“ ----------
     Prepínač Firma/Súkromník bol zrušený (12. 10. 2026). Tlačidlá „Nezáväzný dopyt“
     na stránkach služieb vedú na /kontakt/?sluzba=<kľúč> a tu sa podľa kľúča
     vyberie zodpovedajúca položka (option data-k obsahuje jeden alebo viac kľúčov). */
  try{ document.body.classList.remove('aud-view-biz','aud-view-home'); localStorage.removeItem('vvAud'); }catch(e){}
  (function(){
    var sel=document.querySelector('#vvForm select[name="predmet"]'); if(!sel) return;
    var m=/[?&]sluzba=([a-z0-9-]+)/.exec(location.search); if(!m) return;
    each(sel.options,function(o){
      var k=(o.getAttribute('data-k')||'').split(' ');
      if(k.indexOf(m[1])>-1 && !sel.getAttribute('data-done')){ sel.value=o.value||o.text; sel.setAttribute('data-done','1'); }
    });
  })();

  /* ================= LEAD MAGNET: Checklist pred rekonštrukciou =========== */
  if(location.hash.toLowerCase().indexOf('upravit')===-1){
    var CL_ACTION='https://formsubmit.co/ajax/info@valoraplanning.sk';
    var CL_PDF='/assets/dl/checklist-pred-rekonstrukciou-valora.pdf';
    var CL_PRIVACY='<a href="/ochrana-osobnych-udajov/" class="privacy-open">viac</a>';

    // AJAX odoslanie ľubovoľného lead-formu (progresívne — bez JS funguje POST)
    function bindLeadForm(form){
      if(!form || form.getAttribute('data-cl-bound')) return;
      form.setAttribute('data-cl-bound','1');
      form.addEventListener('submit',function(e){
        e.preventDefault();
        var btn=form.querySelector('button[type=submit]');
        var old=btn?btn.textContent:'';
        if(btn){ btn.disabled=true; btn.textContent='Odosielam…'; }
        var hp=form.querySelector('input[name=website]');
        var em=((form.querySelector('input[name=email]')||{}).value||'').trim();
        if(hp&&hp.value){ showLeadResult(form); return; }
        fetch(CL_ACTION,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
              body:JSON.stringify({email:em,suhlas:'áno',stranka:location.pathname,_subject:'Checklist pred rekonštrukciou: nový záujemca',_template:'table',_captcha:'false'})})
          .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){ if(r.ok && (j.success===true||j.success==='true')) showLeadResult(form); else throw 0; }); })
          .catch(function(){
            showLeadMsg(form,false,'Odoslanie zlyhalo. Skúste to znova alebo napíšte na info@valoraplanning.sk.');
            if(btn){btn.disabled=false;btn.textContent=old;}
          });
      });
    }
    function showLeadMsg(form,ok,text){
      var m=form.querySelector('.lead-msg');
      if(!m){ m=document.createElement('p'); m.className='lead-msg'; form.insertBefore(m,form.firstChild); }
      m.className='lead-msg '+(ok?'ok':'err'); m.textContent=text;
    }
    // po úspechu nahradí formulár potvrdením (aj v modáli aj v lead-boxe)
    function showLeadResult(form){
      var wrap=document.createElement('div'); wrap.className='lead-done';
      wrap.innerHTML='<p class="lead-done-t">Ďakujeme. Checklist si stiahnete tu:</p><p><a class="btn" href="'+CL_PDF+'" download="Checklist-pred-rekonstrukciou-Valora-Planning.pdf">Stiahnuť PDF →</a></p>';
      form.parentNode.replaceChild(wrap,form);
    }

    // ---- modálne okno (injektované na každej stránke) ----
    var leadModal=null;
    function buildLeadModal(){
      if(leadModal) return leadModal;
      leadModal=document.createElement('div');
      leadModal.className='modal lead-modal'; leadModal.hidden=true;
      leadModal.innerHTML=
        '<div class="modal-card"><button type="button" class="modal-x" aria-label="Zavrieť">✕</button>'+
        '<div class="modal-body">'+

          '<h3>Checklist pred rekonštrukciou</h3>'+
          '<p>9 fáz prípravy — rozpočet, súhlasy, povoľovací režim podľa nového stavebného zákona, zmluvy aj kolaudácia. Nechajte e-mail a PDF si hneď stiahnete.</p>'+
          '<form class="lead-form" method="post" action="'+CL_ACTION+'">'+
            '<input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">'+
            '<label class="lead-field">Váš e-mail<input type="email" name="email" required placeholder="vas@email.sk"></label>'+
            '<label class="lead-consent"><input type="checkbox" name="suhlas" value="1" required> Súhlasím so spracovaním e-mailu na zaslanie checklistu ('+CL_PRIVACY+').</label>'+
            '<button type="submit" class="btn">Stiahnuť checklist →</button>'+
            '<p class="lead-note">PDF si stiahnete hneď po odoslaní.</p>'+
          '</form>'+
        '</div></div>';
      document.body.appendChild(leadModal);
      leadModal.addEventListener('click',function(e){
        if(e.target===leadModal || (e.target.classList&&e.target.classList.contains('modal-x'))) closeLeadModal();
      });
      bindLeadForm(leadModal.querySelector('.lead-form'));
      return leadModal;
    }
    function openLeadModal(){ var mm=buildLeadModal(); mm.hidden=false; mm.classList.add('open'); document.body.classList.add('modal-open'); var f=mm.querySelector('input[name=email]'); if(f) f.focus(); }
    function closeLeadModal(){ if(leadModal){ leadModal.classList.remove('open'); leadModal.hidden=true; document.body.classList.remove('modal-open'); } }
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeLeadModal(); });
    each(document.querySelectorAll('.checklist-open'),function(a){
      a.addEventListener('click',function(e){ e.preventDefault(); openLeadModal(); });
    });

    // ---- existujúce lead-boxy (Obhliadky, blog) na AJAX ----
    each(document.querySelectorAll('.lead-form'),function(f){ bindLeadForm(f); });

    // ---- návratové stavy z PHP (fallback bez JS / po kliknutí na odkaz) ----
    var CLM={sent:['ok','Poslali sme Vám e-mail s odkazom na stiahnutie. Skontrolujte schránku (aj Spam).'],
             err:['err','Skontrolujte e-mail a súhlas so spracovaním, prosím.'],
             badlink:['err','Odkaz je neplatný alebo expiroval. Vyžiadajte si checklist znova.'],
             missing:['err','Súbor sa práve nepodarilo načítať. Napíšte nám na info@valoraplanning.sk.']};
    var mq=location.search.match(/checklist=([a-z]+)/);
    if(mq && CLM[mq[1]]){
      var lf=document.querySelector('.lead-form');
      if(lf){ showLeadMsg(lf, CLM[mq[1]][0]==='ok', CLM[mq[1]][1]);
        var em=lf.querySelector('input[name=email]'); if(em && CLM[mq[1]][0]!=='ok') em.focus(); }
    }
  }

  /* ---------- pop-up: Ochrana osobných údajov (GDPR) ---------- */
  var privacyHTML =
    '<h2>Ochrana osobných údajov</h2>'+
    '<p>Vaše súkromie berieme vážne. Nižšie nájdete, aké údaje spracúvame, prečo a aké máte práva.</p>'+
    '<h3>Prevádzkovateľ</h3>'+
    '<p>Valora Planning s.r.o., Mlynské Nivy 54, 821 05 Bratislava. Kontakt: <a href="mailto:info@valoraplanning.sk">info@valoraplanning.sk</a>, +421 908 714 517.</p>'+
    '<h3>Aké údaje spracúvame</h3>'+
    '<p>Meno a priezvisko, e-mail, telefónne číslo a obsah správy z kontaktného formulára. Pri stiahnutí checklistu spracúvame Váš e-mail.</p>'+
    '<h3>Účel a právny základ</h3>'+
    '<p>Vybavenie Vášho dopytu a komunikácia o službách — na základe opatrení pred uzatvorením zmluvy a nášho oprávneného záujmu (čl. 6 ods. 1 písm. b a f GDPR). Zaslanie checklistu a prípadná marketingová komunikácia — na základe Vášho súhlasu (čl. 6 ods. 1 písm. a GDPR), ktorý môžete kedykoľvek odvolať.</p>'+
    '<h3>Príjemcovia údajov</h3>'+
    '<p>Údaje spracúvame my a náš poskytovateľ webhostingu a e-mailových služieb. Neposkytujeme ich tretím stranám na ich marketingové účely ani ich nepredávame.</p>'+
    '<h3>Doba uchovávania</h3>'+
    '<p>Údaje z dopytov uchovávame najviac 3 roky od posledného kontaktu. Údaje spracúvané na základe súhlasu do jeho odvolania.</p>'+
    '<h3>Cookies</h3>'+
    '<p>Web používa iba technicky nevyhnutné cookies potrebné na jeho fungovanie. Sledovacie ani marketingové cookies bez Vášho súhlasu nenasadzujeme.</p>'+
    '<h3>Vaše práva</h3>'+
    '<p>Máte právo na prístup k údajom, ich opravu, vymazanie, obmedzenie spracúvania, prenosnosť, namietať proti spracúvaniu a kedykoľvek odvolať súhlas. Žiadosť pošlite na <a href="mailto:info@valoraplanning.sk">info@valoraplanning.sk</a>.</p>'+
    '<h3>Právo podať sťažnosť</h3>'+
    '<p>Ak sa domnievate, že spracúvame Vaše údaje v rozpore s predpismi, môžete podať sťažnosť na Úrad na ochranu osobných údajov SR, Hraničná 12, 820 07 Bratislava, <a href="https://dataprotection.gov.sk" target="_blank" rel="noopener">dataprotection.gov.sk</a>.</p>'+
    '<p class="vv-pop-note">Spracúvame v súlade s Nariadením (EÚ) 2016/679 (GDPR) a zákonom č. 18/2018 Z. z. o ochrane osobných údajov.</p>';
  var pop=null;
  function closePrivacy(){ if(pop){ pop.hidden=true; document.body.style.overflow=''; } }
  function openPrivacy(){
    if(!pop){
      pop=document.createElement('div'); pop.className='vv-pop';
      pop.setAttribute('role','dialog'); pop.setAttribute('aria-modal','true'); pop.setAttribute('aria-label','Ochrana osobných údajov');
      pop.innerHTML='<div class="vv-pop-card"><button type="button" class="vv-pop-x" aria-label="Zavrieť">✕</button>'+privacyHTML+'</div>';
      document.body.appendChild(pop);
      pop.addEventListener('click',function(e){ if(e.target===pop) closePrivacy(); });
      pop.querySelector('.vv-pop-x').addEventListener('click',closePrivacy);
    }
    pop.hidden=false; document.body.style.overflow='hidden';
    var x=pop.querySelector('.vv-pop-x'); if(x) x.focus();
  }
  each(document.querySelectorAll('.privacy-open'),function(a){
    a.addEventListener('click',function(e){ e.preventDefault(); openPrivacy(); });
  });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closePrivacy(); });
})();
