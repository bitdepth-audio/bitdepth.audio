// Frostlight Village's WebGL renderer. index.html runs it in a Worker on an OffscreenCanvas where the browser
// can (the page's thread then only simulates and lays out labels); else world.js imports it on the page.
// Either way it draws from one Float32Array per frame that world.js packs; scene.F names its fields.

// scene: {F, shows (the fireworks), aa, reduced, npcs, elves, models, stars (counts), meshes: name -> Float32Array of
// 7-float vertices (static, avatar, lake, gate, skaterA, skaterB, star, carry, sled, sleigh, shadow, npcs, evolved, elf0..;
// parked and ride2, ride3.. once vehicles.js has built them),
// npcK (each npcs vertex's villager), chunks (runs of meshes.static, each with a bounding sphere)}.
export function makeGL(canvas,scene){
 // WebGL2 where there is one (native VAOs and instancing), WebGL1 with their extensions, then without them.
 const opts={antialias:scene.aa,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false};
 let gl,gl2=false,api=null;for(const k of ['webgl2','webgl']){try{gl=canvas.getContext(k,opts)}catch{}if(gl){gl2=k==='webgl2';api=k;break}}
 if(!gl)return null;
 const {F,shows,reduced,meshes,chunks}=scene,NPCS=Math.max(1,scene.npcs);
 // Every program compiles and links before any is checked: each check waits on the GPU process, so the five wait once
 // each, not once per shader as well (a compile log is read only when a link fails).
 const sh=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s};
 const prog=(vs,fs)=>{let p=gl.createProgram(),v=sh(gl.VERTEX_SHADER,vs),f=sh(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,v);gl.attachShader(p,f);gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return {p,v,f,u:{},a:{}}};
 function linked(pr){let p=pr.p;if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(pr.v)||gl.getShaderInfoLog(pr.f)||gl.getProgramInfoLog(p));
  for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){let n=gl.getActiveUniform(p,i).name;pr.u[n]=gl.getUniformLocation(p,n)}
  for(let i=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i--;){let n=gl.getActiveAttrib(p,i).name;pr.a[n]=gl.getAttribLocation(p,n)}}
 const CAM='uniform vec3 cam,R,U,F;uniform float S,W,H,CY;\nvec4 proj(vec3 q){vec3 v=q-cam;float d=dot(v,F);return vec4(2.*S/W*dot(v,R),2.*S/H*dot(v,U)+(1.-2.*CY)*d,1.0012*d-.3,d);}\n';
 let P,sky,snowP,fw,fwBuf,glowP,glowBuf,glowCap=0,bufs={},snowBuf,snowCount=reduced?300:1000,inst,vx,instBuf,starBuf,nStars=0,lay={};
 const instData=new Float32Array(64*4),copy=(i,x,y,z,rot)=>{i*=4;instData[i]=x;instData[i+1]=y;instData[i+2]=z;instData[i+3]=rot};
 const starData=new Float32Array(Math.max(1,scene.stars)*8);
 const ELVES=Math.max(1,scene.elves),MODELS=scene.models,elfData=new Float32Array(MODELS*ELVES*5),elfN=new Int32Array(MODELS);let elfBuf;
 // GL2 natively, else the WebGL1 extensions; without them each draw binds its attributes as before.
 const vao=()=>gl2?gl.createVertexArray():vx?vx.createVertexArrayOES():null;
 const bindVao=v=>gl2?gl.bindVertexArray(v):vx&&vx.bindVertexArrayOES(v);
 const divisor=(i,d)=>gl2?gl.vertexAttribDivisor(i,d):inst.vertexAttribDivisorANGLE(i,d);
 const drawInst=(n,count)=>gl2?gl.drawArraysInstanced(gl.TRIANGLES,0,n,count):inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,n,count);
 // A vertex layout is recorded once into a VAO; with no VAO it is replayed for each draw and undone after.
 function layout(attach){let l={attach,on:[],vao:vao()};if(l.vao){bindVao(l.vao);attach(l);bindVao(null)}return l}
 function attr(l,loc,buf,size,stride,off,div){if(loc===undefined||loc<0)return;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride,off);if(div)divisor(loc,1);l.on.push(loc,div?1:0)}
 function use(l){if(l.vao)bindVao(l.vao);else{l.on.length=0;l.attach(l)}}
 function done(l){if(l.vao)return;for(let i=0;i<l.on.length;i+=2){gl.disableVertexAttribArray(l.on[i]);if(l.on[i+1])divisor(l.on[i],0)}}
 const meshAttrs=(l,b)=>{attr(l,P.a.p,b,3,28,0);attr(l,P.a.c,b,3,28,12);attr(l,P.a.e,b,1,28,24)};
 const meshL=b=>lay[b.name]||(lay[b.name]=layout(l=>meshAttrs(l,b)));
 function init(){
  P=prog(CAM+'attribute vec3 p;attribute vec3 c;attribute float e;attribute vec4 o;attribute float k,s;uniform vec4 npc['+NPCS+'];uniform float fd,ia,ta;varying vec3 vc;varying float ve,vf,vh;void main(){vec4 m=k<-.5?o:npc[int(k+.5)];if(ia>.5){m.y+=sin(ta*2.+m.w)*.18;m.w=ta*1.6+m.w;}float cr=cos(m.w),sr=sin(m.w);float z=p.z+(p.y<.24?sign(p.x)*s:0.);vec3 q=vec3(p.x*cr+z*sr,p.y,-p.x*sr+z*cr)+m.xyz;gl_Position=proj(q);vc=c;ve=e;float d=length(q-cam);vf=1.-exp(-pow(d*fd,1.55));vh=q.x*1.7+q.z*2.3+q.y*3.1;}',
   'precision mediump float;uniform vec3 fogc,tint;uniform float t;varying vec3 vc;varying float ve,vf,vh;void main(){vec3 c=vc;float f=vf;if(ve>1.5){c*=.8+.5*(.5+.5*sin(t*2.4+vh));f*=.45;}else if(ve>.5){c*=1.12;f*=.55;}else c*=tint;gl_FragColor=vec4(mix(c,fogc,f),1.);}');
  sky=prog('attribute vec2 p;void main(){gl_Position=vec4(p,.9999,1.);}',
   'precision highp float;uniform vec3 R,U,F,fogc;uniform float S,W,H,CY,D,t,aur,star,warm;\n'+
   'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+
   'void main(){float sx=gl_FragCoord.x/D,sy=H-gl_FragCoord.y/D;vec3 dir=normalize(F+R*(sx-W*.5)/S+U*(H*CY-sy)/S);float el=dir.y,az=atan(dir.x,-dir.z);\n'+
   'vec3 col=mix(fogc,vec3(.36,.6,.62),smoothstep(0.,.12,el));col=mix(col,vec3(.13,.3,.38),smoothstep(.08,.34,el));col=mix(col,vec3(.05,.12,.18),smoothstep(.3,.85,el));\n'+
   'if(el<0.)col=mix(fogc,vec3(.62,.78,.8),smoothstep(0.,-.4,el));\n'+
   'vec3 gold=mix(fogc,vec3(.98,.62,.46),smoothstep(0.,.1,el));gold=mix(gold,vec3(.52,.36,.5),smoothstep(.08,.32,el));gold=mix(gold,vec3(.14,.13,.27),smoothstep(.3,.85,el));col=mix(col,el<0.?col:gold,warm);\n'+
   'col=mix(col,col*vec3(.55,.62,.8),clamp(star-1.,0.,1.)*smoothstep(-.05,.2,el));\n'+
   'if(el>-.02&&el<.75&&aur>0.)for(int k=0;k<2;k++){float fk=float(k);float c=.3+fk*.09+.05*sin(az*2.3+t*.05+fk*2.)+.025*sin(az*6.1-t*.09);float b=exp(-pow((el-c)/(.045+fk*.02),2.));float st=.55+.45*sin(az*48.+sin(az*4.+t*.17)*5.+fk);\n'+
   'vec3 ac=mix(vec3(.42,.95,.74),vec3(.62,.6,.98),smoothstep(-.03,.07,el-c)+fk*.4);col+=ac*b*st*(.42-fk*.17)*aur*smoothstep(-.02,.1,el);}\n'+
   'if(el>.04){vec2 g=vec2(az*52.,el*104.);vec2 cl=floor(g);float hs=hash(cl);if(hs>1.-.028*max(star,.3)){vec2 o=fract(g)-.5-(vec2(hash(cl+3.),hash(cl+7.))-.5)*.6;float s=smoothstep(.16,0.,length(o))*(.55+.45*sin(t*(1.5+hs*3.)+hs*90.))*min(star,1.6);col+=vec3(.9,.97,1.)*s*smoothstep(.04,.25,el);}}\n'+
   'vec3 md=normalize(vec3(.62,.3,-.72));float m=dot(dir,md);col+=vec3(1.,.95,.82)*(smoothstep(.9997,.99982,m)*.9+pow(max(m,0.),500.)*.25+pow(max(m,0.),30.)*.06)*clamp(star*1.5,0.,1.);\n'+
   'gl_FragColor=vec4(col,1.);}');
  snowP=prog(CAM+'attribute vec4 p;uniform float t,D,sp,wind,am;varying float va;void main(){vec3 box=vec3(30.,14.,30.);vec3 q=p.xyz+vec3(sin(t*.6+p.w*20.)*.7+t*wind*(.6+p.w*.8),-t*sp*(.7+p.w*.8),cos(t*.4+p.w*13.)*.5);q=mod(q-cam+box*.5,box)-box*.5+cam;q.y=mod(q.y,14.)-1.;vec4 c=proj(q);gl_Position=c;float d=max(c.w,.3);gl_PointSize=clamp((.035+p.w*.04)*S/d*D,1.,9.*D);va=am*clamp(1.2-d/40.,0.,1.)*(.55+p.w*.45);}',
   'precision mediump float;varying float va;void main(){vec2 c=gl_PointCoord-.5;float a=smoothstep(.5,.15,length(c))*va;gl_FragColor=vec4(1.,1.,1.,a);}');
  fw=prog(CAM+'attribute vec4 a;uniform float t,D;varying vec3 vcol;varying float va;uniform vec3 fc;float h(float n){return fract(sin(n)*43758.5453);}void main(){float b=a.w,per=2.8,ph=t/per+b*.37,cyc=floor(ph),f=fract(ph),sd=cyc*7.13+b*3.1;vec3 c=vec3(fc.x+(h(sd)-.5)*12.,13.+h(sd+1.)*6.,fc.z+(h(sd+2.)-.5)*8.);float e=1.-pow(1.-min(f*1.6,1.),3.);vec3 q=c+a.xyz*e*(4.5+h(sd+3.)*2.5)-vec3(0.,f*f*3.5,0.);vec4 cp=proj(q);gl_Position=cp;gl_PointSize=clamp(.16*S/max(cp.w,1.)*D,1.,10.*D);float k=h(sd+4.);vcol=k<.25?vec3(1.,.78,.42):k<.5?vec3(.5,1.,.84):k<.75?vec3(1.,.45,.5):vec3(.75,.68,1.);va=pow(1.-f,1.4)*step(.04,f);}',
   'precision mediump float;varying vec3 vcol;varying float va;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vcol*va*smoothstep(.5,0.,d)*1.6,1.);}');
  glowP=prog(CAM+'attribute vec4 a;attribute vec4 c;uniform float D,sb,ta;varying vec4 vc;void main(){vec3 q=a.xyz;float s=a.w;vc=c;if(sb>.5){q.y+=sin(ta*2.+a.w)*.18;s=1.6;vc.a*=.75+.25*sin(ta*3.+a.w*1.7);}vec4 cp=proj(q);gl_Position=cp;gl_PointSize=clamp(s*S/max(cp.w,.5)*D,1.,90.*D);}',
   'precision mediump float;varying vec4 vc;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vc.rgb*vc.a*g,1.);}');
  for(const pr of [P,sky,snowP,fw,glowP])linked(pr);
  glowBuf=gl.createBuffer();glowCap=0;
  // Stars and shadows draw as instances: one call each, an offset and turn per copy.
  inst=gl2||gl.getExtension('ANGLE_instanced_arrays');vx=gl2?null:gl.getExtension('OES_vertex_array_object');lay={};
  instBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferData(gl.ARRAY_BUFFER,instData.byteLength,gl.DYNAMIC_DRAW);
  starBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,starBuf);gl.bufferData(gl.ARRAY_BUFFER,starData.byteLength,gl.DYNAMIC_DRAW);
  let fwd=[];for(let b=0;b<6;b++)for(let i=0;i<70;i++){let u=Math.random()*2-1,th=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u);fwd.push(r*Math.cos(th),u,r*Math.sin(th),b)}
  fwBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,fwBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(fwd),gl.STATIC_DRAW);
  bufs={};
  const up=(name,data)=>{let b=bufs[name]||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);bufs[name]=b;b.name=name;b.n=data.length/7};
  for(const name in meshes)if(name!=='npcs'&&meshes[name])up(name,meshes[name]);
  // The villagers share one buffer; k picks each vertex's offset and turn from the npc uniforms, so they draw in one call.
  {let kb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,kb);gl.bufferData(gl.ARRAY_BUFFER,scene.npcK,gl.STATIC_DRAW);up('npcs',meshes.npcs);
   lay.npcs=layout(l=>{meshAttrs(l,bufs.npcs);attr(l,P.a.k,kb,1,0,0)})}
  // Shadows copy offsets from instBuf; stars from starBuf, which holds each star's rest position and index and changes only when one is picked up.
  if(inst){lay.shadow=layout(l=>{meshAttrs(l,bufs.shadow);attr(l,P.a.o,instBuf,4,0,0,true)});lay.star=layout(l=>{meshAttrs(l,bufs.star);attr(l,P.a.o,starBuf,4,32,0,true)})}
  // The couriers: eight models (four coats, with and without a parcel), one instanced call each. Per copy: offset and turn (o), leg stride (s).
  elfBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,elfBuf);gl.bufferData(gl.ARRAY_BUFFER,elfData.byteLength,gl.DYNAMIC_DRAW);
  if(inst)for(let m=0;m<MODELS;m++)lay['elf'+m]=layout(l=>{meshAttrs(l,bufs['elf'+m]);attr(l,P.a.o,elfBuf,4,20,m*ELVES*20,true);attr(l,P.a.s,elfBuf,1,20,m*ELVES*20+16,true)});
  lay.starGlow=layout(l=>{attr(l,glowP.a.a,starBuf,4,32,0);attr(l,glowP.a.c,starBuf,4,32,16)});bufs.up=up;
  gl.bindBuffer(gl.ARRAY_BUFFER,starBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,starData);
  bufs.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bufs.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  let s=new Float32Array(snowCount*8),r=1;for(let i=0;i<s.length;i++){r=(r*16807)%2147483647;s[i]=(r/2147483647)*(i%4===3?1:i%4===1?14:30)}
  snowBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,snowBuf);gl.bufferData(gl.ARRAY_BUFFER,s,gl.STATIC_DRAW);
  lay.sky=layout(l=>attr(l,sky.a.p,bufs.quad,2,0,0));lay.snow=layout(l=>attr(l,snowP.a.p,snowBuf,4,0,0));lay.fw=layout(l=>attr(l,fw.a.a,fwBuf,4,0,0));
  lay.glow=layout(l=>{attr(l,glowP.a.a,glowBuf,4,32,0);attr(l,glowP.a.c,glowBuf,4,32,16)});
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 }
 init();
 canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
 canvas.addEventListener('webglcontextrestored',init);
 // This frame's state, copied out of the packed frame (which can then go straight back) and read through views.
 let S=null,cam,R,U,Fw,fogc,tint,npcO,glowV,e0=0,g0=0,w=1,h=1,dpr=1,clock=0,scale=1,cy=.5;
 function views(n){S=new Float32Array(n);const v=(o,k)=>S.subarray(o,o+k);cam=v(F.cam,3);R=v(F.R,3);U=v(F.U,3);Fw=v(F.F,3);fogc=v(F.fog,3);tint=v(F.tint,3);npcO=v(F.npc,NPCS*4);e0=F.npc+NPCS*4;g0=e0+scene.elves*6;glowV=S.subarray(g0)}
 function camU(pr){let u=pr.u;gl.uniform3fv(u.cam,cam);gl.uniform3fv(u.R,R);gl.uniform3fv(u.U,U);gl.uniform3fv(u.F,Fw);gl.uniform1f(u.S,scale);gl.uniform1f(u.W,w);gl.uniform1f(u.H,h);gl.uniform1f(u.CY,cy)}
 // Is a sphere at least partly on screen? Distance to each side plane of the same pinhole view.
 function onScreen(x,y,z,r){
  let vx=x-cam[0],vy=y-cam[1],vz=z-cam[2],d=vx*Fw[0]+vy*Fw[1]+vz*Fw[2];
  if(d<-r)return false;
  let kx=w*.5/scale,kt=h*cy/scale,kb=h*(1-cy)/scale,sx=Math.abs(vx*R[0]+vy*R[1]+vz*R[2]),sy=vx*U[0]+vy*U[1]+vz*U[2];
  return sx-kx*d<=r*Math.sqrt(1+kx*kx)&&sy-kt*d<=r*Math.sqrt(1+kt*kt)&&-sy-kb*d<=r*Math.sqrt(1+kb*kb);
 }
 function drawMesh(b,x=0,y=0,z=0,rot=0){let l=meshL(b);use(l);gl.vertexAttrib4f(P.a.o,x,y,z,rot);gl.drawArrays(gl.TRIANGLES,0,b.n);done(l)}
 // n copies of b at the offsets in data (4 floats each, every `step`); one instanced call where the GPU can.
 function drawCopies(name,n,data,step=4){
  if(!n)return;
  if(!inst){for(let i=0;i<n*step;i+=step)drawMesh(bufs[name],data[i],data[i+1],data[i+2],data[i+3]);return}
  let l=lay[name];use(l);drawInst(bufs[name].n,n);done(l);
 }
 // The static chunks on screen, merged into runs of neighbouring ranges.
 function drawStatic(){
  let l=meshL(bufs.static);use(l);gl.vertexAttrib4f(P.a.o,0,0,0,0);
  let from=-1,to=0;
  for(let i=0;i<chunks.length;i++){const c=chunks[i];
   if(onScreen(c.x,c.y,c.z,c.r)){if(from<0)from=c.first;else if(c.first!==to){gl.drawArrays(gl.TRIANGLES,from,to-from);from=c.first}to=c.first+c.n}
  }
  if(from>=0)gl.drawArrays(gl.TRIANGLES,from,to-from);
  done(l);
 }
 return {gl:true,api,
 // A mesh that changed (the avatar's clothes, the evolving village): kept for a context restore.
 mesh(name,data){meshes[name]=data;if(!gl.isContextLost())bufs.up(name,data)},
 // The uncollected stars: rest position and index, then the glow colour, 8 floats each.
 stars(data,n){starData.set(data);nStars=n;if(!gl.isContextLost()){gl.bindBuffer(gl.ARRAY_BUFFER,starBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,starData)}},
 draw(frame){
  if(gl.isContextLost())return;
  if(!S||S.length!==frame.length)views(frame.length);
  S.set(frame);
  w=S[F.W];h=S[F.H];dpr=S[F.D];clock=S[F.t];scale=S[F.S];cy=S[F.CY];
  const overview=S[F.overview],firstPerson=S[F.first],expanded=S[F.expanded],festive=S[F.festive],lite=S[F.lite];
  if(canvas.width!==S[F.CW]||canvas.height!==S[F.CH]){canvas.width=S[F.CW];canvas.height=S[F.CH]}
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT);
  // Scene.
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.useProgram(P.p);camU(P);gl.uniform3fv(P.u.fogc,fogc);gl.uniform3fv(P.u.tint,tint);gl.uniform1f(P.u.t,clock);gl.uniform1f(P.u.ta,clock);gl.uniform1f(P.u.ia,0);gl.uniform1f(P.u.fd,(overview?.0055:.0115)*S[F.fd]);gl.vertexAttrib1f(P.a.k,-1);gl.vertexAttrib1f(P.a.s,0);
  drawStatic();if(onScreen(35,4,-9,16))drawMesh(bufs.lake);if(bufs.parked)drawMesh(bufs.parked);if(!expanded)drawMesh(bufs.gate);if(bufs.evolved)drawMesh(bufs.evolved);
  let ns=0;for(let i=0;i<scene.npcs;i++){let o=i*4;if(onScreen(npcO[o],1.2,npcO[o+2],1.6))copy(ns++,npcO[o],0,npcO[o+2],0)}
  if(ns){gl.uniform4fv(P.u['npc[0]'],npcO);use(lay.npcs);gl.drawArrays(gl.TRIANGLES,0,bufs.npcs.n);done(lay.npcs)}
  if(!firstPerson||overview){let px=S[F.px],py=S[F.py],pz=S[F.pz],bob=S[F.bob],hd=S[F.head],sl=S[F.sled];copy(ns++,px,py,pz,0);let rb=sl===1?bufs.sled:bufs['ride'+sl];if(rb)drawMesh(rb,px,py,pz,hd);drawMesh(bufs.avatar,px,bob+py+(rb?S[F.sled+1]:0),pz,hd);if(S[F.carrying])drawMesh(bufs.carry,px,2.55+bob+py+Math.sin(clock*4)*.06,pz,hd+clock*.8)}
  if(ns){gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,instData,0,ns*4)}drawCopies('shadow',ns,instData);
  // Stars bob and spin in the vertex shader (ia), from their rest positions.
  gl.uniform1f(P.u.ia,1);drawCopies('star',nStars,starData,8);gl.uniform1f(P.u.ia,0);
  if(expanded){let a=clock*.45;drawMesh(bufs.skaterA,36+Math.cos(a)*5.6,.06,-10+Math.sin(a)*3.4);drawMesh(bufs.skaterB,36+Math.cos(-a*.8+2)*3.2,.06,-10+Math.sin(-a*.8+2)*2.1)}
  for(const name in bufs)if(name.startsWith('prop:'))drawMesh(bufs[name]);
  if(scene.elves){elfN.fill(0);
   for(let i=0;i<scene.elves;i++){let e=e0+i*6;if(!onScreen(S[e+1],.7,S[e+3],1.2))continue;let m=S[e],o=(m*ELVES+elfN[m]++)*5;elfData[o]=S[e+1];elfData[o+1]=S[e+2];elfData[o+2]=S[e+3];elfData[o+3]=S[e+4];elfData[o+4]=S[e+5]}
   if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,elfBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,elfData);for(let m=0;m<MODELS;m++)if(elfN[m]){let l=lay['elf'+m];use(l);drawInst(bufs['elf'+m].n,elfN[m]);done(l)}}
   else{for(let m=0;m<MODELS;m++)for(let j=0;j<elfN[m];j++){let o=(m*ELVES+j)*5;gl.vertexAttrib1f(P.a.s,elfData[o+4]);drawMesh(bufs['elf'+m],elfData[o],elfData[o+1],elfData[o+2],elfData[o+3])}gl.vertexAttrib1f(P.a.s,0)}
  }
  if(!Number.isNaN(S[F.sl]))drawMesh(bufs.sleigh,S[F.sl],S[F.sl+1],S[F.sl+2],Math.atan2(80,6));
  if(!Number.isNaN(S[F.pr]))drawMesh(bufs.carry,S[F.pr],.15+Math.abs(Math.sin(clock*2))*.15,S[F.pr+1],clock*.8);
  // Sky, after the scene: with the depth test a GPU skips every pixel the scene covers.
  gl.useProgram(sky.p);gl.depthMask(false);
  let u=sky.u;gl.uniform3fv(u.R,R);gl.uniform3fv(u.U,U);gl.uniform3fv(u.F,Fw);gl.uniform3fv(u.fogc,fogc);gl.uniform1f(u.aur,S[F.aur]);gl.uniform1f(u.star,S[F.star]);gl.uniform1f(u.warm,S[F.warm]);gl.uniform1f(u.S,scale);gl.uniform1f(u.W,w);gl.uniform1f(u.H,h);gl.uniform1f(u.CY,cy);gl.uniform1f(u.D,dpr);gl.uniform1f(u.t,clock);
  use(lay.sky);gl.drawArrays(gl.TRIANGLES,0,3);done(lay.sky);
  // Snow.
  gl.useProgram(snowP.p);camU(snowP);gl.uniform1f(snowP.u.t,clock);gl.uniform1f(snowP.u.D,dpr);gl.uniform1f(snowP.u.sp,(reduced?.35:1)*S[F.sp]);gl.uniform1f(snowP.u.wind,reduced?S[F.wind]*.3:S[F.wind]);gl.uniform1f(snowP.u.am,Math.min(1,S[F.snow]*1.4));
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  let heavy=S[F.heavy],nSnow=Math.round(snowCount*Math.min(1,S[F.snow]+heavy*.5)*(1+heavy)*(lite?.5:1));
  if(nSnow){use(lay.snow);gl.drawArrays(gl.POINTS,0,nSnow);done(lay.snow)}
  // Star glows bob and twinkle in the vertex shader (sb) from the same buffer as the stars.
  gl.useProgram(glowP.p);camU(glowP);gl.uniform1f(glowP.u.D,dpr);gl.uniform1f(glowP.u.ta,clock);gl.blendFunc(gl.ONE,gl.ONE);
  if(nStars){gl.uniform1f(glowP.u.sb,1);use(lay.starGlow);gl.drawArrays(gl.POINTS,0,nStars);done(lay.starGlow)}
  // Every other glow point (balls, beacons, the waypoint, the sleigh, bursts): world.js packs them after the villagers.
  let gn=S[F.gn];
  if(gn){gl.uniform1f(glowP.u.sb,0);gl.bindBuffer(gl.ARRAY_BUFFER,glowBuf);if(glowCap!==glowV.length){gl.bufferData(gl.ARRAY_BUFFER,glowV.byteLength,gl.DYNAMIC_DRAW);glowCap=glowV.length}if(gl2)gl.bufferSubData(gl.ARRAY_BUFFER,0,S,g0,gn);else gl.bufferSubData(gl.ARRAY_BUFFER,0,glowV);
   use(lay.glow);gl.drawArrays(gl.POINTS,0,gn/8);done(lay.glow)}
  if(expanded&&!reduced){let bound=false;
   for(let i=0;i<(festive?2:1);i++){let sh=shows[i],off=sh[0],fx=i?sh[1]:S[F.celebrating]?S[F.px]:36,fz=i?sh[3]:S[F.celebrating]?S[F.pz]-10:-12;
    if(onScreen(fx,15,fz,15)){if(!bound){bound=true;gl.useProgram(fw.p);camU(fw);gl.uniform1f(fw.u.D,dpr);gl.blendFunc(gl.ONE,gl.ONE);use(lay.fw)}
     gl.uniform3f(fw.u.fc,fx,0,fz);gl.uniform1f(fw.u.t,clock+off);gl.drawArrays(gl.POINTS,0,420)}
   }
   if(bound)done(lay.fw)}
  gl.disable(gl.BLEND);gl.depthMask(true);bindVao(null);
 }};
}

