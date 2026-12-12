
/* ---------- modes ---------- */
function startFree(){
  S.mode='free'; S.quiz=null; S.view='top'; S.showMap=false;
  clearPeople(); buildScenery('free'); setCar(S.carKey);
  var f=car.fp;
  addPerson('g5s',0.0,f.z1+6.0,Math.PI);
  addPerson('g1',f.x0-2.0,f.z1+3.6,Math.PI);
  addPerson('bike',f.x1+2.3,f.z1+4.8,Math.PI/2*0+Math.PI);
  addPerson('g5c',0.1,f.z1+1.4,Math.PI);
  S.sel=null;
  setOrbit({theta:0.55,phi:60,dist:21,tx:0,tz:f.z1*0.45+1});
  setView('top'); evalAll(); refresh();
}
function startQuiz(i,keepScores){
  var Q=QUIZ[i];
  var old=(S.quiz&&keepScores)?S.quiz.scores:[];
  S.mode='quiz'; S.quiz={i:i,checked:false,done:false,scores:old}; S.view='top'; S.showMap=false;
  clearPeople(); buildScenery(Q.scenery); setCar(Q.car);
  Q.people.forEach(function(d){ addPerson(d.t,d.x,d.z,d.yaw,{locked:true,why:d.why,ok:d.ok}); });
  setOrbit({theta:Q.cam.theta,phi:Q.cam.phi,dist:Q.cam.dist,tx:0,tz:Q.cam.tz});
  S.sel=null; setView('top'); evalAll(); refresh();
}
function checkAnswer(){
  var q=S.quiz, good=0, miss=[];
  S.people.forEach(function(p){
    var blind=!p.vis.seen, ok=(p.picked===blind);
    if(ok) good++; else miss.push(LETTERS[p.li]+'（'+PT[p.type].name+'）は'+(blind?'死角（しかく）で見えていませんでした。':'運転手から見えていました。'));
  });
  q.scores[q.i]={good:good,n:S.people.length,miss:miss};
  q.checked=true; S.mapH='g1'; S.dirty=true;
  toast(good===S.people.length?'🎉 ぜんぶ せいかい！':good+' / '+S.people.length+' 人 せいかい');
}

/* ---------- input ---------- */
var raycaster=new T.Raycaster(), ground=new T.Plane(new T.Vector3(0,1,0),0), _gp=new T.Vector3();
function ray(cx,cy){
  var r=canvas.getBoundingClientRect();
  var cam=(S.view==='top')?topCam:drvCam; cam.updateMatrixWorld(true);
  raycaster.setFromCamera(new T.Vector2((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height*2-1)),cam);
}
function pickPerson(cx,cy){
  ray(cx,cy);
  var hits=raycaster.intersectObjects(S.people.map(function(p){return p.hit;}),false);
  if(!hits.length) return null;
  var id=hits[0].object.userData.pid; return personById(id);
}
var ptrs={}, gest=null;
function pcount(){ return Object.keys(ptrs).length; }
canvas.addEventListener('pointerdown',function(e){
  e.preventDefault(); try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  var n=pcount();
  if(n===1){
    var hit=pickPerson(e.clientX,e.clientY);
    gest={x0:e.clientX,y0:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,hit:hit,mode:null};
    if(S.view==='top'){
      if(hit&&S.mode==='free'&&!hit.locked){
        gest.mode='drag'; selectPerson(hit); ray(e.clientX,e.clientY);
        if(raycaster.ray.intersectPlane(ground,_gp)){ gest.ox=hit.group.position.x-_gp.x; gest.oz=hit.group.position.z-_gp.z; } else { gest.ox=0; gest.oz=0; }
        S.dirty=true;
      } else gest.mode='orbit';
    }
  } else if(n===2&&S.view==='top'){
    var k=Object.keys(ptrs), a=ptrs[k[0]], b=ptrs[k[1]];
    gest={mode:'pinch',d0:Math.hypot(a.x-b.x,a.y-b.y),dist0:orb.dist,moved:true,hit:null};
  }
});
canvas.addEventListener('pointermove',function(e){
  if(!ptrs[e.pointerId]) return;
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  if(!gest) return;
  if(gest.mode==='pinch'){
    var k=Object.keys(ptrs); if(k.length<2) return; var a=ptrs[k[0]], b=ptrs[k[1]];
    var d=Math.hypot(a.x-b.x,a.y-b.y); orb.dist=Math.max(4,Math.min(45,gest.dist0*gest.d0/Math.max(d,10))); applyOrbit(); return;
  }
  if(Math.hypot(e.clientX-gest.x0,e.clientY-gest.y0)>6) gest.moved=true;
  if(!gest.moved) return;
  if(gest.mode==='drag'&&gest.hit){
    ray(e.clientX,e.clientY);
    if(raycaster.ray.intersectPlane(ground,_gp)){
      var p=gest.hit; p.group.position.x=_gp.x+gest.ox; p.group.position.z=_gp.z+gest.oz; outsideCar(p); evalPerson(p); S.dirty=true;
    }
  } else if(gest.mode==='orbit'){
    orb.theta-=(e.clientX-gest.lx)*0.008; orb.phi=Math.max(0.35,Math.min(89*D2R,orb.phi+(e.clientY-gest.ly)*0.006)); applyOrbit();
  }
  gest.lx=e.clientX; gest.ly=e.clientY;
});
function endPtr(e){
  if(!ptrs[e.pointerId]) return;
  delete ptrs[e.pointerId];
  if(pcount()===0&&gest){
    if(!gest.moved&&gest.hit){
      var p=gest.hit;
      if(S.mode==='free'||(S.quiz&&S.quiz.checked)){ selectPerson(p); }
      else if(S.quiz&&!S.quiz.checked){ p.picked=!p.picked; }
      S.dirty=true;
    }
    gest=null;
  } else if(pcount()===1&&gest&&gest.mode==='pinch'){ gest=null; }
}
canvas.addEventListener('pointerup',endPtr); canvas.addEventListener('pointercancel',endPtr);
canvas.addEventListener('wheel',function(e){ if(S.view!=='top') return; e.preventDefault(); orb.dist=Math.max(4,Math.min(45,orb.dist*Math.exp(e.deltaY*0.001))); applyOrbit(); },{passive:false});
canvas.addEventListener('contextmenu',function(e){e.preventDefault();});

