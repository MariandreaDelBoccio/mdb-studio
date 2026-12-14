import{W as ve,S as te,N as pe,a as me,r as fe,b as de,D as oe,T as he,L as Me,s as ge,V as B,M as xe,c as we,G as be,n as S,o as ye}from"./three.module-D-Nfe-Jq.js";import{R as Re}from"./RoomEnvironment-CpBbeCxF.js";import{m as Se,c as Te,b as ze,a as Ae,h as Le,s as Ce,r as Be}from"./models-NwN_LbWx.js";const De="#1d1814",D=1.6,Ee=`
  uniform float uVel;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    // fast scrolling bends the sheet like wet clay
    float bend = sin(uv.x * 3.14159);
    p.z += bend * uVel * 0.6;
    p.y += bend * uVel * 0.08;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`,Ue=`
  precision highp float;
  uniform sampler2D tA;
  uniform sampler2D tB;
  uniform float uMix;
  uniform float uVel;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uAspect;
  varying vec2 vUv;

  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float noise(float x) {
    float i = floor(x);
    float f = fract(x);
    return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
  }
  float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  vec3 sampleSplit(sampler2D t, vec2 uv, float s) {
    return vec3(
      texture2D(t, uv + vec2(0.0, s)).r,
      texture2D(t, uv).g,
      texture2D(t, uv - vec2(0.0, s)).b
    );
  }

  float roundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 uv = vUv;

    // rounded corners
    vec2 pp = (uv - 0.5) * vec2(uAspect, 1.0);
    float box = roundBox(pp, vec2(uAspect * 0.5, 0.5), 0.035);
    if (box > 0.0) discard;

    // glaze lens under the cursor
    vec2 m = (uv - uMouse) * vec2(uAspect, 1.0);
    float d = length(m);
    float R = 0.2;
    float lens = (1.0 - smoothstep(R * 0.6, R, d)) * uHover;
    uv = mix(uv, uMouse + (uv - uMouse) * 0.82, lens);

    // the glaze pour: new work is revealed under a running vermilion sheet
    float top = 1.0 - vUv.y;
    float drip = noise(vUv.x * 6.0 + 3.1) * 0.22 + noise(vUv.x * 19.0) * 0.07 + noise(vUv.x * 41.0) * 0.025;
    float front = uMix * 1.45 - 0.2;
    float g = (front + drip - 0.15) - top; // > 0 : covered by the next project
    float split = uVel * 0.012;
    vec3 a = sampleSplit(tA, uv, split);
    vec3 b = sampleSplit(tB, uv, split);
    vec3 col = mix(a, b, step(0.0, g));

    // the glaze sheet itself, just ahead of the reveal
    float band = smoothstep(-0.075, -0.06, g) * (1.0 - smoothstep(-0.004, 0.0, g));
    band *= smoothstep(0.0, 0.04, uMix) * (1.0 - smoothstep(0.96, 1.0, uMix));
    vec3 glaze = vec3(0.72, 0.2, 0.1);
    float thick = clamp((g + 0.075) / 0.075, 0.0, 1.0);
    glaze *= 0.75 + 0.35 * thick;
    float spec = pow(1.0 - abs(thick - 0.72) / 0.72, 10.0);
    glaze += vec3(1.0, 0.85, 0.75) * spec * 0.55;
    col = mix(col, glaze, band);

    // lens rim catches light
    float rim = smoothstep(R * 0.86, R * 0.96, d) * (1.0 - smoothstep(R * 0.96, R, d)) * uHover;
    col += rim * 0.18;
    col += lens * 0.03;

    col += (grain(vUv * 900.0 + uTime) - 0.5) * 0.035;
    float edge = 1.0 - smoothstep(-0.004, 0.0, box);
    gl_FragColor = vec4(col, edge);
  }
`;function Ve(T,l){switch(T){case"kai":return Be(l);case"brote":return Ce(l);case"muse":return Le(l);case"nucleo":return Ae(l);default:return ze(l)[0]}}function Fe(T,l,s,b){const{items:m}=b,u=new ve({canvas:T,antialias:!0,alpha:!1});u.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),u.outputColorSpace=te,u.toneMapping=pe,u.setClearColor(De);const v=new me,E=new fe(u),U=E.fromScene(new Re,.04).texture;v.environment=U,v.environmentIntensity=.8;const p=new de(30,1,.1,100);p.position.z=12;const V=new oe("#fff1dc",2);V.position.set(-3,4,8),v.add(V);const G=new oe("#ffb39c",1.6);G.position.set(4,1,-3),v.add(G);const ne=new he,M=m.map(e=>{const t=ne.load(e.image);return t.colorSpace=te,t.anisotropy=4,t.minFilter=Me,t}),r={tA:{value:M[0]},tB:{value:M[Math.min(1,M.length-1)]},uMix:{value:0},uVel:{value:0},uTime:{value:0},uMouse:{value:new B(.5,.5)},uHover:{value:0},uAspect:{value:D}},H=new ge({uniforms:r,vertexShader:Ee,fragmentShader:Ue,transparent:!0});H.toneMapped=!1;const f=new xe(new we(1,1,48,32),H);v.add(f);const se=Se(),ae=m.map(e=>{const t=new be,o=Ve(e.id,se),{radius:n}=Te(o);return t.add(o),t.userData.radius=n*(o.userData.fit??1),t.visible=!1,v.add(t),t});let i=1,c=1,d=b.wide();const k=()=>{const e=s.getBoundingClientRect();if(!e.width||!e.height)return;u.setSize(e.width,e.height,!1),p.aspect=e.width/e.height,p.updateProjectionMatrix(),c=2*Math.tan(S.degToRad(p.fov/2))*p.position.z,i=c*p.aspect,d=b.wide();let o=d?i*.56:i*.9,n=o/D;const a=c*(d?.68:.4);n>a&&(n=a,o=n*D),f.scale.set(o,n,1),d?f.position.set(-i/2+i*.06+o/2,-c*.02,0):f.position.set(0,c*.12,0)};k();const F=new ResizeObserver(k);F.observe(s);const P=new ye,j=new B;let z=0;const q=new B(.5,.5),I=(e,t)=>{const o=s.getBoundingClientRect();j.set((e-o.left)/o.width*2-1,-((t-o.top)/o.height)*2+1),P.setFromCamera(j,p);const n=P.intersectObject(f)[0];return(n==null?void 0:n.uv)??null},_=e=>{const t=I(e.clientX,e.clientY);z=t&&e.pointerType!=="touch"?1:0,t&&q.copy(t),s.style.cursor=t?"pointer":""},O=()=>{z=0};let W=0;const X=e=>{e.target.closest("a, button")||I(e.clientX,e.clientY)&&window.open(m[W].href,"_blank","noopener")};s.addEventListener("pointermove",_,{passive:!0}),s.addEventListener("pointerleave",O),s.addEventListener("click",X);let Y=!0;const N=new IntersectionObserver(([e])=>Y=e.isIntersecting);N.observe(l);const J=()=>{const e=l.getBoundingClientRect(),t=e.height-window.innerHeight;return(t>0?S.clamp(-e.top/t,0,1):0)*(m.length-1)};let g=J(),A=0,h=0,L=0,K=performance.now(),Q=-1;const Z=e=>e*e*(3-2*e),$=e=>{L=requestAnimationFrame($);const t=Math.min(.05,(e-K)/1e3);if(K=e,!Y||document.hidden)return;h+=t;const o=J(),n=g+(o-g)*Math.min(1,t*8);A+=((n-g)/Math.max(t,.001)-A)*Math.min(1,t*6),g=n;const a=Math.min(m.length-1,Math.floor(g)),re=g-a,C=a>=m.length-1?0:Z(S.clamp((re-.22)/.6,0,1));r.tA.value=M[a],r.tB.value=M[Math.min(m.length-1,a+1)],r.uMix.value=C,r.uVel.value=S.clamp(A,-2.5,2.5)*.35,r.uTime.value=h,r.uHover.value+=(z-r.uHover.value)*Math.min(1,t*7),r.uMouse.value.lerp(q,Math.min(1,t*10));const y=C>.5?a+1:a;W=y,y!==Q&&(Q=y,b.onIndex(y));const ie=d?Math.min(c*.16,i*.11):c*.12;ae.forEach((x,w)=>{const R=w-(a+C),ee=Math.abs(R);if(ee>.6){x.visible=!1;return}x.visible=!0;const ce=1-Z(Math.min(1,ee/.55));x.scale.setScalar(Math.max(.001,ie/x.userData.radius*ce));const le=d?i/2-i*.17:i*.28,ue=d?c*.13:f.position.y-f.scale.y/2;x.position.set(le+Math.sin(h*.6+w)*.05,ue-R*c*.08+Math.sin(h*.9+w)*.08,1.5),x.rotation.set(.35+Math.sin(h*.5+w)*.12+R*1.5,h*.45+w*1.3+R*4,Math.sin(h*.4)*.08)}),u.render(v,p)};return L=requestAnimationFrame($),()=>{cancelAnimationFrame(L),s.removeEventListener("pointermove",_),s.removeEventListener("pointerleave",O),s.removeEventListener("click",X),F.disconnect(),N.disconnect(),M.forEach(e=>e.dispose()),v.traverse(e=>{e.isMesh&&(e.geometry.dispose(),e.material.dispose())}),U.dispose(),E.dispose(),u.dispose()}}export{Fe as startGallery};
