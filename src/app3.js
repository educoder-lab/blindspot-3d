
/* ---------- cameras ---------- */
var topCam=new T.OrthographicCamera(-1,1,1,-1,1,80);
topCam.up.set(0,0,-1);
var topFit={cx:0,cz:0,s:1,w:0,h:0};
function fitTop(w,h){
  var pad=0.35, s=Math.min(w/(G.w+2*pad),h/(G.h+2*pad));
  var cx=G.x0+G.w/2, cz=G.z0+G.h/2;
  if(topFit.w===w&&topFit.h===h&&topFit.s===s&&topFit.cx===cx&&topFit.cz===cz) return;
  topFit={cx:cx,cz:cz,s:s,w:w,h:h};
  topCam.left=-w/s/2; topCam.right=w/s/2; topCam.top=h/s/2; topCam.bottom=-h/s/2;
  topCam.position.set(cx,40,cz); topCam.lookAt(cx,0,cz); topCam.updateProjectionMatrix();
}
/* pane pixel -> ground point (screen up is -z, screen right is +x) */
function topToWorld(px,py){ return {x:topFit.cx+(px-topFit.w/2)/topFit.s, z:topFit.cz+(py-topFit.h/2)/topFit.s}; }
var drvCam=new T.PerspectiveCamera(70,1.6,0.05,300);
function placeDriverCam(w,h){
  var a=w/h;
  drvCam.aspect=a;
  drvCam.fov=Math.min(115,2*Math.atan(Math.tan(55*D2R)/a)/D2R);
  drvCam.updateProjectionMatrix();
  drvCam.position.copy(car.views.front.pos); drvCam.rotation.set(-0.03,0,0);
}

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
    el.style.width=(k==='room')?'40%':car.P.mirW;
  });
  mirDom.room.querySelector('.mblock').style.display=vs.room.disabled?'flex':'none';
}
function getRT(k,w,h){
  var r=rts[k];
  if(!r||r.w!==w||r.h!==h){ if(r) r.rt.dispose(); r={rt:new T.WebGLRenderTarget(w,h,{samples:4}),w:w,h:h}; rts[k]=r; }
  return r.rt;
}

