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
var OCC=[];
function rebuildOcc(){
  scene.updateMatrixWorld(true);
  OCC.length=0;
  scene.traverse(function(o){
    if(o.userData&&o.userData.occ&&o.geometry&&o.geometry.parameters){
      var p=o.geometry.parameters;
      OCC.push({inv:new T.Matrix4().copy(o.matrixWorld).invert(),hx:p.width/2,hy:p.height/2,hz:p.depth/2});
    }
  });
}
var _a=new T.Vector3(), _b=new T.Vector3();
function segBlocked(p0,p1){
  for(var i=0;i<OCC.length;i++){
    var o=OCC[i];
    _a.copy(p0).applyMatrix4(o.inv); _b.copy(p1).applyMatrix4(o.inv);
    var t0=0,t1=0.985,hit=true;
    var h=[o.hx,o.hy,o.hz], a=[_a.x,_a.y,_a.z], b=[_b.x,_b.y,_b.z];
    for(var k=0;k<3;k++){
      var d=b[k]-a[k];
      if(Math.abs(d)<1e-9){ if(a[k]<-h[k]||a[k]>h[k]){hit=false;break;} }
      else{
        var ta=(-h[k]-a[k])/d, tb=(h[k]-a[k])/d;
        if(ta>tb){var s=ta;ta=tb;tb=s;}
        if(ta>t0)t0=ta; if(tb<t1)t1=tb;
        if(t0>t1){hit=false;break;}
      }
    }
    if(hit) return true;
  }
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
var SHIRTS=[0xe63946,0x1e88e5,0x43a047,0x8e24aa,0xfb8c00,0x00897b,0xd81b60,0x6d4c41];
var SHIRT_CSS=['#e63946','#1e88e5','#43a047','#8e24aa','#fb8c00','#00897b','#d81b60','#6d4c41'];
var LETTERS='ABCDEFGH';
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
function labelTexture(letter,color,mark){
  var c=document.createElement('canvas'); c.width=c.height=96; var x=c.getContext('2d');
  x.beginPath(); x.arc(48,48,38,0,7); x.fillStyle=color; x.fill(); x.lineWidth=7; x.strokeStyle='#fff'; x.stroke();
  x.fillStyle='#fff'; x.font='bold 46px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(letter,48,52);
  if(mark){ x.beginPath(); x.arc(74,22,20,0,7); x.fillStyle=mark==='ok'?'#2e9e4d':'#d3302f'; x.fill(); x.lineWidth=4; x.strokeStyle='#fff'; x.stroke();
    x.fillStyle='#fff'; x.font='bold 26px sans-serif'; x.fillText(mark==='ok'?'○':'×',74,24); }
  var t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t;
}

/* ---------- cars ---------- */
var CARS={
 kei:{name:'軽自動車（けいじどうしゃ）',emoji:'🚗',note:'小さくて 死角もせまめ',
   L:3.4,W:1.48,H:1.65,color:0xf4c542,roof:0xf4c542,hoodH:0.80,zc:-1.2,zr:-0.80,belt:0.95,rearBelt:0.93,rearStart:1.05,
   eye:[0.32,1.17,0.0],room:[0,1.34,-0.40],mirY:1.0,mirZ:-0.62,mirOut:0.12,wr:0.28,wb:2.3,
   side:{hf:30,vf:22,yaw:8,pitch:-8},rm:{hf:40,vf:11,pitch:-3},pillar:0.08,sideAspect:1.36,mirW:'21%'},
 van:{name:'ミニバン／SUV',emoji:'🚐',note:'高くて ボンネット前・後ろが見えにくい',
   L:4.7,W:1.8,H:1.95,color:0xe9edf2,roof:0xe9edf2,hoodH:1.0,zc:-1.75,zr:-1.12,belt:1.08,rearBelt:1.07,rearStart:1.6,
   eye:[0.40,1.30,0.05],room:[0,1.47,-0.28],mirY:1.12,mirZ:-0.95,mirOut:0.13,wr:0.34,wb:2.8,
   side:{hf:30,vf:22,yaw:8,pitch:-8},rm:{hf:40,vf:11,pitch:-3},pillar:0.12,sideAspect:1.36,mirW:'21%'},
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


/* ---------- modes ---------- */
function startFree(){
  S.mode='free'; S.quiz=null; S.view='top'; S.showMap=false;
  clearPeople(); buildScenery('free'); setCar(S.carKey);
  var f=car.fp;
  addPerson('g5s',0.0,f.z1+6.0,Math.PI);
  addPerson('g1',f.x0-2.0,f.z1+3.6,Math.PI);
  addPerson('bike',f.x1+2.3,f.z1+4.8,Math.PI/2*0+Math.PI);
  addPerson('g5c',0.1,f.z1+1.4,Math.PI);
  S.sel=null;
  setOrbit({theta:0.55,phi:60,dist:21,tx:0,tz:f.z1*0.45+1});
  setView('top'); evalAll(); refresh();
}
function startQuiz(i,keepScores){
  var Q=QUIZ[i];
  var old=(S.quiz&&keepScores)?S.quiz.scores:[];
  S.mode='quiz'; S.quiz={i:i,checked:false,done:false,scores:old}; S.view='top'; S.showMap=false;
  clearPeople(); buildScenery(Q.scenery); setCar(Q.car);
  Q.people.forEach(function(d){ addPerson(d.t,d.x,d.z,d.yaw,{locked:true,why:d.why,ok:d.ok}); });
  setOrbit({theta:Q.cam.theta,phi:Q.cam.phi,dist:Q.cam.dist,tx:0,tz:Q.cam.tz});
  S.sel=null; setView('top'); evalAll(); refresh();
}
function checkAnswer(){
  var q=S.quiz, good=0, miss=[];
  S.people.forEach(function(p){
    var blind=!p.vis.seen, ok=(p.picked===blind);
    if(ok) good++; else miss.push(LETTERS[p.li]+'（'+PT[p.type].name+'）は'+(blind?'死角（しかく）で見えていませんでした。':'運転手から見えていました。'));
  });
  q.scores[q.i]={good:good,n:S.people.length,miss:miss};
  q.checked=true; S.mapH='g1'; S.dirty=true;
  toast(good===S.people.length?'🎉 ぜんぶ せいかい！':good+' / '+S.people.length+' 人 せいかい');
}

/* ---------- input ---------- */
var raycaster=new T.Raycaster(), ground=new T.Plane(new T.Vector3(0,1,0),0), _gp=new T.Vector3();
function ray(cx,cy){
  var r=canvas.getBoundingClientRect();
  var cam=(S.view==='top')?topCam:drvCam; cam.updateMatrixWorld(true);
  raycaster.setFromCamera(new T.Vector2((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height*2-1)),cam);
}
function pickPerson(cx,cy){
  ray(cx,cy);
  var hits=raycaster.intersectObjects(S.people.map(function(p){return p.hit;}),false);
  if(!hits.length) return null;
  var id=hits[0].object.userData.pid; return personById(id);
}
var ptrs={}, gest=null;
function pcount(){ return Object.keys(ptrs).length; }
canvas.addEventListener('pointerdown',function(e){
  e.preventDefault(); try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  var n=pcount();
  if(n===1){
    var hit=pickPerson(e.clientX,e.clientY);
    gest={x0:e.clientX,y0:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,hit:hit,mode:null};
    if(S.view==='top'){
      if(hit&&S.mode==='free'&&!hit.locked){
        gest.mode='drag'; selectPerson(hit); ray(e.clientX,e.clientY);
        if(raycaster.ray.intersectPlane(ground,_gp)){ gest.ox=hit.group.position.x-_gp.x; gest.oz=hit.group.position.z-_gp.z; } else { gest.ox=0; gest.oz=0; }
        S.dirty=true;
      } else gest.mode='orbit';
    }
  } else if(n===2&&S.view==='top'){
    var k=Object.keys(ptrs), a=ptrs[k[0]], b=ptrs[k[1]];
    gest={mode:'pinch',d0:Math.hypot(a.x-b.x,a.y-b.y),dist0:orb.dist,moved:true,hit:null};
  }
});
canvas.addEventListener('pointermove',function(e){
  if(!ptrs[e.pointerId]) return;
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  if(!gest) return;
  if(gest.mode==='pinch'){
    var k=Object.keys(ptrs); if(k.length<2) return; var a=ptrs[k[0]], b=ptrs[k[1]];
    var d=Math.hypot(a.x-b.x,a.y-b.y); orb.dist=Math.max(4,Math.min(45,gest.dist0*gest.d0/Math.max(d,10))); applyOrbit(); return;
  }
  if(Math.hypot(e.clientX-gest.x0,e.clientY-gest.y0)>6) gest.moved=true;
  if(!gest.moved) return;
  if(gest.mode==='drag'&&gest.hit){
    ray(e.clientX,e.clientY);
    if(raycaster.ray.intersectPlane(ground,_gp)){
      var p=gest.hit; p.group.position.x=_gp.x+gest.ox; p.group.position.z=_gp.z+gest.oz; outsideCar(p); evalPerson(p); S.dirty=true;
    }
  } else if(gest.mode==='orbit'){
    orb.theta-=(e.clientX-gest.lx)*0.008; orb.phi=Math.max(0.35,Math.min(89*D2R,orb.phi+(e.clientY-gest.ly)*0.006)); applyOrbit();
  }
  gest.lx=e.clientX; gest.ly=e.clientY;
});
function endPtr(e){
  if(!ptrs[e.pointerId]) return;
  delete ptrs[e.pointerId];
  if(pcount()===0&&gest){
    if(!gest.moved&&gest.hit){
      var p=gest.hit;
      if(S.mode==='free'||(S.quiz&&S.quiz.checked)){ selectPerson(p); }
      else if(S.quiz&&!S.quiz.checked){ p.picked=!p.picked; }
      S.dirty=true;
    }
    gest=null;
  } else if(pcount()===1&&gest&&gest.mode==='pinch'){ gest=null; }
}
canvas.addEventListener('pointerup',endPtr); canvas.addEventListener('pointercancel',endPtr);
canvas.addEventListener('wheel',function(e){ if(S.view!=='top') return; e.preventDefault(); orb.dist=Math.max(4,Math.min(45,orb.dist*Math.exp(e.deltaY*0.001))); applyOrbit(); },{passive:false});
canvas.addEventListener('contextmenu',function(e){e.preventDefault();});

panel.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]'); if(!b) return;
  var act=b.getAttribute('data-act'), id=parseInt(b.getAttribute('data-id'),10), p=isNaN(id)?null:personById(id);
  if(act==='car'){ setCar(b.getAttribute('data-k')); }
  else if(act==='add'){ var np=addAtFree(b.getAttribute('data-t')); if(np){ selectPerson(np); evalAll(); } else toast('人は8人までだよ'); }
  else if(act==='sel'&&p){ selectPerson(p); }
  else if(act==='posture'&&S.sel){ changeType(S.sel,S.sel.type==='g5s'?'g5c':'g5s'); }
  else if(act==='rotl'&&S.sel){ S.sel.group.rotation.y+=Math.PI/4; evalPerson(S.sel); }
  else if(act==='rotr'&&S.sel){ S.sel.group.rotation.y-=Math.PI/4; evalPerson(S.sel); }
  else if(act==='del'&&S.sel){ removePerson(S.sel); }
  else if(act==='clear'){ clearPeople(); }
  else if(act==='pick'&&p&&S.quiz&&!S.quiz.checked){ p.picked=!p.picked; }
  else if(act==='pick'&&p){ selectPerson(p); }
  else if(act==='check'){ checkAnswer(); }
  else if(act==='gotoDrv'){ setView('driver'); }
  else if(act==='gotoMap'){ setView('top'); S.showMap=true; }
  else if(act==='next'){ if(S.quiz.i<QUIZ.length-1) startQuiz(S.quiz.i+1,true); else { S.quiz.done=true; S.people.forEach(function(p){p.ringOn=false;}); S.view='top'; S.showMap=false; S.dirty=true; } }
  else if(act==='restart'){ startQuiz(0,false); }
  else if(act==='toFree'){ startFree(); }
  S.dirty=true;
});
$('#tabFree').addEventListener('click',function(){ if(S.mode!=='free') startFree(); });
$('#tabQuiz').addEventListener('click',function(){ if(S.mode!=='quiz') startQuiz(0,false); });
$('#vTop').addEventListener('click',function(){ setView('top'); });
$('#vDrv').addEventListener('click',function(){ setView('driver'); });
$('#mapOn').addEventListener('change',function(e){ S.showMap=e.target.checked; S.dirty=true; });
$('#mapCtl').addEventListener('click',function(e){ var b=e.target.closest('[data-mh]'); if(!b) return; S.mapH=b.getAttribute('data-mh'); computeMap(); S.dirty=true; });
$('#strip').addEventListener('click',function(){});

