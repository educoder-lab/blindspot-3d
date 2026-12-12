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
