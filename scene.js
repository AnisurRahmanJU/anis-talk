// Living-room scenes: the speaker's lips, hand and head move with the voice (WebGL image warp)
(()=>{
// pixels in the 1344 x 756 pictures
// eyes: [x,y,rx,ry]; hands: [x,y,rx,ry, pivot x,y, swing, lift]
const PEOPLE={
 anis:{mouth:[459,249.5,21,2.5],gap:9,amp:21,head:[430,215,105,135],neck:[430,295],eyes:[[438,199,15,9],[482,198,9,9]],
  hands:[[450,555,48,44,405,520,.09,5],[603,418,62,52,566,443,.13,3]]},
 female:{mouth:[931.5,263,17,2.5],gap:5.5,amp:17,head:[975,232,95,118],neck:[975,305],eyes:[[909,218,9,9],[953,217,15,9]],
  hands:[[866,535,28,30,876,503,.13,6],[916,536,40,28,950,522,.11,6]]},
 boy:{head:[1100,380,80,95],neck:[1100,455],eyes:[[1045,389,9,10],[1087,392,14,10]],
  hands:[[1002,606,27,25,1018,584,.13,5],[1068,616,32,25,1094,598,.12,5]]}
};
// scenes where they sit at a table (hands rest higher), and scenes with the child
const TABLE=new Set(["apps", "artificial-intelligence", "books", "career-goals", "college", "computers", "emails", "exams", "hobbies", "job-interviews", "learning-english", "leave-requests", "libraries", "maths", "meetings", "mobile-banking", "mobile-phones", "office-work", "passwords", "salaries", "school", "science", "teamwork", "the-environment", "the-internet", "time-management", "university", "web-design"]),BOY=new Set(["birthdays", "eid", "family", "festivals", "pets", "pohela-boishakh", "village-life", "weddings"]);
const TABLE_HANDS=[[437,527,56,26,392,515,.08,4],[603,418,62,52,566,443,.13,3],[880,525,30,24,892,505,.1,4],[925,527,38,24,958,515,.09,4]];
const out=document.createElement("canvas");out.width=1344;out.height=756;
const gl=out.getContext("webgl");if(!gl)return;
const prog=gl.createProgram(),sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(prog,s)};
sh(gl.VERTEX_SHADER,"attribute vec2 p;varying vec2 px;void main(){px=vec2((p.x+1.)*672.,(1.-p.y)*378.);gl_Position=vec4(p,0,1);}");
sh(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 px;uniform sampler2D tex;
uniform vec4 mouth[2],head[3],hand[6],wrist[6],eye[6];uniform vec2 neck[3],lips[2],wave[6];uniform float nod[3],blink[3];
vec2 turn(vec2 p,vec4 area,vec2 c,float a,float lift){float w=1.-smoothstep(.7,1.4,length((p-area.xy)/area.zw));float t=-a*w;vec2 d=p-c;
 return c+vec2(cos(t)*d.x-sin(t)*d.y,sin(t)*d.x+cos(t)*d.y)+vec2(0.,lift*w);}
void main(){vec2 p=px;float dark=0.;
 for(int i=0;i<3;i++)p=turn(p,head[i],neck[i],nod[i],0.);
 for(int i=0;i<6;i++)p=turn(p,hand[i],wrist[i].xy,wave[i].x,wave[i].y);
 for(int i=0;i<2;i++){vec4 q=mouth[i];float u=(p.x-q.x)/q.z;
  if(abs(u)<1.8){float f=max(0.,1.-u*u),v=p.y-(q.y+q.w*f);
   float h=mix(f,1.-smoothstep(.6,1.8,abs(u)),smoothstep(4.,22.,v));
   float R=lips[i].x*f,D=lips[i].y*h,edge=R+D;
   if(v>=0.&&v<34.+max(edge,0.)){
    if(v>=edge){p.y-=D*(1.-smoothstep(edge,edge+34.,v));}
    else if(v>R){dark=smoothstep(R,R+1.5,v)*(1.-smoothstep(edge-1.5,edge,v));p.y=q.y+q.w*f+R;}
   }}}
 for(int i=0;i<6;i++){float b=i<2?blink[0]:(i<4?blink[1]:blink[2]);vec4 e=eye[i];float u=(p.x-e.x)/e.z;
  if(b>.01&&abs(u)<1.){float h=sqrt(1.-u*u),top=e.y-e.w*h,bot=e.y+e.w*h,start=top-7.,edge=mix(top+1.,bot,b);
   if(p.y>start&&p.y<edge)p.y=mix(start,top+1.,(p.y-start)/(edge-start));
   else if(p.y>=edge&&p.y<bot)p.y=mix(top+1.,bot,(p.y-edge)/(bot-edge));}}
 vec3 c=texture2D(tex,p/vec2(1344.,756.)).rgb;
 gl_FragColor=vec4(mix(c,vec3(.2,.05,.06),dark),1);}`);
gl.linkProgram(prog);gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const a=gl.getAttribLocation(prog,"p");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
const U=n=>gl.getUniformLocation(prog,n),list=Object.values(PEOPLE),hands=list.flatMap(c=>c.hands);
gl.uniform4fv(U("mouth"),list.slice(0,2).flatMap(c=>c.mouth));
gl.uniform4fv(U("wrist"),hands.flatMap(h=>[h[4],h[5],0,0]));gl.uniform2fv(U("neck"),list.flatMap(c=>c.neck));
const imgs={},texs={},views=new Set(),talk={anis:0,female:0},heard={},began={};
// keep only the few most recent pictures in memory
function load(n){
 if(imgs[n])return;const img=imgs[n]=new Image();
 img.onload=()=>{if(imgs[n]!==img)return;texs[n]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texs[n]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);mount()};
 img.src=window.SCENE_IMG[n];
 for(const old of Object.keys(imgs).slice(0,-4)){gl.deleteTexture(texs[old]);delete texs[old];delete imgs[old]}
}
function mount(){document.querySelectorAll("#app img.scene3d").forEach(el=>{const n=el.dataset.scene;if(!texs[n])return load(n);const c=document.createElement("canvas");
 c.width=1344;c.height=756;c.className="scene3d";c.dataset.scene=n;c.setAttribute("role","img");c.setAttribute("aria-label",el.alt);
 c.getContext("2d").drawImage(imgs[n],0,0);el.replaceWith(c);views.add(c)})}
new MutationObserver(mount).observe(document.getElementById("app"),{childList:true,subtree:true});
let last=0;
function frame(now){
 requestAnimationFrame(frame);const dt=now-last;last=now;
 views.forEach(c=>{if(!c.isConnected)views.delete(c)});if(!views.size)return;
 const nod=[],blink=[],lips=[],wave=[];
 Object.entries(PEOPLE).forEach(([n,c],k)=>{
  if(Lips.now==n)heard[n]=now;
  talk[n]=talk[n]||0;talk[n]+=((now-heard[n]<300?1:0)-talk[n])*(1-Math.exp(-dt/150));
  const s=talk[n],beat=Lips.now==n?Math.exp(-(now-Lips.beat)/130)*Math.min(1,(now-Lips.beat)/50):0;
  if(s<.1)began[n]=now;
  const t=now-began[n]>250&&now-began[n]<450?now-began[n]-250:(now+k*1300)%3600;
  nod.push(Math.sin(now/2100+k*2)*.007+s*Math.sin(now/330)*.016+beat*.022);
  blink.push(t<200?Math.sin(t/200*Math.PI):0);
  // every hand keeps moving; the speaker's move much more
  c.hands.forEach((h,i)=>{const power=(n=="boy"?.5:.3)+s*.9,w=Math.sin(now/(310+i*70)+i*2+k)*.7+Math.sin(now/(560+i*40)+k)*.3;
   wave.push(w*h[6]*power+beat*h[6]*.5*(i?-1:1),h[7]*power*(.5+.5*Math.sin(now/(380+i*90)+i*3))-beat*4)});
  if(c.mouth)lips.push(c.gap,s*((Lips.mouths?.[n]?.[0]||0)*c.amp-c.gap));
 });
 gl.uniform1fv(U("nod"),nod);gl.uniform1fv(U("blink"),blink);gl.uniform2fv(U("lips"),lips);gl.uniform2fv(U("wave"),wave);
 views.forEach(c=>{if(!texs[c.dataset.scene])return load(c.dataset.scene);
  // the boy is only in the family picture: switch his areas off elsewhere
  const on=BOY.has(c.dataset.scene),seated=TABLE.has(c.dataset.scene),H=hands.map((h,i)=>seated&&i<4?TABLE_HANDS[i]:h),area=(v,show)=>show?v:[-999,-999,1,1];
  gl.uniform4fv(U("head"),list.flatMap((p,k)=>area(p.head,k<2||on)));
  gl.uniform4fv(U("wrist"),H.flatMap(h=>[h[4],h[5],0,0]));
  gl.uniform4fv(U("hand"),H.flatMap((h,i)=>area(h.slice(0,4),i<4||on)));
  gl.uniform4fv(U("eye"),list.flatMap(p=>p.eyes).flatMap((e,i)=>area(e,i<4||on)));
  gl.bindTexture(gl.TEXTURE_2D,texs[c.dataset.scene]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);c.getContext("2d").drawImage(out,0,0)});
}
requestAnimationFrame(frame);
})();
