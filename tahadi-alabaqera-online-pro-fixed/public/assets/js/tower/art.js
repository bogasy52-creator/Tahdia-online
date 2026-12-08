// Decorative geometry follows the course coordinates. It never changes collision bounds.
import * as T from '../../vendor/three-r187-pegs.js';

const THEMES = {
  forest: {base:'#244c4f', trim:'#e5b667', light:'#a3f2bf', sun:'#fff5b5', halo:'#f4d28b', dir:[-.5,.44,.72]},
  ice:    {base:'#353c68', trim:'#c4ddff', light:'#98f1ff', sun:'#f4f7ff', halo:'#ada5ff', dir:[.48,.38,.78]},
  candy:  {base:'#643d72', trim:'#ffe3aa', light:'#bcf9e9', sun:'#fff3df', halo:'#feabd2', dir:[-.48,.45,.75]},
  desert: {base:'#75464d', trim:'#f3cb79', light:'#7ae8d4', sun:'#ffe59c', halo:'#ffae68', dir:[-.58,.32,.76]},
  space:  {base:'#241d57', trim:'#bda5f4', light:'#7cf8ee', sun:'#f0d5ff', halo:'#ac82f7', dir:[-.38,.4,.84]},
  lava:   {base:'#352438', trim:'#edaf71', light:'#ffb35f', sun:'#fff0be', halo:'#e77577', dir:[.45,.32,.78]},
};
export const worldArt = id => THEMES[id] || THEMES.forest;

const basic = (color, extra={}) => new T.MeshBasicMaterial({color, ...extra});
const surface = (color, extra={}) => new T.MeshStandardMaterial({color,roughness:.48,metalness:.24,...extra});
const mesh = (geometry, material, x=0,y=0,z=0) => {
  const object = new T.Mesh(geometry, material);
  object.position.set(x,y,z);
  return object;
};

export function crystalGeometry(radius) {
  const points=[[0,-1],[.64,-.16],[.83,.22],[.4,.72],[0,.73]];
  return new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x*radius,y*radius)),6);
}

export function paintTiles(ctx, size, world, checkpoint=false) {
  const theme = worldArt(world.id);
  const fill = ctx.createLinearGradient(0,0,size,size);
  fill.addColorStop(0, checkpoint ? theme.base : world.floor);
  fill.addColorStop(1, checkpoint ? '#24143d' : new T.Color(world.floor).multiplyScalar(.88).getStyle());
  ctx.fillStyle = fill;
  ctx.fillRect(0,0,size,size);
  ctx.strokeStyle = checkpoint ? theme.trim : theme.base;
  ctx.globalAlpha = checkpoint ? .85 : .23;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(3,3,size-6,size-6);
  ctx.strokeRect(8,8,size-16,size-16);
  ctx.globalAlpha = checkpoint ? .62 : .19;
  for (const corner of [[14,14],[size-14,14],[14,size-14],[size-14,size-14]]) {
    const [x,y] = corner;
    ctx.beginPath();
    ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath();
    ctx.stroke();
  }
  ctx.translate(size/2,size/2);
  ctx.rotate(Math.PI/4);
  ctx.strokeRect(-size*.16,-size*.16,size*.32,size*.32);
  ctx.strokeRect(-size*.10,-size*.10,size*.20,size*.20);
  ctx.globalAlpha = 1;
}

