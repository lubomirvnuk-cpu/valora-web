/* Valora Planning — dotazník namiesto kontaktného formulára (/kontakt/).
   Pár otázok na kliknutie, kontakt až na konci. Posiela na ten istý Google Apps Script ako doteraz
   (adresa príde z FORM_URL v build_valora.py cez data-url na #vq) s rovnakými poľami: meno, email, tel, firma, lokalita, predmet, sprava.
   Odpovede z dotazníka sú na začiatku poľa „sprava“, takže tabuľka „Valora – dopyty z webu“ ostáva bez zmeny.
   Tlačidlá „Nezáväzný dopyt“ na službách vedú na /kontakt/?sluzba=<kľúč> a dotazník tú tému preskočí. */
(function(){
  var box=document.getElementById('vq'); if(!box) return;
  var URL_FORM=box.getAttribute('data-url'); // FORM_URL z build_valora.py
  var nacitane=Date.now();

  /* ── TÉMY ── p = text do poľa „predmet“ (rovnaký ako v starom formulári) */
  var TEMY=[
    {id:'povolenie',v:'Povolenie alebo ohlásenie stavby',s:'rodinný dom, prístavba, garáž, firemná stavba',p:'Povolenie alebo ohlásenie stavby'},
    {id:'kolaudacia',v:'Kolaudácia',s:'stavba je hotová alebo sa dokončuje',p:'Kolaudácia'},
    {id:'analyza',v:'Analýza pozemku',s:'čo sa na pozemku dá postaviť',p:'Analýza pozemku'},
    {id:'pd',v:'Projektová dokumentácia',s:'na ohlásenie, stavebný zámer aj realizáciu',p:'Projektová dokumentácia'},
    {id:'stanice',v:'Nabíjacie stanice',s:'pre firmy, povolenie aj výstavba',p:'Nabíjacie stanice pre firmu'},
    {id:'wallbox',v:'Wallbox k rodinnému domu',p:'Wallbox k rodinnému domu'},
    {id:'reklama',v:'Reklamná stavba',s:'billboard, totem, reklama na fasáde',p:'Reklamná stavba'},
    {id:'prerabka',v:'Prerábka bytu alebo domu',s:'Bratislava a západné Slovensko',p:'Prerábka bytu alebo domu'},
    {id:'ine',v:'Niečo iné',p:'Iné'}
  ];
  var KTO=[{v:'Ja, súkromne'},{v:'Firma'},{v:'Developer'},{v:'Obec alebo mesto'},{v:'Zastupujem stavebníka',s:'architekt, projektant'}];
  var STAVBA=[{v:'Rodinný dom'},{v:'Prístavba alebo nadstavba'},{v:'Garáž, plot alebo menšia stavba'},{v:'Bytový dom'},{v:'Firemná alebo priemyselná stavba'},{v:'Iná stavba'}];

  /* ── OTÁZKY ── k = názov v e-maile; t môže byť funkcia podľa témy */
  var S={
    tema:{k:'Téma',t:'S čím potrebujete pomôcť?',o:TEMY},
    kto:{k:'Stavebník',t:function(){return {analyza:'Pre koho je pozemok?'}[tema()]||'Kto je stavebník?'},o:KTO},
    stavba:{k:'Stavba',t:function(){return tema()==='pd'?'Pre akú stavbu?':'Čo idete stavať?'},o:STAVBA},
    faza:{k:'Fáza',t:'Kde ste teraz?',o:[{v:'Mám pozemok alebo nápad'},{v:'Mám projekt'},{v:'Konanie už beží'},{v:'Stavba už stojí',s:'chýba povolenie'}]},
    stav:{k:'Stav stavby',t:'V akom stave je stavba?',o:[{v:'Hotová'},{v:'Dokončuje sa'},{v:'Ešte sa stavia'}]},
    pozemok:{k:'Pozemok',t:'Pozemok už máte?',o:[{v:'Zvažujem kúpu'},{v:'Už ho mám'}]},
    zamer:{k:'Zámer',t:'Čo by ste na ňom chceli postaviť?',o:[{v:'Rodinný dom'},{v:'Viac domov alebo bytový dom'},{v:'Firemnú stavbu'},{v:'Ešte neviem'}]},
    dok:{k:'Dokumentácia',t:'Akú dokumentáciu potrebujete?',o:[{v:'Na ohlásenie'},{v:'K stavebnému zámeru'},{v:'Projekt stavby'},{v:'Realizačný projekt'},{v:'Neviem, poraďte'}]},
    rozsah:{k:'Rozsah',t:'Čo potrebujete?',o:[{v:'Len povolenie'},{v:'Stanice na kľúč',s:'návrh, povolenie, výstavba, zapojenie'}]},
    miesta:{k:'Počet miest',t:'Na koľkých miestach?',o:[{v:'Na jednom'},{v:'Na 2 až 10'},{v:'Na viac ako 10'}]},
    wb:{k:'Wallbox',t:'Čo potrebujete?',o:[{v:'Vybrať aj osadiť wallbox'},{v:'Wallbox mám, treba ho osadiť'}]},
    rtyp:{k:'Typ reklamy',t:'Aký typ reklamy?',o:[{v:'Billboard'},{v:'Totem alebo pylón'},{v:'Reklama na fasáde'},{v:'Iný typ'}]},
    rpocet:{k:'Počet plôch',t:'Koľko plôch?',o:[{v:'Jedna plocha'},{v:'Viac plôch alebo celá sieť'}]},
    objekt:{k:'Objekt',t:'Čo prerábate?',o:[{v:'Byt v paneláku'},{v:'Byt v tehlovom dome'},{v:'Rodinný dom'},{v:'Len kúpeľňu alebo časť bytu'}]},
    kedy:{k:'Začiatok',t:'Kedy chcete začať?',o:[{v:'Čo najskôr'},{v:'Do 3 mesiacov'},{v:'Neskôr, zatiaľ zisťujem'}]},
    lokalita:{k:'Lokalita',text:true,
      t:function(){return {analyza:'Kde je pozemok?',stanice:'Kde majú stanice stáť?',wallbox:'Kde je dom?',reklama:'Kde má reklama stáť?',prerabka:'Kde sa byt alebo dom nachádza?'}[tema()]||'Kde sa stavba nachádza?'},
      ph:function(){return {stanice:'Obec alebo región',prerabka:'Mestská časť alebo obec'}[tema()]||'Obec alebo číslo parcely'}},
    kontakt:{t:'Kam Vám pošleme odpoveď?'}
  };
  var CESTY={
    povolenie:['kto','stavba','faza','lokalita'], kolaudacia:['kto','stav','lokalita'], analyza:['pozemok','zamer','lokalita'],
    pd:['kto','stavba','dok','lokalita'], stanice:['rozsah','miesta','lokalita'], wallbox:['wb','lokalita'],
    reklama:['rtyp','rpocet','lokalita'], prerabka:['objekt','kedy','lokalita'], ine:[]
  };

  var A={}, fix={}, poz=0, ktoZOdkazu=false;
  var D={meno:'',email:'',tel:'',firma:'',pozn:''};

  function tema(){ for(var i=0;i<TEMY.length;i++) if(TEMY[i].v===A.tema) return TEMY[i].id; return ''; }
  function temaObj(){ for(var i=0;i<TEMY.length;i++) if(TEMY[i].v===A.tema) return TEMY[i]; return null; }
  function cestaVsetko(){
    var t=tema(), p=['tema'].concat(t?CESTY[t]:['?','?','?']);
    if(ktoZOdkazu && A.kto && p.indexOf('kto')<0) p.splice(1,0,'kto'); // stavebník z odkazu (napr. pre obce) ostane v súhrne
    p.push('kontakt'); return p;
  }
  function cesta(){ return cestaVsetko().filter(function(id){ return !fix[id]; }); }
  function zodpovedane(id){ return A[id]!=null && A[id]!==''; }
  function txt(x){ return typeof x==='function'?x():x; }
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function odpovede(){
    var r=[]; cestaVsetko().forEach(function(id){ if(id!=='kontakt'&&id!=='?'&&zodpovedane(id)) r.push([S[id].k,A[id],id]); }); return r;
  }

  function kontaktHTML(){
    var t=tema(), ine=t==='ine', obec=A.kto==='Obec alebo mesto';
    var sum=odpovede().map(function(x){ return '<button type="button" data-skok="'+x[2]+'" title="Zmeniť">'+esc(x[1])+'</button>'; }).join('');
    return (sum?'<div class="vq-sum">'+sum+'</div>':'')+
      '<form class="vq-form" id="vqForm" novalidate>'+
      '<input type="text" name="website" id="vqHp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">'+
      '<div class="vq-grid"><label>Meno a priezvisko *<input id="vqMeno" autocomplete="name" value="'+esc(D.meno)+'"></label>'+
      '<label>E-mail *<input id="vqEmail" type="email" autocomplete="email" value="'+esc(D.email)+'"></label></div>'+
      '<div class="vq-grid"><label>Telefón<input id="vqTel" type="tel" autocomplete="tel" value="'+esc(D.tel)+'"></label>'+
      '<label>'+(obec?'Obec':'Firma')+'<input id="vqFirma" autocomplete="organization" value="'+esc(D.firma)+'"></label></div>'+
      '<label>'+(ine?'S čím potrebujete pomôcť? *':'Chcete niečo doplniť?')+'<textarea id="vqPozn" rows="'+(ine?4:3)+'"'+(ine?'':' placeholder="Nepovinné"')+'>'+esc(D.pozn)+'</textarea></label>'+
      '<p class="formnote">* Povinné polia. Údaje použijeme len na odpoveď na Váš dopyt.</p>'+
      '<p class="vq-err" id="vqErr" role="alert"></p>'+
      '<button type="submit" class="vq-btn" id="vqSend">Odoslať dopyt →</button>'+
      '</form>';
  }

  function kresli(smer){
    var p=cesta(); if(poz>=p.length) poz=p.length-1; if(poz<0) poz=0;
    var id=p[poz], st=S[id], n=p.length, h='';
    h+='<div class="vq-top"><span class="vq-cnt">Krok '+(poz+1)+' z '+n+'</span><span class="vq-track"><b style="width:'+(poz/n*100)+'%"></b></span>'+
      (poz>0?'<button type="button" class="vq-back" data-spat>← Späť</button>':'')+'</div>';
    h+='<div class="vq-step'+(smer<0?' bk':'')+'">';
    if(fix.tema&&A.tema) h+='<p class="vq-ctx">Téma: <b>'+esc(A.tema)+'</b><button type="button" data-zmen>Zmeniť</button></p>';
    h+='<h2 tabindex="-1">'+txt(st.t)+'</h2>';
    if(id==='kontakt') h+=kontaktHTML();
    else if(st.text) h+='<div class="vq-row"><input id="vqText" aria-label="'+esc(txt(st.t))+'" placeholder="'+esc(txt(st.ph))+'" value="'+esc(A[id]||'')+'" autocomplete="address-level2">'+
      '<button type="button" class="vq-btn" data-dalej>Pokračovať →</button></div><p class="vq-err" id="vqErr" role="alert" style="margin-top:10px"></p>';
    else h+='<div class="vq-opts">'+st.o.map(function(o){
      return '<button type="button" class="vq-o'+(A[id]===o.v?' on':'')+'" data-q="'+id+'" data-v="'+esc(o.v)+'">'+esc(o.v)+(o.s?'<span>'+o.s+'</span>':'')+'</button>';
    }).join('')+'</div>';
    h+='</div>';
    box.innerHTML=h;
    setTimeout(function(){ var b=box.querySelector('.vq-track b'); if(b) b.style.width=((poz+1)/n*100)+'%'; },40);
    if(smer){
      var r=box.getBoundingClientRect();
      if(r.top<80||r.top>innerHeight*.6) window.scrollTo({top:scrollY+r.top-100,behavior:'smooth'});
      var t=box.querySelector('h2'); if(t) t.focus({preventScroll:true});
    }
  }
  function dalej(){ var p=cesta(), i=poz+1; while(i<p.length-1&&zodpovedane(p[i])) i++; poz=i; kresli(1); }
  function uloz(){
    var m={vqMeno:'meno',vqEmail:'email',vqTel:'tel',vqFirma:'firma',vqPozn:'pozn'};
    Object.keys(m).forEach(function(k){ var e=document.getElementById(k); if(e) D[m[k]]=e.value; });
  }
  function chyba(text,pole){
    box.querySelectorAll('.bad').forEach(function(x){x.classList.remove('bad');});
    var e=document.getElementById('vqErr'); if(e) e.textContent=text;
    if(pole){ pole.classList.add('bad'); pole.focus(); }
  }
  function textDalej(){
    var i=document.getElementById('vqText'), v=i.value.trim();
    if(v.length<2){ chyba('Doplňte prosím obec alebo mesto.',i); return; }
    A[cesta()[poz]]=v; dalej();
  }

  box.addEventListener('click',function(e){
    var b=e.target.closest('button'); if(!b||!box.contains(b)) return;
    if(b.dataset.q){
      if(b.dataset.q==='tema'&&A.tema!==b.dataset.v){ var k=ktoZOdkazu?A.kto:null; A={}; if(k) A.kto=k; }
      A[b.dataset.q]=b.dataset.v;
      box.querySelectorAll('.vq-o.on').forEach(function(x){x.classList.remove('on');}); b.classList.add('on');
      setTimeout(dalej,170);
    }
    else if('spat' in b.dataset){ uloz(); poz--; kresli(-1); }
    else if('dalej' in b.dataset){ textDalej(); }
    else if(b.dataset.skok){ uloz(); var s=b.dataset.skok; delete fix[s]; poz=cesta().indexOf(s); kresli(-1); }
    else if('zmen' in b.dataset){ delete fix.tema; poz=0; kresli(-1); }
  });
  box.addEventListener('keydown',function(e){ if(e.key==='Enter'&&e.target.id==='vqText'){ e.preventDefault(); textDalej(); } });

  box.addEventListener('submit',function(e){
    e.preventDefault(); uloz();
    var g=function(id){return document.getElementById(id);};
    if(D.meno.trim().length<2){ chyba('Doplňte prosím meno.',g('vqMeno')); return; }
    if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(D.email.trim())){ chyba('Zadajte platný e-mail, aby sme Vám mali kam odpovedať.',g('vqEmail')); return; }
    if(tema()==='ine'&&D.pozn.trim().length<3){ chyba('Napíšte prosím pár slov, s čím potrebujete pomôcť.',g('vqPozn')); return; }
    var hotovo=function(){
      box.innerHTML='<div class="vq-top"><span class="vq-cnt">Hotovo</span><span class="vq-track"><b style="width:100%"></b></span></div>'+
        '<div class="vq-step vq-done"><h2 tabindex="-1">Ďakujeme, dopyt sme dostali.</h2><p>Ozveme sa do 48 hodín na '+esc(D.email.trim())+'.</p></div>';
    };
    if(g('vqHp').value||Date.now()-nacitane<3000){ hotovo(); return; } // bot: tváriť sa, že prešlo
    var btn=g('vqSend'); btn.disabled=true; btn.textContent='Odosielam…';
    var t=temaObj(), riadky=odpovede().filter(function(x){return x[2]!=='tema'&&x[2]!=='lokalita';}).map(function(x){return x[0]+': '+x[1];});
    var data={
      meno:D.meno.trim(), email:D.email.trim(), tel:D.tel.trim(), firma:D.firma.trim(),
      lokalita:A.lokalita||'', predmet:t?t.p:'Iné',
      sprava:(riadky.length?'Odpovede z dotazníka:\n'+riadky.join('\n')+'\n\n':'')+(D.pozn.trim()||'(bez doplnenia)')
    };
    data._subject='Nový dopyt z webu: '+data.predmet+(data.lokalita?' · '+data.lokalita:'');
    fetch(URL_FORM,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data)})
      .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){ if(r.ok&&j.ok===true){ hotovo(); } else throw 0; }); })
      .catch(function(){
        chyba('Správu sa nám teraz nepodarilo doručiť. Napíšte nám, prosím, priamo na info@valoraplanning.sk alebo zavolajte na '+['0908',' 714',' 517'].join('')+'.');
        btn.disabled=false; btn.textContent='Odoslať dopyt →';
      });
  });

  /* predvýber z tlačidiel na službách: /kontakt/?sluzba=<kľúč> */
  var PRED={'analyza-pozemku':{tema:'analyza'},'povolovaci-proces':{tema:'povolenie'},'kolaudacia':{tema:'kolaudacia'},
    'projektova-dokumentacia':{tema:'pd'},'reklamne-stavby':{tema:'reklama'},'nabijacie-stanice':{tema:'stanice'},
    'wallbox':{tema:'wallbox'},'rekonstrukcia-na-kluc':{tema:'prerabka'},
    'firmy':{kto:'Firma'},'developeri':{kto:'Developer'},'architekti':{kto:'Zastupujem stavebníka'},'obce':{kto:'Obec alebo mesto'}};
  var m=/[?&]sluzba=([a-z0-9-]+)/.exec(location.search), pr=m&&PRED[m[1]];
  if(pr){
    if(pr.tema){ TEMY.forEach(function(x){ if(x.id===pr.tema) A.tema=x.v; }); fix.tema=1; }
    if(pr.kto){ A.kto=pr.kto; fix.kto=1; ktoZOdkazu=true; }
  }
  kresli(0);
})();
