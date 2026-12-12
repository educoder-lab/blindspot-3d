
/* ---------- scenery ---------- */
var worldRoot=new T.Group(); scene.add(worldRoot);
var seed=7; function rnd(){ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }
function flat(parent,w,d,x,z,color,y){ var m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:color})); m.rotation.x=-Math.PI/2; m.position.set(x,y||0.012,z); parent.add(m); return m; }
function addHouse(parent,x,z,ry){
  var g=new T.Group(); var cols=[0xf3e5d0,0xdfeaf5,0xf6dcdc,0xe6efd9];
  bx(g,7+rnd()*3,4.2,6+rnd()*2,0,2.1,0,cols[Math.floor(rnd()*4)]);
  var roof=bx(g,8.4,0.5,7.4,0,4.5,0,0x8a4b3a); g.position.set(x,0,z); g.rotation.y=ry||0; parent.add(g);
}
function addTree(parent,x,z){
  var g=new T.Group(); bx(g,0.35,2.2,0.35,0,1.1,0,0x7a5230);
  var c=new T.Mesh(new T.ConeGeometry(1.6,3.8,10),lam(0x2f8f4e)); c.position.y=3.7; g.add(c); g.position.set(x,0,z); parent.add(g);
}
function buildScenery(kind){
  while(worldRoot.children.length){ worldRoot.remove(worldRoot.children[0]); }
  seed=7;
  var gcol=kind==='free'?0xaeb3ba:(kind==='drive'?0xc3beb3:0x8e939a);
  var gm=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshBasicMaterial({color:gcol})); gm.rotation.x=-Math.PI/2; worldRoot.add(gm);
  var grid=new T.GridHelper(40,40,0x7b828b,0x9aa1a9); grid.position.y=0.008; grid.material.transparent=true; grid.material.opacity=kind==='free'?0.55:0.3; worldRoot.add(grid);
  var i,a,r;
  for(i=0;i<14;i++){ a=i/14*Math.PI*2+0.2; r=26+rnd()*8; addHouse(worldRoot,Math.cos(a)*r,Math.sin(a)*r,-a+Math.PI/2); }
  for(i=0;i<16;i++){ a=i/16*Math.PI*2+0.1+rnd()*0.2; r=18+rnd()*5; addTree(worldRoot,Math.cos(a)*r,Math.sin(a)*r); }
  if(kind==='parking'){
    [-3.75,-1.25,1.25,3.75].forEach(function(x){ flat(worldRoot,0.1,5.2,x,0,0xffffff); });
    flat(worldRoot,7.6,0.1,0,-2.6,0xffffff);
    [-2.5,2.5].forEach(function(x,k){
      var n=new T.Group();
      var b=bx(n,1.7,0.8,3.9,0,0.7,0,k?0x4f7fcf:0xc0392b); b.userData.occ=true;
      var c=bx(n,1.55,0.6,2.2,0,1.4,0.2,k?0x4f7fcf:0xc0392b); c.userData.occ=true;
      bx(n,1.5,0.5,0.1,0,1.4,-0.9,0x9fd3ea);
      [-1,1].forEach(function(s){[-1,1].forEach(function(t){ var w=new T.Mesh(new T.CylinderGeometry(0.3,0.3,0.2,14),lam(0x1d1f24)); w.rotation.z=Math.PI/2; w.position.set(s*0.8,0.3,t*1.25); n.add(w); }); });
      n.position.set(x,0,0); worldRoot.add(n);
    });
    bx(worldRoot,12,0.5,0.4,0,0.25,-3.2,0x9aa0a6);
  }
  if(kind==='cross'){
    for(var cx=-8;cx<=8;cx+=1.0){ flat(worldRoot,0.5,3.0,cx,-6.8,0xffffff); }
    flat(worldRoot,8,0.35,-0.1,-4.6,0xffffff);
    flat(worldRoot,0.12,40,0,3,0xf2c230); flat(worldRoot,0.12,40,0.25,3,0xf2c230);
    var sw1=bx(worldRoot,6,0.14,40,-9.0,0.07,0,0xd9d9d3); var sw2=bx(worldRoot,6,0.14,40,10.0,0.07,0,0xd9d9d3);
    bx(worldRoot,0.15,4.2,0.15,-6.3,2.1,-4.4,0x555b63); bx(worldRoot,0.5,1.4,0.35,-6.3,4.0,-4.4,0x333);
    var sg=new T.Mesh(new T.SphereGeometry(0.17,10,8),lam(0xff3030)); sg.position.set(-6.3,4.45,-4.2); worldRoot.add(sg);
  }
  if(kind==='drive'){
    bx(worldRoot,16,4.0,0.5,0,2.0,-10.5,0xf3e5d0); bx(worldRoot,16.5,0.5,1.0,0,4.2,-10.5,0x8a4b3a);
    bx(worldRoot,4,3,0.1,0,1.5,-10.2,0x8f99a3);
    bx(worldRoot,5,0.8,0.3,-8,0.4,-6,0x9a7b5b); 
    flat(worldRoot,8,0.1,0,-8,0xf2c230);
  }
  rebuildOcc();
}