export function addAtmosphere(group, world) {
  const colors = worldArt(world.id);
  const geometry = new T.SphereGeometry(580,64,36);
  const positions = geometry.attributes.position, colorsByVertex = new Float32Array(positions.count*3);
  const top = new T.Color(world.sky[0]), horizon = new T.Color(world.sky[1]);
  const sun = new T.Color(colors.sun), halo = new T.Color(colors.halo), sunDir = new T.Vector3(...colors.dir).normalize();
  const ray = new T.Vector3(), color = new T.Color(), strength = world.id==='space' ? .34 : .76;
  for (let i=0;i<positions.count;i++) {
    ray.fromBufferAttribute(positions,i).normalize();
    const h=Math.max(0,Math.min(1,(ray.y+.19)/1.02)), side=Math.max(0,ray.dot(sunDir));
    color.copy(horizon).lerp(top,h*h*(3-2*h))
      .lerp(halo,side**6*strength*.48).lerp(sun,side**38*strength*.66);
    color.toArray(colorsByVertex,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colorsByVertex,3));
  const sky=new T.Mesh(geometry,basic('#fff',{vertexColors:true,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));
  const disk=mesh(new T.SphereGeometry(world.id==='space'?6:13,16,10),basic(colors.sun,{fog:false,toneMapped:false}));
  disk.position.copy(sunDir.multiplyScalar(490));
  sky.add(disk);
  sky.renderOrder=-1;
  group.add(sky);
  return sky;
}

export function installLandmarks(group,course,world,low) {
  const art=worldArt(world.id);
  const metal=surface(art.trim,{metalness:.56,roughness:.3});
  const frame=surface(art.base);
  const light=basic(art.light);
  const rune=basic(art.light,{transparent:true,opacity:.68,depthWrite:false});
  const geometry={
    post:new T.CylinderGeometry(.16,.28,1.44,8),
    foot:new T.CylinderGeometry(.32,.40,.18,8),
    jewel:crystalGeometry(.31),
    stripe:new T.RoundedBoxGeometry(1,.035,.095,1,.006),
    chevron:new T.RoundedBoxGeometry(.54,.025,.085,1,.005)
  };
  const checkpoints = [];
  for (const [index, point] of course.checkpoints.entries()) {
    const platform=course.pieces.find(piece => piece.k==='box' && Math.abs(piece.y-point.y)<.12 && Math.abs(piece.z-point.z)<3 && piece.w>=4 && !piece.mv);
    if (!platform) continue;
    const offset=Math.min(5.6,platform.w/2-.4), direction=point.z+Math.min(1.05,platform.d/4);
    const gate=new T.Group(); gate.position.set(point.x,point.y,direction);
    const gems=[];
    for (const side of [-1,1]) {
      const x=side*offset;
      gate.add(mesh(geometry.foot,metal,x,.09),mesh(geometry.post,frame,x,.82));
      const stone=mesh(geometry.jewel,light,x,1.62);stone.rotation.z=Math.PI/12;gate.add(stone);gems.push(stone);
    }
    const line=mesh(geometry.stripe,metal,0,.033);line.scale.x=offset*2;gate.add(line);
    for (const x of [-.22,.22]) {
      const arrow=mesh(geometry.chevron,rune,x,.037,-.48);arrow.rotation.y=x<0?-.72:.72;gate.add(arrow);
    }
    group.add(gate);
    checkpoints.push({index,gems});
  }

  const finish=course.finish;
  // Large decorative shapes sit beyond the runway. Checkpoints stay clear for touch controls.
  if (finish) {
    const portal = new T.Group();
    portal.position.set(finish.x,finish.y,finish.z + .35);
    const width=finish.w/2+.34;
    const arch = mesh(new T.TorusGeometry(width,.085,6,36,Math.PI),light);
    arch.position.y=.035;portal.add(arch);
    for (const side of [-1,1]) {
      const base=mesh(new T.CylinderGeometry(.46,.65,.38,8),metal,width*side,.18);
      const obelisk=mesh(new T.CylinderGeometry(.22,.39,2.6,8),frame,width*side,1.48);
      const jewel=mesh(crystalGeometry(.42),light,width*side,3.1);
      portal.add(base,obelisk,jewel);
    }
    group.add(portal);
  }
  const distant=[];
  if (!low) {
    const towers = new T.InstancedMesh(new T.CylinderGeometry(.64,1,1,7),frame,8);
    const caps = new T.InstancedMesh(new T.CylinderGeometry(.12,.92,1,7),metal,8);
    const object=new T.Object3D();
    for (let i=0;i<8;i++) {
      const side=i%2?1:-1, z=7+i*course.length/8, h=7+(i%3)*3, y=course.kill+6 + i*1.25;
      object.position.set(side*(12+i%3*3),y,z);object.scale.set(2.25,h,2.25);object.rotation.y=i*.7;object.updateMatrix();
      towers.setMatrixAt(i,object.matrix);
      object.position.y+=h/2+1.1;object.scale.set(1.78,2.3,1.78);object.updateMatrix();
      caps.setMatrixAt(i,object.matrix);
    }
    group.add(towers,caps);distant.push(towers,caps);
  }
  // Geometry can be unused on tiny courses. Attach a resource list for clean unloads.
  return {checkpoints,distant,resources:[...Object.values(geometry),metal,frame,light,rune]};
}

export function disposeArt(node, extra=[], retained=[]) {
  const resources=new Set(extra), skip=new Set(retained);
  const addMaterial=material=>{
    if (!material) return;
    resources.add(material);
    for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
  };
  node?.traverse(object=>{
    if (object.isInstancedMesh) resources.add(object);
    if (object.geometry) resources.add(object.geometry);
    for (const material of [].concat(object.material||[])) addMaterial(material);
  });
  for(const item of resources) if(!skip.has(item))item.dispose?.();
}

/* 33.31.0: real ground on every step — each world paints its own top and sides (grass and earth, frost and ice
   blocks, icing and sponge, rippled sand and sandstone, hull plates, basalt with glowing seams). Drawing only:
   the steps keep exactly the same size and collision. */
function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296); }
const tint = (hex, f) => { const c = new T.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); };
function speckle(ctx, size, rnd, colors, n, r0, r1) {
  for (let i = 0; i < n; i++) { ctx.fillStyle = colors[i % colors.length]; ctx.globalAlpha = .25 + rnd() * .45; const r = r0 + rnd() * (r1 - r0); ctx.beginPath(); ctx.arc(rnd() * size, rnd() * size, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function bevel(ctx, size, light, dark, w = 10) {
  const edge = (x0, y0, x1, y1, c) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; };
  ctx.fillStyle = edge(0, 0, 0, w, light); ctx.fillRect(0, 0, size, w);
  ctx.fillStyle = edge(0, 0, w, 0, light); ctx.fillRect(0, 0, w, size);
  ctx.fillStyle = edge(0, size, 0, size - w, dark); ctx.fillRect(0, size - w, size, w);
  ctx.fillStyle = edge(size, 0, size - w, 0, dark); ctx.fillRect(size - w, 0, w, size);
}
export function paintTop(ctx, size, world) {
  const id = world.id, rnd = seeded(size * 31 + id.length * 7919);
  if (id === 'forest') {
    ctx.fillStyle = '#5fae4e'; ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, rnd, ['#4c9a3f', '#7bcf62', '#3f8a35', '#8ddc6f'], 420, 1.5, 5);
    ctx.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const x = rnd() * size, y = rnd() * size, h = 4 + rnd() * 7; ctx.strokeStyle = rnd() < .5 ? '#3d8433' : '#9be37a'; ctx.globalAlpha = .55; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - .5) * 4, y - h); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const x = 20 + rnd() * (size - 40), y = 20 + rnd() * (size - 40); ctx.fillStyle = ['#fff7c2', '#ffd1e8', '#ffffff'][i % 3]; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#ffc93a'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill(); }
    bevel(ctx, size, 'rgba(220,255,170,.55)', 'rgba(20,60,20,.5)', 14);
  } else if (id === 'ice') {
    const g = ctx.createLinearGradient(0, 0, size, size); g.addColorStop(0, '#f4fbff'); g.addColorStop(1, '#cfe8fb'); ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(120,175,220,.55)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) { let x = rnd() * size, y = rnd() * size; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd() - .5) * 60; y += (rnd() - .5) * 60; ctx.lineTo(x, y); } ctx.stroke(); }
    speckle(ctx, size, rnd, ['#ffffff'], 140, .6, 1.8);
    bevel(ctx, size, 'rgba(255,255,255,.9)', 'rgba(70,120,180,.45)', 12);
  } else if (id === 'candy') {
    ctx.fillStyle = '#ffb6dd'; ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, rnd, ['#ffc6e6', '#ff9fd1'], 160, 3, 9);
    for (let i = 0; i < 90; i++) { ctx.save(); ctx.translate(rnd() * size, rnd() * size); ctx.rotate(rnd() * Math.PI); ctx.fillStyle = ['#7ee7d0', '#fff27a', '#8fb7ff', '#ffffff', '#ff6f8f'][i % 5]; ctx.fillRect(-4, -1.3, 8, 2.6); ctx.restore(); }
    ctx.fillStyle = '#fff5fb'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(size, 0);
    for (let x = size; x >= 0; x -= size / 10) ctx.quadraticCurveTo(x - size / 20, 22 + rnd() * 10, x - size / 10, 10);
    ctx.closePath(); ctx.globalAlpha = .85; ctx.fill(); ctx.globalAlpha = 1;
    bevel(ctx, size, 'rgba(255,255,255,.6)', 'rgba(160,40,110,.4)', 12);
  } else if (id === 'desert') {
    ctx.fillStyle = '#efc27d'; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(190,130,60,.45)'; ctx.lineWidth = 2;
    for (let y = 8; y < size; y += 13) { ctx.beginPath(); for (let x = 0; x <= size; x += 8) ctx.lineTo(x, y + Math.sin(x / 19 + y) * 3.5); ctx.stroke(); }
    speckle(ctx, size, rnd, ['#fff0c8', '#c98b45', '#ffd99a'], 300, .6, 2);
    bevel(ctx, size, 'rgba(255,240,200,.6)', 'rgba(120,60,20,.45)', 12);
  } else if (id === 'space') {
    ctx.fillStyle = '#5e5fb8'; ctx.fillRect(0, 0, size, size);
    const s = size / 2;
    for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) { const g = ctx.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, '#7f80dc'); g.addColorStop(1, '#4b4b9a'); ctx.fillStyle = g; ctx.fillRect(x + 3, y + 3, s - 6, s - 6); ctx.fillStyle = '#c9ccff'; for (const [a, b] of [[9, 9], [s - 9, 9], [9, s - 9], [s - 9, s - 9]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 2.4, 0, Math.PI * 2); ctx.fill(); } }
    ctx.fillStyle = '#59f3ff'; ctx.globalAlpha = .9; ctx.fillRect(s - 2, 14, 4, size - 28); ctx.fillRect(14, s - 2, size - 28, 4); ctx.globalAlpha = 1;
    bevel(ctx, size, 'rgba(210,215,255,.6)', 'rgba(10,10,50,.6)', 10);
  } else if (id === 'lava') {
    ctx.fillStyle = '#4a3c44'; ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, rnd, ['#5c4b55', '#3a2f36', '#6a5862'], 260, 2, 7);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { let x = rnd() * size, y = rnd() * size; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 50; y += (rnd() - .5) * 50; ctx.lineTo(x, y); } ctx.strokeStyle = '#ff6a1f'; ctx.lineWidth = 4; ctx.globalAlpha = .55; ctx.stroke(); ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 1.4; ctx.globalAlpha = .95; ctx.stroke(); }
    ctx.globalAlpha = 1;
    bevel(ctx, size, 'rgba(255,160,90,.35)', 'rgba(0,0,0,.6)', 12);
  } else paintTiles(ctx, size, world);
}
export function paintSide(ctx, size, world) {
  const id = world.id, rnd = seeded(size * 17 + id.length * 104729), lip = size * .2;
  const layers = (cols, h) => { let y = lip; let i = 0; while (y < size) { ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(0, y, size, h); y += h; i++; } };
  if (id === 'forest') {
    ctx.fillStyle = '#8a5a35'; ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, rnd, ['#6f4528', '#a06d43', '#5d3a22'], 160, 2, 6);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = ['#9b9184', '#857a6d', '#b2a898'][i % 3]; ctx.beginPath(); ctx.ellipse(rnd() * size, lip + 10 + rnd() * (size - lip - 14), 6 + rnd() * 8, 4 + rnd() * 5, rnd() * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#4c9a3f'; ctx.fillRect(0, 0, size, lip);
    ctx.beginPath(); ctx.moveTo(0, lip); for (let x = 0; x <= size; x += 10) ctx.lineTo(x, lip + 4 + rnd() * 12); ctx.lineTo(size, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7bcf62'; ctx.fillRect(0, 0, size, lip * .3);
  } else if (id === 'ice') {
    ctx.fillStyle = '#9cc8ec'; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
    for (let y = 0; y < size; y += size / 4) { const off = (y / (size / 4)) % 2 ? size / 6 : 0; ctx.strokeRect(-1, y, size + 2, size / 4); for (let x = off; x < size; x += size / 3) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + size / 4); ctx.stroke(); } }
    ctx.fillStyle = '#f4fbff'; ctx.fillRect(0, 0, size, lip * .55);
    for (let x = 4; x < size; x += 14) { const h = 8 + rnd() * 22; ctx.beginPath(); ctx.moveTo(x - 4, lip * .5); ctx.lineTo(x + 4, lip * .5); ctx.lineTo(x, lip * .5 + h); ctx.closePath(); ctx.fill(); }
  } else if (id === 'candy') {
    layers(['#f6d39a', '#fff5fb', '#c46a3c', '#fff5fb'], size * .12);
    ctx.fillStyle = '#fff5fb'; ctx.fillRect(0, 0, size, lip);
    for (let x = 6; x < size; x += 18) { const h = 10 + rnd() * 18; ctx.beginPath(); ctx.ellipse(x, lip + h * .5, 5, h * .55, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ff6fb7'; ctx.fillRect(0, 0, size, lip * .35);
  } else if (id === 'desert') {
    layers(['#d9a066', '#e8b878', '#c98b45', '#e2ae6e'], size * .1);
    speckle(ctx, size, rnd, ['#fff0c8', '#a86a32'], 120, .8, 2.4);
    ctx.fillStyle = '#efc27d'; ctx.fillRect(0, 0, size, lip * .7);
  } else if (id === 'space') {
    ctx.fillStyle = '#2b2a6a'; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#4f45d6'; ctx.lineWidth = 2; for (let x = 0; x < size; x += size / 4) ctx.strokeRect(x + 2, lip + 2, size / 4 - 4, size - lip - 4);
    ctx.fillStyle = '#59f3ff'; ctx.fillRect(0, lip - 4, size, 4);
    ctx.fillStyle = '#7f80dc'; ctx.fillRect(0, 0, size, lip - 4);
  } else if (id === 'lava') {
    ctx.fillStyle = '#2f252b'; ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, rnd, ['#3d3138', '#241c21'], 200, 3, 9);
    for (let i = 0; i < 5; i++) { let x = rnd() * size, y = lip; ctx.beginPath(); ctx.moveTo(x, y); while (y < size) { x += (rnd() - .5) * 20; y += 12; ctx.lineTo(x, y); } ctx.strokeStyle = '#ff6a1f'; ctx.lineWidth = 2.4; ctx.globalAlpha = .8; ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#4a3c44'; ctx.fillRect(0, 0, size, lip * .6);
  } else { ctx.fillStyle = worldArt(id).base; ctx.fillRect(0, 0, size, size); }
  const shade = ctx.createLinearGradient(0, 0, 0, size); shade.addColorStop(0, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = shade; ctx.fillRect(0, 0, size, size);
}
