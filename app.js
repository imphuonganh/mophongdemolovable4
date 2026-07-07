/*==========================================================
  Interactive Chemistry Simulation Framework
  Version : 2.1  (H₂ hoàn chỉnh + khung menu 9 phân tử)
  Author  : IMPHUONGANH
  Engine  : p5.js (instance mode, 2D + shading giả 3D)
==========================================================*/
"use strict";

/*==========================================================
  CONFIG
==========================================================*/
const CONFIG = {
  APP_NAME: "Interactive Chemistry Simulation",
  VERSION: "2.1",
  TARGET_FPS: 60,
  BACKGROUND: "#EEF5FF",
  CANVAS_PARENT: "canvas-container",
  ATOM: { nucleusRadius: 32, shellGap: 34, glow: 18, labelOffset: 46 },
  ELECTRON: { radius: 7, speed: 0.020, glow: 14, sharedSpeed: 0.010 },
  ANIMATION: {
    approach: 3200,
    overlap: 3400,
    sharing: 3200,
    stabilize: 2400
  }
};

const SimState = { READY:"ready", PLAYING:"playing", PAUSED:"paused", FINISHED:"finished" };

/*==========================================================
  ELEMENT DATA
==========================================================*/
const ELEMENTS = {
  H : { symbol:"H",  name:"Hydro",   Z:1,  valence:1, color:"#F87171", nucleusColor:"#DC2626", config:"1s¹",              en:2.20 },
  N : { symbol:"N",  name:"Nitơ",    Z:7,  valence:5, color:"#60A5FA", nucleusColor:"#1D4ED8", config:"1s² 2s² 2p³",       en:3.04 },
  O : { symbol:"O",  name:"Oxi",     Z:8,  valence:6, color:"#34D399", nucleusColor:"#059669", config:"1s² 2s² 2p⁴",       en:3.44 },
  C : { symbol:"C",  name:"Cacbon",  Z:6,  valence:4, color:"#94A3B8", nucleusColor:"#334155", config:"1s² 2s² 2p²",       en:2.55 },
  Cl: { symbol:"Cl", name:"Clo",     Z:17, valence:7, color:"#A3E635", nucleusColor:"#4D7C0F", config:"[Ne] 3s² 3p⁵",      en:3.16 },
  S : { symbol:"S",  name:"Lưu huỳnh",Z:16,valence:6, color:"#FBBF24", nucleusColor:"#B45309", config:"[Ne] 3s² 3p⁴",      en:2.58 }
};

/*==========================================================
  MOLECULE REGISTRY
==========================================================*/
const MOLECULES = {
  H2:  { formula:"H₂",  name:"Sự hình thành phân tử H₂",  bond:"1 liên kết đơn (H–H)",  atoms:["H","H"],  ready:true },
  O2:  { formula:"O₂",  name:"Sự hình thành phân tử O₂",  bond:"1 liên kết đôi (O=O)",  atoms:["O","O"],  ready:false },
  N2:  { formula:"N₂",  name:"Sự hình thành phân tử N₂",  bond:"1 liên kết ba (N≡N)",   atoms:["N","N"],  ready:false },
  Cl2: { formula:"Cl₂", name:"Sự hình thành phân tử Cl₂", bond:"1 liên kết đơn (Cl–Cl)",atoms:["Cl","Cl"],ready:false },
  NH3: { formula:"NH₃", name:"Sự hình thành phân tử NH₃", bond:"3 liên kết đơn (N–H)",  atoms:["N","H","H","H"], ready:false },
  H2O: { formula:"H₂O", name:"Sự hình thành phân tử H₂O", bond:"2 liên kết đơn (O–H)",  atoms:["O","H","H"], ready:false },
  CO2: { formula:"CO₂", name:"Sự hình thành phân tử CO₂", bond:"2 liên kết đôi (O=C=O)",atoms:["C","O","O"], ready:false },
  H2S: { formula:"H₂S", name:"Sự hình thành phân tử H₂S", bond:"2 liên kết đơn (S–H)",  atoms:["S","H","H"], ready:false },
  CH4: { formula:"CH₄", name:"Sự hình thành phân tử CH₄", bond:"4 liên kết đơn (C–H)",  atoms:["C","H","H","H","H"], ready:false }
};

