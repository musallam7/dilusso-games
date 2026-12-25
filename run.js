// توصيل دي لوسو: لعبة ركض ثلاثية الأبعاد. تستخدم مكتبة three.js (lib/) والشاشات في index.html
import * as T from './lib/three.module.min.js';

// ---------- الإعدادات: عدّل من هنا ----------
export const RUN={
  speed:[11.5,25],     // السرعة أول المشوار، وأعلى سرعة
  ramp:120,            // كل كم متر تزيد السرعة 1
  coin:5,dish:50,      // نقاط العملة، ونقاط الطبق
  power:{esp:6,mag:9,x2:10}, // مدة كل قوة بالثواني
  again:100            // سعر تكملة المشوار بالعملات
};
// عروض المطعم الحقيقية تنكتب هنا وتطلع على اللوحات في الطريق. مثال: {k:'lava',t:'نص العرض'}
export const OFFERS=[];
// اللوحات: أصناف من المنيو، الصورة في img/b/<المفتاح>.webp
const BOARDS=['lava','kun','seb','chur','pis','beefb','truf','pinky','arab','eng','blue','stk'];
// أطباق تنجمع في الطريق، صورها في img/d
const PICK=['capp','pis','panc','arab','caes','beefb','marg','truf','pinky','stk','lava','seb','kun','chur','blue','suns'];
export const SKINS={
  waiter:{n:'النادل',c:0},barista:{n:'الباريستا',c:150},chef:{n:'الشيف',c:400},omani:{n:'الكشخة العمانية',c:800}
};
export const MISSIONS=[
  {t:'اجمع 40 عملة في مشوار واحد',k:'coins',n:40,r:30},{t:'اركض 500 متر',k:'dist',n:500,r:40},
  {t:'اجمع 3 أطباق في مشوار واحد',k:'dishes',n:3,r:50},{t:'انقز 15 مرة في مشوار واحد',k:'jumps',n:15,r:50},
  {t:'اجمع 20 عملة من فوق القطار',k:'roof',n:20,r:80},{t:'اركض 1200 متر',k:'dist',n:1200,r:120},
  {t:'اجمع 120 عملة في مشوار واحد',k:'coins',n:120,r:150}
];

const LANE=2.1,ROOF=2.9,FAR=125,DIP=.0011;
// انحناء الطريق لين الأفق
T.ShaderChunk.project_vertex=T.ShaderChunk.project_vertex.replace('gl_Position =',`mvPosition.y-=${DIP}*mvPosition.z*mvPosition.z;\ngl_Position =`);

const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// ---------- بناء المجسمات: قطع ملونة تندمج في مجسم واحد ----------
const M4=new T.Matrix4,Q=new T.Quaternion,EU=new T.Euler,V=new T.Vector3,S1=new T.Vector3;
function make(parts){
  const p=[],n=[],c=[];
  for(const [g0,col,x=0,y=0,z=0,o={}] of parts){
    const g=g0.index?g0.toNonIndexed():g0.clone();EU.set(o.rx||0,o.ry||0,o.rz||0);const s=o.s||1;
    g.applyMatrix4(M4.compose(V.set(x,y,z),Q.setFromEuler(EU),Array.isArray(s)?S1.set(...s):S1.set(s,s,s)));
    p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);
    const k=new T.Color(col);for(let i=0;i<g.attributes.position.count;i++)c.push(k.r,k.g,k.b);g.dispose()}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeBoundingSphere();return g}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n),ball=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b),cap=(r,l)=>new T.CapsuleGeometry(r,l,5,12),cone=(r,h,n=12)=>new T.ConeGeometry(r,h,n),tor=(r,t,a=Math.PI*2,n=7,m=22)=>new T.TorusGeometry(r,t,n,m,a);
// صندوق بحواف ناعمة
function rbox(w,h,d,r=.12){const s=new T.Shape,x=w/2-r,y=h/2-r,k=Math.min(r,.12);s.moveTo(-x,-y-r+k);
  const a=x,b=y,q=r-k;s.absarc(a,-b,q||.001,-Math.PI/2,0);s.absarc(a,b,q||.001,0,Math.PI/2);s.absarc(-a,b,q||.001,Math.PI/2,Math.PI);s.absarc(-a,-b,q||.001,Math.PI,Math.PI*1.5);
  const g=new T.ExtrudeGeometry(s,{depth:d-2*k,bevelThickness:k,bevelSize:k,bevelSegments:3,curveSegments:5});g.translate(0,0,-d/2+k);return g}
const C={taupe:'#8d776c',deep:'#33241e',wood:'#6b4a38',cream:'#f6f0e8',brass:'#d9a953',brass2:'#f0d6a6',wine:'#8a2f2a',leaf:'#4f8a3c',leaf2:'#7bb04e',dark:'#2d5a2c',stone:'#d9c3a0',skin:'#c98d62',hair:'#2a1a14'};

