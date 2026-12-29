// Makes the Anis portrait talk: warps the real lips, jaw and eyelids with WebGL
(()=>{
// mouth shapes: [open, width, round, teeth]
const V={rest:[0,1,0,0],PP:[0,.95,0,0],FF:[.14,1,0,1],TH:[.25,1,0,1],DD:[.3,1.02,0,.9],KK:[.35,1,0,.6],CH:[.25,.9,.7,1],SS:[.17,1.08,0,1],RR:[.3,.88,.6,.5],
AA:[1,1.02,0,.8],E:[.58,1.09,0,1],I:[.34,1.12,0,1],O:[.75,.86,.8,.3],U:[.38,.74,1,0],W:[.22,.72,1,0]};
const DI={th:"TH",sh:"CH",ch:"CH",ph:"FF",oo:"U",ee:"I",ea:"I",ou:"AA U",ow:"AA U",ai:"E I",ay:"E I",oy:"O I",oi:"O I",oa:"O U",ng:"KK",ck:"KK",qu:"KK W",wh:"W"};
const ONE={a:"AA",e:"E",i:"I",y:"I",o:"O",u:"U",m:"PP",b:"PP",p:"PP",f:"FF",v:"FF",t:"DD",d:"DD",n:"DD",l:"DD",k:"KK",g:"KK",c:"KK",q:"KK",h:"KK",x:"KK SS",j:"CH",s:"SS",z:"SS",r:"RR",w:"W"};
const visemes=word=>{let w=word.toLowerCase().replace(/\d/g,"one").replace(/[^a-z]/g,"");if(w.length>3)w=w.replace(/e$/,"");const out=[];
 for(let i=0;i<w.length;i++){const d=DI[w.slice(i,i+2)],v=d||ONE[w[i]];if(d)i++;if(v)out.push(...v.split(" "))}return out};
let queue=[],start=0,last=0,speaker="anis";
window.Lips={stop(){queue=[]},word(text,ms,who="anis"){speaker=who;window.Lips.beat=performance.now();const list=visemes(text),wt=list.map(v=>/^(AA|E|I|O|U)$/.test(v)?1.7:1),sum=wt.reduce((a,b)=>a+b,0);
 let t=0;queue=list.map((v,i)=>({v,end:t+=wt[i]/sum*ms*.9}));start=performance.now()}};

// positions are pixels in each 1024 x 1024 portrait
// seam: line between the lips; jaw/end: chin moves rigidly to "jaw" and fades out by "end"
const CHARS={
 anis:{seam:[[438,607],[450,615],[465,621],[488,625],[512,627],[536,625],[558,620],[572,615],[586,607]],hw:74,amp:45,jaw:735,end:858,eyes:[[429,450],[595,450]]},
 female:{seam:[[440,601],[462,608],[489,616],[512,618],[535,615],[562,608],[584,601]],hw:72,amp:36,jaw:695,end:780,eyes:[[423,452],[601,452]]},
 boy:{seam:[[427,604],[452,616],[479,622],[512,625],[545,622],[572,616],[594,606]],hw:83,amp:28,jaw:700,end:785,eyes:[[423,469],[601,468]]}
};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const seam=(C,x)=>{const p=C.seam,n=p.length-1;if(x<=p[0][0])return p[0][1];if(x>=p[n][0])return p[n][1];const i=p.findIndex(q=>q[0]>=x),[a,b]=p[i-1],[c,d]=p[i];return b+(d-b)*(x-a)/(c-a)};
const arch=(C,x)=>Math.pow(Math.max(0,1-((x-512)/C.hw)**2),.7);

function move(C,x,y,below,[open,width,round]){
 const s=seam(C,x),ax=Math.abs(x-512)*74/C.hw;let dy;
 if(below){const a=arch(C,x),broad=1-ss(45,112,ax),f=a+(broad-a)*ss(s+5,s+75,y);dy=open*C.amp*f*(1-ss(C.jaw,C.end,y))}
 else dy=-open*5*arch(C,x)*ss(s-55,s,y);
 const near=Math.exp(-(((x-512)/(C.hw+8))**4)-((y-seam(C,512)+3)/38)**2);
 return [x+(x-512)*(width-1-round*.14)*near,y+dy];
}

const out=document.createElement("canvas");out.width=out.height=1024;
const gl=out.getContext("webgl",{antialias:true});
const views=new Set(),imgs={},texs={};let ready=false,prog,aP,aE,uMode,uTeeth,uView,buf;
if(gl){
 const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(prog,s)};
 prog=gl.createProgram();
 sh(gl.VERTEX_SHADER,"attribute vec2 p;attribute vec3 e;uniform vec3 view;varying vec3 v;void main(){v=e;vec2 q=vec2(p.x/512.-1.,1.-p.y/512.);gl_Position=vec4(q*view.z+view.xy,0,1);}");
 sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 v;uniform sampler2D tex;uniform float mode,teeth;
 void main(){if(mode<.5){gl_FragColor=texture2D(tex,v.xy);return;}
 float d=v.x,g=v.y,u=v.z;vec3 c=mix(vec3(.24,.06,.07),vec3(.09,.015,.025),1.-abs(u));
 float tg=smoothstep(0.,3.,d-g+g*.42*(1.-u*u))*smoothstep(10.,18.,g);c=mix(c,vec3(.64,.27,.3),tg);
 float th=min(11.,g*.48)*teeth;float t=(1.-smoothstep(th-1.5,th+.5,d))*(1.-smoothstep(.6,.8,abs(u)))*step(1.,th);
 vec3 ivory=vec3(.93,.89,.82)*(1.-.3*u*u)*mix(.72,1.,smoothstep(0.,5.,d));c=mix(c,ivory,t);
 c=mix(vec3(.42,.16,.15),c,smoothstep(0.,2.5,d)*smoothstep(0.,2.5,g-d));gl_FragColor=vec4(c,1);}`);
 gl.linkProgram(prog);gl.useProgram(prog);
 aP=gl.getAttribLocation(prog,"p");aE=gl.getAttribLocation(prog,"e");
 [uMode,uTeeth,uView]=["mode","teeth","view"].map(n=>gl.getUniformLocation(prog,n));
 buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.enableVertexAttribArray(aP);gl.enableVertexAttribArray(aE);
 gl.vertexAttribPointer(aP,2,gl.FLOAT,false,20,0);gl.vertexAttribPointer(aE,3,gl.FLOAT,false,20,8);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 let left=Object.keys(CHARS).length;
 for(const n in CHARS){const img=imgs[n]=new Image();img.onload=()=>{texs[n]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texs[n]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);if(!--left){ready=true;mount()}};img.src=window.FACES[n]}
}

// a grid: fn(column, row) returns [x, y, e1, e2, e3]
function draw(nx,ny,fn){const a=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=[fn(i,j),fn(i+1,j),fn(i,j+1),fn(i,j+1),fn(i+1,j),fn(i+1,j+1)];for(const v of q)a.push(...v)}
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,a.length/5)}
const tex=(p,x,y)=>[p[0],p[1],x/1024,y/1024,0];

function render(now,name,m){
 const C=CHARS[name],talking=queue.length>0&&speaker==name,phase=name.length;
 gl.bindTexture(gl.TEXTURE_2D,texs[name]);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.uniform3f(uView,Math.sin(now/2300+phase)*.003,Math.sin(now/(talking?330:1700)+phase)*(talking?.004:.002),1.012);
 gl.uniform1f(uMode,0);
 draw(1,1,(i,j)=>tex([i*1024,j*1024],i*1024,j*1024));
 const x0=C.seam[0][0],x1=C.seam[C.seam.length-1][0];
 if(m[0]>.015){gl.uniform1f(uMode,1);gl.uniform1f(uTeeth,m[3]);
  draw(48,1,(i,j)=>{const x=x0+(x1-x0)*i/48,s=seam(C,x),a=move(C,x,s,false,m),b=move(C,x,s,true,m),g=b[1]-a[1]+2;return [a[0],j?b[1]+1:a[1]-1,j*g,g,(x-512)/C.hw]});
  gl.uniform1f(uMode,0)}
 const wide=C.hw*1.65;
 for(const below of [false,true])draw(64,20,(i,j)=>{const x=512-wide+wide*2*i/64,s=seam(C,x),t=j/20,y=below?s+(C.end+2-s)*Math.pow(t,1.4):s-67+67*t;return tex(move(C,x,y,below,m),x,y)});
 // blink: stretch the upper lid down over the eye
 const k=(now+phase*700)%4300,blink=k<180?Math.sin(k/180*Math.PI):0;
 if(blink>.02)for(const [cx,cy] of C.eyes)draw(20,3,(i,j)=>{const u=i/10-1,x=cx+u*47,h=Math.sqrt(Math.max(0,1-u*u)),top=cy+3-24*h,bot=cy+3+22*h;
  const y=[cy-45,top,bot+2,cy+45][j],ny=j==1?top+(bot-top)*blink:y;return tex([x,ny],x,y)});
}

const mouths={};
function frame(now){
 requestAnimationFrame(frame);
 const t=now-start,item=queue.find(q=>t<q.end);if(!item&&queue.length)queue=[];
 const k=cl(1-Math.exp(-(now-last)/(item&&item.v=="PP"?18:45)));last=now;
 for(const n in CHARS){const goal=V[item&&speaker==n?item.v:"rest"];mouths[n]=(mouths[n]||V.rest).map((c,i)=>c+(goal[i]-c)*k)}
 window.Lips.mouths=mouths;window.Lips.now=queue.length?speaker:null;
 views.forEach(c=>{if(!c.isConnected)views.delete(c)});if(!ready||!views.size)return;
 gl.viewport(0,0,1024,1024);
 for(const n in CHARS){const list=[...views].filter(c=>c.dataset.who==n);if(!list.length)continue;render(now,n,mouths[n]);
  list.forEach(c=>{const x=c.getContext("2d");x.clearRect(0,0,c.width,c.height);x.drawImage(out,0,0,c.width,c.height)})}
}
// swap the large portraits for live canvases; thumbnails stay as pictures
function mount(){if(!ready)return;document.querySelectorAll("#app img.face3d").forEach(el=>{const c=document.createElement("canvas");
 c.width=c.height=768;c.dataset.who=el.dataset.who;c.className=el.className;c.id=el.id;c.setAttribute("role","img");c.setAttribute("aria-label",el.alt);
 c.getContext("2d").drawImage(imgs[el.dataset.who],0,0,768,768);el.replaceWith(c);views.add(c)})}
new MutationObserver(mount).observe(document.getElementById("app"),{childList:true,subtree:true});
requestAnimationFrame(frame);
})();