/*==========================================================
  GEOMETRY SPECS
  atoms: [{el, start:[x,y,z], end:[x,y,z]}]
  bonds: [{a,b, order}]      (a,b = atom indices; order = 1|2|3)
  lonePairs: [{atom, angle}] (angle in radians, direction from nucleus for the pair)
  perspective: true → use z for depth scaling & sorting
==========================================================*/
const GEOMETRY = {
  O2: {
    atoms:[
      {el:"O", start:[-320, 0, 0], end:[-72, 0, 0]},
      {el:"O", start:[ 320, 0, 0], end:[ 72, 0, 0]}
    ],
    bonds:[{a:0,b:1,order:2}],
    lonePairs:[
      {atom:0, angle: Math.PI*0.5},{atom:0, angle:-Math.PI*0.5},
      {atom:1, angle: Math.PI*0.5},{atom:1, angle:-Math.PI*0.5}
    ]
  },
  N2: {
    atoms:[
      {el:"N", start:[-320, 0, 0], end:[-78, 0, 0]},
      {el:"N", start:[ 320, 0, 0], end:[ 78, 0, 0]}
    ],
    bonds:[{a:0,b:1,order:3}],
    lonePairs:[{atom:0, angle:Math.PI},{atom:1, angle:0}]
  },
  Cl2: {
    atoms:[
      {el:"Cl", start:[-340, 0, 0], end:[-95, 0, 0]},
      {el:"Cl", start:[ 340, 0, 0], end:[ 95, 0, 0]}
    ],
    bonds:[{a:0,b:1,order:1}],
    lonePairs:[
      {atom:0, angle: Math.PI*0.5},{atom:0, angle:-Math.PI*0.5},{atom:0, angle:Math.PI},
      {atom:1, angle: Math.PI*0.5},{atom:1, angle:-Math.PI*0.5},{atom:1, angle:0}
    ]
  },
  H2O: {
    atoms:[
      {el:"O", start:[  0,-160,0], end:[  0,-25,0]},
      {el:"H", start:[-320, 160,0], end:[-70, 45,0]},
      {el:"H", start:[ 320, 160,0], end:[ 70, 45,0]}
    ],
    bonds:[{a:0,b:1,order:1},{a:0,b:2,order:1}],
    lonePairs:[{atom:0, angle:-Math.PI*0.65},{atom:0, angle:-Math.PI*0.35}]
  },
  H2S: {
    atoms:[
      {el:"S", start:[  0,-160,0], end:[  0,-30,0]},
      {el:"H", start:[-340, 180,0], end:[-85, 55,0]},
      {el:"H", start:[ 340, 180,0], end:[ 85, 55,0]}
    ],
    bonds:[{a:0,b:1,order:1},{a:0,b:2,order:1}],
    lonePairs:[{atom:0, angle:-Math.PI*0.65},{atom:0, angle:-Math.PI*0.35}]
  },
  CO2: {
    atoms:[
      {el:"C", start:[   0, 0,0], end:[   0, 0,0]},
      {el:"O", start:[-340, 0,0], end:[-115, 0,0]},
      {el:"O", start:[ 340, 0,0], end:[ 115, 0,0]}
    ],
    bonds:[{a:0,b:1,order:2},{a:0,b:2,order:2}],
    lonePairs:[
      {atom:1, angle: Math.PI*0.75},{atom:1, angle:-Math.PI*0.75},
      {atom:2, angle: Math.PI*0.25},{atom:2, angle:-Math.PI*0.25}
    ]
  },
  // Perspective: NH3 chóp tam giác (N ở đỉnh, 3 H ở đáy tam giác)
  NH3: {
    perspective:true,
    atoms:[
      {el:"N", start:[   0,-220,-40], end:[   0,-40,-30]},
      {el:"H", start:[   0, 240, 60], end:[   0, 45, 55]},
      {el:"H", start:[-300, 240,-40], end:[ -75, 45,-30]},
      {el:"H", start:[ 300, 240,-40], end:[  75, 45,-30]}
    ],
    bonds:[{a:0,b:1,order:1},{a:0,b:2,order:1},{a:0,b:3,order:1}],
    lonePairs:[{atom:0, angle:-Math.PI*0.5}]
  },
  // Perspective: CH4 tứ diện
  CH4: {
    perspective:true,
    atoms:[
      {el:"C", start:[   0,   0, 0], end:[  0,  0,  0]},
      {el:"H", start:[   0,-260, 40], end:[  0,-95, 30]},
      {el:"H", start:[-260, 160,-40], end:[-80, 55,-30]},
      {el:"H", start:[ 260, 160,-40], end:[ 80, 55,-30]},
      {el:"H", start:[   0, 220, 90], end:[  0, 40, 80]}
    ],
    bonds:[{a:0,b:1,order:1},{a:0,b:2,order:1},{a:0,b:3,order:1},{a:0,b:4,order:1}],
    lonePairs:[]
  }
};

/*==========================================================
  UTIL
==========================================================*/
const Utils = {
  clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
  lerp :(a,b,t)=>a+(b-a)*t,
  easeInOut:(t)=> t<0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2,
  easeOut :(t)=> 1 - Math.pow(1-t,3),
  hexToRgb(hex){
    const h=hex.replace("#","");
    return { r:parseInt(h.substr(0,2),16), g:parseInt(h.substr(2,2),16), b:parseInt(h.substr(4,2),16) };
  }
};

