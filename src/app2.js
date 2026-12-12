
/* ---------- scenery (street coordinates: the car starts at the origin and drives toward -z) ---------- */
var worldRoot=new T.Group(); scene.add(worldRoot);
scene.fog=new T.Fog(0xbfe3ff,45,125);
var seed=7; function rnd(){ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }
function flat(parent,w,d,x,z,color,y){ var m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:color})); m.rotation.x=-Math.PI/2; m.position.set(x,y||0.012,z); parent.add(m); return m; }
function addHouse(parent,x,z,ry){
  var g=new T.Group(); var cols=[0xf3e5d0,0xdfeaf5,0xf6dcdc,0xe6efd9];
  bx(g,7+rnd()*2,4.2,6+rnd()*2,0,2.1,0,cols[Math.floor(rnd()*4)]);
  bx(g,8.4,0.5,7.4,0,4.5,0,0x8a4b3a); g.position.set(x,0,z); g.rotation.y=ry||0; parent.add(g);
}
function addTree(parent,x,z){
  var g=new T.Group(); bx(g,0.35,2.2,0.35,0,1.1,0,0x7a5230);
  var c=new T.Mesh(new T.ConeGeometry(1.6,3.8,10),lam(0x2f8f4e)); c.position.y=3.7; g.add(c); g.position.set(x,0,z); parent.add(g);
}
function addParkedCar(parent,x,z,color){
  var n=new T.Group();
  var b=bx(n,1.7,0.8,3.9,0,0.7,0,color); b.userData.occ=true;
  var c=bx(n,1.55,0.6,2.2,0,1.4,0.2,color); c.userData.occ=true;
  bx(n,1.5,0.5,0.1,0,1.4,-0.9,0x9fd3ea);
  [-1,1].forEach(function(s){[-1,1].forEach(function(t){ var w=new T.Mesh(new T.CylinderGeometry(0.3,0.3,0.2,14),lam(0x1d1f24)); w.rotation.z=Math.PI/2; w.position.set(s*0.8,0.3,t*1.25); n.add(w); }); });
  n.position.set(x,0,z); parent.add(n);
}
var ROAD={x0:-2.2,x1:4.6,mid:1.2,swL:-5.0,swR:7.4,z0:30,z1:-170,stop:-52,cross0:-53,cross1:-57.5};
var GATE={start:-0.5,end:0.3,yard:-6.6};
function buildStreet(){
  while(worldRoot.children.length){ worldRoot.remove(worldRoot.children[0]); }
  seed=7;
  var len=ROAD.z0-ROAD.z1, cz=(ROAD.z0+ROAD.z1)/2;
  var gm=new T.Mesh(new T.PlaneGeometry(90,len+60),new T.MeshBasicMaterial({color:0xa9c48a})); gm.rotation.x=-Math.PI/2; gm.position.set(0,-0.08,cz); worldRoot.add(gm);
  flat(worldRoot,ROAD.x1-ROAD.x0,len,(ROAD.x0+ROAD.x1)/2,cz,0x6d727a,0);
  for(var z=ROAD.z0;z>ROAD.z1;z-=6){ if(z<ROAD.cross0+1&&z>ROAD.cross1-4) continue; flat(worldRoot,0.15,3,ROAD.mid,z-1.5,0xffffff,0.03); }
  [ROAD.x0+0.15,ROAD.x1-0.15].forEach(function(x){ flat(worldRoot,0.12,len,x,cz,0xf2f2f2,0.03); });
  bx(worldRoot,ROAD.x0-ROAD.swL,0.14,len,(ROAD.x0+ROAD.swL)/2,0.07,cz,0xd9d9d3);
  bx(worldRoot,ROAD.swR-ROAD.x1,0.14,len,(ROAD.x1+ROAD.swR)/2,0.07,cz,0xd9d9d3);
  flat(worldRoot,(ROAD.mid-ROAD.x0),0.4,(ROAD.x0+ROAD.mid)/2,ROAD.stop,0xffffff,0.03);
  for(var cx=ROAD.x0+0.5;cx<ROAD.x1-0.2;cx+=0.9){ flat(worldRoot,0.45,ROAD.cross0-ROAD.cross1,cx,(ROAD.cross0+ROAD.cross1)/2,0xffffff,0.03); }
  var sign=new T.Group(); bx(sign,0.08,2.6,0.08,0,1.3,0,0x8a9099);
  var tri=new T.Mesh(new T.CylinderGeometry(0.45,0.45,0.04,3),lam(0x1e5bd8)); tri.rotation.x=Math.PI/2; tri.position.y=2.8; sign.add(tri);
  sign.position.set(ROAD.swL+1.0,0,ROAD.cross0+0.6); worldRoot.add(sign);
  var i, hz;
  for(hz=ROAD.z0-6,i=0;hz>ROAD.z1+5;hz-=12,i++){
    if(Math.abs(hz-(-80))>9) addHouse(worldRoot,-10.6,hz+rnd()*2,Math.PI/2);
    addHouse(worldRoot,13.0,hz-4+rnd()*2,-Math.PI/2);
    if(i%2===0) addTree(worldRoot,ROAD.swR+1.6,hz-9);
    var pole=bx(worldRoot,0.28,7.5,0.28,ROAD.swL+0.35,3.75,hz-7,0x9ea3a8); pole.userData.occ=true;
  }
  var s=stops(), gates=[GATE.start,-s.d2+GATE.end], lot0=-86, lot1=-74;
  for(hz=ROAD.z0;hz>ROAD.z1;hz-=12) gates.push(hz-6);
  var cuts=gates.map(function(g){return [g-0.8,g+0.8];}).concat([[lot0,lot1]]).sort(function(a,b){return b[1]-a[1];});
  var zTop=ROAD.z0;
  cuts.forEach(function(c){
    if(c[1]<zTop-0.2){ var wl=bx(worldRoot,0.15,1.5,zTop-c[1],ROAD.swL-0.45,0.75,(zTop+c[1])/2,0xb9b4a8); wl.userData.occ=true; }
    zTop=Math.min(zTop,c[0]);
  });
  if(zTop>ROAD.z1){ var we=bx(worldRoot,0.15,1.5,zTop-ROAD.z1,ROAD.swL-0.45,0.75,(zTop+ROAD.z1)/2,0xb9b4a8); we.userData.occ=true; }
  flat(worldRoot,6,12,-8.2,-80,0x8e939a,0);
  addParkedCar(worldRoot,-5.6,-80.5,0x4f7fcf);
  addParkedCar(worldRoot,-8.6,-78.8,0xc0392b);
  bx(worldRoot,2.4,1.2,0.4,ROAD.swL-0.4,0.6,-60,0xb7b1a5).userData.occ=true;
}

