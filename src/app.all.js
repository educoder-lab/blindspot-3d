(function(){
'use strict';
var T=THREE, D2R=Math.PI/180;
function $(s){return document.querySelector(s);}
function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s));}

/* ---------- renderer / scene ---------- */
var canvas=$('#gl');
var renderer=new T.WebGLRenderer({canvas:canvas,antialias:true});
var DPR=Math.min(window.devicePixelRatio||1,2);
renderer.setPixelRatio(DPR);
renderer.autoClear=false;
var scene=new T.Scene();
scene.background=new T.Color(0xbfe3ff);
scene.add(new T.HemisphereLight(0xffffff,0x8d97a3,1.0));
var sun=new T.DirectionalLight(0xffffff,0.85); sun.position.set(6,12,8); scene.add(sun);
var sun2=new T.DirectionalLight(0xffffff,0.25); sun2.position.set(-6,5,-8); scene.add(sun2);

var matCache={};
function lam(c){ return matCache[c]||(matCache[c]=new T.MeshLambertMaterial({color:c})); }
function bx(parent,w,h,d,x,y,z,color){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),lam(color)); m.position.set(x,y,z); parent.add(m); return m; }
function bbar(parent,a,b,th,color){
  var dir=new T.Vector3().subVectors(b,a), len=dir.length();
  var m=new T.Mesh(new T.BoxGeometry(th,th,len),lam(color));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize());
  parent.add(m); return m;
}
function V(x,y,z){ return new T.Vector3(x,y,z); }

/* ---------- occlusion (the same boxes that are drawn; only the car blocks the view) ---------- */
var OCC=[];
function rebuildOcc(){
  OCC.length=0;
  carRoot.updateMatrixWorld(true);
  carRoot.traverse(function(o){
    if(o.userData&&o.userData.occ&&o.geometry&&o.geometry.parameters){
      var p=o.geometry.parameters;
      OCC.push({inv:new T.Matrix4().copy(o.matrixWorld).invert(),hx:p.width/2,hy:p.height/2,hz:p.depth/2});
    }
  });
}
var _a=new T.Vector3(), _b=new T.Vector3();
function boxHit(o,p0,p1){
  _a.copy(p0).applyMatrix4(o.inv); _b.copy(p1).applyMatrix4(o.inv);
  var t0=0,t1=0.985;
  var h=[o.hx,o.hy,o.hz], a=[_a.x,_a.y,_a.z], b=[_b.x,_b.y,_b.z];
  for(var k=0;k<3;k++){
    var d=b[k]-a[k];
    if(Math.abs(d)<1e-9){ if(a[k]<-h[k]||a[k]>h[k]) return false; }
    else{
      var ta=(-h[k]-a[k])/d, tb=(h[k]-a[k])/d;
      if(ta>tb){var s=ta;ta=tb;tb=s;}
      if(ta>t0)t0=ta; if(tb<t1)t1=tb;
      if(t0>t1) return false;
    }
  }
  return true;
}
function segBlocked(p0,p1){
  for(var i=0;i<OCC.length;i++) if(boxHit(OCC[i],p0,p1)) return true;
  return false;
}
var _l=new T.Vector3();
function ptVisible(view,P){
  if(view.disabled) return false;
  _l.copy(P).sub(view.pos).applyQuaternion(view.qi);
  if(_l.z>-0.05) return false;
  var iz=1/(-_l.z);
  if(Math.abs(_l.x*iz)>view.tx) return false;
  var r=_l.y*iz;
  if(r>view.tyUp||r<-view.tyDown) return false;
  return !segBlocked(view.pos,P);
}

/* ---------- the child used to check (1st grader, 115cm) ---------- */
function buildStand(shirt,s,hat,pack){
  var g=new T.Group();
  bx(g,0.1,0.05,0.18,-0.08,0.025,0.03,0x222222); bx(g,0.1,0.05,0.18,0.08,0.025,0.03,0x222222);
  bx(g,0.11,0.62,0.13,-0.08,0.36,0,0x2c3e72); bx(g,0.11,0.62,0.13,0.08,0.36,0,0x2c3e72);
  bx(g,0.33,0.5,0.19,0,0.92,0,shirt);
  bx(g,0.08,0.44,0.09,-0.21,0.94,0,shirt); bx(g,0.08,0.44,0.09,0.21,0.94,0,shirt);
  bx(g,0.07,0.07,0.08,-0.21,0.68,0,0xf2c9a0); bx(g,0.07,0.07,0.08,0.21,0.68,0,0xf2c9a0);
  bx(g,0.07,0.08,0.07,0,1.2,0,0xf2c9a0);
  var head=new T.Mesh(new T.SphereGeometry(0.11,16,12),lam(0xf2c9a0)); head.position.set(0,1.34,0); g.add(head);
  var hair=new T.Mesh(new T.SphereGeometry(0.117,16,10,0,Math.PI*2,0,Math.PI*0.55),lam(hat?0xffd600:0x2b2118)); hair.position.set(0,1.345,-0.01); if(hat){hair.scale.set(1.08,0.9,1.08);hair.position.y=1.36;} g.add(hair);
  bx(g,0.02,0.025,0.01,-0.04,1.35,0.108,0x111111); bx(g,0.02,0.025,0.01,0.04,1.35,0.108,0x111111);
  bx(g,0.28,0.34,0.14,0,0.95,-0.16,pack);
  g.scale.setScalar(s);
  return g;
}
var PT={g1:{
  name:'1年生',
  head:[0,1.05,0],
  chest:[0,0.83,0],
  bodyPts:[
    [0,1.05,0],[0,0.83,0],
    [-0.21,0.94,0],[0.21,0.94,0],
    [0,0.55,0],
    [-0.08,0.05,0.12],[0.08,0.05,0.12],
    [0,0.92,-0.18]
  ]
}};
function buildChild(){ return buildStand(0xff6d2e,1.15/1.45,true,0xc62828); }

