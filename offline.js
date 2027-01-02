// Download button: saves the whole app inside the browser's app storage (nothing goes to the Downloads folder)
(() => {
const CACHE = "anis-offline", DONE = new URL("__downloaded", location.href).href;
const btn = $("#dlBtn");
const supported = window.isSecureContext && "serviceWorker" in navigator && "caches" in window;
if (supported) navigator.serviceWorker.register("sw.js").catch(() => {});

// --- microphone: Chrome on computers can recognise speech on the device ---
const Native = window.SpeechRecognition;
// remembered from the last download: asking Chrome on every page load is not worth the risk of a crash
let localMic = store.get("localMic", false);
const micOptions = { langs: ["en-US"], processLocally: true };
async function checkMic() {
  try { localMic = (await Native.available(micOptions)) === "available"; } catch { localMic = false; }
  store.set("localMic", localMic);
}
if (Native?.available) {
  window.SpeechRecognition = class extends Native {
    start() { if (!navigator.onLine && localMic) this.processLocally = true; super.start(); }
  };
}
window.micBlocked = () => !navigator.onLine && !localMic;

// --- panel ---
const panel = document.createElement("div");
panel.id = "dlPanel"; panel.hidden = true;
panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Offline download");
panel.innerHTML = `<b>Use Anis Talk offline</b><p id="dlMsg" role="status"></p><progress id="dlBar" max="100" value="0" hidden></progress><ul id="dlInfo"></ul>
<div class="row"><button type="button" id="dlGo" class="on">Download</button><button type="button" id="dlDel" hidden>Remove download</button><button type="button" id="dlClose">Close</button></div>`;
document.body.append(panel);
const msg = t => $("#dlMsg").textContent = t;
const isSaved = async () => supported && !!(await (await caches.open(CACHE)).match(DONE));
let busy = false;

async function refresh() {
  const saved = await isSaved();
  if (!busy) btn.textContent = saved ? "✅ Offline" : "⬇️ Download";
  $("#dlDel").hidden = !saved || busy;
  $("#dlGo").textContent = saved ? "Download again" : "Download";
  $("#dlGo").disabled = busy;
  return saved;
}

// what will work without internet on this particular device
function report() {
  const local = (window.speechSynthesis?.getVoices() || []).some(v => /^en/i.test(v.lang) && v.localService);
  const lines = [
    "Lessons, pictures, vocabulary and the Anis welcome voice are saved in the app.",
    local ? "Reading aloud: this device has an offline English voice."
      : "Reading aloud: no offline English voice found. Add English (US) voice data in your device's text-to-speech settings.",
    localMic || window.voiceModel?.ready ? "Microphone check: works offline."
      : "Microphone check: download the voice model below to use it offline."
  ];
  $("#dlInfo").replaceChildren(...lines.map(t => Object.assign(document.createElement("li"), { textContent: t })));
}

// every file the page uses, read from the page itself so new script versions are included
async function fileList() {
  const here = location.href.split(/[?#]/)[0];
  const urls = new Set([here, new URL("./", here).href, new URL("anis.png", here).href, new URL("vosk.js", here).href]);
  document.querySelectorAll('script[src],link[rel="stylesheet"]').forEach(el => { const u = el.src || el.href; if (u.startsWith(location.origin)) urls.add(u); });
  return [...urls];
}

async function grab(url, onBytes) {
  const res = await fetch(url, { cache: "reload" });
  if (!res.ok) throw new Error(`${url.split("/").pop()} (${res.status})`);
  const chunks = [], reader = res.body.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); onBytes(value.length); }
  const type = res.headers.get("content-type") || "";
  return [url, new Blob(chunks, { type }), type];
}

async function download() {
  if (!supported) return msg("Download needs the app opened from an https:// website (or localhost), not from a file.");
  if (!navigator.onLine) return msg("You are offline. Connect to the internet to download.");
  // must start straight from the tap: asks Chrome to fetch its offline English speech pack
  const speech = Native?.install ? Native.install(micOptions).catch(() => {}).then(checkMic) : null;
  busy = true; await refresh();
  const bar = $("#dlBar"); bar.hidden = false; bar.value = 0;
  let bytes = 0;
  const onBytes = n => {
    bytes += n;
    bar.value = Math.min(95, bytes / 22e6 * 100);
    btn.textContent = "⏳ " + Math.round(bar.value) + "%";
    msg(`Downloading… ${(bytes / 1048576).toFixed(1)} MB`);
  };
  try {
    const files = [];
    for (const url of await fileList()) files.push(await grab(url, onBytes));
    // fonts (Bangla and headings) are a bonus: without them the device's own fonts are used
    for (const link of document.querySelectorAll('link[href^="https://fonts.googleapis.com/css"]')) try {
      const css = await grab(link.href, onBytes); files.push(css);
      for (const url of new Set((await css[1].text()).match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+/g) || []))
        files.push(await grab(url, onBytes));
    } catch {}
    // write only after everything arrived, so a failed download never leaves a half copy marked ready
    const cache = await caches.open(CACHE);
    await cache.delete(DONE);
    for (const [url, blob, type] of files) await cache.put(url, new Response(blob, { headers: { "content-type": type } }));
    await navigator.serviceWorker.ready;
    await cache.put(DONE, new Response(String(Date.now())));
    navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear it
    bar.value = 100;
    msg(`Done. ${(bytes / 1048576).toFixed(1)} MB saved inside the app.`);
  } catch (err) {
    msg(err.name === "QuotaExceededError" ? "Not enough storage space. Free some space and try again."
      : "Download stopped: " + err.message + ". Check the internet and try again.");
  }
  busy = false; bar.hidden = true;
  await refresh(); report();
  speech?.then(report); // the speech pack may finish later
}

btn.onclick = async () => {
  panel.hidden = false;
  const saved = await refresh(); report();
  if (!busy) msg(saved ? "Downloaded. The app opens without internet." : "Saves everything inside the app (about 22 MB). Nothing goes to your Downloads folder.");
};
$("#dlGo").onclick = download;
$("#dlClose").onclick = () => panel.hidden = true;
$("#dlDel").onclick = async () => { await caches.delete(CACHE); msg("Download removed."); refresh(); };

// offline, only voices stored on the device can speak: rebuild the voice menus
const voicesAgain = () => { speechSynthesis?.onvoiceschanged?.(); };
addEventListener("offline", voicesAgain);
addEventListener("online", voicesAgain);
refresh();
})();