/* ---------- drive timeline ---------- */
var DT=0.1, DRIVE_T=29;
function ease(u){ u=Math.max(0,Math.min(1,u)); return u*u*(3-2*u); }
function stops(){ var L=car.P.L; return {d1:-ROAD.stop-L/2-0.3, d2:110-L/2}; }
function carD(t){
  var s=stops();
  if(t<2.5) return 0;
  if(t<11.5) return s.d1*ease((t-2.5)/9);
  if(t<17.5) return s.d1;
  if(t<27.5) return s.d1+(s.d2-s.d1)*ease((t-17.5)/10);
  return s.d2;
}
function carV(t){ return (carD(t+0.05)-carD(t-0.05))/0.1; }
function carA(t){ return (carV(t+0.1)-carV(t-0.1))/0.2; }

/* ---------- people plans (random each drive) ---------- */
function stay(x,z){ return [{t:0,x:x,z:z}]; }
function walk(t0,x0,z0,x1,z1,speed){
  var len=Math.hypot(x1-x0,z1-z0); return [{t:t0,x:x0,z:z0},{t:t0+len/speed,x:x1,z:z1}];
}
var TPL=[
 {id:'startSide',card:'車の左よこ（スタートのとき）',near:true,types:['g1','g5s'],place:'出発の前に 車の左よこから 家へ走った子',
  path:function(){ var p=walk(0.6,-1.9,GATE.start,GATE.yard,GATE.start,3); p.unshift({t:0,x:-1.9,z:GATE.start}); return p; },yaw:Math.PI/2,
  blind:'車のすぐよこは、前の窓にも ミラーにも 入らない 死角（しかく）だよ。そのあと 塀（へい）のかげに 入ったので、さいごまで 見えなかった。'},
 {id:'startRear',card:'車のすぐ後ろ（スタートのとき）',types:['g1','g5c'],place:'スタートのとき 車のすぐ後ろ',
  path:function(c){ return stay(0.5,c.L/2+1.3); },yaw:Math.PI,
  blind:'車のすぐ後ろは、ルームミラーでも 下のほうが見えないよ。'},
 {id:'startFront',card:'車の左ななめ前（スタートのとき）',types:['g5c','g1'],place:'スタートのとき 車の左ななめ前',
  path:function(c){ return stay(-2.5,-c.L/2-1.3); },yaw:Math.PI/2,
  blind:'ボンネットの前の低い所は、運転席からは かくれて見えないよ。'},
 {id:'bikeFilter',card:'車の左がわを走る自転車',types:['bike'],place:'止まった車の左よこに 後ろから来た自転車',
  path:function(c,s){ return [{t:0,x:-1.95,z:16},{t:12.5,x:-1.95,z:-s.d1+0.6},{t:18.6,x:-1.95,z:-s.d1+0.6},{t:40,x:-1.95,z:-s.d1-85}]; },yaw:Math.PI,
  blind:'車の左よこは、左ミラーのはんいの外になりやすいよ。左に曲がる車に まきこまれる事故が おきやすい場所！'},
 {id:'walkerL',card:'左の歩道を こちらへ歩く',types:['g5s','g1'],place:'左の歩道を こちらへ歩く人',
  path:function(){ return walk(0,-3.5,-32,-3.5,10,1.2); },
  blind:'電柱や ミラーのはんいの外に かくれて、見えなかったよ。'},
 {id:'walkerR',card:'右の歩道を 同じ向きに歩く',types:['g5s','g1'],place:'右の歩道を 同じ向きに歩く人',
  path:function(){ return walk(0,5.7,-6,5.7,-45,1.1); },
  blind:'右うしろの はなれた所は、右ミラーのはんいの外だったよ。'},
 {id:'crossLR',card:'横断歩道を 左からわたる',types:['g5s','g1'],place:'横断歩道を 左からわたる人',
  path:function(){ var p=walk(10,-4.2,-55.5,6.8,-55.5,1.3); p.unshift({t:0,x:-4.2,z:-55.5}); return p; },yaw:Math.PI/2,
  blind:'背が低いと、ボンネットのかげに かくれて見えないよ。'},
 {id:'crossRL',card:'横断歩道を 右からわたる',types:['g1','g5s'],place:'横断歩道を 右からわたる人',
  path:function(){ var p=walk(9,6.8,-54.5,-4.2,-54.5,1.15); p.unshift({t:0,x:6.8,z:-54.5}); return p; },yaw:-Math.PI/2,
  blind:'背が低いと、ボンネットのかげに かくれて見えないよ。'},
 {id:'oncomingBike',card:'むこうから来る自転車',types:['bike'],place:'むこうから来る自転車',
  path:function(){ return walk(0,3.4,-100,3.4,30,4.5); },
  blind:'右がわを すれちがって、ミラーにも うつらなかったよ。'},
 {id:'parkedCrouch',card:'とめてある車のそば',types:['g5c'],place:'とめてある車のかげ',
  path:function(){ return stay(-7.0,-80.6); },yaw:Math.PI/2,
  blind:'とめてある車のかげに しゃがむと、運転席からは ぜんぜん見えないよ。'},
 {id:'endSide',card:'車の左よこ（さいごに止まったとき）',near:true,types:['g1','g5s'],place:'さいごに 塀のかげから 車の左よこへ出てきた子',
  path:function(c,s){ var z=-s.d2+GATE.end, p=walk(26,GATE.yard,z,-2.5,z,1.3); p.unshift({t:0,x:GATE.yard,z:z}); return p; },yaw:-Math.PI/2,
  blind:'塀（へい）のかげから 出てきて、止まった車のすぐよこに来たよ。すぐよこは 前の窓にも ミラーにも 入らない 死角だよ。'},
 {id:'endRight',card:'右の歩道（さいごに止まったとき）',types:['g5s'],place:'さいごの場所の 右の歩道',
  path:function(c,s){ return stay(5.4,-s.d2-6); },yaw:-Math.PI/2,
  blind:'右ななめ前の はなれた所でも、ピラー（まどわく）のかげに かくれることがあるよ。'}
];
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var s=a[i];a[i]=a[j];a[j]=s; } return a; }
function makePlan(){
  var n=3+Math.floor(Math.random()*6);
  var near=shuffle(TPL.filter(function(t){return t.near;})), rest=shuffle(TPL.filter(function(t){return t!==near[0];}));
  var chosen=[near[0]].concat(rest.slice(0,n-1)), unused=rest.slice(n-1);
  var decoys=unused.slice(0,Math.min(unused.length,Math.max(3,8-n)));
  var colors=shuffle(SHIRT_CSS.map(function(c,i){return i;}));
  var people=shuffle(chosen).map(function(t,i){ return {tpl:t,type:pick(t.types),ci:colors[i]}; });
  return {people:people,decoys:decoys.map(function(t,i){ return {tpl:t,type:pick(t.types),ci:colors[n+i]}; })};
}
function pathAt(path,t,out){
  var a=path[0];
  if(t<=a.t||path.length===1){ out.x=a.x; out.z=a.z; out.dx=path.length>1?path[1].x-a.x:0; out.dz=path.length>1?path[1].z-a.z:0; out.moving=false; return out; }
  for(var i=1;i<path.length;i++){
    var b=path[i];
    if(t<=b.t){ var u=(t-a.t)/(b.t-a.t); out.x=a.x+(b.x-a.x)*u; out.z=a.z+(b.z-a.z)*u; out.dx=b.x-a.x; out.dz=b.z-a.z; out.moving=(out.dx||out.dz)?true:false; return out; }
    a=b;
  }
  var p=path[path.length-2]; out.x=a.x; out.z=a.z; out.dx=a.x-p.x; out.dz=a.z-p.z; out.moving=false; return out;
}

