
/* ---------- phases ---------- */
function toSelect(){
  S.phase='select'; S.playing=false; S.t=0; S.cands=[]; S.answered=false;
  clearPeople(); applyTime(0); carOrbit(); setView('top');
}
function startDrive(){
  clearPeople();
  var s=stops();
  var plan=makePlan();
  plan.people.forEach(function(pl,i){ addPerson(pl.type,i,pl.ci,pl.tpl,pl.tpl.path(car.P,s)); });
  computeVisibility();
  S.cands=shuffle(S.people.map(function(p){ return {p:p,tpl:p.tpl,type:p.type,ci:p.ci,picked:false}; })
    .concat(plan.decoys.map(function(d){ return {p:null,tpl:d.tpl,type:d.type,ci:d.ci,picked:false}; })));
  S.phase='drive'; S.t=0; S.speed=1; S.playing=true; S.answered=false;
  applyTime(0); renderOverlays(); setView('driver');
}
function toQuiz(){
  S.phase='quiz'; S.playing=false; S.t=DRIVE_T; renderQuiz(); S.dirty=true;
}
function startReplay(){
  S.phase='replay'; S.t=0; S.speed=1; S.playing=true; S.showMap=true; S.mapH='g1';
  computeMap(); carOrbit(); setView('top');
  var hid=S.people.filter(function(p){return !p.seen;}).length;
  toast(hid?'死角に '+hid+'人 かくれていたよ！':'ぜんぶで '+S.people.length+'人 いたよ');
}
function seekTo(t,play){ S.t=Math.max(0,Math.min(DRIVE_T,t)); if(play!==undefined) S.playing=play; lastSample=-1; S.dirty=true; }

/* ---------- input (orbit the overhead camera) ---------- */
var ptrs={}, gest=null;
function pcount(){ return Object.keys(ptrs).length; }
canvas.addEventListener('pointerdown',function(e){
  if(S.view!=='top') return;
  e.preventDefault(); try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  var k=Object.keys(ptrs);
  if(k.length===1) gest={mode:'orbit',lx:e.clientX,ly:e.clientY};
  else if(k.length===2){ var a=ptrs[k[0]], b=ptrs[k[1]]; gest={mode:'pinch',d0:Math.hypot(a.x-b.x,a.y-b.y),dist0:orb.dist}; }
});
canvas.addEventListener('pointermove',function(e){
  if(!ptrs[e.pointerId]) return;
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  if(!gest) return;
  if(gest.mode==='pinch'){
    var k=Object.keys(ptrs); if(k.length<2) return; var a=ptrs[k[0]], b=ptrs[k[1]];
    orb.dist=Math.max(5,Math.min(50,gest.dist0*gest.d0/Math.max(Math.hypot(a.x-b.x,a.y-b.y),10))); applyOrbit(); return;
  }
  orb.theta-=(e.clientX-gest.lx)*0.008; orb.phi=Math.max(0.35,Math.min(89*D2R,orb.phi+(e.clientY-gest.ly)*0.006)); applyOrbit();
  gest.lx=e.clientX; gest.ly=e.clientY;
});
function endPtr(e){
  if(!ptrs[e.pointerId]) return;
  delete ptrs[e.pointerId];
  if(pcount()===0) gest=null; else if(gest&&gest.mode==='pinch') gest=null;
}
canvas.addEventListener('pointerup',endPtr); canvas.addEventListener('pointercancel',endPtr);
canvas.addEventListener('wheel',function(e){ if(S.view!=='top') return; e.preventDefault(); orb.dist=Math.max(5,Math.min(50,orb.dist*Math.exp(e.deltaY*0.001))); applyOrbit(); },{passive:false});
canvas.addEventListener('contextmenu',function(e){e.preventDefault();});

panel.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]'); if(!b) return;
  var act=b.getAttribute('data-act');
  if(act==='car'){ setCar(b.getAttribute('data-k')); applyTime(0); carOrbit(); }
  else if(act==='start'){ startDrive(); }
  else if(act==='seek'){
    var li=parseInt(b.getAttribute('data-li'),10), p=S.people.filter(function(q){return q.li===li;})[0];
    if(p){ seekTo(p.tClose-2,true); S.mapH=(p.type==='bike')?'g5s':p.type; computeMap(); if(S.view!=='top') setView('top'); }
  }
  else if(act==='again'){ startDrive(); }
  else if(act==='toSelect'){ toSelect(); }
  S.dirty=true;
});
$('#quizBox').addEventListener('click',function(e){
  var c=e.target.closest('[data-ci]');
  if(c){ var k=S.cands[parseInt(c.getAttribute('data-ci'),10)]; k.picked=!k.picked; renderQuiz(); return; }
  if(e.target.closest('[data-act="answer"]')){
    S.cands.forEach(function(k){ if(k.p) k.p.picked=k.picked; });
    S.answered=true; startReplay();
  }
});
$('#vTop').addEventListener('click',function(){ setView('top'); });
$('#vDrv').addEventListener('click',function(){ setView('driver'); });
$('#mapOn').addEventListener('change',function(e){ S.showMap=e.target.checked; S.dirty=true; });
$('#mapCtl').addEventListener('click',function(e){ var b=e.target.closest('[data-mh]'); if(!b) return; S.mapH=b.getAttribute('data-mh'); computeMap(); S.dirty=true; });
$('#rPlay').addEventListener('click',function(){ if(!S.playing&&S.t>=DRIVE_T-0.01) S.t=0; S.playing=!S.playing; S.dirty=true; });
$('#rSeek').addEventListener('input',function(e){ seekTo(e.target.value/1000*DRIVE_T,false); });
$('#rSpeed').addEventListener('click',function(){ S.speed=S.speed===1?2:(S.speed===2?0.5:1); S.dirty=true; });