/*==========================================================
  ATOM (nucleus + electron shells)
==========================================================*/
class Atom{
  constructor(element, x, y){
    this.el = ELEMENTS[element];
    this.x = x; this.y = y;
    this.baseX = x; this.baseY = y;
    this.radius = CONFIG.ATOM.nucleusRadius;
    this.shellRadius = CONFIG.ATOM.nucleusRadius + CONFIG.ATOM.shellGap;
    this.electrons = [];
    this.rotation = Math.random()*Math.PI*2;
    this._initElectrons();
  }
  _initElectrons(){
    const n = this.el.valence;
    for(let i=0;i<n;i++){
      this.electrons.push({
        angle: (i/n)*Math.PI*2,
        radius: this.shellRadius,
        speed: CONFIG.ELECTRON.speed * (0.9 + Math.random()*0.2),
        shared:false,
        highlight:false
      });
    }
  }
  update(dt){
    this.rotation += 0.0008 * dt;
    for(const e of this.electrons){
      if(!e.shared && !e.locked) e.angle += e.speed * (dt/16.67);
    }
  }
  getElectronPos(i){
    const e = this.electrons[i];
    return {
      x: this.x + Math.cos(e.angle + this.rotation) * e.radius,
      y: this.y + Math.sin(e.angle + this.rotation) * e.radius
    };
  }
  draw(p){
    // Orbit trail (3D-like: gradient ring)
    p.push();
    p.noFill();
    for(let i=6;i>0;i--){
      p.stroke(59,130,246, 8 + i*2);
      p.strokeWeight(i*0.5);
      p.circle(this.x, this.y, this.shellRadius*2);
    }
    p.stroke(59,130,246, 90);
    p.strokeWeight(1.2);
    p.drawingContext.setLineDash([4,6]);
    p.circle(this.x, this.y, this.shellRadius*2);
    p.drawingContext.setLineDash([]);
    p.pop();

    // Nucleus glow
    const c = Utils.hexToRgb(this.el.nucleusColor);
    p.push();
    p.noStroke();
    for(let r=CONFIG.ATOM.glow; r>0; r-=2){
      p.fill(c.r, c.g, c.b, 6);
      p.circle(this.x, this.y, this.radius*2 + r*2);
    }
    // Nucleus with 3D shading (radial gradient via canvas)
    const ctx = p.drawingContext;
    const grad = ctx.createRadialGradient(
      this.x - this.radius*0.4, this.y - this.radius*0.4, this.radius*0.1,
      this.x, this.y, this.radius
    );
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.35, this.el.color);
    grad.addColorStop(1, this.el.nucleusColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
    ctx.fill();

    // Highlight sheen
    p.fill(255,255,255,120);
    p.ellipse(this.x - this.radius*0.35, this.y - this.radius*0.4, this.radius*0.7, this.radius*0.45);

    // Symbol
    p.fill("#fff");
    p.textAlign(p.CENTER, p.CENTER);
    p.textStyle(p.BOLD);
    p.textSize(this.radius*0.85);
    p.text(this.el.symbol, this.x, this.y+2);

    // Label under atom
    p.fill(30,41,59, 180);
    p.textSize(11);
    p.textStyle(p.NORMAL);
    p.text(this.el.name + " · Z=" + this.el.Z, this.x, this.y + CONFIG.ATOM.labelOffset + this.radius);
    p.pop();
  }
  drawElectrons(p){
    p.push();
    p.noStroke();
    for(let i=0;i<this.electrons.length;i++){
      const e = this.electrons[i];
      if(e.shared) continue; // shared electrons drawn by molecule
      const pos = this.getElectronPos(i);
      this._drawElectron(p, pos.x, pos.y, e.highlight);
    }
    p.pop();
  }
  _drawElectron(p, x, y){
    const r = CONFIG.ELECTRON.radius;
    // Glow (same for every electron — inner/outer/shared all identical)
    for(let g=CONFIG.ELECTRON.glow; g>0; g-=2){
      p.fill(96,165,250, 10);
      p.circle(x, y, r*2 + g*2);
    }
    // Electron body with sheen
    const ctx = p.drawingContext;
    const grad = ctx.createRadialGradient(x-r*0.4, y-r*0.4, 0.5, x, y, r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.5, "#60A5FA");
    grad.addColorStop(1, "#1D4ED8");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fill();
  }
}

/*==========================================================
  H₂ MOLECULE
==========================================================*/
class MoleculeH2{
  constructor(cx, cy){
    this.cx=cx; this.cy=cy;
    this.separation = 260;    // starting distance
    this.targetSeparation = 130; // bonded distance
    this.leftBase  = cx - this.separation/2;
    this.rightBase = cx + this.separation/2;
    this.left  = new Atom("H", this.leftBase, cy);
    this.right = new Atom("H", this.rightBase, cy);

    // Shared pair (draws between nuclei)
    this.sharedPair = [
      { angle: 0,        radius: 22, speed: CONFIG.ELECTRON.sharedSpeed },
      { angle: Math.PI,  radius: 22, speed: CONFIG.ELECTRON.sharedSpeed }
    ];

    this.stage = "idle";      // approach | overlap | sharing | stabilize | done
    this.stageT = 0;          // progress within current stage
    this.bondFormed = false;
    this.overlapAlpha = 0;    // 0..1 electron-cloud overlap opacity
    this.bondPulse = 0;
  }

  reset(){
    this.stage = "idle"; this.stageT = 0;
    this.bondFormed = false; this.overlapAlpha = 0; this.bondPulse = 0;
    this.left.x = this.leftBase;
    this.right.x = this.rightBase;
    for(const e of this.left.electrons){ e.shared=false; e.locked=false; e.highlight=false; }
    for(const e of this.right.electrons){ e.shared=false; e.locked=false; e.highlight=false; }
  }

  start(){ if(this.stage==="idle" || this.stage==="done") { this.reset(); this.stage="approach"; this.stageT=0; } }

  progress(){
    const stages = ["approach","overlap","sharing","stabilize"];
    const durations = [CONFIG.ANIMATION.approach, CONFIG.ANIMATION.overlap, CONFIG.ANIMATION.sharing, CONFIG.ANIMATION.stabilize];
    const total = durations.reduce((a,b)=>a+b,0);
    let acc = 0;
    for(let i=0;i<stages.length;i++){
      if(this.stage===stages[i]){
        return (acc + this.stageT) / total;
      }
      acc += durations[i];
    }
    return this.stage==="done" ? 1 : 0;
  }

  // 0=idle, 1=approach, 2=overlap, 3=sharing, 4=stabilize, 5=done
  stageIndex(){
    return ({idle:0, approach:1, overlap:2, sharing:3, stabilize:4, done:5})[this.stage] ?? 0;
  }

  stageLabel(){
    return ({
      idle:"Sẵn sàng — nhấn Chạy để bắt đầu",
      approach:"Giai đoạn 1/5 — Hai nguyên tử tiếp cận",
      overlap :"Giai đoạn 2/5 — Các orbital 1s xen phủ",
      sharing :"Giai đoạn 3/5 — Chia sẻ cặp electron",
      stabilize:"Giai đoạn 4/5 — Ổn định (mỗi H đạt 2e như He)",
      done    :"Giai đoạn 5/5 — Liên kết H–H đã hình thành"
    })[this.stage] || "";
  }

  update(dt, playing){
    if(playing && this.stage!=="done" && this.stage!=="idle"){
      this.stageT += dt;
      this._advance();
    }
    this.left.update(dt);
    this.right.update(dt);

    // Update shared electrons rotation (around midpoint)
    if(this.bondFormed){
      for(const s of this.sharedPair) s.angle += s.speed * (dt/16.67);
      this.bondPulse += dt*0.003;
    }
  }

