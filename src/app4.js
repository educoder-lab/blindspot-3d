
/* ---------- phases ---------- */
function toCar(key){
  S.phase='car';
  setCar(key||nextCar()||S.carKey);
  paintTiles(); S.dirty=true;
}
function startPick(keep){
  if(!keep){ G.tiles.forEach(function(t){ t.sel=false; }); setProbeTile(startTile(),true); }
  S.phase='pick'; paintTiles(); S.dirty=true;
  if(!keep&&!S.hinted){ S.hinted=true; toast('オレンジの 子を ドラッグしてみよう！'); }
}
function reveal(){
  S.results[S.carKey]=scoreStage();
  S.phase='reveal'; S.showResult=true; paintTiles(); S.dirty=true;
}
function toSummary(){ S.phase='summary'; S.dirty=true; }

/* ---------- input on the top-down pane: drag the child, tap/swipe tiles ---------- */
var gest=null;
function panePoint(e){ var r=topPane.getBoundingClientRect(); return topToWorld(e.clientX-r.left,e.clientY-r.top); }
function nearProbe(p){ return Math.hypot(p.x-probe.g.position.x,p.z-probe.g.position.z)<0.62; }
topPane.addEventListener('pointerdown',function(e){
  if(gest||(S.phase!=='pick'&&S.phase!=='reveal')) return;
  e.preventDefault(); try{topPane.setPointerCapture(e.pointerId);}catch(_){}
  var p=panePoint(e);
  if(nearProbe(p)){ gest={id:e.pointerId,mode:'drag'}; topPane.style.cursor='grabbing'; return; }
  if(S.phase!=='pick') return;
  var t=tileAt(p.x,p.z); if(!t||t.under) return;
  gest={id:e.pointerId,mode:'paint',val:!t.sel};
  setSel(t,gest.val); updateCount();
});
topPane.addEventListener('pointermove',function(e){
  if(!gest){ if(S.phase==='pick'||S.phase==='reveal') topPane.style.cursor=nearProbe(panePoint(e))?'grab':(S.phase==='pick'?'pointer':'default'); return; }
  if(e.pointerId!==gest.id) return;
  var p=panePoint(e);
  if(gest.mode==='drag') setProbeTile(nearestTile(p.x,p.z));
  else { var t=tileAt(p.x,p.z); if(t&&!t.under){ setSel(t,gest.val); updateCount(); } }
});
function endPtr(e){ if(gest&&e.pointerId===gest.id){ gest=null; topPane.style.cursor=''; } }
topPane.addEventListener('pointerup',endPtr); topPane.addEventListener('pointercancel',endPtr);
topPane.addEventListener('contextmenu',function(e){ e.preventDefault(); });

document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]'); if(!b) return;
  var act=b.getAttribute('data-act');
  if(act==='car'){ setCar(b.getAttribute('data-k')); paintTiles(); }
  else if(act==='start') startPick(false);
  else if(act==='clear'){ G.tiles.forEach(function(t){ setSel(t,false); }); updateCount(); }
  else if(act==='answer') reveal();
  else if(act==='retry'){ startPick(true); }
  else if(act==='hideResult') S.showResult=false;
  else if(act==='showResult') S.showResult=true;
  else if(act==='next'){ if(nextCar()) toCar(nextCar()); else toSummary(); }
  else if(act==='toCar') toCar(S.carKey);
  else if(act==='again'){ S.results={}; toCar('kei'); }
  S.dirty=true;
});

/* ---------- resize & render ---------- */
function resize(){
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H) return;
  renderer.setSize(W,H,false); S.redraw=true;
}
if(window.ResizeObserver) new ResizeObserver(resize).observe(stage); window.addEventListener('resize',resize);
var lastT=0, CLEAR=new T.Color(0x2a3138);
function paneRect(el,cr){
  var r=el.getBoundingClientRect();
  return {x:Math.round(r.left-cr.left),y:Math.round(cr.height-(r.bottom-cr.top)),w:Math.round(r.width),h:Math.round(r.height)};
}
function drawTo(rc){ renderer.setViewport(rc.x,rc.y,rc.w,rc.h); renderer.setScissor(rc.x,rc.y,rc.w,rc.h); renderer.setScissorTest(true); }
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(0.1,(now-(lastT||now))/1000); lastT=now;
  if(S.dirty) refresh();
  if(stepProbe(dt)) S.redraw=true;
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H||!car||!S.redraw) return;
  S.redraw=false;
  var cr=canvas.getBoundingClientRect();
  renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setViewport(0,0,W,H);
  renderer.setClearColor(CLEAR); renderer.clear();

  var tr=paneRect(topPane,cr);
  if(tr.w>8&&tr.h>8){
    fitTop(tr.w,tr.h);
    topOnly.visible=true; mapPlane.visible=S.phase==='reveal'; car.driver.visible=true;
    drawTo(tr); renderer.setClearColor(0x8a9098); renderer.clear(); renderer.render(scene,topCam);
  }
  topOnly.visible=false; car.driver.visible=false;

  var fr=paneRect(fvBox,cr);
  if(fr.w>8&&fr.h>8&&!(S.phase==='reveal'&&S.showResult)){
    placeDriverCam(fr.w,fr.h);
    drawTo(fr); renderer.setClearColor(0xbfe3ff); renderer.clear(); renderer.render(scene,drvCam);
    car.housings.forEach(function(h){h.visible=false;});
    ['left','room','right'].forEach(function(k){
      var v=car.views[k], mr=paneRect(mirDom[k].querySelector('.mv'),cr);
      if(mr.w<8||mr.h<8) return;
      var rt=getRT(k,Math.round(mr.w*DPR),Math.round(mr.h*DPR));
      mirCam.fov=v.vf; mirCam.aspect=v.tx/Math.tan(v.vf/2*D2R); mirCam.updateProjectionMatrix();
      mirCam.position.copy(v.pos); mirCam.quaternion.copy(v.q);
      renderer.setRenderTarget(rt); renderer.setScissorTest(false); renderer.setClearColor(0xbfe3ff); renderer.clear(); renderer.render(scene,mirCam);
      qMat.map=rt.texture; qMat.needsUpdate=true;
      renderer.setRenderTarget(null); drawTo(mr); renderer.clear(); renderer.render(qScene,qCam);
    });
    car.housings.forEach(function(h){h.visible=true;});
  }
  renderer.setScissorTest(false); renderer.setViewport(0,0,W,H);
  topOnly.visible=true;
}
window.__dbg={S:S,getG:function(){return G;},getCar:function(){return car;},probe:probe,setCar:setCar,toCar:toCar,startPick:startPick,reveal:reveal,toSummary:toSummary,
  setProbeTile:setProbeTile,tileAt:tileAt,setSel:setSel,scoreStage:scoreStage,topToWorld:topToWorld,topFit:function(){return topFit;}};

/* ---------- boot ---------- */
setCar('kei');
resize();
toCar('kei');
requestAnimationFrame(frame);
})();
