/* Darwin's Room: the living picture. Everything is drawn small into three canvases (colour, normals, glow),
   then one shader lights every pixel: sun, moon, bounce, fog, light shafts, water, night glow. */
(() => {
const { creature, insect, plant, wildLook, bodyScale, heading, POSES, quirkOf, canvas, hex, mixc, mix, clamp, hash, vnoise, fbm, rng } = ART;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, KEY = '#ff00ff';
const v3 = h => hex(h).map(x => x / 255);

/* sky + light, by phase: [zenith, middle, horizon, sun, ambient] */
const SKY = {
  forest: [['#3d4f8f', '#d98aa0', '#ffd9a0', '#ffc890', '#7c78b0'], ['#2f7fd0', '#6fc0ea', '#d4f2e4', '#fff2cc', '#7f9cc0'], ['#3a2a6e', '#c8507a', '#ffae5c', '#ff9a58', '#76589a'], ['#080c2c', '#152554', '#2e5478', '#8fb4f0', '#3a4684']],
  city: [['#4a4a90', '#e08898', '#ffd0a0', '#ffc090', '#8078b0'], ['#3a88c8', '#84c0e0', '#e8ecdc', '#fff0d0', '#8c98bc'], ['#38206c', '#d04880', '#ff9a58', '#ff9060', '#74549c'], ['#0c0a30', '#2a1c5c', '#7a3880', '#a0a0f0', '#463e88']],
  desert: [['#4a4a9a', '#f09090', '#ffe0a8', '#ffc48a', '#9078a8'], ['#1f74c8', '#68bce6', '#ffeec4', '#fff0c4', '#a898a8'], ['#4a1f66', '#e0506a', '#ffb648', '#ff8a4a', '#8a5088'], ['#0a0a30', '#2a1f5c', '#6a4078', '#a4b0f8', '#443e80']],
  beach: [['#4468b0', '#f0a0b4', '#ffe4b8', '#ffd0a0', '#8088bc'], ['#1486dc', '#58c8f0', '#d8fbf4', '#fff6d6', '#88a8cc'], ['#402a80', '#f0608a', '#ffc060', '#ffa060', '#805ca4'], ['#060e34', '#10326a', '#2a7090', '#98c4f8', '#344c8c']],
  mountain: [['#3a4c98', '#b48cc8', '#ffd0c0', '#ffc0a8', '#7c84c0'], ['#2464bc', '#74b0e8', '#e4f2ff', '#fff4e0', '#8ca4d4'], ['#30246c', '#a4508c', '#ff9c78', '#ff9470', '#6c5ca4'], ['#050a2a', '#142a5e', '#3a5c94', '#a8c8ff', '#3c4c90']],
};
const GROUND = {
  forest: { a: '#5f9a48', b: '#3a7446', c: '#8a6a48', d: '#9cc460' }, city: { a: '#8a8698', b: '#646078', c: '#a86a58', d: '#b8b4c0' }, desert: { a: '#eab46c', b: '#d08a50', c: '#b86a48', d: '#f8d898' },
  beach: { a: '#f0d49c', b: '#dcb47c', c: '#b89070', d: '#fbeac0' }, mountain: { a: '#dfe8f6', b: '#aebede', c: '#6a7088', d: '#ffffff' },
};

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform sampler2D uA,uN,uG,uO,uB,uV;uniform vec2 uR;uniform float uT,uHz,uNight,uFog,uHeat,uStorm,uRay,uShake,uFlash,uMood,uGrim,uAur,uBio,uCool,uLn,uLamp,uWet,uStar,uDark,uPeril,uFin;
uniform vec3 uZen,uMid,uHor,uSun,uAmb,uDir;uniform vec2 uSP,uMP,uSea;uniform vec3 uL[12];uniform vec3 uLC[12];uniform vec4 uTint;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uV,(i+f+.5)/64.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.)*.3+vn(p*4.3+7.)*.15;}
float bay(vec2 p){vec2 q=mod(floor(p),4.);float x=q.x,y=q.y;float a=mod(x,2.),b=mod(y,2.),c=floor(x/2.),d=floor(y/2.);float m=mod(a+b,2.)*2.+b;float n=mod(c+d,2.)*2.+d;return (m*4.+n)/16.;}
vec3 sky(vec2 p){float h=clamp(p.y/uHz,0.,1.);float b=(bay(p)-.5)*.07;h=floor((h+b)*18.+.5)/18.;
 vec3 c=h<.55?mix(uZen,uMid,h/.55):mix(uMid,uHor,(h-.55)/.45);
 float st=h21(floor(p)+.5);if(st>.9935-uStar*.012)c+=uNight*(1.-h)*(.45+.55*sin(uT*2.+st*4000.))*vec3(.9,.95,1.);
 if(uNight>.01){float mw=fb(vec2(p.x*.03+p.y*.02,p.y*.05));c+=uNight*(1.-h)*max(0.,mw-.52+uStar*.1)*vec3(.5,.45,.8)*(.8+uStar);}
 float ds=distance(p,uSP),dm=distance(p,uMP);
 c+=uSun*(1.-uNight)*(exp(-ds*.035)*.5+exp(-ds*.11)*.35);if(ds<8.5)c=mix(c,vec3(1.,.97,.86),1.-uNight*.9);
 c+=vec3(.35,.45,.75)*uNight*exp(-dm*.05)*.55;if(dm<8.&&distance(p,uMP+vec2(4.,-2.5))>7.)c=mix(c,vec3(.95,.96,1.),smoothstep(0.,.4,uNight));
 float cl=fb(vec2(p.x*.017+uT*.02,p.y*.06+2.))+uStorm*.24;float e=cl+(bay(p)-.5)*.05;
 if(e>.56&&p.y<uHz){float l=fb(vec2(p.x*.017+uT*.02+uDir.x*.12,p.y*.06+2.+uDir.y*.16))+uStorm*.24;float k=clamp((cl-l)*5.+.5,0.,1.);k=floor(k*3.+.5)/3.;
  vec3 cc=mix(mix(uAmb,uMid,.45),mix(uSun,vec3(1.),.35)*(1.-uNight*.6),k);c=mix(c,cc,(e>.61?.88:.5)*(1.-uStorm*.1)*smoothstep(1.02,.7,h));}
 if(uAur>.01)for(int i=0;i<2;i++){float z=float(i),e=.3+z*.2+.3*(vn(vec2(p.x*.021+uT*.05+z*9.,uT*.06+z*5.))-.5),d=e-h;if(d>0.){float k=exp(-d*(6.-z))*smoothstep(0.,.035,d)*(.3+.9*vn(vec2(p.x*.24+uT*.35*(1.-z*2.),z*7.+uT*.1)))*smoothstep(.05,.5,vn(vec2(p.x*.012-uT*.04,z*3.+uT*.05)));k=floor(k*7.+bay(p))/7.;c+=uAur*k*mix(vec3(.12,.95,.6),vec3(.6,.25,.95),clamp(d*3.2+z*.25,0.,1.))*1.9;}}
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
 
  if(uBio>.01){float q=vn(vec2(p.x*.09+uT*.2,y*.22-uT*.35)),z=vn(vec2(p.x*.5,y*.9+floor(uT*3.)*.37));c+=uBio*vec3(.08,.75,.85)*(smoothstep(.55,.85,q)*t*.55+step(.8,z)*t*.8*q);}
  dep=.5;}
 else{vec3 n=vec3(nn.xy*2.-1.004,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));dep=nn.b;
  float b=bay(p);float l=max(0.,dot(n,uDir));float cs=p.y>uHz?smoothstep(.42,.58,fb(vec2(p.x*.012+uT*.03,p.y*.03)))*.3:0.;l*=1.-cs;
  bool spr=dep<.17;float who=step(dep,.13);l=spr?.72:floor(l*5.+b*.75+.1)/5.;vec3 amb=uAmb*(.78-.3*n.y);
  vec3 li=amb*(1.+.3*uNight)+uSun*l*(1.08-.34*uNight-uStorm*.35);
  float rim=pow(1.-n.z,2.)*max(0.,n.x*uDir.x+.35-n.y*.5);li+=uSun*rim*.4*(1.-uNight*.4);
  for(int i=0;i<12;i++){if(float(i)>=uLn)break;{vec2 d=uL[i].xy-p;float r=length(d)/uL[i].z;if(r<1.){float f=(1.-r)*(1.-r);f=floor(f*6.+b)/6.;li+=uLC[i]*f*(.6+.6*max(0.,dot(n,normalize(vec3(d,uL[i].z*.35)))));}}}
  li=mix(li,vec3(max(li.r,max(li.g,li.b)))*vec3(1.,.97,1.04),who*(.6+.2*uNight));li*=1.+who*uNight*.22;li*=mix(1.,min(1.,1.15/max(li.r,max(li.g,li.b))),who*uNight);c=a.rgb*li;if(!spr)c*=mix(vec3(1.),vec3(.68,.7,1.2),uCool);
  if(uWet>.01&&!spr&&p.y>uHz+8.&&dep<.43){float q=fb(vec2(p.x*.03,p.y*.085)+7.),e=.64-uWet*.22,m=smoothstep(e,e+.05,q)*min(1.,uWet*2.);if(m>.01){float x=p.x+floor((vn(vec2(p.x*.06,p.y*.3-uT*1.4))-.5)*7.+.5),y=max(1.,uHz-(p.y-uHz)*.85);vec2 q2=(vec2(x,y)+.5)/uR;vec4 k=texture2D(uA,q2);vec3 rf=k.a>.5?k.rgb*(uAmb+uSun*.4):sky(vec2(x,y))*1.15+.04;vec3 gl=vec3(0.);for(int i=0;i<6;i++){vec2 z=vec2(q2.x,(uHz-(p.y-uHz)*.5-float(i)*14.)/uR.y);if(z.y>0.)gl+=texture2D(uB,z).rgb;}rf+=(texture2D(uG,q2).rgb*.7+gl*(.55+.5*uNight))*uLamp;c=mix(c,rf,m*.6)+smoothstep(e+.05,e,q)*smoothstep(e-.012,e,q)*uMid*.22*uWet;}}
  float fg=clamp(dep*dep*1.25*uFog,0.,.93);vec3 fc=mix(uHor,uMid,.25)*(1.-uNight*.25);c=mix(c,fc,fg);}
 if(uRay>0.){vec2 d=(uSP-p)/9.;float s=0.;vec2 q=p+d*(bay(p)-.5);for(int i=0;i<9;i++){q+=d;if(q.x<0.||q.x>uR.x||q.y<0.)break;s+=texture2D(uA,(floor(q)+.5)/uR).a<.5?1.:0.;}
  s/=9.;float f=exp(-distance(p,uSP)/(uR.y*.42));c+=uSun*uRay*floor(s*f*8.+bay(p))/8.*(a.a<.5?.12:.5);}
 vec4 ov=texture2D(uO,uv);if(ov.a>.01)c=mix(c,ov.rgb/(ov.a*ov.a)*(uAmb*.62+uSun*(.42-.22*uNight)),ov.a);
 c*=1.-uDark*.86;vec3 g=texture2D(uG,uv).rgb;vec2 bo=vec2(2.,-2.);vec3 bl=(texture2D(uB,uv+bo.xx/uR).rgb+texture2D(uB,uv+bo.xy/uR).rgb+texture2D(uB,uv+bo.yx/uR).rgb+texture2D(uB,uv+bo.yy/uR).rgb)*3.2;
 float gk=.3+.7*uNight;c=max(c,g*(.35+.65*max(max(uNight,uDark),uLamp)))+min(bl*.05*gk,vec3(.2));
 c=mix(c,uTint.rgb*(.4+dot(c,vec3(.33))),uTint.a);
 vec2 vq=uv-.5;c*=1.-dot(vq,vq)*(.42+uGrim*.34+uMood*1.5);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.1,.72,.8),uMood*.42);float lm=dot(c,vec3(.3,.55,.15));c=mix(vec3(lm),c,1.14);float ed=smoothstep(.12,.5,dot(vq,vq)*1.15);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.05,.8,.84),uPeril*.3);c=mix(c,vec3(.62,.03,.12),ed*uPeril*.85);c+=vec3(.34,.2,.03)*uFin*exp(-abs(p.y-uHz)/(uR.y*.17));c+=uFlash*(1.-c*.6);
 c=floor(c*30.+bay(p)*.9)/30.;gl_FragColor=vec4(c,1.);}`;

/* plants ring a clearing, so what the animals do in the middle is never hidden */
const RING = [[.1, .2], [.88, .22], [.36, -.02], [.64, 0], [.04, .66], [.95, .7], [.2, .02], [.8, .02], [.5, -.06]];
/* where a climber can cling in each biome's big tree: x, ground depth, height */
const PERCH = { forest: [.89, .36, 58, 0, 8], city: [.9, .36, 58, 1, 0], desert: [.93, .36, 50, 0, 11], beach: [.9, .54, 62, 0, 9], mountain: [.93, .36, 40, 0, 12] }; // where, how high, lying or clinging, and how far in from the edge the trunk begins
/* two genomes with the same words draw the same body */
const same = G => JSON.stringify(G, (k, v) => /^(hid|lead|last)$/.test(k) ? undefined : v);
/* the sky of levels II and III: top, middle, horizon, sun, shade. Autumn first, then each place its own kind of end */
const AGED = { forest: [['#5a5a86', '#c8946a', '#ffd080', '#ffd8a0', '#5a4a70'], ['#38162c', '#96304a', '#ff7440', '#ff9a78', '#5a2c58']], city: [['#4c5474', '#a89a8c', '#f4cc94', '#ffe0b0', '#544a70'], ['#4a4030', '#94803c', '#e8c050', '#f4d080', '#4a4058']], desert: [['#5a4070', '#d8886a', '#ffc474', '#ffcc90', '#6a3c60'], ['#5a1c2c', '#b4482c', '#ff9438', '#ffa060', '#5c2448']], beach: [['#3c4c84', '#a07eb0', '#ffb890', '#ffd0a8', '#4a4480'], ['#241a4c', '#6c3488', '#f0609c', '#ff9ab8', '#40286c']], mountain: [['#3c4a78', '#7480b0', '#b4b8dc', '#d4d0ec', '#444a78'], ['#161c38', '#38446c', '#7c8cb4', '#a4b0d8', '#30345c']] };
const PILE = [.3, .34], NUT = { forest: ['#b87838', '#6a4428'], city: ['#c89050', '#6a4a40'], desert: ['#b04a40', '#f0c878'], beach: ['#a87048', '#5c3c30'], mountain: ['#a8683c', '#4e3834'] };
/* who gets heard first */
const SAYS = { loss: 5, born: 4, mut: 3, calm: 3, food: 2, alert: 6, skull: 5, ask: 4, heart: 2, sleep: 1, leaf: 1 };
const GLYPH = { ask: ['#e8e0ff', '.##.', '#..#', '...#', '..#.', '....', '..#.'], alert: ['#ffe04a', '.##.', '.##.', '.##.', '.##.', '....', '....', '.##.'], heart: ['#ff7aa8', '.#.#.', '#####', '#####', '.###.', '..#..'], sleep: ['#a8c8ff', '####', '..#.', '.#..', '####'], leaf: ['#a8e070', '...##', '.####', '####.', '.##..', '#....'], skull: ['#f0ecff', '.###.', '#.#.#', '#####', '.#.#.'] };
const GALE = { forest: ['#a8d468', '#e8c060', '#6aa850'], city: ['#e8e0d0', '#c8b088', '#a0b0c8'], desert: ['#f0cc78', '#d89858', '#fff0c0'], beach: ['#ffffff', '#c8f0ff', '#dce08a'], mountain: ['#ffffff', '#d8e8ff', '#a8c0e8'] };
/* what this biome's hoarders carry in the mouth, and what each diet brings a mate */
const LOAD = { forest: 'nut', city: 'nut', desert: 'berry', beach: 'nut', mountain: 'nut' }, GIFT = { carn: 'meat', omni: 'berry', herb: 'leaf' };
const act = (k, T = POSES[k].t) => ({ k, t: 0, T });
class Scene {
  static n = 0;
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    this.layers = []; this.t = 0; this.tod = 0; this.todTo = 0; this.agents = []; this.plants = []; this.bits = []; this.marks = []; this.fl = []; this.fq = []; this.shown = []; this.mood = this.moodTo = this.hold = 0; this.bolt = null; this.zap = 5; this.cache = new Map(); this.shake = 0; this.jobs = []; this.flash = 0; this.wx = null; this.wxK = 0; this.W = 0; this.tier = 0; this.looks = new Map(); this.held = new Set(); this.said = new Set(); this.pile = 0; this.perilTo = this.peril = this.beat = this.finTo = this.fin = 0; this.lit = -9; this.eyes = 0;
    this.onFloat = () => {}; this.onSound = () => {}; this.onVoice = () => {}; this.onEnter = () => {}; this.calm = this.soft = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (gl) this.initGL(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => this.initGL());
  }
  initGL() {
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); return o; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.u = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(P, k) });
    this.tex = ['uA', 'uN', 'uG', 'uO', 'uB', 'uV'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, i > 3 ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, i > 3 ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, i > 4 ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, i > 4 ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.uniform1i(this.u[n], i); return t; });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); // canvases keep their colours multiplied already: undoing that cost a third of every upload
    this.sent = [];
    /* cloud noise comes from one small tile rather than from arithmetic: that arithmetic was a large part of every frame */
    const V = new Uint8Array(64 * 64 * 4), fr = x => x - Math.floor(x); for (let i = 0; i < 4096; i++) { let a = fr((i & 63) * 123.34), b = fr((i >> 6) * 456.21); const d = a * (a + 45.32) + b * (b + 45.32); V[i * 4] = fr((a + d) * (b + d)) * 255; V[i * 4 + 3] = 255; }
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tex[5]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, V);
  }
  /* pick a whole-number pixel size so art pixels stay square. Between two sizes the finished picture itself is stretched a little (kv), never shrunk, so no edge shows */
  resize() {
    const r = this.cv.parentElement.getBoundingClientRect(), dpr = Math.min(4, devicePixelRatio || 1), dw = Math.round(r.width * dpr), dh = Math.round(r.height * dpr); if (!dw || !dh) return;
    const k0 = this.k0 = Math.max(1, Math.round(Math.max(dh / 270, Math.min(dw / 196, dh / 190)))), lo = this.lo = Math.max(1, Math.ceil(k0 * .45)), hi = this.hi = Math.max(k0 + 1, Math.round(k0 * 1.35)); this.goal = clamp(Math.round(k0 * (this.zoom || 1)), lo, hi);
    if (!this.kv || !this.layers.length || dw !== this.dw || dh !== this.dh || this.calm) this.kv = this.goal; this.dw = dw; this.dh = dh; const k = Math.floor(this.kv + .001), z = this.kv / k; this.k = k; const W = Math.ceil(dw / k), H = Math.ceil(dh / k);
    this.css = k / dpr; this.cv.style.setProperty('--px', this.css + 'px'); const tf = z > 1.004 ? `scale(${z.toFixed(4)})` : ''; if (tf !== this.tf) { this.tf = tf; for (const e of [this.cv, document.getElementById('floats')]) if (e) e.style.transform = tf; }
    if (W === this.W && H === this.H) return; const fx = W / (this.W || W), fy = H / (this.H || H), had = this.layers.length; this.W = W; this.H = H; this.hz = Math.round(H * .42); this.v = H / 300; this.cv.width = W; this.cv.height = H;
    const mk = () => { const c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; };
    [this.ca, this.a] = mk(); [this.cn, this.n] = mk(); [this.cg, this.g] = mk(); [this.co, this.o] = mk(); this.b2 = canvas(W >> 1, H >> 1); this.cb = canvas(W >> 2, H >> 2);
    for (const l of [this.bits, this.air || []]) for (const b of l) { b.x *= fx; b.y *= fy; if (b.floor < 9e3) b.floor *= fy; if (b.land) b.land *= fy; } if (this.trek) this.trek.x *= fx; if (this.biome) had ? this.restage(fx, fy) : this.build();
  }
  /* a new distance: the old land stands in, stretched, while the new one is painted a slice at a time */
  restage(fx, fy) {
    const got = this.sets?.get(this.W + 'x' + this.H); this.brush = null; if (got) { Object.assign(this, got); return; }
    const big = (c, f, g) => { if (!c) return c; const o = canvas(Math.max(1, Math.round(c.width * f)), Math.max(1, Math.round(c.height * g))), q = o.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, o.width, o.height); return o; };
    const w = this.W + 40, wide = c => { if (!c) return c; const o = canvas(w, this.H), q = o.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(c, 20, 0, c.width - 40, c.height, 20, 0, this.W, this.H); q.drawImage(o, 20, 0, 20, this.H, 0, 0, 20, this.H); q.drawImage(o, this.W, 0, 20, this.H, this.W + 20, 0, 20, this.H); return o; };
    const spr = s => ({ up: 1, face: k => { const q = s.face(k); return q.big?.[fx] || ((q.big = {})[fx] = { ...q, a: big(q.a, fx, fy), n: big(q.n, fx, fy), g: big(q.g, fx, fy), s: big(q.s, fx, fy), ox: q.ox * fx, oy: q.oy * fy, w: Math.round(q.w * fx), h: Math.round(q.h * fy), white: 0, sieve: 0 }); } });
    this.layers = this.layers.map(([k, l]) => [k, { ...l, a: wide(l.a), n: wide(l.n), m: wide(l.m), g: 0, life: 0, spots: [] }]); this.frames = this.frames.map(f => ({ ...f, y: f.y * fy, s: spr(f.s), off: 0 })); this.fore = this.fore.map(f => ({ ...f, y: f.y * fy, s: spr(f.s) })); this.sea = this.sea.map(y => y * fy);
    const B = Object.create(this), g = B.scenes(); this.brush = () => { if (!g.next().done) return; this.brush = null; const o = {}; for (const k of Object.keys(B)) o[k] = B[k]; this.keep(o); Object.assign(this, o); };
  }
  keep(o) { const m = this.sets ||= new Map(); m.set(this.W + 'x' + this.H, o); if (m.size > 4) m.delete(m.keys().next().value); }
  /* ease towards the size that was asked for */
  glide(dt) { if (this.hold2 || !this.goal) return; if (this.kv !== this.goal) { const d = this.goal - this.kv, m = dt * Math.max(2.5, Math.abs(d) * 6); this.kv = Math.abs(d) <= m ? this.goal : this.kv + Math.sign(d) * m; this.resize(); } else if (this.brush) { const t = performance.now(); do this.brush(); while (this.brush && performance.now() - t < 5); } }
  setup(biome, S) { this.biome = biome; this.plan = null; this.tier = S?.tier || 0; this.looks.clear(); this.moods = null; this.held.clear(); this.pile = S?.cache || 0; this.lot = this.trek = this.star2 = this.husk = this.baked = null; this.devil = this.star = null; this.dark = this.darkTo = 0; this.agents = []; this.plants = []; this.bits = []; this.jobs = []; this.marks = []; this.fq = []; this.shown = []; this.air = []; this.falls = null; this.grave = this.fest = 0; this.wx = null; this.wxK = 0; this.mood = this.moodTo = this.hold = 0; this.cache.clear(); this.sets = null; this.brush = null; if (this.W) this.build(); if (S && !S.none) { this.tod = this.todTo = S.turn; this.sync(S, true); } }

  /* ---------- static layers ---------- */
  *layer(f) { yield; const w = this.W + 40, a = canvas(w, this.H), n = canvas(w, this.H), A = a.getContext('2d'), N = n.getContext('2d'), top = f(A, N, w); return { a, n, top: top?.next ? yield* top : top }; }
  stamp(A, N, s, x, y, flip) { const q = s.face(flip); x = Math.round(x - q.ox); y = Math.round(y - q.oy); A.drawImage(q.a, x, y); N.drawImage(q.n, x, y); }
  shade(a) { const c = canvas(a.width, a.height), g = c.getContext('2d'); g.drawImage(a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, a.width, a.height); return c; }
  /* a rock or hill mass, shaded from its own relief */
  *ridge(A, N, w, { y, amp, f, seed, col, hi, depth, snow, mesa, rough = 1, to }) {
    const H = this.H, end = to || this.hz + 14, iA = A.getImageData(0, 0, w, H), iN = N.getImageData(0, 0, w, H), c1 = hex(col), c2 = hex(hi), top = [];
    for (let x = 0; x < w; x++) { let v = fbm(x * f + seed, seed * 3.1); if (mesa) v = clamp((v - .47) * 9, 0, 1) * .75 + fbm(x * f * 3 + seed, 9) * .25; else if (snow) v = v * .75 + (1 - Math.abs(vnoise(x * f * 2.6 + seed, 4) * 2 - 1)) * .35; top[x] = y - amp * this.v * (v - .3); }
    const rel = (x, yy) => fbm(x * .07 * rough + seed, yy * .05 * rough) * 14 + vnoise(x * .25 + yy * .12, yy * .1 + seed) * 3 - Math.abs(yy - top[clamp(x | 0, 0, w - 1)]) * .1;
    for (let x = 0; x < w; x++) { if (x % 60 === 59) yield; for (let yy = Math.max(0, Math.round(top[x])); yy < Math.min(H, end); yy++) {
      const i = (yy * w + x) * 4, nx = clamp((rel(x - 1, yy) - rel(x + 1, yy)) * .55 + (snow ? (top[Math.max(0, x - 3)] - top[Math.min(w - 1, x + 3)]) * -.08 : 0), -.9, .9), ny = clamp((rel(x, yy - 1) - rel(x, yy + 1)) * .5 - .3, -.9, .5), d = yy - top[x];
      let c = mixc(c1, c2, clamp(rel(x, yy) / 16, 0, 1)); if (mesa && Math.floor((yy + vnoise(x * .1, 3) * 4) / 4) % 3 === 0) c = mixc(c, [110, 40, 60], .28);
      if (snow && d < amp * snow * (.35 + fbm(x * .13, yy * .08) * .9) && nx < .55) c = [240, 246, 255];
      iA.data.set([...c, 255], i); iN.data.set([128 + nx * 127, 128 + ny * 127, depth * 255, 255], i); } }
    A.putImageData(iA, 0, 0); N.putImageData(iN, 0, 0); return top;
  }
  build() { for (const _ of this.scenes()); const o = {}; for (const k of ['layers', 'sea', 'frames', 'fore', 'decor', 'city', 'waterLine']) o[k] = this[k]; this.keep(o); }
  *scenes() {
    const me = this;
    const { W, H, hz, v: V } = this, b = this.biome, T3 = this.tier, age = (c, k = 1) => T3 && c ? ART.toHex(mixc(hex(c), hex({ forest: ['#c89038', '#d02c48'], city: ['#a88a50', '#a04a58'], desert: ['#8a6078', '#6a3850'], beach: ['#a89a48', '#a03a98'], mountain: ['#5a6a98', '#4a3a68'] }[b][T3 - 1]), [.45, .74][T3 - 1] * k)) : c, r = rng(b.length * 97 + 5); this.sea = [hz, hz]; const L = this.layers = [];
    const row = (A, N, w, kind, cols, n, y, sc, depth, jit = 6) => { const S = [0, 1, 2].map(i => plant(kind, [age(cols[0], .3), age(cols[1]), kind === 'pine' && b === 'mountain' ? cols[2] : age(cols[2], .8)], {}, i + 3, sc * V, depth)); const xs = Array.from({ length: n }, (_, i) => (i + .5 + (r() - .5) * .8) * w / n).sort(() => r() - .5); for (const x of xs) this.stamp(A, N, S[r() * 3 | 0], x, y + r() * jit, r() > .5); };
    const k = W / V / 300; // as many trees as the picture is wide, however near or far it is seen
    if (b === 'city') L.push(...(this.city = CITY.layers(this)));
    else if (b === 'forest') {
      L.push([.15, yield* this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 34, amp: 50, f: .014, seed: 3, col: '#5a7ca0', hi: '#8ab0b8', depth: .86 }))],
        [.3, yield* this.layer(function* (A, N, w) { yield* me.ridge(A, N, w, { y: hz - 14, amp: 26, f: .02, seed: 8, col: '#3f7a70', hi: '#7ab088', depth: .7 }); row(A, N, w, 'pine', ['#4a4060', '#3f7f74', 0], 15 * k, hz - 4, .52, .68); })],
        [.6, yield* this.layer(function* (A, N, w) { row(A, N, w, 'tree', ['#5c4658', '#4a9468', '#7ab868'], 7 * k, hz + 2, .74, .48, 4); yield* me.ridge(A, N, w, { y: hz + 1, amp: 8, f: .05, seed: 21, col: '#3f7a4c', hi: '#6aa858', depth: .4, to: hz + 12 }); })]);
    } else if (b === 'desert') {
      L.push([.12, yield* this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 8, amp: 34, f: .012, seed: 12.4, col: '#b06a70', hi: '#e8a078', depth: .84, mesa: 1 }))],
        [.28, yield* this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 2, amp: 64, f: .015, seed: 40.7, col: '#b05848', hi: '#f09a60', depth: .6, mesa: 1 }))],
        [.55, yield* this.layer(function* (A, N, w) { const top = yield* me.ridge(A, N, w, { y: hz + 3, amp: 22, f: .012, seed: 5, col: '#d8925a', hi: '#f8cc84', depth: .36, rough: .5 }); row(A, N, w, 'saguaro', ['#5a4a40', '#4a8a68', '#ff7a90'], 4 * k, hz + 5, .5, .34, 4); return top; })]);
    } else if (b === 'beach') {
      this.sea = [hz - 6, hz + Math.round((H - hz) * .2)];
      L.push([.1, yield* this.layer(function* (A, N, w) { yield* me.ridge(A, N, w, { y: hz - 6, amp: 52, f: .013, seed: 31.5, col: '#4a7a8c', hi: '#8ab8a0', depth: .82, to: hz - 5 }); A.clearRect(w * .02, 0, w * .4, H); N.clearRect(w * .02, 0, w * .4, H); })]);
      this.waterLine = true;
    } else {
      L.push([.08, yield* this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 24, amp: 120, f: .013, seed: 17, col: '#5a6a98', hi: '#8c9cc4', depth: .8, snow: .75 }))],
        [.22, yield* this.layer((A, N, w) => this.ridge(A, N, w, { y: hz - 6, amp: 78, f: .02, seed: 52, col: '#4a5480', hi: '#8088b0', depth: .56, snow: .5 }))],
        [.5, yield* this.layer(function* (A, N, w) { row(A, N, w, 'pine', ['#54445c', '#2f6a68', '#eef6ff'], 10 * k, hz + 3, .5, .42, 5); yield* me.ridge(A, N, w, { y: hz + 4, amp: 10, f: .04, seed: 9, col: '#a8b8dc', hi: '#f0f6ff', depth: .34, to: hz + 14 }); })]);
    }
    yield; LANDS.dress(this, L, age); yield; if (b !== 'city') for (const [, l] of L) l.m = this.shade(l.a); // nearer hills put out the lights behind them
    L.push([1, yield* this.layer((A, N, w) => this.ground(A, N, w))]);
    yield; /* framing trees, near the lens */
    const F = { forest: ['tree', ['#6a4a48', '#4f9a50', '#a8cc58'], 1.75], city: ['tree', ['#5a4a58', '#5a8a50', '#b0b858'], 1.5], desert: ['saguaro', ['#5a4a40', '#4f9070', '#ff7a90'], 1.6], beach: ['palm', ['#a87a58', '#4ca458', '#c87840'], 1.95], mountain: ['pine', ['#5c4458', '#2f7068', '#f2f8ff'], 1.55] }[b];
    const big = (...q) => { const s = plant(q[0], [q[1][0], age(q[1][1]), b === 'mountain' ? q[1][2] : age(q[1][2], .8)], {}, q[2], q[3] * V / 2, q[4]); s.up = 2; return s; }; // near things share the animals' big pixels
    const g = H - hz, near = b === 'beach' ? [.36, .52] : [.16, .34]; // rooted well inside the land, never in the surf
    { const l = big(F[0], F[1], 4, F[2], .16); yield; this.frames = [{ x: .04, y: hz + g * near[0], s: l }, { x: .99, y: hz + g * near[1], s: big(F[0], F[1], 9, F[2] * 1.06, .14) }]; yield; }
    /* against the lens: see-through, so nothing behind is ever hidden */
    const low = { forest: ['fern', ['#3f8a4a', '#90c860', 0]], city: ['fern', ['#4a7a4a', '#90b060', 0]], desert: ['agave', ['#5a9a90', '#b0e0c8', '#e8b050']], beach: ['fern', ['#4a9a58', '#a8d870', 0]], mountain: ['pinelet', ['#2f6a68', '#68a890', '#f0f8ff']] }[b];
    if (b === 'city') { const y0 = hz + g * .1, y1 = hz + g * .34, P = PERCH.city; this.frames = [{ x: .07, y: y0, s: CITY.lamp(Math.round((y0 - H * .25) / 2)), stiff: 1, lamp: 1 }, { x: 1.06, y: y1, s: CITY.corner(Math.ceil(y1 / 2) + 2, Math.round((y1 - (this.yOf(P[1]) - P[2] * Math.max(1, V / .8))) / 2), T3), stiff: 1, face: 0 }]; }
    this.fore = [{ x: -.1, y: H * 1.12, a: .5, s: big(F[0], F[1], 9, F[2] * (b === 'forest' ? 1.9 : 1.75), .5) }, { x: .99, y: H + 11, a: .55, s: plant(low[0], low[1], {}, 3, 1.7 * V, .5) }, { x: .8, y: H + 14, a: .5, s: plant(low[0], low[1], {}, 5, 1.25 * V, .5) }]; if (b === 'city') this.fore.shift(); yield;
    /* small dressing */
    const D = { forest: ['tuft', ['#4a8c42', '#a8d468', '#ffe080'], 'rock', ['#74728c', '#bcb8cc', '#6aa850'], 'log', ['#7a5648', '#c89868', '#6aa850']], city: ['tuft', ['#5a7a4a', '#a0b860', 0], 'litter', ['#706c84', '#b0acc0', 0], 'hydrant', ['#c04048', '#ff9a70', 0]], desert: ['tuft', ['#b07c40', '#f0cc78', 0], 'rock', ['#b0685a', '#f0b488', 0], 'bone', ['#c8b8a0', '#fff4e0', 0]], beach: ['tuft', ['#8a9c4c', '#dce08a', 0], 'shell', ['#f08a70', '#ffe0c0', 0], 'rock', ['#74809a', '#c0ccd4', '#60a080']], mountain: ['tuft', ['#5c8280', '#c0dcc8', '#c0a8ff'], 'rock', ['#687090', '#b8c0dc', '#f4f8ff'], 'crystal', ['#78a8e8', '#e8f8ff', 0]] }[b];
    this.decor = []; const n = Math.round(W * (H - hz) / 1500), hv = i => { let f = 0, o = 0; for (; i; i >>= 1) o += (i & 1) / 2 ** ++f; return o; }; /* evenly scattered: grass everywhere, the odd stone, one showpiece */
    for (let i = 0; i < n; i++) { const q = (b === 'city' ? i === 4 : i % 21 === 4) ? 4 : i % 6 === 2 ? 2 : T3 && i % (T3 > 1 ? 3 : 6) === 1 ? 6 : 0, d = b === 'city' && q === 4 ? .4 : hv(i + 1), x = b === 'city' && q === 4 ? .13 : ((i * .618 + r() * .08) % 1), v = i % 4, z = (.55 + d * .4) * (q ? .74 : .82); this.decor.push({ x, d, s: this.spr(`dec${q}.${v}.${z.toFixed(1)}`, () => q === 6 ? plant('bone', ['#b8a890', '#f4e8d0', 0], {}, v + 1, +z.toFixed(1), .13) : plant(D[q], [D[q + 1][0], age(D[q + 1][1], q ? .2 : .8), D[q + 1][2]], {}, v + 1, +z.toFixed(1), .13)), f: r() > .5 }); }
  }
  *ground(A, N, w) {
    const { H, hz } = this, b = this.biome, G = GROUND[b], ill = hex({ forest: '#6a5a3c', city: '#5a4a5c', desert: '#a8566a', beach: '#8a7088', mountain: '#6a6a9c' }[b]), old = c => mixc(hex(c), ill, [0, .2, .4][this.tier]), ca = old(G.a), cb = old(G.b), cc = old(G.c), cd = old(G.d), iA = A.createImageData(w, H), iN = N.createImageData(w, H), shore = this.sea[1];
    const y0 = b === 'beach' ? hz - 6 : hz + 4, rel = (u, v) => b === 'desert' || b === 'beach' ? sin(v * 2.2 + fbm(u * .06, v * .12) * 9) * (b === 'desert' ? 1 : .45) + fbm(u * .2, v * .3) * 1.4 : fbm(u * .22, v * .3) * 3.4 + vnoise(u * .8, v) * .9;
    for (let yy = y0 & ~1; yy < H; yy += 2) { if (yy % 32 < 2) yield; const y = yy, d = (y - hz) / (H - hz), z = 26 / (Math.max(0, d) + .16), sc = .5 + d * .8;
      for (let x = 0; x < w; x += 2) { const put = (c, n) => { for (let q = 0; q < 4; q++) { const i = ((y + (q >> 1)) * w + x + (q & 1)) * 4; if (x + (q & 1) < w && y + (q >> 1) >= y0 && y + (q >> 1) < H) { iA.data.set(c, i); iN.data.set(n, i); } } }, u = (x - w / 2) / sc + 300, v = z * 2.2;
        const edge = shore + sin(x * .045) * 3 + fbm(x * .04, 5) * 7;
        if (b === 'beach' && y < edge) { const foam = edge - y < 1.6 || (edge - y < 5 && edge - y > 3.6 && vnoise(x * .2, 2) > .45); put(foam ? [250, 252, 255, 255] : [255, 0, 255, 255], [128, 90, 60, 255]); continue; }
        const rr = rel(u, v), nx = clamp((rel(u - 1, v) - rel(u + 1, v)) * .4, -.8, .8), ny = clamp((rel(u, v + .35) - rel(u, v - .35)) * .45 - .34, -.9, .6), p = fbm(u * .018 + 4, v * .035), q = vnoise(u * .9, v * 2.4);
        if (b === 'city') { const [c, a, e] = CITY.paving(x, y, d, u, v, q, [ca, cb, cc, cd]), hole = Math.hypot((x - 20 - .6 * this.W) / 9, (d - .06) / .022); put([...mixc(hole < 1 ? hole > .7 ? [44, 38, 62] : (x >> 1) % 2 ? [92, 88, 112] : [64, 60, 86] : c, ill, [0, .14, .34][this.tier]), 255], [128 + a * 127, 128 + e * 127, clamp(.42 - d * .7, .18, .42) * 255, 255]); continue; }
        let c = mixc(ca, cb, clamp((p - .32) * 2.4, 0, 1)); c = mixc(c, cd, clamp((fbm(u * .05 + 9, v * .09) - .56) * 3.4, 0, .75));
        if (b === 'forest') { const path = Math.abs(u - 300 - sin(v * .055) * 60 - 20) / 26; if (path < 1 + (q - .5) * .5) c = mixc(c, cc, .75); if (q > .8) c = mixc(c, cd, .5); else if (q < .16) c = mixc(c, [22, 46, 62], .3); }
        if (b === 'desert') { if (rr > 1.3) c = mixc(c, cd, .4); if (p > .62) c = mixc(c, cc, .4); }
        if (b === 'beach') { const wet = clamp(1 - (y - edge) / 13, 0, 1); c = mixc(c, [150, 122, 112], wet * .62); if (hash(x, y) > .996) c = [255, 214, 214]; const wr = y - edge - 21 - fbm(x * .06, 8) * 12; if (Math.abs(wr) < 2.2 && vnoise(x * .33, 6) + hash(x, y) * .5 > .72) c = hash(x, y) > .9 ? [255, 236, 220] : mixc([92, 84, 66], [128, 112, 76], q); }
        if (b === 'mountain') { const rk = fbm(u * .045 + 31, v * .08); if (rk > .57) c = mixc(cc, [150, 152, 176], q * .5); else if (rk > .53) c = mixc(c, [122, 150, 130], .6); }
        put([...c, 255], [128 + nx * 127, 128 + ny * 127, clamp(.42 - d * .7, .18, .42) * 255, 255]); } }
    A.putImageData(iA, 0, 0); N.putImageData(iN, 0, 0);
  }

  /* ---------- the living ---------- */
  /* a creature in the shadows: its outline and its eyes (they are whatever a blink would change), the rest just dark */
  lurk(s, shut, col) {
    const W = s.w, H = s.h, a = canvas(W, H), g = canvas(W, H), A = a.getContext('2d'), G = g.getContext('2d'), P = s.a.getContext('2d').getImageData(0, 0, W, H).data, B = shut.a.getContext('2d').getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && P[(y * W + x) * 4 + 3] > 0;
    G.drawImage(s.s, 0, 0); G.globalCompositeOperation = 'source-in'; G.fillStyle = '#000'; G.fillRect(0, 0, W, H); G.globalCompositeOperation = 'source-over';
    const lid = (x, y) => { const i = (y * W + x) * 4; return on(x, y) && shut.w === W && shut.h === H && Math.abs(P[i] - B[i]) + Math.abs(P[i + 1] - B[i + 1]) + Math.abs(P[i + 2] - B[i + 2]) > 40; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!on(x, y)) continue; const rim = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1), u = s.up || (s.u || 1), eye = lid(x, y) && lid(x + u, y) + lid(x - u, y) + lid(x, y + u) + lid(x, y - u) > 1; A.fillStyle = eye ? col : rim ? '#8a6ad0' : '#1c1038'; A.fillRect(x, y, 1, 1); if (eye || rim) { G.fillStyle = eye ? col : '#3c2a70'; G.fillRect(x, y, 1, 1); } }
    return { ...s, a, g, flip: null };
  }
  mirror(s) { const f = c => { if (!c) return c; const o = canvas(s.w, s.h), g = o.getContext('2d'); g.translate(s.w, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; }; return { ...s, a: f(s.a), n: f(s.n), s: f(s.s), g: f(s.g), ox: s.w - s.ox }; }
  white(s) { if (s.white) return s.white; const c = canvas(s.w, s.h), g = c.getContext('2d'); g.drawImage(s.a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffbe0'; g.fillRect(0, 0, s.w, s.h); return s.white = { ...s, a: c, g: c }; }
  /* mid-change: a bright silhouette, or for calm eyes just a dissolve */
  veil(s) { return this.soft || this.calm ? this.sieve(s) : this.white(s); }
  /* see-through the pixel way: every other block is missing, so nothing behind is tinted */
  /* up to the belly in water */
  sunk(s) { if (s.sunk) return s.sunk; const h = Math.round(s.h * .7), f = c => { if (!c) return c; const o = canvas(s.w, s.h), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.clearRect(0, h, s.w, s.h); return o; }; return s.sunk = { ...s, a: f(s.a), n: f(s.n), g: f(s.g) }; }
  sieve(s) { if (s.sieve) return s.sieve; const f = c => { if (!c) return c; const o = canvas(s.w, s.h), g = o.getContext('2d'); g.drawImage(c, 0, 0); for (let y = 0; y < s.h; y += 2) for (let x = (y >> 1 & 1) * 2; x < s.w; x += 4) g.clearRect(x, y, 2, 2); return o; }; return s.sieve = { ...s, a: f(s.a), n: f(s.n), g: f(s.g) }; }
  spr(key, make) { let s = this.cache.get(key); if (!s) this.cache.set(key, s = make()); return s; }
  /* the same, but no more than one new drawing a frame: until its turn comes the old one stands in */
  ease(key, old, make) { let s = this.cache.get(key); if (!s && old && this.quota <= 0) return old; if (!s) { this.quota--; this.cache.set(key, s = make()); } return s; }
  /* pixels from the back of the ground to the front */
  deep() { return (this.H - this.hz) * (this.biome === 'beach' ? .62 : .76); }
  girth(a, w) { a.hw = !a.hw ? w : a.hw + (w - a.hw) * .04; }
  yOf(d) { const g = this.H - this.hz; return this.hz + g * (this.biome === 'beach' ? .3 : .16) + g * (this.biome === 'beach' ? .62 : .76) * d; }
  look(S, s) { return s.kind === 'you' ? ART.now(S) : wildLook(s, S.coat); }
  ver(S, s) { return s.kind === 'you' ? (S.picks || 0) + 'f' + (S.forms?.length || 0) + (ART.fresh?.(S) ? 'n' : '') + 't' + Math.round(Object.values(s.t).reduce((n, v, i) => n + v * (i + 7) * 3, 0)) : s.muts.length; }
  /* a few large actors stand for the whole population; the HUD carries the real number */
  /* A few large actors stand in for the whole web: up to three of yours and at most four others, chosen by how much they
     matter to you right now. The HUD and field guide carry the real numbers. */
  cast(S) {
    if (S.show0) return new Map(S.sp.map(s => [s.id, 1])); // title screen: one of each
    const m = new Map(), up = S.sp.filter(s => s.kind !== 'plant' && s.kind !== 'you' && s.pop > .5 && SIM.awake(s, S.turn)), put = (l, n) => l.slice(0, n).forEach(s => m.set(s.id, 1));
    const rank = s => (s.alien || s.invasive ? 9 : 0) + (s.mix ? 3 : 0) + s.pop / s.base + ((S.turn >> 1) + s.id) % 3;
    const most = this.biome === 'beach' ? 3 : 4, by = k => up.filter(s => k.includes(s.kind)).sort((a, b) => rank(b) - rank(a)); put(by(['carn']), most - 2); put(by(['herb', 'omni']), 1); put(by(['bug', 'para']), 1);
    const nap = m.size < most && S.sp.filter(s => /herb|omni|carn/.test(s.kind) && s.pop > 1 && !m.has(s.id) && !SIM.awake(s, S.turn)).sort((a, b) => b.pop - a.pop)[0]; if (nap) m.set(nap.id, 1); // one sleeper stays in sight
    const you = S.sp[0]; m.set(you.id, you.pop < .5 ? 0 : you.pop < 8 ? 1 : you.pop < 18 ? 2 : 3); return m;
  }
  /* a free patch of the clearing: of a few guesses, the one furthest from everyone's destination */
  room(me, cx, cd, reach = 9) { let best = null, bs = -1; const G = (this.H - this.hz) * .76, m = Math.max(.13, ((me?.hw || 24) + 4) / this.W); for (let i = 0; i < 18; i++) { let x = m + Math.random() * (1 - 2 * m), d = .26 + Math.random() * .74; if (cx !== undefined) { x = clamp(cx + (x - .5) * reach, m, 1 - m); d = clamp(cd + (d - .6) * reach, .18, 1); } let q = x > .7 && d > .8 ? 30 : 1e9; if (this.pile > .6 && Math.abs(x - PILE[0]) < .16 && Math.abs(d - PILE[1]) < .26) q = 8; if (this.lot && !this.lot.far && Math.abs(x - this.lot.x) < .17 && Math.abs(d - this.lot.d) < .2) q = Math.min(q, 9); for (const p of this.plants) if (p.d > d - .04 && p.d < d + .34 && Math.abs(p.x - x) < .17) q = Math.min(q, 12); for (const b of this.agents) if (b !== me && !b.gone && !b.dead) q = Math.min(q, Math.hypot(((b.st === 'go' ? b.tx : b.x) - x) * this.W, ((b.st === 'go' ? b.td : b.d) - d) * G * 1.6)); if (q > bs) { bs = q; best = [x, d]; } if (q > 95) break; } return best; }
  /* the nearest of these spots that none of the herd has claimed this turn */
  own(a, l) { const G = this.deep() * 1.9, free = l.filter(q => !this.taken.some(p => Math.hypot((p[0] - q[0]) * this.W, (p[1] - q[1]) * G) < (a.hw || 26) * 1.9)).sort((p, q) => Math.abs(p[0] - a.x) - Math.abs(q[0] - a.x)); if (free[0]) this.taken.push(free[0]); return free[0]; }
  /* how many others are, or will be, right there */
  crowd(me, x, d, not) { let n = 0; for (const b of this.agents) if (b !== me && b !== not && !b.gone && !b.dead && !b.perch && Math.hypot((b.st === 'go' ? b.tx : b.x) - x, ((b.st === 'go' ? b.td : b.d) - d) * .8) < .2) n++; return n; }
  mark(a, k, t = 1.1) { this.marks = this.marks.filter(m => m.a !== a); this.marks.push({ a, k, t, T: t }); }
  spawn(s, x, d, o = {}) { if (x === undefined) { const q = this.room({ hw: 24 }); x = q[0]; d ??= q[1]; } const a = { sp: s.id, kind: s.kind, x, d: d ?? .3 + Math.random() * .6, dir: Math.floor(Math.random() * 5), st: 'idle', p: Math.random(), wait: Math.random() * 3, fly: SIM.abil(this.S, s).fly, grow: 1, ...o }; this.agents.push(a); return a; }
  sync(S, fresh) {
    this.S = S; this.pile = S.cache || 0; this.feel(S); const cast = this.cast(S); if (fresh || !this.kings) this.kings = new Set(S.sp.filter(s => s.apex).map(s => s.id)); this.entry = 0; const king = S.sp.find(s => s.apex && s.pop > 0 && !this.kings.has(s.id)); if (king) { this.kings.add(king.id); if (!cast.get(king.id)) cast.set(king.id, 1); }
    for (const s of S.sp) {
      if (s.kind === 'plant') {
        const n = s.pop <= .5 ? 0 : clamp(Math.round(s.pop / s.base * 1.7), 1, 3), mine = this.plants.filter(p => p.sp === s.id && !p.die);
        for (let i = mine.length; i < n; i++) { const q = s.id * 31 + i * 7, tall = /cactus|palmlet|pinelet|shroom|lampcap/.test(s.look.plant); const fit = r => hash(q, r[0] * 99) + (tall && r[1] > .6 ? 1 : 0) + this.plants.reduce((n, p) => n + (p.ring && Math.hypot(p.ring[0] - r[0], (p.ring[1] - r[1]) * .7) < .2 ? .7 : 0), 0) + (i && Math.abs(r[0] - .5) < .3 ? .4 : 0); const free = RING.filter(r => !this.plants.some(p => p.ring === r)), r = free.sort((a, b) => fit(a) - fit(b))[0] || RING[0]; this.plants.push({ sp: s.id, i, ring: r, x: r[0] + (hash(q, 5) - .5) * .05, d: Math.max(r[1] + (hash(q, 9) - .5) * .06, this.biome === 'beach' ? .09 : -1), k: fresh ? 1 : 0, f: hash(q, 5) > .5, v: i % 3 }); }
        for (let i = n; i < mine.length; i++) mine[i].die = 1;
      } else {
        const mine = this.agents.filter(a => a.sp === s.id && !a.gone), n = cast.get(s.id) || 0;
        for (let i = mine.length; i < n; i++) { if (s.kind === 'you') { const m = mine[0]; const q = fresh || !m ? this.room({ hw: 26 }) : this.room({ hw: 26 }, m.x, m.d, .9); this.spawn(s, q[0], q[1], fresh ? {} : { grow: .4, spark: 1, hop: 1 }); } else if (fresh) this.spawn(s); else { const side = Math.random() > .5; this.spawn(s, side ? 1.12 : -.12, undefined, { st: 'go', ...(q => ({ tx: q[0], td: q[1] }))(this.room()), spd: .2 }); } }
        for (let i = n; i < mine.length; i++) { const m = mine[mine.length - 1 - (i - n)]; m.gone = 1; m.perch = 0; if (!SIM.awake(s, S.turn)) this.mark(m, 'sleep', 1.6); Object.assign(m, { st: 'go', cb: null, then: null, tx: m.x > .5 ? 1.25 : -.25, td: m.d, spd: .22, liftTo: m.fly ? 40 : 0 }); }
        const out = s.when && !S.show0 && !SIM.awake(s, S.turn); for (const a of this.agents) if (a.sp === s.id && !a.gone && !!a.nap !== !!out) { a.nap = out; if (out) { const q = this.room(a, a.x, .3, .5); this.go(a, q[0], Math.min(q[1], .45), .12, 'rest', () => { a.wait = 1e9; this.mark(a, 'sleep', 2.4); }); } else { a.st = 'idle'; a.wait = 1.2; a.hop = .5; } }
      }
    }
    if (king && !S.show0) this.entry = this.enter(king.id);
  }
  /* every bright flash goes through here: soft at its peak, and never more than two a second */
  blaze(v) { if (this.soft || this.calm || this.t - this.lit < .5) return; this.lit = this.t; this.flash = Math.min(v, .26); }
  /* what this biome's hoarders bury */
  nuts(n) { return this.spr(`nuts${this.biome}${n}`, () => plant('pile', [NUT[this.biome][0], '#ffe6b0', NUT[this.biome][1]], { size: n, item: this.biome }, 1, 1, .1)); }
  herd() { return this.agents.filter(a => a.kind === 'you' && !a.gone && !a.dead); }
  after(t, f) { this.jobs.push({ t: this.t + t, f }); }
  pos(a) { return [a.x * this.W, this.yOf(a.d)]; }
  /* One voice at a time. Everything worth saying joins a queue, the weightiest first; at most two labels show at once,
     each in a lane of its own, and never across anybody's face */
  float(a, text, cls) { if (this.rate > 2 && (cls === 'calm' || cls === 'food')) return; this.fq.push({ a, text, cls, at: this.t, p: SAYS[cls] || 2 }); }
  /* where the faces are, in css px */
  faces(not) { const k = this.css, l = []; for (const a of this.agents) { const L = a.last; if (!L || a.gone || a.dead || a === not) continue; const d = a.face ?? a.dir, w = L.s.w, h = L.s.h, x = d > 2 && d < 5 ? 0 : d < 2 ? .45 : .2, back = d > 4; if (!back) l.push([(L.x + w * x) * k, L.y * k, (L.x + w * (x + .55)) * k, (L.y + h * .55) * k]); } return l; }
  voice(dt) {
    if (this.fl.length) { const F = this.faces(); for (const f of this.fl) if (f.e && f.y > 100 && F.some(q => q[0] < f.b[2] && q[2] > f.b[0] && q[1] < f.b[3] && q[3] > f.b[1])) { const s = 110 * dt; f.y -= s; f.b[1] -= s; f.b[3] -= s; f.e.style.top = f.y + 'px'; } }
    this.fl = this.fl.filter(f => this.t - f.t < 1.05); this.fq = this.fq.filter(f => this.t - f.at < (f.p > 3 ? 3 : 1.7) && !f.a.gone); const hot = this.marks.some(m => m.k === 'alert' || m.k === 'skull');
    if (this.fq.length && this.fl.length < 2 && !this.fl.some(f => this.t - f.t < .16)) { this.fq.sort((p, q) => q.p - p.p || p.at - q.at); const f = this.fq[0]; if (!hot || f.p > 2 || this.t - f.at > 1.2) { this.fq.shift(); this.place(f); } }
    /* pictures fill what room the words leave */
    const room = 2 - this.fl.length; this.shown = room > 0 ? this.marks.filter(m => m.a.last && !m.a.gone).sort((p, q) => SAYS[q.k] - SAYS[p.k]).slice(0, room) : [];
  }
  place({ a, text, cls }) {
    const k = this.css, W = this.W * k, size = cls === 'loss' ? 38 : cls === 'born' ? 30 : 24, w = size * .23 * text.length + 7, h = size * .5 + 4, L = a.last, x0 = L ? (L.x + L.s.w / 2) * k : a.x * W, y0 = (L ? L.y * k : this.pos(a)[1] * k - 50) - h - 2, F = this.faces(); let best = null, bs = 1e9;
    for (let i = 0; i < 8; i++) for (const s of [0, 1, -1, 2, -2]) { const x = clamp(x0 + s * (w + 12), w + 4, W - w - 4), y = clamp(y0 - i * 20 + (s ? 14 : 0), 86 + h, this.H * k - h), b = [x - w, y - h - 20, x + w, y + h], hit = q => Math.max(0, Math.min(b[2], q[2]) - Math.max(b[0], q[0])) * Math.max(0, Math.min(b[3], q[3]) - Math.max(b[1], q[1])); let c = Math.abs(x - x0) * .5 + Math.abs(y - y0); for (const q of F) if (hit(q)) c += 400 + hit(q); for (const f of this.fl) if (hit(f.b)) c += 900; if (c < bs) { bs = c; best = [x, y, b]; } }
    this.fl.push({ t: this.t, b: best[2], y: best[1], e: this.onFloat(best[0], best[1], text, cls) });
  }
  /* a few words on why something happened, once a turn each */
  say(a, text, cls = 'calm') { if (this.said.has(text)) return; this.said.add(text); this.float(a, text, cls); }
  tall(p) { const s = this.S?.sp.find(q => q.id === p?.sp); return s && s.t.size >= 3; }
  /* why a hunter came away with nothing, in the order a hunter would find out */
  excuse(v, a) { const s = q => this.S.sp.find(x => x.id === q.sp)?.t || {}, V = s(v), A = s(a); return v.perch ? 'perch' : V.armor >= 5 ? 'armor' : V.toxin >= 5 && V.toxin > A.detox ? 'toxin' : V.stealth >= 4 && V.stealth >= A.sense ? 'hide' : v.fly && !a.fly ? 'fly' : V.speed >= A.speed ? 'fast' : ''; }
  /* contact: a clean kill, or the reason there was none */
  strike(a, v) {
    const S = this.S, V = S.sp.find(q => q.id === v.sp), A = S.sp.find(q => q.id === a.sp), [x, y0] = this.pos(v), y = y0 - (v.lift || 0) - 10, side = a.x > v.x ? 1 : -1, mine = a.kind === 'you' || v.kind === 'you'; a.one = act(A && this.tail(A) === 'sting' ? 'sting' : 'bite', .44);
    if (a.kill) {
      v.dead = 1; this.shatter(v, a); this.puff(v, '#fff4d8', 8); this.hold = this.rate > 1 ? 0 : .09; if (a.big) this.shake = a.kind === 'you' ? 2 : 4; if (mine) { this.onSound(a.kind === 'you' ? 'kill' : 'hurt'); this.after(.06, () => this.onVoice(v.sp, 'hurt')); }
      if (V?.t.armor >= SIM.SHELL && A && SIM.abil(S, A).crack) { for (let i = 0; i < 16; i++) this.bit(x, y, cos(i * .4 + .2) * (50 + i * 5), -70 - Math.random() * 70, i % 3 ? '#f4e8cc' : '#8a7a9a', y0 + 2 + i % 5, 2.2, 0, 4); if (mine) { this.onSound('crack'); this.say(a, 'Shell cracked'); } }
      else if (v.lift > 12 && a.kind === 'you') this.say(a, 'Caught in flight');
      if (V && A && V.t.toxin >= 5 && V.t.toxin > A.t.detox + 1) this.after(.4, () => this.sicken(a, v.kind === 'you'));
      else if (Math.random() < .6) this.after(1.1, () => { if (a.dead || a.gone || a.st !== 'eat' && a.st !== 'idle') return; const q = this.room(a, a.x, a.d, .7); this.haul(a, 'meat', q[0], q[1], .26); });
    } else {
      const why = a.why ?? this.excuse(v, a), q = this.room(v), back = () => { a.one = { k: 'hurt', t: 0, T: .4 }; a.kick = side * 60; };
      if (why === 'armor') { back(); v.one = { ...act('block', 1.5), t: .5 }; for (let i = 0; i < 12; i++) this.bit(x + side * 9, y, side * (20 + Math.random() * 80), (Math.random() - .7) * 110, i % 2 ? '#ffffff' : '#ffe070', y0 + 3, .5, 1); this.hold = this.rate > 1 ? 0 : .08; this.shake = 2; this.onSound('clang'); this.say(v, 'Armour held'); v.st = 'idle'; v.wait = 1.6; }
      else if (why === 'toxin') { v.st = 'idle'; v.wait = 1.6; v.one = act(V && this.tail(V) === 'sting' ? 'sting' : 'spit'); this.sicken(a, v.kind === 'you'); }
      else { v.one = null; this.puff(v, GROUND[this.biome].d, 8); if (v.perch) { a.hop = .6; this.mark(a, 'ask', 1); this.say(v, 'Out of reach'); } else { if (v.fly) v.liftTo = 34; this.go(v, q[0], q[1], .7, 'idle'); if (v.kind === 'you') this.say(v, why === 'fly' ? 'Flew off' : why === 'fast' ? 'Outran it' : 'Escaped'); } if (mine) this.onSound('miss'); }
    }
  }
  sicken(a, tell) { if (a.dead) return; a.one = { k: 'hurt', t: 0, T: .45 }; a.kick = (a.dir > 2 && a.dir < 6 ? 1 : -1) * 70; a.st = 'idle'; a.wait = 1.4; const [x, y] = this.pos(a); for (let i = 0; i < 18; i++) this.bit(x + (Math.random() - .5) * 18, y - 12 - Math.random() * 12, (Math.random() - .5) * 40, -24 - Math.random() * 40, i % 3 ? '#a8f04a' : '#c060e0', y + 2, 1.1, i % 2); if (tell || a.kind === 'you') { this.onSound('venom'); this.say(a, a.kind === 'you' ? 'It was poisonous' : 'Poisoned'); } }
  /* up the big tree, out of reach */
  climb(a, n = 0) { const P = PERCH[this.biome]; this.go(a, P[0], P[1], .75, 'rest', () => { a.perch = a.tree = 1; a.liftTo = P[2] * Math.max(1, this.v / .8) - n * 34; a.wait = 1e9; a.dir = 0; }); a.tx = P[0]; a.td = P[1]; a.up = 1; }
  /* carry one to the pile and bury it: the pile grows as it lands */
  haul(a, item, x, d, spd, then = 'eat', cb) { this.go(a, x, d, spd, then, () => { a.carry = 0; a.wait = 1.6; cb && cb(); }); a.carry = item; }
  tail(s) { return s.kind === 'you' ? this.S.parts.tail : s.look.tail; }
  stow(a, cb) { const s = a.x > PILE[0] ? 1 : -1; this.haul(a, LOAD[this.biome], PILE[0] + s * .15, PILE[1] + .02, .62, 'eat', () => { a.dir = s > 0 ? 4 : 0; a.wait = 1.1; a.dig = 1; this.dirt(PILE); const [x, y] = this.pos({ x: PILE[0], d: PILE[1] }), N = NUT[this.biome]; for (let i = 0; i < 5; i++) this.bit(x + s * 16, y - 12, -s * (18 + i * 9), -60 - i * 9, N[i % 2], y - 1, .5, 0, 4); this.onSound('dig'); cb && cb(); }); }
  dirt(p, n = 14) { const [x, y] = this.pos({ x: p[0], d: p[1] }), G = GROUND[this.biome]; for (let i = 0; i < n; i++) this.bit(x + (Math.random() - .5) * 14, y - 1, (Math.random() - .5) * 90, -40 - Math.random() * 60, i % 2 ? G.c : G.b, y + 3, 1, 0, i % 3 ? 2 : 4); }
  /* what this turn has lying about: it grows in, waits for somebody, and is taken or left */
  lay(c) {
    const o = this.lot, far = c && ART.prop?.far(c.id); if (o && o.id === c?.id) { o.st = 'full'; return; }
    if (o && !c) { if (!o.end) { o.end = 1; o.st = 'gone'; this.after(o.took ? 1.4 : 4, () => { o.out = 1; }); } return; } if (!c || !ART.prop) return;
    let x = .5, d = .5, best = -1; if (!far) for (const [u, v] of [[.5, .46], [.36, .5], [.64, .5], [.44, .66], [.6, .68], [.3, .72], [.7, .62]]) { let q = 1; for (const b of [...this.plants, ...this.agents, ...(this.pile > .6 ? [{ x: PILE[0], d: PILE[1] }] : [])]) if (!b.gone && !b.dead) q = Math.min(q, Math.hypot(b.x - u, (b.d - v) * .7) / (b.ring ? 1.3 : 1)); if (q > best) { best = q; x = u; d = v; } }
    this.lot = { id: c.id, far, x, d: far ? -.06 : d, k: 0, st: 'full' }; if (!far) for (const b of this.agents) if (this.free(b) && Math.abs(b.x - x) < .17 && Math.abs(b.d - d) < .2) { const q = this.room(b); this.go(b, q[0], q[1], .16, 'idle'); }
  }
  /* an apex hunter moves in: the light sinks, the ground shakes under its steps, it walks to the middle and calls, and everybody jumps */
  enter(id) {
    const a = this.agents.find(b => b.sp === id && !b.gone && !b.dead), s = this.S.sp.find(q => q.id === id); if (!a || this.hero) return 0; const side = a.x > .5 ? 1 : -1, quiet = this.soft || this.calm, x = .5 + side * .06, d = (this.H - this.hz) * this.k < 220 ? .88 : .48;
    for (const b of this.agents) if (b !== a && !b.gone && !b.dead && !b.perch && !b.nap && b.d > 0) { b.show = b.one = null; if (Math.abs(b.x - x) < .26 && Math.abs(b.d - d) < .3 || b.d > d && Math.abs(b.x - x) < .2) { const q = b.x < x ? -1 : 1; this.go(b, x + q * (.3 + Math.random() * .08), clamp(b.d, .2, .8), .4, 'idle'); } else { b.st = 'idle'; } b.wait = 4; }
    this.star2 = { a, t: 3.6 }; this.cue = 6; this.darkTo = .56; this.moodTo = .8; Object.assign(a, { x: side > 0 ? 1.14 : -.14, d, nap: 0, one: null, show: null }); for (let i = 0; i < 3; i++) this.after(.15 + i * .34, () => { this.onSound('step'); if (!quiet) this.shake = 2.5; });
    this.go(a, x, d, .62, 'idle', () => { a.busy = 0; a.wait = 4; a.dir = 1; a.one = act('call', 1.6); this.onSound('growl'); this.after(.25, () => { this.onVoice(id, 'alarm'); if (!quiet) this.shake = 5; const l = this.agents.filter(b => b !== a && b.d > 0); for (const b of l) if (/idle|eat/.test(b.st)) b.dir = b.x < a.x ? 0 : 4; this.jump(l, 9); }); this.after(1.7, () => { this.darkTo = 0; this.moodTo = this.eyes === 2 ? .45 : 0; }); });
    this.after(3.4, () => { this.darkTo = 0; }); this.onEnter(s); return 2.9;
  }
  /* ---------- small scenes ----------
     a pose held for a while by somebody standing still. Walking off, being chased or any short act ends it */
  show(a, k, T, dir, off = 0) { if (!a || a.dead || a.gone || a.nap || a.perch || a.d < 0 || !/idle|rest|eat/.test(a.st)) return; a.st = 'idle'; a.show = { k, T, t: 0, off }; a.wait = Math.max(a.wait, T + .4 + Math.random()); a.habit = Math.max(a.habit || 0, T + 3); if (dir !== undefined) a.dir = dir; }
  free(a) { return a.st === 'idle' && !a.show && !a.one && !a.busy && !a.morph && !a.nap && !a.perch && !a.tree && !a.gone && !a.dead && !a.hid && a.d > .02 && !(a.lift > 3); }
  /* b walks up beside a, they turn to each other and do their part */
  meet(a, b, ka, kb, T, spd = .1) { const w = ((a.hw || 24) + (b.hw || 24)) * .92 / this.W, m = (b.hw || 24) / this.W, s = a.x + w > 1 - m ? -1 : a.x - w < m ? 1 : b.x < a.x ? -1 : 1; a.wait = Math.max(a.wait, 7); this.go(b, a.x + s * w, a.d + .02, spd, 'idle', () => { if (!this.free(a) || Math.abs(a.x - b.x) > w * 1.5) { if (!a.show) a.wait = Math.min(a.wait, 1); return; } a.wait = 0; this.show(a, ka, T, s > 0 ? 0 : 4); this.show(b, kb, T, s > 0 ? 4 : 0, .5); }); }
  /* who is in the mood for what: at most two scenes at once, never the same one twice running */
  stage(dt) {
    const S = this.S; if (!S || S.show0 || S.over || this.hero || this.busy || this.eyes === 2 || (this.cue = (this.cue ?? 2) - dt) > 0) return; this.cue = 3.2 + Math.random() * 2.6; if (this.agents.filter(a => a.show).length > 2) return;
    const l = this.agents.filter(a => a.kind !== 'bug' && a.kind !== 'para' && this.free(a) && !S.sp.find(s => s.id === a.sp)?.look?.bug), sp = a => S.sp.find(s => s.id === a.sp), T = SIM.envOf(S).temp, C = [], add = (w, k, f) => { if (k !== this.cued) C.push([w, k, f]); }, any = q => q[Math.random() * q.length | 0], near = (a, q) => q.filter(b => b !== a && b.sp === a.sp && Math.abs(b.x - a.x) < .5 && Math.abs(b.d - a.d) < .5).sort((m, n) => Math.abs(m.x - a.x) + Math.abs(m.d - a.d) - Math.abs(n.x - a.x) - Math.abs(n.d - a.d))[0];
    const bad = l.filter(a => sp(a) && SIM.exposure(sp(a).t, T) > 0), cold = T < 0 ? bad : [], hot = T > 0 ? bad : [], poor = l.filter(a => /hungry|wounded/.test(this.moods?.get(a.sp) || '')), small = l.filter(a => a.grow < .95), big = l.filter(a => a.grow >= .95);
    if (cold.length) add(4, 'shiver', () => cold.sort(() => Math.random() - .5).slice(0, 2).forEach((a, i) => this.after(i * .3, () => this.show(a, 'shiver', 2.6)))); if (hot.length) add(4, 'pant', () => this.show(any(hot), 'pant', 2.8)); if (poor.length) add(4, 'tired', () => this.show(any(poor), 'tired', 4));
    for (const y of small) { const p = near(y, big), f = near(y, small); if (p) add(5, 'feed', () => this.meet(p, y, 'feed', 'beg', 3.6, .16)); if (f || p) add(3, 'play', () => this.meet(f || p, y, 'play', 'play', 3, .16)); }
    if (big.length) { const a = any(big), b = near(a, big); if (b && !poor.includes(a)) add(2.5, 'groom', () => this.meet(a, b, 'rest', 'groom', 4)); add(2, 'sniff', () => this.show(a, 'sniff', 1.8)); }
    if (!C.length) return; let q = Math.random() * C.reduce((n, c) => n + c[0], 0); const c = C.find(c => (q -= c[0]) <= 0) || C[0]; this.cued = c[1]; c[2]();
  }
  /* far away, somebody else's herd is on the move */
  pass(dt) { if (this.trek) { const h = this.trek; h.x += h.v * dt * (this.W + 90) / 26; if (h.x < -90 || h.x > this.W + 90) { this.trek = null; this.next2 = 30 + Math.random() * 30; } return; } if (!/forest|desert|mountain/.test(this.biome) || this.H < 340 || this.calm || !ART.prop || !this.S || this.S.show0 || (this.next2 = (this.next2 ?? 9) - dt) > 0) return; const v = Math.random() < .5 ? 1 : -1; this.trek = { i: Math.random() * 4 | 0, v, x: v > 0 ? -80 : this.W + 80 }; }
  cheer(a) { if (!a.dead && !a.gone && !a.one && !(a.lift > 3) && /idle|eat/.test(a.st)) a.one = act('victory'); }
  jump(q, n = 1) { q.filter(a => !a.dead && !a.gone && !a.nap && !a.one && !a.perch && !a.target && !(a.lift > 3) && /idle|eat|rest/.test(a.st)).slice(0, n).forEach(a => { a.one = act('startle'); }); }
  shakeOff() { this.agents.filter(a => !this.S.sp.find(s => s.id === a.sp)?.look?.bug && this.free(a)).slice(0, 5).forEach((a, i) => this.after(i * .16, () => { if (this.free(a)) a.one = act('shake'); })); }
  /* everyone else has a life too: they graze, and hunt one another when nobody is after you */
  wild(S, quiet) {
    const sp = id => S.sp.find(q => q.id === id), free = this.agents.filter(a => a.kind !== 'you' && !a.gone && !a.dead && !a.busy && !a.prey && !a.nap && a.st !== 'chase'); let hunted = !quiet;
    for (const a of free.sort((p, q) => (q.kind === 'carn') - (p.kind === 'carn'))) { const A = sp(a.sp); if (!A || a.prey || a.busy) continue;
      if (!hunted && /carn|omni/.test(a.kind) && Math.random() < .5) { const v = free.find(b => b !== a && !b.prey && b.sp !== a.sp && sp(b.sp) && SIM.eats(S, A, sp(b.sp)) && SIM.access(S, A, sp(b.sp)) >= .5); if (v) { hunted = v.prey = a.busy = 1; this.after(.15, () => a.dead || v.dead || this.chase(a, v, .6, Math.random() < .6, false)); continue; } }
      if (a.kind !== 'carn') this.after(Math.random() * .4, () => a.dead || a.busy || a.prey || this.graze(a, .34, 1)); } }
  graze(a, spd = .1, clear) { const herd = this.herd(), far = p => clear ? -Math.min(...herd.map(h => Math.hypot(p.x - h.x, (p.d - h.d) * .8)), Math.hypot(p.x - PILE[0], p.d - PILE[1])) : Math.abs(p.x - a.x) + Math.abs(p.d - a.d), ok = this.plants.filter(p => !p.die && p.d > .05), own = ok.filter(p => !this.crowd(a, p.x + (p.x < .5 ? .1 : -.1), p.d + .1)), l = (own.length ? own : ok).sort((m, n) => far(m) - far(n)), p = l[Math.random() * Math.min(clear ? 2 : 3, l.length) | 0]; if (!p) return; const s = p.x < .3 ? 1 : p.x > .7 ? -1 : a.x > p.x ? 1 : -1; this.go(a, p.x + s * (a.hw || 24) * 1.25 / this.W, clamp(p.d + .1, .1, 1), spd, 'eat', () => { a.dir = s > 0 ? 4 : 0; a.wait = 2.2; this.crumbs(p, this.S); }); }
  /* Act out one turn's report; returns the seconds it needs. Four beats, each easy to follow: everyone feeds,
     the hunters come, the young arrive, and then the light moves on. */
  play(R, S) {
    this.S = S; const you = this.herd(), hunters = R.eatenBy.filter(e => e.n >= .12).sort((a, b) => b.n - a.n).slice(0, 2), hunt = hunters.length > 0, Y = S.sp[0], ab = SIM.abil(S, Y), sp = id => S.sp.find(q => q.id === id);
    const ate = R.ate.slice().sort((a, b) => b.food - a.food).slice(0, 4), tot = ate.reduce((n, x) => n + x.food, 0) || 1, muts = R.events.filter(e => e.type === 'mut'); this.marks = []; this.said.clear(); this.taken = []; for (const e of muts) this.held.add(e.id);
    const busyTurn = R.stash > .5 || R.stash < -.5 || ate[0] && ate[0].kind !== 'plant', late = hunt ? 1.72 + (hunters.length - 1) * .6 : busyTurn ? 1.4 : R.action === 'breed' && you.length > 1 ? 1.75 : 1.15; let done = 0, perched = 0;
    for (const a of this.agents) if (!a.gone) { a.busy = a.prey = a.marked = a.target = a.why = a.up = a.carry = a.dig = a.dived = 0; }
    const lot = this.lot && !this.lot.end ? this.lot : null, took = lot && globalThis.RULES?.CHANCES?.[lot.id]?.act.includes(R.action); if (took) lot.took = 1;
    you.forEach((a, i) => {
      const last = i === you.length - 1; if (a.perch && !(R.action === 'hide' && ab.climb)) { a.perch = 0; a.liftTo = 0; }
      if (took && !i && !lot.far) { const s = a.x > lot.x ? 1 : -1; this.go(a, lot.x + s * ((a.hw || 24) + 12) / this.W, lot.d + .02, .5, R.action === 'hide' ? 'rest' : 'eat', () => { a.dir = s > 0 ? 4 : 0; a.wait = 1.6; if (R.action !== 'feed') this.show(a, 'sniff', 1.4, a.dir); this.after(.7, () => { lot.st = 'gone'; }); }); return; }
      if (last && R.stash < -.5) { const s = a.x > PILE[0] ? 1 : -1; this.go(a, PILE[0] + s * .15, PILE[1] + .02, .6, 'eat', () => { a.dir = s > 0 ? 4 : 0; a.wait = 1.6; a.dig = 1; this.dirt(PILE, 20); this.pile = S.cache; this.onSound('dig'); this.say(a, `Dug up ${Math.round(-R.stash)}`, 'food'); }); return; }
      if (R.action === 'hide' && ab.climb && Y.t.size <= 4 && perched < Math.min(2, you.length - (hunters.some(h => h.n >= .45) ? 1 : 0))) { if (!a.perch) this.climb(a, perched); perched++; return; }
      if (last && R.stash > .5 && ab.hoard && (you.length > 1 || ate.length === 0 || S.turn % 2)) { this.stow(a, () => { this.pile = S.cache; this.say(a, `Buried ${Math.max(1, Math.round(R.stash))}`, 'food'); }); return; }
      if (R.action === 'hide' && i % 3 !== 1) { const q = this.own(a, this.plants.filter(p => !p.die).map(p => [p.x + (p.x < .5 ? .07 : -.07), Math.max(0, p.d - .03)])) || this.room(a); { this.go(a, q[0], q[1], .4, 'rest', () => { this.mark(a, 'sleep'); if (ab.dig) { a.st = 'eat'; a.dig = 1; a.wait = 1; this.dirt([a.x, a.d], 10); this.after(.9, () => { if (a.st === 'eat') { a.st = 'rest'; a.wait = 3; } }); } else a.snug = 1; }); return; } }
      if (R.action === 'roam' && i % 3 !== 1) { if (this.swims(a) && !i) { this.dip(a, .5); return; } const q = this.room(a); if (ab.fly) a.liftTo = 40; this.go(a, q[0], q[1], .5, 'idle'); this.after(.8, () => { if (a.dead || a.st === 'flee') return; const q = this.room(a); this.go(a, q[0], q[1], .46, 'idle'); }); return; }
      if (R.action === 'breed' && i % 2 && you[i - 1]) { const m = you[i - 1], q = m.x < .5 ? .2 : -.2; this.haul(a, GIFT[S.diet] || 'leaf', m.x + q, m.d, .38, 'idle', () => { a.dir = q > 0 ? 4 : 0; this.mark(a, 'heart'); if (!m.dead && !m.target && !a.target) { this.show(a, 'court', 1.5, a.dir); this.show(m, 'court', 1.5, q > 0 ? 0 : 4, .5); } if (!m.dead) { this.mark(m, 'heart'); m.dir = q > 0 ? 0 : 4; m.st = 'idle'; m.wait = 2; } }); return; }
      let q = ((i + .5) / you.length) * tot, e = ate[0]; for (const x of ate) { if ((q -= x.food) <= 0) { e = x; break; } } if (!e) return;
      if (e.kind === 'plant') { const c = this.plants.filter(p => p.sp === e.id && !p.die).sort((m, n) => Math.abs(m.x - a.x) + Math.abs(m.d - a.d) - Math.abs(n.x - a.x) - Math.abs(n.d - a.d)), p = c[i % (c.length || 1)], near = p && (p.x < .3 ? 1 : p.x > .7 ? -1 : a.x > p.x ? 1 : -1), up = this.tall(p) && (ab.climb || ab.fly) ? 18 : 0; const spot = p && (this.own(a, [near, -near].flatMap(s => [.1, .34, .58].map(e => [p.x + s * (a.hw || 26) * (up ? .8 : 1.25) / this.W, clamp(p.d + e, .05, 1)])).filter(q => q[0] > .12 && q[0] < .88).slice(0, up ? 1 : 6)) || this.room(a)); if (p) this.go(a, spot[0], spot[1], .46, 'eat', () => { a.dir = a.x > p.x ? 4 : 0; a.liftTo = up; if (up && !a.fly) a.tree = 1; for (let j = 0; j < 3; j++) this.after(j * .24, () => a.dead || a.st !== 'eat' || (this.crumbs(p, S, up), i || this.onSound('munch'))); }); }
      else { let v = this.agents.filter(b => b.sp === e.id && !b.dead && !b.gone && !b.prey)[0]; if (!v && !done) v = this.spawn(sp(e.id), a.x > .5 ? -.08 : 1.08, a.d); done = 1; if (v) { v.prey = 1; v.nap = 0; if (v.fly && (ab.fly || ab.leap)) v.liftTo = 62; this.chase(a, v, .55, e.n > .3 || i === 0, true, () => i || this.after(.5, () => this.cheer(a))); } else { const q = this.room(a, a.x, a.d, .7); this.go(a, q[0], q[1], .3, 'idle'); } }
    });
    const net = Math.round(R.net ?? R.gained); if (net) this.after(.7, () => { const l = this.herd(), v = l.find(a => !a.target && !a.up) || l.find(a => !a.target) || l[0]; v && this.float(v, `${net < 0 ? '−' : '+'}${Math.abs(net)} food`, 'food'); });
    hunters.forEach((h, hi) => { const T = .72 + hi * .6, s = sp(h.id); let a = this.agents.find(b => b.sp === h.id && !b.gone && !b.busy && !b.dead && !b.prey); if (!a && s) a = this.spawn(s, hi ? 1.15 : -.15, .5); if (!a) return; a.busy = 1; a.nap = 0; const kill = h.n >= .45; let v, why;
      const pickV = () => { const l = this.herd().filter(b => !b.marked && !(kill && (b.perch || b.up))).sort((m, n) => Math.abs(m.x - a.x) - Math.abs(n.x - a.x)); return l[0] || this.herd().find(b => !b.marked) || this.herd()[0]; };
      this.after(T - .68, () => { v = pickV(); if (!v) return; v.target = 1; if (kill) v.marked = 1; why = kill ? '' : this.excuse(v, a); if (a.fly) a.liftTo = 44; this.go(a, v.x + (a.x > v.x ? .3 : -.3), v.d, .42, 'idle'); });
      this.after(T, () => { if (!v || v.dead) return; if (why === 'hide') { /* it walks straight past */ v.st = 'rest'; v.wait = 2; this.mark(a, 'ask', 1); this.go(a, v.x + (a.x > v.x ? -.3 : .3), clamp(v.d + .12, 0, 1), .3, 'idle', () => { a.busy = 0; }); this.after(.35, () => this.say(v, 'Not seen')); return; }
        this.mark(v, 'alert', .6); this.mark(a, 'alert', .4); if (!v.one && !v.perch) v.one = act('startle', .24); this.jump(this.herd().filter(b => b !== v)); this.onSound('alert'); this.after(.16, () => this.onVoice(v.sp, 'alarm')); });
      this.after(T + .22, () => { if (!v || v.dead || why === 'hide') return; a.why = why; if (why === 'armor') { v.one = act('block', 1.6); v.st = 'idle'; } this.chase(a, v, .3, kill, true, () => { a.busy = 0; const n = Math.round(h.n); if (n > 0 && kill) { this.float(v, `−${n}`, 'loss'); this.after(.5, () => this.cheer(a)); } }); if (!kill && (why === 'armor' || why === 'toxin') || v.perch) { v.st = v.perch ? 'rest' : 'idle'; v.wait = 2; v.dir = a.x > v.x ? 0 : 4; } if (a.fly && !v.lift) a.liftTo = 0; }); });
    this.wild(S, !hunt); if (R.hunt) this.raid(R.hunt, S, late);
    const other = Math.round(R.hunger + R.exposure); if (other > 0) this.after(late - .15, () => { const cold = R.exposure > R.hunger ? R.temp < 0 ? '#d8ecff' : '#ffb070' : '#d8ccb8', l = this.herd(), v = l[l.length - 1]; if (!v) return; this.float(v, `−${other}`, 'loss'); if (l.length > 1 || S.over) { this.shatter(v, null, cold); v.dead = 1; this.onSound('fade'); } else this.puff(v, cold, 12); });
    this.after(late, () => { this.agents = this.agents.filter(a => !a.dead); const n = Math.round(R.born), l = this.herd(), m = l[0]; this.sync(S); if (n > 0 && m) { this.float(m, `+${n}`, 'born'); this.onSound('born'); this.after(.32, () => this.onVoice(m.sp, 'young')); for (const a of l.slice(0, 2)) { this.mark(a, 'heart'); a.hop = 1; } this.after(1, () => { const h = this.herd(), y = h.find(a => a.grow < .95), p = y && h.filter(a => a.grow >= .95 && this.free(a)).sort((a, b) => Math.abs(a.x - y.x) - Math.abs(b.x - y.x))[0]; if (p && this.free(y) && !this.hero) { this.cue = 5; this.cued = 'feed'; this.meet(p, y, 'feed', 'beg', 3.6, .2); } }); } });
    this.after(late - .45, () => { this.todTo = S.turn; });
    muts.forEach((e, i) => this.after(late + .1 + Math.min(i, 2) * .18, () => { this.held.delete(e.id); let k = 0; for (const b of this.agents) if (b.sp === e.id && !b.gone && !b.dead) { b.glow = .7; b.hop = 1; this.puff(b, '#c8a0ff', 14, 1); if (!k) this.float(b, `${globalThis.DATA.TRAITS[e.trait][0]} ${e.amt > 0 ? '+' : '−'}${Math.abs(e.amt)}`, 'mut'); k = 1; } for (const p of this.plants) if (p.sp === e.id) { this.puff(p, '#c8a0ff', 6, 1); k = 1; } if (k) this.onSound('mutate'); }));
    for (const e of R.events) if (e.type === 'weather') this.after(late + .15, () => { this.wx = e.id; this.banner(e.id); });
    if (lot && !took) this.after(late - .2, () => { if (!S.chance || S.chance.id !== lot.id) lot.st = 'taken'; });
    this.after(late + .2, () => { const wet = /rain|tide|blizzard/.test(this.wx || ''); this.wx = S.weather ? S.weather.id : null; if (wet && !this.wx) this.after(.7, () => this.shakeOff()); for (const a of this.agents) a.busy = a.marked = a.prey = a.why = 0; });
    return late + .6;
  }
  /* a change takes hold: light gathers from the ground, then bursts */
  leap(a) { a.dir = 1; a.one = act('hop', .48); }
  evolve(col) { for (const a of this.herd()) { a.st = 'idle'; a.wait = 2; this.leap(a); const [x, y] = this.pos(a); for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, up = i % 2; this.bit(x + cos(q) * (up ? 24 : 6), y + sin(q) * 6 - (up ? 0 : 14), up ? 0 : cos(q) * 60, up ? -46 - Math.random() * 40 : sin(q) * 46 - 20, i % 5 ? col : '#ffffff', y + 8, up ? .8 : .6, 1); } } this.blaze(.12); }
  /* the founders' stage: one walks in, large, does as it likes, and walks off when another is called. Those still to come are a shape with eyes */
  invite(G, size, dark, side = 1) {
    G.hid ||= ++Scene.n; const old = this.guest; if (old) { this.leaver = this.calm ? null : { ...old, tx: side > 0 ? -.35 : 1.35, st: 'go', v: 1.15 }; }
    const g = this.guest = { G, dark, sc: 1, x: this.calm ? .5 : side > 0 ? 1.3 : -.3, tx: .5, v: .8, st: this.calm ? 'idle' : 'go', t: 0, p: 0, wait: 2.4, fly: G.parts?.arms === 'wing' && !dark };
    const s = creature(G, { a: 'idle', p: .15 }, bodyScale(size), { dir: 1 }), y = this.H * .9; g.sc = bodyScale(size) * clamp(Math.min((y - 78 / this.css) * .82 / (s.h * 2), this.W * .5 / (s.w * 2)), 1, 3.2);
  }
  parade(dt) { for (const g of [this.guest, this.leaver]) { if (!g) continue; g.t += dt; const d = g.tx - g.x;
      if (g.st === 'go') { g.p = (g.p + dt * (g.v > 1 ? 2.2 : g.v > .3 ? 1.8 : 1.1)) % 1; g.dir = d > 0 ? 0 : 4; g.x += clamp(d, -g.v * dt, g.v * dt); if (Math.abs(d) < .004) { g.st = 'idle'; g.dir = d > 0 ? 1 : 3; g.wait = 2.6 + Math.random() * 2; if (g === this.leaver) { this.leaver = null; continue; } if (g.v > .3 && !g.dark) { g.one = 0; } } }
      else if (g.one !== undefined) { g.one += dt; if (g.one > .62) g.one = undefined; } else { g.p = (g.p + dt * .45) % 1; if (!this.calm && (g.wait -= dt) <= 0) { g.st = 'go'; g.v = .13; g.tx = g.x > .5 ? .36 + Math.random() * .06 : .58 + Math.random() * .06; } } } }
  /* the fitting room: one of yours steps up close and large, and wears a change before anyone commits to it. low: css px where it stands */
  /* a big animal gets a wider view (it is drawn up to 1.7 times this size in front), until the player picks their own */
  roomy() { const S = this.S; if (!S || !this.W || this.hero) return; const s = creature(this.look(S, S.sp[0]), { a: 'idle', p: 0 }, bodyScale(S.sp[0].t.size), { dir: 1 }), f = this.k / this.k0, z = clamp(Math.min(this.H * f * .15 / s.h, this.W * f * .17 / s.w), .5, 1); if (Math.round(this.k0 * z) !== this.goal) { this.zoom = z; this.resize(); } }
  model(G, list, low) { if (this.goal > this.k0) { this.zoomWas = this.zoom; this.zoom = 1; this.kv = this.k0; this.resize(); } const old = this.hero, a = old?.a || this.herd().sort((p, q) => Math.abs(p.x - .5) - Math.abs(q.x - .5))[0], y = low / this.css - 13, top = 44 / this.css; const h = this.hero = { a, y, cur: G, list: [G, ...list], t: old ? 1 : 0, k: old?.k }; if (!h.k) { h.k = 1.9; const s = this.big(h, G, 0); h.k = clamp(1.9 * Math.min((y - top) * .8 / (s.h * 2), this.W * .56 / (s.w * 2)), 1.05, 2.5); }
    if (!old) for (const b of this.agents) if (!b.gone && !b.dead && !b.perch && !b.nap && b !== a) { const s = b.x < .5 ? -1 : 1; b.busy = 0; this.go(b, .5 + s * .38, clamp((y - 10 - this.yOf(0)) / this.deep() * (.2 + Math.random() * .7), 0, .8), .5, 'idle', () => { b.dir = s < 0 ? 0 : 4; b.wait = 6; }); } }
  big(h, G, f) { G.hid ||= ++Scene.n; return this.spr(`h${G.hid}.${h.k.toFixed(2)}.${f}`, () => creature(G, { a: 'idle', p: f / 6 }, bodyScale(this.S.sp[0].t.size) * h.k, { dir: 1 })); }
  /* what is new on b, compared with a, when both stand on the same spot: how much of the animal, where, and its outline */
  delta(a, b) {
    const A = a.A.data, B = b.A.data, W = b.w, H = b.h, u = b.up || 1, m = new Uint8Array(W * H), dx = Math.round(a.ox - b.ox), dy = Math.round(a.oy - b.oy + ((a.ground || 0) - (b.ground || 0)) / u); let all = 0, n = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (!B[i + 3]) continue; all++; const X = x + dx, Y = y + dy, j = (Y * a.w + X) * 4, was = X >= 0 && Y >= 0 && X < a.w && Y < a.h && A[j + 3]; if (!was || Math.abs(A[j] - B[i]) + Math.abs(A[j + 1] - B[i + 1]) + Math.abs(A[j + 2] - B[i + 2]) > 90) m[y * W + x] = 1; }
    /* a body that shifts by a pixel leaves thin seams all along its edges: only solid patches count, and only the main ones */
    const N8 = [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1], core = new Uint8Array(W * H), k = new Uint8Array(W * H), tag = new Int32Array(W * H), size = [0]; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (m[i] && N8.every(d => m[i + d])) core[i] = 1; }
    for (let i = 0; i < W * H; i++) if (core[i] && !tag[i]) { const id = size.length, st = [i]; tag[i] = id; let c = 0; while (st.length) { const p = st.pop(); c++; for (const d of N8) if (core[p + d] && !tag[p + d]) { tag[p + d] = id; st.push(p + d); } } size.push(c); }
    const top = Math.max(...size); for (let i = 0; i < W * H; i++) if (core[i] && size[tag[i]] >= top * .3) { k[i] = 1; for (const d of N8) k[i + d] = 1; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (k[y * W + x]) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const e = canvas(W * u, H * u), g = e.getContext('2d'); g.fillStyle = '#fff6c8'; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!k[i] && (k[i - 1] || k[i + 1] || k[i - W] || k[i + W])) g.fillRect(x * u, y * u, u, u); }
    return { share: n / Math.max(1, all), n, cx: (x0 + x1 + 1) / 2 * u, cy: (y0 + y1 + 1) / 2 * u, edge: e };
  }
  /* a small change gets a close-up: the camera steps in on the new part, its outline beats twice, and it steps back */
  closeUp(h, G) {
    const f = (g, k) => { const o = h.k; h.k = k; const q = this.big(h, g, 0); h.k = o; return q; }, one = this.delta(f(h.list[0], h.k), f(G, h.k)); if (!one.n || one.share > .3) return null;
    const k = h.k * clamp(1.15 + (.3 - one.share) * 2, 1.15, 1.5), b = f(G, k); return { s: b, d: this.delta(f(h.list[0], k), b), k };
  }
  tryOn(G, rar) { const h = this.hero; if (!h || (h.next || h.cur) === G) return; h.next = G; h.m = 0; h.shot = null; h.pop = 0; h.rar = rar || 0; }
  /* the in-between bodies of every card on the table, one drawing at a time while the player reads */
  oven(G0, list, z0, z1) { this.baked = { j0: same(G0), G0, z0, l: list.map((G, i) => ({ G, z: z1[i], j: same(G), n: 0 })) }; }
  bake() { const B = this.baked; if (!B || !this.hero || this.calm) return; const on = this.hero.next || this.hero.cur, q = B.l.find(q => q.G === on && q.n < 13) || B.l.find(q => q.n < 13); if (q) ART.morph(B.G0, q.G, q.n++ / 12, { size0: B.z0, size1: q.z, z: 1.08, dir: 1 }); }
  between(M, K, n) { if (!M.pair) { const B = this.baked, q = B && B.z0 === K.size && B.j0 === same(K.L) && B.l.find(q => q.z === M.K.size && q.j === same(M.K.L)); M.pair = q ? [B.G0, q.G] : [K.L, M.K.L]; } return ART.morph(...M.pair, n / 12, { size0: K.size, size1: M.K.size, z: 1.08, dir: 1 }); }
  /* the old skin stays on the ground for three turns */
  slough(a, S, from) { const s = a.x > .5 ? -1 : 1; this.husk = { x: a.x + s * .22, d: clamp(a.d - .05, .16, .9), from, turn: S.turn, k: 1 }; }
  /* everyone changes at once: a flicker between what they were and what they are, then the reveal */
  change(S, col, cb, odd, shed) { const old = this.seen(S, S.sp[0]); const id = S.sp[0].id, K = { v: this.ver(S, S.sp[0]), L: this.look(S, S.sp[0]), size: S.sp[0].t.size }, H = this.herd(), T = odd ? 1.7 : 1.2, C2 = odd ? '#7affd0' : '#ffffff'; for (const a of H) { a.st = a.perch ? 'rest' : 'idle'; a.wait = 3; a.dir = 1; a.one = null; a.liftTo = a.perch ? a.liftTo : 0; a.morph = { t: 0, T, K }; }
    this.darkTo = odd ? .45 : .25; /* a mutation winds up first: two strands of light turn about each animal */
    if (odd) for (let n = 0; n < 26; n++) this.after(n * .045, () => { for (const a of H) { if (a.dead) continue; const [x, y] = this.pos(a), h = 6 + n * 1.9; for (const s of [0, 1]) { const q = n * .52 + s * Math.PI; this.bit(x + cos(q) * 26, y - h + sin(q) * 5 - (a.lift || 0), 0, -7, s ? col : C2, 1e4, .55, 1, 4); } } });
    this.after(T, () => { this.held.delete(id); this.darkTo = 0; this.blaze(odd ? .22 : .18); this.shake = odd ? 4 : 2; if (shed) { const a = H.find(b => !b.dead && !b.perch && b.d > 0) || H[0]; if (a) this.slough(a, S, old); } for (const a of H) { a.morph = null; if (a.dead) continue; a.glow = .4; a.perch ? a.hop = 1 : this.leap(a); const [x, y] = this.pos(a), N = odd ? 54 : 34; for (let i = 0; i < N; i++) { const q = i / N * TAU, k = 46 + (i % 3) * 34; this.bit(x, y - 14 - (a.lift || 0), cos(q) * k, sin(q) * k * .6 - (i % 3 ? 6 : 50), i % (odd ? 2 : 4) ? col : C2, y + sin(q) * 16 + 5, .8 + (i % 3) * .2, 1, i % 7 ? 2 : 4); } } cb(); }); return T + (odd ? 1.7 : 1.2); }
  /* A Form: the light drains away, the animal burns down to a white shape that flickers between what it was and what it
     will be, and then it bursts out changed. Call before the look changes; cb fires at the reveal. */
  transform(S, cb) {
    this.held.add(S.sp[0].id); const h = this.herd(), a = h.sort((p, q) => Math.abs(p.x - .5) - Math.abs(q.x - .5))[0]; if (!a) { this.held.clear(); cb(); return .5; }
    for (const b of this.agents) if (b !== a && !b.gone) { if (b.perch) continue; b.liftTo = 0; const s = b.x < .5 ? -1 : 1; this.go(b, .5 + s * .34, b.kind === 'you' ? clamp(b.d, .3, .9) : b.d * .5, .5, 'idle', () => { b.dir = s < 0 ? 0 : 4; b.wait = 3; }); }
    this.go(a, .5, .55, .9, 'idle', () => { a.dir = 1; a.wait = 4; }); this.darkTo = .6; const C = ['#fff0a0', '#ffb84a', '#ffffff'];
    for (let j = 0; j < 16; j++) this.after(.25 + j * .07, () => { const [x, y] = this.pos(a); for (let i = 0; i < 4; i++) { const q = Math.random() * TAU, R = 60 + Math.random() * 50; this.bit(x + cos(q) * R, y - 16 + sin(q) * R * .7, -cos(q) * R * 2.4, -sin(q) * R * 1.7, C[i % 3], 1e4, .4, 1); } });
    this.after(.45, () => { a.st = 'idle'; a.wait = 4; a.dir = 1; a.one = null; const O = this.seen(S, S.sp[0]); a.shed = O; a.morph = { t: 0, T: 2, K: { v: this.ver(S, S.sp[0]), L: this.look(S, S.sp[0]), size: S.sp[0].t.size } }; });
    this.after(2.45, () => { a.morph = null; this.slough(a, S, a.shed); this.held.delete(S.sp[0].id); this.darkTo = 0; this.dark = .25; this.blaze(.26); this.shake = 5; this.hold = .1; a.hop = 1; a.glow = .5; this.beam = { x: a.x, d: a.d, t: 1.6, gold: 1 }; const [x, y] = this.pos(a); for (let i = 0; i < 90; i++) { const q = i / 90 * TAU, k = 60 + (i % 3) * 55; this.bit(x, y - 14, cos(q) * k, sin(q) * k * .6 - (i % 3 ? 0 : 70), C[i % 3], y + sin(q) * 24 + 6, .9 + (i % 4) * .25, 1, i % 9 ? 2 : 4); } for (const b of this.herd()) if (b !== a) { b.glow = .6; b.hop = 1; this.mark(b, 'heart', 1.4); } cb(); });
    return 3.95;
  }
  /* a panel is about to cover the lower part: make room for one another */
  spread() { const G = (this.H - this.hz) * .76; for (const a of this.agents) { if (a.gone || a.dead || a.perch || a.nap || a.st === 'chase') continue; if (this.agents.some(b => b !== a && !b.gone && !b.dead && Math.abs(b.x - a.x) * this.W < ((a.hw || 20) + (b.hw || 20)) && Math.abs(b.d - a.d) * G < 26)) { const q = this.room(a); this.go(a, q[0], q[1], .24, 'idle'); } } }
  /* a pack hunt. Gathering: two outlines lean in from the edges, eyes lit (drawn in draw). Striking: one steps out and the light sours */
  stalk(near, id) { this.eyes = near; if (this.eyeId !== id) this.eyeLast = null; this.eyeId = id; this.moodTo = near === 2 ? .45 : 0; if (near !== 2) return; let a = this.agents.find(b => b.sp === id && !b.gone && !b.dead); const s = this.S.sp.find(q => q.id === id); if (!a && s) a = this.spawn(s, 1.1, .3); if (!a) return; a.nap = 0; const q = this.room(a, .5, .25, .8); this.go(a, q[0], clamp(q[1], .1, .45), .3, 'idle', () => { a.wait = 6; a.dir = a.x < .5 ? 1 : 3; a.one = act('call', 1.2); this.onVoice(a.sp, 'alarm'); const g = this.herd().filter(b => this.free(b))[0]; if (g) this.show(g, 'threat', 1.8, a.x > g.x ? 0 : 4); }); this.mark(a, 'skull', 2.5); for (const b of this.herd()) if (!b.perch) this.mark(b, 'alert', 1.3); }
  /* the strike itself: a second hunter bursts from the other side. Foiled, they lose heart and trail off */
  raid(H, S, late) {
    const s = S.sp.find(q => q.id === H.id), lead = this.agents.find(a => a.sp === H.id && !a.gone && !a.dead); this.eyes = 0; this.moodTo = .7; this.shake = 3; this.onSound('growl'); this.after(.5, () => this.onVoice(H.id, 'alarm')); if (!s) return;
    const side = lead && lead.x < .5 ? 1 : -1, b = this.spawn(s, side > 0 ? 1.12 : -.12, .3); b.busy = 1;
    this.after(.5, () => { const l = this.herd().filter(v => !v.marked && !v.perch && !v.up), v = l[l.length - 1]; if (v && l.length > 1 && !H.foiled && H.n >= 3) { v.marked = 1; this.mark(v, 'alert', .5); this.chase(b, v, .55, 1, true, () => { this.shake = 4; }); } else this.go(b, side > 0 ? .12 : .88, .55, .75, 'idle'); });
    this.after(late, () => { this.moodTo = 0; if (H.foiled) { for (const a of this.agents) if (a.sp === H.id && !a.gone && !a.dead) { a.busy = 0; a.one = null; this.go(a, a.x < .5 ? .08 : .92, .06, .16, 'rest', () => { a.wait = 9; }); } const h = this.herd(); for (const a of h) if (!a.perch) this.leap(a); const k = this.agents.find(a => a.sp === H.id && !a.dead); k && this.say(k, 'Went hungry'); this.onSound('relief'); } });
  }
  /* the last few: everything goes dark but them */
  lastChance() { this.darkTo = .5; const a = this.herd()[0]; if (a) { this.beam = { x: a.x, d: a.d, t: 2.6, gold: 1 }; for (const b of this.herd()) { b.st = 'idle'; b.wait = 5; b.glow = .3; } } }
  /* back from the brink: the herd shakes it off */
  relief(big) { for (const a of this.herd()) { a.perch ? a.hop = 1 : this.leap(a); this.mark(a, 'heart', 1.5); if (big) { a.glow = .4; this.puff(a, '#ffe890', 16, 1); } } this.onSound(big ? 'relief' : 'born'); if (big) this.blaze(.14); }
  /* the last scene of a run. Won: everyone gathers while the sun comes up. Lost: the light goes, and they blow away as dust */
  finale(won) {
    const h = this.herd(); this.perilTo = 0; this.finTo = 0; this.wx = null;
    if (won) { this.todTo = Math.ceil(this.tod / 4 + .01) * 4 + .4; this.finTo = 1; h.forEach((a, i) => { a.liftTo = 0; this.go(a, .5 + (i - (h.length - 1) / 2) * .3, .5 + (i % 2) * .16, .42, 'idle', () => { a.dir = 1; a.wait = 9; a.hop = 1; this.mark(a, 'heart', 2); this.after(.7 + i * .3, () => { a.one = act('call', 1.3); }); }); }); for (const a of this.agents) if (a.kind !== 'you' && !a.gone && !a.perch) { a.busy = 0; this.go(a, a.x < .5 ? .06 : .94, a.d * .6, .3, 'idle', () => { a.wait = 9; }); }
      this.after(1.3, () => { this.beam = { x: .5, d: .56, t: 2.2, gold: 1 }; this.blaze(.2); this.party(); this.onSound('relief'); }); return 3; }
    this.darkTo = .5; this.moodTo = .8; h.forEach((a, i) => { a.st = 'rest'; a.wait = 9; a.dir = 1; this.after(.8 + i * .3, () => { this.shatter(a, null, '#d8d0f0'); a.dead = 1; this.onSound('fade'); }); }); return 2.4;
  }
  party() { const f = () => { if (!this.fest) return; const l = this.herd(), a = l[Math.random() * l.length | 0]; if (a) { a.hop = 1; this.mark(a, 'heart'); this.puff(a, ['#ffe890', '#ff9ab8', '#a8f0ff'][Math.random() * 3 | 0], 8, 1); } this.after(.7, f); }; this.fest = 1; f(); }
  banner(id) { this.onBanner?.(id); if (/rain|tide|gale/.test(id)) this.zap = .3; else if (/fire|sand|heat|blizzard/.test(id)) this.shake = 2; }
  /* newcomers with bad intentions: the light sours, the ground shakes, and they walk in together */
  invade(id) { this.moodTo = 1; this.after(2.6, () => { this.moodTo = 0; }); this.shake = 5; for (let i = 1; i < 4; i++) this.after(i * .35, () => { this.shake = 3; this.onSound('step'); }); const own = this.agents.filter(a => a.sp === id); own.forEach((a, i) => { const q = this.room(a); Object.assign(a, { x: i % 2 ? -.15 : 1.15, d: .4 + i * .2, st: 'go', tx: q[0], td: q[1], spd: .32 }); }); this.after(.7, () => { for (const a of this.herd()) { this.mark(a, 'alert', 1.3); a.hop = .6; a.dir = own[0]?.x > a.x ? 0 : 4; } }); this.after(2.6, () => this.greet(id)); }
  /* a newcomer shows what it does best */
  greet(id) { const a = this.agents.find(b => b.sp === id && !b.gone && !b.dead && !b.perch), Q = a && !this.hero && quirkOf(this.looks.get(id)?.L?.name); if (!Q || a.st === 'chase') return; a.st = 'idle'; a.dir = 1; a.show = null; a.one = { ...act('call', Q.t), k: 'quirk', n: Q.n }; a.wait = Q.t + .3; this.onVoice(id, 'call'); }
  starfall(id) { this.after(3.4, () => this.greet(id)); const x = .5, d = .42; this.moodTo = 1; this.falls = { t: 0, x, d }; for (const a of this.agents) if (a.sp === id) a.hid = 1; for (const a of this.herd()) this.mark(a, 'alert', .7);
    this.after(1, () => { this.moodTo = .35; this.blaze(.26); this.shake = 7; this.beam = { x, d, t: 3.2 }; for (const a of this.agents) if (a.sp === id) Object.assign(a, { x, d, dir: 2, st: 'idle', wait: 3, cb: null, hid: 0 }); const X = x * this.W, Y = this.yOf(d); for (let i = 0; i < 70; i++) { const q = i / 70 * TAU, r = 50 + (i % 3) * 32; this.bit(X, Y - 3, cos(q) * r, sin(q) * r * .45 - (i % 3 ? 10 : 60), i % 3 ? '#8af0e0' : GROUND[this.biome].c, Y + sin(q) * 20 + 4, 1.8, i % 3); } for (const a of this.agents) if (a.sp !== id && !a.fly && !a.gone) { a.st = 'flee'; a.away = null; a.from = { x, d }; a.tl = .8; } }); this.after(4, () => { this.moodTo = 0; }); }
  go(a, x, d, spd, then, cb) { if (a.perch) { a.perch = 0; a.liftTo = 0; } Object.assign(a, { st: 'go', tx: clamp(x, .1, .9), td: clamp(d, 0, 1), spd, then, cb, carry: 0, dig: 0, snug: 0 }); this.calmly(a); }
  /* habits are for idle moments: anything else cuts them short */
  calmly(a) { if (/quirk|call|block/.test(a.one?.k)) a.one = null; }
  /* webbed feet take to the sea */
  swims(a) { return this.biome === 'beach' && !a.fly && this.legs(a) === 'web'; }
  legs(a) { const s = this.S?.sp.find(q => q.id === a.sp); return s && (s.kind === 'you' ? this.S.parts.legs : s.look.legs); }
  /* a stroll keeps to one lane: straight across, straight down or along a diagonal, never a corner on the way */
  lane(a, [x, d]) { const G = this.deep(), dx = (x - a.x) * this.W, dy = (d - a.d) * G, X = Math.abs(dx), Y = Math.abs(dy), m = Math.min(X, Y); return Y < X * .45 ? [x, a.d] : X < Y * .45 ? [a.x, d] : [a.x + Math.sign(dx) * m / this.W, a.d + Math.sign(dy) * m / G]; }
  dip(a, spd) { this.go(a, clamp(a.x, .22, .78), 0, spd, 'idle', () => { a.wait = 9; const d = a.d, s = a.x < .5 ? 1 : -1; this.go(a, .5 + s * (.12 + Math.random() * .2), 0, .09, 'idle', () => { a.wait = 3; a.dir = s > 0 ? 0 : 4; if (d > 0) a.one = act('shake'); }); a.td = d; }); a.td = -.24 - Math.random() * .05; }
  chase(a, v, t, kill, big, cb) { this.calmly(a); Object.assign(a, { st: 'chase', v, carry: 0, dig: 0, snug: 0, tl: t, spd: .6, kill, big, cb, then: null }); if (v.st !== 'chase' && !v.perch) { v.st = 'flee'; v.away = null; v.from = a; v.tl = t; v.carry = v.dig = v.snug = 0; if (v.one?.k !== 'block') this.calmly(v); } this.part(a, v); }
  /* whoever stands about nearby gets out of the way, so the hunt reads clearly */
  part(a, v) { for (const b of this.agents) if (b !== a && b !== v && /idle|eat/.test(b.st) && !b.busy && !b.prey && !b.target && !b.perch && !b.dead && !b.gone && !b.nap && b.d > 0 && Math.abs(b.x - v.x) < .24 && Math.abs(b.d - v.d) < .32) { const q = this.room(b); this.go(b, q[0], q[1], .34, 'idle'); } }
  crumbs(p, S, up = 0) { const s = S.sp.find(q => q.id === p.sp); if (!s) return; const [x, y] = this.pos(p); for (let i = 0; i < 7; i++) this.bit(x + (Math.random() - .5) * 10, y - up - 4 - Math.random() * 8, (Math.random() - .5) * 30, -20 - Math.random() * 25, s.look.c[i % 2], y + 2 + Math.random() * 3, 1.6); }
  /* the victim comes apart into its own pixels: they burst, then stream into whoever ate it, or drift up as dust */
  shatter(v, eater, dust) { const L = v.last; if (!L) return; const s = L.s, id = s.a.getContext('2d').getImageData(0, 0, s.w, s.h).data, c = []; for (let y = 0; y < s.h; y += 2) for (let x = 0; x < s.w; x += 2) { const j = (y * s.w + x) * 4; if (id[j + 3] && id[j] + id[j + 1] + id[j + 2] > 90) c.push([x, y, id[j], id[j + 1], id[j + 2]]); }
    const n = Math.min(c.length, 150), st = c.length / n; for (let i = 0; i < n; i++) { const [x, y, r, g, b] = c[i * st | 0], dx = x - s.w / 2, dy = y - s.h / 2, k = 2.2 + Math.random() * 2; this.bits.push({ x: L.x + x, y: L.y + y, vx: dust ? dx * .4 + 6 : dx * k, vy: dust ? -8 - Math.random() * 22 : dy * k - 40, c: dust && i % 3 ? dust : `rgb(${r},${g},${b})`, floor: L.y + s.h + Math.random() * 6 - 3, life: dust ? .7 + Math.random() * .9 : 1 + Math.random() * .3, g: dust ? -6 : 150, to: eater, age: 0 }); } }
  puff(a, col, n, glow) { const [x, y1] = this.pos(a), y = y1 - (a.lift || 0); for (let i = 0; i < n; i++) { const q = Math.random() * TAU; this.bit(x + cos(q) * 4, y - 7 + sin(q) * 4, cos(q) * 34, sin(q) * 26 - 22, col, y + 2 + Math.random() * 4, glow ? .9 : 2.2, glow); } }
  bit(x, y, vx, vy, c, floor, life, glow, w) { if (this.bits.length < 420) this.bits.push({ x, y, vx, vy, c, floor, life, glow, w, g: glow ? 20 : 120 }); }

  update(dt) {
    if (this.hold > 0) { this.hold -= dt; dt *= .06; } this.mood += (this.moodTo - this.mood) * Math.min(1, dt * 3); this.dark = (this.dark || 0) + ((this.darkTo || 0) - (this.dark || 0)) * Math.min(1, dt * 5); if (this.beam && (this.beam.t -= dt) <= 0) this.beam = null; for (const m of this.marks) m.t -= dt; this.marks = this.marks.filter(m => m.t > 0 && !m.a.dead); this.voice(dt);
    this.t += dt; for (let i = 0; i < this.jobs.length; i++) if (this.jobs[i].t <= this.t) { const j = this.jobs.splice(i--, 1)[0]; j.f(); }
    if (this.tod < this.todTo) this.tod = Math.min(this.todTo, this.tod + dt * Math.max(.5, (this.todTo - this.tod) * .8));
    /* a heart you can see and hear while the species hangs by a thread */
    this.peril += (this.perilTo - this.peril) * Math.min(1, dt * 2.5); this.fin += (this.finTo - this.fin) * Math.min(1, dt * 1.5); if (this.peril > .05) { const b = this.beat; this.beat = (b + dt * 1.05) % 1; const g = q => Math.exp(-((((this.beat - q + 1.5) % 1 - .5) / .07) ** 2)); this.thump = g(.1) + .7 * g(.34); if (this.perilTo && b < .1 && this.beat >= .1) this.onSound('beat'); } else this.beat = 0;
    if (this.finTo > .1 && Math.random() < dt * 14 * this.finTo) { const l = this.herd(), a = l[Math.random() * l.length | 0]; if (a) { const [x, y] = this.pos(a); this.bits.push({ x: x + (Math.random() - .5) * 40, y: y - Math.random() * 14, vx: 0, vy: -14, c: '#ffe08a', floor: 1e4, life: 1.6, glow: 1, g: -10 }); } }
    { const h = this.hero; if (h) { h.t += dt; if (h.shot && (h.shotT -= dt) <= 0) { h.shot = null; h.pop = .6; } if (h.pop) h.pop = Math.max(0, h.pop - dt * 1.8); if (h.next && (h.m += dt) > (this.soft || this.calm ? .3 : .5)) { h.cur = h.next; h.next = null; h.shot = h.cur === h.list[0] ? null : this.closeUp(h, h.cur); h.shotT = 1.5; if (!h.shot) h.pop = 1; const X = this.W / 2, Y = h.y - 26, c = ['#ffe890', '#8ad8ff', '#ffc05a', '#c8a0ff'][h.rar | 0]; for (let i = 0; i < 40; i++) { const q = i / 40 * TAU, k = 70 + (i % 3) * 40; this.bit(X + cos(q) * 22, Y + sin(q) * 14, cos(q) * k, sin(q) * k * .6 - 20, i % 4 ? c : '#ffffff', h.y + sin(q) * 12 + 4, .7 + (i % 3) * .2, 1, i % 6 ? 2 : 4); } this.onSound('mutate'); } } }
    this.shake *= Math.exp(-dt * 9); this.flash *= Math.exp(-dt * 7); this.wxK = clamp(this.wxK + (this.wx ? dt : -dt), 0, 1); if (this.wx) this.wxS = this.wx;
    if (this.star2 && ((this.star2.t -= dt) <= 0 || this.star2.a.dead)) this.star2 = null; this.pass(dt);
    if (this.husk && this.S && this.S.turn - this.husk.turn >= 3 && (this.husk.k -= dt * .8) <= 0) this.husk = null;
    if (this.lot) { const o = this.lot; o.k = clamp(o.k + (o.out ? -dt * 2 : dt * 2), 0, 1); if (o.far && !this.calm) o.x = (o.x + dt * .006) % 1; if (o.out && !o.k) this.lot = null; } this.stage(dt); for (const p of this.plants) p.k = clamp(p.k + (p.die ? -dt : dt * 1.3), 0, 1); this.plants = this.plants.filter(p => !p.die || p.k > 0);
    for (const a of this.agents) {
      a.p = (a.p + dt * (a.pose && !/^(walk|limp|idle|eat|air|rest)$/.test(a.pose) ? 1 / POSES[a.pose].t : /^(chase|flee|go)$/.test(a.st) ? a.fly && a.lift > 5 ? a.st === 'go' ? 2 : 3 : clamp((a.vq || 0) * (a.pc || 1) * 250 / ((a.hw || 26) * 1.25), .8, 3.6) /* the feet cover the ground the body does */ : a.st === 'eat' ? 1.6 : a.fly ? 2.2 : .45)) % 1; if (a.grow < 1) a.grow = Math.min(1, a.grow + dt * .045); if (a.hop) a.hop = Math.max(0, a.hop - dt * 1.6);
      if (a.one && (a.one.t += dt) >= a.one.T) a.one = null; if (a.show && ((a.show.t += dt) >= a.show.T || !/idle/.test(a.st) || a.busy && a.show.k !== 'court' && a.show.k !== 'threat')) a.show = null; if (a.morph) a.morph.t += dt; if (a.glow) a.glow = Math.max(0, a.glow - dt); if (a.blink) a.blink = Math.max(0, a.blink - dt); else if (Math.random() < dt * .3) a.blink = .13; if (a.kick) { a.x = clamp(a.x + a.kick * dt / this.W, .1, .9); a.kick *= Math.exp(-dt * 7); }
      { const air = a.st === 'go' || a.st === 'chase' || a.st === 'flee', to = a.fly && air ? Math.max(a.liftTo || 0, a.st === 'chase' && a.v && !a.v.fly && (a.dived || a.tl < .15) ? 2 : 16) : a.liftTo || 0; a.lift ||= 0; const q = to - a.lift; if (a.perch && a.last) { const s = a.last.s, o = PERCH[this.biome][4], X = (o ? .99 * this.W - o * this.v + 3 : this.W - 2) - s.w + s.ox; a.x += (X / this.W - a.x) * Math.min(1, dt * 7); } /* paws on the bark */ if (a.fly && !a.one && a.lift < 3 && to > 12) a.one = act('flap', .5); if (a.tree && a.lift < 3 && !to) a.tree = 0; a.lift += clamp(q, -dt * (a.dived ? 260 : 120), dt * (a.leapt ? 260 : a.fly ? 170 : 80)); if (a.fly && !air && !a.perch && a.st !== 'eat') a.liftTo = 0; }
      if (a.spark) { a.spark = 0; this.puff(a, '#ffe890', 7, 1); }
      /* eight lanes: run the diagonal first, then straighten up, and face the way you are going */
      const mv = (tx, td, s) => { const G = this.deep(), dx = (tx - a.x) * this.W, dy = (td - a.d) * G, l = Math.hypot(dx, dy); if (l < 2) { a.vq = 0; return true; }
        /* lean into a run, ease out of it */
        const far = clamp(this.k0 / this.k, 1, 2.2), pace = a.spd > .2 || a.st !== 'go' ? far : Math.sqrt(far), _ = a.pc = pace, run = a.st !== 'go', to = run ? s : s * Math.min(1, .4 + l / 26); a.vq = (a.vq || 0) + (to - (a.vq || 0)) * Math.min(1, dt * (run ? 16 : 9)); const st = Math.min(l, a.vq * dt * 250 * pace), ex = Math.abs(dx) > (a.ex ? 1.5 : 7), ey = Math.abs(dy) > (a.ey || !ex ? 1.5 : 7), ux = ex ? Math.sign(dx) : 0, uy = ey ? Math.sign(dy) : 0, m = ux && uy ? .7071 : 1; if (!ux && !uy) { a.vq = 0; return true; } a.ex = ex; a.ey = ey;
        a.x += clamp(ux * st * m, -Math.abs(dx), Math.abs(dx)) / this.W; a.d += clamp(uy * st * m, -Math.abs(dy), Math.abs(dy)) / G;
        a.dir = ux > 0 ? (uy > 0 ? 1 : uy < 0 ? 7 : 0) : ux < 0 ? (uy > 0 ? 3 : uy < 0 ? 5 : 4) : uy > 0 ? 2 : 6;
        if (s > .35 && !a.fly && Math.random() < dt * 9) { const [x, y] = this.pos(a); this.bit(x - ux * 6, y - 1, -ux * 14, -14 - Math.random() * 14, GROUND[this.biome][Math.random() > .5 ? 'd' : 'c'], y + 1, .7); } return false; };
      if (a.st === 'go' && !a.fly && a.lift > 10) { /* climb down first */ }
      else if (a.st === 'go') { if (mv(a.tx, a.td, a.spd)) { a.st = a.then || 'idle'; a.wait = a.spd < .14 ? 4 + Math.random() * 5 : 2 + Math.random() * 4; a.then = null; a.cb && a.cb(); a.cb = null; if (a.gone) a.dead = 1; } }
      else if (a.st === 'chase') { a.tl -= dt; const v = a.v; if (!v || v.dead) { a.st = 'idle'; a.wait = 1; a.liftTo = 0; } else { const D = Math.hypot((v.x - a.x) * this.W, (v.d - a.d) * 110), aloft = v.fly && v.liftTo > 30 && a.kill && (v.lift || 0) < 46 && a.tl > -.25, high = v.lift > 10 && !v.perch; if (high && a.kill && (a.fly || D < 46)) { a.liftTo = v.lift; if (!a.fly) { a.leapt = 1; } }
        if (a.fly && a.kill && !a.dived && a.lift > 14 && D < 70 && a.tl < .3) { a.dived = 1; a.one = act('dive'); }
        if (aloft && D < 40) { a.p = (a.p + dt) % 1; } else if (D < (a.hw || 20) * .8 || mv(v.x, v.d, a.tl < 0 ? 1.9 : .75) || a.tl < -.8) { if (high && a.kill && a.lift < v.lift - 8 && a.tl > -.8 || !high && a.kill && a.fly && a.lift > 12 && a.tl > -.8) { a.p = .3; } else { const cb = a.cb; a.cb = null; a.st = a.kill ? 'eat' : 'idle'; a.wait = 1.1; this.strike(a, v); a.leapt = 0; a.liftTo = 0; cb && cb(); this.part(a, v); } } } }
      else if (a.st === 'flee') { a.tl -= dt; const f = a.from; if (a.tl < -.8 || !f) a.st = 'idle'; else { const m = Math.max(.12, (a.hw || 20) / this.W); a.away ||= [a.x < .24 ? 1 : a.x > .76 ? -1 : this.crowd(a, a.x + .22, a.d, f) + (a.x > f.x ? 0 : .8) < this.crowd(a, a.x - .22, a.d, f) + (a.x > f.x ? .8 : 0) ? 1 : -1, a.d < .3 ? 1 : a.d > .85 ? -1 : a.d > f.d ? 1 : -1]; mv(clamp(a.x + a.away[0] * .2, m, 1 - m), clamp(a.d + a.away[1] * .1, .1, 1), .4); } }
      else if (a.nap && a.st === 'rest') { if (Math.random() < dt * .22) this.mark(a, 'sleep', 1.8); }
      else { if (this.hero) a.wait = Math.max(a.wait, 1); a.wait -= dt; if (a.dig && a.st !== 'eat') a.dig = 0; if (a.st === 'idle' && !a.one && !a.show && !a.busy && !a.morph && a.d > -.1 && (a.habit = (a.habit ?? 3 + Math.random() * 12) - dt) <= 0) { a.habit = 10 + Math.random() * 10; const k = this.looks.get(a.sp)?.L?.name, Q = quirkOf(k); if (Q) { a.one = { ...act('call', Q.t), k: 'quirk', n: Q.n }; a.wait = Math.max(a.wait, Q.t + .2); a.dir = [0, 1, 1, 3][Math.random() * 4 | 0]; } else if (a.kind === 'carn' || a.kind === 'you') { a.one = act('call'); a.wait = Math.max(a.wait, 1.2); } if (!this.hero) this.onVoice(a.sp, 'call'); } if (a.st === 'idle' && !a.show && !this.S?.show0 && Math.random() < dt * .09) a.dir = a.dir > 4 ? a.dir === 5 ? 4 : 0 : clamp(a.dir + (Math.random() < .5 ? 1 : -1), 0, 4); if (a.wait <= 0) { if (a.st === 'rest' && Math.random() < .5) a.wait = 2; else if (a.kind === 'you' && this.pile > 1 && !this.S.show0 && Math.random() < .22 && SIM.abil(this.S, this.S.sp[0]).hoard) { const P = PERCH[this.biome]; this.go(a, P[0] - .06, P[1] + .08, .13, 'eat', () => { a.wait = 1; const [x, y] = this.pos(a); this.bit(x + 8, y - 60, 0, 10, NUT[this.biome][0], y, .8, 0, 4); this.after(1, () => { if (a.st === 'eat' && !a.dead) { this.stow(a); a.spd = .13; } }); }); }
        else if (Math.random() < .12 && this.swims(a) && !this.wx) this.dip(a, .13);
        else if (!this.S?.show0 && a.kind !== 'carn' && Math.random() < .3) this.graze(a, a.kind === 'bug' ? .12 : .085);
        else { a.liftTo = 0; const near = a.kind === 'you' || a.kind === 'herb', q = this.lane(a, this.room(a, a.x, a.d, 1.3)); this.go(a, q[0], q[1], a.kind === 'bug' ? .1 : .085, Math.random() < .35 && near ? 'eat' : 'idle'); } } }
    }
    /* personal space, by actual width, so nobody stacks up or hangs off the edge */
    const G = this.deep(); if (!this.S?.show0) for (let i = 0; i < this.agents.length; i++) { const a = this.agents[i]; if (a.gone || a.dead || a.hid || a.perch || a.d < 0) continue; const m = Math.min(.3, (a.hw || 0) * .96 / this.W), still = /idle|rest|eat/.test(a.st);
      /* standing animals never slide: if somebody is in the way for a moment, they get up and walk */
      let jam = still && (a.x < m - .02 || a.x > 1 - m + .02);
      for (const b of this.agents) { if (b === a || b.gone || b.dead || b.perch || b.d < 0 || a.st === 'chase' || b.st === 'chase') continue; const dx = (a.x - b.x) * this.W, dy = (a.d - b.d) * G * 1.9, l = Math.hypot(dx, dy) || 1, R = (a.hw || 20) + (b.hw || 20); if (l >= R) continue;
        if (still) { if (l < R * .8 && !(/go|flee/.test(b.st)) && (b.busy || !a.busy) && i > this.agents.indexOf(b)) jam = true; }
        else if (l < R * .8 && a.st === 'go' && !a.busy) { /* walkers drift around, across their path only, so they never fight their own legs */ const f = dt * 16 * (1 - l / R); if (a.ex && !a.ey) a.d = clamp(a.d + (dy >= 0 ? f : -f) / G, .02, 1); else if (a.ey && !a.ex) a.x = clamp(a.x + (dx >= 0 ? f : -f) / this.W, m, 1 - m); } }
      a.jam = jam ? (a.jam || 0) + dt : 0; if (a.jam > .45 && !this.hero && !a.busy && !a.one && !a.show && !a.morph && !a.nap && a.st !== 'eat') { a.jam = -1.5; const q = this.room(a, a.x, a.d, 1.6); this.go(a, q[0], q[1], .14, a.st); } }
    /* bodies turn an eighth at a time, and only once they mean it */
    for (const a of this.agents) { a.face ??= a.dir; if (a.want !== a.dir) { a.want = a.dir; a.sure = 0; } a.sure += dt; a.since = (a.since || 0) + dt; const q = (a.dir - a.face + 8) % 8, fast = a.st === 'chase' || a.st === 'flee'; if (q && a.sure > (fast ? .03 : .09) && a.since > (fast ? .035 : .07)) { a.face = (a.face + (q < 4 || q === 4 && a.face < 4 ? 1 : 7)) % 8; a.since = 0; } }
    this.agents = this.agents.filter(a => !(a.gone && a.dead));
    for (const b of this.bits) { if (b.to && (b.age += dt) > .32) { const [ex, ey] = this.pos(b.to), dx = ex + (b.to.dir === 4 || b.to.dir === 3 || b.to.dir === 5 ? -14 : b.to.dir % 4 === 2 ? 0 : 14) - b.x, dy = ey - 14 - b.y, l = Math.hypot(dx, dy) || 1, k = 90 + (b.age - .32) * 520; b.g = 0; b.vx = dx / l * k; b.vy = dy / l * k; b.floor = 1e4; if (l < 7) b.life = 0; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.y > b.floor) { b.y = b.floor; b.vy *= -.25; b.vx *= .5; if (Math.abs(b.vy) < 8) { b.vy = 0; b.vx = 0; b.g = 0; } } } this.bits = this.bits.filter(b => b.life > 0);
    if (this.guest) this.parade(dt); this.ambient(dt);
  }
  ambient(dt) {
    const { W, H, hz } = this, w = this.wxK > .1 ? this.wxS : null, A = this.air ||= [], night = this.night || 0, want = this.calm ? 10 : this.biome === 'forest' && night > .5 ? 26 : 34, add = (o) => A.length < 190 * vast && A.push({ x: Math.random() * W, y: -2, vx: 0, vy: 0, life: 6, c: '#fff', ...o });
    const vast = clamp(W * H / 47e3, 1, 3) * (this.slow ? .5 : 1), n = k => { for (let i = Math.floor(k * vast * dt + Math.random()); i > 0; i--) yield_(); }; let yield_;
    if (w === 'rain' || w === 'tide') { yield_ = () => add({ vx: -46, vy: 270, len: 8, c: '#b8d8ff', life: 2, x: Math.random() * W * 1.25, land: hz + 6 + Math.random() * (H - hz) }); n(120); }
    else if (w === 'blizzard' || w === 'gale' || w === 'frost') { yield_ = () => add({ vx: w === 'frost' ? -12 : -120, vy: w === 'frost' ? 26 : 50, c: w === 'gale' ? GALE[this.biome][Math.random() * 3 | 0] : '#ffffff', big: Math.random() < (w === 'gale' ? .8 : .3), len: w === 'blizzard' && Math.random() < .3 ? -4 : 0, x: Math.random() * W * 1.7, y: w === 'gale' ? Math.random() * H * .8 : -2, life: 5, sway: 1 }); n(w === 'frost' ? 16 : w === 'gale' ? 26 : 90); }
    else if (w === 'sand') { yield_ = () => add({ x: W + 5, y: Math.random() * H, vx: -190 - Math.random() * 120, vy: 8, len: Math.random() < .3 ? -14 : -6, c: Math.random() < .4 ? '#fff0c0' : '#f0b868', big: Math.random() < .25, life: 2.5 }); n(130); }
    else if (w === 'fire') { yield_ = () => add({ y: H, vy: -40 - Math.random() * 40, vx: 14, c: Math.random() > .5 ? '#ffb040' : '#ff6a30', glow: 1, big: Math.random() < .4, y: hz + Math.random() * (H - hz), sway: 1, life: 4 }); n(44); }
    else if (w === 'fair') { yield_ = () => add({ vy: 20, vx: 8, c: ['#ff6a8a', '#ffd84a', '#5ad8d0', '#9a90ff'][Math.random() * 4 | 0], life: 9, sway: 1, big: Math.random() < .7 }); n(12); }
    else if (w === 'smog') { yield_ = () => add({ y: Math.random() * H, x: Math.random() * W, vx: 9, vy: 3, c: Math.random() < .5 ? '#c8b478' : '#8a7a68', life: 6, sway: 1, big: Math.random() < .4 }); n(14); }
    else if (w === 'bloom') { yield_ = () => add({ vy: 18, vx: 12, c: ['#ffc8e0', '#fff0b0', '#ffffff'][Math.random() * 3 | 0], life: 9, sway: 1, big: Math.random() < .7 }); n(18); }
    else if (w === 'redtide') { yield_ = () => add({ y: hz + Math.random() * (H - hz), vy: -7, c: '#ff7090', glow: 1, life: 3, sway: 1 }); n(9); }
    if (A.length < want) { const b = this.biome; if (b === 'mountain') { yield_ = () => add({ vy: 11, vx: -7, c: '#eef4ff', life: 14, sway: 1 }); n(6); } else if (night > .5 && b !== 'desert') { yield_ = () => add({ y: hz + Math.random() * (H - hz) * .85, c: b === 'beach' ? '#80fff0' : '#d8ff80', glow: 1, fire: 1, life: 6, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 5 }); n(3); } else { yield_ = () => add({ y: Math.random() * H, x: Math.random() * W, vx: b === 'desert' ? -14 : 5, vy: b === 'forest' ? 4 : -2, c: b === 'forest' ? '#fff6b8' : '#fff0d0', life: 6, sway: 1 }); n(4); } }
    /* the later levels never quite clear up: embers, ash, blown sand, spores, driven snow */
    if (this.tier && !w && !this.calm) { const b = this.biome, k = this.tier > 1 ? 1 : .22; yield_ = { forest: () => add({ y: hz * .6 + Math.random() * (H - hz), vy: -16 - Math.random() * 16, vx: 9, c: Math.random() > .5 ? '#ffb040' : '#ff6a30', glow: 1, big: Math.random() < .3, sway: 1, life: 4 }), city: () => add({ vy: 17, vx: 6, c: Math.random() > .5 ? '#d8ccb0' : '#8a7c74', life: 12, sway: 1, big: Math.random() < .5 }), desert: () => add({ x: W + 5, y: hz * .7 + Math.random() * (H - hz * .7), vx: -120 - Math.random() * 90, vy: 5, len: -5 - Math.random() * 9 | 0, c: Math.random() < .4 ? '#ffe8b0' : '#e89a58', life: 3, thin: 1 }), beach: () => add({ y: hz + Math.random() * (H - hz), vy: -8, vx: 3, c: Math.random() > .4 ? '#ff80d0' : '#b080ff', glow: 1, big: Math.random() < .3, life: 5, sway: 1 }), mountain: () => add({ vx: -74, vy: 46, c: '#ffffff', big: Math.random() < .35, x: Math.random() * W * 1.6, life: 5, sway: 1 }) }[b]; n({ forest: 5, city: 4, desert: 14, beach: 4, mountain: 20 }[b] * k); }
    /* storms: a bolt behind the hills, one soft flash, thunder a moment later */
    if (w && /rain|tide|gale/.test(w) && (this.zap -= dt) <= 0) { this.zap = 5 + Math.random() * 7; const P = []; let x = W * (.15 + Math.random() * .7), y = 0; while (y < hz) { P.push([x, y]); y += 5 + Math.random() * 7; x += (Math.random() - .5) * 13; } this.bolt = { P, t: .32 }; this.blaze(.14); this.after(.5, () => { this.shake = 2; this.onSound('thunder'); }); } if (this.bolt && (this.bolt.t -= dt) <= 0) this.bolt = null;
    /* one signature moment per biome: a dust devil, spindrift off the peaks, falling stars, fireflies that breathe together, leaves */
    const b = this.biome; if (b === 'desert' && !this.calm) { if (!this.devil && night < .5 && Math.random() < dt * .09) { const s = Math.random() < .5 ? 1 : -1; this.devil = { x: s > 0 ? -.15 : 1.15, d: .02 + Math.random() * .3, v: s * .055, h: 40 + Math.random() * 26 }; } const D = this.devil; if (D && ((D.x += D.v * dt) > 1.25 || D.x < -.25)) this.devil = null; }
    if (b === 'mountain' && !w && !this.calm && night < .6) { yield_ = () => add({ x: W * (.02 + Math.random() * .7), y: hz * (.25 + Math.random() * .5), vx: 34 + Math.random() * 30, vy: 3, len: -6 - Math.random() * 10 | 0, c: '#ffffff', life: .9, thin: .3 }); n(13); }
    if (b === 'forest' && !w && night < .5) { yield_ = () => add({ vy: 13, vx: 7, c: this.tier > 1 ? '#e87048' : ['#c8d860', '#f0c860', '#8cc860'][Math.random() * 3 | 0], life: 16, sway: 1, big: 1 }); n(.7); }
    if (night > .6 && !this.calm && !w) { if (!this.star && Math.random() < dt * .07) this.star = { x: W * (.3 + Math.random() * .6), y: hz * (.08 + Math.random() * .25), t: 0 }; } if (this.star && (this.star.t += dt) > .5) this.star = null;
    /* a few birds cross while it is light */
    this.flock ||= { x: -90, y: .3, n: 4 }; const K = this.flock; K.x += dt * 13; if (K.x > W + 60) { K.x = -120 - Math.random() * 300; K.y = .22 + Math.random() * .4; K.n = 2 + Math.random() * 4 | 0; }
    for (const p of A) { p.life -= dt; if (p.land && p.y > p.land) { p.life = 0; if (this.bits.length < 200 && Math.random() < .6) for (const q of [-1, 1]) this.bits.push({ x: p.x, y: p.land, vx: q * 22, vy: -26, c: '#cfe4ff', floor: p.land + 1, life: .22, g: 160 }); } p.x += (p.vx + (p.sway || p.fire ? sin(this.t * 1.7 + p.y * .1) * 7 : 0)) * dt; p.y += (p.vy + (p.fire ? cos(this.t * 2 + p.x * .1) * 5 : 0)) * dt; if (p.y > H + 4 || p.x < -8) p.life = 0; } this.air = A.filter(p => p.life > 0);
  }

  /* the sea breathes: a thin sheet of water runs up the sand and slides back; a king tide pushes it far inland */
  surf(A, N, cam) { if (this.biome !== 'beach') return; const { W, t } = this, hi = (this.wxS === 'tide' ? this.wxK * 13 : 0) + 3 - 4 * sin(((this.tod % 4) + 4) % 4 * Math.PI / 2), k = this.calm ? .3 : .5 + .5 * sin(t * .8), big = this.calm ? 0 : Math.max(0, sin(t * .42)) ** 6 * 15, glow = this.night > .35 && this.g, run = 3 + k * 5 + hi + big, y0 = this.sea[1]; for (let x = 0; x < W; x += 2) { const q = x + cam + 20, e = Math.round(sin(q * .045) * 3 + fbm(q * .04, 5) * 7 + run + sin(q * .09 + t * .5) * 2), y = y0 - 6; A.fillStyle = KEY; A.fillRect(x, y, 2, e + 6); N.fillStyle = 'rgb(128,90,60)'; N.fillRect(x, y, 2, e + 8); if (glow) { glow.fillStyle = vnoise(q * .13, t * .6) > .42 ? '#38d8e8' : '#14607a'; glow.fillRect(x, y0 + e, 2, 2); if (hash(x, Math.floor(t * 2)) > .8) glow.fillRect(x, y0 + e - 4 - (hash(x, 3) * run | 0), 2, 2); } A.fillStyle = '#fafcff'; A.fillRect(x, y0 + e, 2, 2); if (vnoise(q * .2, 2 + Math.floor(t * .7)) > .55) A.fillRect(x, y0 + e - 5, 2, 1); } }
  skyLife(A, N, G) { const { W, hz, t } = this, K = this.flock, n = this.night || 0;
    if (K && n < .4 && !this.calm && !(this.wxK > .3)) for (let i = 0; i < K.n; i++) { const x = Math.round(K.x - i * 9), y = Math.round(hz * K.y + Math.abs(i - 1.5) * 5 + sin(t * 1.3 + i) * 2), up = (t * 4 + i * .7) % 2 < 1; A.fillStyle = '#3a3560'; N.fillStyle = 'rgb(128,90,110)'; for (const [a, b] of up ? [[-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1]] : [[-2, 1], [-1, 0], [0, 0], [1, 0], [2, 1]]) { A.fillRect(x + a, y + b, 1, 1); N.fillRect(x + a, y + b, 1, 1); } }
    if (this.star) { const s = this.star, k = s.t / .5, X = s.x - k * 70, Y = s.y + k * 26; for (let i = 0; i < 9; i++) { G.fillStyle = ['#ffffff', '#c8d8ff', '#7088c8'][Math.min(2, i >> 1)]; if (k < .9 - i * .02) G.fillRect(Math.round(X + i * 3), Math.round(Y - i * 1.1), i ? 2 : 2, 1); } }
    if (this.tier && n > .4) for (let i = 0; i < 1 + this.tier * 2; i++) { const e = (t * .13 + i * .37) % 1, x = Math.round((hash(i, Math.floor(t * .13 + i * .37)) * .8 + .1) * W), y = hz + 1 - (i % 3) * 3; if (e > .12 && e < .8 && (t * 1.7 + i) % 5 > .15) { G.fillStyle = this.tier > 1 ? '#ff6a4a' : '#f0d860'; G.fillRect(x, y, 2, 2); G.fillRect(x + 5, y, 2, 2); } }
    if (this.bolt) { const P = this.bolt.P, on = this.bolt.t > .2 || this.bolt.t < .1; if (on) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.ceil(Math.hypot(c - a, d - b)); for (let j = 0; j < l; j++) { G.fillStyle = '#f4f0ff'; G.fillRect(Math.round(mix(a, c, j / l)), Math.round(mix(b, d, j / l)), i % 4 ? 2 : 1, 2); } if (i % 5 === 3) G.fillRect(c + 2, d, 7, 1); } }
    if (this.wxS === 'fire' && this.wxK > 0) for (let x = 0; x < W; x += 2) { const h = (fbm(x * .05, t * .5) * 62 - 30 + vnoise(x * .4, t * 7) * 6) * this.wxK, y0 = hz + 5 + Math.round(vnoise(x * .15, 7) * 4) * 2; for (let y = 0; y < h; y += 2) { const u = y / h; G.fillStyle = u < .3 ? '#ffd870' : u < .62 ? '#ff8a30' : '#c83a28'; G.fillRect(x, y0 - y, 2, 2); } } }

  /* the look a species currently shows; a mutation stays hidden until its flash */
  seen(S, s) { const v = this.ver(S, s); let q = this.looks.get(s.id); if (!q || q.v0 !== v && !this.held.has(s.id)) this.looks.set(s.id, q = { v0: v, L: s.look?.bug ? 0 : this.look(S, s), size: s.t.size }); const m = s.look?.bug ? '' : this.moods?.get(s.id) || ''; if (q.mood !== m) { q.mood = m; q.v = q.v0 + (m && '~' + m[0]); } return q; }
  /* how a species is doing shows in its bodies: fresh losses first, then an empty stomach, then plenty */
  feel(S) { const was = this.moods, M = this.moods = new Map(); if (S.show0) return; for (const s of S.sp) { if (s.kind === 'plant' || s.look?.bug) continue; const h = s.hist || [], a = h[h.length - 1] ?? s.pop, b = h[h.length - 2] ?? a, c = h[h.length - 4] ?? h[0] ?? a, you = s.kind === 'you', f = you ? S.food / Math.max(.1, s.pop * (.72 + S.up * .013 + s.t.size * .035)) : 0; const m = a < b * .78 && b - a >= (you ? 2 : 1) ? 'wounded' : (you ? f < (was?.get(s.id) === 'hungry' ? 1.6 : 1) : a < c * .65 || a < s.base * .25) ? 'hungry' : (you ? f >= (was?.get(s.id) === 'thriving' ? 1.6 : 2.5) && a >= b - 1.5 && a > 6 : a >= s.base * 1.12 && a >= c) ? 'thriving' : ''; if (m) M.set(s.id, m); } }
  frame(a, s, K, z, pose, k, dir = a.face ?? a.dir) {
    let f = 0, n, blink = 0; const o = a.one; if (pose) f = k;
    else if (o) { pose = o.k; n = o.n || POSES[pose].n; f = Math.min(n - 1, o.t / (POSES[pose]?.hold ? POSES[pose].t : o.T) * n | 0); }
    else if (a.show && a.grow !== undefined && a.st === 'idle') { const w = a.show, P = POSES[w.k]; pose = w.k; n = P.n; f = P.loop ? Math.floor((w.t / P.t + w.off) * n) % n : Math.min(n - 1, w.t / P.t * n | 0); }
    else { const st = a.st, mov = st === 'go' || st === 'chase' || st === 'flee', lift = a.lift || 0;
      pose = a.fly && lift > 5 && st !== 'eat' && !a.perch ? 'air' : a.tree && Math.abs((a.liftTo || 0) - lift) > 3 ? 'climb' : a.perch ? PERCH[this.biome][3] ? 'rest' : 'climb' : a.d < -.12 && !a.fly ? 'swim' : mov ? a.carry ? 'carry' : st === 'go' && a.grow >= .95 && this.moods?.get(a.sp) === 'wounded' ? 'limp' : 'walk' : a.dig && st === 'eat' ? 'dig' : st === 'rest' && (a.nap || a.snug) ? 'sleep' : st === 'eat' || st === 'rest' ? st : 'idle';
      n = POSES[pose].n; f = pose === 'climb' && a.perch && Math.abs((a.liftTo || 0) - lift) <= 3 ? 0 : Math.floor(a.p * n) % n; blink = a.blink > 0 && (pose === 'idle' || pose === 'eat') && f < 2 ? 1 : 0; }
    a.pose = o || a.show ? '' : pose; const P = POSES[pose], p = P?.loop ? f / P.n : f / ((P?.n || o?.n || 8) - 1), item = pose === 'carry' ? a.carry || 'nut' : '';
    const g = a.grow < .5 ? 1 : a.grow < .78 ? .5 : 0, [hd] = heading(dir), sc = bodyScale(K.size) * z; return [`c${s.id}.${K.v}${item && '.' + item}.${pose}${f}${blink}.${z}.${g}.${hd}`, () => creature(K.L, { a: pose, p, item, blink: !!blink }, sc, { dir: hd, young: g, mood: K.mood })];
  }
  /* the poses only this body needs */
  extra(a, s, S) { const ab = SIM.abil(S, s), you = s.kind === 'you', Q = quirkOf(this.seen(S, s).L.name), l = []; if (a.fly) l.push(['flap', 6, [0, 1]], ['dive', 4, [0, 1]]); if (Q) l.push(['quirk', Q.n, [1, 0]]); else if (you || s.kind === 'carn') l.push(['call', 6, [1]]); if (s.t.armor >= SIM.SHELL) l.push(['block', 4, [0]]); if (you && ab.climb) l.push(['climb', 4, [0]]); if (you && ab.hoard) l.push(['carry', 6, [0]], ['dig', 4, [0]]); if (this.swims(a)) l.push(['swim', 6, [0, 1]]); return l; }
  /* between turns, draw ahead what the next one is likely to need, a little at a time */
  warm(ms = 5) { if (this.hero) this.bake();
    const S = this.S; if (!S || !this.W || S.show0) return; const t0 = performance.now(); if (this.hero) { const h = this.hero; for (let f = 0; f < 6; f++) for (const G of h.list) { G.hid ||= ++Scene.n; if (!this.cache.has(`h${G.hid}.${h.k.toFixed(2)}.${f}`)) { this.big(h, G, f).face(false); if (performance.now() - t0 > ms) return; } } }
    if (!this.plan || this.planT !== S.turn + '.' + this.agents.length + '.' + (S.picks || 0)) { this.planT = S.turn + '.' + this.agents.length + '.' + (S.picks || 0); this.plan = []; const done = new Set(), cur = new Set(S.sp.map(s => `c${s.id}.${this.looks.get(s.id)?.v ?? this.ver(S, s)}.`)); for (const k of this.cache.keys()) if (k[0] === 'c' && !cur.has(k.split('.', 2).join('.') + '.')) this.cache.delete(k);
      { const m = new Map(S.sp.map(s => [s.id, s])); for (const k of this.cache.keys()) { const q = k.split('.'), id = +q[0].slice(1), s = m.get(id); /* nor do pictures of plants, insects and fitting rooms gone by */ if (/^p\d/.test(k) ? !s || !(q.at(-1) === s.muts.length + '' || q.at(-1) === s.muts.length + 'g') : /^b\d/.test(k) ? !s || q[2] !== String(this.looks.get(id)?.v ?? this.ver(S, s)) : /^h\d/.test(k) && !this.hero) this.cache.delete(k); } }
      for (const a of this.agents) { if (a.gone || a.kind === 'bug' || a.kind === 'para' || a.nap || done.has(a.sp)) continue; const s = S.sp.find(q => q.id === a.sp); if (!s) continue; done.add(a.sp); const zs = [.95, .82, 1.08], mv = a.fly ? ['air', 'walk'] : ['walk']; zs.forEach((z, zi) => { for (const [pose, n, dirs] of [...mv.map(m => [m, 6, [0, 1, 7, 2, 6]]), ['bite', 5, [0, 1, 7]], ['hurt', 4, [0, 1]], ['hop', 6, [1]], ['eat', 4, [0]], ...this.extra(a, s, S)]) dirs.forEach((d, di) => { for (let f = 0; f < n; f++) this.plan.push([di * 2 + zi + (pose === 'walk' ? 0 : 1), a, s, z, pose, f, d]); }); }); }
      this.plan.sort((p, q) => p[0] - q[0]); }
    while (this.plan.length && performance.now() - t0 < ms) { const [, a, s, z, pose, f, d] = this.plan.shift(), n = !POSES[pose]?.loop && (POSES[pose] || quirkOf(this.seen(S, s).L.name)).n, fake = { ...a, grow: 1, carry: LOAD[this.biome], one: n ? { k: pose, t: (f + .5) / n, T: 1, n } : null, blink: 0 }, [key, make] = this.frame(fake, s, this.seen(S, s), z, pose, f, d); if (!this.cache.has(key)) { const q = this.spr(key, make); q.face(false); if (d % 4 !== 2) q.face(true); } }
  }

  /* ---------- draw ---------- */
  /* the city's own light: windows by the hour, signs that buzz, a red eye on the needle, the train, the fair */
  lights2(l, x, A, N, G, cam) { const C = this.city, i = this.layers.findIndex(q => q[1] === l), k = this.lamp, t = this.t; G.drawImage(l.g[k <= .04 ? 0 : clamp(Math.ceil(k * 4), 1, 4)], x, 0);
    if (k > .3) l.tubes.forEach((c, j) => { if (c && (this.calm || !j || (t * .37 % 1 > .12 || hash(t * 14 | 0, 3) > .5))) G.drawImage(c, x, 0); });
    if (l.g && i === 1 && k > .1 && t % 2 < 1.1) { G.fillStyle = '#ff4a4a'; G.fillRect(Math.round(C.needle[0] - 20 - cam * .12), Math.round(C.needle[1]) - 1, 2, 2); }
    if (i === C.at - 1) CITY.train(this, A, N, G, C, cam);
    if (i === C.near && this.wxS === 'fair' && this.wxK > .2) { const f = C.fair; A.drawImage(f.a, x, 0); N.drawImage(f.n, x, 0); G.drawImage(f.g[k > .1 ? 4 : 0], x, 0); } }
  draw() {
    if (!this.W || !this.layers.length) return; const { a: A, n: N, g: G, W, H, hz, t } = this, S = this.S;
    A.clearRect(0, 0, W, H); N.clearRect(0, 0, W, H); G.fillStyle = '#000'; G.fillRect(0, 0, W, H);
    const cam = this.calm ? 0 : sin(t * .11) * 9, L = this.light(); this.quota = this.slow && this.last > 26 && this.beatN & 1 ? 0 : 1; { const q = ((this.tod % 4) + 4) % 4, out = this.wxS === 'blackout' ? this.wxK : 0; let k = this.biome !== 'city' ? 0 : q < 1 ? 1 - q * 3 : clamp((q - 1.55) * 2.2, 0, 1); if (this.city) this.city.dead = out; if (out > .05) k *= out > .75 || hash(t * 11 | 0, 5) < out && !this.calm ? 0 : 1; this.lamp = clamp(k, 0, 1); }
    
    ART.rim = L.night > .5 ? this.biome === 'mountain' ? 3 : 2 : 0;
    this.dusk = L.dusk; if (this.biome === 'desert') LANDS.comet(this, G);
    for (const [k, l] of this.layers) { if (k === 1 && this.biome === 'beach') { A.fillStyle = KEY; A.fillRect(0, hz - 6, W, 12); N.fillStyle = 'rgb(128,90,60)'; N.fillRect(0, hz - 6, W, 12); } const x = Math.round(-20 - cam * k); A.drawImage(l.a, x, 0); N.drawImage(l.n, x, 0); if (l.m && L.night > .02) G.drawImage(l.m, x, 0); if (l.g) this.lights2(l, x, A, N, G, cam); if (l.life) l.life(this, A, N, G, x); }
    const list = [], cx = x => Math.round(x * W - cam), lights = [];
    this.surf(A, N, cam); this.skyLife(A, N, G); if (this.biome === 'beach') LANDS.lighthouse(this, G, cam, lights); if (this.biome === 'mountain') LANDS.garland(this, A, N, G, cam, lights);
    for (const f of this.frames) { const x = cx(f.x), s = f.s.face(f.face ?? f.x > .5); list.push({ y: f.y, x, s: this.lamp > .1 || !f.stiff ? s : f.off ||= { ...s, g: null }, sway: f.stiff ? 0 : 2,  noShadow: f.stiff && !f.lamp }); if (f.lamp && this.lamp) lights.push([x + 32, f.y - s.oy + 22, 54 * this.v + 8, '#ffd890', this.lamp * (.5 + .5 * L.night)], [x + 36, f.y + 22 * this.v + 4, 80 * this.v + 8, '#ffc070', this.lamp * (.5 + 1.2 * L.night)]); }
    if (this.biome === 'city' && this.lamp > .3) { const S2 = this.layers[this.city.near][1].spots; for (const [X, Y, c, j] of S2 || []) lights.push([X - 20 - cam * .62, Y + 10, 34, c, .55 * this.lamp]); }
    if (this.biome === 'city' && this.wxS === 'fair' && this.wxK > .5) for (let i = 0; i < 6; i++) list.push({ y: this.yOf(.08 + i * .17), x: cx((.21 + i * .37) % .8 + .1), s: this.spr('snack' + i % 3, () => plant('crumb', ['#c89050', '#ffe6b0', '#6a4a40'], { size: i % 3 }, 1, 1, .1)).face(i % 3 === 0), noShadow: 1 });
    const chg = this.agents.filter(a => a.morph && !a.dead && !(a.lift > 6)); /* no stone in front of a body that is changing */
    for (const d of this.decor) { const y = this.yOf(d.d * 1.1 - .08); if (chg.length && chg.some(a => { const v = y - this.yOf(a.d); return v > -2 && v < d.s.oy + 6 && Math.abs(d.x - a.x) * W < (a.hw || 24) + d.s.w * .5; })) continue; list.push({ y, x: cx(d.x), s: d.s.face(d.f), sway: 1, noShadow: 1 }); }
    if (S) {
      const by = this.byId ||= new Map(); by.clear(); for (const s of S.sp) by.set(s.id, s);
      for (const p of this.plants) { const s = by.get(p.sp); if (!s) continue; const z = +((p.d > .66 ? .88 : p.d > .33 ? .8 : .72) * (1 + Math.round(clamp(this.v / .8 - 1, 0, 1) * 4) * .11)).toFixed(2), low = s.pop < (s.base || 0) * .45, sp = p.sp0 = this.ease(`p${s.id}.${p.v}.${z}.${s.muts.length}${low ? 'g' : ''}`, p.sp0, () => plant(s.look.plant, s.look.c, s.t, s.id * 5 + p.v, z, .1, { ...(low ? { state: 'grazed' } : {}), base: ART.birth(s) })); const y = this.yOf(p.d), x = cx(p.x); list.push({ y, x, s: sp.face(p.f), sway: 1, k: p.k, over: 1 }); if (/shroom|lampcap/.test(s.look.plant) && p.v < 2) lights.push([x, y - 14, 34, s.look.c[2], .45]); }
      if (this.husk && !this.hero) { const h = this.husk, q = h.s ||= ART.husk(h.from.L, bodyScale(h.from.size) * .95), w = h.w ||= { ...q.face(false), foot: q.ground }; list.push({ y: this.yOf(h.d), x: cx(h.x), s: h.k > .5 ? w : this.sieve(w), noShadow: h.k <= .5 }); }
      for (const a of this.agents) { if (a.dead || a.hid || a === this.hero?.a) continue; const s = by.get(a.sp); if (!s) continue; const y = this.yOf(a.d), x = cx(a.x), z = a.d > .66 ? 1.08 : a.d > .33 ? .95 : .82, K = this.seen(S, s), v = K.v;
        if (s.look.bug) { const f = Math.floor(a.p * 4), [hd, fl] = heading(a.face ?? a.dir), sp = a.sp0 = this.ease(`b${s.id}.${f}.${v}.${hd}`, a.sp0, () => insect({ ...s.look, armor: s.t.armor, t: s.t, was: ART.birth(s) }, f / 4, 2.1, hd)); this.girth(a, sp.w * (sp.up || 1) * .5); list.push({ a, y, x, s: sp.face(fl), up: (a.fly ? 12 + sin(t * 2 + a.x * 30) * 5 : 0) + (a.lift || 0) }); if (s.look.bug === 'moth' && L.night > .4 && a.p < 2) lights.push([x, y - 14, 16, s.look.c[1], .35]); continue; }
        if (s.alien) lights.push([x, y - 8, 34, s.look.c[1], .9]);
        const [key, make] = this.frame(a, s, K, z), [, fl] = heading(a.face ?? a.dir), up = Math.round(a.lift || 0) + (a.lift > 6 && a.fly ? sin(t * 3 + a.x * 9) * 2 : 0) + (a.hop ? Math.abs(sin(a.hop * TAU)) * 6 : 0);
        if (a.morph) { const M = a.morph, u = clamp(M.t / M.T, 0, 1), n = this.calm ? (u > .6) * 12 : Math.round(u * 12), q = this.between(M, K, n), w = q.face(false), hold = a.perch || a.tree; a.hw = w.w * .5; list.push({ a, y, x: hold ? Math.min(x, W - w.w + w.ox - 2) : x, s: { ...(a.d < 0 ? this.sunk(w) : w), foot: q.ground }, up: a.d < 0 ? -Math.round(w.h * .28) : hold ? Math.max(0, Math.min(up, y - w.h - 72 / this.css)) : up, morph: 1, noShadow: a.perch && a.lift > 10, wet: a.d < 0 }); lights.push([x, y - 16 - up, 60 + u * 70, '#fff0b0', (.8 + u * 2.4) * (this.soft || this.calm ? .2 : M.T < 1.5 ? .4 : 1)]); continue; }
        /* at most one new drawing a frame: meanwhile the last one stands in, so a pounce never stutters */
        let q = this.cache.get(key); if (!q && (this.quota > 0 || !a.last)) { this.quota--; q = this.spr(key, make); } const sp = q ? { ...q.face(fl), foot: q.ground } : a.last.s; this.girth(a, sp.w * .5);
        const hold = a.perch || a.tree; list.push({ a, y, x: hold ? Math.min(x, W - sp.w + sp.ox - 2) : x, s: sp, up: hold ? Math.max(0, Math.min(up, y - sp.h - 72 / this.css)) : up, you: a.kind === 'you' && !(a.perch && a.lift > 10), noShadow: a.perch && a.lift > 10, wet: a.pose === 'swim' }); }
    }
    if (this.hero && S) { const h = this.hero, f = Math.floor(h.t * 5) % 6, u = h.next ? h.m / .5 : 0, G2 = h.next && (this.soft || this.calm ? u > .3 : (u > .3 && u < .55) || u > .8) ? h.next : h.cur, key = `h${G2.hid}.${h.k.toFixed(2)}.${f}`; let q = this.cache.get(key); if (!q && (this.quota > 0 || !h.last || h.last[0] !== G2)) { this.quota--; q = this.big(h, G2, f); } if (q) h.last = [G2, q]; q = h.last[1]; let s = q.face(false); if (h.next) s = this.veil(s); if (h.shot) { const { s: b, d } = h.shot, F = b.face(false), g = b.ground || 0, X = Math.round((W / 2 + F.ox - d.cx) / 2) * 2, Y = Math.round(Math.max(h.y, (h.y + 44 / this.css) / 2 + g + F.oy - d.cy)); list.push({ y: Y, x: X, s: { ...F, foot: g }, noShadow: 1, edge: (h.shotT * 2.6 | 0) % 2 ? d.edge : 0, tint: ['#ffe890', '#8ad8ff', '#ffc05a', '#c8a0ff'][h.rar | 0] }); } else list.push({ y: h.y, x: Math.round(W / 2), s: { ...s, foot: q.ground }, up: h.pop ? Math.abs(sin(h.pop * TAU)) * 9 * h.pop : this.calm ? 0 : -Math.round((1 - clamp(h.t / .32, 0, 1)) ** 2 * 84), you: !h.next }); lights.push([W / 2, h.y - 24, 84, '#ffe2a8', .5 + u * 1.6]); }
    /* the pack gathers at the edges of the scene: an outline and a pair of eyes leaning in, hiding nobody */
    if (this.eyes && S && !this.hero) { const s = S.sp.find(q => q.id === this.eyeId); if (s && !s.look.bug) for (let i = this.eyes - 1; i < 2; i++) { const K = this.seen(S, s), f = Math.floor(t * 1.6 + i * 2) % 4, key = `lurk${s.id}.${K.v}.${f}.${this.W}`; let sp = this.cache.get(key); if (!sp && this.quota > 0) { this.quota--; const mk = blink => creature(K.L, { a: 'idle', p: f / 4, blink }, bodyScale(K.size) * 1.32 * clamp(this.v / .8, 1, 1.5), { dir: 1 }).face(false); sp = this.spr(key, () => this.lurk(mk(false), mk(true), this.eyes > 1 ? '#ff6a4a' : '#ffe04a')); } sp ||= this.eyeLast; if (!sp) continue; this.eyeLast = sp; const left = !i, lean = (this.calm ? 0 : Math.round(sin(t * .8 + i * 2) * 2) * 2) + sp.w * .1; lights.push([left ? lean + sp.w * .3 : W - lean - sp.w * .3, this.yOf([.46, .52][i]) - sp.h * .55, 26, this.eyes > 1 ? '#ff6a4a' : '#ffd040', .8]); list.push({ y: this.yOf([.46, .52][i]), x: left ? lean : W - lean, s: left ? sp : sp.flip ||= this.mirror(sp), noShadow: 1 }); } }
    if (this.trek && S && !this.hero) { const h = this.trek, id = 'herd' + h.i, n = ART.prop.n(id), sp = ART.prop(id, Math.floor(t / ART.prop.t(id) * n) % n, this.biome, 'full'); list.push({ y: hz + 5, x: Math.round(h.x), s: sp.face(h.v < 0), noShadow: 1 }); }
    if (this.star2 && !this.star2.a.gone) { const a = this.star2.a, y = this.yOf(a.d); lights.push([cx(a.x), y - 14, 84, '#ffb088', 1 + (L.night < .12 && this.biome !== 'city' ? 6 : .5) * (this.dark || 0)]); }
    if (this.lot && S && !this.hero) { const o = this.lot, P = ART.prop, n = P.n(o.id), f = this.calm ? 0 : Math.floor(t / P.t(o.id) * n) % n, s = P(o.id, f, this.biome, o.st), y = this.yOf(o.d), x = cx(o.x); if (o.k >= 1 || (o.k * 8 | 0) % 2) list.push({ y, x, s: s.face(false), noShadow: o.far, sway: 0 }); if (!o.far && o.st === 'full' && !o.end) lights.push([x, y - 12, 34 + (this.calm ? 0 : sin(t * 2.4) * 3), '#ffe8a0', .32]); }
    for (const g of [this.leaver, this.guest]) { if (!g) continue; const n = 8, hop = g.one !== undefined, pose = g.st === 'go' ? g.fly ? 'air' : 'walk' : hop ? 'hop' : 'idle', P = POSES[pose], m = P.loop ? P.n : P.n, f = hop ? Math.min(m - 1, g.one / .62 * m | 0) : Math.floor(g.p * m) % m, [hd, fl] = heading(g.dir ?? 1), mk = blink => creature(g.G, { a: pose, p: P.loop ? f / m : f / (m - 1), blink }, g.sc, { dir: hd });
      const sp = g.last = this.ease(`g${g.G.hid}.${g.dark ? 'd' : ''}${g.sc.toFixed(2)}.${pose}${f}.${hd}`, g.last, () => { const s = mk(false), a = s.face(false); if (!g.dark) return s; const l = { ...this.lurk(a, mk(true).face(false), '#ffd25e'), foot: s.ground }, w = this.mirror(l); return { ground: s.ground, face: q => q ? w : l }; });
      list.push({ y: H * .9, x: Math.round(g.x * W), s: { ...sp.face(fl), foot: sp.ground }, up: g.fly && g.st === 'go' ? 16 + sin(g.t * 5) * 3 : 0 }); }
    if (this.grave) list.push({ y: this.yOf(.5), x: cx(.5), s: this.spr('grave', () => plant('bone', ['#c8b8a0', '#fff4e0', 0], {}, 3, 1.7, .1)).face(false), noShadow: 1 });
    if (S && this.pile > .6) { const sp = this.nuts(clamp(Math.ceil(this.pile / 6), 1, 6)); list.push({ y: this.yOf(PILE[1]), x: cx(PILE[0]), s: sp.face(false), over: 1 }); }
    if (this.wxS === 'fire' && this.wxK > .2) for (const q of [.2, .5, .8]) lights.push([q * W, hz + 12, 70, '#ff7a30', .6 * this.wxK]);
    list.sort((p, q) => p.y - q.y);
    /* leaves in front of the action turn to glass */
    const lead = this.star2 && list.find(o => o.a === this.star2.a); if (lead) for (const o of list) if (o !== lead && o.y > lead.y && o.y - o.s.oy < lead.y && Math.abs(o.x - lead.x) < (lead.s.w + o.s.w) * .42) o.glass = 1;
    const act = list.filter(o => o.a && (o.you || o.a.st === 'chase' || o.a.busy || o.a.marked || o.a.prey)); for (const o of list) if (o.over && act.some(b => b.y < o.y && o.y - b.y < o.s.oy + (b.up || 0) && Math.abs(b.x - o.x) < b.s.w * .4 + o.s.w * .36)) o.glass = 1;
    /* shadows first: a skewed silhouette from the sun, plus contact shade */
    const sx = -L.dir[0] * 1.5, sy = clamp(.75 - L.el * .5, .22, .7);
    for (const o of list) if (!o.noShadow) { const s = o.s, foot = s.foot ?? 0, y = Math.round(o.y); A.globalAlpha = o.wet ? 0 : .34 * L.shade; A.setTransform(1, 0, sx * sy, sy, o.x - s.ox - sx * sy * (s.oy + foot), y - (s.oy + foot) * sy + (o.up || 0) * .2); A.drawImage(s.s, 0, 0); A.setTransform(1, 0, 0, 1, 0, 0); A.globalAlpha = o.wet ? 0 : .26; A.fillStyle = '#100830'; const w = Math.min(26, s.w * (o.sway ? .2 : .3)); A.fillRect(Math.round(o.x - w), y - 1, Math.round(w * 2), 2); A.fillRect(Math.round(o.x - w * .7), y - 2, Math.round(w * 1.4), 4); if (o.you) { const w2 = Math.round(w / 2) * 2 + 4, X = Math.round(o.x / 2) * 2; A.globalAlpha = 1; A.fillStyle = this.perilTo ? '#ff6a5a' : '#ffd25e'; A.fillRect(X - w2, y - 2, 2, 4); A.fillRect(X + w2 - 2, y - 2, 2, 4); A.fillRect(X - w2 + 2, y + 2, 4, 2); A.fillRect(X + w2 - 6, y + 2, 4, 2); A.fillRect(X - w2 + 6, y + 4, w2 * 2 - 12, 2); } } A.globalAlpha = 1;
    for (const o of list) { const s = o.glass ? this.sieve(o.s) : o.s, E2 = s.u === 2 ? 2 : 1, x = Math.round((o.x - s.ox) / E2) * E2, y = Math.round((o.y + (o.a && o.a.st === 'go' && o.a.dir & 1 ? (x + s.ox - o.x) * (o.a.dir === 1 || o.a.dir === 5 ? 1 : -1) : 0) - (o.up || 0) - (s.foot ?? 0) - s.oy) / E2) * E2; if (o.a) o.a.last = { s, x, y };
      if (o.k !== undefined && o.k < 1) { const h = Math.round(s.oy * o.k); A.drawImage(s.a, 0, s.oy - h, s.w, h, x, y + s.oy - h, s.w, h); N.drawImage(s.n, 0, s.oy - h, s.w, h, x, y + s.oy - h, s.w, h); continue; }
      if (o.sway && !this.calm) { const wind = sin(t * 1.3 + o.x * .04) * (this.wx === 'gale' || this.wx === 'sand' || this.wx === 'blizzard' ? 2.4 : 1), b = o.sway > 1 ? 5 : 3; for (let i = 0; i < b; i++) { const y0 = Math.floor(s.h * i / b), h = Math.floor(s.h * (i + 1) / b) - y0, dx = Math.round(wind * (1 - i / (b - 1)) * (o.sway > 1 ? 1.4 : 1)); A.drawImage(s.a, 0, y0, s.w, h, x + dx, y + y0, s.w, h); N.drawImage(s.n, 0, y0, s.w, h, x + dx, y + y0, s.w, h); if (s.g) { G.globalCompositeOperation = 'lighten'; G.drawImage(s.g, 0, y0, s.w, h, x + dx, y + y0, s.w, h); G.globalCompositeOperation = 'source-over'; } } continue; }
      A.drawImage(s.a, x, y); N.drawImage(s.n, x, y); G.drawImage(s.g || s.s, x, y); if (o.edge) { A.drawImage(o.edge, x, y); G.drawImage(o.edge, x, y); }
      if (o.a?.glow) { const k = Math.min(1, o.a.glow * 2.4); A.globalCompositeOperation = 'lighter'; A.globalAlpha = k; for (let i = 0; i < 3; i++) A.drawImage(s.a, x, y); A.globalAlpha = 1; A.globalCompositeOperation = 'source-over'; G.globalCompositeOperation = 'lighten'; G.globalAlpha = k; G.drawImage(s.a, x, y); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over'; lights.push([o.x, o.y - 12, 60, '#c8a0ff', k * 1.4]); } }
    const F = this.shown.length ? this.faces(1) : 0; for (const m of this.shown) { const L = m.a.last; if (!L || this.hero || m.t <= 0) continue; const g = GLYPH[m.k], u = 2, w = g[1].length, age = m.T - m.t, up = age < .12 ? 6 : age < .2 ? 10 : 8, X = Math.round((L.x + L.s.w / 2) / 2) * 2 - w, Y = Math.max(2, Math.round(L.y / 2) * 2 - (g.length - 1) * u - up + 6 - (m.k === 'alert' ? 0 : Math.min(4, age * 7 | 0) * 2)); if (F.some(f => X * this.css < f[2] && (X + w * 2) * this.css > f[0] && (Y + 10) * this.css < f[3] && (Y + 10) * this.css > f[1])) continue; for (let q = 0; q < 2; q++) for (let j = 1; j < g.length; j++) for (let i = 0; i < w; i++) if (g[j][i] === '#') { const x = X + i * u, y = Y + (j - 1) * u; if (!q) { A.fillStyle = G.fillStyle = '#120c22'; A.fillRect(x - 2, y - 2, 6, 6); G.fillStyle = '#000'; G.fillRect(x - 2, y - 2, 6, 6); N.fillStyle = 'rgb(128,84,20)'; N.fillRect(x - 2, y - 2, 6, 6); } else { A.fillStyle = G.fillStyle = g[0]; A.fillRect(x, y, 2, 2); G.fillRect(x, y, 2, 2); } } }
    if (this.falls) { const F = this.falls; if (t < (F.t0 ??= t) || (F.t = t - F.t0) > 1) this.falls = null; else { const k = F.t * F.t, X = F.x * W + (1 - k) * W * .5, Y = this.yOf(F.d) * k; G.fillStyle = '#8af0e0'; for (let i = 0; i < 26; i++) { const w = i < 4 ? 12 : i < 9 ? 8 : i < 17 ? 6 : 4; if (i < 12 || (i + (t * 30 | 0)) % 3) { G.fillStyle = i < 5 ? '#e8fff8' : i < 14 ? '#8af0e0' : '#4a90d8'; G.fillRect(Math.round((X + i * 4 - w / 2) / 2) * 2, Math.round((Y - i * 7 - w / 2) / 2) * 2, w, w); } } lights.push([X, Y, 90, '#8af0e0', 2]); } }
    if (this.beam) { const B = this.beam, X = Math.round(B.x * W / 2) * 2, Y = this.yOf(B.d), w = 34 * clamp(B.t, 0, 1); for (let y = 0; y < Y; y += 2) { const q = Math.round(w * (.45 + .55 * y / Y) / 2) * 2; G.fillStyle = (y >> 1) % 3 === ((t * 4 | 0) % 3) ? B.gold ? '#c89a40' : '#4a9c9c' : B.gold ? '#8a6428' : '#2c6a72'; G.globalCompositeOperation = 'lighten'; G.fillRect(X - q, y, q * 2, 2); } G.globalCompositeOperation = 'source-over'; lights.push([X, Y - 8, 90, B.gold ? '#ffd070' : '#8af0e0', 1.5]); }
    const px = (c, g, x, y, w, h) => { c.fillStyle = g; c.fillRect(Math.round(x), Math.round(y), w, h); };
    for (const b of this.bits) { { const X = Math.round(b.x / 2) * 2, Y = Math.round(b.y / 2) * 2; const w = b.w || 2; if (w > 2) { px(A, '#140c24', X - 2, Y, w + 4, w); px(A, '#140c24', X, Y - 2, w, w + 4); px(G, '#000', X - 2, Y - 2, w + 4, w + 4); } px(b.glow ? G : A, b.c, X, Y, w, w); if (b.glow) px(A, b.c, X, Y, w, w); px(N, 'rgb(128,84,26)', X, Y, w, w); } }
    const O = this.o; O.clearRect(0, 0, W, H); if (this.biome === 'city' && !this.calm) CITY.steam(this, O, cam); if (this.biome === 'forest') LANDS.shafts(this, O, cam);
    if (this.devil) { const D = this.devil, X = D.x * W, Y = this.yOf(D.d); for (let j = 0; j < D.h; j += 2) { const u = j / D.h, r = 3 + u * u * 15, cx = X + sin(t * 1.6 + u * 4) * 5 * u; for (let i = 0; i < 4; i++) { const q = t * (9 - u * 4) + i * 1.57 + u * 9, dx = cos(q) * r; O.globalAlpha = (sin(q) > 0 ? 1 : .55) * (1 - u * .4); O.fillStyle = i % 2 ? '#fffae0' : '#a8602c'; O.fillRect(Math.round((cx + dx) / 2) * 2, Math.round((Y - j) / 2) * 2, 4 + (i & 2), 2); } } O.globalAlpha = 1; }
    for (const p of this.air || []) { const w = p.len < 0 ? -p.len : p.big ? 2 : 1, h = p.len > 0 ? p.len : p.big ? 2 : 1; if (p.glow) { const on = p.fire ? sin(t * 2.2 + p.life * 1.6) > -.35 : 1; if (on) { px(G, p.c, p.x, p.y, p.big ? 2 : 1, p.big ? 2 : 1); if (p.fire && lights.length < 10) lights.push([p.x, p.y, 15, p.c, .7]); } } else { O.globalAlpha = p.thin || (p.len ? .7 : .95); px(O, p.c, p.x, p.y, w, h); } } for (const f of this.fore) { const s = f.s.face(false); O.globalAlpha = f.a; O.drawImage(s.a, Math.round(f.x * W - cam * 1.6 - s.ox + (this.calm ? 0 : sin(t * .9 + f.x * 5) * 1.5)), Math.round(f.y - s.oy)); }
    this.paint(L, lights);
  }
  light() {
    const b = SKY[this.biome], q = ((this.tod % 4) + 4) % 4, i = Math.floor(q), j = (i + 1) % 4, f = q - i, k = f * f * (3 - 2 * f), P = b[i].map((c, m) => { const a = v3(c), z = v3(b[j][m]); return a.map((x, y) => mix(x, z[y], k)); });
    const night = this.night = i === 2 ? clamp(k * 1.5 - .3, 0, 1) : i === 3 ? clamp(1.1 - k * 1.5, 0, 1) : 0, W = this.W, hz = this.hz;
    const s = ((q + .55) % 4) / 2.9, el = sin(clamp(s, 0, 1) * Math.PI), sun = s <= 1.04 ? [W * (.1 + .8 * s), hz * (1.02 - .82 * el)] : [W * .9, hz + 60], m = (q - 2.35) / 1.75, ml = sin(clamp(m, 0, 1) * Math.PI), moon = m > 0 && m < 1 ? [W * (.14 + .62 * m), hz * (1.05 - .72 * ml)] : [-99, -99];
    const isN = night > .5, sp = isN ? moon : sun, e = isN ? ml : el, dx = (sp[0] / W - .5) * 1.7, dy = -.35 - e * .5, l = 1 / Math.hypot(dx, dy, .62);
    const dusk = i === 1 ? k : i === 2 ? 1 - k : 0;
    /* later tiers live under a sicker sky: bruised first, then blood-warm at the edges */
    if (this.tier) { const g = this.tier - 1, T = AGED[this.biome][g]; P.forEach((c, m) => { const z = v3(T[m]), q = [.56, .76][g] * (m > 2 ? .55 : 1) * (1 - night * .45), d = night * [.06, .2][g]; c.forEach((x, y) => { c[y] = mix(x, z[y] * (1 - night * .72), q) * (1 - d); }); }); }
    return { P, night, dusk, sun, moon, el: e, dir: [dx * l, dy * l, .62 * l], shade: isN ? .55 : 1 };
  }
  paint(L, lights) {
    const gl = this.gl; if (!gl) { const g = this.flat ||= this.cv.getContext('2d'); if (!g) return; const c = g.createLinearGradient(0, 0, 0, this.hz); c.addColorStop(0, `rgb(${L.P[0].map(v => v * 255 | 0)})`); c.addColorStop(1, `rgb(${L.P[2].map(v => v * 255 | 0)})`); g.fillStyle = c; g.fillRect(0, 0, this.W, this.H); g.drawImage(this.ca, 0, 0); return; }
    if (gl.isContextLost()) return; const u = this.u, k = this.wxK, w = this.wxS;
    if (!this.slow || !(this.beatN & 1)) { const g = this.b2.getContext('2d', { willReadFrequently: true }), q = this.cb.getContext('2d', { willReadFrequently: true }); g.drawImage(this.cg, 0, 0, this.b2.width, this.b2.height); q.drawImage(this.b2, 0, 0, this.cb.width, this.cb.height); }
    gl.viewport(0, 0, this.W, this.H); const Z = this.W + 'x' + this.H, odd = this.beatN & 1; [this.ca, this.cn, this.cg, this.co, this.cb].forEach((c, i) => { if (i && this.slow && this.sent[i] === Z && odd === (i & 1) && (i > 1 || !this.busy)) return; /* a slow phone sends glow and weather, and the light of a quiet scene, on alternate frames */ gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); if (this.sent[i] === Z) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); this.sent[i] = Z; });
    gl.uniform2f(u.uR, this.W, this.H); gl.uniform1f(u.uT, this.calm ? 3 : this.t % 1000); gl.uniform1f(u.uHz, this.hz); gl.uniform1f(u.uNight, L.night);
    const dim = { rain: 1, tide: 1, gale: .7, blizzard: 1, sand: .8, fire: .7, frost: .4, smog: .75, blackout: .1 }[w] || 0, tint = { rain: [.62, .74, .95, .22], tide: [.5, .7, .9, .25], sand: [1.25, .85, .45, .45], fire: [1.3, .6, .35, .3], smog: [1.1, .98, .66, .42], blackout: [.35, .45, .85, .3], blizzard: [.95, 1.02, 1.2, .42], frost: [.8, .95, 1.2, .2], heat: [1.25, .95, .6, .2], drought: [1.2, .95, .65, .22], redtide: [1.2, .55, .65, .2], gale: [.7, .8, 1, .2], bloom: [1.15, .95, 1, .08] }[w] || [1, 1, 1, 0];
    gl.uniform1f(u.uStorm, dim * k); gl.uniform4f(u.uTint, tint[0], tint[1], tint[2], tint[3] * k); gl.uniform1f(u.uFog, 1 + dim * k * (w === 'smog' ? 2.6 : .7)); gl.uniform1f(u.uHeat, this.calm ? 0 : (w === 'heat' || w === 'drought' || w === 'fire' ? 1.6 * k : this.biome === 'desert' ? clamp(L.el * 1.5 - .35, 0, 1) * (1 - L.night) * 1.1 : 0));
    gl.uniform1f(u.uRay, L.night > .5 ? 0 : (.5 - L.el * .25) * (this.biome === 'forest' ? 1.7 : 1) * (1 - dim * k * .8)); gl.uniform1f(u.uPeril, this.peril * (this.soft ? .62 : .42 + .4 * (this.thump || 0))); gl.uniform1f(u.uFin, this.fin); gl.uniform1f(u.uShake, this.soft ? 0 : Math.round((Math.random() - .5) * this.shake * 2)); gl.uniform1f(u.uFlash, this.soft ? 0 : this.flash); gl.uniform1f(u.uMood, this.mood); gl.uniform1f(u.uDark, this.dark || 0); gl.uniform1f(u.uGrim, this.tier || 0); gl.uniform1f(u.uAur, this.biome === 'mountain' ? L.night * (1 - dim * k * .8) : 0); gl.uniform1f(u.uBio, this.biome === 'beach' ? L.night : 0); gl.uniform1f(u.uCool, this.biome === 'desert' ? L.dusk : 0); gl.uniform1f(u.uLamp, this.lamp || 0); gl.uniform1f(u.uWet, this.biome === 'city' ? Math.max(.14, w === 'rain' ? k : 0) : 0); gl.uniform1f(u.uStar, this.biome === 'city' ? w === 'blackout' ? k * 1.6 : -.35 : this.biome === 'desert' ? 1.1 : 0); gl.uniform1f(u.uLn, Math.min(12, lights.length));
    L.P.forEach((c, i) => gl.uniform3f(u[['uZen', 'uMid', 'uHor', 'uSun', 'uAmb'][i]], ...c)); gl.uniform3f(u.uDir, ...L.dir); gl.uniform2f(u.uSP, ...L.sun); gl.uniform2f(u.uMP, ...L.moon); gl.uniform2f(u.uSea, ...this.sea);
    const pos = new Float32Array(36), col = new Float32Array(36); lights.slice(0, 12).forEach((l, i) => { pos.set([l[0], l[1], l[2]], i * 3); const p = l[4] * (.15 + .95 * Math.max(L.night, this.lamp || 0)); col.set(v3(l[3]).map(v => v * p), i * 3); }); gl.uniform3fv(u['uL[0]'], pos); gl.uniform3fv(u['uLC[0]'], col);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /* how long our own work takes, evened out over a second or two. A phone that cannot keep up gets fewer specks and
     a slower glow; one that recovers gets them back. The size and shape of the pixels never change */
  pace(ms, dt) { this.last = ms; this.load = (this.load ?? 8) + (Math.min(ms, 90) - (this.load ?? 8)) * Math.min(1, dt * .8); if (this.load > 17) this.slow = 1; else if (this.load < 9) this.slow = 0; }
  tick(dt) { const t0 = performance.now(); this.beatN = (this.beatN | 0) + 1; this.glide(dt); if (this.zoomWas && !this.hero) { this.zoom = this.zoomWas; this.zoomWas = 0; this.resize(); } this.update(dt); this.draw(); this.pace(performance.now() - t0, dt); }
  /* a small picture of this biome at another hour, in other weather, with nobody in it */
  /* another place, built a slice at a time with nobody in it */
  *tour(b, tier) { const W = this.W; this.S = null; this.W = 0; this.setup(b, { tier, turn: 0, sp: [], none: 1 }); this.W = W; const B = Object.create(this), g = B.scenes(); while (!g.next().done) yield; for (const k of Object.keys(B)) this[k] = B[k]; this.S = null; yield; }
  postcard(tod, wx, w, h, top = .16, tier = 0) { const k = ['tier', 'devil', 'star', 'tod', 'S', 'wx', 'wxS', 'wxK', 'air', 'marks', 'bits', 'flash', 'mood'], o = k.map(q => this[q]); Object.assign(this, { tier, devil: null, star: null, tod, S: null, wx, wxS: wx, wxK: wx ? 1 : 0, air: [], marks: [], bits: [], flash: 0, mood: 0 }); if (wx) for (let i = 0; i < 40; i++) this.ambient(.05); this.bolt = null; this.draw(); const c = canvas(w, h), g = c.getContext('2d'), s = Math.min(this.W / w, this.H / h); g.imageSmoothingEnabled = false; g.drawImage(this.cv, (this.W - w * s) / 2, clamp(this.H * top, 0, this.H - h * s), w * s, h * s, 0, 0, w, h); k.forEach((q, i) => { this[q] = o[i]; }); return c; }
  /* which animal or plant is under this point? (css px) */
  hit(x, y) { x /= this.css; y /= this.css; let b = null, m = Math.max(20, 38 / this.css); for (const a of [...this.agents, ...this.plants]) { if (a.dead) continue; const [px, py] = this.pos(a), d = Math.hypot(px - x, (py - (a.fly ? 16 : 7)) - y) + (a.i !== undefined ? 5 : 0); if (d < m) { m = d; b = a.sp; } } return b; }
}
globalThis.SCENE = { Scene, SKY };
})();