/* ---------- cars ---------- */
var CARS={
 kei:{name:'軽自動車（けいじどうしゃ）',emoji:'🚗',note:'小さくて 死角もせまめ',
   L:3.4,W:1.48,H:1.65,color:0xf4c542,roof:0xf4c542,hoodH:0.80,zc:-1.2,zr:-0.80,belt:0.95,rearBelt:0.93,rearStart:1.05,
   eye:[0.32,1.17,0.0],room:[0,1.34,-0.40],mirY:1.0,mirZ:-0.62,mirOut:0.12,wr:0.28,wb:2.3,
   side:{hf:30,vf:22,yaw:8,pitch:-8},rm:{hf:40,vf:11,pitch:-3},pillar:0.08,sideAspect:1.36,mirW:'23%'},
 van:{name:'ミニバン／SUV',emoji:'🚐',note:'高くて ボンネット前・後ろが見えにくい',
   L:4.7,W:1.8,H:1.95,color:0xe9edf2,roof:0xe9edf2,hoodH:1.0,zc:-1.75,zr:-1.12,belt:1.08,rearBelt:1.07,rearStart:1.6,
   eye:[0.40,1.30,0.05],room:[0,1.47,-0.28],mirY:1.12,mirZ:-0.95,mirOut:0.13,wr:0.34,wb:2.8,
   side:{hf:30,vf:22,yaw:8,pitch:-8},rm:{hf:40,vf:11,pitch:-3},pillar:0.12,sideAspect:1.36,mirW:'23%'},
 truck:{name:'トラック',emoji:'🚚',note:'運転席が高くて 死角が とても大きい',
   L:7.0,W:2.3,H:3.1,color:0xf0f0f0,roof:0xf0f0f0,hoodH:1.55,zc:-3.5,zr:-3.4,belt:1.75,rearBelt:1.0,rearStart:3.5,
   eye:[0.5,2.05,-2.75],room:[0,2.3,-3.05],mirY:2.0,mirZ:-3.1,mirOut:0.2,wr:0.5,wb:4.2,
   side:{hf:20,vf:30,yaw:9,pitch:-12},rm:{hf:40,vf:11,pitch:-3},pillar:0.1,sideAspect:0.7,mirW:'14%'}
};
var carRoot=new T.Group(); scene.add(carRoot);
var car=null;
function mkView(id,label,pos,yaw,pitch,hf,vf,tyUp,tyDown){
  var q=new T.Quaternion().setFromEuler(new T.Euler(pitch*D2R,yaw*D2R,0,'YXZ'));
  var ty=Math.tan(vf/2*D2R);
  return {id:id,label:label,pos:V(pos[0],pos[1],pos[2]),q:q,qi:q.clone().invert(),yaw:yaw,pitch:pitch,hf:hf,vf:vf,tx:Math.tan(hf/2*D2R),tyUp:tyUp||ty,tyDown:tyDown||ty,disabled:false};
}
function buildCar(key){
  var P=CARS[key], g=new T.Group(), L=P.L,W=P.W,H=P.H,hw=W/2,nose=-L/2,tail=L/2;
  var ex=P.eye[0],ey=P.eye[1],ez=P.eye[2];
  var DARK=0x353b44;
  function ob(w,h,d,x,y,z,c){ var m=bx(g,w,h,d,x,y,z,c); m.userData.occ=true; return m; }
  function obar(a,b,th,c){ var m=bbar(g,a,b,th,c); m.userData.occ=true; return m; }
  var housings=[];
  if(key!=='truck'){
    ob(W,P.hoodH-0.3,P.zc-nose,0,(P.hoodH+0.3)/2,(nose+P.zc)/2,P.color);
    ob(W-0.1,P.hoodH-0.3,(ez-0.45)-P.zc,0,(P.hoodH+0.3)/2,(P.zc+ez-0.45)/2,DARK);
    [-1,1].forEach(function(s){
      ob(0.08,P.belt-0.3,tail-P.zc,s*(hw-0.04),(P.belt+0.3)/2,(P.zc+tail)/2,P.color);
      obar(V(s*(hw-0.06),P.hoodH,P.zc),V(s*(hw-0.15),H-0.04,P.zr),P.pillar,DARK);
      obar(V(s*(hw-0.05),P.belt,tail-0.45),V(s*(hw-0.11),H-0.04,tail-0.1),0.13,P.color);
    });
    ob(W-0.1,P.rearBelt-0.3,tail-P.rearStart,0,(P.rearBelt+0.3)/2,(P.rearStart+tail)/2,P.color);
    ob(W-0.04,0.07,(tail-0.08)-P.zr,0,H-0.035,(P.zr+tail-0.08)/2,P.roof);
    bx(g,W-0.14,0.01,(tail-0.1)-P.zr,0,H-0.08,(P.zr+tail-0.1)/2,0xd2d6db);
    // decor
    bx(g,W-0.1,0.2,0.1,0,0.42,nose+0.03,DARK); bx(g,W-0.1,0.2,0.1,0,0.42,tail-0.03,DARK);
    [-1,1].forEach(function(s){ bx(g,0.28,0.1,0.06,s*(hw-0.3),P.hoodH-0.12,nose+0.01,0xfff6c0); bx(g,0.2,0.12,0.06,s*(hw-0.18),P.rearBelt-0.2,tail+0.005,0xd81b1b); });
    bx(g,0.4,0.12,0.02,0,0.5,tail+0.01,0xffffff);
    var wb=P.wb;
    [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
      var w=new T.Mesh(new T.CylinderGeometry(P.wr,P.wr,0.22,18),lam(0x1d1f24)); w.rotation.z=Math.PI/2; w.position.set(sx*(hw-0.05),P.wr,sz*wb/2+ (key==='kei'?0:0)); g.add(w);
    });});
  } else {
    var cw=2.2, chw=cw/2;
    ob(cw,1.1,0.55,0,1.0,-3.225,P.color);                      // cab front panel (dash height 1.55)
    ob(cw-0.1,1.1,0.55,0,1.0,-2.675,DARK);                     // dashboard top inside
    [-1,1].forEach(function(s){
      ob(0.08,P.belt-0.5,1.95,s*(chw-0.04),(P.belt+0.5)/2,-2.525,P.color);        // doors
      obar(V(s*(chw-0.1),1.55,-3.45),V(s*(chw-0.12),2.62,-3.38),0.11,DARK);       // A pillar
      obar(V(s*(chw-0.08),1.75,-1.75),V(s*(chw-0.08),2.62,-1.75),0.1,P.color);    // B pillar-ish
    });
    ob(cw,0.07,1.85,0,2.66,-2.5,P.roof); bx(g,cw-0.1,0.01,1.8,0,2.61,-2.5,0xd2d6db);
    ob(cw-0.04,2.2,0.1,0,1.55,-1.7,0x5b6470);                  // cab back wall (blocks rear view)
    ob(2.3,0.12,5.1,0,1.0,0.95,0x7a8794);                      // cargo floor
    ob(0.1,2.1,5.1,-1.15,2.1,0.95,0xc9d3dc); ob(0.1,2.1,5.1,1.15,2.1,0.95,0xc9d3dc);
    ob(2.3,2.1,0.1,0,2.1,-1.55,0xc9d3dc); ob(2.3,2.1,0.1,0,2.1,3.5,0xc9d3dc);
    ob(2.3,0.07,5.1,0,3.15,0.95,0xdfe6ec);
    ob(1.8,0.55,5.1,0,0.65,0.95,0x2b2f36);                     // underbody
    bx(g,2.2,0.3,0.1,0,0.45,-3.52,DARK);
    [-1,1].forEach(function(s){ bx(g,0.3,0.14,0.06,s*0.85,1.1,-3.5,0xfff6c0); bx(g,0.2,0.16,0.06,s*0.9,0.7,3.52,0xd81b1b); });
    [[-1],[1]].forEach(function(a){ var sx=a[0];
      [-3.0,1.7,2.9].forEach(function(z){ var w=new T.Mesh(new T.CylinderGeometry(P.wr,P.wr,0.3,20),lam(0x1d1f24)); w.rotation.z=Math.PI/2; w.position.set(sx*(1.0),P.wr,z); g.add(w); });
    });
  }
  // steering wheel (right-hand drive: on the right, in front of the driver)
  var sw=new T.Mesh(new T.TorusGeometry(key==='truck'?0.21:0.17,0.022,8,22),lam(0x16181c));
  sw.position.set(ex,ey-(key==='truck'?0.42:0.34),ez-0.5); sw.rotation.x=(key==='truck'?-0.25:-0.55); g.add(sw);
  bx(g,0.06,0.06,0.3,ex,ey-(key==='truck'?0.5:0.4),ez-0.62,0x16181c);
  // seat (driver) & head marker
  // side mirrors
  var mo=hw+P.mirOut+(key==='truck'?0.0:0.0);
  var lp=[-mo,P.mirY,P.mirZ], rp=[mo,P.mirY,P.mirZ];
  [-1,1].forEach(function(s){
    var big=key==='truck';
    var h=new T.Mesh(new T.BoxGeometry(big?0.14:0.07,big?0.42:0.12,big?0.22:0.14),lam(0x222831)); h.position.set(s*mo,P.mirY,P.mirZ); g.add(h); housings.push(h);
    var arm=bbar(g,V(s*(hw-0.02),P.mirY-0.05,P.mirZ+0.05),V(s*mo,P.mirY,P.mirZ),0.04,0x222831); housings.push(arm);
  });
  var side=P.side, rm=P.rm;
  var views={
    front:mkView('front','フロント',P.eye,0,0,110,80,0.9,3.0),
    left:mkView('left','左ミラー',lp,180-side.yaw,side.pitch,side.hf,side.vf),
    right:mkView('right','右ミラー',rp,180+side.yaw,side.pitch,side.hf,side.vf),
    room:mkView('room','ルームミラー',P.room,180,rm.pitch,rm.hf,rm.vf)
  };
  if(key==='truck') views.room.disabled=true;
  var d=new T.Group(); // eye marker (for the top view)
  var hd=new T.Mesh(new T.SphereGeometry(0.12,12,10),lam(0x2b2118)); hd.position.set(ex,ey,ez); d.add(hd);
  bx(d,0.36,0.5,0.2,ex,ey-0.4,ez+0.05,0x37474f); bx(d,0.46,0.55,0.12,ex,ey-0.4,ez+0.38,0x2d3a4b);
  g.add(d); g.userData.driver=d;
  return {key:key,P:P,group:g,views:views,housings:housings,driver:d,fp:{x0:-hw-0.08,x1:hw+0.08,z0:nose-0.08,z1:tail+0.08}};
}