/* ---------- state ---------- */
var S={mode:'free',view:'top',carKey:'kei',people:[],sel:null,showMap:false,mapH:'g1',quiz:null,dirty:true};
var peopleRoot=new T.Group(); scene.add(peopleRoot);
var topOnly=[]; // objects only drawn in the top view
var mapTex=null, mapPlane=null, MAPC=null;
var MAP={x0:-10,x1:10,z0:-12,z1:12,cell:0.25};
function setupMap(){
  var cw=(MAP.x1-MAP.x0)/MAP.cell, ch=(MAP.z1-MAP.z0)/MAP.cell;
  MAPC=document.createElement('canvas'); MAPC.width=cw; MAPC.height=ch;
  mapTex=new T.CanvasTexture(MAPC); mapTex.colorSpace=T.SRGBColorSpace; mapTex.magFilter=T.LinearFilter; mapTex.minFilter=T.LinearFilter;
  mapPlane=new T.Mesh(new T.PlaneGeometry(MAP.x1-MAP.x0,MAP.z1-MAP.z0),new T.MeshBasicMaterial({map:mapTex,transparent:true,depthWrite:false}));
  mapPlane.rotation.x=-Math.PI/2; mapPlane.position.set((MAP.x0+MAP.x1)/2,0.03,(MAP.z0+MAP.z1)/2); mapPlane.visible=false; scene.add(mapPlane);
}
setupMap();
var MAPCOL={front:'rgba(33,150,243,0.55)',side:'rgba(76,175,80,0.58)',room:'rgba(255,214,10,0.65)',none:'rgba(244,40,40,0.62)'};
var _hp=new T.Vector3(), _cp=new T.Vector3();
function computeMap(){
  if(!car) return;
  var ctx=MAPC.getContext('2d'); ctx.clearRect(0,0,MAPC.width,MAPC.height);
  var def=PT[S.mapH], hy=def.head[1], cy=def.chest[1], V_=car.views, fp=car.fp;
  var cw=MAPC.width, ch=MAPC.height;
  for(var r=0;r<ch;r++){
    var z=MAP.z0+(r+0.5)*MAP.cell;
    for(var c=0;c<cw;c++){
      var x=MAP.x0+(c+0.5)*MAP.cell;
      if(x>fp.x0&&x<fp.x1&&z>fp.z0&&z<fp.z1) continue;
      _hp.set(x,hy,z); _cp.set(x,cy,z);
      var col=null;
      if(ptVisible(V_.front,_hp)&&ptVisible(V_.front,_cp)) col=MAPCOL.front;
      else if((ptVisible(V_.left,_hp)&&ptVisible(V_.left,_cp))||(ptVisible(V_.right,_hp)&&ptVisible(V_.right,_cp))) col=MAPCOL.side;
      else if(ptVisible(V_.room,_hp)&&ptVisible(V_.room,_cp)) col=MAPCOL.room;
      else col=MAPCOL.none;
      ctx.fillStyle=col; ctx.fillRect(c,r,1,1);
    }
  }
  mapTex.needsUpdate=true;
}

