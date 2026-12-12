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

/* ---------- occlusion (the same boxes that are drawn) ---------- */
/* The car never moves: the street scrolls by occShift along +z, so street
   occluders are stored in street coordinates and the ray is shifted back. */
var OCC=[], OCCW=[], occShift=0, occCarOnly=false;
function grabOcc(root,list){
  root.traverse(function(o){
    if(o.userData&&o.userData.occ&&o.geometry&&o.geometry.parameters){
      var p=o.geometry.parameters;
      list.push({inv:new T.Matrix4().copy(o.matrixWorld).invert(),hx:p.width/2,hy:p.height/2,hz:p.depth/2});
    }
  });
}
function rebuildOcc(){
  OCC.length=0; OCCW.length=0;
  carRoot.updateMatrixWorld(true); grabOcc(carRoot,OCC);
  var wz=worldRoot.position.z; worldRoot.position.z=0; worldRoot.updateMatrixWorld(true);
  grabOcc(worldRoot,OCCW);
  worldRoot.position.z=wz; worldRoot.updateMatrixWorld(true);
}
var _a=new T.Vector3(), _b=new T.Vector3(), _s0=new T.Vector3(), _s1=new T.Vector3();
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
  var i;
  for(i=0;i<OCC.length;i++) if(boxHit(OCC[i],p0,p1)) return true;
  if(occCarOnly||!OCCW.length) return false;
  _s0.copy(p0); _s0.z-=occShift; _s1.copy(p1); _s1.z-=occShift;
  for(i=0;i<OCCW.length;i++) if(boxHit(OCCW[i],_s0,_s1)) return true;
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

/* ---------- people ---------- */
var SHIRT_CSS=['#e63946','#1e88e5','#43a047','#8e24aa','#fb8c00','#00897b','#f06292','#6d4c41','#fdd835','#00bcd4','#37474f','#f5f5f5'];
var SHIRT_NAME=['赤い','青い','緑の','むらさきの','オレンジの','青みどりの','ピンクの','茶色の','黄色い','水色の','黒い','白い'];
var SHIRTS=SHIRT_CSS.map(function(c){ return parseInt(c.slice(1),16); });
var LETTERS='ABCDEFGHIJKL';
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
function buildCrouch(shirt){
  var g=new T.Group();
  bx(g,0.1,0.05,0.18,-0.08,0.025,0.2,0x222222); bx(g,0.1,0.05,0.18,0.08,0.025,0.2,0x222222);
  bx(g,0.11,0.3,0.11,-0.08,0.2,0.16,0x2c3e72); bx(g,0.11,0.3,0.11,0.08,0.2,0.16,0x2c3e72);
  bx(g,0.12,0.12,0.36,-0.08,0.36,-0.01,0x2c3e72); bx(g,0.12,0.12,0.36,0.08,0.36,-0.01,0x2c3e72);
  bx(g,0.32,0.16,0.2,0,0.32,-0.17,0x2c3e72);
  var tor=bx(g,0.33,0.44,0.19,0,0.55,-0.12,shirt); tor.rotation.x=0.45;
  var pk=bx(g,0.28,0.32,0.14,0,0.6,-0.3,0x222222); pk.rotation.x=0.45;
  var a1=bx(g,0.08,0.4,0.08,-0.21,0.4,0.08,shirt); a1.rotation.x=0.85; var a2=bx(g,0.08,0.4,0.08,0.21,0.4,0.08,shirt); a2.rotation.x=0.85;
  var head=new T.Mesh(new T.SphereGeometry(0.11,16,12),lam(0xf2c9a0)); head.position.set(0,0.68,0.1); g.add(head);
  var hair=new T.Mesh(new T.SphereGeometry(0.117,16,10,0,Math.PI*2,0,Math.PI*0.55),lam(0x2b2118)); hair.position.set(0,0.685,0.09); g.add(hair);
  var ball=new T.Mesh(new T.SphereGeometry(0.09,14,10),lam(0xff7a00)); ball.position.set(0,0.09,0.42); g.add(ball);
  return g;
}
function buildBike(shirt){
  var g=new T.Group(), frame=0x1e88e5;
  [-0.55,0.55].forEach(function(z){ var w=new T.Mesh(new T.TorusGeometry(0.33,0.03,8,28),lam(0x1a1a1a)); w.rotation.y=Math.PI/2; w.position.set(0,0.34,z); g.add(w); });
  bbar(g,V(0,0.34,-0.55),V(0,0.32,-0.05),0.035,frame);
  bbar(g,V(0,0.32,-0.05),V(0,0.86,-0.22),0.035,frame);
  bbar(g,V(0,0.86,-0.22),V(0,0.82,0.4),0.035,frame);
  bbar(g,V(0,0.32,-0.05),V(0,0.8,0.4),0.035,frame);
  bbar(g,V(0,0.34,-0.55),V(0,0.86,-0.22),0.03,frame);
  bbar(g,V(0,0.82,0.4),V(0,0.34,0.55),0.035,frame);
  bx(g,0.5,0.03,0.03,0,0.98,0.42,0x222222);
  bx(g,0.13,0.04,0.22,0,0.9,-0.24,0x222222);
  [-1,1].forEach(function(s){
    bbar(g,V(s*0.11,0.86,-0.22),V(s*0.11,0.5,0.0),0.1,0x2c3e72);
    bbar(g,V(s*0.11,0.5,0.0),V(s*0.11,0.3,-0.02),0.085,0x2c3e72);
    bbar(g,V(s*0.17,1.15,0.1),V(s*0.22,0.98,0.42),0.07,shirt);
  });
  bbar(g,V(0,0.9,-0.2),V(0,1.2,0.1),0.24,shirt);
  var head=new T.Mesh(new T.SphereGeometry(0.105,16,12),lam(0xf2c9a0)); head.position.set(0,1.33,0.16); g.add(head);
  var helm=new T.Mesh(new T.SphereGeometry(0.125,16,10,0,Math.PI*2,0,Math.PI*0.6),lam(0xffffff)); helm.position.set(0,1.35,0.15); g.add(helm);
  return g;
}
var PT={
  g5s:{name:'5年生（立つ）',short:'5年生',head:[0,1.35,0],chest:[0,1.04,0],hit:[0.7,1.55,0.7,0.78],labelY:1.85},
  g5c:{name:'5年生（しゃがむ）',short:'5年生（しゃがむ）',head:[0,0.70,0.1],chest:[0,0.52,-0.08],hit:[0.8,0.95,1.0,0.47],labelY:1.3},
  g1:{name:'1年生',short:'1年生',head:[0,1.05,0],chest:[0,0.83,0],hit:[0.6,1.25,0.6,0.62],labelY:1.6},
  bike:{name:'自転車の子',short:'自転車の子',head:[0,1.33,0.16],chest:[0,1.08,0.0],hit:[0.7,1.6,2.0,0.8],labelY:2.0}
};
function buildModel(type,shirt){
  if(type==='g5s') return buildStand(shirt,1,false,0x222222);
  if(type==='g1') return buildStand(shirt,1.15/1.45,true,0xc62828);
  if(type==='g5c') return buildCrouch(shirt);
  return buildBike(shirt);
}
function inkOn(css){ var v=parseInt(css.slice(1),16); return ((v>>16)*0.3+((v>>8)&255)*0.59+(v&255)*0.11)>170?'#222':'#fff'; }
function labelTexture(letter,color,mark){
  var c=document.createElement('canvas'); c.width=c.height=96; var x=c.getContext('2d');
  x.beginPath(); x.arc(48,48,38,0,7); x.fillStyle=color; x.fill(); x.lineWidth=7; x.strokeStyle='#fff'; x.stroke();
  x.fillStyle=inkOn(color); x.font='bold 46px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(letter,48,52);
  if(mark){ x.beginPath(); x.arc(74,22,20,0,7); x.fillStyle=mark==='ok'?'#2e9e4d':'#d3302f'; x.fill(); x.lineWidth=4; x.strokeStyle='#fff'; x.stroke();
    x.fillStyle='#fff'; x.font='bold 26px sans-serif'; x.fillText(mark==='ok'?'○':'×',74,24); }
  var t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t;
}

