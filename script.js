// Smart Device Reminder System - browser demo
// The ring tone is generated locally with the Web Audio API. It does not ring a separate phone.
let audioContext = null;
let ringTimer = null;
let activeOscillators = [];
let ringRunning = false;

const $ = (id) => document.getElementById(id);
const historyEl = $("history");
const toastEl = $("toast");

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  window.setTimeout(() => toastEl.classList.remove("show"), 2600);
}
function addHistory(title, detail) {
  if (historyEl.classList.contains("history-empty")) historyEl.classList.remove("history-empty");
  const item = document.createElement("div");
  item.className = "history-item";
  const time = new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit", second:"2-digit"});
  item.innerHTML = `<div class="history-icon">✓</div><div><b></b><small></small></div>`;
  item.querySelector("b").textContent = title;
  item.querySelector("small").textContent = `${detail} · ${time}`;
  historyEl.prepend(item);
}
function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) throw new Error("This browser does not support Web Audio.");
  if (!audioContext) audioContext = new AudioCtx();
  if (audioContext.state === "suspended") return audioContext.resume().then(() => audioContext);
  return Promise.resolve(audioContext);
}
function playTone() {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, now);
  oscillator.frequency.setValueAtTime(660, now + 0.22);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.025);
  gain.gain.setValueAtTime(0.22, now + 0.18);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.30);
  activeOscillators.push(oscillator);
  oscillator.onended = () => { activeOscillators = activeOscillators.filter(x => x !== oscillator); };
}
async function startRing() {
  try {
    await getAudioContext(); // Must be initiated by a user click in the browser.
    if (ringRunning) return;
    ringRunning = true;
    $("sound-status").textContent = "Alert sound is playing in this browser. Press Stop alert sound to stop it.";
    $("stop-sound").hidden = false;
    $("ring-btn").textContent = "♫ Ringing…";
    playTone();
    ringTimer = window.setInterval(playTone, 520);
    addHistory("Find phone requested", "Ring request sent and browser alert sound played");
    showToast("Phone alert sound started");
  } catch (error) {
    $("sound-status").textContent = "Could not play sound: " + error.message;
    showToast("Audio could not be started. Check browser sound settings.");
  }
}
function stopRing() {
  if (ringTimer) window.clearInterval(ringTimer);
  ringTimer = null;
  ringRunning = false;
  activeOscillators.forEach(osc => { try { osc.stop(); } catch (_) {} });
  activeOscillators = [];
  $("stop-sound").hidden = true;
  $("ring-btn").textContent = "♩ Ring my phone (demo)";
  $("sound-status").textContent = "Sound stopped. Click Ring my phone to play it again.";
  showToast("Alert sound stopped");
}
$("ring-btn").addEventListener("click", startRing);
$("stop-sound").addEventListener("click", stopRing);

$("simulate-btn").addEventListener("click", async () => {
  $("phone-status").textContent = "Away";
  $("connection-note").textContent = "Simulated separation detected";
  $("alert-mode").textContent = $("lost-toggle").checked ? "Lost mode" : "Separation";
  addHistory("Separation alert", "Demo phone moved away from the paired device");
  showToast("Separation alert triggered");
  if ($("separation-toggle").checked && !$("leave-toggle").checked) {
    try { await getAudioContext(); playTone(); } catch (_) {}
  }
});
$("save-location").addEventListener("click", () => {
  const now = new Date();
  $("last-location").textContent = "Demo location saved · " + now.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
  $("map-location").innerHTML = "Demo location<br><small>Saved in this browser session</small>";
  $("last-sync").textContent = now.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
  addHistory("Location saved", "Illustrative demo location saved locally");
  showToast("Demo location saved");
});
$("locate-btn").addEventListener("click", () => showToast("This is an illustrative demo map, not GPS."));
$("clear-alerts").addEventListener("click", () => {
  historyEl.className = "history-empty";
  historyEl.textContent = "No alerts yet. Try the simulation controls.";
  showToast("Alert history cleared");
});
$("lost-toggle").addEventListener("change", (event) => {
  $("alert-mode").textContent = event.target.checked ? "Lost mode" : "Normal";
  if (event.target.checked) addHistory("Lost mode enabled", "Last saved location will be highlighted");
});
$("leave-toggle").addEventListener("change", (event) => {
  if (event.target.checked) {
    $("alert-mode").textContent = "Paused";
    addHistory("Intentional-leave mode", "Separation alerts temporarily paused");
  } else {
    $("alert-mode").textContent = $("lost-toggle").checked ? "Lost mode" : "Normal";
  }
});
$("sensitivity").addEventListener("input", (event) => $("distance").textContent = event.target.value + " m");
$("zoom-in").addEventListener("click", () => showToast("Demo map zoom control"));
$("zoom-out").addEventListener("click", () => showToast("Demo map zoom control"));