  _advance(){
    const A = CONFIG.ANIMATION;
    switch(this.stage){
      case "approach":{
        const t = Utils.clamp(this.stageT / A.approach, 0, 1);
        const et = Utils.easeInOut(t);
        this.left.x  = Utils.lerp(this.leftBase,  this.cx - this.targetSeparation/2, et);
        this.right.x = Utils.lerp(this.rightBase, this.cx + this.targetSeparation/2, et);
        if(t>=1){ this.stage="overlap"; this.stageT=0; }
        break;
      }
      case "overlap":{
        const t = Utils.clamp(this.stageT / A.overlap, 0, 1);
        this.overlapAlpha = Utils.easeOut(t);
        // Lock the two electrons closest to the bond axis and ease them
        // toward each other so the sharing looks physically natural.
        const eL = this.left.electrons[0], eR = this.right.electrons[0];
        eL.locked = true; eR.locked = true;
        const targetL = -this.left.rotation + 0;          // left → point right
        const targetR = -this.right.rotation + Math.PI;    // right → point left
        // Small easing factor → chuyển động rất tự nhiên, không giật
        eL.angle += (targetL - eL.angle) * 0.05;
        eR.angle += (targetR - eR.angle) * 0.05;
        if(t>=1){ this.stage="sharing"; this.stageT=0; this._promoteToShared(); }
        break;
      }
      case "sharing":{
        const t = Utils.clamp(this.stageT / A.sharing, 0, 1);
        // shared electrons ease into orbit around midpoint
        this.sharedPair[0].radius = Utils.lerp(this._pairStartRadius, 22, Utils.easeInOut(t));
        this.sharedPair[1].radius = this.sharedPair[0].radius;
        if(t>=1){ this.stage="stabilize"; this.stageT=0; this.bondFormed=true; }
        break;
      }
      case "stabilize":{
        const t = Utils.clamp(this.stageT / A.stabilize, 0, 1);
        this.bondPulse = t*Math.PI*2;
        if(t>=1){ this.stage="done"; this.stageT=0; }
        break;
      }
    }
  }

  _promoteToShared(){
    // Seed shared pair from the current on-screen positions of the two
    // electrons so there is no visual jump when they become "shared".
    const mx = (this.left.x + this.right.x)/2;
    const my = (this.left.y + this.right.y)/2;
    const pL = this.left.getElectronPos(0);
    const pR = this.right.getElectronPos(0);
    this.sharedPair[0].angle = Math.atan2(pL.y-my, pL.x-mx);
    this.sharedPair[1].angle = Math.atan2(pR.y-my, pR.x-mx);
    this._pairStartRadius = Math.hypot(pL.x-mx, pL.y-my);
    this.sharedPair[0].radius = this._pairStartRadius;
    this.sharedPair[1].radius = this._pairStartRadius;
    this.left.electrons[0].shared = true;
    this.right.electrons[0].shared = true;
    this.bondFormed = true;
  }

  getSharedPos(i){
    const mx = (this.left.x + this.right.x)/2;
    const my = (this.left.y + this.right.y)/2;
    const s  = this.sharedPair[i];
    return { x: mx + Math.cos(s.angle)*s.radius, y: my + Math.sin(s.angle)*s.radius*0.55 };
  }

