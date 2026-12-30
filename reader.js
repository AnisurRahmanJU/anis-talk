// Reader: paste an English paragraph, hear it, or read it aloud into the mic (words you read turn green)
let rdWordMode=true,rdReading=false,rdText="",rdFemale=false,rdRate=1,rdFrom=0,rdPos=0,rdGood=new Set();
const rdPace={},rdExact={}; // per voice: learned speed, and whether it reports each word
const rdKey=f=>f?"rvf":"rvm";
const rdPicked=()=>{const list=choices(rdFemale);return list[+store.get(rdKey(rdFemale),0)]||list[0]};
function rdMenus(){return [false,true].map(f=>{const n=f?"Female":"Male",cur=+store.get(rdKey(f),0);
 return `<select aria-label="${n} voice" data-f="${+f}" class="${f===rdFemale?"on":""}">${choices(f).map((c,i)=>`<option value="${i}" ${i==cur?"selected":""}>${esc(c.label)}</option>`).join("")}</select>`}).join("")}
function reader(){
 stop();document.body.classList.remove("full");
 document.querySelectorAll("nav [id^=t]").forEach(b=>b.classList.toggle("on",b.id==="t2"));
 app.innerHTML=`<section class="reader"><h3>Anis Reader</h3>
 <textarea id="rdIn" class="rd-box" aria-label="English paragraph" placeholder="Type or paste an English paragraph here…"></textarea>
 <div class="rd-box" id="rdOut" hidden></div>
 <div id="rdMsg" class="row" role="status">Tap the mic and read aloud</div>
 <div class="row"><button type="button" id="rdHear">🔊 Hear line</button><button type="button" id="rdMic" class="mic" aria-label="Speak">🎤</button><button type="button" id="rdSkip">Next / Skip</button></div>
 <div class="rd-row" id="rdVoices">${rdMenus()}</div>
 <div class="rd-row">Reading ${[[1,"Word by word (exact)"],[0,"Smooth"]].map(([v,t])=>`<button type="button" class="${!!v===rdWordMode?"on":""}" data-w="${v}">${t}</button>`).join("")}</div>
 <div class="rd-row">Speed ${[.5,.75,1,1.25].map(v=>`<button type="button" class="${v===rdRate?"on":""}" data-s="${v}">${v}x</button>`).join("")}</div>
 <div class="rd-row"><button type="button" id="rdGo">▶ Start</button><button type="button" id="rdEnd">■ Stop</button></div></section>`;
 const input=$("#rdIn"),box=$("#app .reader");input.value=rdText;
 input.oninput=()=>{rdText=input.value;rdPos=0;rdFromWord=0;rdTries=0;rdGood=new Set()};
 $("#rdGo").onclick=()=>rdPlay(0);$("#rdMic").onclick=rdListen;$("#rdHear").onclick=rdHear;$("#rdSkip").onclick=rdSkip;
 $("#rdEnd").onclick=()=>{rdHalt();input.hidden=false;$("#rdOut").hidden=true};
 const replay=()=>{if(!$("#rdOut").hidden&&rdReading)rdPlay(rdFrom)}; // carry on from the current phrase
 box.addEventListener("click",e=>{const b=e.target.closest("[data-s],[data-w]");if(!b)return;if(b.dataset.s)rdRate=+b.dataset.s;else rdWordMode=b.dataset.w==="1";
  b.parentNode.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));replay()});
 const choose=e=>{const s=e.target.closest("select");if(!s)return false;rdFemale=s.dataset.f==="1";store.set(rdKey(rdFemale),s.value);
  box.querySelectorAll("select").forEach(x=>x.classList.toggle("on",x===s));return true};
 box.addEventListener("change",e=>{if(choose(e))replay()});
 box.addEventListener("focusin",choose); // tapping the other menu switches to that voice
}
function rdHalt(){rdReading=false;stop();$("#rdMic")?.classList.remove("live");$("#rdOut .hi")?.classList.remove("hi")}
// show the text as one span per word, keeping line breaks
function rdShow(){
 const out=$("#rdOut");out.textContent="";const spans=[];
 rdText.trim().split(/\n+/).forEach((line,k)=>{if(k)out.append(document.createElement("br"));
  line.split(/\s+/).filter(Boolean).forEach((w,i,all)=>{const el=document.createElement("span");el.textContent=w;el.eol=i==all.length-1;
   if(rdGood.has(spans.length))el.className="ok";spans.push(el);out.append(el," ")})});
 $("#rdIn").hidden=true;out.hidden=false;return spans;
}
const rdScroll=el=>{const out=$("#rdOut");out.scrollTop=el.offsetTop-out.clientHeight/2};
function rdPlay(from,to,after){
 rdHalt();const id=run;if(!rdText.trim())return $("#rdIn").focus();
 if(!window.speechSynthesis)return alert("This browser cannot read aloud. Please use Chrome.");
 rdReading=true;const spans=rdShow(),words=spans.map(s=>s.textContent),voice=rdPicked(),name=voice.v?.name||"device";
 $("#rdMsg").textContent="Listening to "+voice.label;
 const ends=i=>rdEnds(spans,words,i);
 const say=a=>{if(id!==run||!$("#rdOut")?.isConnected)return;
  if(a>=(to??words.length)){rdReading=false;if(after)after();else $("#rdMsg").textContent="Finished";return}
  rdFrom=a;
  if(rdWordMode)return one(a);
  // Voices that report each word get a whole sentence. Others get short phrases,
  // so an estimated highlight is put right again every few words.
  let b=a;while(b<words.length-1&&!ends(b)){const n=b-a+1;if(!rdExact[name]&&((n>=3&&/[,;:—]$/.test(words[b]))||n>=7))break;b++}
  const list=words.slice(a,b+1),text=list.join(" "),u=new SpeechSynthesisUtterance(text);
  const starts=[];list.reduce((n,w)=>(starts.push(n),n+w.length+1),0);
  const ms=list.map(w=>(90+170*syl(w)+(/[,;:—]$/.test(w)?220:0))/rdRate),total=ms.reduce((x,y)=>x+y,0),key=name+rdRate;
  let timer,began=0,exact=false,done=false;
  const light=n=>{const el=spans[a+n];if(!el||el.classList.contains("hi"))return;$("#rdOut .hi")?.classList.remove("hi");el.classList.add("hi");rdScroll(el)};
  const guess=n=>{if(done||exact||id!==run||n>=list.length)return;light(n);timer=setTimeout(()=>guess(n+1),ms[n]*(rdPace[key]||1))};
  u.lang=voice.v?voice.v.lang:"en-US";if(voice.v)u.voice=voice.v;u.pitch=voice.pitch;u.rate=rdRate;
  u.onstart=()=>{began=performance.now();guess(0)};
  u.onboundary=e=>{if(done||id!==run||(e.name&&e.name!=="word"))return;exact=rdExact[name]=true;clearTimeout(timer);
   light(starts.filter(s=>s<=e.charIndex).length-1)};
  u.onend=()=>{if(done)return;done=true;clearTimeout(timer);
   if(began&&!exact&&id===run&&list.length>1){const r=Math.min(1.8,Math.max(.6,(performance.now()-began)/total));rdPace[key]=rdPace[key]?(rdPace[key]+r)/2:r}
   $("#rdOut .hi")?.classList.remove("hi");say(b+1)};
  u.onerror=()=>{done=true;clearTimeout(timer)};
  queued=[u];speechSynthesis.speak(u)};
 // Exact mode: each word is its own utterance and is highlighted when that utterance starts.
 // "a", "an" and "the" go with the next word, because alone they sound like letter names or stressed words.
 function one(a){
  let b=a;while(b<words.length-1&&!ends(b)&&/^["'“‘(]*(a|an|the)$/i.test(words[b]))b++;
  const text=words.slice(a,b+1).join(" "),next=()=>say(b+1);
  if(!/[\p{L}\p{N}]/u.test(text))return next();
  const u=new SpeechSynthesisUtterance(text);let done=false,lit=false,guard,late;
  const light=()=>{if(done||lit||id!==run)return;lit=true;$("#rdOut").querySelectorAll(".hi").forEach(x=>x.classList.remove("hi"));
   for(let i=a;i<=b;i++)spans[i].classList.add("hi");rdScroll(spans[a])};
  const finish=()=>{if(done||id!==run)return;light();done=true;clearTimeout(guard);clearTimeout(late);
   setTimeout(()=>{if(id!==run)return;$("#rdOut")?.querySelectorAll(".hi").forEach(x=>x.classList.remove("hi"));next()},ends(b)?350/rdRate:/[,;:—]$/.test(words[b])?150/rdRate:0)};
  u.lang=voice.v?voice.v.lang:"en-US";if(voice.v)u.voice=voice.v;u.pitch=voice.pitch;u.rate=rdRate;
  u.onstart=light;u.onend=u.onerror=finish;
  late=setTimeout(light,1200); // in case the phone never reports the start
  guard=setTimeout(finish,(2500+text.length*150)/rdRate); // or the end
  queued=[u];speechSynthesis.speak(u);
 }
 say(from);
}
const rdEnds=(spans,words,i)=>spans[i].eol||(/[.!?]["'”’)]*$/.test(words[i])&&!/^(mr|mrs|ms|dr|st|e\.g|i\.e)\.$/i.test(words[i]));
// microphone, the same way as Anis talk: one sentence at a time, skipped words are said twice
let rdFromWord=0,rdTries=0;
const NUMS="zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const rdBare=w=>{const b=bare(w);return /^\d+$/.test(b)&&NUMS[b]?NUMS[b]:b};
// the sentence holding word rdPos, shown with a soft background
function rdLine(){
 const spans=rdShow(),words=spans.map(s=>s.textContent);
 if(rdPos>=words.length){rdPos=rdFromWord=rdTries=0;rdGood=new Set();spans.forEach(s=>s.className="")}
 let a=rdPos,b=rdPos;while(a>0&&!rdEnds(spans,words,a-1))a--;while(b<words.length-1&&!rdEnds(spans,words,b))b++;
 const list=words.slice(a,b+1);
 spans.forEach((s,i)=>s.classList.toggle("cur",i>=a&&i<=b));rdScroll(spans[a]);
 return {spans,words,a,b,list,en:list.map(w=>rdBare(w)||"-").join(" ")};
}
function rdNext(line,auto){
 rdPos=line.b+1;rdFromWord=rdTries=0;
 if(rdPos>=line.words.length){
  const all=line.words.filter(w=>bare(w)).length;rdHalt();
  $("#rdMsg").textContent=`Finished: ${rdGood.size} of ${all} words correct (${Math.round(100*rdGood.size/(all||1))}%)`;return}
 rdLine();if(auto)rdListen();
}
function rdSkip(){if(!rdText.trim())return $("#rdIn").focus();rdHalt();const line=rdLine();$("#rdMsg").textContent="Skipped. Tap the mic and speak";rdNext(line,false)}
function rdHear(){
 if(!rdText.trim())return $("#rdIn").focus();rdHalt();const line=rdLine();
 rdPlay(line.a,line.b+1,()=>{rdLine();$("#rdMsg").textContent="Now you say it";if(autoOn())rdListen()});
}
// say the skipped word twice in the chosen voice, then open the mic again
function rdPrompt(word){
 const id=run,v=rdPicked();$("#rdMsg").innerHTML=`Say: <b>${esc(word)}</b>`;
 const open=()=>setTimeout(()=>{if(id===run&&$("#rdMic"))rdListen()},500);
 if(!window.speechSynthesis)return open();
 queued=[0,1].map(k=>{const u=new SpeechSynthesisUtterance(word);u.lang=v.v?v.v.lang:"en-US";if(v.v)u.voice=v.v;u.pitch=v.pitch;u.rate=Math.min(rdRate,.8);if(k)u.onend=u.onerror=open;return u});
 queued.forEach(u=>speechSynthesis.speak(u));
}
function rdListen(){
 const mic=$("#rdMic");
 if(mic.classList.contains("live")){rdHalt();$("#rdMsg").textContent="Tap the mic and speak";return}
 if(!rdText.trim())return $("#rdIn").focus();
 rdHalt();const line=rdLine(),msg=$("#rdMsg"),R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R){msg.textContent="Mic check needs Google Chrome.";return}
 const id=run,before=new Set(rdGood);rec=new R();rec.lang="en-US";rec.interimResults=true;
 mic.classList.add("live");msg.textContent="Listening…";
 rec.onresult=e=>{if(id!==run)return;
  const res=[...e.results],text=res.map(r=>r[0].transcript).join(" ").trim(),got=text.split(/\s+/).map(rdBare).filter(Boolean);
  // "well-known" may be heard as two words
  const joined=new Set(line.list.filter(w=>w.includes("-")).map(bare));
  for(let i=0;i<got.length-1;i++)if(joined.has(got[i]+got[i+1]))got.splice(i,2,got[i]+got[i+1]);
  const {p,skipped,hit,miss}=check(line.en,rdFromWord,got);
  rdGood=new Set([...before,...hit.map(i=>line.a+i)]);rdGood.forEach(i=>line.spans[i].classList.add("ok"));
  msg.textContent=`Heard: "${text}"`;
  if(!res[res.length-1].isFinal)return; // still speaking: only turn words green
  rec.onresult=rec.onend=null;rec.abort();rec=null;mic.classList.remove("live");
  msg.textContent=`Heard: "${text}" | ${p}% ${p>=80?"Excellent!":p>=60?"Good":"Keep practising"}`;
  miss.forEach(i=>line.spans[line.a+i].classList.add("skip"));
  rdTries=skipped===rdFromWord?rdTries+1:1;
  const retry=skipped>=0&&rdTries<=2;
  setTimeout(()=>{if(id!==run||!mic.isConnected)return;
   if(retry){rdFromWord=skipped;rdPrompt(bare(line.list[skipped]))}else rdNext(line,autoOn())},retry?1500:2500);
 };
 rec.onerror=e=>msg.textContent="Mic error: "+e.error+". Allow the microphone and try again.";
 rec.onend=()=>mic.classList.remove("live");
 rec.start();
}
