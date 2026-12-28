/* 3D renderer: WebGL2, instanced meshes, GGX (PBR) lighting, shadow mapping */
const R3D=(()=>{
const c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none';
const g=c.getContext('webgl2',{antialias:true});if(!g)return null;
document.body.insertBefore(c,document.getElementById('c'));
const VS=`#version 300 es
layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec3 O;layout(location=3)in vec3 S;layout(location=4)in float A;layout(location=5)in vec3 K;layout(location=6)in vec2 M;
uniform vec3 uC,uEye,sR,sU,sF;uniform vec4 uCam;uniform float uS,uDepth;
out vec3 w,n,k;out vec2 m;out vec3 sc;
void main(){float s=sin(A),o=cos(A);vec3 p=P*S;p.xz=mat2(o,s,-s,o)*p.xz;p+=O;vec3 q=N/S;q.xz=mat2(o,s,-s,o)*q.xz;w=p;n=q;k=K;m=M;
vec3 d=p-uC;vec3 l=vec3(dot(d,sR)/uS,dot(d,sU)/uS,dot(d,sF)/(uS*2.));sc=l*.5+.5;
if(uDepth>.5){gl_Position=vec4(l,1);return;}
vec3 r=p-uEye;float x=r.x,y=r.y*uCam.z-r.z*uCam.w,z=-r.y*uCam.w-r.z*uCam.z;
gl_Position=vec4(x*uCam.x,y*uCam.y,z*(20010./19990.)-400000./19990.,z);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 w,n,k;in vec2 m;in vec3 sc;uniform sampler2DShadow uMap;uniform vec3 uEye,uL;uniform float uRC,uDepth,uTx;out vec4 o;
void main(){if(uDepth>.5){o=vec4(1);return;}
if(m.x<0.){o=vec4(k,1);return;}
vec3 al=pow(k,vec3(2.2)),N=normalize(n),V=normalize(uEye-w);float rough=m.x,em=m.y;
if(em<0.){if(length(w.xz)>uRC)discard;vec2 q=abs(fract(w.xz/120.)-.5);al*=1.+.7*step(.49,max(q.x,q.y));al*=.85+.3*fract(sin(dot(floor(w.xz/9.),vec2(12.9,78.2)))*43758.5);em=0.;}
if(dot(N,V)<0.)N=-N;
float sh=0.;if(abs(sc.x-.5)<.5&&abs(sc.y-.5)<.5){for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(uMap,vec3(sc.xy+vec2(i,j)*uTx,sc.z-.0025));sh/=9.;}else sh=1.;
vec3 H=normalize(uL+V);float nl=max(dot(N,uL),0.),nv=max(dot(N,V),.001),nh=max(dot(N,H),0.),a2=pow(rough,4.),kk=(rough+1.)*(rough+1.)/8.;
float D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)),G=nl/(nl*(1.-kk)+kk)*nv/(nv*(1.-kk)+kk),F=.04+.96*pow(1.-max(dot(H,V),0.),5.);
vec3 c=al*mix(.18,.45,N.y*.5+.5)+(al*(1.-F)+D*G*F/(4.*nl*nv+.001)*3.14159)*nl*sh*2.2+al*em;
o=vec4(pow(c/(1.+c*.25),vec3(1./2.2)),1);}`;
const pr=g.createProgram();for(const[t,src]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const s=g.createShader(t);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(s));g.attachShader(pr,s)}
g.linkProgram(pr);g.useProgram(pr);const U={};for(const u of['uC','uEye','sR','sU','sF','uCam','uS','uDepth','uMap','uL','uRC','uTx'])U[u]=g.getUniformLocation(pr,u);
/* ---- procedural meshes ---- */
const ball=(nx,ny,f)=>{const v=[],pt=(i,j)=>{const a=i/nx*6.2832,b=j/ny*3.14159,d=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)],r=f?f(i%nx,j):1;return[d.map(x=>x*r),d]};
for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const[p,n]=pt(i+a,j+b);v.push(...p,...n)}return v};
const tri=(v,a,b,c)=>{const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const p of[a,b,c])v.push(...p,...n)};
const plant=(seed,n,h,sp,wd)=>{const v=[],R=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(seed*991+7);for(let i=0;i<n;i++){const a=i*2.39996,l=.6+R()*.4,dx=Math.cos(a),dz=Math.sin(a),mid=[dx*sp*l*.5,h*l,dz*sp*l*.5],tip=[dx*sp*l,h*l*(.45+R()*.4),dz*sp*l],s=[-dz*wd,0,dx*wd];
const L=mid.map((x,j)=>x+s[j]),Q=mid.map((x,j)=>x-s[j]);tri(v,[0,0,0],L,Q);tri(v,L,tip,Q)}return v};
const quad=[];tri(quad,[-1,0,-1],[-1,0,1],[1,0,1]);tri(quad,[-1,0,-1],[1,0,1],[1,0,-1]);for(let i=3;i<quad.length;i+=6){quad[i]=0;quad[i+1]=1;quad[i+2]=0}
const wall=[];for(let i=0;i<96;i++){const a=i/96*6.2832,b=(i+1)/96*6.2832,p=(t,y)=>[Math.cos(t),y,Math.sin(t)];tri(wall,p(a,0),p(b,0),p(b,1));tri(wall,p(a,0),p(b,1),p(a,1))}
const cube=[],gem=[],torus=[];
for(const ax of[0,1,2])for(const d of[-1,1]){const p=(u,v)=>{const q=[0,0,0];q[ax]=d;q[(ax+1)%3]=u;q[(ax+2)%3]=v*d;return q};tri(cube,p(-1,-1),p(1,-1),p(1,1));tri(cube,p(-1,-1),p(1,1),p(-1,1))}
for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1]){const a=[x,0,0],b=[0,y,0],c=[0,0,z];x*y*z>0?tri(gem,a,b,c):tri(gem,a,c,b)}
/* ring across the body: its axis is local x */
for(let i=0;i<20;i++)for(let j=0;j<8;j++){const pt=(a,b)=>{const u=a*.31416,v=b*.7854,n=[Math.sin(v),Math.cos(u)*Math.cos(v),Math.sin(u)*Math.cos(v)];return[[n[0]*.2,Math.cos(u)*.9+n[1]*.2,Math.sin(u)*.9+n[2]*.2],n]};
for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const[p,n]=pt(i+a,j+b);torus.push(...p,...n)}}
const mesh=v=>{const vao=g.createVertexArray();g.bindVertexArray(vao);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);
for(let i=0;i<2;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,24,i*12)}
const ib=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,ib);[3,3,1,3,2].forEach((sz,i)=>{g.enableVertexAttribArray(i+2);g.vertexAttribPointer(i+2,sz,g.FLOAT,false,48,[0,12,24,28,40][i]);g.vertexAttribDivisor(i+2,1)});
return{vao,ib,count:v.length/6,d:[]}};
const M={ball:mesh(ball(14,9)),food:mesh(ball(8,6)),rock:mesh(ball(7,5,(i,j)=>.7+((i*37+j*91)%10)/18)),grass:mesh(plant(1,14,1,.6,.07)),fern:mesh(plant(2,11,.7,1.1,.18)),bush:mesh(plant(3,22,1,.8,.24)),cube:mesh(cube),gem:mesh(gem),ring:mesh(torus),spark:mesh(ball(6,4)),debris:mesh(cube),ground:mesh(quad),wall:mesh(wall)};
const add=(m,x,y,z,sx,sy,sz,rot,col,rough,em)=>m.d.push(x,y,z,sx,sy,sz,rot,col[0],col[1],col[2],rough,em);
/* ---- shadow map ---- */
const SZ=2048,tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,SZ,SZ);
for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE]])g.texParameteri(g.TEXTURE_2D,k,v);
const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,tex,0);
const nz=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},L=nz([-.5,.75,-.35]),F=L.map(x=>-x),Rt=nz([-F[2],0,F[0]]),Up=[Rt[1]*F[2]-Rt[2]*F[1],Rt[2]*F[0]-Rt[0]*F[2],Rt[0]*F[1]-Rt[1]*F[0]];
const P=.98,cp=Math.cos(P),sp=Math.sin(P),TF=Math.tan(.35);let eye=[0,1,0],fl=1;
const hex=(c,dl)=>{let h,s,l;if(c<100){[h,s,l]=PAL[c%PAL.length]}else{h=(c-100)%360;s=100;l=55}l=Math.max(4,Math.min(96,l+(dl||0)))/100;const a=s/100*Math.min(l,1-l);return[0,8,4].map(n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))})};
function proj(x,y,h){const rx=x-eye[0],ry=(h||0)-eye[1],rz=y-eye[2],z=Math.max(1,-ry*sp-rz*cp);return[W/2+fl*rx/z,H/2-fl*(ry*cp-rz*sp)/z]}
/* ---- particle system: fixed cap; driven by game state, so it also works for the guest phone ---- */
let PS=[],last=0,seen=new Map();const rnd=(a,b)=>a+Math.random()*(b-a);
function emit(n,o){for(let i=0;i<n&&PS.length<900;i++){const a=rnd(0,6.283),v=rnd(.3,1)*o.v,l=rnd(.5,1)*o.life;
PS.push({x:o.x+rnd(-4,4),h:o.h,y:o.y+rnd(-4,4),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:rnd(.4,1)*o.up,g:o.g,l,L:l,s:o.s*rnd(.6,1.3),col:o.col,solid:o.solid,rot:a})}}
function particles(S,dt){if(S.t-last>.5||S.t<last){PS=[];seen.clear()}last=S.t;
for(const s of S.snakes){const p=seen.get(s.id),h=s.segs[0],r=radm(s.m),col=hex(s.c,8);
if(p&&dt){if(p.alive&&!s.alive){for(let i=0;i<s.segs.length;i+=Math.max(1,s.segs.length/16|0)){const q=s.segs[i];emit(4,{x:q.x,y:q.y,h:r,v:170,up:260,g:600,life:1.3,s:r*.3,col,solid:1})}
emit(90,{x:h.x,y:h.y,h:r,v:330,up:240,g:250,life:.9,s:4,col:[1,.75,.3]})}
else if(s.alive){if(s.m>p.m+.2)emit(5,{x:h.x,y:h.y,h:r*1.6,v:70,up:110,g:200,life:.5,s:2.6,col})
if(s.b&&Math.random()<dt*45){const q=s.segs[s.segs.length-1];emit(2,{x:q.x,y:q.y,h:r*.7,v:35,up:50,g:-20,life:.7,s:r*.22,col})}}}
seen.set(s.id,{alive:s.alive,m:s.m})}
for(const m of S.mg)if(Math.random()<dt*14)emit(1,{x:m.x,y:m.y,h:20,v:26,up:60,g:-10,life:1.1,s:2.8,col:m.k===1?[1,.82,.2]:[.25,.66,1]});
if(Math.random()<dt*12)emit(1,{x:cam.x+rnd(-1,1)*W/2/S.z,y:cam.y+rnd(-1,1)*H/2/S.z,h:rnd(10,70),v:14,up:12,g:-3,life:4,s:2,col:[.6,.95,.45]});
for(let i=PS.length-1;i>=0;i--){const p=PS[i];p.l-=dt;if(p.l<=0){PS.splice(i,1);continue}p.vh-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;
if(p.h<p.s){p.h=p.s;p.vh*=-.45;p.vx*=.7;p.vy*=.7}p.rot+=dt*4;
const k=Math.min(1,p.l/p.L*1.8),z=p.s*(p.solid?k:1);add(p.solid?M.debris:M.spark,p.x,p.h,p.y,z,z,z,p.rot,p.solid?p.col:p.col.map(v=>v*k),p.solid?.4:-1,p.solid?.3:0)}}
function draw(S){const{t,z,RC,snakes,food,mg}=S,d=Math.min(devicePixelRatio||1,1.5),w=Math.round(W*d),h=Math.round(H*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
fl=H/2/TF;const D=fl/z;eye=[cam.x,D*sp,cam.y+D*cp];
const hw=W/2/z*1.5+80,hh=H/2/z*1.7+80,vis=(x,y)=>Math.abs(x-cam.x)<hw&&Math.abs(y-cam.y)<hh;
for(const k in M)M[k].d.length=0;
add(M.ground,cam.x,0,cam.y,hw*2,1,hh*2,0,[.09,.17,.15],.95,-1);
add(M.wall,0,0,0,RC,28+4*Math.sin(t*3),RC,0,[1,.16,.16],.4,.7);
const G=130;for(let i=Math.floor((cam.x-hw)/G);i*G<cam.x+hw;i++)for(let j=Math.floor((cam.y-hh)/G);j*G<cam.y+hh;j++){if(fh(i,j,0)>.6)continue;const x=(i+fh(i,j,1))*G,y=(j+fh(i,j,2))*G;if(Math.hypot(x,y)>RC-20)continue;
const k=fh(i,j,5)*10|0,s=18+fh(i,j,3)*22,a=fh(i,j,4)*6.28,gr=[.14+fh(i,j,6)*.15,.42+fh(i,j,7)*.25,.24];
if(k<4)add(M.grass,x,0,y,s,s*1.2,s,a,gr,.6,0);else if(k<6)add(M.fern,x,0,y,s,s,s,a,gr,.5,0);else if(k<8){add(M.bush,x,0,y,s,s,s,a,gr,.5,0);if(k===7)for(let q=0;q<4;q++)add(M.food,x+Math.cos(a+q*1.6)*s*.45,s*.9,y+Math.sin(a+q*1.6)*s*.45,3.5,3.5,3.5,0,[.8,.6,.9],.5,.15)}
else add(M.rock,x,s*.25,y,s*.8,s*.55,s*.7,a,[.36,.42,.44],.85,0)}
for(const f of food){if(!vis(f.x,f.y))continue;const r=3.6+Math.min(f.v,8)*1.5,ph=f.x*.013+f.y*.017;add(M.food,f.x,r+4+Math.sin(t*3+ph)*2,f.y,r,r,r,0,hex(f.c),.25,.55)}
for(const m of mg)add(M.ball,m.x,26+Math.sin(t*3+m.x)*4,m.y,18,18,18,0,m.k===1?[1,.82,.2]:[.25,.66,1],.2,.5);
for(const s of snakes){if(!s.alive)continue;const r=radm(s.m),n=s.segs.length,sk=s.sk|0,step=Math.max(1,Math.floor(r*.35/8)),A=hex(s.c),D=hex(s.c,-24),Lg=hex(s.c,18),Dk=hex(s.c,-42),em=s.b?.35:0;
/* skins in 3D: 0 classic, 1 striped, 2 dotted, 3 rainbow, 4 diamonds, 5 neon, 6 cubes */
for(let i=n-1;i>=0;i-=step){const q=s.segs[i];if(!vis(q.x,q.y))continue;const u=i/step|0,R=r*(i>n*.72?1-(i-n*.72)/(n*.28)*.45:1),p=s.segs[i-1]||q,an=i?Math.atan2(p.y-q.y,p.x-q.x):s.a;
const body=(mesh,col,sx,sy,sz,rg,e)=>add(mesh,q.x,r,q.y,sx,sy,sz,an,col,rg,e+em);
if(sk===1){const dk=(u/3|0)%2;body(M.ball,dk?D:A,R,R,R,.35,0)}
else if(sk===3){body(M.ball,hex(100+((u*7+t*80)|0)%360),R,R,R,.25,.15)}
else if(sk===4){body(M.gem,u%2?A:Lg,R*1.45,R*1.2,R*1.2,.12,.08)}
else if(sk===5){body(M.ball,Dk,R*.85,R*.85,R*.85,.2,0);if(u%2===0)body(M.ring,A,R,R,R,.3,1.1)}
else if(sk===6){body(M.cube,u%2?A:Lg,R*.72,R*.82,R*.82,.3,0)}
else body(M.ball,A,R,R,R,.35,0);
if(sk===0&&u%2===0)add(M.food,q.x,r+R*.72,q.y,R*.55,R*.34,R*.55,an,Lg,.25,em);
if(sk===2&&u%3===0){add(M.food,q.x,r+R*.82,q.y,R*.46,R*.24,R*.46,an,D,.3,em);add(M.food,q.x,r+R*1.02,q.y,R*.18,R*.12,R*.18,an,Lg,.2,em+.2)}}
const tg=Math.sin(t*2.4+(s.id|0)*1.7);if(tg>.55){const h0=s.segs[0],len=r*(.45+(tg-.55)*1.1);add(M.cube,h0.x+Math.cos(s.a)*(r+len),r*.8,h0.y+Math.sin(s.a)*(r+len),len,r*.05,r*.11,s.a,[1,.2,.35],.3,.4)}
const q=s.segs[0],ca=Math.cos(s.a),sa=Math.sin(s.a);for(const e of[-1,1]){const x=q.x+ca*r*.55-sa*r*.48*e,y=q.y+sa*r*.55+ca*r*.48*e;
add(M.food,x,r*1.65,y,r*.34,r*.34,r*.34,0,[1,1,1],.15,.15);add(M.food,x+ca*r*.22,r*1.72,y+sa*r*.22,r*.18,r*.18,r*.18,0,[.02,.02,.03],.1,0)}}
particles(S,S.dt);
const sz=Math.max(hw,hh)*1.1;
g.uniform3f(U.uC,cam.x,0,cam.y);g.uniform3fv(U.uEye,eye);g.uniform3fv(U.sR,Rt);g.uniform3fv(U.sU,Up);g.uniform3fv(U.sF,F);g.uniform3fv(U.uL,L);
g.uniform4f(U.uCam,2*fl/W,2*fl/H,cp,sp);g.uniform1f(U.uS,sz);g.uniform1f(U.uRC,RC);g.uniform1f(U.uTx,1/SZ);g.uniform1i(U.uMap,0);g.enable(g.DEPTH_TEST);
for(const k in M){const m=M[k];g.bindBuffer(g.ARRAY_BUFFER,m.ib);g.bufferData(g.ARRAY_BUFFER,new Float32Array(m.d),g.DYNAMIC_DRAW)}
const pass=skip=>{for(const k in M){const m=M[k];if(!m.d.length||m===M.spark||skip&&(m===M.ground||m===M.wall))continue;g.bindVertexArray(m.vao);g.drawArraysInstanced(g.TRIANGLES,0,m.count,m.d.length/12)}};
g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,SZ,SZ);g.clear(g.DEPTH_BUFFER_BIT);g.uniform1f(U.uDepth,1);pass(true);
g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,tex);g.viewport(0,0,w,h);g.clearColor(.035,.043,.055,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform1f(U.uDepth,0);pass(false);
const sm=M.spark;if(sm.d.length){g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);g.bindVertexArray(sm.vao);g.drawArraysInstanced(g.TRIANGLES,0,sm.count,sm.d.length/12);g.depthMask(true);g.disable(g.BLEND)}}
return{draw,proj}})();
