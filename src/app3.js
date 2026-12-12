
/* ---------- camera / orbit ---------- */
var topCam=new T.PerspectiveCamera(45,1,0.1,300);
var drvCam=new T.PerspectiveCamera(70,1.6,0.05,300);
var orb={theta:0.6,phi:58*D2R,dist:13,tx:0,ty:0.4,tz:0};
function applyOrbit(){
  var cp=Math.cos(orb.phi), sp=Math.sin(orb.phi);
  topCam.position.set(orb.tx+orb.dist*cp*Math.sin(orb.theta),orb.ty+orb.dist*sp,orb.tz+orb.dist*cp*Math.cos(orb.theta));
  topCam.lookAt(orb.tx,orb.ty,orb.tz);
}
function setOrbit(o){ orb.theta=o.theta;orb.phi=o.phi*D2R;orb.dist=o.dist;orb.tx=o.tx||0;orb.tz=o.tz||0; applyOrbit(); }
function carOrbit(){ var L=car.P.L; setOrbit({theta:0.55,phi:62,dist:12+L*1.9,tz:-0.5}); }

/* ---------- mirrors ---------- */
var mirDom={left:$('#mL'),room:$('#mM'),right:$('#mR')};
var rts={};
var qScene=new T.Scene(), qCam=new T.OrthographicCamera(-1,1,1,-1,0.1,2);
var qMat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.DoubleSide});
var qMesh=new T.Mesh(new T.PlaneGeometry(2,2),qMat); qMesh.position.z=-0.5; qMesh.scale.x=-1; qScene.add(qMesh);
var mirCam=new T.PerspectiveCamera(30,1,0.3,200);
function layoutMirrors(){
  if(!car) return;
  var vs=car.views;
  ['left','right','room'].forEach(function(k){
    var v=vs[k], el=mirDom[k];
    el.style.aspectRatio=(v.tx/Math.tan(v.vf/2*D2R)).toFixed(3);
    el.style.width=(k==='room')?'24%':car.P.mirW;
    el.style.minWidth=(k==='room')?'130px':(car.key==='truck'?'52px':'84px');
    el.style.maxWidth=(k==='room')?'320px':(car.key==='truck'?'110px':'190px');
  });
  mirDom.room.querySelector('.mblock').style.display=vs.room.disabled?'flex':'none';
}
function getRT(k,w,h){
  var r=rts[k];
  if(!r||r.w!==w||r.h!==h){ if(r) r.rt.dispose(); r={rt:new T.WebGLRenderTarget(w,h,{samples:4}),w:w,h:h}; rts[k]=r; }
  return r.rt;
}