/* ---------- parking lot (nothing here blocks the view; only the car does) ---------- */
var worldRoot=new T.Group(); scene.add(worldRoot);
scene.fog=new T.Fog(0xbfe3ff,45,120);
function flat(parent,w,d,x,z,color,y){ var m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:color})); m.rotation.x=-Math.PI/2; m.position.set(x,y||0,z); parent.add(m); return m; }
function addTree(x,z){
  var g=new T.Group(); bx(g,0.35,2.2,0.35,0,1.1,0,0x7a5230);
  var c=new T.Mesh(new T.ConeGeometry(1.6,3.8,10),lam(0x2f8f4e)); c.position.y=3.7; g.add(c); g.position.set(x,0,z); worldRoot.add(g);
}
function addBuilding(x,z,w,h,color){ bx(worldRoot,w,h,6,x,h/2,z,color); bx(worldRoot,w+0.4,0.4,6.4,x,h+0.2,z,0x8a4b3a); }
function buildLot(){
  flat(worldRoot,300,300,0,0,0xa9c48a,-0.05);
  flat(worldRoot,56,64,0,0,0x8a9098,0);
  for(var x=-25;x<=25;x+=2.6){
    if(Math.abs(x)<7) continue;
    flat(worldRoot,0.12,5,x,-22,0xf2f2f2,0.006); flat(worldRoot,0.12,5,x,22,0xf2f2f2,0.006);
  }
  [-12.5,12.5].forEach(function(x){ for(var z=-14;z<=14;z+=2.6) flat(worldRoot,5,0.12,x+(x<0?-2.5:2.5),z,0xf2f2f2,0.006); });
  var cols=[0xf3e5d0,0xdfeaf5,0xf6dcdc,0xe6efd9];
  for(var i=0;i<7;i++){ addBuilding(-30+i*10,-40,8,5+(i%3)*2,cols[i%4]); addBuilding(-30+i*10,40,8,4+(i%2)*3,cols[(i+1)%4]); }
  for(var z=-28;z<=28;z+=8){ addTree(-31,z); addTree(31,z+4); }
}
buildLot();

