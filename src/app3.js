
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
function dotHTML(p){ return '<span class="dot" style="background:'+SHIRT_CSS[p.li]+'">'+LETTERS[p.li]+'</span>'; }
function fmtT(t){ return Math.floor(t)+'秒'; }
function selectPanel(){
  var h='<div class="card"><h3>① 車をえらぼう</h3><div class="row">';
  Object.keys(CARS).forEach(function(k){ var c=CARS[k]; h+='<button class="carbtn'+(k===S.carKey?' on':'')+'" data-act="car" data-k="'+k+'"><b>'+c.emoji+'</b>'+c.name.split('（')[0]+'</button>'; });
  h+='</div><p class="hint">'+CARS[S.carKey].note+'。ハンドルは右（日本の車）だよ。</p></div>';
  h+='<div class="card"><h3>② 運転席から 見てみよう</h3><p>車が出発すると、<b>運転手の目</b>で まわりが見えるよ。左右の<b>サイドミラー</b>と、上の<b>ルームミラー</b>も 見てね。</p>';
  h+='<p class="warn">👀 まわりに 人は何人いるかな？ よく見て 数えよう！</p><p class="hint">人の数と 場所は、毎回かわるよ。</p>';
  h+='<button class="go" data-act="start">🚗 出発！</button></div>';
  return h;
}
function replayPanel(){
  var n=S.people.length, seen=S.people.filter(function(p){return p.seen;}).length, ok=(S.answer===n);
  var h='<div class="card"><p class="qtitle">'+(ok?'⭕ せいかい！':'❌ ざんねん！')+'</p>';
  h+='<p class="big">こたえ：'+S.answer+'人　→　ほんとうは <span class="warn">'+n+'人</span></p>';
  h+='<p>運転席から見えた人：<b>'+seen+'人</b>　／　いちども見えなかった人：<b class="warn">'+(n-seen)+'人</b></p>';
  h+='<p class="hint">動画で、どこに人がいたか たしかめよう。'+(S.showMap?'地面の赤いところが 運転席から見えない 死角（しかく）だよ。':'')+'</p></div>';
  h+='<div class="card"><h3>いた人（タップすると その場面へ）</h3>';
  S.people.forEach(function(p){
    var st=p.seen?'<span class="st seen">見えた：'+viewNames(p.views).join('・')+'</span>':'<span class="st blind">⚠ 死角でいちども見えなかった</span>';
    h+='<button class="chip" data-act="seek" data-li="'+p.li+'">'+dotHTML(p)+'<span class="nm">'+PT[p.type].name+'<small>'+p.tpl.place+'</small></span>'+st;
    if(!p.seen) h+='<span class="why">'+p.tpl.blind+'</span>';
    h+='</button>';
  });
  h+='</div>';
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
  var key=S.phase+':'+S.carKey+':'+S.showMap; if(key===panelKey) return; panelKey=key;
  panel.innerHTML=(S.phase==='select')?selectPanel():(S.phase==='replay')?replayPanel():'';
  panel.scrollTop=0;
}
function renderQuiz(){
  var h='<div class="qcard"><p class="qtitle">❓ 人は 何人 いましたか？</p><p class="hint">運転席から見えた人を 思い出して えらんでね。</p><div class="nums">';
  for(var i=0;i<=10;i++) h+='<button data-n="'+i+'"'+(S.pending===i?' class="on"':'')+'>'+i+'</button>';
  h+='</div><button class="go" data-act="answer"'+(S.pending===null?' disabled':'')+'>こたえる！</button></div>';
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
