import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  span = (a, b) => a + rnd() * (b - a);
export async function start({
  $,
  $$,
  breath,
  calm,
  canvas,
  carFile,
  clamp,
  ease,
  film,
  finale,
  frame,
  intro,
  lamp,
  leave,
  live,
  loaded,
  logo,
  mix,
  night,
  outGoal,
  phone,
  slot,
  stop,
}) {
  const FONT = `${getComputedStyle(document.body).getPropertyValue('--font-grotesk').trim()}, Arial, sans-serif`;
  await document.fonts.load(`700 100px ${FONT.split(',')[0]}`).catch(() => {});
  const V = (x, y, z) => new T.Vector3(x, y, z);

  const gl = new T.WebGLRenderer({
    canvas,
    antialias: !phone || devicePixelRatio < 2.5,
    powerPreference: 'high-performance',
  });
  const loadCars = async () => new GLTFLoader().parseAsync(await carFile, '');

  async function run(garage) {
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(38, 1, 0.1, 6000);
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.3;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFSoftShadowMap;
    let ratio = Math.min(devicePixelRatio, phone ? 1.6 : 1.75);
    const FOG = new T.Color('#1b2536');
    scene.fog = new T.FogExp2(FOG, 0.012);

    const paint = (w, h, f) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      f(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const glowTex = paint(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, '#fff');
      r.addColorStop(0.12, '#ffffffb0');
      r.addColorStop(0.4, '#ffffff2a');
      r.addColorStop(1, '#fff0');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    });
    const glow = (c, size, o = 1) => {
      const s = new T.Sprite(
        new T.SpriteMaterial({
          map: glowTex,
          color: c,
          blending: T.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: o,
          fog: false,
        }),
      );
      s.scale.setScalar(size);
      return s;
    };

    const sky = new T.Mesh(
      new T.SphereGeometry(3000, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { sun: { value: V(0, 0, 1) } },
        vertexShader:
          'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float h=max(n.y,0.);float s=.5+.5*dot(normalize(vec3(n.x,0.,n.z)),sun);vec3 c=mix(vec3(.028,.042,.075),vec3(.008,.014,.034),smoothstep(0.,.55,h));c+=vec3(.62,.25,.08)*exp(-h*8.)*pow(s,4.);c+=vec3(.05,.075,.12)*exp(-h*5.);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      }),
    );
    scene.add(sky);
    {
      const p = [];
      for (let i = 0; i < 900; i++) {
        const a = rnd() * 6.283,
          y = Math.pow(rnd(), 0.7) * 0.95 + 0.05,
          r = Math.sqrt(1 - y * y);
        p.push(Math.cos(a) * r * 2500, y * 2500, Math.sin(a) * r * 2500);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      scene.add(
        new T.Points(
          g,
          new T.PointsMaterial({
            color: '#cfdcff',
            size: 1.5,
            sizeAttenuation: false,
            transparent: true,
            opacity: 0.55,
            fog: false,
            depthWrite: false,
          }),
        ),
      );
    }

    {
      const e = new T.Scene();
      e.add(
        new T.Mesh(
          new T.SphereGeometry(50, 24, 16),
          new T.ShaderMaterial({
            side: T.BackSide,
            vertexShader:
              'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader:
              'varying vec3 d;void main(){float h=normalize(d).y;vec3 c=mix(vec3(.01,.012,.016),vec3(.1,.14,.22),smoothstep(-.05,.1,h));c=mix(c,vec3(.02,.03,.06),smoothstep(.1,.8,h));c+=vec3(.7,.3,.1)*exp(-abs(h-.05)*22.)*step(0.,d.z);gl_FragColor=vec4(c,1.);}',
          }),
        ),
      );
      const pm = new T.PMREMGenerator(gl);
      scene.environment = pm.fromScene(e, 0.02).texture;
    }

    await breath();
    loaded('build', 0.06);
    const loop = new T.CatmullRomCurve3(
      [
        [210, 0],
        [190, 95],
        [95, 130],
        [40, 215],
        [-75, 205],
        [-150, 120],
        [-235, 60],
        [-205, -70],
        [-110, -110],
        [-60, -205],
        [60, -190],
        [130, -105],
      ].map(([x, z]) => V(x, 0, z)),
      true,
      'centripetal',
    );
    loop.arcLengthDivisions = 1200;
    const LEN = loop.getLength();
    const roads = [
      loop,
      ...[
        [
          [40, 215],
          [75, 300],
          [60, 420],
          [140, 620],
        ],
        [
          [-235, 60],
          [-330, 95],
          [-430, 60],
          [-640, 120],
        ],
        [
          [-60, -205],
          [-85, -290],
          [-40, -400],
          [-110, -640],
        ],
        [
          [210, 0],
          [300, -30],
          [390, 20],
          [640, -40],
        ],
        [
          [-150, 120],
          [-70, 60],
          [10, 20],
          [130, -105],
        ],
      ].map((p) => new T.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)))),
    ];
    const UP = V(0, 1, 0);
    const at = (c, u, side = 0) => {
      u = c.closed ? ((u % 1) + 1) % 1 : clamp(u);
      const p = c.getPointAt(u),
        t = c.getTangentAt(u);
      if (side) p.add(V(-t.z, 0, t.x).multiplyScalar(side));
      return { p, t };
    };
    const LANE = 1.55;
    const ribbon = (c, w, y, n, v) => {
      const P = [],
        U = [],
        N = [],
        I = [],
        L = c.getLength();
      for (let i = 0; i <= n; i++) {
        const a = at(c, i === n && c.closed ? 0 : i / n, -w / 2).p,
          b = at(c, i === n && c.closed ? 0 : i / n, w / 2).p;
        P.push(a.x, y, a.z, b.x, y, b.z);
        U.push(0, (i / n) * Math.round(L / v), 1, (i / n) * Math.round(L / v));
        N.push(0, 1, 0, 0, 1, 0);
        if (i < n) {
          const k = i * 2;
          I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setIndex(I);
      return g;
    };
    const speck = (g, w, h, n, cols, r) => {
      for (let i = 0; i < n; i++) {
        g.fillStyle = cols[(rnd() * cols.length) | 0];
        g.fillRect(rnd() * w, rnd() * h, rnd() * r + 0.5, rnd() * r + 0.5);
      }
    };
    await breath();
    loaded('build', 0.11);
    const tar = paint(512, 1024, (g, w, h) => {
      g.fillStyle = '#34363b';
      g.fillRect(0, 0, w, h);
      speck(g, w, h, 26000, ['#26282c', '#44474d', '#2d2f33', '#50535a'], 2.2);
      for (const x of [0.2, 0.36, 0.64, 0.8]) {
        const k = g.createLinearGradient((x - 0.07) * w, 0, (x + 0.07) * w, 0);
        k.addColorStop(0, '#0000');
        k.addColorStop(0.5, '#0006');
        k.addColorStop(1, '#0000');
        g.fillStyle = k;
        g.fillRect(0, 0, w, h);
      }
      g.strokeStyle = '#17181b';
      g.lineWidth = 2.5;
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        let x = rnd() * w,
          y = rnd() * h;
        g.moveTo(x, y);
        for (let j = 0; j < 14; j++) g.lineTo((x += span(-22, 22)), (y += span(4, 24)));
        g.stroke();
      }
      g.fillStyle = '#c9c8c0';
      for (const x of [0.055, 0.93])
        for (let i = 0; i < 4; i++) g.fillRect(x * w, (i * h) / 4, w * 0.018, h / 8);
      speck(g, w, h, 5000, ['#34363b'], 2.4);
    });
    tar.wrapS = tar.wrapT = T.RepeatWrapping;
    const rough = paint(256, 512, (g, w, h) => {
      g.fillStyle = '#8a8a8a';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * w,
          y0 = rnd() * h,
          r = span(12, 60);
        for (const y of [y0 - h, y0, y0 + h]) {
          const k = g.createRadialGradient(x, y, 0, x, y, r);
          k.addColorStop(0, '#383838b0');
          k.addColorStop(1, '#38383800');
          g.fillStyle = k;
          g.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
    });
    rough.colorSpace = T.NoColorSpace;
    rough.wrapS = rough.wrapT = T.RepeatWrapping;
    const tarMat = new T.MeshStandardMaterial({
      map: tar,
      roughnessMap: rough,
      roughness: 1.15,
      metalness: 0,
      envMapIntensity: 1.1,
    });
    const lineTex = paint(64, 4, (g, w, h) => {
      const k = g.createLinearGradient(0, 0, w, 0);
      k.addColorStop(0, '#fff0');
      k.addColorStop(0.4, '#ffffff1c');
      k.addColorStop(0.455, '#fff');
      k.addColorStop(0.545, '#fff');
      k.addColorStop(0.6, '#ffffff1c');
      k.addColorStop(1, '#fff0');
      g.fillStyle = k;
      g.fillRect(0, 0, w, h);
    });
    const lines = roads.map((c, i) => {
      const L = c.getLength(),
        n = Math.round(L / 3);
      const m = new T.Mesh(ribbon(c, i ? 5.4 : 6.8, 0.03 + (i ? 0 : 0.01), n, 16), tarMat);
      m.receiveShadow = true;
      scene.add(m);
      const l = new T.Mesh(
        ribbon(c, i ? 24 : 34, 0.6, n, 16),
        new T.MeshBasicMaterial({
          map: lineTex,
          color: i ? '#6d564b' : '#e8894a',
          toneMapped: false,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: false,
          fog: false,
          side: T.DoubleSide,
        }),
      );
      l.renderOrder = 5;
      scene.add(l);
      return l;
    });

    await breath();
    loaded('build', 0.17);
    const moss = paint(512, 512, (g, w, h) => {
      g.fillStyle = '#1d241b';
      g.fillRect(0, 0, w, h);
      speck(g, w, h, 30000, ['#151b14', '#2a3324', '#222a1d', '#33382a', '#101510'], 3.4);
    });
    moss.wrapS = moss.wrapT = T.RepeatWrapping;
    moss.repeat.set(320, 320);
    const ground = new T.Mesh(
      new T.PlaneGeometry(4000, 4000),
      new T.MeshStandardMaterial({ map: moss, roughness: 1, envMapIntensity: 0.5 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    const lake = (x, z, r, k) => {
      const s = new T.Shape(),
        pts = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283,
          q = r * (1 + 0.28 * Math.sin(a * 2 + k) + 0.14 * Math.sin(a * 3 + k * 2));
        pts.push(new T.Vector2(Math.cos(a) * q, Math.sin(a) * q * 0.7));
      }
      s.setFromPoints(new T.SplineCurve([...pts, pts[0]]).getPoints(90));
      const m = new T.Mesh(
        new T.ShapeGeometry(s),
        new T.MeshStandardMaterial({
          color: '#0c1c2e',
          roughness: 0.3,
          metalness: 0,
          envMapIntensity: 0.7,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.02, z);
      scene.add(m);
      return [x, z, r];
    };
    const lakes = [
      lake(-40, -60, 48, 1),
      lake(-330, -190, 95, 2),
      lake(300, 210, 85, 4),
      lake(-240, 330, 70, 0.5),
    ];

    await breath();
    loaded('build', 0.22);
    const near = [];
    roads.forEach((c) => {
      const n = Math.round(c.getLength() / 4);
      for (let i = 0; i <= n; i++) {
        const p = c.getPointAt(i / n);
        near.push([p.x, p.z]);
      }
    });
    const cell = new Map();
    near.forEach(([x, z]) => {
      const k = (x >> 4) + ',' + (z >> 4);
      (cell.get(k) || cell.set(k, []).get(k)).push([x, z]);
    });
    const off = (x, z) => {
      let b = 1e9;
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++)
          for (const [a, c] of cell.get((x >> 4) + i + ',' + ((z >> 4) + j)) || [])
            b = Math.min(b, (a - x) ** 2 + (c - z) ** 2);
      return Math.sqrt(b);
    };
    const STN = 0.115,
      st = at(loop, STN, 19);
    const free = (x, z, d) =>
      off(x, z) > d &&
      Math.hypot(x - st.p.x, z - st.p.z) > 21 &&
      lakes.every(([a, b, r]) => Math.hypot(x - a, (z - b) * 1.2) > r * 1.3);

    await breath();
    loaded('build', 0.28);
    const spruce = paint(512, 1024, (g, w, h) => {
      g.lineCap = 'round';
      g.strokeStyle = '#2b241d';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(w / 2, h);
      g.lineTo(w / 2, 30);
      g.stroke();
      const cols = ['#3a5040', '#2a3f31', '#4a6248', '#5a7050', '#22342a'];
      for (let y = 26; y < h - 40; y += 7.5) {
        const t = y / h,
          r = (0.02 + 0.98 * Math.pow(t, 1.05)) * w * 0.47 * span(0.38, 1.06);
        for (const s of [-1, 1]) {
          const x = w / 2 + s * r,
            d = r * 0.34 + 8;
          g.strokeStyle = cols[(rnd() * 5) | 0];
          g.lineWidth = 2.2;
          g.beginPath();
          g.moveTo(w / 2, y);
          g.quadraticCurveTo(w / 2 + s * r * 0.55, y + d * 0.35, x, y + d);
          g.stroke();
          const n = 5 + r / 5;
          for (let i = 1; i < n; i++) {
            const k = i / n,
              px = w / 2 + s * r * k,
              py = y + d * k * k * 0.75 + d * 0.2 * k;
            g.strokeStyle = cols[(rnd() * 5) | 0];
            g.lineWidth = span(1.4, 3);
            g.beginPath();
            g.moveTo(px, py);
            g.lineTo(px + s * span(1, 10), py + span(8, 24));
            g.stroke();
          }
        }
      }
    });
    await breath();
    loaded('build', 0.33);
    const crown = paint(256, 256, (g, w) => {
      g.translate(w / 2, w / 2);
      const cols = ['#3a5040', '#2a3f31', '#4a6248', '#22342a'];
      for (let i = 0; i < 54; i++) {
        const a = i * 2.39,
          r = span(55, 122);
        g.save();
        g.rotate(a);
        g.strokeStyle = cols[i % 4];
        for (let x = 4; x < r; x += 4) {
          g.lineWidth = 2.4;
          const k = (1 - x / r) * 15 + 4;
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x + 7, k);
          g.moveTo(x, 0);
          g.lineTo(x + 7, -k);
          g.stroke();
        }
        g.restore();
      }
    });
    const quads = (list) => {
      const P = [],
        U = [],
        N = [],
        I = [];
      for (const { w, h, a = 0, flat, y = 0 } of list) {
        const b = P.length / 3,
          c = (Math.cos(a) * w) / 2,
          s = (Math.sin(a) * w) / 2;
        if (flat) P.push(-w / 2, y, w / 2, w / 2, y, w / 2, w / 2, y, -w / 2, -w / 2, y, -w / 2);
        else P.push(-c, 0, -s, c, 0, s, c, h, s, -c, h, -s);
        U.push(0, 0, 1, 0, 1, 1, 0, 1);
        const n = flat ? [0, 1, 0] : [-Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8];
        for (let i = 0; i < 4; i++) N.push(...n);
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setIndex(I);
      return g;
    };
    const scatter = (geo, tex, spots, size, cut) => {
      const m = new T.InstancedMesh(
          geo,
          new T.MeshLambertMaterial({ map: tex, alphaTest: cut, side: T.DoubleSide }),
          spots.length,
        ),
        o = new T.Object3D(),
        c = new T.Color();
      spots.forEach(([x, z], i) => {
        const k = size();
        o.position.set(x, -0.1, z);
        o.rotation.set(span(-0.03, 0.03), rnd() * 6.28, span(-0.03, 0.03));
        o.scale.set(k * span(0.8, 1.1), k, k * span(0.8, 1.1));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, c.setScalar(span(0.55, 1.15)));
      });
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    await breath();
    loaded('build', 0.39);
    const trees = [],
      want = phone ? 4200 : 8200;
    while (trees.length < want * 0.5) {
      const c = roads[rnd() < 0.72 ? 0 : 1 + ((rnd() * 5) | 0)],
        s = rnd() < 0.5 ? -1 : 1,
        { p } = at(c, rnd(), s * (6.8 + Math.pow(rnd(), 1.6) * 34));
      if (free(p.x, p.z, 6.4)) trees.push([p.x, p.z]);
    }
    while (trees.length < want) {
      const x = span(-560, 560),
        z = span(-560, 560);
      if (
        free(x, z, 9) &&
        Math.sin(x * 0.021) + Math.sin(z * 0.024 + 1) + Math.sin((x + z) * 0.013) > -0.9
      )
        trees.push([x, z]);
    }
    scatter(
      quads([
        { w: 0.46, h: 1 },
        { w: 0.46, h: 1, a: 1.047 },
        { w: 0.46, h: 1, a: 2.094 },
      ]),
      spruce,
      trees,
      () => {
        const r = rnd();
        return r < 0.14 ? span(3, 6) : span(9, 17);
      },
      0.42,
    );
    seed = 5;
    const caps = scatter(
      quads([
        { w: 0.42, h: 0, flat: 1, y: 0.3 },
        { w: 0.24, h: 0, flat: 1, y: 0.62 },
      ]),
      crown,
      trees,
      () => {
        const r = rnd();
        return r < 0.14 ? span(3, 6) : span(9, 15);
      },
      0.3,
    );
    await breath();
    loaded('build', 0.44);
    const grass = paint(256, 128, (g, w, h) => {
      for (let i = 0; i < 150; i++) {
        g.strokeStyle = ['#4a4f33', '#5d5a3a', '#39422b', '#6a6444'][i % 4];
        g.lineWidth = span(1, 2.4);
        const x = rnd() * w;
        g.beginPath();
        g.moveTo(x, h);
        g.quadraticCurveTo(x + span(-6, 6), h * 0.5, x + span(-26, 26), h * span(0.05, 0.6));
        g.stroke();
      }
    });
    const tufts = [];
    for (let i = 0; i < (phone ? 3500 : 8000); i++) {
      const s = i % 2 ? -1 : 1,
        { p } = at(loop, rnd(), s * span(3.7, 7.5));
      if (
        s < 0 ||
        Math.hypot(p.x - st.p.x, p.z - st.p.z) > 30 ||
        Math.abs((p.x - st.p.x) * st.t.x + (p.z - st.p.z) * st.t.z) > 19.2
      )
        tufts.push([p.x, p.z]);
    }
    scatter(
      quads([
        { w: 1.7, h: 0.62 },
        { w: 1.7, h: 0.62, a: 1.57 },
      ]),
      grass,
      tufts,
      () => span(0.5, 1.25),
      0.3,
    );

    const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
    const black = std('#101114', { roughness: 0.7 }),
      trim = std('#1b1d21', { roughness: 0.45 }),
      chrome = std('#b9bec6', { metalness: 1, roughness: 0.22 }),
      glass = new T.MeshPhysicalMaterial({
        color: '#07090c',
        roughness: 0.06,
        metalness: 0,
        clearcoat: 1,
        envMapIntensity: 1.6,
      }),
      rubber = std('#0b0b0c', { roughness: 0.92 });
    const lampRed = new T.MeshStandardMaterial({
        color: '#5a0a08',
        emissive: '#ff0a04',
        emissiveIntensity: 0.8,
        roughness: 0.25,
      }),
      lampAmber = new T.MeshStandardMaterial({
        color: '#a34c0c',
        emissive: '#ff7a1a',
        emissiveIntensity: 0.25,
        roughness: 0.25,
      }),
      lampWhite = new T.MeshStandardMaterial({
        color: '#fff',
        emissive: '#ffe3b0',
        emissiveIntensity: 3,
      });
    const put = (g, geo, mat, x = 0, y = 0, z = 0) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      return m;
    };
    const box = (w, h, d) => new T.BoxGeometry(w, h, d);
    const soft = (w, h, d, r = 0.03) => {
      const s = new T.Shape(),
        a = w / 2 - r,
        b = h / 2 - r;
      s.absarc(a, b, r, 0, 1.571);
      s.absarc(-a, b, r, 1.571, 3.142);
      s.absarc(-a, -b, r, 3.142, 4.712);
      s.absarc(a, -b, r, 4.712, 6.283);
      const g = new T.ExtrudeGeometry(s, {
        depth: d - r * 2,
        bevelSize: r * 0.6,
        bevelThickness: r,
        bevelSegments: 3,
        curveSegments: 5,
      });
      g.translate(0, 0, -(d - r * 2) / 2);
      return g;
    };
    const PART = {
      black,
      dark: std('#050506', { roughness: 0.95 }),
      chrome,
      glass: new T.MeshPhysicalMaterial({
        color: '#0a0d12',
        roughness: 0.05,
        transparent: true,
        opacity: 0.34,
        envMapIntensity: 1.7,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      red: lampRed,
      reverse: new T.MeshStandardMaterial({ color: '#cfd2d6', roughness: 0.25 }),
      amber: lampAmber,
      amberBack: lampAmber,
      lamp: lampWhite,
      plate: std('#8a8b86'),
      tyreL: rubber,
      tyreR: rubber,
      rimL: std('#8f949c', { metalness: 1, roughness: 0.34 }),
      rimR: std('#8f949c', { metalness: 1, roughness: 0.34 }),
    };
    garage.traverse((m) => {
      if (m.isMesh && !m.geometry.attributes.normal) m.geometry = toCreasedNormals(m.geometry, 0.7);
    });
    const AXLE = { y: 0.3076, back: -1.176, front: 1.446 };
    const car = (kind, colour, lights = true) => {
      const g = new T.Group(),
        paintMat = new T.MeshPhysicalMaterial({
          color: colour,
          roughness: 0.36,
          metalness: 0.25,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
          envMapIntensity: 1.5,
          side: T.DoubleSide,
        }),
        wheels = [];
      garage.getObjectByName(kind).children.forEach((part) => {
        const name = part.name.split('_').pop(),
          make = () => {
            const m = part.clone();
            m.material = name === 'paint' ? paintMat : PART[name];
            m.castShadow = name !== 'glass';
            return m;
          };
        if (/tyre|rim/.test(name))
          for (const z of [AXLE.back, AXLE.front]) {
            const w = new T.Group(),
              m = make();
            m.position.y -= AXLE.y;
            m.position.z -= AXLE.back;
            w.add(m);
            w.position.set(0, AXLE.y, z);
            g.add(w);
            wheels.push(w);
          }
        else g.add(make());
      });
      if (lights) g.add(plateFor(kind, g, colour === FLEET[1][1]));
      if (lights)
        for (const x of [-1, 1]) {
          const a = glow('#ffe2ad', 1.9, 0.9);
          a.position.set(x * 0.62, 0.66, 2.45);
          const b = glow('#ff2a14', 1.1, 0.75);
          b.position.set(x * 0.62, 0.68, -2.45);
          g.add(a, b);
        }
      g.userData.wheels = wheels;
      scene.add(g);
      return g;
    };

    await breath();
    loaded('build', 0.5);
    const signFace = paint(1024, 1024, (g, w) => {
      const k = w / 100;
      const P = (pts, c) => {
        g.fillStyle = c;
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
        g.closePath();
        g.fill();
      };
      P(
        [
          [37.24, 8.43],
          [62.76, 8.43],
          [98, 69.47],
          [85.24, 91.57],
          [14.76, 91.57],
          [2, 69.47],
        ],
        '#e3202a',
      );
      P(
        [
          [50, 8.43],
          [91.62, 80.52],
          [8.38, 80.52],
        ],
        '#f47a20',
      );
      g.globalCompositeOperation = 'source-atop';
      g.lineWidth = 1;
      for (let y = 0; y < w; y += 14)
        for (let x = ((y / 14) % 2) * 8; x < w; x += 16) {
          g.strokeStyle = '#ffffff1c';
          g.strokeRect(x, y, 8, 7);
        }
      for (let i = 0; i < 90; i++) {
        g.strokeStyle = i % 3 ? '#00000016' : '#ffffff1a';
        g.beginPath();
        const x = rnd() * w,
          y = rnd() * w;
        g.moveTo(x, y);
        g.lineTo(x + span(-60, 60), y + span(-30, 30));
        g.stroke();
      }
      const m = g.createLinearGradient(0, w * 0.72, 0, w);
      m.addColorStop(0, '#2a1a0c00');
      m.addColorStop(1, '#2a1a0c50');
      g.fillStyle = m;
      g.fillRect(0, 0, w, w);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#8d9096';
      for (const [x, y] of [
        [50, 14.5],
        [17, 84],
        [83, 84],
      ]) {
        g.beginPath();
        g.arc(x * k, y * k, 9, 0, 7);
        g.fill();
      }
    });
    const signGroup = new T.Group();
    {
      const s = new T.Shape();
      [
        [37.24, 8.43],
        [62.76, 8.43],
        [98, 69.47],
        [85.24, 91.57],
        [14.76, 91.57],
        [2, 69.47],
      ].forEach(([x, y], i) => {
        const a = (x - 50) / 100,
          b = (50 - y) / 100;
        i ? s.lineTo(a, b) : s.moveTo(a, b);
      });
      const back = new T.Mesh(
        new T.ExtrudeGeometry(s, { depth: 0.012, bevelSize: 0.004, bevelThickness: 0.004 }),
        std('#9a9da3', { metalness: 0.8, roughness: 0.4 }),
      );
      back.position.z = -0.02;
      const face = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.MeshStandardMaterial({
          map: signFace,
          emissiveMap: signFace,
          emissive: '#fff',
          emissiveIntensity: 0.5,
          color: '#4a4a4a',
          alphaTest: 0.5,
          roughness: 0.5,
          transparent: true,
          fog: false,
        }),
      );
      face.position.z = 0.004;
      signGroup.add(back, face);
      signGroup.userData = { face, back };
      signGroup.scale.setScalar(0.38);
    }
    scene.add(signGroup);

    const epa = car('v240', '#1c4568', false),
      mount = new T.Object3D(),
      epaWheels = epa.userData.wheels,
      exhaust = [],
      tails = [];
    {
      const g = epa;
      for (const x of [-1, 1]) {
        const q = glow('#ff2a14', 0.85, 0.62);
        q.position.set(x * 0.6, 0.66, -2.42);
        g.add(q);
        tails.push(q.material);
      }
      const cab = std('#15161a', { roughness: 0.95 });
      for (const x of [-0.29, 0.29]) {
        put(g, soft(0.54, 0.34, 0.26, 0.02), cab, x, 1.14, -1.02);
        const r = put(g, new T.TorusGeometry(0.135, 0.01, 10, 44), chrome, x, 1.14, -1.16);
        r.castShadow = false;
        const c = put(
          g,
          new T.ConeGeometry(0.13, 0.07, 40, 1, true),
          std('#0a0a0b', { side: T.DoubleSide, roughness: 0.5 }),
          x,
          1.14,
          -1.14,
        );
        c.rotation.x = Math.PI / 2;
        put(g, new T.SphereGeometry(0.045, 20, 12), trim, x, 1.14, -1.13);
      }
      put(g, box(1.1, 0.03, 0.03), black, 0, 1.45, 0.2);
      for (const x of [-0.5, 0.5]) put(g, box(0.04, 0.08, 0.05), black, x, 1.42, 0.2);
      for (const x of [-0.42, -0.14, 0.14, 0.42]) {
        const c = put(g, new T.CylinderGeometry(0.085, 0.065, 0.08, 22), black, x, 1.5, 0.2);
        c.rotation.x = Math.PI / 2;
        const f = put(g, new T.CircleGeometry(0.075, 22), lampWhite, x, 1.5, 0.245);
        f.castShadow = false;
      }
      mount.position.set(0, 0.715, -2.365);
      mount.rotation.y = Math.PI;
      g.add(mount);
      for (let i = 0; i < 7; i++) {
        const s = new T.Sprite(
          new T.SpriteMaterial({
            map: glowTex,
            color: '#8e97a8',
            transparent: true,
            depthWrite: false,
            opacity: 0,
          }),
        );
        g.add(s);
        exhaust.push(s);
      }
    }

    const plateMat = new T.MeshStandardMaterial({
        map: signFace,
        emissiveMap: signFace,
        emissive: '#fff',
        emissiveIntensity: 0.4,
        color: '#4a4a4a',
        alphaTest: 0.5,
        roughness: 0.5,
      }),
      HEIGHT = { v240: 0.715, pickup: 0.74, kombi: 0.74 },
      rear = {};
    const plateFor = (kind, g, inWindow) => {
      const y = HEIGHT[kind];
      if (!rear[kind]) {
        g.updateMatrixWorld(true);
        const hits = [-0.14, -0.07, 0, 0.07, 0.14].flatMap((d) =>
          new T.Raycaster(V(0, y + d, -6), V(0, 0, 1), 0, 8)
            .intersectObject(g, true)
            .slice(0, 1)
            .map((h) => h.point.z),
        );
        rear[kind] = Math.min(...hits) - 0.025;
      }
      const p = new T.Group();
      p.add(
        new T.Mesh(signGroup.userData.back.geometry, signGroup.userData.back.material),
        new T.Mesh(signGroup.userData.face.geometry, plateMat),
      );
      p.children[0].position.z = -0.02;
      p.children[1].position.z = 0.004;
      p.scale.setScalar(0.38);
      p.rotation.y = Math.PI;
      p.position.set(0, y, rear[kind]);
      if (inWindow) {
        g.updateMatrixWorld(true);
        const x = 0.42,
          hit = (h) =>
            new T.Raycaster(V(x, h, -6), V(0, 0, 1), 0, 8).intersectObject(g, true)[0].point.z,
          lo = hit(1.0),
          hi = hit(1.2),
          tilt = Math.atan2(hi - lo, 0.2);
        p.rotation.set(tilt, Math.PI, 0, 'XYZ');
        p.position.set(x, 1.1, (lo + hi) / 2 - 0.03);
      }
      return p;
    };
    await breath();
    loaded('build', 0.56);
    const FLEET = [
      ['pickup', '#8c1712'],
      ['kombi', '#c9cbc9'],
      ['v240', '#3a4a38'],
      ['kombi', '#1f2a3f'],
      ['pickup', '#c9b98a'],
      ['kombi', '#5c1f1c'],
    ];
    const PARKED = [
      [-7.4, 0.6, 0.55, 'kombi', '#c9cbc9'],
      [0, 0.1, 0.12, 'v240', '#6b1f1a'],
      [6.4, -2.4, -0.62, 'pickup', '#3f5a68'],
      [10.2, 2.4, -0.5, 'kombi', '#5a4a24'],
    ];
    await breath();
    loaded('build', 0.61);
    const queue = [14, 27, 41.5, 54, 68, 81].map((d, i) => ({ d, g: car(...FLEET[i]) }));

    const spot = (c, i, a, p, d) => {
      const l = new T.SpotLight(c, i, d, a, p, 2);
      scene.add(l, l.target);
      return l;
    };
    const chase = spot('#ffe4bd', 150, 0.36, 0.75, 70),
      own = spot('#ffe8c6', 900, 0.44, 0.85, 95);
    chase.castShadow = true;
    chase.shadow.mapSize.set(1024, 1024);
    chase.shadow.bias = -0.0006;
    chase.shadow.camera.near = 2;
    const hemi = new T.HemisphereLight('#7f9bd0', '#1a2018', 1.3);
    scene.add(hemi);
    const moon = new T.DirectionalLight('#9db6e6', 0.7);
    moon.position.set(-60, 120, -40);
    scene.add(moon);
    const pool = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: glowTex,
        color: '#ff3a1c',
        transparent: true,
        opacity: 0.26,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(3, 4.6, 1);
    pool.position.set(0, 0.07, -3.5);
    epa.add(pool);
    const shadowBlob = new T.Mesh(
      new T.PlaneGeometry(2.6, 5.6),
      new T.MeshBasicMaterial({
        map: glowTex,
        color: '#000',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      }),
    );
    shadowBlob.rotation.x = -Math.PI / 2;
    shadowBlob.position.y = 0.05;
    epa.add(shadowBlob);
    queue.forEach((q) => q.g.add(shadowBlob.clone()));
    const beamMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { k: { value: 0.1 } },
      vertexShader:
        'varying float t;varying vec3 n,e;void main(){t=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'uniform float k;varying float t;varying vec3 n,e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(1.,.86,.62,f*t*t*k);}',
    });
    for (const x of [-0.62, 0.62]) {
      const c = new T.Mesh(new T.ConeGeometry(3.1, 24, 36, 1, true), beamMat);
      c.rotation.x = -Math.PI / 2;
      c.position.set(x, 0.72, 14.3);
      epa.add(c);
    }

    await breath();
    loaded('build', 0.67);
    const disc = paint(256, 256, (g) => {
      g.fillStyle = '#c81f26';
      g.beginPath();
      g.arc(128, 128, 126, 0, 7);
      g.fill();
      g.fillStyle = '#f3c51b';
      g.beginPath();
      g.arc(128, 128, 95, 0, 7);
      g.fill();
      g.fillStyle = '#14161a';
      g.font = `700 124px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('30', 128, 134);
    });
    for (const u of [0.03, 0.3, 0.55, 0.8]) {
      const { p, t } = at(loop, u, 4.7),
        g = new T.Group();
      put(g, new T.CylinderGeometry(0.03, 0.03, 2.5, 10), chrome, 0, 1.25, 0);
      const f = new T.Mesh(
        new T.CircleGeometry(0.36, 40),
        new T.MeshStandardMaterial({
          map: disc,
          emissiveMap: disc,
          emissive: '#fff',
          emissiveIntensity: 0.35,
          roughness: 0.5,
        }),
      );
      f.position.set(0, 2.3, -0.04);
      f.rotation.y = Math.PI;
      g.add(f);
      g.position.copy(p);
      g.rotation.y = Math.atan2(t.x, t.z);
      scene.add(g);
    }
    {
      const n = Math.floor(LEN / 26) * 2,
        a = new T.InstancedMesh(box(0.1, 0.95, 0.06), std('#d9d9d4'), n),
        b = new T.InstancedMesh(
          box(0.06, 0.13, 0.075),
          new T.MeshStandardMaterial({
            color: '#ffcf8a',
            emissive: '#ffb75a',
            emissiveIntensity: 0.9,
          }),
          n,
        ),
        o = new T.Object3D();
      for (let i = 0; i < n; i++) {
        const { p, t } = at(loop, (i >> 1) / (n / 2), i % 2 ? 4.05 : -4.05);
        o.position.copy(p).setY(0.45);
        o.rotation.y = Math.atan2(t.x, t.z);
        o.updateMatrix();
        a.setMatrixAt(i, o.matrix);
        o.position.y = 0.76;
        o.updateMatrix();
        b.setMatrixAt(i, o.matrix);
      }
      a.frustumCulled = b.frustumCulled = false;
      scene.add(a, b);
    }

    await breath();
    loaded('build', 0.72);
    const lv = [1, 1, 1];
    const station = new T.Group(),
      sw = [],
      smoke = [];
    let wet;
    {
      const g = station,
        w = std('#c9cbc8'),
        grey = std('#5b5e62', { roughness: 0.8 }),
        red = std('#a9241b', { roughness: 0.4 }),
        lit = new T.MeshStandardMaterial({
          color: '#fff',
          emissive: '#f3f6ff',
          emissiveIntensity: 1.9,
        });
      const floor = paint(1024, 1024, (c, W, H) => {
        c.fillStyle = '#2a2c30';
        c.fillRect(0, 0, W, H);
        speck(c, W, H, 42000, ['#1f2124', '#34373b', '#25272a', '#3d4045'], 2.4);
        for (let i = 0; i < 26; i++) {
          const x = rnd() * W,
            y = rnd() * H,
            q = span(20, 90),
            k = c.createRadialGradient(x, y, 0, x, y, q);
          k.addColorStop(0, '#0008');
          k.addColorStop(1, '#0000');
          c.fillStyle = k;
          c.fillRect(x - q, y - q, q * 2, q * 2);
        }
        c.strokeStyle = '#17181a';
        c.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
          c.beginPath();
          let x = rnd() * W,
            y = rnd() * H;
          c.moveTo(x, y);
          for (let k = 0; k < 16; k++) c.lineTo((x += span(-20, 34)), (y += span(-24, 24)));
          c.stroke();
        }
      });
      const lot = new T.Mesh(
        new T.PlaneGeometry(38, 24),
        new T.MeshStandardMaterial({ map: floor, roughness: 0.62, envMapIntensity: 0.8 }),
      );
      lot.rotation.x = -Math.PI / 2;
      lot.position.set(0, 0.045, -3.6);
      lot.receiveShadow = true;
      g.add(lot);
      wet = new Reflector(new T.PlaneGeometry(38, 24), {
        textureWidth: phone ? 384 : 900,
        textureHeight: phone ? 640 : 600,
        clipBias: 0.003,
        multisample: 0,
        shader: {
          name: 'wet',
          uniforms: {
            color: { value: null },
            tDiffuse: { value: null },
            textureMatrix: { value: null },
            on: { value: 0 },
          },
          vertexShader:
            'uniform mat4 textureMatrix;varying vec4 q;varying vec3 v;varying vec2 xy;void main(){q=textureMatrix*vec4(position,1.);xy=position.xy;vec4 w=modelMatrix*vec4(position,1.);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
          fragmentShader: `uniform sampler2D tDiffuse;uniform float on;varying vec4 q;varying vec3 v;varying vec2 xy;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=q.xy/q.w;float m=n(xy*.42)*.6+n(xy*1.1+7.)*.3+n(xy*3.)*.1,pud=smoothstep(.5,.6,m),j=mix(.022,.003,pud);vec2 g=vec2(n(xy*9.)-.5,n(xy*9.+9.)-.5)*j*.9;vec3 c=vec3(0);for(int i=0;i<9;i++){float k=float(i)-4.;c+=min(texture2D(tDiffuse,u+g+vec2(k*j*.12,k*j)).rgb,vec3(.95));}c/=9.;
float f=.1+.9*pow(1.-clamp(normalize(v).y,0.,1.),4.);vec2 e=smoothstep(vec2(19.,12.),vec2(15.,9.),abs(xy));gl_FragColor=vec4(c*f*mix(.26,.85,pud)*e.x*e.y*on,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
        },
      });
      wet.material.transparent = true;
      wet.material.blending = T.AdditiveBlending;
      wet.material.depthWrite = false;
      wet.rotation.x = -Math.PI / 2;
      wet.position.set(0, 0.06, -3.6);
      wet.visible = false;
      g.add(wet);
      put(g, box(11, 0.5, 7), w, 0, 4.75, 0);
      put(g, box(11.08, 0.2, 7.08), red, 0, 4.78, 0);
      put(g, box(10.7, 0.06, 6.7), grey, 0, 4.49, 0).castShadow = false;
      [3.7, 0, -3.7].forEach((x, i) => {
        const own = lit.clone();
        for (const z of [-1.9, 1.9]) {
          const f = put(g, box(1.7, 0.05, 0.7), own, x, 4.45, z);
          f.castShadow = false;
          const q = glow('#e8eeff', 3.2, 0.34);
          q.position.set(x, 4.38, z);
          g.add(q);
          sw.push([
            0.07 + i * 0.045,
            (k) => {
              own.emissiveIntensity = 1.9 * k;
              own.color.setScalar(0.12 + 0.88 * k);
              q.material.opacity = 0.34 * k;
            },
          ]);
        }
      });
      for (const x of [-2.7, 2.7]) {
        put(g, soft(1.3, 0.16, 4.4, 0.05), grey, x, 0.1, 0);
        put(g, box(0.24, 4.6, 0.24), w, x, 2.3, 1.5);
        const screen = new T.MeshStandardMaterial({
          color: '#0b0f12',
          emissive: '#a9d8c4',
          emissiveIntensity: 0.55,
        });
        sw.push([
          x > 0 ? 0.205 : 0.225,
          (k) => {
            screen.emissiveIntensity = 0.55 * k;
          },
        ]);
        put(g, soft(0.72, 1.9, 0.5, 0.05), w, x, 1.1, -0.3);
        put(g, box(0.74, 0.34, 0.52), red, x, 1.86, -0.3);
        for (const z of [-1, 1]) {
          put(g, box(0.5, 0.24, 0.02), screen, x, 1.5, -0.3 + z * 0.262);
          for (const d of [-0.17, 0.17]) {
            put(g, box(0.1, 0.24, 0.07), black, x + d, 1.02, -0.3 + z * 0.29);
            const h = put(
              g,
              new T.TubeGeometry(
                new T.CatmullRomCurve3([
                  V(x + d, 0.98, -0.3 + z * 0.3),
                  V(x + d * 1.5, 0.36, -0.3 + z * 0.44),
                  V(x + d * 2.3, 0.4, -0.3 + z * 0.34),
                  V(x + d * 2.2, 0.95, -0.3 + z * 0.24),
                ]),
                20,
                0.016,
                6,
              ),
              rubber,
            );
            h.castShadow = false;
          }
        }
        for (const z of [-2, 1.95]) {
          put(g, new T.CylinderGeometry(0.07, 0.07, 0.9, 14), red, x, 0.5, z);
        }
      }
      const wall = paint(512, 256, (c, W, H) => {
        c.fillStyle = '#a4a6a2';
        c.fillRect(0, 0, W, H);
        for (let x = 0; x < W; x += 16) {
          c.fillStyle = '#0000002a';
          c.fillRect(x, 0, 3, H);
          c.fillStyle = '#ffffff1c';
          c.fillRect(x + 4, 0, 3, H);
        }
        speck(c, W, H, 900, ['#8d8f8b', '#b4b6b2'], 2);
      });
      put(
        g,
        box(14, 3.7, 6),
        new T.MeshStandardMaterial({ map: wall, roughness: 0.8 }),
        0,
        1.85,
        9.5,
      );
      put(g, box(14.3, 1.1, 6.4), red, 0, 3.8, 9.5);
      const shop = paint(1024, 300, (c, W, H) => {
        const k = c.createLinearGradient(0, 0, 0, H);
        k.addColorStop(0, '#fff0cf');
        k.addColorStop(1, '#d9a560');
        c.fillStyle = k;
        c.fillRect(0, 0, W, H);
        const cols = ['#a83a2a', '#d8a03c', '#3f6a58', '#33557d', '#e8dcc2', '#7a3f55', '#c9652f'];
        for (let u = 0; u < 5; u++) {
          const x = 30 + u * 205;
          c.fillStyle = '#6d5a45';
          c.fillRect(x, 70, 170, 230);
          for (let y = 0; y < 5; y++) {
            c.fillStyle = '#f0dcb4';
            c.fillRect(x + 5, 76 + y * 44, 160, 38);
            let p = x + 8;
            while (p < x + 155) {
              const b = span(7, 15),
                h = span(18, 33);
              c.fillStyle = cols[(rnd() * 7) | 0];
              c.fillRect(p, 114 + y * 44 - h, b, h);
              p += b + 2;
            }
          }
        }
        c.fillStyle = '#fffbe9';
        for (let i = 0; i < 7; i++) c.fillRect(i * 150 + 20, 18, 110, 12);
      });
      const win = (x, W, a, b) => {
        const t = shop.clone();
        t.repeat.set(b - a, 1);
        t.offset.x = a;
        t.needsUpdate = true;
        const m = new T.Mesh(
          new T.PlaneGeometry(W, 2.1),
          new T.MeshStandardMaterial({
            color: '#000',
            emissive: '#fff',
            emissiveMap: t,
            emissiveIntensity: 1.15,
            roughness: 0.15,
          }),
        );
        sw.push([
          0.29 + (4 - x) * 0.008,
          (k) => {
            m.material.emissiveIntensity = 1.15 * k;
          },
        ]);
        m.position.set(x, 1.55, 6.47);
        m.rotation.y = Math.PI;
        g.add(m);
        for (const d of [-1, 1]) put(g, box(0.09, 2.2, 0.1), trim, x + (d * W) / 2, 1.55, 6.46);
        for (const y of [0.46, 2.64]) put(g, box(W, 0.09, 0.1), trim, x, y, 6.46);
      };
      win(-4.2, 4.6, 0, 0.5);
      win(3.6, 5.4, 0.45, 1);
      win(-0.6, 1.5, 0.2, 0.36);
      put(g, box(1.7, 0.12, 0.4), trim, -0.6, 2.72, 6.35);
      const name = paint(1024, 200, (c, W, H) => {
        c.fillStyle = '#fff';
        c.font = `700 170px ${FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('Macken', W / 2, H / 2 + 8);
      });
      const nm = new T.Mesh(
        new T.PlaneGeometry(4.6, 0.9),
        new T.MeshBasicMaterial({ map: name, transparent: true, color: '#ffe9c9' }),
      );
      nm.position.set(2.1, 3.8, 6.27);
      nm.rotation.y = Math.PI;
      nm.material.color.multiplyScalar(1.5);
      g.add(nm);
      {
        const c0 = nm.material.color.clone();
        sw.push([0.265, (k) => nm.material.color.copy(c0).multiplyScalar(0.05 + 0.95 * k)]);
      }
      const face = paint(512, 160, (c, w, h) => {
        c.fillStyle = '#a9241b';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff';
        c.font = `700 104px ${FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('Macken', w / 2, h / 2 + 6);
      });
      const sg = new T.MeshStandardMaterial({
        map: face,
        emissiveMap: face,
        emissive: '#fff',
        emissiveIntensity: 0.9,
      });
      sw.push([
        0.245,
        (k) => {
          sg.emissiveIntensity = 0.9 * k;
        },
      ]);
      put(g, box(0.2, 6.4, 0.2), w, 13, 3.2, -7);
      const q = new T.Mesh(box(0.3, 1.3, 4), [sg, sg, w, w, w, w]);
      q.position.set(13, 6.2, -7);
      q.rotation.y = Math.PI / 2;
      g.add(q);
      const l = new T.PointLight('#e6edff', 62, 40, 2);
      l.position.set(0, 3.7, -1.5);
      g.add(l);
      const l2 = new T.PointLight('#ffca86', 55, 16, 2);
      l2.position.set(0, 1.9, 4.6);
      g.add(l2);
      for (let i = 0; i < 3; i++)
        sw.push([
          0.07 + i * 0.045,
          (k) => {
            lv[i] = k;
            l.intensity = (62 * (lv[0] + lv[1] + lv[2])) / 3;
          },
        ]);
      sw.push([
        0.32,
        (k) => {
          l2.intensity = 55 * k;
        },
      ]);
      const grill = new T.Group();
      grill.position.set(-4.6, 0, -5.2);
      g.add(grill);
      const bowl = put(
        grill,
        new T.SphereGeometry(0.3, 24, 12, 0, 6.283, 1.571, 1.571),
        black,
        0,
        0.78,
        0,
      );
      bowl.material = std('#15161a', { side: T.DoubleSide, roughness: 0.4 });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094,
          m = put(
            grill,
            new T.CylinderGeometry(0.014, 0.014, 0.66, 8),
            chrome,
            Math.cos(a) * 0.2,
            0.33,
            Math.sin(a) * 0.2,
          );
        m.rotation.set(Math.sin(a) * -0.25, 0, Math.cos(a) * 0.25);
      }
      const coal = put(
        grill,
        new T.CircleGeometry(0.27, 24),
        new T.MeshStandardMaterial({ color: '#200', emissive: '#ff4a0c', emissiveIntensity: 2.2 }),
        0,
        0.74,
        0,
      );
      coal.rotation.x = -Math.PI / 2;
      for (let i = -5; i < 6; i++) {
        const m = put(
          grill,
          new T.CylinderGeometry(0.005, 0.005, 0.56 * Math.sqrt(1 - (i / 6) ** 2), 5),
          chrome,
          i * 0.047,
          0.79,
          0,
        );
        m.rotation.x = Math.PI / 2;
      }
      for (const [x, z] of [
        [-0.1, 0.04],
        [-0.02, -0.05],
        [0.06, 0.06],
        [0.13, -0.03],
      ]) {
        const m = put(
          grill,
          new T.CapsuleGeometry(0.018, 0.13, 4, 10),
          std('#8a3b20', { roughness: 0.35 }),
          x,
          0.812,
          z,
        );
        m.rotation.x = 1.45;
      }
      const ember = glow('#ff6a22', 1.5, 0.55);
      ember.position.y = 0.85;
      grill.add(ember);
      const fire = new T.PointLight('#ff7a30', 7, 6, 2);
      fire.position.y = 1.15;
      grill.add(fire);
      sw.push([
        0.375,
        (k) => {
          ember.material.opacity = 0.55 * k;
          fire.intensity = 7 * k;
          coal.material.emissiveIntensity = 2.2 * k;
        },
      ]);
      for (let i = 0; i < 9; i++) {
        const k = new T.Sprite(
          new T.SpriteMaterial({
            map: glowTex,
            color: '#aab2c0',
            transparent: true,
            depthWrite: false,
            opacity: 0,
          }),
        );
        grill.add(k);
        smoke.push(k);
      }
      const cloth = [
        std('#27435c', { side: T.DoubleSide, roughness: 0.9 }),
        std('#7c2d22', { side: T.DoubleSide, roughness: 0.9 }),
        std('#3d4a35', { side: T.DoubleSide, roughness: 0.9 }),
      ];
      [
        [-5.7, -4.7, 1.9],
        [-5.3, -6.3, 0.7],
        [-3.6, -4.3, 3.5],
      ].forEach(([x, z, a], i) => {
        const c = new T.Group();
        c.position.set(x, 0, z);
        c.rotation.y = a;
        const seat = put(c, box(0.5, 0.02, 0.44), cloth[i], 0, 0.42, 0);
        seat.rotation.x = 0.1;
        const b = put(c, box(0.5, 0.5, 0.02), cloth[i], 0, 0.7, -0.27);
        b.rotation.x = -0.24;
        for (const d of [-0.26, 0.26]) {
          const t = [
            [0.5, 0.62],
            [-0.5, 0.62],
          ];
          for (const [e, L] of t) {
            const m = put(c, new T.CylinderGeometry(0.011, 0.011, L, 6), chrome, d, 0.23, 0);
            m.rotation.x = e * 1.5;
          }
          const m = put(c, new T.CylinderGeometry(0.011, 0.011, 0.62, 6), chrome, d, 0.68, -0.25);
          m.rotation.x = -0.24;
          put(c, box(0.045, 0.02, 0.42), black, d, 0.62, 0);
        }
        g.add(c);
      });
      g.position.copy(st.p);
      g.rotation.y = Math.atan2(st.t.x, st.t.z) + Math.PI / 2 + Math.PI;
      const h = glow('#cfe0ff', 26, 0.4);
      h.position.set(0, 3.4, 0);
      g.add(h);
      g.userData.halo = h;
      scene.add(g);
      PARKED.forEach(([x, z, r, n, c], i) => {
        const k = car(n, c),
          shine = k.children.filter((o) => o.isSprite).map((o) => [o.material, o.material.opacity]);
        sw.push([0.185 + i * 0.035, (v) => shine.forEach(([m, a]) => (m.opacity = a * v))]);
        k.position.set(x, 0.04, z);
        k.rotation.y = r;
        g.add(k);
      });
      g.updateMatrixWorld(true);
    }
    {
      const P = [],
        hs = [
          [75, 300],
          [-330, 95],
          [-85, -290],
          [300, -30],
          [-60, 40],
        ];
      hs.forEach(([x, z]) => {
        for (let i = 0; i < 15; i++) P.push(x + span(-45, 45), span(2, 4), z + span(-45, 45));
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      scene.add(
        new T.Points(
          g,
          new T.PointsMaterial({
            map: glowTex,
            color: '#ffc27a',
            size: 13,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
            fog: true,
          }),
        ),
      );
    }

    const mist = [];
    for (let i = 0; i < (phone ? 26 : 46); i++) {
      const { p } = at(loop, i / (phone ? 26 : 46) + rnd() * 0.01, span(-12, 12)),
        k = new T.Sprite(
          new T.SpriteMaterial({
            map: glowTex,
            color: '#8ea6d4',
            transparent: true,
            opacity: span(0.05, 0.12),
            depthWrite: false,
            fog: false,
          }),
        );
      k.position.set(p.x, span(0.6, 1.8), p.z);
      k.scale.set(span(24, 46), span(4, 8), 1);
      scene.add(k);
      mist.push(k);
    }
    const pals = [
      [0, 0.6],
      [5, 0.3],
      [0, 0.33],
    ].map(([r, u], i) => ({ c: roads[r], u, g: car(...FLEET[i + 1]), d: i % 2 ? -1 : 1 }));
    const pinEls = $$('.pin'),
      pinsBox = $('.pins');

    const keys = [
      [0, 7.1, 1.55, 2.2, 1.05],
      [0.16, 7.6, 2, 2.4, 1],
      [0.4, 58, 17, -14, 0],
      [0.62, 150, 120, -40, 0],
      [0.86, 200, 640, 0, 0],
      [1, 200, 660, 0, 0],
    ];
    const pose = (p) => {
      let i = 0;
      while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
      const a = keys[i],
        b = keys[i + 1],
        t = ease(clamp((p - a[0]) / (b[0] - a[0])));
      const L = (n) => Math.exp(mix(Math.log(a[n]), Math.log(b[n]), t));
      return { back: L(1), up: L(2), ahead: mix(a[3], b[3], t), ty: mix(a[4], b[4], t) };
    };
    let W = 0,
      H = 0,
      s = LEN * (STN - 0.085),
      last = 0,
      p = 0,
      azMap = null,
      ghost = 0;
    const size = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      gl.setPixelRatio(ratio);
      gl.setSize(W, H, false);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
    };
    const hang = $('.e'),
      mapEnd = () => hang.offsetTop - innerHeight,
      part = (a, b) => clamp((scrollY - mapEnd() - a * innerHeight) / ((b - a) * innerHeight));
    let dive = 0,
      roll = 0;
    const goal = () => {
        const v = part(0.12, 2.1);
        return calm.matches ? (v < 0.35 ? 0 : 1) : v;
      },
      rollGoal = () => (calm.matches ? 1 : part(1.75, 2.95));
    const drive = new T.CatmullRomCurve3(
        [
          [-24, -17.4],
          [-15, -17.45],
          [-7, -17],
          [-2.4, -14.9],
          [-0.2, -11.6],
          [0.7, -7.4],
        ].map(([x, z]) => station.localToWorld(V(x, 0.05, z))),
        false,
        'centripetal',
      ),
      driveLen = drive.getLength(),
      seat = station.localToWorld(V(-8.6, 2.05, -15.6)),
      view = station.localToWorld(V(0, 1.75, -1)),
      stand = V(0, 0, 0),
      far = V(0, 0, 0),
      seen = V(0, 0, 0);
    const target = () => {
      const v = clamp(scrollY / (mapEnd() - innerHeight * 0.7));
      return calm.matches ? (v < 0.1 ? 0 : v < 0.5 ? 0.4 : 1) : v;
    };
    const place = (g, c, u, sd) => {
      const { p, t } = at(c, u, sd);
      g.position.copy(p);
      g.rotation.y = Math.atan2(t.x, t.z);
    };
    let out = 0,
      ps = 0,
      ds = 0,
      rs = 0;
    const duskAz = station.rotation.y + 0.3;
    let since = -1;
    const qa = new T.Quaternion(),
      va = V(0, 0, 0),
      tgt = V(0, 0, 0),
      mp = V(0, 0, 0),
      mt = V(0, 0, 0),
      pr = V(0, 0, 0);
    const project = (v) => {
      pr.copy(v).project(cam);
      return [((pr.x + 1) / 2) * W, ((1 - pr.y) / 2) * H];
    };
    const eye = new T.PerspectiveCamera(38, 1, 1, 6000);
    let spread = false;
    const settle = (road, az, narrow) => {
      const q = slot(),
        k = pose(1),
        c = road.clone().multiplyScalar(0.7);
      eye.aspect = q.w / q.h;
      eye.fov = 38;
      eye.position.set(
        c.x - Math.sin(az) * k.back,
        (k.up * 1.8 * H) / q.h,
        c.z - Math.cos(az) * k.back,
      );
      eye.fov = (2 * Math.atan((Math.tan((19 * Math.PI) / 180) * q.h) / H) * 180) / Math.PI;
      eye.updateProjectionMatrix();
      eye.lookAt(c);
      eye.updateMatrixWorld();
      const spot = (v) => {
          pr.copy(v).project(eye);
          return [(pr.x * q.w) / 2, (-pr.y * q.h) / 2];
        },
        you = spot(road),
        mk = spot(station.position),
        used = [
          you,
          [you[0], you[1] + 45],
          mk,
          [mk[0] + 70, mk[1] - 14],
          [mk[0] + 125, mk[1] - 14],
        ],
        all = [];
      roads.forEach((c, r) => {
        for (let u = 0.04; u < 0.97; u += 0.03) {
          const [x, y] = spot(at(c, u, LANE).p);
          if (
            Math.abs(x) < q.w / 2 - 38 &&
            y > -q.h / 2 + 104 &&
            y < q.h / 2 - 120 &&
            !(x > q.w / 2 - 112 && y > q.h / 2 - 240)
          )
            all.push([r, u, x, y]);
        }
      });
      pals.forEach((o) => {
        let best = -1,
          pick;
        for (const a of all) {
          const d = Math.min(...used.map((e) => Math.hypot(e[0] - a[2], (e[1] - a[3]) * 1.0)));
          if (d > best) {
            best = d;
            pick = a;
          }
        }
        if (pick) {
          o.c = roads[pick[0]];
          o.u = pick[1];
          o.d *= 0.4;
          used.push([pick[2], pick[3]], [pick[2], pick[3] + 32]);
        }
      });
    };
    const draw = (now, dt) => {
      const time = now / 1000;
      if (!calm.matches) {
        const t = since < 0 ? 0 : (now - since) / 1000;
        s += 8.33 * dt * ease(clamp((t - 0.7) / 3.4)) * (1 - 0.9 * clamp((ps - 0.7) / 0.2));
      }
      ps = calm.matches ? target() : mix(ps, target(), 1 - Math.exp(-dt * 7));
      ds = calm.matches ? goal() : mix(ds, goal(), 1 - Math.exp(-dt * 6));
      rs = calm.matches ? 1 : mix(rs, rollGoal(), 1 - Math.exp(-dt * 4));
      out = calm.matches ? 0 : mix(out, outGoal(), 1 - Math.exp(-dt * 6));
      if (out < 0.0005) out = 0;
      const fin = out > 0,
        push = ease(clamp((out - 0.02) / 0.5)),
        glide = ease(clamp((out - 0.56) / 0.22));
      p = ps;
      dive = ds;
      roll = rs;
      if (out > 0.3) p = dive = roll = 1;
      const S = s,
        shut = (q) => {
          const v = clamp((out - q) / 0.03);
          return v <= 0 ? 1 : v >= 1 ? 0 : v < 0.3 ? 1 - v * 2.6 : v < 0.55 ? 0.8 : (1 - v) * 1.1;
        },
        dusk = 1 - ease(clamp((out - 0.2) / 0.24)),
        mine = shut(0.42),
        roofs = (shut(0.07) + shut(0.115) + shut(0.16)) / 3;
      sw.forEach((e) => {
        const k = shut(e[0]);
        if (k !== e[2]) {
          e[2] = k;
          e[1](k);
        }
      });
      tails.forEach((m) => (m.opacity = 0.62 * mine));
      pool.material.opacity = 0.26 * mine;
      lampWhite.emissiveIntensity = 3 * shut(0.4);
      lampRed.emissiveIntensity = 0.8 * mine;
      lampAmber.emissiveIntensity = 0.25 * mine;
      plateMat.emissiveIntensity = 0.4 * dusk;
      const held = ease(clamp((p - 0.7) / 0.22)) * (1 - ease(clamp((dive - 0.03) / 0.3))),
        q0 = slot();
      if (live()) frame(held);
      const d = ease(clamp(dive)),
        there = dive > 0.42,
        ground2 = ease(clamp((d - 0.45) / 0.5));
      const u = S / LEN,
        k = pose(p),
        m = ease(clamp((p - 0.42) / 0.42)),
        narrow = clamp((1.15 - cam.aspect) / 0.65),
        tight = mix(narrow, 1, held);
      place(epa, loop, u, LANE);
      epa.position.y = calm.matches
        ? 0
        : Math.sin(time * 21) * 0.0035 + Math.sin(time * 2.3) * 0.006;
      epa.rotation.z = calm.matches ? 0 : Math.sin(time * 1.7) * 0.005;
      if (there) {
        const r = 1 - (1 - clamp(roll)) ** 2,
          a = drive.getPointAt(r),
          t = drive.getTangentAt(Math.min(r, 0.999));
        epa.position.copy(a);
        epa.rotation.set(0, Math.atan2(t.x, t.z), 0);
      }
      epaWheels.forEach(
        (w) => (w.rotation.x = (there ? (1 - (1 - roll) ** 2) * driveLen : S) / AXLE.y),
      );
      queue.forEach((q) => place(q.g, loop, (s - q.d) / LEN, LANE));
      pals.forEach((q, i) =>
        place(q.g, q.c, q.u + (calm.matches ? 0 : q.d * Math.sin(time * 0.02 + i) * 0.05), LANE),
      );
      const fwd = there ? V(Math.sin(epa.rotation.y), 0, Math.cos(epa.rotation.y)) : at(loop, u).t,
        az = Math.atan2(fwd.x, fwd.z);
      if (m === 0 || azMap === null) azMap = az;
      const road = at(loop, u).p;
      if (p < 0.3) spread = false;
      else if (!spread) {
        spread = true;
        pals.forEach((q, i) => (q.d = i % 2 ? -1 : 1));
        settle(road, azMap, narrow);
      }
      const b = k.back * (1 + narrow * (p < 0.3 ? 0.28 : 0.1)),
        base = at(
          loop,
          (S - Math.min(b, 95)) / LEN,
          LANE + (p < 0.3 ? mix(-1.5, -0.4, p / 0.3) : -0.4) * (1 - narrow * 0.7),
        ).p;
      if (b > 95) base.addScaledVector(at(loop, (s - 95) / LEN).t, -(b - 95));
      tgt.copy(epa.position).addScaledVector(fwd, k.ahead).setY(k.ty);
      const top = k.up * (1 + tight * 0.5 * m) * mix(1, (H / q0.h) * 1.2, held);
      mt.copy(road).multiplyScalar(tight * 0.7);
      mp.set(-Math.sin(azMap) * k.back, 0, -Math.cos(azMap) * k.back).add(mt);
      cam.position.lerpVectors(base, mp, m).setY(top);
      tgt.lerp(mt, m);
      let high = top;
      if (d > 0) {
        stand.copy(seat);
        seen.copy(view);
        if (narrow) {
          stand.lerp(station.localToWorld(far.set(-3, 2.3, -20.5)), narrow);
          seen.lerp(station.localToWorld(far.set(0.6, 1.8, -4)), narrow);
        }
        high = Math.exp(mix(Math.log(top), Math.log(stand.y), d));
        const w = (high - stand.y) / (top - stand.y),
          o = far.copy(stand).sub(seen),
          R1 = Math.hypot(o.x, o.z),
          R0 = Math.hypot(cam.position.x - tgt.x, cam.position.z - tgt.z),
          a0 = Math.atan2(cam.position.x - tgt.x, cam.position.z - tgt.z),
          a1 = Math.atan2(o.x, o.z),
          da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)),
          R = Math.exp(mix(Math.log(R0), Math.log(R1), d)),
          a = a0 + da * ease(d);
        tgt.lerpVectors(seen, tgt, w);
        cam.position.set(tgt.x + Math.sin(a) * R, high, tgt.z + Math.cos(a) * R);
      }
      if (push > 0 && there) {
        cam.position.lerp(
          station.localToWorld(far.set(mix(-2.6, -1.4, narrow), 1.5, mix(-17.2, -18.6, narrow))),
          push,
        );
        tgt.lerp(station.localToWorld(far.set(0.4, 1.05, -7)), push);
      }
      cam.lookAt(tgt);
      const low = 1 - clamp((p - 0.05) / 0.3);
      cam.setViewOffset(
        W,
        H,
        -W * (0.15 * low + 0.1 * ground2 * (1 - push)) * (1 - narrow),
        mix(
          -H * mix(0.13, 0.19, narrow) * low +
            H * 0.045 * m * (1 - d) -
            H * mix(0.1, 0.06, narrow) * ground2 * (1 - push),
          H / 2 - (q0.y + q0.h / 2),
          held,
        ),
        W,
        H,
      );
      cam.updateMatrixWorld();
      sky.position.set(cam.position.x, 0, cam.position.z);
      sky.material.uniforms.sun.value.set(
        Math.sin(mix(azMap + 0.35, duskAz, d)),
        0,
        Math.cos(mix(azMap + 0.35, duskAz, d)),
      );
      scene.fog.density = mix(0.0125, 0.00025, Math.pow(clamp(high / 330), 0.45));
      mist.forEach((k) => (k.visible = high < 30));
      cam.near = high > 30 ? high * 0.12 : 0.1;
      cam.updateProjectionMatrix();
      caps.visible = high > 70;
      const night = m * (1 - ease(clamp((d - 0.25) / 0.6))),
        lift = clamp((p - 0.34) / 0.32) * (1 - clamp((d - 0.2) / 0.45));
      hemi.intensity = mix(1.3, 5.2, night) * (0.12 + 0.88 * dusk);
      moon.intensity = mix(0.7, 3.4, night) * (0.12 + 0.88 * dusk);
      lines.forEach((l, i) => {
        l.visible = lift > 0;
        l.material.opacity = lift * (i ? 0.8 : 0.95);
      });
      const fq = at(loop, (S - 13) / LEN, LANE).p;
      chase.position.copy(fq).setY(1.0);
      chase.target.position.copy(epa.position).setY(0.8);
      own.position.copy(epa.position).addScaledVector(fwd, 2.5).setY(0.85);
      own.target.position.copy(at(loop, (S + 26) / LEN, LANE).p).setY(0.1);
      if (there) {
        chase.position.copy(station.localToWorld(far.set(0.6, 4.35, -2.6)));
        chase.target.position.copy(station.localToWorld(far.set(0.6, 0, -3.4)));
        chase.angle = 1.18;
        chase.intensity = 85 * roofs;
        chase.penumbra = 0.9;
        own.target.position.copy(epa.position).addScaledVector(fwd, 22).setY(0.1);
        own.intensity = mix(900, 130, roll) * mine;
      } else {
        chase.angle = 0.36;
        chase.intensity = 150;
        chase.penumbra = 0.75;
        own.intensity = 900;
      }
      station.userData.halo.material.opacity = 0.4 * (1 - ground2) * roofs;
      wet.visible = d > 0.75;
      wet.material.uniforms.on.value = clamp((d - 0.75) / 0.2);
      if (there)
        smoke.forEach((e, i) => {
          const t = calm.matches ? 0.1 * i : (time * 0.16 + i / 9) % 1;
          e.position.set(
            Math.sin(i * 2.1 + time * 0.4) * 0.12 * t + t * 0.7,
            0.9 + t * 2.6,
            t * 0.35,
          );
          e.scale.setScalar(0.2 + t * 1.7);
          e.material.opacity = 0.16 * dusk * (1 - t) * Math.min(1, t * 7);
        });
      beamMat.uniforms.k.value = 0.1 * (1 - lift * 0.6) * (there ? 0.35 * mine : 1);
      exhaust.forEach((e, i) => {
        const t = calm.matches ? 0.1 * i : (time * 0.55 + i / 7) % 1;
        e.position.set(
          0.64 + t * 0.35 + Math.sin(i * 3 + time) * 0.05 * t,
          0.32 + t * 0.42,
          -2.45 - t * 1.7,
        );
        e.scale.setScalar(0.12 + t * 1.1);
        e.material.opacity = 0.13 * mine * (1 - t) * Math.min(1, t * 8);
      });
      const f = there ? 0 : ease(clamp((p - 0.38) / 0.34)),
        fade = there ? 1 : 1 - clamp((dive - 0.02) / 0.2);
      mount.getWorldPosition(va);
      mount.getWorldQuaternion(qa);
      signGroup.position.copy(va);
      signGroup.position.y += f * 6;
      const dist = cam.position.distanceTo(signGroup.position);
      signGroup.scale.setScalar(
        mix(
          0.38,
          Math.max(
            0.38,
            (dist *
              2 *
              Math.tan((cam.fov * Math.PI) / 360) *
              mix(W < 600 ? 76 : 104, q0.w < 270 ? 50 : 62, held)) /
              H,
          ),
          f,
        ),
      );
      signGroup.quaternion.copy(qa).slerp(cam.quaternion, f);
      ghost = mix(
        ghost,
        film.classList.contains('hidden-me') ? 1 : 0,
        calm.matches ? 1 : 1 - Math.exp(-dt * 9),
      );
      const { face, back } = signGroup.userData;
      face.material.emissiveIntensity = mix(0.5, 0.8, f);
      face.material.opacity = mix(1, 0.28, ghost * f) * fade;
      face.material.alphaTest = ghost * f > 0.02 || fade < 1 ? 0.01 : 0.5;
      back.visible = f < 0.5;
      face.material.depthTest = f < 0.3;
      face.renderOrder = 9;
      let dark = '#0b0f18',
        shade = 0;
      if (fin) {
        const [x0, y0] = project(va),
          z0 = (0.38 * H) / (2 * cam.position.distanceTo(va) * Math.tan((cam.fov * Math.PI) / 360));
        let x = x0,
          y = y0,
          z = z0;
        if (glide > 0) {
          const a = logo.getBoundingClientRect(),
            c = canvas.getBoundingClientRect();
          x = mix(x0, a.left - c.left + (a.width * 1917) / 2420, glide);
          y = mix(y0, a.top - c.top + a.height / 2, glide) - Math.sin(glide * Math.PI) * H * 0.07;
          z = Math.exp(mix(Math.log(z0), Math.log(a.height / 0.8314), glide));
          pr.set((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5)
            .unproject(cam)
            .sub(cam.position);
          cam.getWorldDirection(mp);
          pr.multiplyScalar(10 / pr.dot(mp));
          signGroup.position.copy(cam.position).add(pr);
          signGroup.scale.setScalar((z * 20 * Math.tan((cam.fov * Math.PI) / 360)) / H);
          signGroup.quaternion.copy(qa).slerp(cam.quaternion, glide);
          back.visible = false;
          face.material.depthTest = false;
        }
        face.material.opacity = 1 - clamp((out - 0.79) / 0.06);
        face.material.alphaTest = face.material.opacity < 1 ? 0.01 : 0.5;
        face.material.emissiveIntensity = mix(0.5, 1.1, clamp((out - 0.3) / 0.2));
        const hush = ease(clamp((out - 0.36) / 0.17));
        shade = hush;
        if (hush > 0) {
          const R = Math.max(40, z * 1.1) * mix(7, 1, hush);
          dark = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px,#0b0f1800 ${(R * 0.62).toFixed(1)}px,#0b0f18 ${(R * 1.5).toFixed(1)}px)`;
        }
      }
      if (!calm.matches) finale(out, out > 0, dark, shade);
      const alone = fin && glide > 0,
        hid = [];
      if (alone)
        for (const o of scene.children)
          if (o !== signGroup && o.visible) {
            hid.push(o);
            o.visible = false;
          }
      const show = clamp((p - 0.68) / 0.12) * (1 - clamp((dive - 0.42) / 0.14));
      pinEls.forEach(
        (e, i) =>
          (e.style.opacity =
            i === 4
              ? 1
              : (i > 1 && i < 4 && q0.w < 270 ? 0 : 1) * (1 - clamp((dive - 0.02) / 0.16))),
      );
      pinsBox.style.opacity = show;
      const edge = held > 0 ? q0.x + q0.w - 20 - pinEls[4].offsetWidth : 1e9;
      if (show > 0) {
        [signGroup.position, ...pals.map((q) => q.g.position), station.position].forEach((v, i) => {
          let [x, y] = project(v);
          const el = pinEls[i];
          if (i === 4) x = mix(x, Math.min(x, edge - 12), held);
          el.style.transform = `translate(${x.toFixed(1)}px,${(y + (i ? 0 : mix(W < 600 ? 46 : 62, q0.w < 270 ? 31 : 39, held))).toFixed(1)}px) translate(${i > 3 ? '12px,-85' : i ? '-50%,-50' : '-50%,0'}%)`;
        });
      }
      gl.render(scene, cam);
      hid.forEach((o) => (o.visible = true));
    };
    let slow = 0,
      frames = 0;
    const tick = (now) => {
      if (!live()) return;
      requestAnimationFrame(tick);
      if (document.hidden || film.getBoundingClientRect().bottom < 0) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      draw(now, dt);
      if (++frames > 20) {
        slow = mix(slow, dt, 0.05);
        if (slow > 0.027 && ratio > 0.8) {
          ratio = Math.max(0.8, ratio * 0.82);
          slow = 0.016;
          frames = -30;
          size();
        }
      }
    };
    addEventListener('resize', size);
    size();
    ps = target();
    ds = goal();
    rs = rollGoal();
    out = calm.matches ? 0 : outGoal();
    gl.setClearColor('#0b0f18');
    wet.visible = caps.visible = true;
    {
      const maps = new Set(),
        culled = [];
      scene.traverse((o) => {
        if (o.frustumCulled) {
          culled.push(o);
          o.frustumCulled = false;
        }
        for (const m of [o.material].flat())
          if (m)
            for (const k of ['map', 'emissiveMap', 'roughnessMap', 'normalMap', 'alphaMap'])
              if (m[k]) maps.add(m[k]);
      });
      let i = 0;
      for (const t of maps) {
        gl.initTexture(t);
        if (++i % 4 === 0) {
          await breath();
          loaded('build', 0.72 + (0.14 * i) / maps.size);
        }
      }
      await gl.compileAsync(scene, cam);
      loaded('build', 0.9);
      await breath();
      draw(performance.now(), 0);
      await breath();
      culled.forEach((o) => (o.frustumCulled = true));
    }
    size();
    draw(performance.now(), 0);
    await new Promise(requestAnimationFrame);
    draw(performance.now(), 0);
    loaded('build', 1);
    await new Promise((ok) => setTimeout(ok, 320));
    stop();
    if (gl.getContext().isContextLost()) throw Error('WebGL context lost');
    film.classList.add('live');
    if (!intro.classList.contains('fade')) {
      if (calm.matches || scrollY > 40) leave();
      else {
        await new Promise((ok) => setTimeout(ok, 250));
        mount.getWorldPosition(va);
        const [x, y] = project(va),
          z = (0.38 * H) / (2 * cam.position.distanceTo(va) * Math.tan((cam.fov * Math.PI) / 360)),
          L = lamp.getBoundingClientRect(),
          set = (k, v) => intro.style.setProperty(k, v);
        set('--x', x + 'px');
        set('--y', y + 'px');
        set('--dx', x - L.left - L.width / 2 + 'px');
        set('--dy', y - L.top - L.height / 2 + 'px');
        set('--k', (z * 0.8314) / L.height);
        intro.classList.add('go');
        setTimeout(() => intro.classList.add('gone'), 2000);
      }
    }
    last = since = performance.now();
    requestAnimationFrame(tick);
  }
  await run((await loadCars()).scene);
}