/* ---------- resize & render ---------- */
function resize(){
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H) return;
  renderer.setSize(W,H,false);
  topCam.aspect=W/H; topCam.updateProjectionMatrix();
  drvCam.aspect=W/H;
  var vf=2*Math.atan(Math.tan(55*D2R)/(W/H))/D2R; drvCam.fov=Math.min(90,Math.max(40,vf)); drvCam.updateProjectionMatrix();
}
if(window.ResizeObserver) new ResizeObserver(resize).observe(stage); window.addEventListener('resize',resize);
var lastMapH=null, lastCar=null;
function setTopOnly(flag){
  S.people.forEach(function(p){ p.ring.visible=flag&&!!p.ringOn; p.sprite.visible=flag; });
  mapPlane.visible=flag&&S.showMap&&!(S.mode==='quiz'&&S.quiz&&!S.quiz.checked);
  if(car) car.driver.visible=flag;
}
function frame(t){
  requestAnimationFrame(frame);
  if(S.dirty) refresh();
  var W=stage.clientWidth,H=stage.clientHeight; if(!W||!H||!car) return;
  var pulse=1+0.06*Math.sin(t*0.006);
  S.people.forEach(function(p){ p.ring.scale.setScalar(pulse); });
  renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setViewport(0,0,W,H);
  if(S.view==='top'){
    setTopOnly(true); renderer.clear(); renderer.render(scene,topCam);
  } else {
    setTopOnly(false);
    var fv=car.views.front; drvCam.position.copy(fv.pos); drvCam.quaternion.identity();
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
}
window.__dbg={ptv:ptVisible,renderer:renderer,rts:rts,qMat:qMat,S:S,QUIZ:QUIZ,startFree:startFree,startQuiz:startQuiz,setView:setView,setCar:setCar,addPerson:addPerson,evalAll:evalAll,getCar:function(){return car;},refresh:refresh,checkAnswer:checkAnswer,computeMap:computeMap};

/* ---------- boot ---------- */
setCar('kei');
resize(); applyOrbit();
startFree();
requestAnimationFrame(frame);
})();
