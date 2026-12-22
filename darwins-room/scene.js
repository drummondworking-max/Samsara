/* Darwin's Room: the living picture. Everything is drawn small into three canvases (colour, normals, glow),
   then one shader lights every pixel: sun, moon, bounce, fog, light shafts, water, night glow. */
(() => {
const { creature, insect, plant, wildLook, bodyScale, heading, canvas, hex, mixc, mix, clamp, hash, vnoise, fbm, rng } = ART;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, KEY = '#ff00ff';
const v3 = h => hex(h).map(x => x / 255);

/* sky + light, by phase: [zenith, middle, horizon, sun, ambient] */
const SKY = {
  forest: [['#3d4f8f', '#d98aa0', '#ffd9a0', '#ffc890', '#7c78b0'], ['#2f7fd0', '#6fc0ea', '#d4f2e4', '#fff2cc', '#7f9cc0'], ['#3a2a6e', '#c8507a', '#ffae5c', '#ff9a58', '#76589a'], ['#080c2c', '#152554', '#2e5478', '#8fb4f0', '#3a4684']],
  desert: [['#4a4a9a', '#f09090', '#ffe0a8', '#ffc48a', '#9078a8'], ['#1f74c8', '#68bce6', '#ffeec4', '#fff0c4', '#a898a8'], ['#4a1f66', '#e0506a', '#ffb648', '#ff8a4a', '#8a5088'], ['#0a0a30', '#2a1f5c', '#6a4078', '#a4b0f8', '#443e80']],
  beach: [['#4468b0', '#f0a0b4', '#ffe4b8', '#ffd0a0', '#8088bc'], ['#1486dc', '#58c8f0', '#d8fbf4', '#fff6d6', '#88a8cc'], ['#402a80', '#f0608a', '#ffc060', '#ffa060', '#805ca4'], ['#060e34', '#10326a', '#2a7090', '#98c4f8', '#344c8c']],
  mountain: [['#3a4c98', '#b48cc8', '#ffd0c0', '#ffc0a8', '#7c84c0'], ['#2464bc', '#74b0e8', '#e4f2ff', '#fff4e0', '#8ca4d4'], ['#30246c', '#a4508c', '#ff9c78', '#ff9470', '#6c5ca4'], ['#050a2a', '#142a5e', '#3a5c94', '#a8c8ff', '#3c4c90']],
};
const GROUND = {
  forest: { a: '#5f9a48', b: '#3a7446', c: '#8a6a48', d: '#9cc460' }, desert: { a: '#eab46c', b: '#d08a50', c: '#b86a48', d: '#f8d898' },
  beach: { a: '#f0d49c', b: '#dcb47c', c: '#b89070', d: '#fbeac0' }, mountain: { a: '#dfe8f6', b: '#aebede', c: '#6a7088', d: '#ffffff' },
};

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform sampler2D uA,uN,uG,uO;uniform vec2 uR;uniform float uT,uHz,uNight,uFog,uHeat,uStorm,uRay,uShake,uFlash;
uniform vec3 uZen,uMid,uHor,uSun,uAmb,uDir;uniform vec2 uSP,uMP,uSea;uniform vec3 uL[12];uniform vec3 uLC[12];uniform vec4 uTint;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.)*.3+vn(p*4.3+7.)*.15;}
float bay(vec2 p){vec2 q=mod(floor(p),4.);float x=q.x,y=q.y;float a=mod(x,2.),b=mod(y,2.),c=floor(x/2.),d=floor(y/2.);float m=mod(a+b,2.)*2.+b;float n=mod(c+d,2.)*2.+d;return (m*4.+n)/16.;}
vec3 sky(vec2 p){float h=clamp(p.y/uHz,0.,1.);float b=(bay(p)-.5)*.07;h=floor((h+b)*18.+.5)/18.;
 vec3 c=h<.55?mix(uZen,uMid,h/.55):mix(uMid,uHor,(h-.55)/.45);
 float st=h21(floor(p)+.5);if(st>.9935)c+=uNight*(1.-h)*(.45+.55*sin(uT*2.+st*4000.))*vec3(.9,.95,1.);
 float mw=fb(vec2(p.x*.03+p.y*.02,p.y*.05));c+=uNight*(1.-h)*max(0.,mw-.52)*vec3(.5,.45,.8)*.8;
 float ds=distance(p,uSP),dm=distance(p,uMP);
 c+=uSun*(1.-uNight)*(exp(-ds*.035)*.5+exp(-ds*.11)*.35);if(ds<8.5)c=mix(c,vec3(1.,.97,.86),1.-uNight*.9);
 c+=vec3(.35,.45,.75)*uNight*exp(-dm*.05)*.55;if(dm<8.&&distance(p,uMP+vec2(4.,-2.5))>7.)c=mix(c,vec3(.95,.96,1.),smoothstep(0.,.4,uNight));
 float cl=fb(vec2(p.x*.017+uT*.02,p.y*.06+2.))+uStorm*.24;float e=cl+(bay(p)-.5)*.05;
 if(e>.56&&p.y<uHz){float l=fb(vec2(p.x*.017+uT*.02+uDir.x*.12,p.y*.06+2.+uDir.y*.16))+uStorm*.24;float k=clamp((cl-l)*5.+.5,0.,1.);k=floor(k*3.+.5)/3.;
  vec3 cc=mix(mix(uAmb,uMid,.45),mix(uSun,vec3(1.),.35)*(1.-uNight*.6),k);c=mix(c,cc,(e>.61?.88:.5)*(1.-uStorm*.1)*smoothstep(1.02,.7,h));}
 return c;}
