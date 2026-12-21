import * as T from 'three';

// Specimen coordinates are in metres. Sample the deposited back, then interpolate
// between hits so the illustrative relief follows its curvature in any camera view.
function backHeight(skin) {
  const {index,attributes} = skin.geometry;
  const vertices = attributes.position;
  const samples = Array.from({length:19},()=>new Float32Array(12));
  // Project dorsal triangles once onto a small height field in atlas space.
  const vertex = n => new T.Vector3().fromBufferAttribute(vertices,index ? index.getX(n) : n).multiplyScalar(1000);
  for (let t=0; t<(index?.count ?? vertices.count); t+=3) {
    const a=vertex(t), b=vertex(t+1), c=vertex(t+2);
    if (Math.max(a.z,b.z,c.z)<8) continue;
    const denom=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
    if (Math.abs(denom)<1e-9) continue;
    const i0=Math.max(0, Math.ceil((Math.min(a.x,b.x,c.x)-8)/2));
    const i1=Math.min(11,Math.floor((Math.max(a.x,b.x,c.x)-8)/2));
    const j0=Math.max(0, Math.ceil((Math.min(a.y,b.y,c.y)-34)/2));
    const j1=Math.min(18,Math.floor((Math.max(a.y,b.y,c.y)-34)/2));
    for (let j=j0; j<=j1; j++) for (let i=i0; i<=i1; i++) {
      const x=8+2*i, y=34+2*j;
      const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/denom;
      const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/denom;
      if (u>=0 && v>=0 && u+v<=1) samples[j][i]=Math.max(samples[j][i], u*a.z+v*b.z+(1-u-v)*c.z);
    }
  }
  return (x,y) => {
    const u = (x - 8) / 2, v = (y - 34) / 2;
    const i = Math.floor(u), j = Math.floor(v);
    const height = row => T.MathUtils.lerp(row[i], row[i+1], u-i);
    return T.MathUtils.lerp(height(samples[j]), height(samples[j+1]), v-j);
  };
}

// An illustrative outer-ear relief. The spiral rim, forked antihelix, concha
// and tragus are features of a shape, with no ear canal or auditory connection.
export function relief(skin) {
  const sample = backHeight(skin);
  const points = [], indices = [], colors = [];
  const rings = 68, segments = 144;
  const shade = new T.Color(), base = new T.Color('#ae786b'), light = new T.Color('#efc7ae');
  const gaussian = (a,b) => Math.exp(-a*a - b*b);
  for (let j = 0; j <= rings; j++) {
    for (let i = 0; i <= segments; i++) {
      const a = 2 * Math.PI * i / segments;
      const r = j / rings, u = r * Math.cos(a), v = r * Math.sin(a);
      const notch = gaussian((u+.75)/.4, (v-.34)/.17);
      const x = 18.6 + 8.0 * u * (1 - .26 * v) - 1.3 * v + 1.6 * notch;
      const y = 52 + 14.4 * v;
      const helix = 3.05 * gaussian((r-.76)/.095,0) * (1 - T.MathUtils.smoothstep(v,.28,.83)) * (1 - .92 * notch);
      const arch = 2.6 * gaussian((u-.39+.8*v*v+.22*v)/.135,(v+.045)/.57);
      const fork = 1.85 * gaussian((v+.33-.31*u)/.085,(u-.05)/.35);
      const bowl = 1.25 * gaussian((u+.14)/.31,(v-.1)/.26);
      const tragus = 2.45 * gaussian((u+.47)/.14,(v-.13)/.14);
      const lobe = 1.55 * gaussian((u+.24)/.33,(v-.64)/.21);
      const height = (2.12 + helix + arch + fork + tragus + lobe - bowl) * (1-T.MathUtils.smoothstep(r,.82,1)) - .55*r**12;
      points.push(x*.001,y*.001,(sample(x,y)+height)*.001);
      shade.copy(base).lerp(light,T.MathUtils.clamp(height/5,0,1)).toArray(colors,colors.length);
      if (j && i) {
        const b = j*(segments+1)+i, t = b-segments-1;
        indices.push(t-1,b-1,b,t-1,b,t);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const ear = new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.65}));
  ear.name = 'Illustrative auricular cartilage relief';
  const lattice = new T.BufferGeometry();
  const lines = [];
  for (let j=1;j<=rings;j++) for (let i=1;i<=segments;i++) {
    const end=j*(segments+1)+i;
    if (i%4===0) lines.push(end-segments-1,end);
    if (j%4===0) lines.push(end-1,end);
  }
  lattice.setAttribute('position',geometry.attributes.position);
  lattice.setIndex(lines);
  const grid = new T.LineSegments(lattice,new T.LineBasicMaterial({color:0x19403e,transparent:true,opacity:.60}));
  grid.name = 'Schematic scaffold';
  ear.add(grid);
  return ear;
}

