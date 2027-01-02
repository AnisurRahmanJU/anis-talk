// Offline microphone: a small English speech model (Vosk) that runs inside the phone.
// It behaves like Chrome's SpeechRecognition, so every screen keeps its own checking code.
(() => {
const MODEL_URL = window.VOICE_MODEL_URL
  || "https://raw.githubusercontent.com/ccoreilly/vosk-browser/gh-pages/models/vosk-model-small-en-us-0.15.tar.gz";
const System = window.SpeechRecognition || window.webkitSpeechRecognition;
let ready = store.get("voiceModel", false), netFailed = false, loading = null, active = null;

const addScript = src => new Promise((ok, no) => {
  const s = document.createElement("script");
  s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("could not load " + src)); };
  document.head.append(s);
});

// loads the model once; the first time it downloads, later it comes from the phone's storage
function loadModel() {
  return loading ||= (async () => {
    if (!window.Vosk) await addScript("vosk.js");
    return new Promise((ok, no) => {
      const model = new Vosk.Model(MODEL_URL);
      const fail = why => { model.terminate(); no(new Error(why)); };
      model.on("load", m => m.result ? ok(model) : fail("model did not load"));
      model.on("error", m => fail(m.error));
    });
  })().catch(err => { loading = null; throw err; });
}

class LocalRecognition {
  continuous = false; interimResults = false; lang = "en-US"; maxAlternatives = 1;

  async start() {
    active?.abort();
    active = this;
    this.done = false; this.results = []; this.said = []; this.partial = "";
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
      if (this.done) return this.release();
      const model = await loadModel();
      if (this.done) return this.release();
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      await this.ctx.resume();
      if (this.done) return this.release();
      this.kaldi = new model.KaldiRecognizer(this.ctx.sampleRate);
      this.kaldi.on("partialresult", m => this.heard(m.result.partial, false));
      this.kaldi.on("result", m => this.heard(m.result.text, true));
      this.node = this.ctx.createScriptProcessor(4096, 1, 1);
      this.node.onaudioprocess = e => { if (!this.done) this.kaldi.acceptWaveform(e.inputBuffer); };
      this.ctx.createMediaStreamSource(this.stream).connect(this.node);
      this.node.connect(this.ctx.destination);
      if (!this.continuous) {
        this.wait(8000);
        // never stay open forever in a noisy room
        this.limit = setTimeout(() => this.finish(), 20000);
      }
      this.onstart?.();
    } catch (err) {
      this.fail(err.name === "NotAllowedError" ? "not-allowed" : err.message);
    }
  }

  // stop after "ms" of silence
  wait(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.finish(), ms);
  }

  heard(text, final) {
    if (this.done || !text) return;
    this.partial = final ? "" : text;
    if (this.continuous) {
      if (final) this.emit(text, true);
      else if (this.interimResults) this.emit(text, false);
      return;
    }
    // one sentence: join the pieces, so a short pause does not cut the sentence off
    if (final) this.said.push(text);
    // Vocab asks for one word: answer as soon as it is heard
    if (final && this.maxAlternatives > 1) return this.finish();
    this.wait(final ? 1200 : 3000);
    if (this.interimResults) this.emit([...this.said, final ? "" : text].join(" ").trim(), false);
  }

  emit(text, isFinal) {
    const item = Object.assign([{ transcript: text, confidence: 1 }], { isFinal });
    const list = this.continuous ? [...this.results, item] : [item];
    if (this.continuous && isFinal) this.results.push(item);
    this.onresult?.({ resultIndex: list.length - 1, results: list });
  }

  finish() {
    if (this.done) return;
    // words still being spoken when time ran out count too
    const text = [...this.said, this.partial].join(" ").trim();
    this.release();
    if (text) this.emit(text, true);
    else this.onerror?.({ error: "no-speech" });
    this.onend?.();
  }

  fail(error) {
    if (this.done) return;
    this.release();
    this.onerror?.({ error });
    this.onend?.();
  }

  release() {
    this.done = true;
    clearTimeout(this.timer);
    clearTimeout(this.limit);
    if (this.node) this.node.onaudioprocess = null;
    this.node?.disconnect();
    this.stream?.getTracks().forEach(t => t.stop());
    this.ctx?.close().catch(() => {});
    this.kaldi?.remove();
    this.node = this.stream = this.ctx = this.kaldi = null;
    if (active === this) active = null;
  }

  stop() { this.finish(); }
  abort() { if (this.done) return; this.release(); this.onend?.(); }
}

// Chrome's recognition when it works, the downloaded model when there is no internet
function Recognition() {
  if (ready && (!System || !navigator.onLine || netFailed)) return new LocalRecognition();
  const r = new System();
  r.addEventListener?.("error", e => { if (e.error === "network") netFailed = true; });
  return r;
}
const install = () => { if (System || ready) window.SpeechRecognition = Recognition; };
install();

const blocked = window.micBlocked;
window.micBlocked = () => !ready && !!blocked?.();
addEventListener("online", () => netFailed = false);

window.voiceModel = {
  get ready() { return ready; },
  async download() {
    await loadModel();
    ready = true; store.set("voiceModel", true); install();
    navigator.storage?.persist?.().catch(() => {});
  }
};

// --- button in the Download panel ---
const box = document.createElement("div");
box.innerHTML = `<b>Offline microphone (voice check)</b><p id="vmMsg" role="status"></p><progress id="vmBar" hidden></progress>
<div class="row"><button type="button" id="vmGo" class="on"></button></div>
<p>If the model download fails, you can use the internet: the microphone check works online in Google Chrome.</p>`;
$("#dlPanel").append(box);
const show = text => {
  $("#vmGo").textContent = ready ? "✅ Voice model ready" : "⬇️ Download voice model (41 MB)";
  $("#vmGo").disabled = ready;
  $("#vmMsg").textContent = text || (ready ? "The microphone check works without internet."
    : "Download once with internet. Then speaking practice and correction work offline.");
};
$("#vmGo").onclick = async () => {
  if (!navigator.onLine) return show("You are offline. Connect to the internet first.");
  // the app itself must be saved too, or it cannot open offline
  if ($("#dlGo").textContent === "Download") $("#dlGo").click();
  $("#vmGo").disabled = true; $("#vmBar").hidden = false;
  $("#vmMsg").textContent = "Downloading the voice model… keep this page open. It can take a few minutes.";
  try { await window.voiceModel.download(); show(); }
  catch (err) { show("Download failed: " + err.message + ". Check internet and storage space, then try again."); }
  $("#vmBar").hidden = true;
};
show();
// load early when offline, so the first tap on the mic is quick
if (ready && !navigator.onLine) loadModel().catch(() => {});
})();