/* ---------- UI ---------- */
var stage=$('#stage'), panel=$('#panel'), app=$('#app');
function dotHTML(p){ return '<span class="dot" style="background:'+SHIRT_CSS[p.ci]+';color:'+inkOn(SHIRT_CSS[p.ci])+'">'+LETTERS[p.li]+'</span>'; }
var thumbR=null, thumbScene=null, thumbCam=null, thumbCache={};
function thumbURL(type,ci){
  var key=type+':'+ci; if(thumbCache[key]) return thumbCache[key];
  if(!thumbR){
    thumbR=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true}); thumbR.setSize(200,220,false);
    thumbScene=new T.Scene(); thumbScene.add(new T.HemisphereLight(0xffffff,0x8d97a3,1.1));
    var sl=new T.DirectionalLight(0xffffff,0.8); sl.position.set(3,5,4); thumbScene.add(sl);
    thumbCam=new T.PerspectiveCamera(30,200/220,0.1,50);
  }
  var m=buildModel(type,SHIRTS[ci]); m.rotation.y=type==='bike'?-0.9:0.5; thumbScene.add(m);
  var big=type==='bike', cy=type==='g5c'?0.45:(type==='g1'?0.62:0.75);
  thumbCam.position.set(0,cy+0.35,big?3.9:(type==='g5c'?2.1:(type==='g1'?2.3:2.7))); thumbCam.lookAt(0,cy,0);
  thumbR.setClearColor(0xe8f1fb,1); thumbR.render(thumbScene,thumbCam);
  thumbCache[key]=thumbR.domElement.toDataURL('image/png');
  thumbScene.remove(m);
  return thumbCache[key];
}
function candName(c){ return SHIRT_NAME[c.ci]+'服の'+PT[c.type].short; }
function fmtT(t){ return Math.floor(t)+'秒'; }
function selectPanel(){
  var h='<div class="card"><h3>① 車をえらぼう</h3><div class="row">';
  Object.keys(CARS).forEach(function(k){ var c=CARS[k]; h+='<button class="carbtn'+(k===S.carKey?' on':'')+'" data-act="car" data-k="'+k+'"><b>'+c.emoji+'</b>'+c.name.split('（')[0]+'</button>'; });
  h+='</div><p class="hint">'+CARS[S.carKey].note+'。ハンドルは右（日本の車）だよ。</p></div>';
  h+='<div class="card"><h3>② 運転席から 見てみよう</h3><p>車が出発すると、<b>運転手の目</b>で まわりが見えるよ。左右の<b>サイドミラー</b>と、上の<b>ルームミラー</b>も 見てね。</p>';
  h+='<p class="warn">👀 どんな人が どこにいたか、服の色と場所を よく見て おぼえよう！</p><p class="hint">あとで「見えた人」を えらぶよ。人の数と 場所は、毎回かわるよ。</p>';
  h+='<button class="go" data-act="start">🚗 出発！</button></div>';
  return h;
}
function replayPanel(){
  var seen=S.people.filter(function(p){return p.seen;}), blind=S.people.filter(function(p){return !p.seen;});
  var found=seen.filter(function(p){return p.picked;}).length;
  var wrong=S.cands.filter(function(c){return !c.p&&c.picked;});
  var perfect=found===seen.length&&!wrong.length;
  var h='<div class="card"><p class="qtitle">'+(perfect?'⭕ かんぺき！':'こたえあわせ')+'</p>';
  h+='<p class="big">見えた人 '+seen.length+'人のうち、<b>'+found+'人</b> えらべたよ。</p>';
  if(wrong.length) h+='<p>いなかった人を <b class="warn">'+wrong.length+'人</b> えらんだよ。</p>';
  h+='<p>でも ほんとうは、<b class="warn">死角に '+blind.length+'人</b> かくれていたよ！ ぜんぶで '+S.people.length+'人 いたんだ。</p>';
  h+='<p class="hint">動画で、どこに人がいたか たしかめよう。'+(S.showMap?'地面の赤いところが 運転席から見えない 死角（しかく）だよ。':'')+'</p></div>';
  h+='<div class="card"><h3>いた人（タップすると その場面へ）</h3>';
  S.people.forEach(function(p){
    var st=p.seen?'<span class="st seen">見えた：'+viewNames(p.views).join('・')+'</span>':'<span class="st blind">⚠ 死角でいちども見えなかった</span>';
    var you=p.seen?(p.picked?'<span class="st pick ok">⭕ えらべた</span>':'<span class="st none">見のがした</span>'):(p.picked?'<span class="st none">えらんだけど 見えないはず</span>':'');
    h+='<button class="chip" data-act="seek" data-li="'+p.li+'">'+dotHTML(p)+'<span class="nm">'+candName(p)+'<small>'+p.tpl.place+'</small></span>'+st+you;
    if(!p.seen) h+='<span class="why">'+p.tpl.blind+'</span>';
    h+='</button>';
  });
  h+='</div>';
  if(wrong.length){
    h+='<div class="card"><h3>❌ この人たちは いなかったよ</h3>';
    wrong.forEach(function(c){ h+='<div class="chip ghost"><img src="'+thumbURL(c.type,c.ci)+'" alt=""><span class="nm">'+candName(c)+'<small>'+c.tpl.card+'</small></span></div>'; });
    h+='</div>';
  }
  h+='<div class="card"><h3>✨ おぼえておこう</h3><ul class="sum">';
  h+='<li>車の<b>すぐ前・すぐよこ・すぐ後ろ</b>は、運転手から見えないことが多いよ。</li>';
  h+='<li><b>しゃがんだ子</b>や<b>背の低い子</b>は とくに かくれやすい。</li>';
  h+='<li><b>大きくて高い車</b>ほど、死角（しかく）も大きいよ。</li>';
  h+='<li>車の近くを通るときは、止まって、<b>運転手と目を合わせてから</b>動こう。</li></ul></div>';
  h+='<div class="card"><div class="row"><button class="on" data-act="again">🔄 同じ車で もういちど</button><button data-act="toSelect">🚗 車をえらびなおす</button></div></div>';
  return h;
}
var panelKey='';
function renderPanel(){
  var key=S.phase+':'+S.carKey+':'+S.showMap+':'+S.answered; if(key===panelKey) return; panelKey=key;
  panel.innerHTML=(S.phase==='select')?selectPanel():(S.phase==='replay')?replayPanel():'';
  panel.scrollTop=0;
}
function renderQuiz(){
  var n=S.cands.filter(function(c){return c.picked;}).length;
  var h='<div class="qcard"><p class="qtitle">👀 運転席から 見えた人は だれ？</p><p class="hint">見えた人を ぜんぶ タップしてね（いなかった人も まざっているよ）。</p><div class="cands">';
  S.cands.forEach(function(c,i){
    h+='<button class="cand'+(c.picked?' on':'')+'" data-ci="'+i+'"><img src="'+thumbURL(c.type,c.ci)+'" alt=""><b>'+candName(c)+'</b><small>'+c.tpl.card+'</small></button>';
  });
  h+='</div><button class="go" data-act="answer">こたえる！（'+n+'人 えらんだ）</button></div>';
  $('#quizBox').innerHTML=h;
}
function renderOverlays(){
  if(!car) return;
  var live=S.phase==='replay';
  ['left','room','right'].forEach(function(k){
    var box=mirDom[k].querySelector('.mdots'), h='';
    if(live) S.people.forEach(function(p){ if(sampleBits(p,S.t)&VIEW_BIT[k]) h+=dotHTML(p); });
    box.innerHTML=h;
  });
}
function syncVisuals(){
  app.className='ph-'+S.phase+' v-'+S.view;
  $$('#steps li').forEach(function(li){ li.classList.toggle('on',li.getAttribute('data-ph')===S.phase); });
  $('#mapOn').checked=S.showMap;
  $$('#mapCtl button').forEach(function(b){ b.classList.toggle('on',b.getAttribute('data-mh')===S.mapH); });
  $('#vTop').classList.toggle('on',S.view==='top'); $('#vDrv').classList.toggle('on',S.view==='driver');
  $('#legend').style.display=(S.phase==='replay'&&S.view==='top'&&S.showMap)?'block':'none';
  $('#rPlay').textContent=S.playing?'⏸':'▶';
  $('#rSpeed').textContent=S.speed+'倍';
  S.people.forEach(function(p){
    var mk=(S.phase==='replay')?(p.seen?'ok':'ng'):null;
    if(p.mark!==mk) setSprite(p,mk);
  });
}
function refresh(){ syncVisuals(); renderPanel(); S.dirty=false; }
function setView(v){ S.view=v; if(v==='driver') layoutMirrors(); S.dirty=true; resize(); }
function toast(msg){ var t=document.createElement('div'); t.className='toast'; t.textContent=msg; stage.appendChild(t); setTimeout(function(){ if(t.parentNode) t.parentNode.removeChild(t); },1500); }
