/* Adornos de temporada para las apps internas de NeuroFic: CRM "Alejandro" (crm.neurofic.com) y
   Neurofic Admin (dashboard.neurofic.com). Misma idea que neurofic.com: el cuadro rojo del cerebro hace todo y vuelve.
   - Pantalla de ingreso: la animación sale cada vez.
   - Dentro de la app: solo la primera vez del día en cada equipo; después, las velitas quedan quietas y lo demás no sale.
   Fechas (hora de Colombia): velitas 7-9 dic · navidad 24-26 dic · fin de año 30 dic-1 ene · reyes 5-7 ene.
   Vista previa: ?temporada=velitas|navidad|fin|reyes (siempre anima). Sin destellos ni parpadeos rápidos. */
(function(){
  'use strict';
  var q=(location.search.match(/[?&]temporada=(\w+)/)||[])[1], forzar=!!q||!!window.NF_TEMPORADA, t=q||window.NF_TEMPORADA, hoy;
  try{ hoy=new Date().toLocaleDateString('en-CA',{timeZone:'America/Bogota'}); }catch(e){ hoy=new Date().toISOString().slice(0,10); }
  if(!t){ var md=hoy.slice(5,7)+hoy.slice(8,10);
    t=(md>='1207'&&md<='1209')?'velitas':(md>='1224'&&md<='1226')?'navidad':(md>='1230'||md==='0101')?'fin':(md>='0105'&&md<='0107')?'reyes':''; }
  if(!/^(velitas|navidad|fin|reyes)$/.test(t)) return;
  var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROJO='#ed1941', GRISES=['#6d6e71','#a7a9ac','#8a8c8e','#d1d3d4','#bcbec0','#58595b'];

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

  /* el cuadro rojo: en un SVG es el rect rojo; en una imagen se busca por color */
  var cache={};
  function rojoImg(img){
    if(cache[img.src]) return cache[img.src];
    try{ var w=img.naturalWidth,h=img.naturalHeight, c=document.createElement('canvas'); c.width=w; c.height=h; var x=c.getContext('2d'); x.drawImage(img,0,0);
      var d=x.getImageData(0,0,w,h).data, x0=w,y0=h,x1=-1,y1=-1;
      for(var y=0;y<h;y++) for(var i=0;i<w;i++){ var p=(y*w+i)*4; if(d[p+3]>200&&d[p]>190&&d[p+1]<90&&d[p+2]<120){ if(i<x0)x0=i; if(i>x1)x1=i; if(y<y0)y0=y; if(y>y1)y1=y; } }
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
  function quitar(g){ g.muerto=true; g.host.remove(); if(g.capa) g.capa.remove(); g.flip.getAnimations().forEach(function(a){ a.cancel(); }); var i=vivos.indexOf(g); if(i>=0) vivos.splice(i,1); }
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
    return c;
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
    function listo(){ V.forEach(function(v){ v.body.style.clipPath='none'; v.wick.style.opacity=1; v.fl.style.transform='none'; }); }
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
  }

  /* ---------- navidad: el cuadro arma un arbolito de cuadros, se vuelve la estrella y regresa ---------- */
  function navidad(g){
    if(calm||!g.host.animate) return quitar(g);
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
        setTimeout(function(){ quitar(g); },300); },tw,s0);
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
    setTimeout(function(){ quitar(g); },6000);
  }

  /* ---------- reyes: el cuadro se vuelve la estrella y los tres reyes caminan hacia ella ---------- */
  function reyes(g){
    if(calm||!g.host.animate) return quitar(g);
    arrancar(g); g.sq.style.opacity=0;
    var c=cara(g,'¡Felices <em>Reyes</em>!'), fr=g.flip.getBoundingClientRect(), W=innerWidth, movil=W<700;
    var NS='http://www.w3.org/2000/svg';
    function sv(tag,at,parent){ var e=document.createElementNS(NS,tag); for(var q in at) e.setAttribute(q,at[q]); parent.appendChild(e); return e; }
    /* los reyes van claros u oscuros según el fondo por donde caminan */
    var sx0=Math.min(W-40,fr.right+Math.max(160,(W-fr.right)*.42)), mid=document.elementFromPoint((fr.right+sx0)/2,Math.max(14,fr.top+g.iy+g.ih/2));
    var capa=document.createElementNS(NS,'svg'); capa.setAttribute('class','nf-lienzo'+(mid&&oscuro(mid)?' nf-oscuro-pag':'')); capa.setAttribute('aria-hidden','true');
    capa.style.overflow='visible'; capa.setAttribute('viewBox','0 0 '+W+' '+innerHeight); document.body.appendChild(capa); g.capa=capa;
    var ox=fr.left+g.cx, oy=fr.top+g.cy, s=g.sw;
    var ST=movil?.85:1.1, sx=Math.min(W-40,fr.right+Math.max(160,(W-fr.right)*.42)), sy=Math.max(14,fr.top-24);
    var star=sv('g',{opacity:0,'class':'nf-rey'},capa);
    sv('path',{d:'M-3 1.2C-14 6.6-34 8.6-58 3C-36 5.4-16 3.4-4-1.4Z',fill:'currentColor'},star);
    sv('path',{d:'M0.00,-10.00L0.77,-1.85L3.68,-3.68L1.85,-0.77L10.00,0.00L1.85,0.77L3.68,3.68L0.77,1.85L0.00,10.00L-0.77,1.85L-3.68,3.68L-1.85,0.77L-10.00,0.00L-1.85,-0.77L-3.68,-3.68L-0.77,-1.85Z',fill:'currentColor'},star);
    var dot=sv('rect',{x:-s/2,y:-s/2,width:s,height:s,rx:1,fill:ROJO},capa);
    var CAMELLO='M14 36C16 28 24 24 30 23C34 16 46 14 50 22C53 27 57 30 61 31C66 32 70 36 72 34C75 31 76 24 79 19C81 16 85 15.5 88 17L91.5 19.6C92.2 21 91 22.4 88.6 22.4C86.6 22.4 85.4 23 84.6 25.4C82.6 32 79 40 72 44.6C67 47.6 62 47.6 58 46.4C48 48.4 36 48.2 28 46.6C20 45 14 42 14 36ZM20.1 44L23.9 44L22.4 61L19.95 78.6C21.4 79 21.4 80 20.4 80L17.6 80C17.2 80 17.4 79 18.05 78.6L19.8 61ZM26.1 44L29.9 44L31.15 61L31.45 78.6C32.9 79 32.9 80 31.9 80L29.1 80C28.7 80 28.9 79 29.55 78.6L28.55 61ZM58.1 44L61.9 44L63.15 61L63.45 78.6C64.9 79 64.9 80 63.9 80L61.1 80C60.7 80 60.9 79 61.55 78.6L60.55 61ZM64.1 44L67.9 44L69.65 61L70.45 78.6C71.9 79 71.9 80 70.9 80L68.1 80C67.7 80 67.9 79 68.55 78.6L67.05 61ZM14.6 34.6C11.4 38 10.4 42.6 11 46.6L12.2 46.6C12 42.8 13 39 15.6 36Z',
      JINETE='M44.6 9C46 7.6 50 7.6 51.6 9C53 12 53.6 16 54 20L56.4 30C57 35 54.6 38.4 51 39.2C46 40.2 41 39.6 38.4 37C37.6 33 39.6 28.6 41.4 25C42 19 42.8 13 44.6 9ZM51.8 13C54.6 14 57 15.6 58.6 17.4L57.8 19C56 18 53.8 17.2 52.2 16.8ZM41.4 25C37.6 28 33.6 33 32.6 38.4C36.4 39.4 40 39 42.4 37.4Z',
      SOMB=['M45 3 44.2-3.4 46.6-.8 48.1-5.2 49.6-.8 52-3.4 51.2 3Z','M44.8 4C44.2.4 46-2.4 48.2-2.4C50.6-2.4 52.2.4 51.6 4ZM47.7-2.4C47.2-5 48.6-7.4 50.6-8 49.4-6.2 49.1-4.4 49.2-2.4Z','M45.4 3.4 45-6.4 48.1-2.6 51.2-6.4 50.8 3.4Z'], K=[];
    for(var r=0;r<3;r++){ var gk=sv('g',{opacity:0,'class':'nf-rey'},capa);
      sv('path',{d:CAMELLO,fill:'currentColor'},gk);
      var jg=sv('g',{transform:'translate(48 34) scale(1.3) translate(-48 -34)'},gk);
      sv('path',{d:JINETE,fill:'currentColor'},jg); sv('circle',{cx:48.1,cy:5.4,r:3.1,fill:'currentColor'},jg); sv('path',{d:SOMB[r],fill:'currentColor'},jg);
      sv('rect',{x:57.6,y:13.4,width:4.2,height:4.2,fill:ROJO},jg); K.push(gk); }
    var x0=fr.right+(movil?6:14), y0=fr.top+g.iy+g.ih+8, s0=movil?.42:.55;
    voltear(g,c,3300,6300);
    var t0=performance.now();
    function frame(now){
      if(g.muerto) return;
      var t=now-t0;
      if(t<850){ var p=Math.max(0,(t-150)/700), e=ease(p), sc=p>.8?(p-.8)/.2:0, z=1+e*(Math.max(8,s)/s-1);
        dot.setAttribute('transform','translate('+(ox+(sx-ox)*e)+' '+(oy+(sy-oy)*e-Math.sin(Math.PI*e)*18)+') rotate('+(e*180)+') scale('+z+')');
        dot.setAttribute('opacity',1-sc); star.setAttribute('opacity',sc); star.setAttribute('transform','translate('+sx+' '+sy+') scale('+(sc*1.1*ST)+')'); }
      else if(t<6700){ star.setAttribute('opacity',1); dot.setAttribute('opacity',0); star.setAttribute('transform','translate('+sx+' '+sy+') scale('+((1+Math.sin(t/400)*.06)*ST)+')'); }
      else { var p2=Math.min(1,(t-6700)/800), e2=ease(p2), z2=1+(1-e2)*(Math.max(8,s)/s-1);
        star.setAttribute('transform','translate('+sx+' '+sy+') scale('+(Math.max(0,1-p2*4)*ST)+')'); dot.setAttribute('opacity',1);
        dot.setAttribute('transform','translate('+(sx+(ox-sx)*e2)+' '+(sy+(oy-sy)*e2-Math.sin(Math.PI*e2)*16)+') rotate('+(180-e2*180)+') scale('+z2+')');
        if(p2>=1){ quitar(g); return; } }
      K.forEach(function(gk,i){ var st=700+i*(movil?620:380), d=movil?2900:3400, p=(t-st)/d;
        if(p<0||p>1){ gk.setAttribute('opacity',0); return; }
        var e=1-Math.pow(1-p,1.6), x=x0+(sx-x0-10)*e, y=y0+(sy+22-y0)*e, sc=s0*(1-.86*e);
        var op=Math.min(1,p*6)*(p>.72?Math.max(0,1-(p-.72)/.28):1), bob=Math.abs(Math.sin(t/230+i))*3*sc, rock=Math.sin(t/230+i)*1.6;
        gk.setAttribute('opacity',op.toFixed(3));
        gk.setAttribute('transform','translate('+(x-50*sc).toFixed(2)+' '+(y-80*sc-bob).toFixed(2)+') scale('+sc.toFixed(3)+') rotate('+rock.toFixed(2)+' 50 80)'); });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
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
      if(!animar&&t!=='velitas') return;
      setTimeout(function(){
        var g=montar(o,logo); if(!g) return;
        if(animar&&!calm) marcar(o);
        g.animado=animar;
        if(t==='velitas') velitas(g,animar);
        else if(t==='navidad') navidad(g); else if(t==='fin') finDeAno(g); else reyes(g);
      }, animar?600:0);
    });
  }
  var tm=null; function programar(){ clearTimeout(tm); tm=setTimeout(revisar,250); }
  /* las velitas quietas se recolocan si cambia el tamaño de la ventana */
  addEventListener('resize',function(){ clearTimeout(tm); tm=setTimeout(function(){
    vivos.slice().forEach(function(g){ if(t==='velitas'){ var o=g.o, logo=g.logo; quitar(g); var n=montar(o,logo); if(n) velitas(n,false); } }); },300); });
  function go(){ revisar(); if(window.MutationObserver) new MutationObserver(programar).observe(document.body,{childList:true,subtree:true}); }
  if(document.readyState==='complete') go(); else addEventListener('load',go);
})();