/* ---------- tile & marker textures ---------- */
function canvasTex(size,draw){
  var c=document.createElement('canvas'); c.width=c.height=size; draw(c.getContext('2d'),size);
  var t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t;
}
function cross(x,s,color,lw){
  x.lineCap='round';
  [['#fff',lw+10],[color,lw]].forEach(function(st){
    x.strokeStyle=st[0]; x.lineWidth=st[1]; x.beginPath();
    x.moveTo(64-s,64-s); x.lineTo(64+s,64+s); x.moveTo(64+s,64-s); x.lineTo(64-s,64+s); x.stroke();
  });
}
var TILE_DRAW={
  none:function(x){ x.fillStyle='rgba(255,255,255,0.16)'; x.fillRect(0,0,128,128); x.strokeStyle='rgba(255,255,255,0.9)'; x.lineWidth=5; x.strokeRect(4,4,120,120); },
  sel:function(x){
    x.fillStyle='rgba(21,101,192,0.78)'; x.fillRect(0,0,128,128); x.strokeStyle='#fff'; x.lineWidth=6; x.strokeRect(4,4,120,120);
    x.fillStyle='#fff'; x.beginPath(); x.ellipse(64,50,34,19,0,0,7); x.fill();
    x.fillStyle='#0d47a1'; x.beginPath(); x.arc(64,50,12,0,7); x.fill();
    x.fillStyle='#fff'; x.font='bold 27px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('見える',64,97);
  },
  ok:function(x){
    x.strokeStyle='rgba(255,255,255,0.9)'; x.lineWidth=4; x.strokeRect(4,4,120,120);
    x.lineWidth=20; x.strokeStyle='#fff'; x.beginPath(); x.arc(64,64,30,0,7); x.stroke();
    x.lineWidth=11; x.strokeStyle='#1b8a3a'; x.beginPath(); x.arc(64,64,30,0,7); x.stroke();
  },
  danger:function(x){
    x.fillStyle='rgba(183,28,28,0.45)'; x.fillRect(0,0,128,128); x.strokeStyle='#b71c1c'; x.lineWidth=12; x.strokeRect(6,6,116,116);
    cross(x,30,'#c62828',13);
  },
  miss:function(x){
    x.strokeStyle='#ef6c00'; x.lineWidth=8; x.setLineDash([14,9]); x.strokeRect(6,6,116,116); x.setLineDash([]);
    cross(x,22,'#ef6c00',10);
  },
  near:function(x){
    x.fillStyle='rgba(255,193,7,0.35)'; x.fillRect(0,0,128,128); x.strokeStyle='#f9a825'; x.lineWidth=8; x.strokeRect(6,6,116,116);
    x.fillStyle='#f57f17'; x.font='bold 48px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('△',64,68);
  },
  truthClear:function(x){
    x.fillStyle='rgba(33,150,243,0.72)'; x.fillRect(0,0,128,128); x.strokeStyle='#fff'; x.lineWidth=5; x.strokeRect(4,4,120,120);
    x.fillStyle='#fff'; x.font='bold 17px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('よく見える',64,64);
  },
  truthPartial:function(x){
    x.fillStyle='rgba(255,193,7,0.7)'; x.fillRect(0,0,128,128); x.strokeStyle='#fff'; x.lineWidth=5; x.strokeRect(4,4,120,120);
    x.fillStyle='#4a3000'; x.font='bold 15px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('頭/胴かくれ',64,64);
  },
  truthBlind:function(x){
    x.fillStyle='rgba(244,67,54,0.78)'; x.fillRect(0,0,128,128); x.strokeStyle='#fff'; x.lineWidth=5; x.strokeRect(4,4,120,120);
    x.fillStyle='#fff'; x.font='bold 17px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('見えない',64,64);
  }
};
var TILE_MAT={};
Object.keys(TILE_DRAW).forEach(function(k){
  TILE_MAT[k]=new T.MeshBasicMaterial({map:canvasTex(128,TILE_DRAW[k]),transparent:true,depthWrite:false,fog:false});
});
tileHi=new T.Mesh(new T.PlaneGeometry(TILE,TILE),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,fog:false,map:canvasTex(128,function(x){
  x.strokeStyle='#ffd600'; x.lineWidth=12; x.strokeRect(6,6,116,116);
})}));
tileHi.rotation.x=-Math.PI/2; tileHi.renderOrder=7; topOnly.add(tileHi);
probeMark=new T.Mesh(new T.PlaneGeometry(1.0,1.0),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,fog:false,map:canvasTex(128,function(x){
  x.fillStyle='rgba(0,0,0,0.25)'; x.beginPath(); x.arc(66,68,56,0,7); x.fill();
  x.fillStyle='#ff6d2e'; x.beginPath(); x.arc(64,64,54,0,7); x.fill();
  x.lineWidth=8; x.strokeStyle='#fff'; x.stroke();
  x.fillStyle='#fff'; x.beginPath(); x.arc(64,40,15,0,7); x.fill();
  x.beginPath(); x.moveTo(40,98); x.quadraticCurveTo(40,60,64,60); x.quadraticCurveTo(88,60,88,98); x.closePath(); x.fill();
})}));
probeMark.rotation.x=-Math.PI/2; probeMark.renderOrder=8; topOnly.add(probeMark);