/* ---------- state ---------- */
var S={phase:'select',view:'top',carKey:'kei',people:[],showMap:true,mapH:'g1',t:0,playing:false,speed:1,cands:[],answered:false,dirty:true};
var peopleRoot=new T.Group(); scene.add(peopleRoot);
var mapTex=null, mapPlane=null, MAPC=null;
var MAP={x0:-10,x1:10,z0:-12,z1:12,cell:0.25};
function setupMap(){
  var cw=(MAP.x1-MAP.x0)/MAP.cell, ch=(MAP.z1-MAP.z0)/MAP.cell;
  MAPC=document.createElement('canvas'); MAPC.width=cw; MAPC.height=ch;
  mapTex=new T.CanvasTexture(MAPC); mapTex.colorSpace=T.SRGBColorSpace; mapTex.magFilter=T.LinearFilter; mapTex.minFilter=T.LinearFilter;
  mapPlane=new T.Mesh(new T.PlaneGeometry(MAP.x1-MAP.x0,MAP.z1-MAP.z0),new T.MeshBasicMaterial({map:mapTex,transparent:true,depthWrite:false,fog:false}));
  mapPlane.rotation.x=-Math.PI/2; mapPlane.position.set((MAP.x0+MAP.x1)/2,0.17,(MAP.z0+MAP.z1)/2); mapPlane.renderOrder=5; mapPlane.visible=false; scene.add(mapPlane);
}
setupMap();
var MAPCOL={front:'rgba(33,150,243,0.55)',side:'rgba(76,175,80,0.58)',room:'rgba(255,214,10,0.65)',none:'rgba(244,40,40,0.62)'};
var _hp=new T.Vector3(), _cp=new T.Vector3();
function computeMap(){
  if(!car) return;
  occCarOnly=true;
  var ctx=MAPC.getContext('2d'); ctx.clearRect(0,0,MAPC.width,MAPC.height);
  var def=PT[S.mapH], hy=def.head[1], cy=def.chest[1], V_=car.views, fp=car.fp;
  var cw=MAPC.width, ch=MAPC.height;
  for(var r=0;r<ch;r++){
    var z=MAP.z0+(r+0.5)*MAP.cell;
    for(var c=0;c<cw;c++){
      var x=MAP.x0+(c+0.5)*MAP.cell;
      if(x>fp.x0&&x<fp.x1&&z>fp.z0&&z<fp.z1) continue;
      _hp.set(x,hy,z); _cp.set(x,cy,z);
      var col;
      if(ptVisible(V_.front,_hp)&&ptVisible(V_.front,_cp)) col=MAPCOL.front;
      else if((ptVisible(V_.left,_hp)&&ptVisible(V_.left,_cp))||(ptVisible(V_.right,_hp)&&ptVisible(V_.right,_cp))) col=MAPCOL.side;
      else if(ptVisible(V_.room,_hp)&&ptVisible(V_.room,_cp)) col=MAPCOL.room;
      else col=MAPCOL.none;
      ctx.fillStyle=col; ctx.fillRect(c,r,1,1);
    }
  }
  occCarOnly=false;
  mapTex.needsUpdate=true;
}

