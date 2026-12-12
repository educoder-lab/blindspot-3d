
/* ---------- quiz data ---------- */
var QUIZ=[
 {title:'第1問　駐車場（ちゅうしゃじょう）でバック！',car:'kei',scenery:'parking',cam:{theta:0.35,phi:66,dist:17,tz:3},
  story:'軽自動車（けいじどうしゃ）が、駐車場（ちゅうしゃじょう）からバックで出ようとしています。車のうしろには、いろいろな人がいるよ。',
  people:[
   {t:'g5c',x:0.0,z:2.7,yaw:Math.PI,why:'しゃがんだ子は背が低いので、車のすぐ後ろでは リアガラスの下にかくれて、ルームミラーにも うつらないよ。',ok:''},
   {t:'g1',x:-1.2,z:5.2,yaw:Math.PI,why:'',ok:'1年生でも、少しはなれると 左ミラーやルームミラーに うつるよ。'},
   {t:'g5s',x:1.0,z:8.5,yaw:Math.PI,why:'',ok:'後ろのまん中に立つ 背の高い子は、ルームミラーに うつるよ。'},
   {t:'bike',x:-4.0,z:6.0,yaw:Math.PI/2,why:'ななめ後ろの少しはなれた所を 横ぎる自転車は、となりの車のかげや ミラーのはんいの外になって、見えないよ。',ok:''}
  ]},
 {title:'第2問　交差点（こうさてん）で左折（させつ）まちのトラック',car:'truck',scenery:'cross',cam:{theta:0.5,phi:62,dist:22,tz:-1},
  story:'トラックが交差点（こうさてん）で、左折（させつ）しようと待っています。横断歩道（おうだんほどう）のまわりには、いろいろな人がいるよ。',
  people:[
   {t:'bike',x:-1.9,z:-2.0,yaw:0,why:'トラックのすぐ左がわは、運転席が高い分 車体のかげになって、左ミラーのはんいにも入らないよ。（左折のときに まきこまれる事故が おきやすい場所！）',ok:''},
   {t:'g5s',x:-3.5,z:-5.3,yaw:Math.PI/2,why:'左前（ななめ前）は、フロントガラスのはんいの外で、ミラーにも うつらない 死角（しかく）だよ。',ok:''},
   {t:'g1',x:0.2,z:-3.9,yaw:Math.PI,why:'トラックのすぐ前は、運転席が高いので 車の前にかくれて、背の低い子は 見えないよ。',ok:''},
   {t:'g5s',x:2.8,z:-7.0,yaw:Math.PI,why:'',ok:'少しはなれた前の人は、フロントガラスから 見えるよ。'},
   {t:'bike',x:-1.9,z:4.0,yaw:0,why:'',ok:'うしろの はなれた自転車は、大きな左ミラーに うつるよ。'}
  ]},
 {title:'第3問　ミニバンのすぐ前と斜め後ろ',car:'van',scenery:'drive',cam:{theta:0.4,phi:64,dist:15,tz:0},
  story:'ミニバンが、家の前から動き出そうとしています。ボールをひろう子や、まわりの人はどうかな？',
  people:[
   {t:'g5c',x:0.3,z:-3.4,yaw:0,why:'ボールをひろって しゃがんだ子は、ボンネットの前の低い所にかくれて 見えないよ。ミニバンは ボンネットが高い！',ok:''},
   {t:'g5s',x:3.2,z:-3.0,yaw:-Math.PI/2,why:'',ok:'右前の少しはなれた所に立つ背の高い子は、フロントガラスから 見えているよ。'},
   {t:'g1',x:2.9,z:3.0,yaw:Math.PI,why:'斜め後ろ（ななめうしろ）の少しはなれた所は、右ミラーのはんいの外で、ルームミラーでも 見えにくい 死角だよ。',ok:''},
   {t:'g5s',x:-2.6,z:5.0,yaw:Math.PI,why:'',ok:'左うしろの 背の高い子は、左ミラーで 見えるよ。'}
  ]}
];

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