/* ---------- people management ---------- */
var hitMat=new T.MeshBasicMaterial({visible:false});
var ringGeo=new T.RingGeometry(0.5,0.62,40);
var uid=1;
function freeLetter(){ var used={}; S.people.forEach(function(p){used[p.li]=1;}); for(var i=0;i<8;i++){ if(!used[i]) return i; } return -1; }
function addPerson(type,x,z,yaw,opt){
  opt=opt||{};
  var li=freeLetter(); if(li<0) return null;
  var def=PT[type], g=new T.Group();
  var model=buildModel(type,SHIRTS[li]); g.add(model);
  var h=def.hit, hm=new T.Mesh(new T.BoxGeometry(h[0],h[1],h[2]),hitMat); hm.position.y=h[3]; g.add(hm);
  var ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xff8a1f,side:T.DoubleSide,transparent:true,opacity:0.95,depthWrite:false}));
  ring.rotation.x=-Math.PI/2; ring.position.y=0.045; ring.visible=false; g.add(ring);
  var sp=new T.Sprite(new T.SpriteMaterial({map:labelTexture(LETTERS[li],SHIRT_CSS[li]),depthTest:false,transparent:true}));
  sp.scale.set(0.62,0.62,1); sp.position.y=def.labelY; sp.renderOrder=20; g.add(sp);
  g.position.set(x,0,z); g.rotation.y=yaw||0;
  peopleRoot.add(g);
  var p={id:uid++,model:model,type:type,group:g,hit:hm,ring:ring,sprite:sp,li:li,mark:null,picked:false,vis:null,locked:!!opt.locked,why:opt.why||'',ok:opt.ok||''};
  hm.userData.pid=p.id;
  topOnly.push(ring,sp);
  S.people.push(p); evalPerson(p); S.dirty=true; return p;
}
function removePerson(p){
  peopleRoot.remove(p.group);
  S.people=S.people.filter(function(q){return q!==p;});
  topOnly=topOnly.filter(function(o){return o!==p.ring&&o!==p.sprite;});
  if(S.sel===p) S.sel=null; S.dirty=true;
}
function clearPeople(){ S.people.slice().forEach(removePerson); S.sel=null; }
function selectPerson(p){
  S.sel=p;
  if(p&&(S.mode==='free'||(S.quiz&&S.quiz.checked))){ var m=(p.type==='bike')?'g5s':p.type; if(m!==S.mapH){ S.mapH=m; computeMap(); } }
}
function personById(id){ for(var i=0;i<S.people.length;i++) if(S.people[i].id===id) return S.people[i]; return null; }
function setSprite(p,mark){
  p.sprite.material.map=labelTexture(LETTERS[p.li],SHIRT_CSS[p.li],mark); p.sprite.material.needsUpdate=true; p.mark=mark;
}
function changeType(p,type){
  p.group.remove(p.model); p.model=buildModel(type,SHIRTS[p.li]); p.group.add(p.model);
  var def=PT[type],h=def.hit; p.hit.geometry.dispose(); p.hit.geometry=new T.BoxGeometry(h[0],h[1],h[2]); p.hit.position.y=h[3];
  p.sprite.position.y=def.labelY; p.type=type; evalPerson(p); S.dirty=true;
}
var _pw=new T.Vector3(), _pw2=new T.Vector3();
function evalPerson(p){
  if(!car) return;
  p.group.updateMatrixWorld(true);
  var d=PT[p.type];
  _pw.set(d.head[0],d.head[1],d.head[2]); p.group.localToWorld(_pw);
  _pw2.set(d.chest[0],d.chest[1],d.chest[2]); p.group.localToWorld(_pw2);
  var res={names:[],ids:[]}, any=false;
  ['front','left','right','room'].forEach(function(k){
    var v=car.views[k], s=ptVisible(v,_pw)&&ptVisible(v,_pw2);
    res[k]=s; if(s){any=true;res.names.push(v.label);res.ids.push(k);}
  });
  res.seen=any; p.vis=res;
}
function evalAll(){ S.people.forEach(evalPerson); S.dirty=true; }
function outsideCar(p){
  var fp=car.fp, x=p.group.position.x, z=p.group.position.z, m=0.45;
  if(x>fp.x0-m&&x<fp.x1+m&&z>fp.z0-m&&z<fp.z1+m){
    var dl=x-(fp.x0-m), dr=(fp.x1+m)-x, df=z-(fp.z0-m), db=(fp.z1+m)-z, mn=Math.min(dl,dr,df,db);
    if(mn===dl)x=fp.x0-m; else if(mn===dr)x=fp.x1+m; else if(mn===df)z=fp.z0-m; else z=fp.z1+m;
    p.group.position.x=x; p.group.position.z=z;
  }
  p.group.position.x=Math.max(-14,Math.min(14,p.group.position.x));
  p.group.position.z=Math.max(-16,Math.min(16,p.group.position.z));
}
function setCar(key){
  if(car){ carRoot.remove(car.group); }
  car=buildCar(key); S.carKey=key; carRoot.add(car.group);
  rebuildOcc(); S.people.forEach(function(p){outsideCar(p);}); evalAll(); computeMap(); layoutMirrors(); S.dirty=true;
}
var SPOTS=function(){ var f=car.fp; return [[0,f.z1+2.2],[0,f.z0-2.0],[f.x0-1.7,f.z1+1.2],[f.x1+1.7,f.z0-1.6],[f.x1+1.6,0],[f.x0-1.6,0],[f.x1+2.2,f.z1+2.6],[f.x0-2.2,f.z0-2.6],[0,f.z1+5]]; };
function addAtFree(type){
  var sp=SPOTS(), i, k;
  for(i=0;i<sp.length;i++){
    var ok=true; for(k=0;k<S.people.length;k++){ var q=S.people[k].group.position; if(Math.hypot(q.x-sp[i][0],q.z-sp[i][1])<1.0) ok=false; }
    if(ok){ var yaw=Math.atan2(-sp[i][0],-sp[i][1])+0; if(type==='bike') yaw=sp[i][0]>=0?-Math.PI/2:Math.PI/2; var p=addPerson(type,sp[i][0],sp[i][1],yaw); return p; }
  }
  return addPerson(type,(Math.random()-0.5)*6,car.fp.z1+3+Math.random()*3,Math.PI);
}
