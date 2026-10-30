import * as THREE from 'three';

// Original, metre-scale sculpted surfaces. Ring profiles keep the silhouette
// continuous while sharing geometry between every player and both camera modes.
function surface(rings, segments, {start = -Math.PI, sweep = Math.PI * 2, shade, deform, caps = true} = {}) {
  const positions = [], colours = [], uv = [], indices = [], stride = segments + 1;
  const bottom = rings[0][0], height = rings.at(-1)[0] - bottom;
  rings.forEach(([y, rx, rz, z = 0, tone = 1], row) => {
    for (let column = 0; column <= segments; column++) {
      const u = column / segments, angle = start + sweep * u;
      const point = {x: Math.sin(angle) * rx, y, z: Math.cos(angle) * rz + z};
      deform?.(point, angle, row);
      positions.push(point.x, point.y, point.z); uv.push(u, (y - bottom) / height);
      const value = shade ? shade(y, angle, tone) : tone;
      colours.push(value, value, value);
      if (row < rings.length - 1 && column < segments) {
        const a = row * stride + column, b = a + stride;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  });
  if (caps && sweep === Math.PI * 2) {
    for (const row of [0, rings.length - 1]) {
      const [y, rx, rz, z = 0, tone = 1] = rings[row], centre = positions.length / 3;
      positions.push(0, y, z); colours.push(tone, tone, tone); uv.push(.5, .5);
      for (let j = 0; j <= segments; j++) {
        const angle = start + Math.PI * 2 * j / segments;
        positions.push(Math.sin(angle) * rx, y, Math.cos(angle) * rz + z);
        colours.push(tone, tone, tone); uv.push(j / segments, row ? 1 : 0);
        if (j < segments) {
          const a = centre + 1 + j, b = a + 1;
          indices.push(...(row === 0 ? [centre, b, a] : [centre, a, b]));
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  // The duplicated UV seam must share a normal, otherwise the back is creased.
  if (sweep === Math.PI * 2) {
    const normal = geometry.attributes.normal, average = new THREE.Vector3();
    for (let row = 0; row < rings.length; row++) {
      const a = row * stride, b = a + segments;
      average.set(normal.getX(a) + normal.getX(b), normal.getY(a) + normal.getY(b), normal.getZ(a) + normal.getZ(b)).normalize();
      normal.setXYZ(a, average.x, average.y, average.z); normal.setXYZ(b, average.x, average.y, average.z);
    }
  }
  geometry.computeBoundingSphere(); return geometry;
}

const shirt = [
  [0,.155,.102,0,.83],[.012,.16,.107],[.04,.158,.106],[.09,.155,.106],
  [.15,.162,.112],[.21,.177,.123],[.27,.194,.132],[.32,.205,.128],
  [.365,.207,.111],[.392,.188,.099],[.421,.145,.084],
  [.446,.092,.065],[.46,.064,.055,0,.8]
];
const head = [
  [-.128,.026,.03,.022,.85],[-.119,.043,.045,.018],[-.107,.059,.058,.01],
  [-.094,.069,.068,.004],[-.079,.076,.077,0],[-.061,.079,.081],
  [-.044,.084,.086],[-.027,.091,.089],[-.012,.094,.09],
  [.005,.092,.091],[.021,.089,.092],[.036,.09,.094],
  [.052,.089,.096,-.002],[.073,.084,.093,-.005],[.096,.074,.083,-.008],
  [.117,.055,.064,-.009],[.133,.031,.039,-.01],[.141,.004,.005,-.01]
];

const gaussian=(value,centre,width)=>Math.exp(-(((value-centre)/width)**2));

// The nose, brow, cheekbones, lips and chin belong to the head surface rather
// than being a collection of floating primitive shapes.
function sculptFace(p,angle) {
  const front=Math.max(0,Math.cos(angle));if(front<.15)return;
  const nose=gaussian(p.x,0,.014)*(gaussian(p.y,.012,.035)*.009+gaussian(p.y,-.026,.018)*.018);
  const nostrils=gaussian(Math.abs(p.x),.012,.009)*gaussian(p.y,-.039,.008)*.004;
  const sockets=gaussian(Math.abs(p.x),.037,.019)*gaussian(p.y,.022,.013)*-.003;
  const brow=gaussian(Math.abs(p.x),.036,.025)*gaussian(p.y,.041,.008)*.003;
  const cheek=gaussian(Math.abs(p.x),.05,.022)*gaussian(p.y,-.019,.021)*.003;
  const lips=gaussian(p.x,0,.025)*(gaussian(p.y,-.065,.004)*.004+gaussian(p.y,-.073,.004)*.004);
  p.z+=(nose+nostrils+sockets+brow+cheek+lips+gaussian(p.x,0,.027)*gaussian(p.y,-.105,.015)*.008)*front**4;
}

// Merge authored small surfaces into a shared mesh, retaining a single batch
// for the hand, including fingers. No draw call is added per finger.
function joinSurfaces(pieces) {
  const arrays={position:[],normal:[],color:[],uv:[]},indices=[];let offset=0;
  for(const g of pieces){for(const name of Object.keys(arrays))arrays[name].push(...g.attributes[name].array);
    indices.push(...Array.from(g.index.array,i=>i+offset));offset+=g.attributes.position.count;g.dispose();}
  const g=new THREE.BufferGeometry();for(const [name,array] of Object.entries(arrays))g.setAttribute(name,new THREE.Float32BufferAttribute(array,name==='uv'?2:3));
  g.setIndex(indices);g.computeBoundingSphere();return g;
}

function handGeometry(segments) {
  const pieces=[surface([[-.041,.028,.015,.006],[-.026,.035,.019],[.003,.033,.02],[.028,.023,.017],[.04,.022,.017]],segments)];
  for(let i=0;i<4;i++){
    const length=[.058,.067,.062,.047][i],x=(i-1.5)*.017;
    const g=surface([[-.039-length,.004,.005,.021],[-.033-length,.007,.007,.021],[-.035-length*.55,.008,.009,.012],[-.029,.0085,.009,0]],Math.max(6,segments-2));
    g.translate(x,0,0);pieces.push(g);
  }
  const thumb=surface([[-.048,.005,.007,.023],[-.035,.01,.01,.018],[-.006,.012,.013,.007],[.011,.012,.013]],Math.max(6,segments-2));
  thumb.rotateZ(-.4);thumb.translate(-.03,0,0);pieces.push(thumb);return joinSurfaces(pieces);
}

function mirrorSurface(source) {
  const g=source.clone().scale(-1,1,1),indices=g.index.array;
  for(let i=0;i<indices.length;i+=3){const a=indices[i];indices[i]=indices[i+1];indices[i+1]=a;}
  return g;
}

export function bendArmMaterial(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 elbowQuaternion;
      attribute float elbowWeight;
      vec4 armBlend(){vec4 q=elbowQuaternion.w<0.0?-elbowQuaternion:elbowQuaternion;return normalize(mix(vec4(0.,0.,0.,1.),q,elbowWeight));}
      vec3 armRotate(vec3 p,vec4 q){return p+2.0*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
    `).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      objectNormal=armRotate(objectNormal,armBlend());
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 elbow=vec3(0.,-.285,0.);transformed=armRotate(position-elbow,armBlend())+elbow;
    `);
  };
  material.customProgramCacheKey=()=> 't11-continuous-arm-v1';return material;
}

function shortsGeometry(segments) {
  const positions=[],colours=[],uv=[],indices=[],sides=[],weights=[];
  const rings=[[-.255,.092,.087,0,1,.84],[-.242,.096,.091,0,1,1],[-.21,.098,.095,.08,.96,1],[-.18,.1,.099,.25,.72,1],[-.15,.101,.102,.6,.35,1],[-.115,.102,.106,.92,.05,1],[-.075,.1,.11,1,0,1],[.005,.1,.112,1,0,1],[.095,.1,.104,1,0,.9]];
  for(const side of [-1,1]) {
    const base=positions.length/3;
    rings.forEach(([y,radius,depth,join,weight,tone],row)=>{
      for(let j=0;j<=segments;j++){
        const a=j/segments*Math.PI*2,sin=Math.sin(a),cos=Math.cos(a);
        // Each leg opening blends into half of the common waistband. The
        // inside surfaces meet at the crotch instead of stacking rigid tubes.
        const circular=.104+sin*radius,waist=Math.max(0,sin)*(row===rings.length-1?.157:.177);
        const fold=Math.sin(a*5+y*42)*.0018*(1-join);
        positions.push(side*(circular*(1-join)+waist*join+sin*fold),y,cos*(depth+fold));
        colours.push(tone,tone,tone);uv.push(j/segments,(y+.28)/.345);sides.push(side);weights.push(weight);
        if(row<rings.length-1&&j<segments){const a=base+row*(segments+1)+j,b=a+segments+1;
          indices.push(...(side===1?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));}
      }
    });
  }
  const geometry=new THREE.BufferGeometry();
  for(const [name,array,size] of [['position',positions,3],['color',colours,3],['uv',uv,2],['legSide',sides,1],['legWeight',weights,1]])geometry.setAttribute(name,new THREE.Float32BufferAttribute(array,size));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

// Two visual hip rotations bend the garment with the legs. The shared match
// state and its collision model are never read or altered by this shader.
export function bendShortsMaterial(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 legLeftQuaternion;
      attribute vec4 legRightQuaternion;
      attribute float legSide;
      attribute float legWeight;
      vec3 rotateLeg(vec3 p,vec4 q){return p+2.0*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
    `).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec4 normalLeg=legSide<0.0?legLeftQuaternion:legRightQuaternion;
      objectNormal=normalize(mix(objectNormal,rotateLeg(objectNormal,normalLeg),legWeight));
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 bendLeg=legSide<0.0?legLeftQuaternion:legRightQuaternion;
      vec3 hip=vec3(legSide*.104,-.09,0.0);
      transformed=mix(position,rotateLeg(position-hip,bendLeg)+hip,legWeight);
    `);
  };
  material.customProgramCacheKey=()=> 't11-continuous-shorts-v1';return material;
}

export function createPlayerGeometries(detail = 'near') {
  const near=detail==='near',n = near ? 24 : 10, limb = near ? 12 : 8;
  const shapes = {};
  const add = (name, rings, segments = limb, options) => shapes[name] = surface(rings, segments, options);
  add('jersey', shirt, n, {deform(p, angle) {
    // Small sewn-in folds around the hem, rather than rigid straight sides.
    const fold = Math.sin(angle * 6 + p.y * 35) * .0018 * Math.max(0, 1 - p.y / .25);
    p.x += Math.sin(angle) * fold; p.z += Math.cos(angle) * fold;
  }});
  add('shirtStripe',shirt.filter(r=>r[0]>=.012&&r[0]<=.421).map(([y,rx,rz,z=0])=>[y,rx+.0035,rz+.0035,z]),4,{start:-.64,sweep:.19,caps:false});
  add('shirtBand',[[.24,.189,.130],[.27,.198,.136],[.28,.2,.135]],n,{caps:false});
  shapes.shorts=shortsGeometry(n);
  add('sleeve', [[-.148,.058,.056,0,.84],[-.136,.063,.061],[-.09,.066,.065],[-.04,.068,.065],[.003,.061,.057],[.023,.045,.043],[.035,.021,.022]], near?20:8);
  add('arm',[[-.526,.024,.023],[-.5,.027,.025],[-.46,.033,.03],[-.41,.04,.036],[-.36,.045,.039],[-.315,.04,.036],[-.285,.037,.036],[-.265,.039,.038],[-.235,.044,.042],[-.2,.052,.048],[-.155,.056,.051],[-.11,.054,.051],[-.07,.046,.046]],near?12:6);
  shapes.arm.setAttribute('elbowWeight',new THREE.Float32BufferAttribute(Array.from(shapes.arm.attributes.position.array).filter((_,i)=>i%3===1).map(y=>{const t=THREE.MathUtils.clamp((-.24-y)/.09,0,1);return t*t*(3-2*t);}),1));
  shapes.hand=near?handGeometry(10):surface([[-.1,.016,.012,.02],[-.08,.027,.015,.018],[-.03,.035,.019],[.003,.033,.02],[.04,.022,.017]],6);
  shapes.handLeft=mirrorSurface(shapes.hand);
  add('thigh', [[-.405,.052,.055,0,.88],[-.365,.059,.064],[-.29,.075,.08],[-.21,.086,.085],[-.12,.088,.084],[-.08,.08,.075]], limb);
  add('sock', [[-.407,.034,.038],[-.36,.037,.042],[-.27,.05,.055,-.005],[-.19,.065,.067,-.009],[-.1,.066,.062],[-.06,.058,.056,0,.84],[-.045,.058,.056]], limb);
  add('sockBand', [[-.078,.059,.058],[-.06,.06,.058]], limb, {caps:false});
  add('collar', [[.446,.07,.06,0,.7],[.452,.077,.064],[.467,.072,.062]], n, {caps:false});
  add('head', near?head:head.filter((_,i)=>i%2===0||i===head.length-1), near?40:12,{deform:sculptFace});
  for (const [name, lift, ridge] of [['crop',0,.001],['sweep',.017,.004],['curls',.012,.006]]) {
    add(name, [[-.053,.084,.088,-.007],[0,.099,.101,-.006],[.063,.096,.103,-.006],[.108,.078,.087,-.01],[.139,.04,.051,-.012],[.146,.003,.006,-.012]], n, {
      deform(p, angle, row) {
        const front = Math.max(0, Math.cos(angle)), t = [0,.3,.6,.83,.96,1][row];
        // Interpolate the scalp from a nape/temple/forehead hairline to the
        // crown. Both the near and far mesh follow the same head surface.
        const hairline = -.053 + front * .112 + Math.abs(Math.sin(angle)) * .018;
        const scalpY = hairline + (.141 - hairline) * t;
        let upper = head.findIndex(r => r[0] >= scalpY);
        if (upper < 0) upper = head.length-1; else if (upper === 0) upper = 1;
        const a = head[upper-1], b = head[upper], blend = (scalpY-a[0])/(b[0]-a[0]);
        const clearance=.0035+ridge*.4;
        p.x = Math.sin(angle) * (a[1]+(b[1]-a[1])*blend+clearance);
        p.z = Math.cos(angle) * (a[2]+(b[2]-a[2])*blend+clearance)+(a[3]||0)+((b[3]||0)-(a[3]||0))*blend;
        p.y = scalpY + .003 + lift*t*(1-Math.abs(Math.sin(angle))*.5);
        const wave = Math.sin(angle * (name === 'curls' ? 13 : 6) + row * 2.7) * ridge;
        p.x += Math.sin(angle) * wave; p.z += Math.cos(angle) * wave;
      },caps:false,shade(y,a){return .72 + .28 * Math.abs(Math.sin(a * 13 + y * 51));}
    });
  }
  add('boot', [[-.0375,.044,.116,.058,.28],[-.029,.051,.126,.06,.34],[-.018,.052,.127,.06],
    [.005,.052,.123,.059],[.025,.047,.105,.047],[.043,.037,.07,.022],[.064,.029,.044,-.004],[.075,.025,.034,-.008,.7]], n);
  add('bootPanel',[[-.018,.055,.13,.06],[.005,.055,.126,.059],[.025,.05,.108,.047]],5,{start:.95,sweep:.65,caps:false});
  shapes.bootPanelLeft=mirrorSurface(shapes.bootPanel);
  const sphere = new THREE.SphereGeometry(1, limb, detail === 'near' ? 10 : 6);
  sphere.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(sphere.attributes.position.count * 3).fill(1),3));
  shapes.round = sphere;
  return shapes;
}

// Self-hosted procedural maps: no player likeness or external texture requests.
export function createPlayerTextures(canvasTexture) {
  const fabric = canvasTexture(256,256,(ctx,w,h) => {
    ctx.fillStyle='#fafafa';ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=2){ctx.fillStyle=y%4?'#f7f7f7':'#f5f5f5';ctx.fillRect(0,y,w,1);}
    for(let x=0;x<w;x+=3){ctx.fillStyle='rgba(100,100,100,.025)';ctx.fillRect(x,0,1,h);}
    for(const x of [w*.25,w*.75]){ctx.fillStyle='rgba(35,38,42,.12)';ctx.fillRect(x,0,1,h);ctx.fillStyle='rgba(255,255,255,.7)';for(let y=2;y<h;y+=5)ctx.fillRect(x+2,y,1,2);}
    ctx.fillStyle='rgba(30,35,40,.13)';ctx.fillRect(0,h-8,w,1);ctx.fillStyle='#fff';ctx.fillRect(0,h-6,w,1);
    for(let i=0;i<16;i++){const x=(i*47)%w,y=h*.58+(i*31%90),g=ctx.createRadialGradient(x,y,1,x,y,24);g.addColorStop(0,'rgba(40,40,45,.06)');g.addColorStop(1,'rgba(40,40,45,0)');ctx.save();ctx.translate(x,y);ctx.scale(.16,1);ctx.translate(-x,-y);ctx.fillStyle=g;ctx.fillRect(x-24,y-24,48,48);ctx.restore();}
  });
  const weave=canvasTexture(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#808080';ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){ctx.fillStyle=((x+y)%8)?'#999999':'#686868';ctx.fillRect(x,y,2,3);}
  });
  weave.colorSpace=THREE.NoColorSpace;weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(5,5);
  const face = canvasTexture(512,512,(ctx,w,h) => {
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
    const wash=(x,y,rx,ry,colour)=>{ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,colour);g.addColorStop(1,'rgba(80,43,32,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();};
    for(const x of [217,295]){wash(x,301,22,38,'rgba(130,60,45,.10)');wash(x,238,19,18,'rgba(75,44,30,.13)');}
    wash(256,350,16,7,'rgba(75,44,30,.13)');wash(256,412,21,12,'rgba(80,43,32,.13)');
    // Narrow eyes and soft brows sit on the shaped cheek/jaw mesh.
    for(const u of [.429,.571]){
      const x=u*w,y=.445*h;
      let g=ctx.createRadialGradient(x,y,1,x,y,23);g.addColorStop(0,'rgba(62,39,32,.19)');g.addColorStop(1,'rgba(62,39,32,0)');ctx.fillStyle=g;ctx.fillRect(x-25,y-25,50,50);
      ctx.fillStyle='#c4b8a9';ctx.beginPath();ctx.ellipse(x,y,9,3.2,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#353127';ctx.beginPath();ctx.ellipse(x,y,3.1,3.2,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(47,31,23,.68)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-11,y-13);ctx.quadraticCurveTo(x,y-18,x+10,y-14);ctx.stroke();
    }
    wash(256,396,17,5,'rgba(121,65,55,.26)');ctx.strokeStyle='rgba(66,38,29,.5)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(243,396);ctx.quadraticCurveTo(256,399,269,396);ctx.stroke();
    ctx.fillStyle='rgba(76,45,31,.4)';for(const x of [250,262]){ctx.beginPath();ctx.ellipse(x,343,2.5,1.5,0,0,Math.PI*2);ctx.fill();}
    // A restrained beard shadow; tiny marks stay soft through texture mipmaps.
    for(let i=0;i<380;i++){const x=218+(i*37%77),y=371+(i*53%78);const dx=(x-256)/39,dy=(y-399)/54;
      if(dx*dx+dy*dy<1&&!(Math.abs(x-256)<16&&y<405)){ctx.fillStyle='rgba(61,43,33,.065)';ctx.fillRect(x,y,1,2);}}
  });
  return {fabric,face,weave};
}
