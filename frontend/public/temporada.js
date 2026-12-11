/* Adornos de temporada para las apps internas de NeuroFic: CRM "Alejandro" (crm.neurofic.com) y
   Neurofic Admin (dashboard.neurofic.com). Misma idea que neurofic.com: el cuadro rojo del cerebro hace todo y vuelve.
   - Pantalla de ingreso: la animación sale cada vez.
   - Dentro de la app: solo la primera vez del día en cada equipo; después, las velitas quedan quietas y lo demás no sale.
   Fechas (hora de Colombia): velitas 7-9 dic · navidad 24-26 dic · fin de año 30 dic-1 ene · reyes 5-7 ene.
   Vista previa: ?temporada=velitas|navidad|fin|reyes (siempre anima). Sin destellos ni parpadeos rápidos.
   Interactivo (mouse y toque), también cuando la intro ya no sale: velitas que se empujan y se apagan, arbolito persistente,
   pólvora con el cursor solo en la franja del logo, reyes parados junto al logo y saludo periódico del logo. */
(function(){
  'use strict';
  var q=(location.search.match(/[?&]temporada=(\w+)/)||[])[1], forzar=!!q||!!window.NF_TEMPORADA, t=q||window.NF_TEMPORADA, hoy;
  try{ hoy=new Date().toLocaleDateString('en-CA',{timeZone:'America/Bogota'}); }catch(e){ hoy=new Date().toISOString().slice(0,10); }
  if(!t){ var md=hoy.slice(5,7)+hoy.slice(8,10);
    t=(md>='1207'&&md<='1209')?'velitas':(md>='1224'&&md<='1226')?'navidad':(md>='1230'||md==='0101')?'fin':(md>='0105'&&md<='0107')?'reyes':''; }
  if(!/^(velitas|navidad|fin|reyes)$/.test(t)) return;
  var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROJO='#ed1941', GRISES=['#6d6e71','#a7a9ac','#8a8c8e','#d1d3d4','#bcbec0','#58595b'];
  /* mouse real (el toque se maneja aparte) y ultimo toque: se ignora el mouse emulado ~800 ms despues de un toque */
  var fino=!!(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches), tToque=-1e4;
  ['touchstart','touchmove','touchend','touchcancel'].forEach(function(n){ document.addEventListener(n,function(){ tToque=performance.now(); },{passive:true}); });

  /* dónde vive el logo en cada app */
  var OBJ=[
    {id:'crm-login', logo:'.login-marca .login-logo img', flip:'.login-marca', texto:'.login-marca-texto', velas:'.login-marca', modo:'cada'},
    {id:'crm-app',   logo:'.sidebar-brand .brand-tile img', flip:'.brand-tile', texto:null, velas:'.brand-tile', modo:'diario'},
    {id:'adm-login', logo:'.login-header .login-logo svg', flip:'.login-header', texto:'.login-title', velas:'.login-logo', modo:'cada'},
    {id:'adm-app',   logo:'.sidebar-logo .sidebar-logo-icon svg', flip:'.sidebar-logo', texto:'.sidebar-logo-text', velas:'.sidebar-logo-text', modo:'diario'}
  ];

  var css=
  '.nf-host{position:absolute;pointer-events:none;z-index:9990;overflow:visible;line-height:0}'+
  '.nf-host b,.nf-host i{position:absolute;display:block;font-style:normal}'+
  '.nf-espejo{inset:0;transform-origin:50% 50%}'+
  '.nf-cov{background:#e3e4e5;border-radius:1px}'+
  '.nf-sq{background:'+ROJO+';border-radius:1px;z-index:5}'+
  '.nf-v-c{clip-path:inset(100% 0 0 0)}'+
  '.nf-v-m{width:1.4px;margin-left:-.7px;background:#58595b;border-radius:1px}.nf-oscuro .nf-v-m{background:#c9ccd1}'+
  '.nf-v-f{transform-origin:50% 95%;z-index:2}'+
  '.nf-v-f:after{content:"";position:absolute;left:-130%;right:-130%;top:-65%;bottom:-85%;border-radius:50%;background:radial-gradient(circle at 50% 58%,rgba(255,190,90,.42),rgba(255,170,70,.12) 40%,rgba(255,170,70,0) 64%);animation:nf-halo 2.4s ease-in-out infinite}'+
  '.nf-v-fi{inset:0;border-radius:50% 50% 50% 50%/64% 64% 36% 36%;transform-origin:50% 92%;'+
    'background:radial-gradient(ellipse 46% 40% at 50% 74%,#fffbe8 0 55%,rgba(255,251,232,0) 100%),radial-gradient(ellipse at 50% 70%,#ffe07a 0 30%,#ffb23f 58%,#ff7a2e 92%);animation:nf-llama 1.5s ease-in-out infinite}'+
  '.nf-v-f:nth-of-type(2) .nf-v-fi{animation-duration:1.8s}.nf-v-f:nth-of-type(3) .nf-v-fi{animation-duration:1.25s}'+
  '@keyframes nf-llama{0%,100%{transform:scale(1,1) skewX(0)}20%{transform:scale(.9,1.1) skewX(-4deg)}45%{transform:scale(1.06,.93) skewX(3deg)}70%{transform:scale(.95,1.06) skewX(-2deg)}85%{transform:scale(1.02,.97) skewX(2deg)}}'+
  '@keyframes nf-halo{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:1;transform:scale(1.12)}}'+
  '.nf-cara{inset:0;transform-origin:50% 50%;opacity:0}'+
  '.nf-txt{white-space:nowrap;font-weight:700;line-height:1;letter-spacing:-.01em;color:#2b2b2e}'+
  '.nf-oscuro .nf-txt{color:#fff}'+
  '.nf-txt em{font-style:normal;color:'+ROJO+'}.nf-oscuro .nf-txt em{color:#ff5a78}'+
  '.nf-pill{padding:9px 14px;border-radius:999px;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.14),0 0 0 1px rgba(0,0,0,.05)}'+
  '.nf-oscuro .nf-pill{background:#2a2f36;box-shadow:0 6px 24px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.08)}'+
  '.nf-host svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}'+
  '.nf-rey{color:#3a3a3c}.nf-oscuro-pag .nf-rey{color:#e6e8eb}'+
  '.nf-lienzo{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:9991}'+
  /* velitas interactivas: la llama se apaga con humo de cuadritos y se vuelve a prender */
  '@keyframes nf-apaga{0%{transform:skewX(0) scale(1,1);opacity:1}40%{transform:skewX(calc(var(--dir,1)*-35deg)) scale(.6,.4);opacity:.9}100%{transform:skewX(calc(var(--dir,1)*-45deg)) scale(0,0);opacity:0}}'+
  '@keyframes nf-prende{0%{transform:scale(0,0);opacity:0}40%{transform:scale(.5,1.3);opacity:1}70%{transform:scale(1.1,.9)}100%{transform:scale(1,1);opacity:1}}'+
  '@keyframes nf-humo{0%{transform:translate(-50%,0) scale(.5) rotate(0);opacity:.7}100%{transform:translate(calc(-50% + var(--hx,2px)),-16px) scale(1.8) rotate(70deg);opacity:0}}'+
  '.nf-v-f.nf-off .nf-v-fi{animation:nf-apaga .28s ease-in forwards!important}'+
  '.nf-v-f.nf-off:after{opacity:0!important;animation:none!important;transition:opacity .2s}'+
  '.nf-v-f.nf-prende .nf-v-fi{animation:nf-prende .5s ease-out!important}'+
  '.nf-humo{left:50%;bottom:10%;width:5px;height:5px;border-radius:1px;background:rgba(140,148,155,.55);pointer-events:none;animation:nf-humo 1.1s ease-out forwards}'+
  '.nf-oscuro .nf-humo{background:rgba(200,206,210,.45)}'+
  /* navidad persistente: arbolito de cuadros que recibe el mouse y el toque */
  '.nf-host .nf-arbol{position:absolute;pointer-events:auto;cursor:pointer;line-height:0;-webkit-tap-highlight-color:transparent}'+
  '.nf-arbol-g{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:50% 100%}'+
  '.nf-luz{border-radius:1px;animation:nf-tw 2.6s ease-in-out infinite}'+
  '@keyframes nf-tw{0%,100%{opacity:1}50%{opacity:.3}}'+
  '.nf-arbol-off .nf-luz{background:#d1d3d4!important;opacity:.55;animation:none}'+
  /* reyes: respiracion de los reyes parados y titileo de la estrella */
  '.nf-r-br{animation:nf-r-br 2.8s ease-in-out infinite}@keyframes nf-r-br{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}'+
  '.nf-r-tw{transform-box:fill-box;transform-origin:center;animation:nf-r-tw 2.4s ease-in-out infinite}@keyframes nf-r-tw{0%,100%{transform:scale(.9)}50%{transform:scale(1.1)}}'+
  /* polvora interactiva (franja de arriba) */
  '.nf-fw{position:fixed;left:0;top:0;width:100vw;pointer-events:none;z-index:9991}'+
  '@media (prefers-reduced-motion:reduce){.nf-host *,.nf-host :after{animation:none!important}}';
  var st=document.createElement('style'); st.id='nf-temporada-css'; st.textContent=css; (document.head||document.documentElement).appendChild(st);

  function px(v){ return v.toFixed(2)+'px'; }
  function el(parent,tag,cls,stl){ var e=document.createElement(tag); if(cls) e.className=cls; for(var k in stl) e.style[k]=stl[k]; parent.appendChild(e); return e; }
  function A(e,k,o){ o.fill=o.fill||'both'; return e.animate(k,o); }
  function ease(p){ return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2; }
  function fijo(e){ for(;e&&e!==document.body;e=e.parentElement){ if(getComputedStyle(e).position==='fixed') return true; } return false; }
  /* fondo oscuro detrás del elemento (sidebar oscuro, tema oscuro) */
  function oscuro(e){ for(;e;e=e.parentElement){ var cs=getComputedStyle(e), c=cs.backgroundColor, gi=(cs.backgroundImage||'').match(/rgba?\([^)]*\)|#[0-9a-f]{6}/i);
      if(gi&&gi[0][0]==='#') gi=['rgb('+parseInt(gi[0].slice(1,3),16)+','+parseInt(gi[0].slice(3,5),16)+','+parseInt(gi[0].slice(5,7),16)+')'];
      var m=c.match(/[\d.]+/g); if(gi&&!(m&&(m.length<4||+m[3]>.5))) m=gi[0].match(/[\d.]+/g);
      if(m&&(m.length<4||+m[3]>.5)){ return (.299*m[0]+.587*m[1]+.114*m[2])<120; } }
    return false; }

  /* el cuadro rojo: en un SVG es el rect rojo; en una imagen se busca por el rojo exacto de marca (#ed1941), no por cualquier rojo: en diciembre el logo lleva gorro rojo */
  var cache={};
  function rojoImg(img){
    if(cache[img.src]) return cache[img.src];
    try{ var w=img.naturalWidth,h=img.naturalHeight, c=document.createElement('canvas'); c.width=w; c.height=h; var x=c.getContext('2d'); x.drawImage(img,0,0);
      var d=x.getImageData(0,0,w,h).data, x0=w,y0=h,x1=-1,y1=-1;
      for(var y=0;y<h;y++) for(var i=0;i<w;i++){ var p=(y*w+i)*4; if(d[p+3]>200&&d[p]>215&&d[p+1]<50&&d[p+2]>=48&&d[p+2]<=90){ if(i<x0)x0=i; if(i>x1)x1=i; if(y<y0)y0=y; if(y>y1)y1=y; } }
      if(x1<0) return null;
      return (cache[img.src]={x:x0/w,y:y0/h,w:(x1-x0+1)/w,h:(y1-y0+1)/h,nw:w,nh:h});
    }catch(e){ return null; }
  }
  function rojo(logo){
    if(logo.tagName.toLowerCase()==='svg'){
      var r=[].filter.call(logo.querySelectorAll('rect,path,polygon'),function(e){ return /#ef1440|#ed1941|rgb\(23[79], ?2[05], ?6[45]\)/i.test((e.getAttribute('fill')||'')+'|'+getComputedStyle(e).fill); })[0];
      return r?r.getBoundingClientRect():null; }
    var f=rojoImg(logo); if(!f) return null;
    var b=logo.getBoundingClientRect(), s=Math.min(b.width/f.nw,b.height/f.nh), cw=f.nw*s, ch=f.nh*s, ox=b.left+(b.width-cw)/2, oy=b.top+(b.height-ch)/2;
    return {left:ox+f.x*cw,top:oy+f.y*ch,width:f.w*cw,height:f.h*ch};
  }

  /* -------- montaje -------- */
  var vivos=[];
  function montar(o,logo){
    var flip=logo.closest(o.flip); if(!flip) return null;
    var fr=flip.getBoundingClientRect(), lr=logo.getBoundingClientRect(), rr=rojo(logo);
    if(!fr.width||!lr.width||!rr||!rr.width) return null;
    var fx=fijo(flip), host=document.createElement('span'); host.className='nf-host'; host.setAttribute('aria-hidden','true');
    host.style.position=fx?'fixed':'absolute';
    host.style.left=px(fr.left+(fx?0:scrollX)); host.style.top=px(fr.top+(fx?0:scrollY)); host.style.width=px(fr.width); host.style.height=px(fr.height);
    if(oscuro(flip)) host.classList.add('nf-oscuro');
    document.body.appendChild(host);
    var g={o:o,flip:flip,logo:logo,host:host,fr:fr,fx:fx,
      ix:lr.left-fr.left,iy:lr.top-fr.top,iw:lr.width,ih:lr.height,
      sx:rr.left-fr.left,sy:rr.top-fr.top,sw:rr.width,sh:rr.height};
    g.cx=g.sx+g.sw/2; g.cy=g.sy+g.sh/2; g.T=Math.max(8,(g.sw+g.sh)/2);
    var tx=o.texto&&flip.querySelector(o.texto); g.txtEl=tx||null;
    var ve=flip.matches(o.velas)?flip:(flip.querySelector(o.velas)||flip), vr=ve.getBoundingClientRect(); g.vx=vr.right-fr.left;
    g.espejo=el(host,'span','nf-espejo',{position:'absolute'});
    g.cov=el(g.espejo,'b','nf-cov',{left:px(g.sx),top:px(g.sy),width:px(g.sw),height:px(g.sh),opacity:0});
    g.sq=el(host,'b','nf-sq',{left:px(g.sx),top:px(g.sy),width:px(g.sw),height:px(g.sh),opacity:0});
    vivos.push(g);
    return g;
  }
  function quitar(g){ g.muerto=true; if(g.limpia) g.limpia.forEach(function(f){ f(); }); g.host.remove(); if(g.capa) g.capa.remove(); g.flip.getAnimations().forEach(function(a){ a.cancel(); }); var i=vivos.indexOf(g); if(i>=0) vivos.splice(i,1); }
  function arrancar(g){ g.cov.style.opacity=1; g.sq.style.opacity=1; }

  /* mueve el cuadro en arco; opcionalmente cambia de tamaño */
  function mover(g,x0,y0,x1,y1,lift,t0,dur,done,w0,w1){ var s=null, sq=g.sq;
    function step(ts){ if(g.muerto) return; if(s===null) s=ts; var p=Math.min(1,(ts-s)/dur), e=ease(p), w=w0===undefined?null:w0+(w1-w0)*e;
      if(w!==null){ sq.style.width=px(w); sq.style.height=px(w); }
      var ww=w===null?parseFloat(sq.style.width):w, hh=w===null?parseFloat(sq.style.height):w;
      sq.style.left=px(x0+(x1-x0)*e-ww/2); sq.style.top=px(y0+(y1-y0)*e-Math.sin(Math.PI*e)*lift-hh/2);
      if(p<1) requestAnimationFrame(step); else if(done) done(); }
    setTimeout(function(){ requestAnimationFrame(step); },t0); }

  /* el logo (con su bloque) gira y muestra la cara con el mensaje */
  function cara(g,html){
    var c=el(g.host,'span','nf-cara',{position:'absolute'}), tx=el(c,'i','nf-txt',{}), fs, ff;
    tx.innerHTML=html;
    if(g.txtEl){ var r=g.txtEl.getBoundingClientRect(), cs=getComputedStyle(g.txtEl.querySelector('*')||g.txtEl);
      fs=Math.max(17,Math.min(30,parseFloat(cs.fontSize)||20)); ff=cs.fontFamily;
      var centro=getComputedStyle(g.txtEl).textAlign==='center'||getComputedStyle(g.flip).textAlign==='center';
      tx.style.fontSize=px(fs); tx.style.fontFamily=ff; tx.style.top=px(r.top-g.fr.top+r.height/2-fs*.52);
      if(centro){ tx.style.left=px(r.left-g.fr.left+r.width/2); tx.style.transform='translateX(-50%)'; } else tx.style.left=px(r.left-g.fr.left);
    } else { fs=16; ff=getComputedStyle(g.flip).fontFamily; tx.classList.add('nf-pill');
      tx.style.fontSize=px(fs); tx.style.fontFamily=ff; tx.style.left=px(g.fr.width+12); tx.style.top=px(g.fr.height/2-fs*.52-9); }
    g.cara=c; return c;
  }
  function voltear(g,c,ida,vuelta){
    var f=g.flip, ks=[f,g.espejo];
    f.style.transformOrigin='50% 50%';
    ks.forEach(function(e){
      A(e,[{transform:'perspective(400px) rotateX(0deg)',opacity:1},{transform:'perspective(400px) rotateX(90deg)',opacity:1},{transform:'perspective(400px) rotateX(90deg)',opacity:0}],{duration:320,delay:ida,easing:'ease-in',fill:'forwards'});
      A(e,[{transform:'perspective(400px) rotateX(-90deg)',opacity:1},{transform:'perspective(400px) rotateX(0deg)',opacity:1}],{duration:320,delay:vuelta+300,easing:'ease-out',fill:'forwards'}); });
    A(c,[{transform:'perspective(400px) rotateX(-90deg)',opacity:1},{transform:'perspective(400px) rotateX(0deg)',opacity:1}],{duration:320,delay:ida+320,easing:'ease-out',fill:'both'});
    c.style.opacity=1;
    A(c,[{transform:'perspective(400px) rotateX(0deg)'},{transform:'perspective(400px) rotateX(90deg)'}],{duration:300,delay:vuelta,easing:'ease-in',fill:'forwards'});
    if(!g.txtEl){ /* en el riel solo se voltea el cuadro del logo; el mensaje aparece al lado */ }
  }

  /* ---------- velitas ---------- */
  function velitas(g,animar){
    var T=g.T, gap=Math.max(1,T*.13), B=g.iy+g.ih, FW=T*1.15, FH=T*1.75, n0=Math.max(2,Math.min(5,Math.floor(g.ih*1.05/T)));
    var V=[{n:n0,c:ROJO},{n:Math.max(1,n0-1),c:'#6d6e71'},{n:Math.max(1,n0-2),c:'#a7a9ac'}], x0=g.vx+T*1.1, h=g.host;
    V.forEach(function(v,i){ v.x=x0+i*(T*1.75); v.h=v.n*T-gap; v.top=B-v.h; v.cx=v.x+(T-gap)/2; v.fx=v.cx-FW/2; v.fy=v.top-T*.28-FH;
      v.body=el(h,'b','nf-v-c',{left:px(v.x),top:px(v.top),width:px(T-gap),height:px(v.h),backgroundColor:v.c,
        backgroundImage:'repeating-linear-gradient(to top,rgba(255,255,255,0) 0 '+(T-gap).toFixed(2)+'px,rgba(255,255,255,.95) '+(T-gap).toFixed(2)+'px '+T.toFixed(2)+'px)'});
      v.wick=el(h,'b','nf-v-m',{left:px(v.cx),top:px(v.top-T*.3),height:px(T*.32),opacity:0}); });
    V.forEach(function(v){ v.fl=el(h,'b','nf-v-f',{left:px(v.fx),top:px(v.fy),width:px(FW),height:px(FH),transform:'scale(0)'}); v.fl.innerHTML='<b class="nf-v-fi"></b>'; });
    /* registro para las velitas interactivas: quedan listas al terminar la intro (o ya, si no hay intro) */
    g.vel={fl:V.map(function(v){ return v.fl; }),listo:false}; soplo();
    function listo(){ V.forEach(function(v){ v.body.style.clipPath='none'; v.wick.style.opacity=1; v.fl.style.transform='none'; }); g.vel.listo=true; }
    if(!animar||calm||!h.animate){ listo(); return; }
    arrancar(g);
    var sq=g.sq, SW=g.sw, SH=g.sh;
    var ff=el(h,'b','nf-v-f',{left:px(V[2].fx),top:px(V[2].fy),width:px(FW),height:px(FH),transform:'scale(0)',opacity:0}); ff.innerHTML='<b class="nf-v-fi"></b>';
    function at(x,y,w,extra){ var f={left:px(x-w/2),top:px(y-w/2),width:px(w),height:px(w)}; for(var k in extra) f[k]=extra[k]; return f; }
    var tw=T-gap, base=B-tw/2, top=function(v){ return v.top+tw/2; };
    var seq=[ [0,{left:px(g.sx),top:px(g.sy),width:px(SW),height:px(SH),transform:'scale(1)',backgroundColor:ROJO,opacity:1,borderRadius:'1px'}],
      [90,{left:px(g.sx),top:px(g.sy),width:px(SW),height:px(SH),transform:'scale(1.2,.8)'}],
      [260,at((g.cx+V[0].cx)/2,Math.min(g.cy,base)-T*1.4,tw,{transform:'scale(.9,1.12)'})],
      [420,at(V[0].cx,base,tw,{transform:'scale(1.25,.8)'})],[480,at(V[0].cx,base,tw,{transform:'scale(1)'})],
      [800,at(V[0].cx,top(V[0]),tw,{})],[850,at(V[0].cx,top(V[0])-2,tw,{backgroundColor:V[1].c})],
      [980,at((V[0].cx+V[1].cx)/2,V[0].top-T*.6,tw,{})],
      [1130,at(V[1].cx,base,tw,{transform:'scale(1.2,.85)'})],[1180,at(V[1].cx,base,tw,{transform:'scale(1)'})],
      [1430,at(V[1].cx,top(V[1]),tw,{})],[1480,at(V[1].cx,top(V[1])-2,tw,{backgroundColor:V[2].c})],
      [1600,at((V[1].cx+V[2].cx)/2,V[1].top-T*.6,tw,{})],
      [1740,at(V[2].cx,base,tw,{transform:'scale(1.2,.85)'})],[1790,at(V[2].cx,base,tw,{transform:'scale(1)'})],
      [2000,at(V[2].cx,top(V[2]),tw,{})],[2130,at(V[2].cx,V[2].top-T*.5,tw,{})],
      [2250,at(V[2].cx,V[2].fy+FH*.62,tw,{transform:'scale(1.1)',backgroundColor:'#ffb23f',borderRadius:'50%'})],
      [2330,at(V[2].cx,V[2].fy+FH*.62,tw,{transform:'scale(.2)',backgroundColor:'#ffe07a',opacity:0,borderRadius:'50%'})] ];
    var cur={}; seq.forEach(function(q){ for(var k in q[1]) cur[k]=q[1][k]; for(var k2 in cur) if(q[1][k2]===undefined) q[1][k2]=cur[k2]; });
    var t=250, total=seq[seq.length-1][0];
    A(sq,seq.map(function(q){ var f=q[1]; f.offset=q[0]/total; return f; }),{duration:total,delay:t,easing:'linear',fill:'backwards'});
    sq.style.opacity=0;
    var paint=[[480,800],[1180,1430],[1790,2000]];
    V.forEach(function(v,i){ A(v.body,[{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:paint[i][1]-paint[i][0],delay:t+paint[i][0],easing:'steps('+v.n+',jump-start)',fill:'forwards'}); });
    var t0=t+2250, dur=1250, hx=g.cx-FW/2, hy=g.cy-FH*.62;
    A(ff,[{left:px(V[2].fx),top:px(V[2].fy),transform:'scale(.3)',opacity:1,offset:0},{left:px(V[2].fx),top:px(V[2].fy),transform:'scale(1.1)',opacity:1,offset:.08},
      {left:px(V[2].fx),top:px(V[2].fy),transform:'scale(1)',opacity:1,offset:.18},
      {left:px((V[2].fx+V[1].fx)/2),top:px(V[2].fy-T*.5),transform:'scale(1)',opacity:1,offset:.3},
      {left:px(V[1].fx),top:px(V[1].fy),transform:'scale(1)',opacity:1,offset:.42},
      {left:px((V[1].fx+V[0].fx)/2),top:px(V[1].fy-T*.5),transform:'scale(1)',opacity:1,offset:.54},
      {left:px(V[0].fx),top:px(V[0].fy),transform:'scale(1)',opacity:1,offset:.66},
      {left:px((V[0].fx+hx)/2),top:px(Math.min(V[0].fy,hy)-T*.6),transform:'scale(.8)',opacity:1,offset:.82},
      {left:px(hx),top:px(hy),transform:'scale(.35)',opacity:1,offset:.96},{left:px(hx),top:px(hy),transform:'scale(.2)',opacity:0,offset:1}],
      {duration:dur,delay:t0,easing:'ease-in-out',fill:'forwards'});
    var lit=[t0+dur*.08,t0+dur*.42,t0+dur*.66];
    [2,1,0].forEach(function(i,k){ var v=V[i];
      A(v.wick,[{opacity:0},{opacity:1}],{duration:120,delay:lit[k]-150});
      A(v.fl,[{transform:'scale(0)'},{transform:'scale(1.4)',offset:.55},{transform:'scale(1)'}],{duration:420,delay:lit[k],easing:'cubic-bezier(.34,1.7,.5,1)'}); });
    var home={left:px(g.sx),top:px(g.sy),width:px(SW),height:px(SH)};
    function hk(o){ var f={}; for(var k in home) f[k]=home[k]; for(var k2 in o) f[k2]=o[k2]; return f; }
    A(sq,[hk({transform:'scale(0)',backgroundColor:'#ffb23f',opacity:1,borderRadius:'50%'}),hk({transform:'scale(1.35)',backgroundColor:ROJO,opacity:1,borderRadius:'1px',offset:.55}),hk({transform:'scale(1)',backgroundColor:ROJO,opacity:1,borderRadius:'1px'})],
      {duration:380,delay:t0+dur*.95,easing:'cubic-bezier(.34,1.7,.5,1)',fill:'forwards'});
    setTimeout(function(){ if(!g.muerto) g.vel.listo=true; },t0+dur+400);
  }

  /* ---------- navidad: el cuadro arma un arbolito de cuadros, se vuelve la estrella y regresa ---------- */
  function navidad(g){
    if(calm||!g.host.animate){ acaba(g); return; }
    arrancar(g);
    var T=Math.max(7,g.ih/4.6), gap=Math.max(1,T*.12), tw=T-gap, sq=g.sq, s0=g.sw;
    var ax=g.ix+g.iw/2, alto=5*T+T*1.1, yb=g.iy+g.ih/2+alto/2-T;      /* árbol centrado en el logo */
    var c=cara(g,'Feliz <em>Navidad</em>');
    var tiles=[{x:ax,y:yb+T/2,c:'#58595b'}], n=0;
    [4,3,2,1].forEach(function(k,r){ var y=yb-r*T-T/2, xs=[]; for(var j=0;j<k;j++) xs.push(ax+(j-(k-1)/2)*T); if(r%2) xs.reverse();
      xs.forEach(function(x){ tiles.push({x:x,y:y,c:GRISES[(n++*7+r)%GRISES.length]}); }); });
    tiles.forEach(function(q){ q.e=el(c,'b','',{left:px(q.x-tw/2),top:px(q.y-tw/2),width:px(tw),height:px(tw),background:q.c,borderRadius:'1px',transform:'scale(0)'}); });
    var sty=yb-4*T-T*.55, NS='http://www.w3.org/2000/svg', svg=document.createElementNS(NS,'svg'); c.appendChild(svg);
    function sv(tag,at){ var e=document.createElementNS(NS,tag); for(var a in at) e.setAttribute(a,at[a]); svg.appendChild(e); e.style.transformBox='fill-box'; e.style.transformOrigin='center'; e.style.transform='scale(0)'; return e; }
    var pts=[]; for(var i=0;i<10;i++){ var an=-Math.PI/2+i*Math.PI/5, r=i%2?T*.32:T*.75; pts.push((ax+Math.cos(an)*r).toFixed(2)+','+(sty+Math.sin(an)*r).toFixed(2)); }
    var star=sv('path',{d:'M'+pts.join('L')+'Z',fill:ROJO});
    var spk=[[ax+T*2.4,sty+T*.6,T*.3],[ax-T*2.5,yb-T*1.2,T*.26],[ax+T*2.6,yb-T*.2,T*.22]].map(function(q){ var x=q[0],y=q[1],r=q[2];
      return sv('path',{d:'M'+x+' '+(y-r)+'Q'+x+' '+y+' '+(x+r)+' '+y+'Q'+x+' '+y+' '+x+' '+(y+r)+'Q'+x+' '+y+' '+(x-r)+' '+y+'Q'+x+' '+y+' '+x+' '+(y-r)+'Z',fill:'#f5b83d'}); });
    var p0=[g.cx+T*.6,g.cy-T*1.2];
    mover(g,g.cx,g.cy,p0[0],p0[1],0,150,260,null,s0,tw);
    voltear(g,c,380,3900);
    var k=0;
    function siguiente(){ if(g.muerto) return;
      var a=k===0?p0:[tiles[k-1].x,tiles[k-1].y], b=tiles[k];
      mover(g,a[0],a[1],b.x,b.y,k===0?T*2:T*.5,0,k===0?420:85,function(){
        A(b.e,[{transform:'scale(0)'},{transform:'scale(1.25)',offset:.6},{transform:'scale(1)'}],{duration:220,easing:'ease-out',fill:'forwards'});
        k++; if(k<tiles.length) siguiente(); else mover(g,b.x,b.y,ax,sty,T*.4,0,200,estrella); });
    }
    setTimeout(siguiente,1000);
    function estrella(){
      A(sq,[{transform:'scale(1) rotate(0)'},{transform:'scale(0) rotate(45deg)'}],{duration:160,easing:'ease-in',fill:'forwards'});
      A(star,[{transform:'scale(0) rotate(-120deg)'},{transform:'scale(1.35) rotate(10deg)',offset:.6},{transform:'scale(1) rotate(0)'}],{duration:520,delay:120,easing:'ease-out',fill:'forwards'});
      spk.forEach(function(e,i){ A(e,[{transform:'scale(0)'},{transform:'scale(1)',offset:.4},{transform:'scale(1)',offset:.7},{transform:'scale(0)'}],{duration:1400,delay:350+i*220,fill:'forwards'}); });
    }
    setTimeout(function(){ if(g.muerto) return;
      A(star,[{transform:'scale(1)'},{transform:'scale(0)'}],{duration:220,easing:'ease-in',fill:'forwards'});
      A(sq,[{transform:'scale(0) rotate(45deg)'},{transform:'scale(1) rotate(0)'}],{duration:200,delay:150,fill:'forwards'});
      mover(g,ax,sty,g.cx,g.cy,T*1.8,380,720,function(){
        A(sq,[{transform:'scale(1.35,.75)'},{transform:'scale(1)'}],{duration:260,easing:'cubic-bezier(.34,1.7,.5,1)',fill:'forwards'});
        setTimeout(function(){ acaba(g); },300); },tw,s0);
    },3520);
  }

  /* ---------- fin de año: pólvora de cuadritos y "Feliz Año 2027" ---------- */
  function finDeAno(g){
    if(calm||!g.host.animate) return quitar(g);
    arrancar(g);
    var y=+hoy.slice(0,4), ano=hoy.slice(5,7)==='12'?y+1:y, c=cara(g,'Feliz Año <em>'+ano+'</em>');
    var cv=document.createElement('canvas'); cv.className='nf-lienzo'; cv.setAttribute('aria-hidden','true'); document.body.appendChild(cv); g.capa=cv;
    var cx=cv.getContext('2d'), dpr=Math.min(2,window.devicePixelRatio||1), W=innerWidth, H=innerHeight;
    cv.width=W*dpr; cv.height=H*dpr; cx.setTransform(dpr,0,0,dpr,0,0);
    var C=[ROJO,'#1863dc','#f5b83d','#a7a9ac','#6d6e71','#ff8aa0'], fr=g.flip.getBoundingClientRect();
    var ox=fr.left+g.cx, oy=fr.top+g.cy, R=[], Pt=[], t0=performance.now(), movil=W<700;
    function cohete(at,tx,ty,col,n){ R.push({at:at,tx:tx,ty:ty,c:col,n:n,d:520+Math.random()*180,done:false}); }
    function estalla(x,y,col,n){ for(var i=0;i<n;i++){ var a=Math.random()*Math.PI*2, v=(1.4+Math.random()*2.6)*(movil?.8:1.2);
      Pt.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,dl:.009+Math.random()*.009,c:Math.random()<.75?col:C[(Math.random()*C.length)|0],r:1.4+Math.random()*1.6,a:Math.random()*6,va:(Math.random()-.5)*.3}); } }
    var ytop=Math.max(14,fr.top-110), ybot=Math.max(ytop+40,fr.top+20), left0=Math.max(20,Math.min(fr.left-160,W*.15)), span=Math.min(W-left0-40,Math.max(500,fr.width+520)), nc=movil?11:15;
    for(var i=0;i<nc;i++) cohete(250+i*(2100/nc)+Math.random()*90,left0+Math.random()*span,ytop+Math.random()*(ybot-ytop),C[i%C.length],(movil?46:60)+((Math.random()*26)|0));
    cohete(2650,fr.left-10,fr.top-10,'#f5b83d',56); cohete(2750,fr.right+10,fr.top-14,ROJO,56);
    var lastT=t0;
    function frame(now){
      if(g.muerto) return;
      var e=now-t0, dt=Math.min(3,(now-lastT)/16.7); lastT=now;
      cx.clearRect(0,0,W,H);
      R.forEach(function(r){ if(r.done||e<r.at) return; var p=Math.min(1,(e-r.at)/r.d), q=1-Math.pow(1-p,3);
        var x=ox+(r.tx-ox)*q, y=oy+(r.ty-oy)*q-Math.sin(Math.PI*p)*6, p2=Math.max(0,p-.12), q2=1-Math.pow(1-p2,3), xb=ox+(r.tx-ox)*q2, yb=oy+(r.ty-oy)*q2;
        var gr=cx.createLinearGradient(xb,yb,x,y); gr.addColorStop(0,'rgba(237,25,65,0)'); gr.addColorStop(1,'#f5b83d');
        cx.strokeStyle=gr; cx.lineWidth=2; cx.lineCap='round'; cx.beginPath(); cx.moveTo(xb,yb); cx.lineTo(x,y); cx.stroke();
        cx.fillStyle=r.c; cx.fillRect(x-2,y-2,4,4);
        if(p>=1){ r.done=true; estalla(r.tx,r.ty,r.c,r.n); } });
      for(var i=Pt.length-1;i>=0;i--){ var q=Pt[i]; q.vx*=Math.pow(.965,dt); q.vy=q.vy*Math.pow(.965,dt)+.045*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; q.l-=q.dl*dt; q.a+=q.va*dt;
        if(q.l<=0){ Pt.splice(i,1); continue; }
        cx.globalAlpha=Math.min(1,q.l*1.3); cx.fillStyle=q.c; cx.save(); cx.translate(q.x,q.y); cx.rotate(q.a); cx.fillRect(-q.r,-q.r,q.r*2,q.r*2); cx.restore(); }
      cx.globalAlpha=1;
      if(e>2900&&!Pt.length&&R.every(function(r){return r.done;})){ cv.remove(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    A(g.sq,[{transform:'scale(1)'},{transform:'scale(1.35,.7)',offset:.5},{transform:'scale(0)'}],{duration:260,delay:120,easing:'ease-in',fill:'forwards'});
    voltear(g,c,2350,4900);
    A(g.sq,[{transform:'scale(0)'},{transform:'scale(1.45)',offset:.55},{transform:'scale(1)'}],{duration:380,delay:5480,easing:'cubic-bezier(.34,1.7,.5,1)',fill:'forwards'});
    setTimeout(function(){ acaba(g); },6000);
  }

  /* ---------- fin de la intro: se limpia lo temporal y queda lo persistente (arbolito, reyes, polvora) ---------- */
  function limpiaIntro(g){
    g.flip.getAnimations().forEach(function(a){ a.cancel(); }); g.flip.style.transform=''; g.flip.style.opacity='';
    [g.espejo,g.sq,g.cara].forEach(function(e){ if(e&&e.parentNode) e.parentNode.removeChild(e); });
    g.cara=null; if(g.capa){ g.capa.remove(); g.capa=null; }
  }
  function acaba(g){ if(g.muerto) return; g.intro=false; limpiaIntro(g); estable(g); }
  /* lo que queda despues de la intro (o en lugar de ella, cuando ya se vio hoy): este es el estado "tranquilo" interactivo */
  function estable(g){
    g.persist=true;
    if(t==='navidad') arbolApp(g);
    else if(calm) quitar(g);                 /* sin movimiento: fin y reyes no dejan nada */
    else if(t==='fin') fwApps();
    else if(t==='reyes') reyes(g,false);
  }
  /* escucha en el documento y se desmonta sola cuando el logo se va (quitar) */
  function enG(g,tg,tipo,fn,opt){ tg.addEventListener(tipo,fn,opt); (g.limpia=g.limpia||[]).push(function(){ tg.removeEventListener(tipo,fn,opt); }); }

  /* ---------- velitas interactivas: tras la intro (o ya, si estan quietas), el mouse o el dedo empujan cada llama; si se las molesta mucho se apaga con humo ---------- */
  var soploOn=false;
  function soplo(){
    if(soploOn||calm) return; soploOn=true;
    /* ajustes (editar aqui) */
    var RADIO=70;        /* px: alcance del mouse sobre cada llama */
    var EMPUJE=110;      /* grados de inclinacion por px/ms de velocidad horizontal */
    var MAX_SK=50;       /* inclinacion maxima (grados) */
    var RESORTE=.18;     /* fuerza con que la llama vuelve a su sitio (por cuadro de 16,7 ms) */
    var AMORT=.74;       /* amortiguacion del resorte (menor = menos rebote) */
    var MOL_K=.004;      /* cuanta molestia suma cada px recorrido sobre la llama */
    var UMBRAL=1;        /* molestia a la que se apaga */
    var DECAE=.35;       /* la molestia baja 35% por segundo */
    var TOQUE_K=2.2;     /* con el dedo las llamas se molestan mas rapido (son mas pequenas en celular) */
    var REPRENDE=12000;  /* ms hasta que se vuelve a prender sola (o con clic/toque en la vela antes) */
    var fk=1, lx=-1e4, ly=-1e4, lt=0, vx=0, vy=0, raf=0, ult=0, parada=0;
    /* solo cuentan las velas ya listas y visibles */
    function llamas(){
      var out=[];
      vivos.forEach(function(g){
        if(!g.vel||!g.vel.listo||g.muerto||!g.host.getBoundingClientRect().width) return;
        g.vel.fl.forEach(function(f){ out.push(f); });
      });
      return out;
    }
    /* estado por llama; la primera vez se sueltan las animaciones de la intro (fill:both) que taparian el transform en linea */
    function est(f){
      var s=f._nf;
      if(!s){
        s={sk:0,vk:0,sx:1,sy:1,mol:0,off:false,rep:false}; f._nf=s;
        if(f.getAnimations) f.getAnimations().forEach(function(a){ a.cancel(); });
        f.style.transform='none';
      }
      return s;
    }
    function apagar(f,s){
      var dir=vx>=0?1:-1;
      s.off=true; s.sk=s.vk=0; s.sx=s.sy=1; s.mol=0; s.rep=true;
      f.style.transform='none'; f.style.setProperty('--dir',dir);
      f.classList.remove('nf-prende'); f.classList.add('nf-off');
      for(var k=0;k<3;k++){ (function(k){ setTimeout(function(){
        var h=document.createElement('i'); h.className='nf-humo'; h.style.setProperty('--hx',(dir*-(2+k*2))+'px');
        f.appendChild(h); setTimeout(function(){ if(h.parentNode) h.parentNode.removeChild(h); },1150); },180+k*170); })(k); }
      s.tp=setTimeout(function(){ prender(f,s); },REPRENDE);
    }
    function prender(f,s){
      if(!s.off) return; clearTimeout(s.tp);
      f.classList.remove('nf-off'); f.classList.add('nf-prende'); s.off=false; s.mol=0;
      setTimeout(function(){ f.classList.remove('nf-prende'); },520);
    }
    /* clic o toque sobre una vela apagada (llama o cuerpo de la vela): se prende y no actua sobre lo de abajo; sobre lo demas todo sigue normal */
    document.addEventListener('click',function(e){
      var hit=false;
      llamas().forEach(function(f){ var s=f._nf; if(!s||!s.off) return; var r=f.getBoundingClientRect();
        if(e.clientX>r.left-6&&e.clientX<r.right+6&&e.clientY>r.top-6&&e.clientY<r.bottom+r.height*1.8){ prender(f,s); hit=true; } });
      if(hit){ e.preventDefault(); e.stopPropagation(); }
    },true);
    function frame(now){
      raf=0;
      var dt=Math.min(40,now-ult)||16; ult=now;
      var n=dt/16.7;
      /* sin eventos de mouse la velocidad se apaga sola */
      if(now-lt>50){ var d=Math.pow(.8,n); vx*=d; vy*=d; if(Math.abs(vx)<.005) vx=0; if(Math.abs(vy)<.005) vy=0; }
      var sp=Math.hypot(vx,vy), a=1-Math.pow(1-RESORTE,n), activo=false;
      llamas().forEach(function(f){
        var s=est(f); if(s.off) return;
        var r=f.getBoundingClientRect();
        var inf=Math.max(0,1-Math.hypot(lx-(r.left+r.width/2),ly-(r.top+r.height/2))/RADIO);
        var tsk=0, tsy=1, tsx=1;
        if(inf>0){
          /* el viento va hacia donde se mueve el puntero: la punta se inclina ahi (skewX negativo = punta a la derecha) */
          tsk=Math.max(-MAX_SK,Math.min(MAX_SK,-vx*EMPUJE*inf));
          tsy=1-Math.min(.45,sp*.35*inf);
          tsx=1+Math.min(.25,sp*.2*inf);
          s.mol+=sp*dt*inf*MOL_K*fk*(.5+Math.min(sp,3));
        }
        s.mol*=Math.pow(1-DECAE,dt/1000);
        if(s.mol>UMBRAL){ apagar(f,s); return; }
        s.vk=(s.vk+(tsk-s.sk)*RESORTE*n)*Math.pow(AMORT,n);
        s.sk+=s.vk*n;
        s.sx+=(tsx-s.sx)*a; s.sy+=(tsy-s.sy)*a;
        var reposo=Math.abs(s.sk)<.2&&Math.abs(s.vk)<.05&&Math.abs(s.sx-1)<.01&&Math.abs(s.sy-1)<.01;
        if(reposo&&!(inf>0&&sp>.02)){
          if(!s.rep){ s.sk=s.vk=0; s.sx=s.sy=1; f.style.transform='none'; s.rep=true; }
        }else{
          s.rep=false;
          /* el empuje va en el contenedor de la llama: asi no pelea con el parpadeo CSS de la llama interior */
          f.style.transform='skewX('+s.sk.toFixed(2)+'deg) scale('+s.sx.toFixed(3)+','+s.sy.toFixed(3)+')';
          activo=true;
        }
      });
      if(activo) raf=requestAnimationFrame(frame); else parada=now;   /* en reposo el ciclo duerme */
    }
    function cerca(){
      return llamas().some(function(f){ var r=f.getBoundingClientRect(); return Math.hypot(lx-(r.left+r.width/2),ly-(r.top+r.height/2))<RADIO; });
    }
    function arranca(){
      if(raf) return;
      var n=performance.now();
      /* la molestia siguio bajando mientras el ciclo estaba dormido */
      llamas().forEach(function(f){ var s=est(f); s.mol*=Math.pow(1-DECAE,(n-parada)/1000); });
      ult=n; raf=requestAnimationFrame(frame);
    }
    /* posicion y velocidad del puntero (mouse o dedo): misma fisica para los dos */
    function mueve(x,y){
      var n=performance.now(), dtm=n-lt;
      if(dtm<1) return;
      if(dtm<100){ vx=vx*.5+((x-lx)/dtm)*.5; vy=vy*.5+((y-ly)/dtm)*.5; } else { vx=0; vy=0; }
      lx=x; ly=y; lt=n;
      if(!raf&&cerca()) arranca();
    }
    if(fino){
      document.addEventListener('mousemove',function(e){
        if(performance.now()-tToque<800) return;   /* ignora el mouse emulado tras un toque */
        fk=1; mueve(e.clientX,e.clientY);
      },{passive:true});
      document.documentElement.addEventListener('mouseleave',function(){ lx=ly=-1e4; vx=vy=0; },{passive:true});
    }
    /* toque: pasivo (nunca bloquea el scroll). Al levantar el dedo la llama vuelve sola a su sitio */
    function toca(e){ fk=TOQUE_K; var c=e.touches&&e.touches[0]; if(c) mueve(c.clientX,c.clientY); }
    function sueltaToque(){ lx=ly=-1e4; vx=vy=0; lt=0; if(!raf) arranca(); }
    document.addEventListener('touchstart',toca,{passive:true});
    document.addEventListener('touchmove',toca,{passive:true});
    document.addEventListener('touchend',sueltaToque,{passive:true});
    document.addEventListener('touchcancel',sueltaToque,{passive:true});
  }

  /* ---------- saludo periodico: cada cierto tiempo el logo gira al saludo de la temporada y vuelve ---------- */
  function cartel(o,logo){
    if(calm||t==='velitas') return;
    var PRIMERO=14000, CADA=22000, MUESTRA=3500;   /* ms: primer giro, intervalo entre giros, tiempo mostrando el saludo (editar aqui) */
    function texto(){
      if(t==='navidad') return '¡Feliz <em>Navidad</em>!';
      if(t==='fin'){ var y=+hoy.slice(0,4); return 'Feliz Año <em>'+(hoy.slice(5,7)==='12'?y+1:y)+'</em>'; }
      return '¡Felices <em>Reyes</em>!';
    }
    var iv=0;
    function gira(){
      if(!logo.isConnected){ clearInterval(iv); return; }
      if(document.hidden||!document.body.animate) return;
      var flip=logo.closest(o.flip); if(!flip||flip.getAnimations().length) return;
      /* no se pisa con la intro ni con otro giro */
      if(vivos.some(function(g){ return g.flip===flip&&(g.intro||g.cartel); })) return;
      var g=montar(o,logo); if(!g) return;
      g.cartel=true;
      voltear(g,cara(g,texto()),0,320+MUESTRA);
      setTimeout(function(){ quitar(g); },320+MUESTRA+300+320+60);
    }
    setTimeout(function(){ gira(); iv=setInterval(gira,CADA); },PRIMERO);
  }

  /* ---------- navidad persistente: arbolito de cuadros junto al logo; se mece con el mouse o el dedo, suelta nieve y el clic prende/apaga las luces ---------- */
  function arbolApp(g){
    if(g.arbol) return; g.arbol=true;
    /* ajustes (editar aqui) */
    var RADIO=60, GIRO=40, MAX_ANG=18, ENERGIA_K=.0035, FRIO=1200, ALTO_K=1.2, ALTO_MIN=44;
    /* alcance del mouse (px), giro por px/ms, angulo maximo (grados), energia que suelta nieve, enfriamiento de la nieve (ms), alto respecto al logo, alto minimo (px) */
    var puede=!!g.host.animate;
    var B=g.iy+g.ih, H=Math.max(ALTO_MIN,g.ih*ALTO_K), left=g.vx+g.T*.8;
    if(g.fr.top>=0) H=Math.max(24,Math.min(H,g.fr.top+B-4));          /* no se corta arriba de la pantalla */
    var T=H/6.05; T=Math.max(4,Math.min(T,(innerWidth-8-(g.fr.left+left))/4)); H=T*6.05;
    var tw=T-Math.max(1,T*.12), cxm=2*T, filas=[1,2,3,4];
    var box=el(g.host,'span','nf-arbol',{left:px(left),top:px(B-H),width:px(4*T),height:px(H)}); box.setAttribute('aria-hidden','true');
    var gr=el(box,'span','nf-arbol-g',{}), gn=el(box,'span','',{position:'absolute',left:0,top:0,width:'100%',height:'100%',pointerEvents:'none'});
    function cuadro(cx,cy,w,c){ return el(gr,'b','',{left:px(cx-w/2),top:px(cy-w/2),width:px(w),height:px(w),background:c,borderRadius:'1px'}); }
    function centro(fi,col){ return [cxm+col*T,T*(1.05+fi)+T/2]; }
    /* tronco y filas de 1, 2, 3 y 4 cuadros (de arriba hacia abajo), como el arbolito de la intro */
    var c0=centro(4,0), n=0; cuadro(c0[0],c0[1],tw,'#58595b');
    filas.forEach(function(k,fi){ for(var j=0;j<k;j++){ var c=centro(fi,j-(k-1)/2); cuadro(c[0],c[1],tw,GRISES[(n++*7+fi)%GRISES.length]); } });
    /* luces: cuadritos de colores que titilan (fila, columna) */
    var cols=[ROJO,'#f5b83d','#1863dc'], LZ=[[3,-1.5],[3,1.5],[2,-1],[2,1],[1,-.5],[1,.5],[0,0]], lz=[];
    LZ.forEach(function(q,j){ var c=centro(q[0],q[1]), e=cuadro(c[0],c[1],tw*.45,cols[j%3]); e.className='nf-luz'; e.style.animationDelay=(-j*.37)+'s'; e._x=0; lz.push(e); });
    /* estrella: cuadro rojo como el del logo; queda aunque se apaguen las luces */
    var star=el(gr,'b','',{left:px(cxm-T*.45),top:'0px',width:px(T*.9),height:px(T*.9),background:ROJO,borderRadius:'1px'});
    var chispa=el(gr,'b','',{left:px(cxm+T*.7),top:px(-T*.05),width:px(T*.32),height:px(T*.32),background:'#f5b83d',borderRadius:'1px',transform:'scale(0)'});
    var luces=true;
    function destello(){ if(!puede) return;
      chispa.animate([{transform:'scale(0) rotate(0deg)'},{transform:'scale(1.3) rotate(45deg)',offset:.4},{transform:'scale(0) rotate(90deg)'}],{duration:600,easing:'ease-out'}); }
    /* clic o toque: prende/apaga las luces (y no llega a lo que haya debajo) */
    box.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation();
      luces=!luces; if(luces) box.classList.remove('nf-arbol-off'); else box.classList.add('nf-arbol-off'); destello(); });
    if(calm) return;

    /* fisica del mouse y del dedo: balanceo con resorte amortiguado; la energia acumulada suelta nieve */
    var ang=0, av=0, en=0, vx=0, vy=0, lx=-1e4, ly=-1e4, lt=0, ult=0, raf=0, parada=0, enfria=0;
    function influencia(){ var r=box.getBoundingClientRect(); if(!r.width) return 0;
      var dx=Math.max(r.left-lx,0,lx-r.right), dy=Math.max(r.top-ly,0,ly-r.bottom); return Math.max(0,1-Math.hypot(dx,dy)/RADIO); }
    function pone(){ gr.style.transform='rotate('+ang.toFixed(2)+'deg)'; }
    function nieve(){
      var m=6+((Math.random()*5)|0);
      for(var j=0;j<m;j++){ var fi=(Math.random()*4)|0, k=filas[fi], c=centro(fi,(Math.random()*2-1)*k/2), s=1.6+Math.random()*1.8;
        var e=el(gn,'b','',{left:px(c[0]-s/2),top:px(c[1]-s/2),width:px(s),height:px(s),background:j%2?'#fff':'#d1d3d4',borderRadius:'1px',boxShadow:'0 0 0 .6px #bcbec0'});
        var an=e.animate([{transform:'translate(0px,0px)',opacity:1},{transform:'translate('+((Math.random()*2-1)*T*1.2).toFixed(1)+'px,'+(H*.45+Math.random()*H*.35).toFixed(1)+'px)',opacity:0}],{duration:900+Math.random()*600,delay:Math.random()*250,easing:'ease-in',fill:'both'});
        an.onfinish=(function(e){ return function(){ if(e.parentNode) e.parentNode.removeChild(e); }; })(e); }
      star.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:700,easing:'ease-in-out'});
    }
    function frame(now){
      raf=0; if(g.muerto) return;
      var dt=Math.min(40,now-ult)||16, nn=dt/16.7; ult=now;
      if(now-lt>50){ var dd=Math.pow(.8,nn); vx*=dd; vy*=dd; if(Math.abs(vx)<.005) vx=0; if(Math.abs(vy)<.005) vy=0; }
      var sp=Math.hypot(vx,vy), inf=influencia(), tgt=inf>0?Math.max(-MAX_ANG,Math.min(MAX_ANG,vx*GIRO*inf)):0;
      /* la punta va hacia donde se mueve el puntero (rotacion positiva = punta a la derecha) */
      av=(av+(tgt-ang)*.12*nn)*Math.pow(.8,nn); ang+=av*nn;
      if(inf>0) en+=sp*dt*inf*ENERGIA_K*(.5+Math.min(sp,3));
      en*=Math.pow(.55,dt/1000);
      if(en>1&&now>enfria&&puede){ en=0; enfria=now+FRIO; nieve(); }
      var jig=Math.min(1.6,Math.abs(ang)*.07+Math.abs(av)*.35);
      var quieto=Math.abs(ang)<.15&&Math.abs(av)<.05&&!(inf>0&&sp>.02);
      if(quieto){ ang=0; av=0; jig=0; }
      pone();
      lz.forEach(function(e,j){
        if(jig>.02){ e._x=1; e.style.transform='translate('+(Math.sin(now/60+j*1.7)*jig).toFixed(2)+'px,'+(Math.cos(now/70+j*2.3)*jig*.6).toFixed(2)+'px)'; }
        else if(e._x){ e._x=0; e.style.transform=''; } });
      if(!quieto) raf=requestAnimationFrame(frame); else parada=now;   /* en reposo el ciclo duerme */
    }
    function arranca(){ if(raf) return; var n2=performance.now(); en*=Math.pow(.55,(n2-parada)/1000); ult=n2; raf=requestAnimationFrame(frame); }
    /* posicion y velocidad del puntero (mouse o dedo): misma fisica para los dos */
    function mueve(x,y){
      var n2=performance.now(), dtm=n2-lt; if(dtm<1) return;
      if(dtm<100){ vx=vx*.5+((x-lx)/dtm)*.5; vy=vy*.5+((y-ly)/dtm)*.5; } else { vx=0; vy=0; }
      lx=x; ly=y; lt=n2;
      if(!raf&&influencia()>0) arranca();
    }
    if(fino){
      enG(g,document,'mousemove',function(e){ if(performance.now()-tToque<800) return; mueve(e.clientX,e.clientY); },{passive:true});
      enG(g,document.documentElement,'mouseleave',function(){ lx=ly=-1e4; vx=vy=0; },{passive:true});
    }
    /* toque: pasivo (no bloquea el scroll vertical); al levantar el dedo el arbol vuelve solo a su sitio */
    function toca(e){ var c=e.touches&&e.touches[0]; if(c) mueve(c.clientX,c.clientY); }
    function sueltaToque(){ lx=ly=-1e4; vx=vy=0; lt=0; if(!raf) arranca(); }
    enG(g,document,'touchstart',toca,{passive:true});
    enG(g,document,'touchmove',toca,{passive:true});
    enG(g,document,'touchend',sueltaToque,{passive:true});
    enG(g,document,'touchcancel',sueltaToque,{passive:true});
  }

  /* ---------- fin de año persistente: polvora con el mouse o el dedo, SOLO en la franja de arriba cerca del logo (la app es una herramienta de trabajo) ---------- */
  var FW=null;
  function fwApps(){
    if(FW||calm||!document.body.animate) return;
    /* ajustes (editar aqui) */
    var MAX_P=900, CADA=140, ZONA=190, ARRIBA=150, CERCA=140;
    /* tope de particulas vivas, ms entre cohetes, alto del lienzo (px), solo si el puntero esta a menos de ARRIBA px del borde superior y a menos de CERCA px del logo */
    var cv=document.createElement('canvas'); cv.className='nf-fw'; cv.style.height=ZONA+'px'; cv.setAttribute('aria-hidden','true'); document.body.appendChild(cv);
    var cx=cv.getContext('2d'), dpr=Math.min(2,window.devicePixelRatio||1), W=innerWidth, H=ZONA; FW=cv;
    function dimensiona(){ W=innerWidth; cv.width=W*dpr; cv.height=H*dpr; cx.setTransform(dpr,0,0,dpr,0,0); }
    dimensiona(); addEventListener('resize',dimensiona,{passive:true});
    var C=[ROJO,'#1863dc','#f5b83d','#a7a9ac','#6d6e71','#ff8aa0'], R=[], Pt=[], raf=0, lastT=0;
    /* rectangulo del logo (vivo) al que esta cerca el puntero, o null si esta fuera de la zona */
    function enZona(x,y){
      if(y<0||y>ARRIBA||x<0||x>=W) return null;
      for(var i=0;i<vivos.length;i++){ var g=vivos[i]; if(!g.persist||g.muerto||!g.flip.isConnected) continue;
        var r=g.flip.getBoundingClientRect(); if(!r.width) continue;
        if(x>=r.left-CERCA&&x<=r.right+CERCA&&y>=r.top-CERCA&&y<=r.bottom+CERCA) return r; }
      return null;
    }
    function cohete(x0,y0,tx,ty,col,n){ R.push({at:performance.now(),x0:x0,y0:y0,tx:tx,ty:ty,c:col,n:n,d:520+Math.random()*180}); arranca(); }
    function estalla(x,y,col,n){ n=Math.min(n,MAX_P-Pt.length); for(var i=0;i<n;i++){ var a=Math.random()*Math.PI*2, v=(1.4+Math.random()*2.6)*(W<700?.8:1.2);
      Pt.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,dl:.009+Math.random()*.009,c:Math.random()<.75?col:C[(Math.random()*C.length)|0],r:1.4+Math.random()*1.6,a:Math.random()*6,va:(Math.random()-.5)*.3}); } }
    function arranca(){ if(raf) return; lastT=performance.now(); raf=requestAnimationFrame(frame); }
    function frame(now){
      raf=0;
      var dt=Math.min(3,(now-lastT)/16.7); lastT=now;
      cx.clearRect(0,0,W,H);
      for(var j=R.length-1;j>=0;j--){ var r=R[j]; var p=Math.max(0,Math.min(1,(now-r.at)/r.d)), q=1-Math.pow(1-p,3);
        var x=r.x0+(r.tx-r.x0)*q, y=r.y0+(r.ty-r.y0)*q-Math.sin(Math.PI*p)*6, p2=Math.max(0,p-.12), q2=1-Math.pow(1-p2,3), xb=r.x0+(r.tx-r.x0)*q2, yb=r.y0+(r.ty-r.y0)*q2;
        var gr=cx.createLinearGradient(xb,yb,x,y); gr.addColorStop(0,'rgba(237,25,65,0)'); gr.addColorStop(1,'#f5b83d');
        cx.strokeStyle=gr; cx.lineWidth=2; cx.lineCap='round'; cx.beginPath(); cx.moveTo(xb,yb); cx.lineTo(x,y); cx.stroke();
        cx.fillStyle=r.c; cx.fillRect(x-2,y-2,4,4);
        if(p>=1){ R.splice(j,1); estalla(r.tx,r.ty,r.c,r.n); } }
      for(var i=Pt.length-1;i>=0;i--){ var s=Pt[i]; s.vx*=Math.pow(.965,dt); s.vy=s.vy*Math.pow(.965,dt)+.045*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.l-=s.dl*dt; s.a+=s.va*dt;
        if(s.l<=0){ Pt.splice(i,1); continue; }
        cx.globalAlpha=Math.min(1,s.l*1.3); cx.fillStyle=s.c;
        cx.save(); cx.translate(s.x,s.y); cx.rotate(s.a); cx.fillRect(-s.r,-s.r,s.r*2,s.r*2); cx.restore(); }
      cx.globalAlpha=1;
      /* sin cohetes ni chispas el ciclo duerme; el siguiente cohete lo despierta */
      if(Pt.length||R.length) raf=requestAnimationFrame(frame); else cx.clearRect(0,0,W,H);
    }
    document.addEventListener('visibilitychange',function(){ if(document.hidden){ if(raf){ cancelAnimationFrame(raf); raf=0; } R.length=0; Pt.length=0; cx.clearRect(0,0,W,H); } });
    var mx=0, my=0, mt=0, vel=0, ultimo=0;
    /* lanza un cohete hacia (x,y); exacto=true explota justo en el punto (toque), si no con un poco de azar (mouse); zr = rectangulo del logo */
    function lanza(x,y,n,exacto,zr){
      var tx=exacto?Math.max(8,Math.min(W-8,x)):Math.max(8,Math.min(W-8,x+(Math.random()*2-1)*14)),
          ty=exacto?Math.max(14,Math.min(H-8,y)):Math.max(14,Math.min(150,y+(Math.random()*2-1)*10));
      var y0=Math.min(H-4,Math.max(zr.bottom+10,ty+30));
      cohete(x+(Math.random()*2-1)*20,y0,tx,ty,C[(Math.random()*C.length)|0],n);
    }
    if(fino){
      document.addEventListener('mousemove',function(e){
        var tm=performance.now(), dtm=tm-mt;
        if(tm-tToque<800) return;   /* ignora el mouse emulado tras un toque */
        if(dtm>=1){ vel=dtm<100?vel*.5+(Math.hypot(e.clientX-mx,e.clientY-my)/dtm)*.5:0; mx=e.clientX; my=e.clientY; mt=tm; }
        if(document.hidden||tm-ultimo<CADA||vel<.05||Pt.length>=MAX_P) return;
        var zr=enZona(e.clientX,e.clientY); if(!zr) return;
        ultimo=tm;
        lanza(e.clientX,e.clientY,Math.round(30+Math.min(1,vel/2)*30),false,zr);
      },{passive:true});
      /* clic en la franja: una explosion grande (no se cancela el clic: la app sigue funcionando) */
      document.addEventListener('click',function(e){
        if(performance.now()-tToque<800) return;   /* con toque ya salio el cohete del touchstart */
        if(document.hidden||!enZona(e.clientX,e.clientY)) return;
        estalla(e.clientX,Math.max(14,e.clientY),C[(Math.random()*C.length)|0],80); arranca();
      });
    }
    /* con el dedo: cada toque en la franja lanza un cohete que explota en el punto tocado; al arrastrar salen mas (limitados por CADA y por MAX_P).
       Todo pasivo: nunca se bloquea el scroll ni se cancela el toque */
    function toqueFw(e,inicio){
      var tm=performance.now(), c=e.touches&&e.touches[0]; if(!c) return;
      var x=c.clientX, y=c.clientY, zr=document.hidden?null:enZona(x,y);
      if(!zr){ mt=0; return; }
      if(inicio){ mx=x; my=y; mt=tm; vel=0; ultimo=tm; if(Pt.length>=MAX_P) return; lanza(x,y,Math.round(40+Math.random()*20),true,zr); return; }
      var dtm=tm-mt; if(dtm<1) return;
      vel=dtm<100?vel*.5+(Math.hypot(x-mx,y-my)/dtm)*.5:0; mx=x; my=y; mt=tm;
      if(tm-ultimo<CADA||vel<.05||Pt.length>=MAX_P) return;
      ultimo=tm; lanza(x,y,Math.round(30+Math.min(1,vel/2)*30),true,zr);
    }
    document.addEventListener('touchstart',function(e){ toqueFw(e,true); },{passive:true});
    document.addEventListener('touchmove',function(e){ toqueFw(e,false); },{passive:true});
  }

  /* ---------- reyes: el cuadro se vuelve la estrella, los tres reyes caminan despacio hacia ella y se quedan parados junto al logo
     para jugar con el cursor o el dedo. intro=false: se arma directo en el estado final (la intro ya se vio hoy) ---------- */
  function reyes(g,intro){
    if(calm||!g.host.animate) return quitar(g);
    var c=null, W=innerWidth, movil=W<700, k=Math.max(.5,g.ih/60), s=g.sw;
    if(intro){ arrancar(g); g.sq.style.opacity=0; c=cara(g,'¡Felices <em>Reyes</em>!'); }
    /* ajustes (editar aqui): tiempos en ms, velocidades en px/ms */
    var T_REY=5500, T_ESCALON=700, T_MSG=3800, T_VUELVE=7600, T_PUNTO=8000;   /* caminata de cada rey, desfase, giro al mensaje, regreso del logo, regreso del cuadro */
    var VMAX=.11, HOP_MS=520, BOW_MS=800, VEL_ASUSTA=1, RADIO_ASUSTA=50;       /* velocidad al seguir el cursor, salto al asustarse, reverencia, velocidad que asusta, radio que asusta */
    /* franja junto al logo (la app no tiene menu horizontal): ancho de la franja de reyes, alto de referencia minimo (px, para que los reyes no queden diminutos con logos chicos), ancho minimo para los 3 reyes, tamano minimo del rey (fraccion), area tactil de la estrella (radio px),
       tiempos del cruce (ms: ida, vuelta, desfase entre reyes) y cuanto siguen al toque en la franja */
    var BANDA_APP=260, REY_ALTO_MIN=56, BANDA_MIN=70, ESC_MIN=.5, HIT_PX=18, CR_L1=1600, CR_L2=1500, CR_ESC=200, TAP_MS=2600;
    var NS='http://www.w3.org/2000/svg';
    function sv(tag,at,parent){ var e=document.createElementNS(NS,tag); for(var q in at) e.setAttribute(q,at[q]); parent.appendChild(e); return e; }
    /* capa dentro del bloque del logo: coordenadas locales, y se mueve sola con el scroll o con el riel fijo */
    var capa=document.createElementNS(NS,'svg'); capa.setAttribute('aria-hidden','true'); capa.style.overflow='visible'; g.host.appendChild(capa);
    var defs=sv('defs',{},capa), rg=sv('radialGradient',{id:'nf-r-halo'},defs);
    sv('stop',{offset:'0','stop-color':'#f5b83d','stop-opacity':'.8'},rg); sv('stop',{offset:'1','stop-color':'#f5b83d','stop-opacity':'0'},rg);

    var fase=intro?0:1, raf=0, last=0, org={left:0,top:0}, sl=0, sr=W, s0,sI,gap,bandR,xMin,xMax,sx,sy,yf,x0,ST,STi,ox,oy, star,tw,haloC,hit,dot,K=[], solo=false, hitPx=HIT_PX, cruce=null, tapHasta=0, tocaBanda=false;
    function origen(){ var r=g.host.getBoundingClientRect(); org.left=r.left; org.top=r.top; }
    function slot(i){ return sx+(1-i)*gap; }
    function limita(x){ return Math.max(xMin,Math.min(xMax,x)); }
    function layout(){
      origen(); W=innerWidth; movil=W<700; k=Math.max(.5,g.ih/60); sl=-org.left; sr=W-org.left;
      var LR=g.vx;
      bandR=Math.min(LR+BANDA_APP,sr-10);
      s0=movil?.6:.95; var sI0=.85*Math.max(g.ih,REY_ALTO_MIN)/88; sI=sI0;
      var bandL=LR+6, bandW=Math.max(0,bandR-bandL);
      /* 3 reyes necesitan ~122 unidades de ancho (82 el rey + 2 separaciones minimas de 20): si no caben se achican; si ni asi, solo la estrella */
      var cabe=bandW/122; solo=movil;
      if(bandW<BANDA_MIN||cabe<sI0*ESC_MIN) solo=true; else if(!solo) sI=Math.min(sI0,cabe);
      xMin=bandL+41*sI; xMax=Math.max(xMin,bandR-41*sI);
      gap=solo?0:Math.max(20*sI,Math.min(70*sI,(bandW-82*sI)/2));
      ST=movil?.85:1.1; STi=ST*.55;
      yf=g.iy+g.ih+(movil?4:6);
      sy=Math.max(yf-92*sI-9*STi-2,8-org.top);      /* la estrella queda sobre las cabezas, sin salirse por arriba de la pantalla */
      sx=solo?LR+22:xMax-gap;
      x0=LR+6+39*s0; ox=g.cx; oy=g.cy;
      hitPx=(movil||!fino)?Math.max(HIT_PX,Math.min(22,sx-LR-2)):20*STi;
      if(hit) hit.setAttribute('r',(hitPx/STi).toFixed(2));
      if(fase===1&&star) reubica();
    }
    layout();
    /* los reyes van claros u oscuros segun el fondo por donde estan */
    var mid=document.elementFromPoint(Math.max(1,Math.min(W-1,org.left+(g.vx+bandR)/2)),Math.max(1,Math.min(innerHeight-1,org.top+yf-20)));
    if(mid&&oscuro(mid)) capa.setAttribute('class','nf-oscuro-pag');
    star=sv('g',{opacity:0,'class':'nf-rey'},capa);
    haloC=sv('circle',{cx:0,cy:0,r:26,fill:'url(#nf-r-halo)',opacity:0},star);
    sv('path',{d:'M-3 1.2C-14 6.6-34 8.6-58 3C-36 5.4-16 3.4-4-1.4Z',fill:'currentColor'},star);
    tw=sv('g',{},star);
    sv('path',{d:'M0.00,-10.00L0.77,-1.85L3.68,-3.68L1.85,-0.77L10.00,0.00L1.85,0.77L3.68,3.68L0.77,1.85L0.00,10.00L-0.77,1.85L-3.68,3.68L-1.85,0.77L-10.00,0.00L-1.85,-0.77L-3.68,-3.68L-0.77,-1.85Z',fill:'currentColor'},tw);
    hit=sv('circle',{cx:-2,cy:0,r:20,fill:'#000','fill-opacity':0},star); hit.setAttribute('r',(hitPx/STi).toFixed(2));
    dot=sv('rect',{x:-s/2,y:-s/2,width:s,height:s,rx:1,fill:ROJO,opacity:intro?1:0,transform:'translate('+ox+' '+oy+')'},capa);
    /* rey en camello con los colores de NeuroFic: camello gris, manto gris pizarra/rojo/gris claro, corona dorada y regalo cuadrado.
       Mirando a la derecha, pies en y=80, ancho ~100. Devuelve las patas para animarlas al caminar */
    function dibujaRey(br,r){
      var ROPA=['#5f6b73',ROJO,'#b8c0c5'][r], MANTA=[ROJO,'#5f6b73',ROJO][r], REGALO=[ROJO,'#3a3a3c',ROJO][r], ORO='#f5b83d';
      var cm='#9aa3a8', cd='#7f888d', P=[];
      /* patas (detras primero): [x cadera, desfase] */
      [[30,1],[62,-1],[36,-1],[68,1]].forEach(function(q,i){
        var pg=sv('g',{},br); pg._hx=q[0]; pg._s=q[1];
        sv('path',{d:'M'+q[0]+' 48 L'+(q[0]-1)+' 64 L'+q[0]+' 79','stroke':i<2?cd:cm,'stroke-width':i<2?3.4:3.8,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'},pg);
        sv('rect',{x:q[0]-1.4,y:78.2,width:5,height:2.2,rx:.5,fill:i<2?cd:cm},pg);
        P.push(pg); });
      /* cola */
      sv('path',{d:'M20 40 Q14 44 16 53',stroke:cm,'stroke-width':2,'stroke-linecap':'round',fill:'none'},br);
      /* cuerpo + joroba */
      sv('path',{d:'M18 42 C18 33 26 30 31 29 C34 18 52 15 58 27 C62 30 66 33 70 36 C73 40 73 48 66 51 C52 55 30 55 22 51 C19 49 18 46 18 42Z',fill:cm},br);
      /* cuello y cabeza */
      sv('path',{d:'M64 37 C70 37 74 34 75 27 C76 21 78 16 83 15',stroke:cm,'stroke-width':8,'stroke-linecap':'round',fill:'none'},br);
      sv('path',{d:'M79 12.5 C83 10.5 89 11.5 92.5 14.5 C94 16 93.5 18.5 91 18.8 C88 19.2 84 19.4 81 19.2 C78.5 19 77 14 79 12.5Z',fill:cm},br);
      sv('path',{d:'M81 12.8 L80.2 9.6 L82.6 11.8Z',fill:cm},br);
      /* manta de montar */
      sv('path',{d:'M31 31 C38 26 50 25 57 30 L59 40 C50 37 40 37 30 41Z',fill:MANTA},br);
      sv('path',{d:'M30 41 C40 37 50 37 59 40',stroke:ORO,'stroke-width':1.6,fill:'none'},br);
      /* rey: capa, tunica, brazo con regalo, cabeza, corona */
      sv('path',{d:'M40 10 C33 16 30 26 31 32 L40 31Z',fill:ROPA,opacity:.85},br);
      sv('path',{d:'M39.5 9 L48.5 9 C51 15 52 23 51 31 L38 31 C37 23 37.5 15 39.5 9Z',fill:ROPA},br);
      sv('path',{d:'M47 13 C51 15 53 18 55 19',stroke:ROPA,'stroke-width':3.2,'stroke-linecap':'round',fill:'none'},br);
      sv('rect',{x:54,y:15.5,width:5.6,height:5.6,rx:.4,fill:REGALO},br);
      sv('path',{d:'M56.8 15.5 V21.1 M54 18.3 H59.6',stroke:'#fff','stroke-width':.9},br);
      sv('circle',{cx:44,cy:5.2,r:4.2,fill:'#6d6e71'},br);
      sv('path',{d:'M39.6 2.6 L39.4 -3.6 L41.8 -.6 L44 -5.2 L46.2 -.6 L48.6 -3.6 L48.4 2.6Z',fill:ORO},br);
      return P;
    }
    for(var r=0;r<3;r++){ var gk=sv('g',{opacity:0,'class':'nf-rey'},capa), fl=sv('g',{},gk), br=sv('g',{},fl);
      var patas=dibujaRey(br,r);
      K.push({g:gk,fl:fl,br:br,patas:patas,x:0,dir:1,ph:0,hop:null,bow:null,cool:0}); }
    /* pone un rey: sc escala, (x,y) pies, bob/rock balanceo al caminar, dir 1 derecha/-1 izquierda, bow reverencia */
    function pon(kk,sc,x,y,bob,rock,dir,bow){
      kk.g.setAttribute('transform','translate('+(x-50*sc).toFixed(2)+' '+(y-80*sc-bob).toFixed(2)+') scale('+sc.toFixed(3)+') rotate('+(rock+bow).toFixed(2)+' 50 80)');
      kk.fl.setAttribute('transform',dir<0?'translate(100 0) scale(-1 1)':'translate(0 0)');
      kk.patas.forEach(function(p){ p.setAttribute('transform','rotate('+(rock*10*p._s).toFixed(2)+' '+p._hx+' 48)'); }); }
    if(intro) voltear(g,c,T_MSG,T_VUELVE);

    var t0=performance.now();
    function suave(p){ p=Math.max(0,Math.min(1,p)); return p*p*(3-2*p); }
    function arranca(){ if(raf) return; last=performance.now(); raf=requestAnimationFrame(frame); }
    /* estado final de la intro: estrella pequeña titilando y reyes parados en fila bajo ella */
    function reubica(){
      star.setAttribute('transform','translate('+sx.toFixed(2)+' '+sy.toFixed(2)+') scale('+STi.toFixed(3)+')');
      K.forEach(function(kk,i){ if(!kk.hop&&cruce===null) kk.x=slot(i); if(fase===1&&cruce===null) kk.g.setAttribute('opacity',solo?0:1); pon(kk,sI,kk.x,yf,0,0,kk.dir,0); });
    }
    function termina(){
      fase=1;
      dot.setAttribute('opacity',0);
      if(intro){ g.intro=false; limpiaIntro(g); g.persist=true; }
      star.setAttribute('opacity',1); tw.setAttribute('class','nf-r-tw');
      hit.setAttribute('pointer-events','all'); hit.style.cursor='pointer';
      K.forEach(function(kk,i){ kk.x=slot(i); kk.dir=1; kk.g.setAttribute('opacity',1); kk.br.setAttribute('class','nf-r-br'); kk.br.style.animationDelay=(-i*.9)+'s'; });
      reubica();
    }
    function frame(now){
      raf=0; if(g.muerto) return;
      var t=now-t0, dt=Math.min(50,now-last)||16, seguir=false; last=now;
      if(fase===0){
        /* 1. el cuadro sube y se vuelve estrella (150-850 ms) */
        if(t<850){ var p=Math.max(0,(t-150)/700), e=ease(p), sc=p>.8?(p-.8)/.2:0, z=1+e*(Math.max(8,s)/s-1);
          dot.setAttribute('transform','translate('+(ox+(sx-ox)*e)+' '+(oy+(sy-oy)*e-Math.sin(Math.PI*e)*18)+') rotate('+(e*180)+') scale('+z+')');
          star.setAttribute('opacity',sc);
          star.setAttribute('transform','translate('+sx+' '+sy+') scale('+(sc*ST)+')');
          dot.setAttribute('opacity',1-sc); }
        /* estrella titilando mientras caminan los reyes */
        else if(t<T_PUNTO){ var tws=1+Math.sin(t/260)*.08; star.setAttribute('opacity',1); dot.setAttribute('opacity',0);
          star.setAttribute('transform','translate('+sx+' '+sy+') scale('+(tws*ST)+')'); }
        /* 4. la estrella se achica a su tamaño de reposo y el cuadro vuelve a su sitio (T_PUNTO + 800 ms) */
        else { var p2=Math.min(1,(t-T_PUNTO)/800), e2=ease(p2), z2=1+(1-e2)*(Math.max(8,s)/s-1);
          star.setAttribute('transform','translate('+sx+' '+sy+') scale('+(ST+(STi-ST)*Math.min(1,p2*3))+')');
          dot.setAttribute('opacity',1);
          dot.setAttribute('transform','translate('+(sx+(ox-sx)*e2)+' '+(sy+(oy-sy)*e2-Math.sin(Math.PI*e2)*16)+') rotate('+(180-e2*180)+') scale('+z2+')');
          if(p2>=1){ termina(); return; } }
        /* 2. los reyes caminan despacio hacia su lugar bajo la estrella y se achican a tamaño de reposo */
        K.forEach(function(kk,i){ var q=(t-(700+i*T_ESCALON))/T_REY;
          if(q<0){ kk.g.setAttribute('opacity',0); return; }
          q=Math.min(1,q);
          var xs=x0+(slot(i)-x0)*(1-Math.pow(1-q,1.35)), sc2=s0+(sI-s0)*suave((q-.65)/.35), mv=1-suave((q-.9)/.1);
          var bob=Math.abs(Math.sin(t/300+i))*3*sc2*mv, rock=Math.sin(t/300+i)*1.6*mv;
          kk.g.setAttribute('opacity',(Math.min(1,q*10)*(solo?1-suave((q-.8)/.2):1)).toFixed(3));
          pon(kk,sc2,xs,yf,bob,rock,1,0); });
        seguir=true;
      } else seguir=vivo(now,dt);
      if(seguir) raf=requestAnimationFrame(frame);
    }
    /* despues de la intro: los reyes siguen al cursor por la franja, se asustan si pasa rapido y hacen reverencia al tocar la estrella */
    var mx=-1e4, cyc=-1e4, lmx=0, lmy=0, lmt=0, vel=0, dentro=false, prev=false;
    function vivo(now,dt){
      var seguir=false, sig=dentro||now<tapHasta, tt=0;
      if(cruce!==null){ tt=now-cruce; if(tt>=4*CR_ESC+CR_L1+CR_L2) cruce=null; }
      var sC=Math.max(sI,s0*.8);   /* tamano al caminar en el cruce */
      K.forEach(function(kk,i){
        if(cruce!==null){
          /* cruce (toque en la estrella): entran por la izquierda de la pantalla, la cruzan hasta la derecha y vuelven caminando a su sitio */
          var a1=i*CR_ESC, a2=2*CR_ESC+CR_L1+(2-i)*CR_ESC, xo=sl-45*sC, xr=sr+45*sC, cx2, cd=1, cs=sC, co=1, cm=true, p;
          if(tt<a1){ cx2=xo; cm=false; }
          else if(tt<a1+CR_L1){ p=(tt-a1)/CR_L1; cx2=xo+(xr-xo)*p; }
          else if(tt<a2){ cx2=xr; cd=-1; cm=false; }
          else { p=Math.min(1,(tt-a2)/CR_L2); cx2=xr+(slot(i)-xr)*(1-Math.pow(1-p,1.5)); cd=-1; cs=sC+(sI-sC)*suave((p-.8)/.2); if(solo) co=1-suave((p-.85)/.15); }
          if(cm) kk.ph+=Math.min(30,Math.abs(cx2-kk.x))*.08/Math.max(k,.5);
          kk.x=cx2; kk.dir=cd; kk.hop=null; kk.bow=null;
          kk.g.setAttribute('opacity',co.toFixed(3));
          pon(kk,cs,cx2,yf,cm?Math.abs(Math.sin(kk.ph))*7*cs:0,cm?Math.sin(kk.ph)*1.6:0,cd,0);
          seguir=true; return; }
        var tx=sig?limita(mx+(1-i)*gap):slot(i), mover=false, hy=0, ba=0;
        if(kk.hop){ var h=kk.hop, p3=(now-h.t)/HOP_MS;
          if(p3>=1){ kk.x=h.fx; kk.hop=null; kk.cool=now+900; }
          else { kk.x=h.x0+(h.fx-h.x0)*(1-Math.pow(1-p3,2)); hy=Math.sin(Math.PI*p3)*48*sI; mover=true; } }
        if(!kk.hop){ var dx=tx-kk.x;
          if(Math.abs(dx)>1.5){ var vm=VMAX*Math.max(.5,k)*(1-.14*i), v=Math.max(-vm,Math.min(vm,dx*.006));
            kk.x+=v*dt; kk.dir=v>0?1:-1; kk.ph+=Math.abs(v*dt)*.15/Math.max(k,.5); mover=true; }
          else { kk.x=tx; if(!sig) kk.dir=1; } }
        if(kk.bow!==null){ var pb=(now-kk.bow)/BOW_MS;
          if(pb>=1) kk.bow=null; else { if(pb>=0) ba=Math.sin(Math.PI*pb)*8*kk.dir; seguir=true; } }
        kk.g.setAttribute('opacity',solo?0:1);
        pon(kk,sI,kk.x,yf-hy,mover?Math.abs(Math.sin(kk.ph))*7*sI:0,mover?Math.sin(kk.ph)*1.6:0,kk.dir,ba);
        if(mover) seguir=true; });
      return seguir;
    }
    var ytop=function(){ return yf-95*sI-8; };
    if(fino){
      enG(g,document,'mousemove',function(e){
        var tm=performance.now(), dtm=tm-lmt;
        if(tm-tToque<800) return;   /* ignora el mouse emulado tras un toque */
        if(dtm>=1){ vel=dtm<100?vel*.5+(Math.hypot(e.clientX-lmx,e.clientY-lmy)/dtm)*.5:0; lmx=e.clientX; lmy=e.clientY; lmt=tm; }
        if(fase<1||g.muerto) return;
        origen(); mx=e.clientX-org.left; cyc=e.clientY-org.top;
        dentro=!solo&&cruce===null&&mx>=g.vx+2&&mx<=bandR+14&&cyc>=ytop()&&cyc<=yf+16;
        if(dentro&&vel>VEL_ASUSTA){
          /* movimiento rapido cerca de un camello: salta y trota lejos del cursor */
          var best=null, bd=RADIO_ASUSTA;
          K.forEach(function(kk){ if(kk.hop||tm<kk.cool) return; var d=Math.hypot(mx-kk.x,cyc-(yf-44*sI)); if(d<bd){ bd=d; best=kk; } });
          if(best){ var dir=best.x>=mx?1:-1; best.hop={t:tm,x0:best.x,fx:limita(best.x+dir*70*sI)}; best.dir=dir; } }
        if(dentro||prev) arranca();
        prev=dentro;
      },{passive:true});
      enG(g,document.documentElement,'mouseleave',function(){ dentro=false; if(prev){ prev=false; arranca(); } },{passive:true});
    }
    /* toque en la franja libre: los reyes caminan hacia ese x y vuelven a su sitio pasados TAP_MS. Todo pasivo: no bloquea el scroll */
    function enBanda(x,y){ var lx=x-org.left, ly=y-org.top; return fase>=1&&!solo&&cruce===null&&lx>=g.vx+2&&lx<=bandR&&ly>=ytop()&&ly<=yf+16; }
    function enEstrella(x,y){ return Math.hypot(x-org.left-sx,y-org.top-sy)<=hitPx+6; }
    function toqueReyes(e){
      var q=e.touches&&e.touches[0]; if(!q||g.muerto) return;
      origen();
      if(enBanda(q.clientX,q.clientY)&&!enEstrella(q.clientX,q.clientY)){ mx=q.clientX-org.left; cyc=q.clientY-org.top; dentro=true; tocaBanda=true; tapHasta=0; arranca(); }
      else if(tocaBanda){ dentro=false; arranca(); }
    }
    function sueltaReyes(){
      if(!tocaBanda) return;
      tocaBanda=false; dentro=false; tapHasta=performance.now()+TAP_MS; arranca(); setTimeout(arranca,TAP_MS+60);
    }
    enG(g,document,'touchstart',function(e){ if(fase>=1) toqueReyes(e); },{passive:true});
    enG(g,document,'touchmove',function(e){ if(fase>=1&&tocaBanda) toqueReyes(e); },{passive:true});
    enG(g,document,'touchend',sueltaReyes,{passive:true});
    enG(g,document,'touchcancel',sueltaReyes,{passive:true});
    /* clic en la estrella: destello y reverencia de los reyes (la capa no recibe eventos, solo el area de la estrella);
       si viene de un toque, los reyes hacen el cruce de la pantalla */
    hit.addEventListener('click',function(){
      if(fase<1) return;
      haloC.animate([{opacity:0},{opacity:1,offset:.3},{opacity:0}],{duration:900});
      tw.animate([{transform:'scale(1) rotate(0deg)'},{transform:'scale(1.9) rotate(25deg)',offset:.35},{transform:'scale(1) rotate(0deg)'}],{duration:700,easing:'ease-out'});
      var n=performance.now();
      if(n-tToque<900){ if(cruce===null){ cruce=n; dentro=false; tapHasta=0; K.forEach(function(kk){ kk.hop=null; kk.bow=null; }); } }
      else K.forEach(function(kk,i){ kk.bow=n+i*130; });
      arranca(); });
    /* si cambia el tamano de la ventana, quitar() recoloca todo (ver el manejador de resize al final) */
    if(intro) arranca(); else termina();
  }

  /* ---------- quién anima y cuándo ---------- */
  function visto(o){ try{ return localStorage.getItem('nf-temporada-'+o.id)===hoy+t; }catch(e){ return false; } }
  function marcar(o){ try{ localStorage.setItem('nf-temporada-'+o.id,hoy+t); }catch(e){} }
  var hechos=typeof WeakSet!=='undefined'?new WeakSet():null;
  function revisar(){
    vivos.slice().forEach(function(g){ if(!g.flip.isConnected) quitar(g); });
    OBJ.forEach(function(o){
      var logo=document.querySelector(o.logo); if(!logo||(hechos&&hechos.has(logo))) return;
      if(logo.tagName.toLowerCase()==='img'&&!(logo.complete&&logo.naturalWidth)){ setTimeout(programar,300); return; }
      if(!logo.getBoundingClientRect().width) return;
      if(hechos) hechos.add(logo);
      var animar=forzar||o.modo==='cada'||!visto(o);
      setTimeout(function(){
        var g=montar(o,logo); if(!g) return;
        if(animar&&!calm) marcar(o);
        g.animado=animar;
        if(t==='velitas') velitas(g,animar);
        else if(animar){ g.intro=true; if(t==='navidad') navidad(g); else if(t==='fin') finDeAno(g); else reyes(g,true); }
        else { limpiaIntro(g); estable(g); }   /* ya se vio hoy: sin intro, pero con lo interactivo (arbolito, reyes parados, polvora) */
        cartel(o,logo);
      }, animar?600:0);
    });
  }
  var tm=null; function programar(){ clearTimeout(tm); tm=setTimeout(revisar,250); }
  /* las velitas quietas se recolocan si cambia el tamaño de la ventana */
  addEventListener('resize',function(){ clearTimeout(tm); tm=setTimeout(function(){
    vivos.slice().forEach(function(g){
      if(g.cartel||g.intro) return;
      if(t==='velitas'){ var o=g.o, logo=g.logo; quitar(g); var n=montar(o,logo); if(n) velitas(n,false); }
      else if(g.persist){ var o2=g.o, logo2=g.logo; quitar(g); var n2=montar(o2,logo2); if(n2){ limpiaIntro(n2); estable(n2); } } }); },300); });
  function go(){ revisar(); if(window.MutationObserver) new MutationObserver(programar).observe(document.body,{childList:true,subtree:true}); }
  if(document.readyState==='complete') go(); else addEventListener('load',go);
})();