export function boot(api){
  const {canvas,on,snd,dish}=api;
  const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene,cam=new T.PerspectiveCamera(66,.6,.1,190),MIST='#dfe6d4';
  scene.fog=new T.Fog(MIST,38,118);
  scene.add(new T.HemisphereLight('#fffaf0','#8f9f78',2.3));const sun=new T.DirectionalLight('#fff0d0',2.1);sun.position.set(-5,9,7);scene.add(sun);
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const mesh=g=>new T.Mesh(g,mat);
  const TL=new T.TextureLoader,tex=u=>{const t=TL.load(u);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const logo=tex('img/logo.webp'),logoM=new T.MeshBasicMaterial({map:logo,transparent:true,polygonOffset:true,polygonOffsetFactor:-2});
  const decal=(r,x,y,z,ry=0)=>{const m=new T.Mesh(new T.CircleGeometry(r,28),logoM);m.position.set(x,y,z);m.rotation.y=ry;return m};
  const canv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};

  // ---------- السماء وجبال ظفار في الخريف ----------
  scene.background=canv(512,1024,(g,w,h)=>{
    let q=g.createLinearGradient(0,0,0,h*.62);q.addColorStop(0,'#a9c4c4');q.addColorStop(.45,'#d8e2d2');q.addColorStop(1,'#f6ecd2');g.fillStyle=q;g.fillRect(0,0,w,h);
    q=g.createRadialGradient(150,250,10,150,250,230);q.addColorStop(0,'#fff6d8ee');q.addColorStop(1,'#fff6d800');g.fillStyle=q;g.fillRect(0,0,w,h);
    const ridge=(y,a,f,top,bot)=>{g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,y+Math.sin(x*f+y)*a+Math.sin(x*f*2.7+y*2)*a*.4+Math.sin(x*f*9)*a*.07);g.lineTo(w,h);const s=g.createLinearGradient(0,y-a,0,y+150);s.addColorStop(0,top);s.addColorStop(1,bot);g.fillStyle=s;g.fill()};
    ridge(262,34,.012,'#a9c2ac','#dfe8d6');ridge(300,30,.017,'#7fa583','#d3e0c6');
    for(const [x,y,l,b] of [[352,322,64,9],[368,330,50,4],[118,318,58,7]]){const s=g.createLinearGradient(0,y,0,y+l);s.addColorStop(0,'#ffffff00');s.addColorStop(.2,'#ffffffdd');s.addColorStop(1,'#ffffff55');g.fillStyle=s;g.beginPath();g.moveTo(x,y);g.lineTo(x+b*.6,y);g.lineTo(x+b,y+l);g.lineTo(x-b*.4,y+l);g.fill()}
    ridge(356,20,.02,'#4f8558','#b9cfa6');
    for(let i=0;i<26;i++){const x=Math.random()*w,y=rnd(330,430),r=rnd(50,130),s=g.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,'#f7f6ea88');s.addColorStop(1,'#f7f6ea00');g.save();g.translate(0,y*.62);g.scale(1,.38);g.fillStyle=s;g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
    g.fillStyle=MIST;const s=g.createLinearGradient(0,380,0,440);s.addColorStop(0,'#dfe6d400');s.addColorStop(1,MIST);g.fillStyle=s;g.fillRect(0,380,w,h)});

  // ---------- الأرض والسكة ----------
  const road=canv(512,512,(g,w,h)=>{
    g.fillStyle='#b8a58f';g.fillRect(0,0,w,h);
    for(let y=0;y<8;y++)for(let x=-1;x<9;x++){const v=Math.random()*22-11|0;g.fillStyle=`rgb(${186+v},${167+v},${145+v})`;g.fillRect(x*64+(y%2)*32+1.5,y*64+1.5,61,61)}
    const px=w/7;
    for(const l of [-1,0,1]){const cx=w/2+l*LANE*px;
      g.fillStyle='#8f7a68';g.fillRect(cx-.82*px,0,1.64*px,h);
      for(let i=0;i<8;i++){g.fillStyle=i%2?'#5b4032':'#664939';g.fillRect(cx-.78*px,i*64+18,1.56*px,26);g.fillStyle='#ffffff14';g.fillRect(cx-.78*px,i*64+18,1.56*px,4)}
      for(const s of [-.5,.5]){g.fillStyle='#4a3a30';g.fillRect(cx+s*px-7,0,14,h);g.fillStyle='#e6c88e';g.fillRect(cx+s*px-4,0,8,h);g.fillStyle='#fff3d6';g.fillRect(cx+s*px-2,0,2.5,h)}}
    g.fillStyle='#efe4d2';g.fillRect(0,0,9,h);g.fillRect(w-9,0,9,h)});
  road.wrapS=road.wrapT=T.RepeatWrapping;road.repeat.set(1,20);road.anisotropy=8;
  const flat=(w,x,y,m)=>{const o=new T.Mesh(new T.PlaneGeometry(w,140,1,48),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,-56);o.frustumCulled=false;scene.add(o);return o};
  flat(7,0,0,new T.MeshLambertMaterial({map:road}));
  const grass=canv(256,256,(g,w,h)=>{g.fillStyle='#6d9f48';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){g.fillStyle=pick(['#5c8f3e','#7fb155','#8cbc5e','#578a3c']);g.fillRect(Math.random()*w,Math.random()*h,2,rnd(4,10))}});
  grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(8,20);const gm=new T.MeshLambertMaterial({map:grass});flat(56,-32.6,-.05,gm);flat(56,32.6,-.05,gm);
    { // الرصيف مقسّم عشان ينحني مع الطريق
    const g=make(Array.from({length:35},(_,i)=>[-1,1].map(s=>[box(.55,.34,4),i%2?C.cream:'#cdb9a2',s*3.8,.1,-i*4+12])).flat());const o=mesh(g);o.frustumCulled=false;scene.add(o)}

  // ---------- مجسمات ----------
  const frond=(a,y,l)=>{const o=[];for(let i=0;i<4;i++){const t=i/4,r=l*(.18+t*.8);o.push([box(l*.3,.05,.42*(1-t*.62)),i%2?C.leaf:C.leaf2,Math.cos(a)*r,y+.35-t*t*1.5,Math.sin(a)*r,{ry:-a,rz:-.05-t*.75}])}return o};
  const palm=h=>{const p=[];for(let i=0;i<7;i++)p.push([cyl(.15+(6-i)*.012,.2+(6-i)*.014,h/7+.05,8),i%2?'#8a6a4c':'#9b7a58',Math.sin(i/7*1.3)*.55,h*(i+.5)/7,0,{rz:-.09}]);
    const x=.53;for(let i=0;i<9;i++)p.push(...frond(i/9*6.283+.2,h,2.5).map(q=>(q[2]+=x,q)));for(const [a,b] of [[.2,.1],[-.2,.15],[0,-.22]])p.push([ball(.17,8,6),'#7c8c3a',x+a,h-.12,b]);return make(p)};
  const bush=()=>make([[ball(.8,10,8),C.leaf,0,.5,0],[ball(.6,10,8),C.leaf2,.7,.4,.2],[ball(.55,10,8),C.dark,-.65,.35,.1],...Array.from({length:7},()=>[ball(.08,6,5),pick(['#f6c5cf','#fff3d6','#e88a8c']),rnd(-.9,.9),rnd(.7,1.15),rnd(.1,.6)])]);
  const olive=()=>make([[cyl(.42,.32,.7,16),C.cream,0,.35,0],[cyl(.45,.45,.09,16),C.brass,0,.7,0],[cyl(.06,.09,1.2,8),'#7a5b43',0,1.2,0],[ball(.62,10,8),'#6f8a5b',0,2.05,0],[ball(.45,10,8),'#8aa56e',.4,1.8,.15],[ball(.42,10,8),'#5f7a4b',-.4,1.85,-.1],...Array.from({length:6},(_,i)=>[ball(.07,6,5),C.deep,Math.cos(i)*.58,1.9+Math.sin(i*2)*.25,Math.sin(i)*.5])]);
  const lamp=()=>make([[cyl(.07,.11,3.7,10),C.deep,0,1.85,0],[cyl(.22,.26,.25,12),C.deep,0,.12,0],[cyl(.05,.05,.8,8),C.deep,.38,3.6,0,{rz:Math.PI/2}],[cyl(.1,.3,.24,12),C.brass,.75,3.45,0],[ball(.19,12,10),'#fff0bf',.75,3.27,0]]);
  const arch=(x,y,z,w,h,c)=>[[box(w,h,.08),c,x,y+h/2,z],[cyl(w/2,w/2,.08,18),c,x,y+h,z,{rx:Math.PI/2}]];
  // بيت ظفاري
  const house=()=>{const a=rnd(3.2,4.4),h=rnd(3.4,5.4),p=[[box(4.4,h,a),C.stone,0,h/2,0],[box(4.7,.2,a+.3),'#ead9ba',0,h,0]];for(let i=-2;i<=2;i++)p.push([box(.5,.45,.3),'#ead9ba',i*.98,h+.3,a/2]);
    for(const x of [-1.2,1.2])p.push(...arch(x,1.6,a/2+.03,.75,.8,C.wood),...(h>4.4?arch(x,3.2,a/2+.03,.6,.55,C.wood):[]));p.push(...arch(0,0,a/2+.03,.95,1.5,'#4f7f8a'));
    for(const z of [-.9,.9])for(const s of [-1,1])p.push([box(.08,.95,.7),C.wood,s*2.22,2.1,z],[box(.09,.75,.5),'#ffe3a0',s*2.23,2.1,z]);return make(p)};
  // واجهة الكوفي
  const cafe=()=>{const g=new T.Group,p=[[box(7,4.6,4),C.taupe,0,2.3,0],[box(7.4,.3,4.4),C.cream,0,4.65,0],[box(7.05,.5,4.05),C.deep,0,.25,0]];
    for(const x of [-2.3,0,2.3])p.push(...arch(x,.5,2.03,1.5,1.7,C.brass),...arch(x,.55,2.08,1.3,1.6,x?'#ffdf9c':C.wood));
    for(let i=0;i<10;i++)p.push([box(.7,.09,1.35),i%2?C.cream:C.wine,-3.15+i*.7,3.35,2.6,{rx:.42}]);g.add(mesh(make(p)));g.add(decal(.62,0,4.0,2.06));return g};
  const hill=()=>make([[ball(5,14,10),C.leaf,0,-1.4,0,{s:[1.6,.9,1]}],[ball(3.4,12,9),C.leaf2,4,-1,1.5,{s:[1.4,.9,1]}],...Array.from({length:8},()=>[ball(rnd(.6,1),8,6),pick([C.dark,C.leaf2]),rnd(-6,6),rnd(1.4,2.8),rnd(1,3)])]);
  const T1=9; // طول عربة القطار
  const tramG=(()=>{const L=T1-.25,p=[[rbox(1.86,2.1,L,.3),C.taupe,0,1.55,-T1/2],[box(1.9,.34,L-.1),C.cream,0,1.02,-T1/2],[box(1.92,.07,L-.06),C.brass,0,1.22,-T1/2],[box(1.92,.07,L-.06),C.brass,0,.82,-T1/2],[box(1.5,.42,L-.8),C.deep,0,.32,-T1/2],[rbox(1.7,.32,L-.1,.14),C.cream,0,ROOF-.17,-T1/2],[box(.8,.08,L-1.2),C.brass2,0,ROOF-.01,-T1/2]];
    for(let i=0;i<5;i++)for(const s of [-1,1])p.push([box(.05,.72,1.15),C.deep,s*.93,1.95,-1.25-i*1.62],[box(.06,.6,1.02),'#ffe2a0',s*.935,1.95,-1.25-i*1.62]);
    for(let i=0;i<4;i++)for(const s of [-1,1])p.push([cyl(.3,.3,.16,14),'#20150f',s*.62,.3,-1.3-i*2.1,{rz:Math.PI/2}]);
    p.push([rbox(1.45,.78,.1,.12),C.deep,0,2.05,-.1],[rbox(1.28,.62,.1,.1),'#bfe0e2',0,2.05,-.07],[box(1.7,.16,.3),C.brass,0,.42,-.02]);
    for(const s of [-1,1])p.push([cyl(.15,.15,.12,14),C.brass,s*.64,.98,-.08,{rx:Math.PI/2}],[cyl(.11,.11,.14,14),'#fff6cf',s*.64,.98,-.05,{rx:Math.PI/2}]);return make(p)})();
  const tram=()=>{const g=new T.Group;g.add(mesh(tramG),decal(.33,0,1.2,.02));for(const s of [-1,1])g.add(decal(.42,s*.96,1.1,-4.5,s*Math.PI/2));return g};
  const RL=5.2,rampG=(()=>{const a=Math.atan2(ROOF,RL),l=Math.hypot(ROOF,RL),p=[[box(1.8,.14,l),'#a4754f',0,ROOF/2-.06,-RL/2,{rx:a}],[box(.1,.2,l),C.brass,-.9,ROOF/2,-RL/2,{rx:a}],[box(.1,.2,l),C.brass,.9,ROOF/2,-RL/2,{rx:a}]];for(let i=1;i<8;i++)p.push([box(1.6,.06,.1),C.brass2,0,ROOF*i/8+.05,-RL*i/8,{rx:a}]);for(const z of [.55,.95])for(const s of [-1,1])p.push([box(.1,ROOF*z,.1),C.wood,s*.75,ROOF*z/2,-RL*z]);return make(p)})();
  const sacks=make([...[[-.55,.28],[.55,.28],[0,.28],[-.28,.72],[.3,.72]].map(([x,y],i)=>[rbox(.78,.48,.62,.22),i%2?'#c9a26f':'#b98f5c',x,y,-.4,{rz:(i-2)*.05}]),...[[-.28,.74],[.3,.74]].map(([x,y])=>[ball(.12,10,8),C.deep,x,y,-.08,{s:[1,1.4,.3]}])]);
  const planter=make([[rbox(1.8,.5,.6,.08),C.deep,0,.27,-.4],[box(1.84,.07,.64),C.brass,0,.5,-.4],...Array.from({length:9},(_,i)=>[ball(.2,8,6),i%2?C.leaf:C.leaf2,-.8+i*.2,.66+(i%3)*.05,-.4+(i%2)*.1]),...Array.from({length:7},(_,i)=>[ball(.075,6,5),i%2?'#f3a7b5':'#fff3d6',-.72+i*.24,.88,-.24])]);
  const awning=make([...[-1,1].flatMap(s=>[[cyl(.06,.06,2.7,10),C.brass,s*.9,1.35,-.4],[cyl(.17,.2,.12,12),C.deep,s*.9,.06,-.4]]),...Array.from({length:6},(_,i)=>[box(.31,.07,1.1),i%2?C.cream:C.wine,-.775+i*.31,2.45,-.3,{rx:.35}]),...Array.from({length:6},(_,i)=>[box(.31,.62,.07),i%2?C.cream:C.wine,-.775+i*.31,1.93,.22]),...Array.from({length:6},(_,i)=>[cyl(.155,.155,.07,14),i%2?C.cream:C.wine,-.775+i*.31,1.62,.22,{rx:Math.PI/2}])]);
  const camelBody=make([[ball(.62,14,10),'#c79a66',0,1.55,0,{s:[.8,.85,1.5]}],[ball(.42,12,9),'#b98a56',0,2.05,.1,{s:[.8,1.05,1]}],[cyl(.17,.26,1.05,10),'#c79a66',0,1.95,-1,{rx:-.55}],[ball(.24,12,9),'#cfa371',0,2.52,-1.4,{s:[.85,.85,1.5]}],[ball(.15,10,8),'#dfb98a',0,2.42,-1.72],[ball(.045,6,5),'#1a100b',.17,2.6,-1.5],[ball(.045,6,5),'#1a100b',-.17,2.6,-1.5],[cone(.07,.18,6),'#b98a56',.13,2.75,-1.24],[cone(.07,.18,6),'#b98a56',-.13,2.75,-1.24],[cyl(.03,.03,.7,6),'#8f6a42',0,1.45,.95,{rx:.35}],[rbox(1.02,.16,.8,.07),C.wine,0,2.0,-.42],[box(1.04,.05,.12),C.brass,0,2.09,-.42]]);
  const legG=make([[cyl(.1,.08,1.15,8),'#b98a56',0,-.55,0],[ball(.12,8,6),'#8f6a42',0,-1.12,-.03]]);
  function camel(){const g=new T.Group;g.add(mesh(camelBody));g.legs=[[-.26,-.6],[.26,-.6],[-.26,.6],[.26,.6]].map(([x,z])=>{const l=mesh(legG);l.position.set(x,1.2,z);g.add(l);return l});return g}
  const coinG=make([[cyl(.36,.36,.09,20),'#f2bd3f',0,0,0,{rx:Math.PI/2}],[tor(.34,.045,Math.PI*2,4,20),'#ffe08a',0,0,0],...[-1,1].flatMap(s=>[[ball(.17,10,6),'#8a5118',0,0,s*.045,{s:[.82,1.25,.3],rz:.35}],[tor(.2,.02,1.5,3,6),'#ffe08a',-.13,-.07,s*.1,{rz:-.4}]])]);
  const cupG=make([[cyl(.42,.34,.06,20),C.cream,0,-.3,0],[cyl(.3,.19,.42,20),C.cream,0,-.05,0],[cyl(.26,.26,.03,20),'#4a2512',0,.16,0],[tor(.13,.035),C.cream,.32,-.03,0],[tor(.42,.02),C.brass,0,-.27,0,{rx:Math.PI/2}],[cone(.05,.3,6),'#fffaf0',0,.42,0],[cone(.04,.22,6),'#fffaf0',.12,.36,0]]);
  const magG=make([[tor(.27,.11,Math.PI),C.wine,0,.05,0],[cyl(.11,.11,.22,14),C.wine,-.27,-.05,0],[cyl(.11,.11,.22,14),C.wine,.27,-.05,0],[cyl(.115,.115,.14,14),C.cream,-.27,-.22,0],[cyl(.115,.115,.14,14),C.cream,.27,-.22,0]]);
  const kunG=make([[cyl(.36,.32,.3,20),'#d98c34',0,-.12,0],...[-.2,-.1,0].map(y=>[tor(.35,.03),'#f2b85c',0,y,0,{rx:Math.PI/2}]),[cyl(.3,.3,.06,20),C.cream,0,.06,0],...[[0,.16,0],[.15,.14,.08],[-.15,.14,.06],[.02,.14,-.16],[.02,.29,.02]].map(([x,y,z],i)=>[box(.16,.14,.16),i%2?'#ffcf5a':'#f7ae34',x,y,z,{ry:i}])]);

  // ---------- الشخصية ----------
  function hero(k){
    const g=new T.Group,top=new T.Group,om=k==='omani',SH={waiter:C.cream,barista:'#3a2b25',chef:'#fdfbf6',omani:'#fbf8f0'}[k],PT={waiter:C.deep,barista:'#4c5a6b',chef:'#4a4a50',omani:'#fbf8f0'}[k],AP={waiter:C.taupe,barista:C.wood}[k];
    const body=[[rbox(.62,.66,.36,.16),SH,0,.36,0],[cyl(.1,.12,.14,10),C.skin,0,.74,0]];
    if(AP)body.push([rbox(.5,.62,.06,.06),AP,0,.2,-.2],[box(.64,.07,.38),AP,0,.13,0],[box(.05,.34,.4),AP,.17,.56,0],[box(.05,.34,.4),AP,-.17,.56,0]);
    if(k==='waiter')body.push([box(.2,.08,.05),C.wine,0,.64,-.2]);
    if(k==='chef')body.push([cyl(.17,.19,.09,14),C.wine,0,.68,0],...[0,1,2].flatMap(i=>[-.09,.09].map(x=>[ball(.026,6,5),C.brass,x,.5-i*.15,-.19])));
    if(om)body.push([cyl(.3,.44,.92,18),SH,0,-.3,0,{s:[1,1,.78]}],[cyl(.02,.02,.3,6),C.wine,.06,.52,-.2],[ball(.04,8,6),C.wine,.06,.36,-.2]);
    top.add(mesh(make(body)));
    // الرأس
    const h=[[ball(.29,18,14),C.skin,0,.24,0,{s:[.95,1.05,.98]}],[ball(.05,8,6),C.skin,.28,.22,0],[ball(.05,8,6),C.skin,-.28,.22,0],[ball(.045,8,6),'#1d120d',.1,.27,-.265],[ball(.045,8,6),'#1d120d',-.1,.27,-.265],[ball(.014,6,5),'#ffffff',.113,.285,-.306],[ball(.014,6,5),'#ffffff',-.087,.285,-.306],[box(.1,.022,.03),C.hair,.1,.36,-.27,{rz:-.1}],[box(.1,.022,.03),C.hair,-.1,.36,-.27,{rz:.1}],[tor(.07,.014,Math.PI),'#7c3a2c',0,.17,-.27,{rz:Math.PI}],[ball(.036,8,6),'#b87a50',0,.215,-.3]];
    if(k!=='omani')h.push([ball(.305,16,12),C.hair,0,.29,.045,{s:[.97,1,.95]}]);else h.push([ball(.295,16,12),C.hair,0,.25,.05,{s:[.96,.9,.95]}]);
    if(k==='waiter')h.push([cyl(.29,.31,.16,20),C.taupe,0,.48,0],[cyl(.31,.27,.1,20),C.wood,0,.58,0],[cyl(.24,.24,.03,20),C.taupe,0,.46,-.2,{s:[1,1,.9]}]);
    if(k==='barista')h.push([ball(.32,18,12),C.wine,0,.38,.02,{s:[1,.82,1]}],[tor(.3,.05),'#a8433c',0,.38,.01,{rx:Math.PI/2-.12}]);
    if(k==='chef')h.push([cyl(.29,.27,.26,20),'#ffffff',0,.52,0],...[[0,0],[.16,.08],[-.16,.08],[.08,-.15],[-.1,-.14]].map(([x,z])=>[ball(.2,12,9),'#fdfbf6',x,.76,z]));
    if(om)h.push([cyl(.27,.3,.24,22),'#fffaf0',0,.48,0],[cyl(.24,.27,.04,22),'#fffaf0',0,.62,0],[tor(.288,.016),C.wine,0,.44,0,{rx:Math.PI/2}],[tor(.279,.013),C.brass,0,.55,0,{rx:Math.PI/2}],...Array.from({length:12},(_,i)=>[ball(.024,6,5),i%2?C.wine:C.brass,Math.sin(i/12*6.283)*.285,.495,Math.cos(i/12*6.283)*.285]));
    const head=mesh(make(h));head.position.y=.76;top.add(head);
    // شنطة التوصيل
    const bag=new T.Group;bag.add(mesh(make([[rbox(.74,.76,.42,.09),C.taupe,0,0,0],[box(.76,.05,.44),C.brass,0,.24,0],[box(.76,.03,.44),C.deep,0,-.34,0],[tor(.1,.025,Math.PI),C.deep,0,.38,0]])),decal(.24,0,-.05,.218));bag.position.set(0,.44,.41);top.add(bag);
    const arm=s=>{const a=new T.Group,f=new T.Group;a.add(mesh(make([[cap(.095,.24),SH,0,-.16,0]])));f.add(mesh(make([[cap(.075,.2),om||k==='chef'?SH:C.skin,0,-.13,0],[ball(.095,10,8),C.skin,0,-.32,0]])));f.position.y=-.32;f.rotation.x=1.5;a.add(f);a.position.set(s*.4,.6,0);a.f=f;top.add(a);return a};
    const leg=s=>{const a=new T.Group,f=new T.Group;a.add(mesh(make([[cap(.125,.24),PT,0,-.17,0]])));f.add(mesh(make([[cap(.105,.2),PT,0,-.15,0],[rbox(.19,.15,.36,.06),om?'#8a5a34':C.deep,0,-.35,-.07],[box(.2,.04,.37),C.cream,0,-.42,-.07]])));f.position.y=-.36;a.add(f);a.position.set(s*.16,.8,0);a.f=f;g.add(a);return a};
    top.position.y=.76;g.add(top);const A=[arm(-1),arm(1)],L=[leg(-1),leg(1)];
    return{g,top,head,A,L,om}}
  const HERO={};let H=null;const holder=new T.Group;scene.add(holder);
  function wear(k){if(!SKINS[k])k='waiter';HERO[k]=HERO[k]||hero(k);if(H)holder.remove(H.g);H=HERO[k];holder.add(H.g)}
  const shT=canv(64,64,g=>{const q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'#1c100ab0');q.addColorStop(1,'#1c100a00');g.fillStyle=q;g.fillRect(0,0,64,64)});
  const shadow=(w,d)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;return m};
  const mySh=shadow(1.3,1.3);scene.add(mySh);
  const chaser=camel(),cSh=shadow(1.6,3);chaser.scale.setScalar(.8);chaser.add(cSh);cSh.position.y=.03;scene.add(chaser);

  // ---------- جوانب الطريق ----------
  const props=[],side=(o,x,z,ry=0)=>{o.position.set(x,0,z);o.rotation.y=ry;scene.add(o);props.push(o)};
  const LEN=128,palms=[palm(5.4),palm(6.6),palm(4.6)],bushG=[bush(),bush()],oliveG=olive(),lampG=lamp(),houseG=[house(),house(),house()],hillG=hill();
  for(let i=0;i<16;i++){const s=i%2?1:-1;side(mesh(pick(palms)),s*rnd(5.4,7),-i*8+6,rnd(0,6))}
  for(let i=0;i<8;i++)for(const s of [-1,1]){side(mesh(lampG),s*4.5,-i*16+4,s>0?Math.PI:0);side(mesh(oliveG),s*4.65,-i*16-4)}
  for(let i=0;i<20;i++){const s=i%2?1:-1;side(mesh(pick(bushG)),s*rnd(5.6,9),-i*6.4,rnd(0,6))}
  for(let i=0;i<8;i++){const s=i%2?1:-1;if(i===2||i===5)side(cafe(),s*10.4,-i*16-2,-s*Math.PI/2);else side(mesh(pick(houseG)),s*rnd(10,12),-i*16-2,-s*Math.PI/2+rnd(-.12,.12))}
  for(let i=0;i<8;i++){const s=i%2?-1:1;side(mesh(hillG),s*rnd(18,24),-i*16-8,rnd(-.4,.4))}
  // لوحات الأصناف
  const font=(p,w=700)=>`${w} ${p}px M, serif`,boards=[];let bi=Math.random()*BOARDS.length|0,oi=0;
  const boardG=make([[box(4.1,3.1,.16),C.deep,0,3.35,0],[box(4.2,.09,.22),C.brass,0,4.92,0],[box(4.2,.09,.22),C.brass,0,1.78,0],[box(.09,3.2,.22),C.brass,-2.07,3.35,0],[box(.09,3.2,.22),C.brass,2.07,3.35,0],[cyl(.09,.11,1.8,8),C.deep,-1.4,.9,0],[cyl(.09,.11,1.8,8),C.deep,1.4,.9,0]]);
  const face=(b)=>{const off=OFFERS.length&&b.turn++%2===0?OFFERS[oi++%OFFERS.length]:null,k=off?off.k:BOARDS[bi++%BOARDS.length],im=new Image;im.onload=()=>{const g=b.c.getContext('2d');g.fillStyle='#fbf7f0';g.fillRect(0,0,512,388);g.drawImage(im,12,12,488,280);g.strokeStyle='#c8a06a';g.lineWidth=3;g.strokeRect(12,12,488,280);g.fillStyle=off?'#8a2f2a':'#33241e';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';let p=62;const t=off?off.t:dish(k);do g.font=font(p);while(g.measureText(t).width>480&&--p>24);g.fillText(t,256,342);b.t.needsUpdate=true};im.src=`img/b/${k}.webp`};
  for(let i=0;i<5;i++){const s=i%2?1:-1,g=new T.Group,c=document.createElement('canvas');c.width=512;c.height=388;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const f=new T.Mesh(new T.PlaneGeometry(3.95,2.99),new T.MeshBasicMaterial({map:t}));f.position.set(0,3.35,.09);g.add(mesh(boardG),f);const b={c,t,turn:i};g.b=b;face(b);side(g,s*6.7,-i*25.6-14,-s*.5);boards.push(g)}
  // ضباب الخريف
  const fogT=canv(128,64,g=>{const q=g.createRadialGradient(64,32,2,64,32,62);q.addColorStop(0,'#ffffffcc');q.addColorStop(1,'#ffffff00');g.setTransform(1,0,0,.5,0,16);g.fillStyle=q;g.fillRect(0,-32,128,128)});
  const fogs=Array.from({length:7},(_,i)=>{const m=new T.Mesh(new T.PlaneGeometry(26,7),new T.MeshBasicMaterial({map:fogT,transparent:true,opacity:.5,depthWrite:false,fog:false}));m.position.set((i%2?1:-1)*rnd(11,17),2.4,-i*17-26);scene.add(m);return m});

  // ---------- أشياء الطريق: كل نوع له مخزن يعاد استخدامه ----------
  const NEW={tram,ramp:()=>mesh(rampG),sacks:()=>mesh(sacks),planter:()=>mesh(planter),awning:()=>mesh(awning),camel:()=>{const c=camel();c.rotation.y=Math.PI/2;const w=new T.Group;c.position.set(.05,0,-.6);c.scale.setScalar(.82);w.add(c,shadow(2.4,1.8));w.children[1].position.set(0,.03,-.6);return w},
    esp:()=>mesh(cupG),mag:()=>mesh(magG),x2:()=>mesh(kunG),dish:()=>{const g=new T.Group,m=new T.Mesh(new T.CircleGeometry(.52,30),new T.MeshBasicMaterial);m.position.z=.05;const b=m.clone();b.rotation.y=Math.PI;b.position.z=-.05;g.add(mesh(ringG),m,b);g.m=m.material;return g}};
  const ringG=make([[cyl(.56,.56,.07,32),C.cream,0,0,0,{rx:Math.PI/2}],[tor(.56,.05),C.brass,0,0,0]]);
  const pool={},get=k=>{const m=(pool[k]=pool[k]||[]).pop()||NEW[k]();m.visible=true;m.rotation.set(0,0,0);scene.add(m);return m},put=o=>{scene.remove(o.m);(pool[o.k]=pool[o.k]||[]).push(o.m)};
  const dishT={},dt=k=>dishT[k]=dishT[k]||(()=>{const t=tex(`img/d/${k}.webp`);t.repeat.set(164/264,1);t.offset.set((1-164/264)/2,0);return t})();
  const MAXC=160,coins=new T.InstancedMesh(coinG,new T.MeshLambertMaterial({vertexColors:true,emissive:'#6b4408',emissiveIntensity:.8}),MAXC);coins.frustumCulled=false;scene.add(coins);
  const spk=new T.BufferGeometry,sp=new Float32Array(3*60).fill(-99),sv=Array.from({length:60},()=>({x:0,y:0,z:0,l:0}));spk.setAttribute('position',new T.BufferAttribute(sp,3));const spark=new T.Points(spk,new T.PointsMaterial({color:'#ffd766',size:.17,fog:false}));spark.frustumCulled=false;scene.add(spark);let si=0;
  const burst=(x,y,z,n)=>{for(let i=0;i<n;i++){const j=si++%60;sp.set([x,y,z],j*3);Object.assign(sv[j],{x:rnd(-2.5,2.5),y:rnd(1,4.5),z:rnd(-2,2),l:.45})}};
  const aura=new T.Mesh(new T.SphereGeometry(1.15,20,14),new T.MeshBasicMaterial({color:'#ffcf66',transparent:true,opacity:.22,depthWrite:false}));holder.add(aura);aura.position.y=.95;

  // ---------- حالة المشوار ----------
  let obs=[],items=[],cs=[],mode='idle',lane=0,from=0,x=0,y=0,vy=0,air=false,slide=0,hot=0,grace=0,t=0,next=0,clear=[0,0,0],nChunk=0,dead=0,sway=0,tut=false,st=null,kw=0,kx=0;
  const zero=()=>({dist:0,coins:0,dishes:0,jumps:0,roof:0,score:0,got:[],pw:{esp:0,mag:0,x2:0},revived:false});st=zero();
  const wipe=()=>{obs.forEach(put);items.forEach(put);obs=[];items=[];cs=[];clear=[0,0,0]};
  const speed=()=>Math.min(RUN.speed[1],RUN.speed[0]+st.dist/RUN.ramp)*(st.pw.esp>0?1.25:1);
  const addO=(k,l,z,len,h,o={})=>{const m=get(k);if(k==='tram')m.children.forEach(c=>c.visible=true);const q={k,l,x:l*LANE,z,b:z,len,h,m,was:false,...o};obs.push(q);return q};
  const addI=(k,l,z,h=1)=>{const m=get(k),q={k,x:l*LANE,z,y:h,m};if(k==='dish'){q.d=PICK[(kx++)%PICK.length];m.m.map=dt(q.d);m.m.needsUpdate=true}items.push(q)};
  const line=(l,z,n,h=.85,f)=>{for(let i=0;i<n&&cs.length<MAXC;i++)cs.push({x:l*LANE,y:f?f(i/(n-1)):h,z:z-i*1.5,roof:h>2})};
  const over=(l,z)=>line(l,z+4.4,7,.85,u=>.95+Math.sin(u*Math.PI)*1.55);
  const low=(l,z)=>addO(pick(['sacks','planter']),l,z,.8,.85,{t:'low'}),high=(l,z)=>addO('awning',l,z,.5,0,{t:'high'});
  const train=(l,z,n,r,mv)=>{let q=z;if(r){addO('ramp',l,q,RL,ROOF,{t:'ramp'});q-=RL}for(let i=0;i<n;i++)addO('tram',l,q-i*T1,T1,ROOF,{t:'tram',mv,b0:z})};
  // كل مقطع فيه طريق سالك واحد على الأقل
  function chunk(z){
    const n=nChunk++,ls=[-1,0,1].sort(()=>Math.random()-.5),[a,b,c]=ls,busy=l=>clear[l+1]>0;clear=clear.map(v=>Math.max(0,v-1));let len=14;const lv=Math.min(1,st.dist/900),r=Math.random();
    if(tut&&n<4){if(n===0){line(-1,z,6);line(1,z,6);addO('camel',0,z-3,1.3,2.4,{t:'block',tip:'اسحب يمين أو يسار'})}if(n===1)for(const l of ls){const o=low(l,z-6);o.tip='اسحب فوق وانقز';over(l,z-6)}if(n===2)for(const l of ls){const o=high(l,z-6);o.tip='اسحب تحت وانزل';line(l,z-3,5,.5)}if(n===3){train(0,z,2,true);line(0,z-RL-1,9,ROOF+.85);line(0,z-.8,3,1.4,u=>1+u*2);len=RL+T1*2}return len}
    if(r<.3){ // حواجز
      const k=[a,b,c].map((l,i)=>i===0?pick(['low','high','none']):busy(l)?'none':Math.random()<.35+lv*.35?pick(['low','high','camel']):'none');if(k.every(v=>v==='none'))k[1]='low';
      ls.forEach((l,i)=>{if(k[i]==='low'){low(l,z-6);if(i<2)over(l,z-6)}else if(k[i]==='high'){high(l,z-6);if(i<2)line(l,z-3,5,.5)}else if(k[i]==='camel')addO('camel',l,z-6,1.3,2.4,{t:'block'});else if(!i)line(l,z,8)});len=14}
    else if(r<.56){ // قطار واقف في مسارين
      const two=Math.random()<.35+lv*.5,cars=1+(Math.random()<.5?1:0);train(b,z,cars,false);if(two)train(c,z-rnd(0,2),cars,false);line(a,z-1,Math.min(10,cars*5));if(Math.random()<lv*.6){const q=z-cars*T1*.55;Math.random()<.5?low(a,q):high(a,q)}else if(Math.random()<.3)addI('dish',a,z-cars*T1-1);len=cars*T1+2}
    else if(r<.8){ // قطار بمنصة: اركض فوقه
      const cars=2+(Math.random()<.5?1:0);train(a,z,cars,true);line(a,z-.8,3,1.4,u=>1+u*2);line(a,z-RL-1,cars*5,ROOF+.85);if(Math.random()<.45)addI(pick(['dish','x2','mag']),a,z-RL-cars*T1+1.2,ROOF+1);train(b,z-RL,cars,false);if(Math.random()<lv)low(c,z-RL-T1);len=RL+cars*T1+1}
    else{ // قطار جاي
      train(b,z-8,2,false,true);clear[b+1]=3;line(a,z-1,8);if(!busy(c)&&Math.random()<.5+lv*.4)Math.random()<.5?low(c,z-7):high(c,z-7);if(Math.random()<lv*.7)low(a,z-15);len=8+T1*2}
    if(n%4===2)addI('dish',a,z-len-4,1.05);if(n%6===4)addI(pick(['esp','esp','mag','x2']),pick([-1,0,1]),z-len-5,1);
    return len}
  function fill(){while(next>-FAR){const l=chunk(next);next-=l+speed()*.85+6}}

  // ---------- حركة اللاعب ----------
  const go=d=>{if(mode!=='run')return;const l=clamp(lane+d,-1,1);if(l===lane){snd.no();return}from=lane;lane=l;snd.move()};
  const jump=()=>{if(mode!=='run'||air)return;vy=11.6;air=true;slide=0;st.jumps++;snd.jump()};
  const down=()=>{if(mode!=='run')return;slide=.62;if(air)vy=-17;snd.move()};
  function bump(){lane=from;grace=.35;snd.hit();sway=.35;if(hot>0){crash(true);return}hot=7;on.tip('انتبه، الجمل وراك!')}
  function crash(caught){if(mode!=='run')return;mode='dead';dead=0;snd.crash();vy=5;air=true;sway=.5;hot=3;burst(x,y+1,0,18)}
  function hit(o,front){
    if(st.pw.esp>0||grace>0){if(o.fly)return;if(st.pw.esp>0||front){o.fly=1;o.fx=rnd(-5,5);burst(x,y+1,-.5,10);snd.hit()}return}
    front?crash():bump()}
  function sub(d){
    t+=d;const v=mode==='run'?speed():0,mv=v*d;st.dist+=mv;next+=mv;
    if(mode==='run'){const m=st.pw.x2>0?2:1;st.score+=mv*m;for(const k in st.pw)if(st.pw[k]>0&&(st.pw[k]-=d)<=0){st.pw[k]=0;if(k==='esp')grace=1.2}fill()}
    hot=Math.max(0,hot-d);grace=Math.max(0,grace-d);slide=Math.max(0,slide-d);sway=Math.max(0,sway-d);
    const tx=lane*LANE,dx=tx-x;x+=Math.sign(dx)*Math.min(Math.abs(dx),d*(13+v*.25));
    let gr=0;
    for(const o of obs){o.b+=mv;if(o.fly){o.fly+=d;o.z+=mv;o.m.position.set(o.x+o.fx*(o.fly-1),(o.fly-1)*9-(o.fly-1)**2*7,o.z-(o.fly-1)*9);o.m.rotation.x+=d*4;continue}
      if(o.mv){const f=o.b0+=mv;o.z=o.b+(f<0?f*.55:f*.55)}else o.z=o.b;o.m.position.set(o.x,0,o.z);
      if(o.tip&&o.z>-15&&mode==='run'){on.tip(o.tip);o.tip=null}
      const inZ=o.z>-.3&&o.z-o.len<.3,inX=Math.abs(x-o.x)<(o.t==='high'||o.t==='low'?1.05:1.18);
      if(inZ&&inX&&mode==='run'){const front=!o.was;
        if(o.t==='tram'){if(y>=ROOF-.55)gr=Math.max(gr,ROOF);else hit(o,front)}
        else if(o.t==='ramp'){const h=clamp((o.z+.1)/RL,0,1)*ROOF;if(h-y<.9)gr=Math.max(gr,h);else hit(o,front)}
        else if(o.t==='low'){if(y<.62)hit(o,true)}
        else if(o.t==='high'){if(!(slide>0&&y<1)&&y<2.2)hit(o,true)}
        else if(y<2)hit(o,front)}
      o.was=inZ}
    vy-=34*d;y+=vy*d;if(y<=gr){if(air&&vy<-6&&mode==='run')snd.land();y=gr;vy=0;air=false}else if(y>gr+.12)air=true;
    for(const c of cs){c.z+=mv;if(mode!=='run')continue;const ax=x-c.x,ay=y+.9-c.y;if(st.pw.mag>0&&c.z>-13&&c.z<1){const f=Math.min(1,d*9);c.x+=ax*f;c.y+=ay*f;c.z+=(-c.z)*f*.5}
      if(Math.abs(c.z)<.75&&Math.abs(ax)<.85&&Math.abs(ay)<1.15){c.z=99;st.coins++;st.score+=RUN.coin*(st.pw.x2>0?2:1);if(c.roof)st.roof++;snd.coin();burst(x,y+1,-.4,4)}}
    for(const o of items){o.z+=mv;if(mode==='run'&&Math.abs(o.z)<.8&&Math.abs(x-o.x)<1&&Math.abs(y+.9-o.y)<1.3){o.z=99;burst(x,y+1.2,-.4,12);snd.power();
      if(o.k==='dish'){st.dishes++;st.score+=RUN.dish*(st.pw.x2>0?2:1);st.got.push(o.d);on.dish(o.d)}else{st.pw[o.k]=RUN.power[o.k];on.tip({esp:'إسبريسو! محد يوقفك',mag:'مغناطيس العملات',x2:'كنافة بالمانجو! نقاطك دبل'}[o.k])}}}
    obs=obs.filter(o=>o.z-o.len<9&&!(o.fly>2.2)||(put(o),false));items=items.filter(o=>o.z<9||(put(o),false));cs=cs.filter(o=>o.z<8);
    road.offset.y=(road.offset.y+mv/7)%1;grass.offset.y=(grass.offset.y+mv/7)%1;
    for(const o of props){o.position.z+=mv;if(o.position.z>14){o.position.z-=LEN;if(o.b)face(o.b)}}
    for(const f of fogs){f.position.z+=mv*.8+d*.4;if(f.position.z>-9)f.position.z-=112}
    for(let i=0;i<60;i++){const s=sv[i];if(s.l>0){s.l-=d;sp[i*3]+=s.x*d;sp[i*3+1]+=s.y*d;sp[i*3+2]+=s.z*d+mv*.3;s.y-=11*d;if(s.l<=0)sp[i*3+1]=-99}}
    if(mode==='dead'){dead+=d;if(dead>1.15){mode='over';on.over(st)}}}

  // ---------- الرسم ----------
  const look=new T.Vector3(0,1.4,-8),eye=new T.Vector3(0,2,5);let fresh=true;
  function pose(d){
    const run=mode==='run',v=speed(),p=t*(run?7.2+v*.33:2),s=Math.sin(p),c=Math.cos(p),{top,A,L,g,head,om}=H;holder.position.set(x,y,0);aura.visible=run&&(st.pw.esp>0||st.pw.mag>0)&&(Math.min(...Object.values(st.pw).filter(q=>q>0))>1.5||t*8%2<1);aura.material.color.set(st.pw.esp>0?'#ffcf66':'#e88a8c');
    g.rotation.set(0,0,0);g.position.set(0,0,0);top.rotation.set(0,0,0);head.rotation.set(0,0,0);g.scale.set(1,1,1);
    if(mode==='idle'){g.rotation.y=Math.PI+Math.sin(t*.7)*.35;top.position.y=.76+Math.sin(t*2)*.012;A[0].rotation.set(-.1,0,-.12);A[1].rotation.set(-.35,0,2.5+Math.sin(t*5)*.25);A[0].f.rotation.x=.25;A[1].f.rotation.x=.3;for(const l of L){l.rotation.set(0,0,0);l.f.rotation.x=0}return}
    if(mode==='dead'||mode==='over'){const q=Math.min(1,dead*3);g.rotation.x=q*1.45;g.position.set(0,q*.22,q*.4);A[0].rotation.set(0,0,-1.9*q);A[1].rotation.set(0,0,1.9*q);L[0].rotation.set(-.3*q,0,0);L[1].rotation.set(.2,0,0);return}
    const lean=clamp((lane*LANE-x)*.22,-.35,.35);g.rotation.z=-lean;g.rotation.y=-lean*.9;top.position.y=.76+Math.abs(c)*.07;top.rotation.x=-.16;
    const k=om?.62:1;
    if(slide>0&&!(air&&y>1)){g.rotation.x=1.18;g.position.set(0,.2,.75);top.rotation.x=-.45;head.rotation.x=-.4;L[0].rotation.x=.12;L[1].rotation.x=-.25;L[0].f.rotation.x=0;L[1].f.rotation.x=-.5;A[0].rotation.set(-.5,0,-1);A[1].rotation.set(-.5,0,1);return}
    if(air){L[0].rotation.x=1.1*k;L[0].f.rotation.x=-1.2;L[1].rotation.x=-.5*k;L[1].f.rotation.x=-.7;A[0].rotation.set(2.3,0,-.4);A[1].rotation.set(1.6,0,.5);for(const a of A)a.f.rotation.x=.5;return}
    L[0].rotation.x=s*1.02*k;L[1].rotation.x=-s*1.02*k;L[0].f.rotation.x=-Math.max(0,-c)*1.5-.12;L[1].f.rotation.x=-Math.max(0,c)*1.5-.12;top.rotation.y=-s*.12;A[0].rotation.set(-s*1.05,0,-.14);A[1].rotation.set(s*1.05,0,.14);for(const a of A)a.f.rotation.x=1.5}
  const m4=new T.Matrix4,ry=new T.Matrix4;
  function draw(d){
    pose(d);
    for(let i=0;i<cs.length;i++){const c=cs[i];m4.makeTranslation(c.x,c.y,c.z).multiply(ry.makeRotationY(t*3.4+c.z*.28));coins.setMatrixAt(i,m4)}coins.count=cs.length;coins.instanceMatrix.needsUpdate=true;spk.attributes.position.needsUpdate=true;
    for(const o of items){o.m.position.set(o.x,o.y+Math.sin(t*4)*.1,o.z);o.m.rotation.y=o.k==='dish'?Math.sin(t*2)*.5:t*2.5}
    let gr=0;for(const o of obs)if(!o.fly&&Math.abs(x-o.x)<1&&o.z>0&&o.z-o.len<0)gr=o.t==='tram'?ROOF:o.t==='ramp'?o.z/RL*ROOF:gr;mySh.position.set(x,Math.min(gr,y)+.04,0);mySh.scale.setScalar(clamp(1-(y-gr)*.2,.4,1));
    // الجمل
    const cz=mode==='idle'?-7:mode==='dead'||mode==='over'?1.2:hot>0?2.3+(7-Math.min(7,hot))*.5:10;kw+=(cz-kw)*Math.min(1,d*4);chaser.visible=mode==='idle'||kw<7;chaser.position.set(mode==='idle'?1.5:x*.8+1.15,0,kw);chaser.rotation.y=mode==='idle'?2.6:0;
    chaser.legs.forEach((l,i)=>l.rotation.x=mode==='run'?Math.sin(t*11+(i%3?0:Math.PI))*.75:0);
    const a=cam.aspect,tall=clamp(.62-a,0,.2)*7;
    if(mode==='idle'){eye.set(0,2.5,7+tall);look.set(0,api.low()?-1.75:-1.15,-1)}else{eye.set(x*.72,4.7+y*.62,6.5+tall);look.set(x*.72,1.2+y*.55,-7)}
    if(sway>0)eye.x+=Math.sin(t*60)*sway*.25;
    if(fresh){cam.position.copy(eye);cam.L=look.clone();fresh=false}cam.position.lerp(eye,Math.min(1,d*(mode==='run'?9:4)));cam.L.lerp(look,Math.min(1,d*(mode==='run'?9:4)));cam.lookAt(cam.L);
    R.render(scene,cam)}
  // الحجم والدقة: تنزل الدقة لو الجوال بطيء
  let pr=Math.min(2,devicePixelRatio||1),slow=0;const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
  const ro=new ResizeObserver(size);ro.observe(canvas);size();
  let last=0,live=false,frozen=false;
  function frame(n){if(!live)return;requestAnimationFrame(frame);const raw=(n-last)/1000;last=n;if(document.hidden)return;const d=clamp(raw,0,.05);
    if(!api.test){slow=raw>.03?slow+1:Math.max(0,slow-.5);if(slow>50&&pr>1){pr=Math.max(1,pr-.35);slow=0;size()}}
    if(!frozen){const k=Math.max(1,Math.ceil(d*60));for(let i=0;i<k;i++)sub(d/k);if(mode==='run')on.hud(st)}draw(d)}
  wear('waiter');
  const G={RUN,SKINS,wear,go,jump,down,
    open(){wipe();mode='idle';st=zero();lane=x=y=vy=hot=0;kw=-7;fresh=true;frozen=false;if(!live){live=true;last=performance.now();size();requestAnimationFrame(frame)}},
    close(){live=false;wipe();mode='idle'},
    start(first){wipe();st=zero();lane=from=x=y=vy=slide=hot=grace=sway=0;air=false;nChunk=0;tut=first;next=-34;mode='run';frozen=false;kw=5;hot=2.2;on.hud(st);fill()},
    // للتصوير والفحص: ترتيب ثابت
    stage(f){f({train,line,addO,low,high,addI,ROOF,RL})},
    revive(){for(const o of obs)if(o.z>-32)o.b=o.z=o.b0=99;mode='run';st.revived=true;vy=0;y=0;air=false;grace=2;hot=0;kw=10;frozen=false},
    freeze(v){frozen=v;last=performance.now()},
    get s(){return{mode,lane,x,y,air,slide,hot,st,obs,speed:speed(),n:nChunk,frozen,tris:R.info.render.triangles,calls:R.info.render.calls}},sub,draw};
  return G}