  draw(p){
    // Electron-cloud overlap (behind nuclei)
    if(this.overlapAlpha > 0.01){
      const mx = (this.left.x + this.right.x)/2;
      const my = (this.left.y + this.right.y)/2;
      const ctx = p.drawingContext;
      const grad = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
      grad.addColorStop(0, `rgba(96,165,250,${0.55*this.overlapAlpha})`);
      grad.addColorStop(1, `rgba(96,165,250,0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(mx, my, 100, 55, 0, 0, Math.PI*2);
      ctx.fill();
    }

    // Atoms + their (non-shared) electrons
    this.left.draw(p);
    this.right.draw(p);
    this.left.drawElectrons(p);
    this.right.drawElectrons(p);

    // Shared pair (same colour as normal electrons – natural sharing)
    if(this.stage==="sharing" || this.bondFormed){
      p.push(); p.noStroke();
      for(let i=0;i<2;i++){
        const pos = this.getSharedPos(i);
        Atom.prototype._drawElectron.call({}, p, pos.x, pos.y, false);
      }
      p.pop();
    }

    // Formula label after done
    if(this.stage==="done"){
      p.push();
      p.textAlign(p.CENTER, p.CENTER);
      p.textStyle(p.BOLD);
      p.textSize(28);
      p.fill(29,78,216);
      p.text("H₂", (this.left.x+this.right.x)/2, this.cy - 100);
      p.textSize(12); p.textStyle(p.NORMAL); p.fill(100,116,139);
      p.text("Liên kết đơn cộng hoá trị · mỗi H đạt cấu hình bền của He (2e)", (this.left.x+this.right.x)/2, this.cy - 78);
      p.pop();
    }
  }

  atomsForHitTest(){ return [this.left, this.right]; }
}

/*==========================================================
  GENERIC MOLECULE (O₂, N₂, Cl₂, NH₃, H₂O, CO₂, H₂S, CH₄)
  Cùng pipeline 4 giai đoạn như H₂:
    approach → overlap → sharing → stabilize
  Hỗ trợ liên kết đôi/ba, cặp electron riêng (Lewis dots)
  và phối cảnh nghiêng 3D-like (z-perspective) cho NH₃, CH₄.
==========================================================*/
class MoleculeGeneric{
  constructor(cx, cy, geom, spec){
    this.cx=cx; this.cy=cy;
    this.geom = geom; this.spec = spec;
    this.perspective = !!geom.perspective;

    // Build atoms at START positions (screen coords)
    this.atoms = geom.atoms.map(a => {
      const s = this._project(a.start);
      const atom = new Atom(a.el, cx + s.x, cy + s.y);
      atom._z = a.start[2] || 0;
      atom._startXYZ = a.start.slice();
      atom._endXYZ = a.end.slice();
      atom._baseRadius = atom.radius;
      return atom;
    });

    // Bonds & shared pairs (each pair = 2 electrons that orbit the bond midpoint)
    this.bonds = geom.bonds.map(b => ({
      a:b.a, b:b.b, order:b.order,
      pairs: Array.from({length:b.order}, (_,k)=>({
        phase: k*Math.PI*2/b.order,
        angle: Math.random()*Math.PI*2,
        speed: CONFIG.ELECTRON.sharedSpeed * (0.9+Math.random()*0.2),
        radius: 24
      }))
    }));

    this.lonePairs = geom.lonePairs.map(lp => ({...lp}));

    this.stage="idle"; this.stageT=0;
    this.bondFormed=false; this.overlapAlpha=0; this.bondPulse=0;
    this.lewisAlpha=0; // fade-in Lewis dots after stabilize
  }

  // z ∈ ~[-100..100] → scale factor 0.65..1.3; also small screen offset via y
  _project(xyz){
    const [x,y,z] = xyz;
    if(!this.perspective) return {x, y, s:1};
    const s = Utils.clamp(1 + z/260, 0.65, 1.35);
    return {x: x*s, y: y*s, s};
  }

  reset(){
    for(const atom of this.atoms){
      const s = this._project(atom._startXYZ);
      atom.x = this.cx + s.x; atom.y = this.cy + s.y;
      atom.radius = atom._baseRadius * (s.s||1);
      for(const e of atom.electrons){ e.shared=false; e.highlight=false; e.locked=false; }
    }
    this.stage="idle"; this.stageT=0; this.bondFormed=false;
    this.overlapAlpha=0; this.bondPulse=0; this.lewisAlpha=0;
  }

  start(){
    if(this.stage==="idle" || this.stage==="done"){ this.reset(); this.stage="approach"; this.stageT=0; }
  }

  progress(){
    const stages=["approach","overlap","sharing","stabilize"];
    const dur=[CONFIG.ANIMATION.approach,CONFIG.ANIMATION.overlap,CONFIG.ANIMATION.sharing,CONFIG.ANIMATION.stabilize];
    const total=dur.reduce((a,b)=>a+b,0); let acc=0;
    for(let i=0;i<stages.length;i++){
      if(this.stage===stages[i]) return (acc+this.stageT)/total;
      acc+=dur[i];
    }
    return this.stage==="done" ? 1 : 0;
  }

  stageLabel(){
    return ({
      idle:"Sẵn sàng — nhấn Chạy để bắt đầu",
      approach:"Giai đoạn 1 — Các nguyên tử tiếp cận nhau",
      overlap :"Giai đoạn 2 — Các orbital xen phủ",
      sharing :"Giai đoạn 3 — Chia sẻ các cặp electron",
      stabilize:"Giai đoạn 4 — Ổn định · đạt cấu hình bền (bát tử/đúp tử)",
      done    :"Hoàn tất — Phân tử " + this.spec.formula + " đã hình thành"
    })[this.stage] || "";
  }

  update(dt, playing){
    if(playing && this.stage!=="done" && this.stage!=="idle"){
      this.stageT += dt;
      this._advance();
    }
    for(const a of this.atoms) a.update(dt);
    if(this.bondFormed){
      for(const b of this.bonds){
        for(const s of b.pairs) s.angle += s.speed * (dt/16.67);
      }
      this.bondPulse += dt*0.003;
      this.lewisAlpha = Utils.clamp(this.lewisAlpha + dt/1200, 0, 1);
    }
  }

  _advance(){
    const A = CONFIG.ANIMATION;
    switch(this.stage){
      case "approach":{
        const t = Utils.clamp(this.stageT/A.approach,0,1);
        const et = Utils.easeInOut(t);
        for(const atom of this.atoms){
          const s0 = this._project(atom._startXYZ);
          const s1 = this._project(atom._endXYZ);
          atom.x = this.cx + Utils.lerp(s0.x, s1.x, et);
          atom.y = this.cy + Utils.lerp(s0.y, s1.y, et);
          atom.radius = atom._baseRadius * Utils.lerp(s0.s||1, s1.s||1, et);
          atom._z = Utils.lerp(atom._startXYZ[2]||0, atom._endXYZ[2]||0, et);
        }
        if(t>=1){ this.stage="overlap"; this.stageT=0; }
        break;
      }
      case "overlap":{
        const t = Utils.clamp(this.stageT/A.overlap,0,1);
        this.overlapAlpha = Utils.easeOut(t);
        // Ease the electrons that will be shared toward each other along the bond axis
        for(const b of this.bonds){
          const A2 = this.atoms[b.a], B2 = this.atoms[b.b];
          const angAB = Math.atan2(B2.y-A2.y, B2.x-A2.x);
          const need = b.order;
          for(let k=0;k<need;k++){
            const eA = A2.electrons[k % A2.electrons.length];
            const eB = B2.electrons[k % B2.electrons.length];
            const spread = (k-(need-1)/2)*0.35;
            if(eA){
              eA.locked = true;
              const tgt = angAB - A2.rotation + spread;
              eA.angle += (tgt - eA.angle) * 0.08;
            }
            if(eB){
              eB.locked = true;
              const tgt = (angAB+Math.PI) - B2.rotation + spread;
              eB.angle += (tgt - eB.angle) * 0.08;
            }
          }
        }
        if(t>=1){ this.stage="sharing"; this.stageT=0; this._promoteToShared(); }
        break;
      }
      case "sharing":{
        const t = Utils.clamp(this.stageT/A.sharing,0,1);
        for(const b of this.bonds){
          for(const s of b.pairs) s.radius = Utils.lerp(s._startRadius||60, 22, Utils.easeInOut(t));
        }
        if(t>=1){ this.stage="stabilize"; this.stageT=0; this.bondFormed=true; }
        break;
      }
      case "stabilize":{
        const t = Utils.clamp(this.stageT/A.stabilize,0,1);
        this.bondPulse = t*Math.PI*2;
        if(t>=1){ this.stage="done"; this.stageT=0; }
        break;
      }
    }
  }

  _promoteToShared(){
    for(const b of this.bonds){
      const A = this.atoms[b.a], B = this.atoms[b.b];
      const mx=(A.x+B.x)/2, my=(A.y+B.y)/2;
      const need = b.order;
      for(let k=0;k<need;k++){
        const eA = A.electrons[k % A.electrons.length];
        const eB = B.electrons[k % B.electrons.length];
        if(eA) eA.shared = true;
        if(eB) eB.shared = true;
        // Seed pair angle/radius from the current electron positions so the
        // transition to a shared orbit is visually continuous.
        if(eA){
          const p = A.getElectronPos(A.electrons.indexOf(eA));
          const dx = p.x-mx, dy = p.y-my;
          b.pairs[k].angle = Math.atan2(dy, dx);
          b.pairs[k]._startRadius = Math.hypot(dx, dy);
          b.pairs[k].radius = b.pairs[k]._startRadius;
        }
      }
    }
    this.bondFormed = true;
  }

  _getBondMid(b){
    const A=this.atoms[b.a], B=this.atoms[b.b];
    return {mx:(A.x+B.x)/2, my:(A.y+B.y)/2, dx:B.x-A.x, dy:B.y-A.y};
  }

  _getPairPos(b, k){
    const {mx,my,dx,dy} = this._getBondMid(b);
    const len = Math.hypot(dx,dy)||1;
    // perpendicular unit vector
    const px = -dy/len, py = dx/len;
    const p = b.pairs[k];
    // Offset perpendicular for multi-bond spacing
    const off = (k - (b.order-1)/2) * 14;
    const cx = mx + px*off, cy = my + py*off;
    return {
      e1:{ x: cx + Math.cos(p.angle)*p.radius, y: cy + Math.sin(p.angle)*p.radius*0.55 },
      e2:{ x: cx + Math.cos(p.angle+Math.PI)*p.radius, y: cy + Math.sin(p.angle+Math.PI)*p.radius*0.55 },
      cx, cy, px, py, len
    };
  }

  _drawBondLine(p, b){
    const A=this.atoms[b.a], B=this.atoms[b.b];
    const dx=B.x-A.x, dy=B.y-A.y, len=Math.hypot(dx,dy)||1;
    const ux=dx/len, uy=dy/len;
    const px=-uy, py=ux;
    const x1=A.x+ux*A.radius, y1=A.y+uy*A.radius;
    const x2=B.x-ux*B.radius, y2=B.y-uy*B.radius;
    const pulse=0.6+0.4*Math.sin(this.bondPulse);
    p.push();
    p.stroke(37,99,235, 130+70*pulse);
    p.strokeWeight(3.2);
    for(let k=0;k<b.order;k++){
      const off = (k-(b.order-1)/2)*7;
      p.line(x1+px*off, y1+py*off, x2+px*off, y2+py*off);
    }
    p.pop();
  }

  _drawLonePair(p, lp){
    const atom = this.atoms[lp.atom];
    const r = atom.radius + 16;
    const ax = atom.x + Math.cos(lp.angle)*r;
    const ay = atom.y + Math.sin(lp.angle)*r;
    // two dots side-by-side perpendicular to the radial direction
    const px = -Math.sin(lp.angle), py = Math.cos(lp.angle);
    const gap = 6;
    p.push(); p.noStroke();
    const alpha = 180*this.lewisAlpha;
    for(const sgn of [-1,1]){
      const x = ax + px*gap*sgn;
      const y = ay + py*gap*sgn;
      // halo
      p.fill(59,130,246, 30*this.lewisAlpha);
      p.circle(x,y,10);
      p.fill(29,78,216, alpha);
      p.circle(x,y,4.5);
    }
    p.pop();
  }

  draw(p){
    // Depth sort atoms for perspective molecules (draw far first)
    const drawOrder = this.atoms
      .map((a,i)=>({a,i,z:a._z||0}))
      .sort((x,y)=>x.z - y.z);

    // Overlap cloud between bonded atoms
    if(this.overlapAlpha > 0.01){
      for(const b of this.bonds){
        const {mx,my,dx,dy} = this._getBondMid(b);
        const len = Math.hypot(dx,dy)||1;
        const ang = Math.atan2(dy,dx);
        const ctx = p.drawingContext;
        const grad = ctx.createRadialGradient(mx,my,4,mx,my,len*0.55);
        grad.addColorStop(0,`rgba(96,165,250,${0.5*this.overlapAlpha})`);
        grad.addColorStop(1,`rgba(96,165,250,0)`);
        ctx.save(); ctx.translate(mx,my); ctx.rotate(ang);
        ctx.fillStyle=grad;
        ctx.beginPath(); ctx.ellipse(0,0,len*0.55,32,0,0,Math.PI*2); ctx.fill();
        ctx.restore();
      }
    }

    // (Bond stick line removed – shared electron pair represents the bond)

    // Atoms + electrons (back-to-front)
    for(const {a} of drawOrder){ a.draw(p); a.drawElectrons(p); }

    // Shared electron pairs – same colour as regular electrons
    if(this.stage==="sharing" || this.bondFormed){
      p.push(); p.noStroke();
      for(const b of this.bonds){
        for(let k=0;k<b.pairs.length;k++){
          const pos = this._getPairPos(b,k);
          Atom.prototype._drawElectron.call({}, p, pos.e1.x, pos.e1.y, false);
          Atom.prototype._drawElectron.call({}, p, pos.e2.x, pos.e2.y, false);
        }
      }
      p.pop();
    }

    // Lewis dots for lone pairs (fade in after formation)
    if(this.lewisAlpha > 0.01){
      for(const lp of this.lonePairs) this._drawLonePair(p, lp);
    }

    // Formula label
    if(this.stage==="done"){
      p.push();
      p.textAlign(p.CENTER, p.CENTER);
      p.textStyle(p.BOLD); p.textSize(28); p.fill(29,78,216);
      p.text(this.spec.formula, this.cx, 40);
      p.textSize(12); p.textStyle(p.NORMAL); p.fill(100,116,139);
      p.text(this.spec.bond + " · các nguyên tử đã đạt cấu hình bền", this.cx, 62);
      p.pop();
    }
  }

  atomsForHitTest(){ return this.atoms; }
}

/*==========================================================
  PLACEHOLDER (phân tử chưa hoàn thiện — hiển thị "Sắp ra mắt")
==========================================================*/
class PlaceholderMolecule{
  constructor(cx, cy, spec){
    this.cx = cx; this.cy = cy; this.spec = spec;
  }
  reset(){}
  start(){}
  update(){}
  progress(){ return 0; }
  stageIndex(){ return 0; }
  stageLabel(){ return "Phân tử " + this.spec.formula + " — đang phát triển"; }
  draw(p){
    p.push();
    p.textAlign(p.CENTER, p.CENTER);
    p.fill(59,130,246, 40);
    p.textSize(120); p.textStyle(p.BOLD);
    p.text(this.spec.formula, this.cx, this.cy - 20);
    p.fill(100,116,139);
    p.textSize(15); p.textStyle(p.NORMAL);
    p.text("Mô phỏng đang được hoàn thiện · vui lòng quay lại sau", this.cx, this.cy + 80);
    p.pop();
  }
  atomsForHitTest(){ return []; }
}

/*==========================================================
  APP (p5 instance)
==========================================================*/
const sketch = (p) => {
  let currentKey = "H2";
  let molecule;
  let state = SimState.READY;
  let lastMs = 0;
  let hoveredAtom = null;

  p.setup = () => {
    const container = document.getElementById(CONFIG.CANVAS_PARENT);
    const w = container.clientWidth;
    const h = container.clientHeight;
    const c = p.createCanvas(w, h);
    c.parent(CONFIG.CANVAS_PARENT);
    p.frameRate(CONFIG.TARGET_FPS);
    p.textFont("Inter");
    buildMolecule(currentKey);
    wireUI();
    updatePanel();
    lastMs = performance.now();
  };

  p.windowResized = () => {
    const container = document.getElementById(CONFIG.CANVAS_PARENT);
    p.resizeCanvas(container.clientWidth, container.clientHeight);
    buildMolecule(currentKey); // recentre
  };

  p.draw = () => {
    const now = performance.now();
    const dt  = Math.min(50, now - lastMs);
    lastMs = now;

    // background
    p.clear();
    drawBackdrop(p);

    // update
    molecule.update(dt, state === SimState.PLAYING);
    if(molecule.progress() >= 1 && state === SimState.PLAYING) state = SimState.FINISHED;

    // draw
    molecule.draw(p);

    // hit test for tooltip
    hoveredAtom = null;
    for(const a of molecule.atomsForHitTest()){
      if(p.dist(p.mouseX, p.mouseY, a.x, a.y) < a.radius + 4){ hoveredAtom = a; break; }
    }
    updateTooltip();

    // progress UI (5 giai đoạn)
    const idx = molecule.stageIndex ? molecule.stageIndex() : 0;
    const pr  = Math.round(molecule.progress()*100);
    document.getElementById("progressFill").style.width = pr + "%";
    document.getElementById("progressValue").textContent = Math.min(5, idx) + "/5";
    document.getElementById("stageLabel").textContent = molecule.stageLabel();
    const marks = document.querySelectorAll(".stage-markers span");
    marks.forEach((m, i)=>{
      m.classList.toggle("reached", (i+1) <= idx);
      m.classList.toggle("current", (i+1) === idx);
    });
  };

  function drawBackdrop(p){
    // subtle grid dots for depth
    p.push();
    p.noStroke();
    const step = 34;
    for(let x=0;x<p.width;x+=step){
      for(let y=0;y<p.height;y+=step){
        p.fill(59,130,246, 18);
        p.circle(x,y,1.6);
      }
    }
    p.pop();
  }

  function buildMolecule(key){
    currentKey = key;
    const spec = MOLECULES[key];
    const cx = p.width/2, cy = p.height/2;
    if(!spec.ready){
      molecule = new PlaceholderMolecule(cx, cy, spec);
    } else if(key === "H2"){
      molecule = new MoleculeH2(cx, cy);
    } else {
      molecule = new MoleculeGeneric(cx, cy, GEOMETRY[key], spec);
    }
    state = SimState.READY;
    toggleComingSoonBadge(!spec.ready);
    updatePanel();
  }

  function toggleComingSoonBadge(show){
    let el = document.getElementById("comingSoonBadge");
    if(show){
      if(!el){
        el = document.createElement("div");
        el.id = "comingSoonBadge";
        el.className = "coming-soon-badge";
        el.innerHTML = '<i class="fa-solid fa-hourglass-half"></i> Sắp ra mắt';
        document.querySelector(".canvas-area").appendChild(el);
      }
    }else if(el){ el.remove(); }
  }

  function updatePanel(){
    const spec = MOLECULES[currentKey];
    document.getElementById("simTitle").textContent = spec.formula + " — " + spec.bond;
    document.getElementById("simName").textContent = spec.name;

    // Valence + atom info
    const uniq = [...new Set(spec.atoms)];
    document.getElementById("valenceInfo").innerHTML =
      uniq.map(k=>`<div><b>${ELEMENTS[k].symbol}</b> (${ELEMENTS[k].name}): ${ELEMENTS[k].valence} electron lớp ngoài cùng</div>`).join("");

    document.getElementById("atomInfo").innerHTML =
      uniq.map(k=>{
        const e = ELEMENTS[k];
        return `<div><b>${e.symbol} (${e.name})</b> — Z = ${e.Z}</div>
                <div>Cấu hình: ${e.config}</div>
                <div>Độ âm điện: ${e.en}</div><hr style="border:none;border-top:1px dashed #cbd5e1;margin:6px 0"/>`;
      }).join("");

    document.getElementById("explanation").innerHTML = explanationFor(currentKey);
  }

  function explanationFor(key){
    switch(key){
      case "H2":  return "Hai nguyên tử H, mỗi nguyên tử có 1 electron. Chúng <b>góp chung 1 cặp electron</b> tạo thành 1 liên kết đơn (H–H). Sau khi liên kết, mỗi H có 2e ở lớp ngoài, đạt cấu hình bền của He.";
      case "O2":  return "Hai nguyên tử O (6e lớp ngoài) góp chung <b>2 cặp electron</b> → liên kết đôi (O=O). Mỗi O đạt cấu hình bền của Ne (8e).";
      case "N2":  return "Hai nguyên tử N (5e lớp ngoài) góp chung <b>3 cặp electron</b> → liên kết ba (N≡N). Đây là một trong những liên kết bền nhất trong hoá học.";
      case "Cl2": return "Hai nguyên tử Cl (7e lớp ngoài) góp chung <b>1 cặp electron</b> → liên kết đơn (Cl–Cl). Mỗi Cl đạt cấu hình bền của Ar.";
      case "NH3": return "N góp chung 1e với mỗi H (3 liên kết đơn N–H). N còn 1 cặp electron chưa liên kết. Phân tử có dạng chóp tam giác.";
      case "H2O": return "O góp chung 1e với mỗi H (2 liên kết đơn O–H). O còn 2 cặp electron chưa liên kết → phân tử dạng góc (~104,5°).";
      case "CO2": return "C góp chung 2e với mỗi O → 2 liên kết đôi (O=C=O). Phân tử thẳng, không phân cực tổng thể.";
      case "H2S": return "S góp chung 1e với mỗi H → 2 liên kết đơn (S–H). Cấu trúc dạng góc tương tự H₂O.";
      case "CH4": return "C góp chung 1e với mỗi H → 4 liên kết đơn (C–H). Phân tử có dạng tứ diện đều, góc liên kết ~109,5°.";
    }
    return "";
  }

  function updateTooltip(){
    const tip = document.getElementById("tooltip");
    if(hoveredAtom){
      const e = hoveredAtom.el;
      tip.innerHTML = `<b>${e.symbol} — ${e.name}</b><br>Z = ${e.Z} · ${e.valence}e ngoài cùng<br>${e.config}<br>Độ âm điện: ${e.en}`;
      tip.style.left = (p.mouseX + 16) + "px";
      tip.style.top  = (p.mouseY + 16) + "px";
      tip.classList.add("visible");
    }else{
      tip.classList.remove("visible");
    }
  }

  function wireUI(){
    document.getElementById("playBtn").addEventListener("click", ()=>{
      if(!MOLECULES[currentKey].ready) return;
      if(state === SimState.FINISHED){ molecule.reset(); }
      molecule.start();
      state = SimState.PLAYING;
      setActive("playBtn");
    });
    document.getElementById("pauseBtn").addEventListener("click", ()=>{
      state = SimState.PAUSED; setActive("pauseBtn");
    });
    document.getElementById("resetBtn").addEventListener("click", ()=>{
      buildMolecule(currentKey); setActive("resetBtn");
    });
    document.getElementById("stepBtn").addEventListener("click", ()=>{
      if(!MOLECULES[currentKey].ready) return;
      if(molecule.stage === "idle" || molecule.stage === "done"){ molecule.start(); }
      // Nhảy đến cuối giai đoạn hiện tại → chuyển sang giai đoạn kế tiếp
      const durMap = {
        approach:  CONFIG.ANIMATION.approach,
        overlap:   CONFIG.ANIMATION.overlap,
        sharing:   CONFIG.ANIMATION.sharing,
        stabilize: CONFIG.ANIMATION.stabilize
      };
      const d = durMap[molecule.stage];
      if(d){ molecule.stageT = d; molecule._advance && molecule._advance(); }
      state = SimState.PAUSED;
      setActive("stepBtn");
    });
    document.getElementById("fullscreenBtn").addEventListener("click", ()=>{
      const el = document.documentElement;
      if(!document.fullscreenElement){ el.requestFullscreen?.(); } else { document.exitFullscreen?.(); }
    });
    document.getElementById("helpBtn").addEventListener("click", ()=>{
      document.getElementById("modal").classList.remove("hidden");
    });
    document.getElementById("closeModal").addEventListener("click", ()=>{
      document.getElementById("modal").classList.add("hidden");
    });
    document.getElementById("moleculeSelect").addEventListener("change", (ev)=>{
      buildMolecule(ev.target.value);
    });
  }

  function setActive(id){
    document.querySelectorAll(".toolbar button").forEach(b=>b.classList.remove("active"));
    document.getElementById(id).classList.add("active");
  }
};

// boot
window.addEventListener("load", ()=>{ new p5(sketch); });