export const phenotypes = [
  {id:'black', label:'Black', count:7, description:'The researchers found evidence of DNA changes in two of the seven black mice. A dark coat alone cannot establish an unchanged gene.'},
  {id:'mosaic', label:'Mosaic', count:3, description:'Dark and white patches appeared on the same animal. The patch boundaries shown here are illustrative.'},
  {id:'mild', label:'Light pigment', count:1, description:'One founder kept a small amount of pigment. The authors described it as mildly pigmented and distinct from the albino mice.'},
  {id:'albino', label:'Albino', count:2, description:'Two founders lacked visible coat pigment. Tyrosinase is needed for melanin production. Coat color alone cannot identify the exact DNA change.'}
];

// Apply coherent pigment fields to both the coat and its guard hairs. Retain
// the deposited texture as microrelief and restore all original attributes on exit.
export function pigmentation(atlas, phenotype) {
  const white = new T.Color('#f8f5ed'), dark = new T.Color('#312e30'), pale = new T.Color('#b1a59a');
  const tone = new T.Color();
  const coat = atlas.exterior.get('living:skin');
  const eyes = atlas.exterior.get('living:eyes');
  for (const mesh of [...coat.children,...eyes.children]) {
    const material = mesh.material;
    const g = mesh.geometry;
    const old = g.attributes.color;
    const map = material.map, color = material.color.clone();
    atlas.restoreStudy.push(() => {
      if (old) g.setAttribute('color',old);
      material.map = map;
      material.color.copy(color);
      material.needsUpdate = true;
    });
    if (mesh.parent === eyes) {
      if (phenotype === 'albino') material.color.set('#974a50');
      continue;
    }
    const p = g.attributes.position;
    const pigment = old.clone();
    for (let i=0; i<p.count; i++) {
      const x = p.getX(i)*1000, y = p.getY(i)*1000, z = p.getZ(i)*1000;
      const patch = Math.sin(y*.19+z*.16) + .68*Math.cos(x*.29-y*.19) + .43*Math.sin(x*.4+z*.39)
        + .28*Math.sin(y*.5+x*.7-z*.4) + .16*Math.cos(z*.9-x*.64+y*.7);
      const amount = phenotype === 'mosaic' ? T.MathUtils.smoothstep(patch,-.19,.02) : Number(phenotype==='albino');
      tone.copy(phenotype==='mild' ? pale : dark).lerp(white,amount);
      const texture = mesh===coat.children[0] ? .92 : .64+old.getX(i)*1.23;
      tone.multiplyScalar(texture).toArray(pigment.array,3*i);
    }
    g.setAttribute('color',pigment);
    material.map = null;
    material.needsUpdate = true;
  }
}

export function setMouseStudy(atlas, study) {
  for (const reset of atlas.restoreStudy || []) reset();
  atlas.restoreStudy = [];
  atlas.study = study;
  if (atlas.cartilage) atlas.cartilage.visible = false;
  if (study?.kind === 'pigment') pigmentation(atlas, study.state);
  if (study?.kind !== 'ear') return;
  const skin = atlas.parts.get('living:skin');
  const original = skin.material.color.clone();
  atlas.restoreStudy.push(() => skin.material.color.copy(original));
  skin.material.color.set('#d4a08d');
  if (study.state === 'baseline') return;
  if (!atlas.cartilage) {
    atlas.cartilage = relief(skin);
    atlas.body.add(atlas.cartilage);
  }
  const ear = atlas.cartilage;
  ear.visible = true;
  const scaffold = study.state === 'scaffold';
  ear.children[0].visible = scaffold;
  ear.material.vertexColors = !scaffold && !study.cutaway;
  ear.material.color.set(scaffold ? '#82c7ba' : study.cutaway ? '#efddab' : '#ffffff');
  ear.material.polygonOffset = scaffold;
  ear.material.polygonOffsetFactor = 1;
  ear.material.polygonOffsetUnits = 1;
  ear.material.needsUpdate = true;
}
