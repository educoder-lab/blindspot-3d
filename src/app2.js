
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
var S={phase:'car',carKey:'kei',results:{},showResult:true,dirty:true,redraw:true};
var CAR_ORDER=['kei','van','truck'];
var topOnly=new T.Group(); scene.add(topOnly);

/* ---------- tiles ---------- */
var TILE=1.5, FRONT_ROWS=3, REAR_ROWS=4;
var tileRoot=new T.Group(); topOnly.add(tileRoot);
var tileGeo=new T.PlaneGeometry(TILE-0.06,TILE-0.06);
var G=null;
var _hp=new T.Vector3(), _cp=new T.Vector3();
function seenBy(view){ return ptVisible(view,_hp)||ptVisible(view,_cp); }
/* Which view shows a 1st grader standing at (x,z): 'front' | 'side' | 'room' | '' (blind). */
function viewAt(x,z){
  var def=PT.g1, V_=car.views;
  _hp.set(x+def.head[0],def.head[1],z+def.head[2]); _cp.set(x+def.chest[0],def.chest[1],z+def.chest[2]);
  if(seenBy(V_.front)) return 'front';
  if(seenBy(V_.left)||seenBy(V_.right)) return 'side';
  if(seenBy(V_.room)) return 'room';
  return '';
}
function buildTiles(){
  while(tileRoot.children.length) tileRoot.remove(tileRoot.children[0]);
  var P=car.P, fp=car.fp;
  var cols=car.key==='truck'?7:5, carRows=Math.ceil(P.L/TILE), rows=FRONT_ROWS+carRows+REAR_ROWS;
  var x0=-cols*TILE/2, z0=-carRows*TILE/2-FRONT_ROWS*TILE;
  var tiles=[];
  for(var r=0;r<rows;r++) for(var c=0;c<cols;c++){
    var x=x0+(c+0.5)*TILE, z=z0+(r+0.5)*TILE;
    var t={i:tiles.length,r:r,c:c,x:x,z:z,under:x>fp.x0&&x<fp.x1&&z>fp.z0&&z<fp.z1,via:'',vis:false,sel:false,mesh:null};
    if(!t.under){
      t.via=viewAt(x,z); t.vis=!!t.via;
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
function tileKind(t){
  if(S.phase==='reveal') return t.sel===t.vis?'ok':(t.sel?'danger':'miss');
  return t.sel?'sel':'none';
}
function paintTiles(){ G.tiles.forEach(function(t){ if(t.mesh) t.mesh.material=TILE_MAT[tileKind(t)]; }); S.redraw=true; }
function setSel(t,v){ if(!t||t.under||t.sel===v) return; t.sel=v; t.mesh.material=TILE_MAT[tileKind(t)]; S.redraw=true; }
function selCount(){ var n=0; G.tiles.forEach(function(t){ if(t.sel&&!t.under) n++; }); return n; }
function scoreStage(){
  var s={n:0,ok:0,danger:0,miss:0,blind:0,sel:0};
  G.tiles.forEach(function(t){
    if(t.under) return;
    s.n++; if(!t.vis) s.blind++; if(t.sel) s.sel++;
    if(t.sel===t.vis) s.ok++; else if(t.sel) s.danger++; else s.miss++;
  });
  s.area=s.blind*TILE*TILE;
  return s;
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
function startTile(){ return nearestTile(-car.P.W/2-1.6,-car.P.L/2-2.2); }

function setCar(key){
  if(car) carRoot.remove(car.group);
  car=buildCar(key); S.carKey=key; carRoot.add(car.group);
  rebuildOcc(); buildTiles(); computeMap();
  setProbeTile(startTile(),true);
  layoutMirrors(); S.dirty=true; S.redraw=true;
}