/* ---------- state ---------- */
var S={phase:'car',carKey:'kei',results:{},showResult:true,checkI:0,answers:[],checks:[],labHinted:false,dirty:true,redraw:true};
var TIER={clear:'よく見える',partial:'頭または胴が隠れて見える',blind:'見えない'};
var CAR_ORDER=['kei','van','truck'];
var topOnly=new T.Group(); scene.add(topOnly);

/* ---------- tiles ---------- */
var TILE=1.5, FRONT_ROWS=3, REAR_ROWS=4;
var tileRoot=new T.Group(); topOnly.add(tileRoot);
var tileGeo=new T.PlaneGeometry(TILE-0.06,TILE-0.06);
var G=null;
var _hp=new T.Vector3(), _cp=new T.Vector3();
function seenBy(view){ return ptVisible(view,_hp)||ptVisible(view,_cp); }
function visibilityTier(x,z){
  var def=PT.g1, V_=car.views, clear=false, any=false, headAny=false, chestAny=false, i, k, v;
  for(k in V_){
    v=V_[k]; if(!v||v.disabled) continue;
    var headOk=false, chestOk=false;
    for(i=0;i<def.bodyPts.length;i++){
      var p=def.bodyPts[i];
      _hp.set(x+p[0],p[1],z+p[2]);
      if(ptVisible(v,_hp)) any=true;
    }
    _hp.set(x+def.head[0],def.head[1],z+def.head[2]); headOk=ptVisible(v,_hp); if(headOk) headAny=true;
    _hp.set(x+def.chest[0],def.chest[1],z+def.chest[2]); chestOk=ptVisible(v,_hp); if(chestOk) chestAny=true;
    if(headOk&&chestOk) clear=true;
  }
  if(clear) return 'clear';
  if(!any) return 'blind';
  /* うつるが頭・胴を同時には見られない（少なくともどちらかが隠れる） */
  return 'partial';
}
function childInDriverView(){ return S.phase==='lab'||(S.phase==='reveal'&&!S.showResult); }
/* Map channel colour: head/chest OR (legacy) */
function viewAt(x,z){
  var tier=visibilityTier(x,z);
  if(tier==='blind') return '';
  var def=PT.g1, V_=car.views;
  _hp.set(x+def.head[0],def.head[1],z+def.head[2]); _cp.set(x+def.chest[0],def.chest[1],z+def.chest[2]);
  if(seenBy(V_.front)) return 'front';
  if(seenBy(V_.left)||seenBy(V_.right)) return 'side';
  if(seenBy(V_.room)) return 'room';
  return 'side';
}
var PICK_PER_ZONE=3, MAX_CLEAR_PER_QUIZ=2;
var ZONE_KEYS=['near','mid','far'];
var ZONE_LABEL={near:'車の近く',mid:'中くらいの距離',far:'遠い所'};
function footDist(t){
  var fp=car.fp;
  var dx=Math.max(fp.x0-t.x,t.x-fp.x1,0), dz=Math.max(fp.z0-t.z,t.z-fp.z1,0);
  return Math.hypot(dx,dz);
}
function tileZones(){
  var list=G.tiles.filter(function(t){ return !t.under; });
  list.sort(function(a,b){ return footDist(a)-footDist(b); });
  var n=list.length, a=Math.ceil(n/3), b=Math.ceil(2*n/3);
  return {near:list.slice(0,a),mid:list.slice(a,b),far:list.slice(b)};
}
function shuffleArr(arr){
  for(var i=arr.length-1;i>0;i--){
    var j=(Math.random()*(i+1))|0, tmp=arr[i]; arr[i]=arr[j]; arr[j]=tmp;
  }
  return arr;
}
function dirLabel(t){
  var fp=car.fp, cx=(fp.x0+fp.x1)/2, cz=(fp.z0+fp.z1)/2;
  var dx=t.x-cx, dz=t.z-cz;
  var sx=dx>0.35?'右':(dx<-0.35?'左':'');
  var sz=dz>0.35?'うしろ':(dz<-0.35?'まえ':'');
  if(sx&&sz) return sx+sz+'ななめ';
  if(sx) return sx+'よこ';
  if(sz) return sz+'寄り';
  return 'まわり';
}
function tierScore(tier,clearCap){
  if(tier==='blind') return 30;
  if(tier==='partial') return 22;
  return clearCap?2:8;
}
function pickFromZone(zoneTiles,count,usedKeys,clearState){
  var ranked=zoneTiles.filter(function(t){ return !usedKeys[t.r+','+t.c]; }).map(function(t){
    var tier=visibilityTier(t.x,t.z);
    return {t:t,tier:tier,sc:tierScore(tier,clearState.n>=MAX_CLEAR_PER_QUIZ)+Math.random()*6};
  });
  ranked.sort(function(a,b){ return b.sc-a.sc; });
  var out=[];
  for(var i=0;i<ranked.length&&out.length<count;i++){
    var p=ranked[i];
    if(p.tier==='clear'&&clearState.n>=MAX_CLEAR_PER_QUIZ) continue;
    if(p.tier==='clear') clearState.n++;
    usedKeys[p.t.r+','+p.t.c]=true;
    out.push(p);
  }
  return out;
}
function buildTiles(){
  while(tileRoot.children.length) tileRoot.remove(tileRoot.children[0]);
  var P=car.P, fp=car.fp;
  var cols=car.key==='truck'?7:5, carRows=Math.ceil(P.L/TILE), rows=FRONT_ROWS+carRows+REAR_ROWS;
  var x0=-cols*TILE/2, z0=-carRows*TILE/2-FRONT_ROWS*TILE;
  var tiles=[];
  for(var r=0;r<rows;r++) for(var c=0;c<cols;c++){
    var x=x0+(c+0.5)*TILE, z=z0+(r+0.5)*TILE;
    var t={i:tiles.length,r:r,c:c,x:x,z:z,under:x>fp.x0&&x<fp.x1&&z>fp.z0&&z<fp.z1,mesh:null};
    if(!t.under){
      t.mesh=new T.Mesh(tileGeo,TILE_MAT.none); t.mesh.rotation.x=-Math.PI/2; t.mesh.position.set(x,0.02,z); t.mesh.renderOrder=6;
      tileRoot.add(t.mesh);
    }
    tiles.push(t);
  }
  G={cols:cols,rows:rows,x0:x0,z0:z0,w:cols*TILE,h:rows*TILE,tiles:tiles};
}
function tileAt(x,z){
  var c=Math.floor((x-G.x0)/TILE), r=Math.floor((z-G.z0)/TILE);
  if(c<0||r<0||c>=G.cols||r>=G.rows) return null;
  return G.tiles[r*G.cols+c];
}
function nearestTile(x,z){
  var best=null, bd=1e9;
  G.tiles.forEach(function(t){ if(t.under) return; var d=(t.x-x)*(t.x-x)+(t.z-z)*(t.z-z); if(d<bd){ bd=d; best=t; } });
  return best;
}
function buildChecks(){
  var zones=tileZones(), usedKeys={}, clearState={n:0}, pool=[];
  function zoneCount(zk){ var n=0; pool.forEach(function(o){ if(o.zone===zk) n++; }); return n; }
  ZONE_KEYS.forEach(function(zk){
    while(zoneCount(zk)<PICK_PER_ZONE){
      var batch=pickFromZone(zones[zk]||[],PICK_PER_ZONE-zoneCount(zk),usedKeys,clearState);
      if(!batch.length){
        batch=pickFromZone(G.tiles.filter(function(t){ return !t.under; }),PICK_PER_ZONE-zoneCount(zk),usedKeys,clearState);
      }
      if(!batch.length) break;
      batch.forEach(function(p){ pool.push({zone:zk,tile:p.t,tier:p.tier}); });
    }
  });
  shuffleArr(pool);
  S.checks=pool.map(function(o,idx){
    return {idx:idx,num:idx+1,zone:o.zone,label:ZONE_LABEL[o.zone]+'（'+dirLabel(o.tile)+'）',tile:o.tile,tier:o.tier};
  });
}
function currentCheck(){ return S.checks[S.checkI]||null; }
function blindCount(){ var n=0; G.tiles.forEach(function(t){ if(!t.under&&visibilityTier(t.x,t.z)==='blind') n++; }); return n; }
function gradeAnswer(user,truth){
  if(user===truth) return 'exact';
  if((user==='clear'&&truth==='partial')||(user==='partial'&&truth==='clear')) return 'near';
  if(truth==='blind'&&(user==='clear'||user==='partial')) return 'danger';
  return 'miss';
}
function scoreChecks(){
  var rows=S.checks.map(function(ch,i){
    var user=S.answers[i]||'blind', truth=ch.tier, grade=gradeAnswer(user,truth);
    return {num:ch.num,label:ch.label,user:user,truth:truth,grade:grade};
  });
  var s={n:rows.length,ok:0,near:0,danger:0,miss:0,rows:rows};
  rows.forEach(function(r){
    if(r.grade==='exact') s.ok++; else if(r.grade==='near') s.near++;
    else if(r.grade==='danger') s.danger++; else s.miss++;
  });
  s.blind=blindCount(); s.area=s.blind*TILE*TILE;
  return s;
}
function paintTiles(){
  if(!G) return;
  G.tiles.forEach(function(t){ if(t.mesh) t.mesh.material=TILE_MAT.none; });
  var ch=currentCheck();
  if((S.phase==='check'||S.phase==='reveal')&&ch&&ch.tile&&ch.tile.mesh) tileHi.position.set(ch.tile.x,0.03,ch.tile.z);
  else if((S.phase==='lab'||S.phase==='reveal')&&probe.tile) tileHi.position.set(probe.tile.x,0.03,probe.tile.z);
  if(S.phase==='reveal'){
    var res=S.results[S.carKey];
    if(res&&res.rows) S.checks.forEach(function(c){
      if(!c.tile||!c.tile.mesh) return;
      var tk=c.tier==='clear'?'truthClear':(c.tier==='partial'?'truthPartial':'truthBlind');
      c.tile.mesh.material=TILE_MAT[tk]||TILE_MAT.none;
    });
  }
  S.redraw=true;
}