/* ---------- people ---------- */
var ringGeo=new T.RingGeometry(0.5,0.62,40);
var VIEW_KEYS=['front','left','right','room'], VIEW_BIT={front:1,left:2,right:4,room:8};
var SEEN_DIST=20, SEEN_MIN=10;
function addPerson(type,li,ci,tpl,path){
  var def=PT[type], g=new T.Group();
  var model=buildModel(type,SHIRTS[ci]); g.add(model);
  var ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xff8a1f,side:T.DoubleSide,transparent:true,opacity:0.95,depthWrite:false}));
  ring.rotation.x=-Math.PI/2; ring.position.y=0.2; ring.renderOrder=6; ring.visible=false; g.add(ring);
  var sp=new T.Sprite(new T.SpriteMaterial({map:labelTexture(LETTERS[li],SHIRT_CSS[ci]),depthTest:false,transparent:true,fog:false}));
  sp.scale.set(0.8,0.8,1); sp.position.y=def.labelY+0.2; sp.renderOrder=20; sp.visible=false; g.add(sp);
  peopleRoot.add(g);
  var p={type:type,li:li,ci:ci,picked:false,tpl:tpl,path:path,yaw:tpl.yaw||0,group:g,model:model,ring:ring,sprite:sp,mark:null,bits:null,seen:false,views:0,tClose:0,tFirst:-1};
  S.people.push(p); return p;
}
function clearPeople(){ S.people.forEach(function(p){ peopleRoot.remove(p.group); }); S.people=[]; }
function setSprite(p,mark){
  p.sprite.material.map=labelTexture(LETTERS[p.li],SHIRT_CSS[p.ci],mark); p.sprite.material.needsUpdate=true; p.mark=mark;
}
var _pp={x:0,z:0,dx:0,dz:0,moving:false};
function personPose(p,t){
  pathAt(p.path,t,_pp);
  var yaw=(_pp.dx||_pp.dz)&&(_pp.moving||p.tpl.yaw===undefined)?Math.atan2(_pp.dx,_pp.dz):p.yaw;
  return {x:_pp.x,z:_pp.z,yaw:yaw,moving:_pp.moving};
}
var _lp=new T.Vector3(), _lp2=new T.Vector3();
function localPt(def,pose,d,key,out){
  var o=def[key], c=Math.cos(pose.yaw), s=Math.sin(pose.yaw);
  return out.set(pose.x+o[0]*c+o[2]*s, o[1], pose.z+d-o[0]*s+o[2]*c);
}
function computeVisibility(){
  var n=Math.round(DRIVE_T/DT)+1;
  S.people.forEach(function(p){ p.bits=new Uint8Array(n); p.seen=false; p.views=0; p.tFirst=-1; });
  var best=S.people.map(function(){return 1e9;}), cnt=S.people.map(function(){return 0;});
  for(var i=0;i<n;i++){
    var t=i*DT, d=carD(t); occShift=d;
    S.people.forEach(function(p,k){
      var pose=personPose(p,t), def=PT[p.type];
      var dist=Math.hypot(pose.x,pose.z+d);
      if(dist<best[k]){ best[k]=dist; p.tClose=t; }
      if(dist>SEEN_DIST) return;
      localPt(def,pose,d,'head',_lp); localPt(def,pose,d,'chest',_lp2);
      var b=0;
      VIEW_KEYS.forEach(function(v){ var vw=car.views[v]; if(ptVisible(vw,_lp)&&ptVisible(vw,_lp2)) b|=VIEW_BIT[v]; });
      p.bits[i]=b;
      if(b){ cnt[k]++; p.views|=b; if(p.tFirst<0) p.tFirst=t; }
    });
  }
  S.people.forEach(function(p,k){ p.seen=cnt[k]>=SEEN_MIN; if(!p.seen) p.views=0; });
  occShift=0;
}
function viewNames(bits){ var a=[]; VIEW_KEYS.forEach(function(v){ if(bits&VIEW_BIT[v]) a.push(car.views[v].label); }); return a; }
function applyTime(t){
  var d=carD(t);
  worldRoot.position.z=d; peopleRoot.position.z=d;
  S.people.forEach(function(p){
    var pose=personPose(p,t);
    p.group.position.set(pose.x,0,pose.z); p.group.rotation.y=pose.yaw;
    p.model.position.y=pose.moving&&p.type!=='bike'?Math.abs(Math.sin(t*9+p.li))*0.03:0;
  });
}
function sampleBits(p,t){ if(!p.bits) return 0; var i=Math.max(0,Math.min(p.bits.length-1,Math.round(t/DT))); return p.bits[i]; }
function setCar(key){
  if(car){ carRoot.remove(car.group); }
  car=buildCar(key); S.carKey=key; carRoot.add(car.group); buildStreet();
  rebuildOcc(); computeMap(); layoutMirrors(); S.dirty=true;
}