/* ---------- cars ---------- */
var CARS={
 kei:{name:'軽自動車（けいじどうしゃ）',emoji:'🚗',note:'小さくて 死角もせまめ',
   L:3.4,W:1.48,H:1.65,color:0xf4c542,roof:0xf4c542,hoodH:0.80,zc:-1.2,zr:-0.80,belt:0.95,rearBelt:0.93,rearStart:1.05,
   eye:[0.32,1.17,0.0],room:[0,1.34,-0.40],mirY:1.0,mirZ:-0.62,mirOut:0.12,wr:0.28,wb:2.3,
   side:{hf:30,vf:22,yaw:8,pitch:-8},rm:{hf:40,vf:11,pitch:-3},pillar:0.08,sideAspect:1.36,mirW:'12%'},
 van:{name:'ミニバン／SUV',emoji:'🚐',note:'高くて ボンネット前・後ろが見えにくい',
   L:4.7,W:1.8,H:1.95,color:0xe9edf2,roof:0xe9edf2,hoodH:1.0,zc:-1.75,zr:-1.12,belt:1.08,rearBelt:1.07,rearStart:1.6,
   eye:[0.40,1.30,0.05],room:[0,1.47,-0.28],mirY:1.12,mirZ:-0.95,mirOut:0.13,wr:0.34,wb:2.8,
   side:{hf:30,vf:22,yaw:8,pitch:-8},rm:{hf:40,vf:11,pitch:-3},pillar:0.12,sideAspect:1.36,mirW:'12%'},
 truck:{name:'トラック',emoji:'🚚',note:'運転席が高くて 死角が とても大きい',
   L:7.0,W:2.3,H:3.1,color:0xf0f0f0,roof:0xf0f0f0,hoodH:1.55,zc:-3.5,zr:-3.4,belt:1.75,rearBelt:1.0,rearStart:3.5,
   eye:[0.5,2.05,-2.75],room:[0,2.3,-3.05],mirY:2.0,mirZ:-3.1,mirOut:0.2,wr:0.5,wb:4.2,
   side:{hf:20,vf:30,yaw:9,pitch:-12},rm:{hf:40,vf:11,pitch:-3},pillar:0.1,sideAspect:0.7,mirW:'7.5%'}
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