/* ---------- mirrors ---------- */
var mirDom={left:$('#mL'),room:$('#mM'),right:$('#mR')};
var rts={};
var qScene=new T.Scene(), qCam=new T.OrthographicCamera(-1,1,1,-1,0.1,2);
var qMat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.DoubleSide});
var qMesh=new T.Mesh(new T.PlaneGeometry(2,2),qMat); qMesh.position.z=-0.5; qMesh.scale.x=-1; qScene.add(qMesh);
var mirCam=new T.PerspectiveCamera(30,1,0.1,200);
function layoutMirrors(){
  if(!car) return;
  var vs=car.views;
  ['left','right','room'].forEach(function(k){
    var v=vs[k], el=mirDom[k];
    el.style.aspectRatio=(v.tx/Math.tan(v.vf/2*D2R)).toFixed(3);
    el.style.width=(k==='room')?'40%':car.P.mirW;
    el.style.minWidth=(k==='room')?'170px':'96px';
    el.style.maxWidth=(k==='room')?'520px':'300px';
  });
  mirDom.room.querySelector('.mblock').style.display=vs.room.disabled?'flex':'none';
}
function getRT(k,w,h){
  var r=rts[k];
  if(!r||r.w!==w||r.h!==h){ if(r) r.rt.dispose(); r={rt:new T.WebGLRenderTarget(w,h,{samples:4}),w:w,h:h}; rts[k]=r; }
  return r.rt;
}