/* ---------- reveal map (smooth 4-colour map under the tiles) ---------- */
var MAPCOL={front:'rgba(33,150,243,0.55)',side:'rgba(76,175,80,0.58)',room:'rgba(255,214,10,0.65)',none:'rgba(244,40,40,0.62)'};
var MAP_CELL=0.25, mapPlane=null, mapTex=null;
function computeMap(){
  if(mapPlane){ topOnly.remove(mapPlane); mapPlane.geometry.dispose(); mapPlane.material.dispose(); mapTex.dispose(); }
  var cw=Math.round(G.w/MAP_CELL), ch=Math.round(G.h/MAP_CELL), fp=car.fp;
  var cv=document.createElement('canvas'); cv.width=cw; cv.height=ch;
  var ctx=cv.getContext('2d');
  for(var r=0;r<ch;r++){
    var z=G.z0+(r+0.5)*MAP_CELL;
    for(var c=0;c<cw;c++){
      var x=G.x0+(c+0.5)*MAP_CELL;
      if(x>fp.x0&&x<fp.x1&&z>fp.z0&&z<fp.z1) continue;
      ctx.fillStyle=MAPCOL[viewAt(x,z)||'none']; ctx.fillRect(c,r,1,1);
    }
  }
  mapTex=new T.CanvasTexture(cv); mapTex.colorSpace=T.SRGBColorSpace;
  mapPlane=new T.Mesh(new T.PlaneGeometry(G.w,G.h),new T.MeshBasicMaterial({map:mapTex,transparent:true,depthWrite:false,fog:false}));
  mapPlane.rotation.x=-Math.PI/2; mapPlane.position.set(G.x0+G.w/2,0.012,G.z0+G.h/2); mapPlane.renderOrder=5; mapPlane.visible=false;
  topOnly.add(mapPlane);
}