panel.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]'); if(!b) return;
  var act=b.getAttribute('data-act'), id=parseInt(b.getAttribute('data-id'),10), p=isNaN(id)?null:personById(id);
  if(act==='car'){ setCar(b.getAttribute('data-k')); }
  else if(act==='add'){ var np=addAtFree(b.getAttribute('data-t')); if(np){ selectPerson(np); evalAll(); } else toast('人は8人までだよ'); }
  else if(act==='sel'&&p){ selectPerson(p); }
  else if(act==='posture'&&S.sel){ changeType(S.sel,S.sel.type==='g5s'?'g5c':'g5s'); }
  else if(act==='rotl'&&S.sel){ S.sel.group.rotation.y+=Math.PI/4; evalPerson(S.sel); }
  else if(act==='rotr'&&S.sel){ S.sel.group.rotation.y-=Math.PI/4; evalPerson(S.sel); }
  else if(act==='del'&&S.sel){ removePerson(S.sel); }
  else if(act==='clear'){ clearPeople(); }
  else if(act==='pick'&&p&&S.quiz&&!S.quiz.checked){ p.picked=!p.picked; }
  else if(act==='pick'&&p){ selectPerson(p); }
  else if(act==='check'){ checkAnswer(); }
  else if(act==='gotoDrv'){ setView('driver'); }
  else if(act==='gotoMap'){ setView('top'); S.showMap=true; }
  else if(act==='next'){ if(S.quiz.i<QUIZ.length-1) startQuiz(S.quiz.i+1,true); else { S.quiz.done=true; S.people.forEach(function(p){p.ringOn=false;}); S.view='top'; S.showMap=false; S.dirty=true; } }
  else if(act==='restart'){ startQuiz(0,false); }
  else if(act==='toFree'){ startFree(); }
  S.dirty=true;
});
$('#tabFree').addEventListener('click',function(){ if(S.mode!=='free') startFree(); });
$('#tabQuiz').addEventListener('click',function(){ if(S.mode!=='quiz') startQuiz(0,false); });
$('#vTop').addEventListener('click',function(){ setView('top'); });
$('#vDrv').addEventListener('click',function(){ setView('driver'); });
$('#mapOn').addEventListener('change',function(e){ S.showMap=e.target.checked; S.dirty=true; });
$('#mapCtl').addEventListener('click',function(e){ var b=e.target.closest('[data-mh]'); if(!b) return; S.mapH=b.getAttribute('data-mh'); computeMap(); S.dirty=true; });
$('#strip').addEventListener('click',function(){});

/* ---------- resize & render ---------- */
function resize(){
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H) return;
  renderer.setSize(W,H,false);
  topCam.aspect=W/H; topCam.updateProjectionMatrix();
  drvCam.aspect=W/H;
  var vf=2*Math.atan(Math.tan(55*D2R)/(W/H))/D2R; drvCam.fov=Math.min(90,Math.max(40,vf)); drvCam.updateProjectionMatrix();
}
if(window.ResizeObserver) new ResizeObserver(resize).observe(stage); window.addEventListener('resize',resize);
var lastMapH=null, lastCar=null;
function setTopOnly(flag){
  S.people.forEach(function(p){ p.ring.visible=flag&&!!p.ringOn; p.sprite.visible=flag; });
  mapPlane.visible=flag&&S.showMap&&!(S.mode==='quiz'&&S.quiz&&!S.quiz.checked);
  if(car) car.driver.visible=flag;
}
function frame(t){
  requestAnimationFrame(frame);
  if(S.dirty) refresh();
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H||!car) return;
  var pulse=1+0.06*Math.sin(t*0.006);
  S.people.forEach(function(p){ p.ring.scale.setScalar(pulse); });
  renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setViewport(0,0,W,H);
  if(S.view==='top'){
    setTopOnly(true); renderer.clear(); renderer.render(scene,topCam);
  } else {
    setTopOnly(false);
    var fv=car.views.front; drvCam.position.copy(fv.pos); drvCam.quaternion.identity();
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
}
window.__dbg={ptv:ptVisible,renderer:renderer,rts:rts,qMat:qMat,S:S,QUIZ:QUIZ,startFree:startFree,startQuiz:startQuiz,setView:setView,setCar:setCar,addPerson:addPerson,evalAll:evalAll,getCar:function(){return car;},refresh:refresh,checkAnswer:checkAnswer,computeMap:computeMap};

/* ---------- boot ---------- */
setCar('kei');
resize(); applyOrbit();
startFree();
requestAnimationFrame(frame);
})();