/* ---------- UI helpers ---------- */
var stage=$('#stage'), panel=$('#panel');
function dotHTML(p){ return '<span class="dot" style="background:'+SHIRT_CSS[p.li]+'">'+LETTERS[p.li]+'</span>'; }
function statusHTML(p){
  var q=S.quiz;
  if(S.mode==='quiz'&&!q.checked){ return p.picked?'<span class="st pick">見えない と こたえた</span>':'<span class="st none">まだ</span>'; }
  if(!p.vis) return '';
  return p.vis.seen?'<span class="st seen">見えている：'+p.vis.names.join('・')+'</span>':'<span class="st blind">⚠ 死角（しかく）！見えない</span>';
}
function pName(p){ return LETTERS[p.li]+'　'+PT[p.type].name; }
function chipHTML(p,extra){
  return '<button class="chip'+(S.sel===p?' sel':'')+'" data-act="'+(S.mode==='quiz'?'pick':'sel')+'" data-id="'+p.id+'">'+dotHTML(p)+'<span class="nm">'+PT[p.type].name+'</span>'+statusHTML(p)+'</button>';
}
function freePanel(){
  var h='';
  h+='<div class="card"><h3>① 車をえらぼう</h3><div class="row">';
  Object.keys(CARS).forEach(function(k){ var c=CARS[k]; h+='<button class="carbtn'+(k===S.carKey?' on':'')+'" data-act="car" data-k="'+k+'"><b>'+c.emoji+'</b>'+c.name.split('（')[0]+'</button>'; });
  h+='</div><p class="hint">'+CARS[S.carKey].note+'。ハンドルは右（日本の車）だよ。</p></div>';
  h+='<div class="card"><h3>② 人を置いてみよう</h3><div class="row">';
  ['g5s','g5c','g1','bike'].forEach(function(t){ h+='<button class="addbtn" data-act="add" data-t="'+t+'">＋ '+PT[t].name+'</button>'; });
  h+='</div><p class="hint">「上から見る」で人をドラッグすると動かせるよ（最大8人）。</p></div>';
  h+='<div class="card"><h3>③ 運転手から 見えてる？</h3>';
  if(!S.people.length) h+='<p class="hint">まだ誰もいないよ。②でボタンをおして、人を置こう。</p>';
  S.people.forEach(function(p){ h+=chipHTML(p); });
  var s=S.sel;
  if(s){
    h+='<div class="row" style="margin-top:6px">';
    if(s.type==='g5s'||s.type==='g5c') h+='<button data-act="posture">'+(s.type==='g5s'?'🧎 しゃがませる':'🧍 立たせる')+'</button>';
    h+='<button data-act="rotl">⟲ 左へ回す</button><button data-act="rotr">⟳ 右へ回す</button><button data-act="del">🗑 けす</button></div>';
  }
  if(S.people.length) h+='<div class="row" style="margin-top:6px"><button data-act="clear">ぜんぶ けす</button></div>';
  h+='</div>';
  h+='<div class="card"><h3>💡 しらべ方</h3><p>① 「🛰️ 上から見る」で「死角（しかく）マップ」をONにすると、<b style="color:#d32f2f">赤</b>い場所が <b>どこからも見えない 死角</b> だよ。</p><p>② 「🪑 運転席から見る」で、運転手の目になってミラーも見てみよう。</p><p>③ 人の高さをかえて、しらべる高さもためしてね。しゃがんだ子や 1年生は とくに見えにくいよ。</p></div>';
  return h;
}
function quizPanel(){
  var q=S.quiz, h='';
  if(q.done) return summaryPanel();
  var Q=QUIZ[q.i];
  h+='<div class="card"><p class="qtitle">'+Q.title+'</p><p>'+Q.story+'</p>';
  if(!q.checked){
    h+='<p class="warn">👉 運転手から「見えていない（キケンな）人」を ぜんぶタップして、「答え合わせ！」をおそう。</p>';
    h+='<p class="hint">上から見る画面の人（A, B, C…）か、下のボタンをタップするよ。見えていない人は、まわりが赤くなるよ。</p>';
  }
  h+='</div><div class="card"><h3>みんなの中で、運転手から見えていない人は？</h3>';
  S.people.forEach(function(p){ h+=chipHTML(p); });
  if(!q.checked){
    h+='<div class="row" style="margin-top:8px"><button class="on" style="font-size:18px" data-act="check">✅ 答え合わせ！</button></div>';
    h+='<p class="hint" style="margin-top:6px">えらんだ人：'+S.people.filter(function(p){return p.picked;}).length+'人</p>';
  }
  h+='</div>';
  if(q.checked){
    var sc=q.scores[q.i];
    h+='<div class="card"><h3>こたえ</h3><p class="big">'+sc.good+' / '+sc.n+' 人 せいかい！ '+(sc.good===sc.n?'🎉 かんぺき！':'')+'</p>';
    S.people.forEach(function(p){
      var blind=!p.vis.seen, ok=(p.picked===blind);
      h+='<div class="result '+(ok?'ok':'ng')+'">'+dotHTML(p)+' <b>'+PT[p.type].name+'</b>：'+(blind?'<b class="warn">死角（しかく）で見えていない</b>':'見えている（'+p.vis.names.join('・')+'）')+'　'+(ok?'⭕ せいかい':'❌ ざんねん')+'<br>'+(blind?p.why:p.ok)+'</div>';
    });
    h+='<p class="hint">「運転席から見る」と「死角マップ」で、ほんとうに見えないか たしかめよう！</p>';
    h+='<div class="row"><button data-act="gotoDrv">🪑 運転席から見る</button><button data-act="gotoMap">🗺️ 死角マップ</button></div>';
    h+='<div class="row" style="margin-top:8px"><button class="on" data-act="next">'+(q.i<QUIZ.length-1?'つぎの問題へ ▶':'けっかを見る 🏁')+'</button></div></div>';
  }
  return h;
}
function summaryPanel(){
  var q=S.quiz, tg=0, tn=0, h='';
  q.scores.forEach(function(s){tg+=s.good;tn+=s.n;});
  h+='<div class="card"><p class="qtitle">🏁 けっか発表！</p><p class="big">'+tg+' / '+tn+' 人 せいかい</p><div class="bar"><i style="width:'+Math.round(tg/tn*100)+'%"></i></div>';
  q.scores.forEach(function(s,i){ h+='<p>第'+(i+1)+'問：'+s.good+' / '+s.n+'　'+(s.good===s.n?'⭕':'△')+'</p>'; });
  h+='</div><div class="card"><h3>✨ 気づきのまとめ</h3><ul class="sum">';
  h+='<li>車の<b>すぐ前・すぐ後ろ</b>は、運転手から見えないことが多いよ。とくに <b>しゃがんだ子</b>や<b>背の低い1年生</b>は かくれやすい。</li>';
  h+='<li><b>ミラーがあっても</b>、車の横ちかくや 斜め（ななめ）後ろには 見えない場所（死角）が残るよ。</li>';
  h+='<li><b>トラックやミニバン</b>のように大きくて高い車ほど、死角（しかく）も大きいよ。トラックは荷台（にだい）のせいで、ルームミラーから後ろが見えない。</li>';
  h+='<li><b>自分から車が見えていても、運転手から見えているとは限らない！</b>車の近くを通るときは、止まって、運転手と目を合わせてから動こう。</li>';
  h+='<li>車の近くで しゃがんだり、あそんだり しないことも 大切だよ。</li></ul></div>';
  var miss=[]; q.scores.forEach(function(s,i){ s.miss.forEach(function(m){miss.push('第'+(i+1)+'問 '+m);}); });
  if(miss.length) h+='<div class="card"><h3>まちがえたところ</h3><ul class="sum"><li>'+miss.join('</li><li>')+'</li></ul><p class="hint">もういちどやって、どこが死角か たしかめてみよう！</p></div>';
  h+='<div class="card"><div class="row"><button class="on" data-act="restart">🔄 もういちど やる</button><button data-act="toFree">① 死角じっけん室へ</button></div></div>';
  return h;
}
var panelDirty=true;
var panelKey='';
function renderPanel(){
  var key=S.mode+(S.quiz?(':'+S.quiz.i+':'+S.quiz.checked+':'+S.quiz.done):''); var st=(key===panelKey)?panel.scrollTop:0; panelKey=key;
  panel.innerHTML=(S.mode==='free')?freePanel():quizPanel();
  panel.scrollTop=st;
}
function renderOverlays(){
  if(!car) return;
  ['left','room','right'].forEach(function(k){
    var box=mirDom[k].querySelector('.mdots'); var h='';
    S.people.forEach(function(p){ if(p.vis&&p.vis[k]) h+=dotHTML(p); });
    box.innerHTML=h;
  });
  var fd=''; S.people.forEach(function(p){ if(p.vis&&p.vis.front) fd+=dotHTML(p); }); $('#fdots').innerHTML=fd||'<span style="opacity:.8">（だれもいない）</span>';
  var st=''; S.people.forEach(function(p){
    st+='<div class="b '+(p.vis.seen?'seen':'blind')+'">'+dotHTML(p)+(p.vis.seen?'見えている：'+p.vis.names.join('・'):'死角で見えない！')+'</div>';
  });
  $('#strip').innerHTML=st||'<div class="b none">人を置くと ここに「見える／見えない」が出るよ</div>';
}
function syncVisuals(){
  S.people.forEach(function(p){
    var on=false, col=0xff8a1f;
    if(S.mode==='free') on=(S.sel===p);
    else if(S.quiz){ if(S.quiz.checked){ on=true; var blind=!p.vis.seen; col=(p.picked===blind)?0x2e9e4d:0xd3302f; } else if(p.picked){ on=true; col=0xd3302f; } }
    p.ringOn=on; p.ring.material.color.setHex(col);
    if(S.mode==='quiz'&&S.quiz&&S.quiz.checked){ var bl=!p.vis.seen; var mk=(p.picked===bl)?'ok':'ng'; if(p.mark!==mk) setSprite(p,mk); }
    else if(p.mark){ setSprite(p,null); }
  });
  $('#mapOn').checked=S.showMap;
  $$('#mapCtl button').forEach(function(b){ b.classList.toggle('on',b.getAttribute('data-mh')===S.mapH); });
  $('#vTop').classList.toggle('on',S.view==='top'); $('#vDrv').classList.toggle('on',S.view==='driver');
  var locked=(S.mode==='quiz'&&S.quiz&&!S.quiz.checked&&!S.quiz.done);
  $('#vDrv').disabled=locked; $('#lockMsg').style.display=locked?'block':'none';
  var fin=(S.mode==='quiz'&&S.quiz&&S.quiz.done);
  $('#mapCtl').style.display=(S.view==='top'&&!locked&&!fin)?'block':'none';
  $('#legend').style.display=(S.view==='top'&&S.showMap&&!locked&&!fin)?'block':'none';
  $('#driverUI').style.display=(S.view==='driver')?'block':'none';
  $('#camHint').style.display=(S.view==='top')?'block':'none';
  $('#camHint').textContent=(S.mode==='free')?'ドラッグ：まわす／ピンチ・ホイール：大きさ／人をドラッグ：動かす':'ドラッグ：まわす／ピンチ・ホイール：大きさ／人をタップ：えらぶ';
  $('#tabFree').classList.toggle('on',S.mode==='free'); $('#tabQuiz').classList.toggle('on',S.mode==='quiz');
}
function refresh(){ syncVisuals(); renderPanel(); renderOverlays(); S.dirty=false; }
function setView(v){
  if(v==='driver'&&S.mode==='quiz'&&S.quiz&&!S.quiz.checked&&!S.quiz.done) return;
  S.view=v; if(v==='driver'){ layoutMirrors(); } S.dirty=true; resize();
}
function toast(msg){ var t=document.createElement('div'); t.className='toast'; t.textContent=msg; stage.appendChild(t); setTimeout(function(){ if(t.parentNode) t.parentNode.removeChild(t); },1300); }