/* ---------- resize & render ---------- */
function resize(){
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H) return;
  renderer.setSize(W,H,false);
  topCam.aspect=W/H; topCam.updateProjectionMatrix();
  drvCam.aspect=W/H;
  var vf=2*Math.atan(Math.tan(55*D2R)/(W/H))/D2R; drvCam.fov=Math.min(90,Math.max(40,vf)); drvCam.updateProjectionMatrix();
}
if(window.ResizeObserver) new ResizeObserver(resize).observe(stage); window.addEventListener('resize',resize);
var lastT=0, lastSample=-1;
function updateHud(){
  if(S.phase==='drive'){
    $('#driveProg').style.width=(S.t/DRIVE_T*100).toFixed(1)+'%';
    $('#spd').textContent=Math.round(Math.abs(carV(S.t))*3.6);
  }
  if(S.phase==='replay'){
    $('#rSeek').value=Math.round(S.t/DRIVE_T*1000);
    $('#rTime').textContent=fmtT(S.t)+' / '+fmtT(DRIVE_T);
    var si=Math.round(S.t/DT);
    if(si!==lastSample){ lastSample=si; renderOverlays(); }
  }
}
function placeDriverCam(){
  var fv=car.views.front, v=Math.abs(carV(S.t)), a=carA(S.t);
  drvCam.position.copy(fv.pos);
  if(v>0.3) drvCam.position.y+=Math.sin(S.t*13)*0.005*Math.min(1,v/8);
  drvCam.rotation.set(-0.03+Math.max(-0.035,Math.min(0.035,a*0.006)),0,Math.sin(S.t*0.7)*0.002*Math.min(1,v/8));
}
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(0.1,(now-(lastT||now))/1000); lastT=now;
  if(S.playing){
    S.t+=dt*S.speed;
    if(S.t>=DRIVE_T){ S.t=DRIVE_T; S.playing=false; if(S.phase==='drive') toQuiz(); S.dirty=true; }
  }
  if(S.phase==='select'&&!gest){ orb.theta+=dt*0.12; applyOrbit(); }
  if(S.dirty) refresh();
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H||!car) return;
  applyTime(S.t); updateHud();
  var top=S.view==='top', rep=S.phase==='replay';
  var pulse=1+0.06*Math.sin(now*0.006);
  S.people.forEach(function(p){
    p.ring.visible=top&&rep; p.sprite.visible=top&&rep;
    p.ring.material.color.setHex(sampleBits(p,S.t)?0x2e9e4d:0xd3302f); p.ring.scale.setScalar(pulse);
  });
  mapPlane.visible=top&&rep&&S.showMap;
  car.driver.visible=top;
  renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setViewport(0,0,W,H);
  if(top){ renderer.clear(); renderer.render(scene,topCam); return; }
  placeDriverCam();
  renderer.clear(); renderer.render(scene,drvCam);
  car.housings.forEach(function(h){h.visible=false;});
  var cr=canvas.getBoundingClientRect();
  ['left','room','right'].forEach(function(k){
    var v=car.views[k], mv=mirDom[k].querySelector('.mv').getBoundingClientRect();
    var w=Math.round(mv.width), h=Math.round(mv.height); if(w<8||h<8) return;
    var rt=getRT(k,Math.round(w*DPR),Math.round(h*DPR));
    mirCam.fov=v.vf; mirCam.aspect=v.tx/Math.tan(v.vf/2*D2R); mirCam.updateProjectionMatrix();
    mirCam.position.copy(v.pos); mirCam.quaternion.copy(v.q);
    renderer.setRenderTarget(rt); renderer.setScissorTest(false); renderer.clear(); renderer.render(scene,mirCam);
    qMat.map=rt.texture; qMat.needsUpdate=true;
    renderer.setRenderTarget(null);
    var x=Math.round(mv.left-cr.left), y=Math.round(cr.height-(mv.bottom-cr.top));
    renderer.setViewport(x,y,w,h); renderer.setScissor(x,y,w,h); renderer.setScissorTest(true);
    renderer.clear(); renderer.render(qScene,qCam);
    renderer.setScissorTest(false);
  });
  renderer.setViewport(0,0,W,H);
  car.housings.forEach(function(h){h.visible=true;});
}
window.__dbg={S:S,TPL:TPL,startDrive:startDrive,toQuiz:toQuiz,startReplay:startReplay,toSelect:toSelect,seekTo:seekTo,setView:setView,setCar:setCar,getCar:function(){return car;},carD:carD,stops:stops,computeMap:computeMap};

/* ---------- boot ---------- */
setCar('kei');
resize();
toSelect();
requestAnimationFrame(frame);
})();