/* ---------- the child you move around ---------- */
var probe={g:new T.Group(),tile:null,x:0,z:0};
probe.g.add(buildChild()); scene.add(probe.g);
var probeMark=null, tileHi=null;
function faceCar(){ probe.g.rotation.y=Math.atan2(-probe.g.position.x,-probe.g.position.z); }
function setProbeTile(t,instant){
  if(!t||t===probe.tile&&!instant) return;
  probe.tile=t; probe.x=t.x; probe.z=t.z;
  tileHi.position.set(t.x,0.03,t.z);
  if(instant){ probe.g.position.set(t.x,0,t.z); probeMark.position.set(t.x,0.05,t.z); faceCar(); }
  S.redraw=true;
}
function stepProbe(dt){
  var p=probe.g.position, dx=probe.x-p.x, dz=probe.z-p.z;
  if(Math.abs(dx)<0.002&&Math.abs(dz)<0.002) return false;
  var k=1-Math.exp(-dt*16);
  p.x+=dx*k; p.z+=dz*k; probeMark.position.set(p.x,0.05,p.z); faceCar();
  return true;
}
function setCar(key){
  if(car) carRoot.remove(car.group);
  car=buildCar(key); S.carKey=key; carRoot.add(car.group);
  rebuildOcc(); buildTiles(); buildChecks(); computeMap();
  var t=S.checks[0]&&S.checks[0].tile;
  setProbeTile(t||nearestTile(-car.P.W/2-1.6,-car.P.L/2-2.2),true);
  layoutMirrors(); S.dirty=true; S.redraw=true;
}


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