/* ---------- UI ---------- */
var stage=$('#stage'), app=$('#app'), bar=$('#bar'), sheet=$('#sheet'), resultBox=$('#result');
var topPane=$('#topPane'), fvBox=$('#fv');
function shortName(k){ return CARS[k].name.split('（')[0]; }
function nextCar(){ for(var i=0;i<CAR_ORDER.length;i++) if(!S.results[CAR_ORDER[i]]) return CAR_ORDER[i]; return null; }
function pct(s){ return Math.round(s.ok/s.n*100); }
function tierLabel(t){ return TIER[t]||t; }
function gradeMark(g){ return g==='exact'?'○':(g==='near'?'△':(g==='danger'?'✕':'◇')); }
function answerMark(g){
  if(g==='exact') return '<span class="ans ok">答え○</span>';
  if(g==='near') return '<span class="ans near">答え△</span>';
  if(g==='danger') return '<span class="ans bad">答え✕</span>';
  return '<span class="ans miss">答え◇</span>';
}
function carSheet(){
  var h='<div class="sheetCard"><h2>① 車をえらぼう</h2><div class="cars">';
  CAR_ORDER.forEach(function(k){
    var c=CARS[k], r=S.results[k];
    h+='<button class="carbtn'+(k===S.carKey?' on':'')+'" data-act="car" data-k="'+k+'"><b>'+c.emoji+'</b>'+shortName(k)
      +'<small>'+(r?'✓ '+r.ok+'/'+r.n+' ぴったり':'まだ')+'</small></button>';
  });
  h+='</div><p class="hint">'+CARS[S.carKey].note+'。ハンドルは右（日本の車）だよ。</p>';
  h+='<div class="how"><h3>あそびかた</h3><ol>'
    +'<li>🔬 <b>死角実験室</b>で 人を 自由に 動かして ためす。</li>'
    +'<li>📝 クイズは <b>9問</b>（近く・中くらい・遠くから ランダム）。運転席には 人はうつらず答える。</li>'
    +'<li>「<b>よく見える</b>」「<b>頭または胴が隠れて見える</b>」「<b>見えない</b>」の どれかを えらぶ。</li>'
    +'<li>✅ 答え合わせでは <b>マップ＝本当の見え方</b>、リストの ○△✕＝<b>答えの正しさ</b>。</li></ol></div>';
  h+='<div class="row"><button class="go" data-act="start">'+CARS[S.carKey].emoji+' '+shortName(S.carKey)+'で クイズ！</button>'
    +'<button data-act="lab">🔬 死角実験室</button></div></div>';
  return h;
}
function summarySheet(){
  var done=CAR_ORDER.filter(function(k){ return S.results[k]; });
  var maxA=Math.max.apply(null,done.map(function(k){ return S.results[k].area; }).concat([1]));
  var h='<div class="sheetCard"><h2>④ まとめ</h2><table class="sumtab"><tr><th></th><th>正解</th><th>見えない タイル</th></tr>';
  CAR_ORDER.forEach(function(k){
    var r=S.results[k];
    h+='<tr><td class="cn">'+CARS[k].emoji+' '+shortName(k)+'</td>';
    if(!r){ h+='<td colspan="2" class="hint">まだ やっていないよ</td></tr>'; return; }
    h+='<td><div class="hbar"><i class="okb" style="width:'+pct(r)+'%"></i></div><small>'+r.n+'か所中 '+r.ok+'か所 ぴったり（'+pct(r)+'%）'+(r.danger?' ／ <b class="warn">あぶない '+r.danger+'</b>':'')+(r.near?' ／ △近い '+r.near:'')+'</small></td>';
    h+='<td><div class="hbar"><i class="blb" style="width:'+Math.round(r.area/maxA*100)+'%"></i></div><small>'+r.blind+'枚（約'+Math.round(r.area)+'m²）</small></td></tr>';
  });
  h+='</table><div class="how"><h3>✨ おぼえておこう</h3><ul class="sum">'
    +'<li>車の <b>すぐ前・すぐよこ・すぐ後ろ</b>は、運転手から 見えない。</li>'
    +'<li><b>大きくて 高い車</b>ほど、見えない所（死角）が 広い。</li>'
    +'<li><b>自分から 車が見えていても</b>、運転手からは 見えていない ことがある。</li>'
    +'<li>車の近くでは、<b>はなれる・止まる・運転手と目を合わせる</b>。</li></ul></div>';
  h+='<div class="row"><button class="go" data-act="again">🔄 さいしょから もういちど</button><button data-act="toCar">🚗 車をえらんで やりなおす</button></div></div>';
  return h;
}
function resultHTML(){
  var r=S.results[S.carKey];
  var h='<button class="rclose" data-act="hideResult">運転席を見る ▼</button>';
  h+='<p class="qtitle">'+CARS[S.carKey].emoji+' '+shortName(S.carKey)+'の けっか</p>';
  h+='<p class="big">'+r.n+'か所中 <b>'+r.ok+'か所</b> ぴったり！'+(r.ok===r.n?' 🎉 かんぺき！':'')+'</p>';
  if(r.danger) h+='<p class="rline danger"><span class="k kd">✕</span><span>見えないのに「見える」と 思った 所：<b>'+r.danger+'か所</b><br><small>いちばん あぶない まちがいだよ。</small></span></p>';
  else h+='<p class="rline good"><span class="k ko">○</span><span>見えない所を「見える」と まちがえなかったね。</span></p>';
  if(r.near) h+='<p class="rline"><span class="k kn">△</span><span>ちかい！（よく見える ⇔ 頭/胴が隠れて）：<b>'+r.near+'か所</b></span></p>';
  if(r.miss) h+='<p class="rline"><span class="k km">◯</span><span>見えていたのに「見えない」と えらんだ：<b>'+r.miss+'か所</b></span></p>';
  h+='<p class="rline"><span class="k kb"></span><span>この車で 死角の タイル：<b>'+r.blind+'枚</b>（約'+Math.round(r.area)+'m²）</span></p>';
  h+='<ul class="chklist">';
  r.rows.forEach(function(row){
    h+='<li class="'+row.grade+'">'+answerMark(row.grade)+' <b>'+row.num+'.</b> '+row.label
      +'<br><small>あなた：'+tierLabel(row.user)+' ／ ここは本当は：'+tierLabel(row.truth)+'</small></li>';
  });
  h+='</ul>';
  h+='<p class="hint"><b>出題タイル</b>の色＝その場所の本当の見え方。○△✕◇＝あなたの答えが合ったか（見えない所に ○ がついても「安全」とは限りません）。</p>';
  h+='<div class="legend"><span><i style="background:rgba(33,150,243,.75)"></i>よく見える</span><span><i style="background:rgba(255,193,7,.85)"></i>頭/胴かくれ</span><span><i style="background:rgba(244,67,54,.8)"></i>見えない</span></div>';
  h+='<p class="hint">背景マップ：青＝フロント、緑＝ミラー、黄＝ルーム、赤＝死角全体。</p>';
  return h;
}
function barHTML(){
  if(S.phase==='check'){
    var ch=currentCheck(), n=S.checks.length, i=S.checkI+1;
    var msg=ch?('<b>'+n+'か所中 '+i+'か所目</b>　'+ch.label+'<br>運転席には <b>人はうつりません</b>。さきの場所を 思い出して答えてね。'):'';
    return '<div class="msg">'+msg+'</div>'
      +'<div class="choices">'
      +'<button type="button" class="choice c-clear" data-tier="clear">よく見える</button>'
      +'<button type="button" class="choice c-part" data-tier="partial">頭または胴が隠れて見える</button>'
      +'<button type="button" class="choice c-blind" data-tier="blind">見えない</button>'
      +'</div><button data-act="toCar">🚗 車</button>';
  }
  if(S.phase==='lab'){
    return '<div class="msg">🔬 <b>死角実験室</b>　人を 自由に ドラッグ！ 運転席・ミラーで どう見えるか ためしてね。</div>'
      +'<button data-act="toCar">🚗 車</button><button class="go" data-act="quiz">この車で クイズ！</button>';
  }
  if(S.phase==='reveal'){
    var r=S.results[S.carKey], last=!nextCar();
    return '<div class="msg"><b>'+r.n+'か所中 '+r.ok+'か所 ぴったり</b>'+(r.danger?'　<span class="warn">あぶない '+r.danger+'</span>':'')+'</div>'
      +(S.showResult?'':'<button data-act="showResult">📋 けっか</button>')
      +'<button data-act="retry">✏️ えらびなおす</button>'
      +'<button class="go" data-act="next">'+(last?'まとめを見る ▶':'つぎの車へ ▶')+'</button>';
  }
  return '';
}
var uiKey='';
function renderUI(){
  var key=S.phase+':'+S.carKey+':'+S.checkI+':'+S.showResult+':'+JSON.stringify(S.results)+':'+S.answers.join(',');
  if(key===uiKey) return; uiKey=key;
  bar.innerHTML=barHTML();
  sheet.innerHTML=S.phase==='car'?carSheet():S.phase==='summary'?summarySheet():'';
  resultBox.innerHTML=S.phase==='reveal'&&S.showResult?resultHTML():'';
}
function syncVisuals(){
  app.className='ph-'+S.phase+(S.phase==='reveal'&&S.showResult?' show-result':'');
  $$('#steps li').forEach(function(li){ li.classList.toggle('on',li.getAttribute('data-ph')===S.phase||(S.phase==='lab'&&li.getAttribute('data-ph')==='car')); });
  var t1=topPane.querySelector('.ptitle'), t2=fvBox.querySelector('.ptitle');
  if(t1) t1.textContent=S.phase==='lab'?'🔬 死角実験室（上から）':'🛰️ 上から見た 地面';
  if(t2){
    if(S.phase==='check') t2.textContent='🪑 運転席（人はうつりません）';
    else if(S.phase==='lab') t2.textContent='🪑 運転席から見た ながめ';
    else t2.textContent='🪑 運転席から見た ながめ';
  }
}
function refresh(){ syncVisuals(); renderUI(); S.dirty=false; S.redraw=true; }
function toast(msg){ var t=document.createElement('div'); t.className='toast'; t.textContent=msg; stage.appendChild(t); setTimeout(function(){ if(t.parentNode) t.parentNode.removeChild(t); },1600); }