void main(){vec2 p=floor(vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y));p.x+=uShake;
 if(uHeat>0.&&p.y>uHz*.7)p.x+=floor(sin(p.y*.5+uT*5.)*uHeat*(1.-abs(p.y-uHz)/uR.y*2.2)+.5);
 vec2 uv=(p+.5)/uR;vec4 a=texture2D(uA,uv);vec3 nn=texture2D(uN,uv).rgb;vec3 c;float dep=1.;
 bool water=a.r>.45&&a.g<.035&&a.b>.5&&abs(a.r-a.b)<.12;
 if(a.a<.5)c=sky(p);
 else if(water){float y=p.y,t=clamp((y-uSea.x)/max(1.,uSea.y-uSea.x),0.,1.);float w=sin(y*1.7/(.35+t*1.3)-uT*1.6+fb(vec2(p.x*.05,y*.2-uT*.3))*7.);
  vec2 r=vec2(p.x+w*(1.+t*3.),uSea.x-(y-uSea.x)*1.5-1.);c=sky(vec2(r.x,max(1.,r.y)));
  vec3 deep=mix(uZen,vec3(.05,.45,.55),.45)*(.35+.65*(1.-uNight));vec3 shal=mix(uMid,vec3(.35,.95,.85),.55)*(.3+.7*(1.-uNight));
  c=mix(c,mix(deep,shal,t*t),.45+.25*t);c+=(w>.72?.09:0.)*(uMid+.3);
  float gx=abs(p.x-mix(uSP.x,uMP.x,uNight));if(w>.35&&gx<4.+t*16.+h21(vec2(floor(p.x*.5),y))*8.)c+=mix(uSun,vec3(.7,.8,1.),uNight)*.5*h21(vec2(floor(p.x*.5),y+floor(uT*5.)));
  dep=.5;}
 else{vec3 n=vec3(nn.xy*2.-1.004,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));dep=nn.b;
  float b=bay(p);float l=max(0.,dot(n,uDir));float cs=p.y>uHz?smoothstep(.42,.58,fb(vec2(p.x*.012+uT*.03,p.y*.03)))*.3:0.;l*=1.-cs;
  bool spr=dep<.17;l=spr?.72:floor(l*5.+b*.75+.1)/5.;vec3 amb=uAmb*(.78-.3*n.y);
  vec3 li=amb*(1.-.12*uNight)+uSun*l*(1.08-.5*uNight-uStorm*.35);
  float rim=pow(1.-n.z,2.)*max(0.,n.x*uDir.x+.35-n.y*.5);li+=uSun*rim*.4*(1.-uNight*.4);
  for(int i=0;i<12;i++){if(uL[i].z>0.){vec2 d=uL[i].xy-p;float r=length(d)/uL[i].z;if(r<1.){float f=(1.-r)*(1.-r);f=floor(f*6.+b)/6.;li+=uLC[i]*f*(.6+.6*max(0.,dot(n,normalize(vec3(d,uL[i].z*.35)))));}}}
  c=a.rgb*li;
  float fg=clamp(dep*dep*1.25*uFog,0.,.93);vec3 fc=mix(uHor,uMid,.25)*(1.-uNight*.25);c=mix(c,fc,fg);}
 if(uRay>0.){vec2 d=(uSP-p)/16.;float s=0.;vec2 q=p+d*bay(p);for(int i=0;i<16;i++){q+=d;if(q.x<0.||q.x>uR.x||q.y<0.)break;s+=texture2D(uA,(floor(q)+.5)/uR).a<.5?1.:0.;}
  s/=16.;float f=exp(-distance(p,uSP)/(uR.y*.42));c+=uSun*uRay*floor(s*f*8.+bay(p))/8.*(a.a<.5?.12:.5);}
 vec4 ov=texture2D(uO,uv);if(ov.a>.01)c=mix(c,ov.rgb/ov.a*(uAmb*.62+uSun*(.42-.22*uNight)),ov.a);
 vec3 g=texture2D(uG,uv).rgb;vec3 bl=vec3(0.);for(int i=0;i<8;i++){float an=float(i)*.785;vec2 o=vec2(cos(an),sin(an));bl+=texture2D(uG,uv+o*2./uR).rgb+texture2D(uG,uv+o*4.5/uR).rgb*.6;}
 float gk=.3+.7*uNight;c+=g*(.25+.75*uNight)+bl*.085*gk;
 c=mix(c,uTint.rgb*(.4+dot(c,vec3(.33))),uTint.a);
 vec2 vq=uv-.5;c*=1.-dot(vq,vq)*.42;float lm=dot(c,vec3(.3,.55,.15));c=mix(vec3(lm),c,1.14);c+=uFlash;
 c=floor(c*30.+bay(p)*.9)/30.;gl_FragColor=vec4(c,1.);}`;

class Scene {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    this.t = 0; this.tod = 0; this.todTo = 0; this.agents = []; this.plants = []; this.bits = []; this.floaters = []; this.cache = new Map(); this.shake = 0; this.jobs = []; this.flash = 0; this.wx = null; this.wxK = 0; this.W = 0;
    this.onFloat = () => {}; this.onSound = () => {}; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (gl) this.initGL(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => this.initGL());
  }
  initGL() {
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); return o; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.u = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(P, k) });
    this.tex = ['uA', 'uN', 'uG', 'uO'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.uniform1i(this.u[n], i); return t; });
  }
  /* pick a whole-number pixel size so art pixels stay square */
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(4, devicePixelRatio || 1), dw = Math.round(r.width * dpr), dh = Math.round(r.height * dpr); if (!dw || !dh) return;
    const k = Math.max(1, Math.round(Math.max(dh / 270, Math.min(dw / 196, dh / 190)))), W = Math.ceil(dw / k), H = Math.ceil(dh / k);
    this.css = k / dpr; this.cv.width = W; this.cv.height = H; this.cv.style.setProperty('--px', this.css + 'px');
    if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.hz = Math.round(H * .42); this.v = H / 300;
    const mk = () => { const c = canvas(W, H), g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
    [this.ca, this.a] = mk(); [this.cn, this.n] = mk(); [this.cg, this.g] = mk(); [this.co, this.o] = mk(); if (this.biome) this.build();
  }
  setup(biome, S) { this.biome = biome; this.agents = []; this.plants = []; this.bits = []; this.jobs = []; this.cache.clear(); if (this.W) this.build(); if (S) { this.tod = this.todTo = S.turn; this.sync(S, true); } }

  /* ---------- static layers ---------- */
  layer(f) { const w = this.W + 40, a = canvas(w, this.H), n = canvas(w, this.H), A = a.getContext('2d'), N = n.getContext('2d'); f(A, N, w); return { a, n }; }
  stamp(A, N, s, x, y, flip) { const q = s.face(flip); x = Math.round(x - q.ox); y = Math.round(y - q.oy); A.drawImage(q.a, x, y); N.drawImage(q.n, x, y); }
  /* a rock or hill mass, shaded from its own relief */
  ridge(A, N, w, { y, amp, f, seed, col, hi, depth, snow, mesa, rough = 1, to }) {
    const H = this.H, end = to || this.hz + 14, iA = A.getImageData(0, 0, w, H), iN = N.getImageData(0, 0, w, H), c1 = hex(col), c2 = hex(hi), top = [];
    for (let x = 0; x < w; x++) { let v = fbm(x * f + seed, seed * 3.1); if (mesa) v = clamp((v - .47) * 9, 0, 1) * .75 + fbm(x * f * 3 + seed, 9) * .25; else if (snow) v = v * .75 + (1 - Math.abs(vnoise(x * f * 2.6 + seed, 4) * 2 - 1)) * .35; top[x] = y - amp * this.v * (v - .3); }
    const rel = (x, yy) => fbm(x * .07 * rough + seed, yy * .05 * rough) * 14 + vnoise(x * .25 + yy * .12, yy * .1 + seed) * 3 - Math.abs(yy - top[clamp(x | 0, 0, w - 1)]) * .1;
    for (let x = 0; x < w; x++) for (let yy = Math.max(0, Math.round(top[x])); yy < Math.min(H, end); yy++) {
      const i = (yy * w + x) * 4, nx = clamp((rel(x - 1, yy) - rel(x + 1, yy)) * .55 + (snow ? (top[Math.max(0, x - 3)] - top[Math.min(w - 1, x + 3)]) * -.08 : 0), -.9, .9), ny = clamp((rel(x, yy - 1) - rel(x, yy + 1)) * .5 - .3, -.9, .5), d = yy - top[x];
      let c = mixc(c1, c2, clamp(rel(x, yy) / 16, 0, 1)); if (mesa && Math.floor((yy + vnoise(x * .1, 3) * 4) / 4) % 3 === 0) c = mixc(c, [110, 40, 60], .28);
      if (snow && d < amp * snow * (.35 + fbm(x * .13, yy * .08) * .9) && nx < .55) c = [240, 246, 255];
      iA.data.set([...c, 255], i); iN.data.set([128 + nx * 127, 128 + ny * 127, depth * 255, 255], i); }
    A.putImageData(iA, 0, 0); N.putImageData(iN, 0, 0);
  }
  build() {
    const { W, H, hz, v: V } = this, b = this.biome, r = rng(b.length * 97 + 5); this.cache.clear(); this.sea = [hz, hz]; const L = this.layers = [];
    const row = (A, N, w, kind, cols, n, y, sc, depth, jit = 6) => { const S = [0, 1, 2].map(i => plant(kind, cols, {}, i + 3, sc * V, depth)); const xs = Array.from({ length: n }, (_, i) => (i + .5 + (r() - .5) * .8) * w / n).sort(() => r() - .5); for (const x of xs) this.stamp(A, N, S[r() * 3 | 0], x, y + r() * jit, r() > .5); };
    const k = W / 250;
    if (b === 'forest') {
      L.push([.15, this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 34, amp: 50, f: .014, seed: 3, col: '#5a7ca0', hi: '#8ab0b8', depth: .86 }))],
        [.3, this.layer((A, N, w) => { this.ridge(A, N, w, { y: hz - 14, amp: 26, f: .02, seed: 8, col: '#3f7a70', hi: '#7ab088', depth: .7 }); row(A, N, w, 'pine', ['#4a4060', '#3f7f74', 0], 15 * k, hz - 4, .52, .68); })],
        [.6, this.layer((A, N, w) => { row(A, N, w, 'tree', ['#5c4658', '#4a9468', '#7ab868'], 7 * k, hz + 2, .74, .48, 4); this.ridge(A, N, w, { y: hz + 1, amp: 8, f: .05, seed: 21, col: '#3f7a4c', hi: '#6aa858', depth: .4, to: hz + 12 }); })]);
    } else if (b === 'desert') {
      L.push([.12, this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 16, amp: 78, f: .012, seed: 12.4, col: '#b06a70', hi: '#e8a078', depth: .84, mesa: 1 }))],
        [.28, this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 2, amp: 64, f: .015, seed: 40.7, col: '#b05848', hi: '#f09a60', depth: .6, mesa: 1 }))],
        [.55, this.layer((A, N, w) => { this.ridge(A, N, w, { y: hz + 3, amp: 22, f: .012, seed: 5, col: '#d8925a', hi: '#f8cc84', depth: .42, rough: .5 }); row(A, N, w, 'saguaro', ['#5a4a40', '#4a8a68', '#ff7a90'], 5 * k, hz + 5, .55, .4, 4); })]);
    } else if (b === 'beach') {
      this.sea = [hz - 6, hz + Math.round((H - hz) * .2)];
      L.push([.1, this.layer((A, N, w) => { this.ridge(A, N, w, { y: hz - 6, amp: 52, f: .013, seed: 31.5, col: '#4a7a8c', hi: '#8ab8a0', depth: .82, to: hz - 5 }); A.clearRect(w * .02, 0, w * .4, H); N.clearRect(w * .02, 0, w * .4, H); })]);
      this.waterLine = true;
    } else {
      L.push([.08, this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 24, amp: 120, f: .013, seed: 17, col: '#5a6a98', hi: '#8c9cc4', depth: .8, snow: .75 }))],
        [.22, this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 6, amp: 78, f: .02, seed: 52, col: '#4a5480', hi: '#8088b0', depth: .56, snow: .5 }))],
        [.5, this.layer((A, N, w) => { row(A, N, w, 'pine', ['#54445c', '#2f6a68', '#eef6ff'], 10 * k, hz + 3, .5, .42, 5); this.ridge(A, N, w, { y: hz + 4, amp: 10, f: .04, seed: 9, col: '#a8b8dc', hi: '#f0f6ff', depth: .34, to: hz + 14 }); })]);
    }
    L.push([1, this.layer((A, N, w) => this.ground(A, N, w))]);
    /* framing trees, near the lens */
    const F = { forest: ['tree', ['#6a4a48', '#4f9a50', '#a8cc58'], 1.75], desert: ['saguaro', ['#5a4a40', '#4f9070', '#ff7a90'], 1.6], beach: ['palm', ['#a87a58', '#4ca458', '#c87840'], 1.95], mountain: ['pine', ['#5c4458', '#2f7068', '#f2f8ff'], 1.55] }[b];
    const g = H - hz, near = b === 'beach' ? [.36, .52] : [.16, .34]; // rooted well inside the land, never in the surf
    this.frames = [{ x: .04, y: hz + g * near[0], s: plant(F[0], F[1], {}, 4, F[2] * V, .16) }, { x: .99, y: hz + g * near[1], s: plant(F[0], F[1], {}, 9, F[2] * 1.06 * V, .14) }];
    /* against the lens: see-through, so nothing behind is ever hidden */
    const low = { forest: ['fern', ['#3f8a4a', '#90c860', 0]], desert: ['agave', ['#5a9a90', '#b0e0c8', '#e8b050']], beach: ['fern', ['#4a9a58', '#a8d870', 0]], mountain: ['pinelet', ['#2f6a68', '#68a890', '#f0f8ff']] }[b];
    this.fore = [{ x: -.1, y: H * 1.12, a: .5, s: plant(F[0], F[1], {}, 9, F[2] * (b === 'forest' ? 1.9 : 1.75) * V, .5) }, { x: .97, y: H + 5, a: .62, s: plant(low[0], low[1], {}, 3, 2.7 * V, .5) }, { x: .74, y: H + 9, a: .55, s: plant(low[0], low[1], {}, 5, 1.9 * V, .5) }];
    /* small dressing */
    const D = { forest: [['rock', ['#7a7890', '#a09cb0', '#6aa850'], .5], ['tuft', ['#4c8c44', '#90c860', '#ffe080'], 1]], desert: [['rock', ['#b8705c', '#e8a478', '#d88858'], .5], ['tuft', ['#b88a48', '#e8c070', 0], .9]], beach: [['rock', ['#7a8498', '#a8b0bc', '#60a080'], .45], ['tuft', ['#8aa050', '#c8d070', 0], 1]], mountain: [['rock', ['#687090', '#98a0c0', '#ffffff'], .6], ['tuft', ['#6a8a80', '#a8c8b0', '#c0a8ff'], .9]] }[b];
    this.decor = []; const area = W * (H - hz); for (let i = 0; i < area / 3800; i++) { const q = D[r() < .14 ? 0 : 1], d = r(); this.decor.push({ x: r(), d, s: this.spr('dec' + q[0] + (i % 4) + (d > .5 ? 1 : 0), () => plant(q[0], q[1], {}, i % 4, q[2] * (d > .5 ? 1 : .8) * .85, .12)), f: r() > .5 }); }
  }
  ground(A, N, w) {
    const { H, hz } = this, b = this.biome, G = GROUND[b], ca = hex(G.a), cb = hex(G.b), cc = hex(G.c), cd = hex(G.d), iA = A.createImageData(w, H), iN = N.createImageData(w, H), shore = this.sea[1];
    const y0 = b === 'beach' ? hz - 6 : hz + 4, rel = (u, v) => b === 'desert' || b === 'beach' ? sin(v * 2.2 + fbm(u * .06, v * .12) * 9) * (b === 'desert' ? 1 : .45) + fbm(u * .2, v * .3) * 1.4 : fbm(u * .22, v * .3) * 3.4 + vnoise(u * .8, v) * .9;
    for (let y = y0; y < H; y++) { const d = (y - hz) / (H - hz), z = 26 / (Math.max(0, d) + .16), sc = .5 + d * .8;
      for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, u = (x - w / 2) / sc + 300, v = z * 2.2;
        const edge = shore + sin(x * .045) * 3 + fbm(x * .04, 5) * 7;
        if (b === 'beach' && y < edge) { const foam = edge - y < 1.6 || (edge - y < 5 && edge - y > 3.6 && vnoise(x * .2, 2) > .45); iA.data.set(foam ? [250, 252, 255, 255] : [255, 0, 255, 255], i); iN.data.set([128, 90, 60, 255], i); continue; }
        const rr = rel(u, v), nx = clamp((rel(u - 1, v) - rel(u + 1, v)) * .4, -.8, .8), ny = clamp((rel(u, v + .35) - rel(u, v - .35)) * .45 - .34, -.9, .6), p = fbm(u * .018 + 4, v * .035), q = vnoise(u * .9, v * 2.4);
        let c = mixc(ca, cb, clamp((p - .32) * 2.4, 0, 1)); c = mixc(c, cd, clamp((fbm(u * .05 + 9, v * .09) - .56) * 3.4, 0, .75));
        if (b === 'forest') { const path = Math.abs(u - 300 - sin(v * .055) * 60 - 20) / 26; if (path < 1 + (q - .5) * .5) c = mixc(c, cc, .75); if (q > .8) c = mixc(c, cd, .5); else if (q < .16) c = mixc(c, [22, 46, 62], .3); }
        if (b === 'desert') { if (rr > 1.3) c = mixc(c, cd, .4); if (p > .62) c = mixc(c, cc, .4); }
        if (b === 'beach') { const wet = clamp(1 - (y - edge) / 13, 0, 1); c = mixc(c, [150, 122, 112], wet * .62); if (hash(x, y) > .996) c = [255, 214, 214]; }
        if (b === 'mountain') { const rk = fbm(u * .045 + 31, v * .08); if (rk > .57) c = mixc(cc, [150, 152, 176], q * .5); else if (rk > .53) c = mixc(c, [122, 150, 130], .6); }
        iA.data.set([...c, 255], i); iN.data.set([128 + nx * 127, 128 + ny * 127, clamp(.42 - d * .7, .18, .42) * 255, 255], i); } }
    A.putImageData(iA, 0, 0); N.putImageData(iN, 0, 0);
  }

  /* ---------- the living ---------- */
  spr(key, make) { let s = this.cache.get(key); if (!s) this.cache.set(key, s = make()); return s; }
  yOf(d) { const g = this.H - this.hz; return this.hz + g * (this.biome === 'beach' ? .3 : .16) + g * (this.biome === 'beach' ? .62 : .76) * d; }
  look(S, s) { return s.kind === 'you' ? { body: S.body, parts: S.parts, at: S.at, c: S.coat, pat: S.pat, show: S.show, armor: s.t.armor, toxin: s.t.toxin } : wildLook(s); }
  ver(S, s) { return s.kind === 'you' ? S.picks || 0 : s.muts.length; }
  /* a few large actors stand for the whole population; the HUD carries the real number */
  /* A few large actors stand in for the whole web: up to three of yours and at most four others, chosen by how much they
     matter to you right now. The HUD and field guide carry the real numbers. */
  cast(S) {
    if (S.show0) return new Map(S.sp.map(s => [s.id, 1])); // title screen: one of each
    const m = new Map(), up = S.sp.filter(s => s.kind !== 'plant' && s.kind !== 'you' && s.pop > .5 && SIM.awake(s, S.turn)), put = (l, n) => l.slice(0, n).forEach(s => m.set(s.id, 1));
    const rank = s => (s.alien || s.invasive ? 9 : 0) + (s.mix ? 3 : 0) + s.pop / s.base + ((S.turn >> 1) + s.id) % 3;
    const by = k => up.filter(s => k.includes(s.kind)).sort((a, b) => rank(b) - rank(a)); put(by(['carn']), 2); put(by(['herb', 'omni']), 1); put(by(['bug', 'para']), 1);
    const you = S.sp[0]; m.set(you.id, you.pop < .5 ? 0 : you.pop < 8 ? 1 : you.pop < 18 ? 2 : 3); return m;
  }
  spawn(s, x, d, o = {}) { const a = { sp: s.id, kind: s.kind, x: x ?? Math.random(), d: d ?? Math.random(), dir: Math.floor(Math.random() * 5), st: 'idle', p: Math.random(), wait: Math.random() * 3, fly: SIM.abil(this.S, s).fly, grow: 1, ...o }; this.agents.push(a); return a; }
  sync(S, fresh) {
    this.S = S; const cast = this.cast(S);
    for (const s of S.sp) {
      if (s.kind === 'plant') {
        const n = s.pop <= .5 ? 0 : clamp(Math.round(s.pop / s.base * 1.7), 1, 3), mine = this.plants.filter(p => p.sp === s.id && !p.die);
        for (let i = mine.length; i < n; i++) { let q = s.id * 31 + i * 7, x, d, tries = 0; do { x = hash(q, 3 + tries); d = hash(q, 11 + tries); tries++; } while (tries < 14 && this.plants.some(p => Math.abs(p.x - x) < .16 && Math.abs(p.d - d) < .16)); this.plants.push({ sp: s.id, i, x: .03 + x * .94, d, k: fresh ? 1 : 0, f: hash(q, 5) > .5, v: i % 3 }); }
        for (let i = n; i < mine.length; i++) mine[i].die = 1;
      } else {
        const mine = this.agents.filter(a => a.sp === s.id && !a.gone), n = cast.get(s.id) || 0;
        for (let i = mine.length; i < n; i++) { if (s.kind === 'you') { const m = mine[0]; this.spawn(s, m ? clamp(m.x + (Math.random() - .5) * .3, .06, .94) : .3 + Math.random() * .4, m ? clamp(m.d + (Math.random() - .5) * .4, .05, .95) : .35 + Math.random() * .5, fresh ? {} : { grow: .45, spark: 1 }); } else if (fresh) this.spawn(s); else { const side = Math.random() > .5; this.spawn(s, side ? 1.12 : -.12, undefined, { st: 'go', tx: .15 + Math.random() * .7, td: Math.random(), spd: .16 }); } }
        for (let i = n; i < mine.length; i++) { const m = mine[mine.length - 1 - (i - n)]; m.gone = 1; m.st = 'go'; m.tx = m.x > .5 ? 1.25 : -.25; m.td = m.d; m.spd = .3; }
      }
    }
  }
  herd() { return this.agents.filter(a => a.kind === 'you' && !a.gone && !a.dead); }
  after(t, f) { this.jobs.push({ t: this.t + t, f }); }
  pos(a) { return [a.x * this.W, this.yOf(a.d)]; }
  float(a, text, cls) { const [x, y] = this.pos(a); this.onFloat(clamp(x, 24, this.W - 24) * this.css, (y - 26) * this.css, text, cls); }
  /* act out one turn's report; returns seconds it needs */
  play(R, S) {
    this.S = S; this.todTo = S.turn; const you = this.herd(), hunters = R.eatenBy.filter(e => e.n >= .12).sort((a, b) => b.n - a.n).slice(0, 2), dur = 2.7;
    const ate = R.ate.slice().sort((a, b) => b.food - a.food).slice(0, 4), tot = ate.reduce((n, x) => n + x.food, 0) || 1;
    you.forEach((a, i) => {
      if (R.action === 'hide' && i % 3) { const p = this.plants[(i * 5) % Math.max(1, this.plants.length)]; if (p) this.go(a, p.x + (i % 2 ? .03 : -.03), Math.max(0, p.d - .02), .3, 'rest'); return; }
      if (R.action === 'roam' && i % 4) { this.go(a, Math.random(), Math.random(), .42, 'idle'); this.after(1.2, () => a.dead || this.go(a, Math.random(), Math.random(), .4, 'idle')); return; }
      if (R.action === 'breed' && i % 2 && you[i - 1]) { this.go(a, you[i - 1].x + .05, you[i - 1].d, .25, 'idle'); return; }
      let q = Math.random() * tot, e = ate[0]; for (const x of ate) { if ((q -= x.food) <= 0) { e = x; break; } } if (!e) return;
      if (e.kind === 'plant') { const c = this.plants.filter(p => p.sp === e.id && !p.die).sort((m, n) => Math.abs(m.x - a.x) + Math.abs(m.d - a.d) - Math.abs(n.x - a.x) - Math.abs(n.d - a.d)); const p = c[i % Math.min(3, c.length || 1)]; if (p) this.go(a, p.x + (a.x < p.x ? -.055 : .055), clamp(p.d + .02, 0, 1), .3, 'eat', () => this.crumbs(p, S)); }
      else { let v = this.agents.filter(b => b.sp === e.id && !b.dead && !b.gone)[0]; if (!v && i === 0) { const sp = S.sp.find(q => q.id === e.id); v = this.spawn(sp, a.x > .5 ? -.08 : 1.08, a.d); } if (v) this.chase(a, v, 1.5 + Math.random() * .5, e.n > .5); }
    });
    if (R.gained > .5) this.after(1.5, () => you[0] && this.float(you[0], `+${Math.round(R.gained)} food`, 'food'));
    let vic = you.slice().sort(() => Math.random() - .5);
    hunters.forEach((h, hi) => { let a = this.agents.find(b => b.sp === h.id && !b.gone && !b.busy); const sp = S.sp.find(s => s.id === h.id); if (!a && sp) a = this.spawn(sp, Math.random() > .5 ? 1.1 : -.1); const n = hi ? 1 : clamp(Math.round(h.n * .35), 1, 2); a && (a.busy = 1); this.after(1.6, () => a && (a.busy = 0));
      for (let j = 0; j < n; j++) { const v = vic.pop(); if (!v || !a) break; const at = .55 + hi * .3 + j * .5; this.after(at - .5, () => this.chase(a, v, .55, h.n >= .45 || j > 0, true)); } if (vic[0] || you[0]) this.after(1.1 + hi * .3, () => { const n = Math.round(h.n); if (n > 0 && a) this.float(a, `−${n}`, 'loss'); }); });
    const other = Math.round(R.hunger + R.exposure); if (other > 0) this.after(1.7, () => { for (let i = 0; i < Math.min(3, other); i++) { const v = vic.pop(); if (v && !v.dead) { v.dead = 1; v.st = 'rest'; this.puff(v, R.exposure > R.hunger ? (R.temp < 0 ? '#d8ecff' : '#ffb070') : '#c8b8a0', 10); } } const v = this.herd()[0]; v && this.float(v, `−${other}`, 'loss'); });
    if (R.born >= .5) this.after(1.9, () => { const v = this.herd()[0]; v && this.float(v, `+${Math.round(R.born)}`, 'born'); });
    for (const e of R.events) if (e.type === 'mut') this.after(2, () => { for (const b of this.agents) if (b.sp === e.id) { this.puff(b, '#c8a0ff', 12, 1); b.hop = 1; } for (const p of this.plants) if (p.sp === e.id) this.puff(p, '#c8a0ff', 5, 1); });
    this.after(2.1, () => { this.wx = S.weather ? S.weather.id : null; this.agents = this.agents.filter(a => !a.dead); this.sync(S); });
    return dur;
  }
  starfall(id) { const x = .5, d = .45; this.falls = { t: 0, x, d }; this.after(.75, () => { this.flash = .7; this.shake = 6; for (const a of this.agents) if (a.sp === id) Object.assign(a, { x, d, dir: 2, st: 'idle', wait: 2.5, cb: null }); for (let i = 0; i < 46; i++) { const q = Math.random() * TAU, r = 30 + Math.random() * 70, X = x * this.W, Y = this.yOf(d); this.bit(X, Y - 3, cos(q) * r, sin(q) * r * .5 - 50, i % 3 ? '#8af0e0' : GROUND[this.biome].c, Y + Math.random() * 10, 1.8, i % 3); } for (const a of this.agents) if (a.sp !== id && !a.fly && !a.gone) { a.st = 'flee'; a.from = { x, d }; a.tl = 1; } }); }
  go(a, x, d, spd, then, cb) { Object.assign(a, { st: 'go', tx: clamp(x, .12, .88), td: clamp(d, 0, 1), spd, then, cb }); }
  chase(a, v, t, kill, big) { Object.assign(a, { st: 'chase', v, tl: t, spd: .6, kill, big }); if (v.st !== 'chase') { v.st = 'flee'; v.from = a; v.tl = t; } }
  crumbs(p, S) { const s = S.sp.find(q => q.id === p.sp); if (!s) return; const [x, y] = this.pos(p); for (let i = 0; i < 7; i++) this.bit(x + (Math.random() - .5) * 10, y - 4 - Math.random() * 8, (Math.random() - .5) * 30, -20 - Math.random() * 25, s.look.c[i % 2], y + 2 + Math.random() * 3, 1.6); }
  puff(a, col, n, glow) { const [x, y] = this.pos(a); for (let i = 0; i < n; i++) { const q = Math.random() * TAU; this.bit(x + cos(q) * 4, y - 7 + sin(q) * 4, cos(q) * 34, sin(q) * 26 - 22, col, y + 2 + Math.random() * 4, glow ? .9 : 2.2, glow); } }
  bit(x, y, vx, vy, c, floor, life, glow) { if (this.bits.length < 420) this.bits.push({ x, y, vx, vy, c, floor, life, glow, g: glow ? 20 : 120 }); }

  update(dt) {
    this.t += dt; for (let i = 0; i < this.jobs.length; i++) if (this.jobs[i].t <= this.t) { const j = this.jobs.splice(i--, 1)[0]; j.f(); }
    if (this.tod < this.todTo) this.tod = Math.min(this.todTo, this.tod + dt * Math.max(.38, (this.todTo - this.tod) * .5));
    this.shake *= Math.exp(-dt * 9); this.flash *= Math.exp(-dt * 7); this.wxK = clamp(this.wxK + (this.wx ? dt : -dt), 0, 1); if (this.wx) this.wxS = this.wx;
    for (const p of this.plants) p.k = clamp(p.k + (p.die ? -dt : dt * 1.3), 0, 1); this.plants = this.plants.filter(p => !p.die || p.k > 0);
    for (const a of this.agents) {
      a.p = (a.p + dt * (a.st === 'chase' || a.st === 'flee' ? 3 : a.st === 'go' ? 1.9 : a.st === 'eat' ? 1.6 : a.fly ? 2.2 : .45)) % 1; if (a.grow < 1) a.grow = Math.min(1, a.grow + dt * .16); if (a.hop) a.hop = Math.max(0, a.hop - dt * 1.6);
      if (a.spark) { a.spark = 0; this.puff(a, '#ffe890', 7, 1); }
      /* eight lanes: run the diagonal first, then straighten up, and face the way you are going */
      const mv = (tx, td, s) => { const G = (this.H - this.hz) * .76, dx = (tx - a.x) * this.W, dy = (td - a.d) * G, l = Math.hypot(dx, dy); if (l < 2) return true;
        const st = Math.min(l, s * dt * 250), ex = Math.abs(dx) > 1.5, ey = Math.abs(dy) > 1.5, ux = ex ? Math.sign(dx) : 0, uy = ey ? Math.sign(dy) : 0, m = ux && uy ? .7071 : 1; if (!ux && !uy) return true;
        a.x += clamp(ux * st * m, -Math.abs(dx), Math.abs(dx)) / this.W; a.d += clamp(uy * st * m, -Math.abs(dy), Math.abs(dy)) / G;
        a.dir = ux > 0 ? (uy > 0 ? 1 : uy < 0 ? 7 : 0) : ux < 0 ? (uy > 0 ? 3 : uy < 0 ? 5 : 4) : uy > 0 ? 2 : 6;
        if (s > .35 && !a.fly && Math.random() < dt * 9) { const [x, y] = this.pos(a); this.bit(x - ux * 6, y - 1, -ux * 14, -14 - Math.random() * 14, GROUND[this.biome][Math.random() > .5 ? 'd' : 'c'], y + 1, .7); } return false; };
      if (a.st === 'go') { if (mv(a.tx, a.td, a.spd)) { a.st = a.then || 'idle'; a.wait = 1 + Math.random() * 3; a.then = null; a.cb && a.cb(); a.cb = null; if (a.gone) a.dead = 1; } }
      else if (a.st === 'chase') { a.tl -= dt; const v = a.v; if (!v || v.dead) a.st = 'idle'; else if (mv(v.x, v.d, a.tl < 0 ? 1.6 : .55) || a.tl < -.5) { a.st = 'eat'; a.wait = 1.1; if (a.kill && !v.dead) { v.dead = 1; this.blood(v); this.onSound(a.kind === 'you' ? 'kill' : 'hurt'); if (a.big) this.shake = 3; } else if (!a.kill) { v.st = 'go'; v.tx = clamp(v.x + (v.x > a.x ? .3 : -.3), .05, .95); v.td = Math.random(); v.spd = .6; } } }
      else if (a.st === 'flee') { a.tl -= dt; const f = a.from; if (a.tl < -.8 || !f) a.st = 'idle'; else mv(clamp(a.x + (a.x > f.x ? .2 : -.2), .09, .91), clamp(a.d + (a.d > f.d ? .1 : -.1), 0, 1), .34); }
      else { a.wait -= dt; if (a.st === 'idle' && !this.S?.show0 && Math.random() < dt * .25) a.dir = [1, 2, 3, 2, 0, 4][Math.random() * 6 | 0]; if (a.wait <= 0) { if (a.st === 'rest' && Math.random() < .5) a.wait = 2; else { const near = a.kind === 'you' || a.kind === 'herb'; this.go(a, a.x + (Math.random() - .5) * (near ? .3 : .6), a.d + (Math.random() - .5) * .5, a.kind === 'bug' ? .1 : .085, Math.random() < .35 && near ? 'eat' : 'idle'); } } }
    }
    /* personal space, so nobody stacks up */
    const G = (this.H - this.hz) * .76; for (let i = 0; i < this.agents.length; i++) for (let j = i + 1; j < this.agents.length; j++) { const a = this.agents[i], b = this.agents[j]; if (this.S?.show0 || a.fly !== b.fly || a.st === 'chase' || b.st === 'chase' || a.gone || b.gone) continue; const dx = (a.x - b.x) * this.W, dy = (a.d - b.d) * G * 1.5, l = Math.hypot(dx, dy) || 1, R = 44; if (l < R) { const f = (R - l) / l * dt * 1.6; a.x = clamp(a.x + dx * f / this.W, .09, .91); b.x = clamp(b.x - dx * f / this.W, .09, .91); a.d = clamp(a.d + dy * f / G, 0, 1); b.d = clamp(b.d - dy * f / G, 0, 1); } }
    this.agents = this.agents.filter(a => !(a.gone && a.dead));
    for (const b of this.bits) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.y > b.floor) { b.y = b.floor; b.vy *= -.25; b.vx *= .5; if (Math.abs(b.vy) < 8) { b.vy = 0; b.vx = 0; b.g = 0; } } } this.bits = this.bits.filter(b => b.life > 0);
    this.ambient(dt);
  }
  blood(v) { const [x, y] = this.pos(v), s = this.S.sp.find(q => q.id === v.sp), c = v.kind === 'you' ? this.S.coat : s?.look.c || ['#ccc', '#fff', '#888']; for (let i = 0; i < 22; i++) { const q = Math.random() * TAU, r = 20 + Math.random() * 50; this.bit(x + cos(q) * 5, y - 6 + sin(q) * 4, cos(q) * r, sin(q) * r * .7 - 30, i % 3 ? c[i % 2 ? 0 : 1] : '#e23a4c', y + Math.random() * 6 - 1, 2.4 + Math.random()); } }
  ambient(dt) {
    const { W, H, hz } = this, w = this.wxK > .1 ? this.wxS : null, A = this.air ||= [], night = this.night || 0, want = this.calm ? 10 : 34, add = (o) => A.length < 190 && A.push({ x: Math.random() * W, y: -2, vx: 0, vy: 0, life: 6, c: '#fff', ...o });
    const n = k => { for (let i = Math.floor(k * dt + Math.random()); i > 0; i--) yield_(); }; let yield_;
    if (w === 'rain' || w === 'tide') { yield_ = () => add({ vx: -30, vy: 230, len: 5, c: '#b8d8ff', life: 2, x: Math.random() * W * 1.2 }); n(110); }
    else if (w === 'blizzard' || w === 'gale' || w === 'frost') { yield_ = () => add({ vx: w === 'frost' ? -12 : -120, vy: w === 'frost' ? 26 : 50, c: '#ffffff', x: Math.random() * W * 1.7, life: 5 }); n(w === 'frost' ? 16 : 80); }
    else if (w === 'sand') { yield_ = () => add({ x: W + 5, y: Math.random() * H, vx: -210, vy: 8, len: -5, c: '#ffd890', life: 2.5 }); n(90); }
    else if (w === 'fire') { yield_ = () => add({ y: H, vy: -40 - Math.random() * 40, vx: 14, c: Math.random() > .5 ? '#ffb040' : '#ff6a30', glow: 1, life: 4 }); n(36); }
    else if (w === 'bloom') { yield_ = () => add({ vy: 18, vx: 12, c: ['#ffc8e0', '#fff0b0', '#ffffff'][Math.random() * 3 | 0], life: 9, sway: 1 }); n(16); }
    else if (w === 'redtide') { yield_ = () => add({ y: hz + Math.random() * (H - hz), vy: -7, c: '#ff7090', glow: 1, life: 3, sway: 1 }); n(9); }
    if (A.length < want) { const b = this.biome; if (b === 'mountain') { yield_ = () => add({ vy: 11, vx: -7, c: '#eef4ff', life: 14, sway: 1 }); n(6); } else if (night > .5 && b !== 'desert') { yield_ = () => add({ y: hz + Math.random() * (H - hz) * .85, c: b === 'beach' ? '#80fff0' : '#d8ff80', glow: 1, fire: 1, life: 6, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 5 }); n(3); } else { yield_ = () => add({ y: Math.random() * H, x: Math.random() * W, vx: b === 'desert' ? -14 : 5, vy: b === 'forest' ? 4 : -2, c: b === 'forest' ? '#fff6b8' : '#fff0d0', life: 6, sway: 1 }); n(4); } }
    for (const p of A) { p.life -= dt; p.x += (p.vx + (p.sway || p.fire ? sin(this.t * 1.7 + p.y * .1) * 7 : 0)) * dt; p.y += (p.vy + (p.fire ? cos(this.t * 2 + p.x * .1) * 5 : 0)) * dt; if (p.y > H + 4 || p.x < -8) p.life = 0; } this.air = A.filter(p => p.life > 0);
  }

  /* ---------- draw ---------- */
  draw() {
    if (!this.W || !this.layers) return; const { a: A, n: N, g: G, W, H, hz, t } = this, S = this.S;
    A.clearRect(0, 0, W, H); N.clearRect(0, 0, W, H); G.fillStyle = '#000'; G.fillRect(0, 0, W, H);
    const cam = this.calm ? 0 : sin(t * .11) * 9, L = this.light();
    for (const [k, l] of this.layers) { if (k === 1 && this.biome === 'beach') { A.fillStyle = KEY; A.fillRect(0, hz - 6, W, 12); N.fillStyle = 'rgb(128,90,60)'; N.fillRect(0, hz - 6, W, 12); } const x = Math.round(-20 - cam * k); A.drawImage(l.a, x, 0); N.drawImage(l.n, x, 0); }
    const list = [], cx = x => Math.round(x * W - cam), lights = [];
    for (const f of this.frames) list.push({ y: f.y, x: cx(f.x), s: f.s.face(f.x > .5), sway: 2 });
    for (const d of this.decor) list.push({ y: this.yOf(d.d * 1.1 - .08), x: cx(d.x), s: d.s.face(d.f), sway: 1, noShadow: 1 });
    if (S) {
      const by = this.byId ||= new Map(); by.clear(); for (const s of S.sp) by.set(s.id, s);
      for (const p of this.plants) { const s = by.get(p.sp); if (!s) continue; const z = p.d > .66 ? 1.08 : p.d > .33 ? .96 : .84, sp = this.spr(`p${s.id}.${p.v}.${z}.${s.muts.length}`, () => plant(s.look.plant, s.look.c, s.t, s.id * 5 + p.v, z, .1)); const y = this.yOf(p.d), x = cx(p.x); list.push({ y, x, s: sp.face(p.f), sway: 1, k: p.k }); if (s.look.plant === 'shroom' && p.v < 2) lights.push([x, y - 9, 24, s.look.c[2], .8]); }
      for (const a of this.agents) { if (a.dead) continue; const s = by.get(a.sp); if (!s) continue; const y = this.yOf(a.d), x = cx(a.x), z = a.d > .66 ? 1.08 : a.d > .33 ? .95 : .82, v = this.ver(S, s);
        if (s.look.bug) { const f = Math.floor(a.p * 4), [hd, fl] = heading(a.dir), sp = this.spr(`b${s.id}.${f}.${v}.${hd}`, () => insect({ ...s.look, armor: s.t.armor }, f / 4, 2.1, hd)); list.push({ y, x, s: sp.face(fl), up: a.fly ? 12 + sin(t * 2 + a.x * 30) * 5 : 0 }); if (s.look.bug === 'moth' && L.night > .4 && a.p < 2) lights.push([x, y - 14, 16, s.look.c[1], .35]); continue; }
        if (s.alien) lights.push([x, y - 8, 34, s.look.c[1], .9]);
        const pose = a.st === 'go' || a.st === 'chase' || a.st === 'flee' ? (a.fly && a.st !== 'go' || a.fly && a.kind !== 'you' ? 'air' : 'walk') : a.st === 'eat' ? 'eat' : a.st === 'rest' ? 'rest' : 'idle', fr = pose === 'walk' || pose === 'air' ? 6 : pose === 'eat' ? 4 : 3, f = Math.floor(a.p * fr) % fr;
        const g = a.grow < .62 ? .55 : a.grow < .85 ? .75 : 1, sc = bodyScale(s.t.size) * z * g;
        const [hd, fl] = heading(a.dir), sp = this.spr(`c${s.id}.${pose}${f}.${z}.${g}.${v}.${hd}`, () => creature(this.look(S, s), { a: pose, p: f / fr }, sc, { dir: hd, })); const up = (pose === 'air' ? 14 + sin(t * 3 + a.x * 9) * 2 : 0) + (a.hop ? Math.abs(sin(a.hop * TAU)) * 6 : 0);
        list.push({ y, x, s: { ...sp.face(fl), foot: sp.ground }, up, you: a.kind === 'you' }); }
    }
    if (S && S.cache > 3) { const n = Math.min(3, 1 + S.cache / 18 | 0), sp = this.spr('nuts' + n, () => { const f = new ART.Forge(); for (let i = 0; i < [0, 1, 3, 6][n]; i++) { const X = [0, -5, 5, -2.5, 2.5, 0][i], Y = [0, 0, 0, -4, -4, -8][i]; f.dot(X, Y, 3.2, '#b87838', { z: i }); f.dot(X, Y - 2, 2.6, '#6a4428', { z: i + .5 }); } return ART.cel(f, { scale: 1.3, depth: .1, colors: 4 }); }); list.push({ y: this.yOf(.86), x: cx(.14), s: sp.face(false) }); }
    list.sort((p, q) => p.y - q.y);
    /* shadows first: a skewed silhouette from the sun, plus contact shade */
    const sx = -L.dir[0] * 1.5, sy = clamp(.75 - L.el * .5, .22, .7);
    for (const o of list) if (!o.noShadow) { const s = o.s, foot = s.foot ?? 0, y = Math.round(o.y); A.globalAlpha = .34 * L.shade; A.setTransform(1, 0, sx * sy, sy, o.x - s.ox - sx * sy * (s.oy + foot), y - (s.oy + foot) * sy + (o.up || 0) * .2); A.drawImage(s.s, 0, 0); A.setTransform(1, 0, 0, 1, 0, 0); A.globalAlpha = .26; A.fillStyle = '#100830'; const w = Math.min(26, s.w * (o.sway ? .2 : .3)); A.fillRect(Math.round(o.x - w), y - 1, Math.round(w * 2), 2); A.fillRect(Math.round(o.x - w * .7), y - 2, Math.round(w * 1.4), 4); if (o.you) { const w2 = Math.round(w / 2) * 2 + 4, X = Math.round(o.x / 2) * 2; A.globalAlpha = 1; A.fillStyle = '#ffd25e'; A.fillRect(X - w2, y - 2, 2, 4); A.fillRect(X + w2 - 2, y - 2, 2, 4); A.fillRect(X - w2 + 2, y + 2, 4, 2); A.fillRect(X + w2 - 6, y + 2, 4, 2); A.fillRect(X - w2 + 6, y + 4, w2 * 2 - 12, 2); } } A.globalAlpha = 1;
    for (const o of list) { const s = o.s, E2 = s.u === 2 ? 2 : 1, x = Math.round((o.x - s.ox) / E2) * E2, y = Math.round((o.y - (o.up || 0) - (s.foot ?? 0) - s.oy) / E2) * E2;
      if (o.k !== undefined && o.k < 1) { const h = Math.round(s.oy * o.k); A.drawImage(s.a, 0, s.oy - h, s.w, h, x, y + s.oy - h, s.w, h); N.drawImage(s.n, 0, s.oy - h, s.w, h, x, y + s.oy - h, s.w, h); continue; }
      if (o.sway && !this.calm) { const wind = sin(t * 1.3 + o.x * .04) * (this.wx === 'gale' || this.wx === 'sand' || this.wx === 'blizzard' ? 2.4 : 1), b = o.sway > 1 ? 5 : 3; for (let i = 0; i < b; i++) { const y0 = Math.floor(s.h * i / b), h = Math.floor(s.h * (i + 1) / b) - y0, dx = Math.round(wind * (1 - i / (b - 1)) * (o.sway > 1 ? 1.4 : 1)); A.drawImage(s.a, 0, y0, s.w, h, x + dx, y + y0, s.w, h); N.drawImage(s.n, 0, y0, s.w, h, x + dx, y + y0, s.w, h); if (s.g) { G.globalCompositeOperation = 'lighten'; G.drawImage(s.g, 0, y0, s.w, h, x + dx, y + y0, s.w, h); G.globalCompositeOperation = 'source-over'; } } continue; }
      A.drawImage(s.a, x, y); N.drawImage(s.n, x, y); G.drawImage(s.g || s.s, x, y); if (!s.g) { /* silhouettes keep far glow from bleeding through */ } }
    if (this.falls) { const F = this.falls; if ((F.t += .016 * (this.rate || 1)) > .75) this.falls = null; else { const k = F.t / .75, X = F.x * W + (1 - k) * W * .5, Y = this.yOf(F.d) * k; G.fillStyle = '#8af0e0'; for (let i = 0; i < 14; i++) G.fillRect(Math.round(X + i * 2.6), Math.round(Y - i * 4), i < 4 ? 3 : 2, 3); lights.push([X, Y, 60, '#8af0e0', 1.6]); } }
    const px = (c, g, x, y, w, h) => { c.fillStyle = g; c.fillRect(Math.round(x), Math.round(y), w, h); };
    for (const b of this.bits) { px(b.glow ? G : A, b.c, b.x, b.y, b.glow ? 1 : 2, b.glow ? 1 : 1 + (b.vy ? 1 : 0)); if (!b.glow) px(N, 'rgb(128,70,20)', b.x, b.y, 2, 2); }
    for (const p of this.air || []) { const w = p.len < 0 ? -p.len : 1, h = p.len > 0 ? p.len : 1; if (p.glow) { const on = p.fire ? sin(t * 3 + p.life * 5) > -.3 : 1; if (on) { px(G, p.c, p.x, p.y, 1, 1); if (p.fire && lights.length < 10) lights.push([p.x, p.y, 15, p.c, .7]); } } else { A.globalAlpha = p.len ? .55 : .9; px(A, p.c, p.x, p.y, w, h); A.globalAlpha = 1; px(N, 'rgb(128,80,10)', p.x, p.y, w, h); } }
    const O = this.o; O.clearRect(0, 0, W, H); for (const f of this.fore) { const s = f.s.face(false); O.globalAlpha = f.a; O.drawImage(s.a, Math.round(f.x * W - cam * 1.6 - s.ox + (this.calm ? 0 : sin(t * .9 + f.x * 5) * 1.5)), Math.round(f.y - s.oy)); }
    this.paint(L, lights);
  }
  light() {
    const b = SKY[this.biome], q = ((this.tod % 4) + 4) % 4, i = Math.floor(q), j = (i + 1) % 4, f = q - i, k = f * f * (3 - 2 * f), P = b[i].map((c, m) => { const a = v3(c), z = v3(b[j][m]); return a.map((x, y) => mix(x, z[y], k)); });
    const night = this.night = i === 2 ? clamp(k * 1.5 - .3, 0, 1) : i === 3 ? clamp(1.1 - k * 1.5, 0, 1) : 0, W = this.W, hz = this.hz;
    const s = ((q + .55) % 4) / 2.9, el = sin(clamp(s, 0, 1) * Math.PI), sun = s <= 1.04 ? [W * (.1 + .8 * s), hz * (1.02 - .82 * el)] : [W * .9, hz + 60], m = (q - 2.35) / 1.75, ml = sin(clamp(m, 0, 1) * Math.PI), moon = m > 0 && m < 1 ? [W * (.14 + .62 * m), hz * (1.05 - .72 * ml)] : [-99, -99];
    const isN = night > .5, sp = isN ? moon : sun, e = isN ? ml : el, dx = (sp[0] / W - .5) * 1.7, dy = -.35 - e * .5, l = 1 / Math.hypot(dx, dy, .62);
    return { P, night, sun, moon, el: e, dir: [dx * l, dy * l, .62 * l], shade: isN ? .55 : 1 };
  }
  paint(L, lights) {
    const gl = this.gl; if (!gl) { const g = this.flat ||= this.cv.getContext('2d'); if (!g) return; const c = g.createLinearGradient(0, 0, 0, this.hz); c.addColorStop(0, `rgb(${L.P[0].map(v => v * 255 | 0)})`); c.addColorStop(1, `rgb(${L.P[2].map(v => v * 255 | 0)})`); g.fillStyle = c; g.fillRect(0, 0, this.W, this.H); g.drawImage(this.ca, 0, 0); return; }
    if (gl.isContextLost()) return; const u = this.u, k = this.wxK, w = this.wxS;
    gl.viewport(0, 0, this.W, this.H); [this.ca, this.cn, this.cg, this.co].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
    gl.uniform2f(u.uR, this.W, this.H); gl.uniform1f(u.uT, this.calm ? 3 : this.t % 1000); gl.uniform1f(u.uHz, this.hz); gl.uniform1f(u.uNight, L.night);
    const dim = { rain: 1, tide: 1, gale: .7, blizzard: 1, sand: .8, fire: .7, frost: .4 }[w] || 0, tint = { rain: [.62, .74, .95, .22], tide: [.5, .7, .9, .25], sand: [1.25, .85, .45, .45], fire: [1.3, .6, .35, .3], blizzard: [.95, 1.02, 1.2, .42], frost: [.8, .95, 1.2, .2], heat: [1.25, .95, .6, .2], drought: [1.2, .95, .65, .22], redtide: [1.2, .55, .65, .2], gale: [.7, .8, 1, .2], bloom: [1.15, .95, 1, .08] }[w] || [1, 1, 1, 0];
    gl.uniform1f(u.uStorm, dim * k); gl.uniform4f(u.uTint, tint[0], tint[1], tint[2], tint[3] * k); gl.uniform1f(u.uFog, 1 + dim * k * .7); gl.uniform1f(u.uHeat, this.calm ? 0 : (w === 'heat' || w === 'drought' || w === 'fire' ? 1.6 * k : this.biome === 'desert' && L.night < .3 ? .55 : 0));
    gl.uniform1f(u.uRay, L.night > .5 ? 0 : (.5 - L.el * .25) * (1 - dim * k * .8)); gl.uniform1f(u.uShake, this.calm ? 0 : Math.round((Math.random() - .5) * this.shake * 2)); gl.uniform1f(u.uFlash, this.flash);
    L.P.forEach((c, i) => gl.uniform3f(u[['uZen', 'uMid', 'uHor', 'uSun', 'uAmb'][i]], ...c)); gl.uniform3f(u.uDir, ...L.dir); gl.uniform2f(u.uSP, ...L.sun); gl.uniform2f(u.uMP, ...L.moon); gl.uniform2f(u.uSea, ...this.sea);
    const pos = new Float32Array(36), col = new Float32Array(36); lights.slice(0, 12).forEach((l, i) => { pos.set([l[0], l[1], l[2]], i * 3); const p = l[4] * (.15 + .95 * L.night); col.set(v3(l[3]).map(v => v * p), i * 3); }); gl.uniform3fv(u['uL[0]'], pos); gl.uniform3fv(u['uLC[0]'], col);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  tick(dt) { this.update(dt); this.draw(); }
  /* which animal or plant is under this point? (css px) */
  hit(x, y) { x /= this.css; y /= this.css; let b = null, m = 20; for (const a of [...this.agents, ...this.plants]) { if (a.dead) continue; const [px, py] = this.pos(a), d = Math.hypot(px - x, (py - (a.fly ? 16 : 7)) - y) + (a.i !== undefined ? 5 : 0); if (d < m) { m = d; b = a.sp; } } return b; }
}
globalThis.SCENE = { Scene, SKY };
})();