/* ---------- phases ---------- */
function toCar(key){
  S.phase='car'; S.checkI=0; S.answers=[];
  setCar(key||nextCar()||S.carKey);
  paintTiles(); S.dirty=true;
}
function startChecks(){
  S.checkI=0; S.answers=[]; S.phase='check';
  buildChecks();
  var ch=currentCheck();
  if(ch&&ch.tile) setProbeTile(ch.tile,true);
  paintTiles(); S.dirty=true;
}
function pickTier(tier){
  if(S.phase!=='check'||!currentCheck()) return;
  S.answers[S.checkI]=tier;
  S.checkI++;
  if(S.checkI>=S.checks.length) reveal();
  else{
    var ch=currentCheck();
    if(ch&&ch.tile) setProbeTile(ch.tile,true);
    paintTiles(); S.dirty=true;
  }
}
function reveal(){
  S.results[S.carKey]=scoreChecks();
  S.phase='reveal'; S.showResult=true; computeMap(); paintTiles(); S.dirty=true;
}
function toSummary(){ S.phase='summary'; S.dirty=true; }
function startLab(){
  S.phase='lab';
  setProbeTile(nearestTile(-car.P.W/2-1.6,-car.P.L/2-2.2),true);
  paintTiles();
  if(!S.labHinted){ S.labHinted=true; toast('オレンジの子を ドラッグして 死角を ためしてみよう！'); }
  S.dirty=true;
}