// In the render worker index.html starts: its bootstrap has made the canvas's context and kept the messages that came
// before this module (in self.boot). Each frame is drawn on the worker's next animation frame (the newest one, if
// several came) and goes back with the time since the frame before it, for world.js's render scale.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope&&self.boot){
 let r=null,next=null,pending=false,paused=false,prev=0,calls=0,draws=0;
 // holiday/perf.mjs counts every WebGL call; on the page it wraps the prototypes, here this does.
 const count=()=>{for(const C of [self.WebGLRenderingContext,self.WebGL2RenderingContext,self.ANGLEInstancedArrays,self.OESVertexArrayObject]){if(!C)continue;
  for(const k of Object.getOwnPropertyNames(C.prototype)){const d=Object.getOwnPropertyDescriptor(C.prototype,k);if(typeof d.value!=='function'||k==='constructor')continue;const f=d.value,dr=k.startsWith('draw');C.prototype[k]=function(...a){calls++;if(dr)draws++;return f.apply(this,a)}}}};
 const raf=self.requestAnimationFrame?.bind(self);
 const show=now=>{pending=false;if(!next)return;if(paused){postMessage({type:'skipped',f:next},[next.buffer]);next=null;return}let f=next;next=null;r.draw(f);let t=now??performance.now(),dt=prev&&t-prev<250?t-prev:0;prev=t;postMessage({type:'shown',f,dt,calls,draws},[f.buffer])};
 const on=m=>{
  if(m.type==='pause'){paused=true;prev=0;if(next){postMessage({type:'skipped',f:next},[next.buffer]);next=null}return}
  if(m.type==='resume'){paused=false;prev=0;return}
  if(m.type==='frame'){if(paused||!r){postMessage({type:'skipped',f:m.f},[m.f.buffer]);return}
   if(next)postMessage({type:'skipped',f:next},[next.buffer]);next=m.f;
   if(!raf)show();else if(!pending){pending=true;raf(show)}}
  else if(m.type==='init'){if(m.count)count();try{r=makeGL(self.boot.canvas,m.scene)}catch(e){console.error(e)}if(!r)postMessage({type:'error'})}
  else if(r&&m.type==='mesh')r.mesh(m.name,m.data);
  else if(r&&m.type==='stars')r.stars(m.data,m.n);
 };
 onmessage=({data})=>on(data);for(const m of self.boot.q.splice(0))on(m);
}