/* ---------- input: drag child on top-down pane only ---------- */
var gest=null;
function panePoint(e){ var r=topPane.getBoundingClientRect(); return topToWorld(e.clientX-r.left,e.clientY-r.top); }
function nearProbe(p){ return Math.hypot(p.x-probe.g.position.x,p.z-probe.g.position.z)<0.62; }
topPane.addEventListener('pointerdown',function(e){
  if(gest||(S.phase!=='lab'&&S.phase!=='reveal')) return;
  e.preventDefault(); try{topPane.setPointerCapture(e.pointerId);}catch(_){}
  if(nearProbe(panePoint(e))){ gest={id:e.pointerId,mode:'drag'}; topPane.style.cursor='grabbing'; }
});
topPane.addEventListener('pointermove',function(e){
  if(!gest){
    if(S.phase==='lab'||S.phase==='reveal') topPane.style.cursor=nearProbe(panePoint(e))?'grab':'default';
    return;
  }
  if(e.pointerId!==gest.id||gest.mode!=='drag') return;
  setProbeTile(nearestTile(panePoint(e).x,panePoint(e).z));
});
function endPtr(e){ if(gest&&e.pointerId===gest.id){ gest=null; topPane.style.cursor=''; } }
topPane.addEventListener('pointerup',endPtr); topPane.addEventListener('pointercancel',endPtr);
topPane.addEventListener('contextmenu',function(e){ e.preventDefault(); });

document.addEventListener('click',function(e){
  var tierB=e.target.closest('[data-tier]');
  if(tierB){ pickTier(tierB.getAttribute('data-tier')); S.dirty=true; return; }
  var b=e.target.closest('[data-act]'); if(!b) return;
  var act=b.getAttribute('data-act');
  if(act==='car'){ setCar(b.getAttribute('data-k')); paintTiles(); }
  else if(act==='start') startChecks();
  else if(act==='lab') startLab();
  else if(act==='quiz') startChecks();
  else if(act==='retry'){ startChecks(); }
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
  var showChildDrv=childInDriverView();
  if(tr.w>8&&tr.h>8){
    fitTop(tr.w,tr.h);
    topOnly.visible=true; mapPlane.visible=S.phase==='reveal'; car.driver.visible=true;
    probe.g.visible=true;
    drawTo(tr); renderer.setClearColor(0x8a9098); renderer.clear(); renderer.render(scene,topCam);
  }
  topOnly.visible=false; car.driver.visible=false;

  var fr=paneRect(fvBox,cr);
  if(fr.w>8&&fr.h>8&&!(S.phase==='reveal'&&S.showResult)){
    placeDriverCam(fr.w,fr.h);
    probe.g.visible=showChildDrv;
    drawTo(fr); renderer.setClearColor(0xbfe3ff); renderer.clear(); renderer.render(scene,drvCam);
    car.housings.forEach(function(h){h.visible=false;});
    ['left','room','right'].forEach(function(k){
      var v=car.views[k], mr=paneRect(mirDom[k].querySelector('.mv'),cr);
      if(mr.w<8||mr.h<8) return;
      var rt=getRT(k,Math.round(mr.w*DPR),Math.round(mr.h*DPR));
      mirCam.fov=v.vf; mirCam.aspect=v.tx/Math.tan(v.vf/2*D2R); mirCam.updateProjectionMatrix();
      mirCam.position.copy(v.pos); mirCam.quaternion.copy(v.q);
      probe.g.visible=showChildDrv;
      renderer.setRenderTarget(rt); renderer.setScissorTest(false); renderer.setClearColor(0xbfe3ff); renderer.clear(); renderer.render(scene,mirCam);
      qMat.map=rt.texture; qMat.needsUpdate=true;
      renderer.setRenderTarget(null); drawTo(mr); renderer.clear(); renderer.render(qScene,qCam);
    });
    car.housings.forEach(function(h){h.visible=true;});
    probe.g.visible=true;
  }
  renderer.setScissorTest(false); renderer.setViewport(0,0,W,H);
  topOnly.visible=true;
}
window.__dbg={S:S,getG:function(){return G;},getCar:function(){return car;},probe:probe,setCar:setCar,toCar:toCar,startChecks:startChecks,startLab:startLab,reveal:reveal,toSummary:toSummary,
  setProbeTile:setProbeTile,pickTier:pickTier,scoreChecks:scoreChecks,visibilityTier:visibilityTier,childInDriverView:childInDriverView,topToWorld:topToWorld,topFit:function(){return topFit;}};

/* ---------- boot ---------- */
setCar('kei');
resize();
toCar('kei');
requestAnimationFrame(frame);
})();