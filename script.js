const $ = (id) => document.getElementById(id);
const COLORS = ["#8b5cf6", "#2f6fd0", "#ef4444", "#f59e0b", "#0b9b6c", "#ec4899", "#14b8a6", "#64748b"];
const KEY = "skilltrack-v1";
let state = null;      
let editingId = null; 
let logSkill = null, skColor = COLORS[0];


const pad = (n) => String(n).padStart(2, "0");
const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => new Date(new Date().setHours(0, 0, 0, 0));
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hours = (min) => (min / 60).toFixed(min % 60 === 0 ? 0 : 1) + "h";
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const skillById = (id) => state.skills.find((s) => s.id === id);

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}


function sampleData() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const skills = [
    { id: "sp", name: "Spanish", color: "#0b9b6c", goalType: "weekly", goal: 5 },
    { id: "gt", name: "Guitar", color: "#8b5cf6", goalType: "weekly", goal: 4 },
    { id: "ts", name: "TypeScript", color: "#2f6fd0", goalType: "total", goal: 40 },
    { id: "ck", name: "Cooking", color: "#ef4444", goalType: "weekly", goal: 3 },
    { id: "dr", name: "Drawing", color: "#f59e0b", goalType: "none", goal: 0 },
    { id: "ch", name: "Chess", color: "#64748b", goalType: "total", goal: 25 },
  ];
  const notes = ["Vocabulary drills", "Scales and chords", "Small project", "New recipe", "Sketching hands", "Endgames"];
  const sessions = [];
  for (let i = 0; i < 126; i++) {
    const recency = 1 - i / 126;               
    if (rnd() > 0.2 + recency * 0.7) continue;
    const n = rnd() > 0.75 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const si = Math.floor(rnd() * skills.length);
      sessions.push({ id: uid(), skillId: skills[si].id, date: dkey(addDays(today(), -i)),
        min: [15, 20, 30, 45, 60, 90][Math.floor(rnd() * 6)], note: rnd() > 0.5 ? notes[si] : "" });
    }
  }
  for (let i = 0; i < 12; i++)
    sessions.push({ id: uid(), skillId: "sp", date: dkey(addDays(today(), -i)), min: 30, note: "" });
  return { name: "Jordan", skills, sessions };
}


function streakOf(sessions) {
  const days = new Set(sessions.map((s) => s.date));
  let d = today();
  if (!days.has(dkey(d))) d = addDays(d, -1); 
  let n = 0;
  while (days.has(dkey(d))) { n++; d = addDays(d, -1); }
  return n;
}
const sessionsOf = (id) => state.sessions.filter((s) => s.skillId === id);
const totalMin = (list) => list.reduce((a, s) => a + s.min, 0);
function weekStart() { const d = today(); return addDays(d, -((d.getDay() + 6) % 7)); } 
function weekMin(list) { const from = dkey(weekStart()); return totalMin(list.filter((s) => s.date >= from)); }
function progress(skill) {
  const list = sessionsOf(skill.id);
  if (skill.goalType === "none" || !skill.goal) return null;
  const done = skill.goalType === "weekly" ? weekMin(list) : totalMin(list);
  return Math.min(100, Math.round((done / 60 / skill.goal) * 100));
}

function render() {
  const t = today();
  const todaySkills = new Set(state.sessions.filter((s) => s.date === dkey(t)).map((s) => s.skillId)).size;
  const h = new Date().getHours();
  $("greeting").textContent = `Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}, ${state.name}`;
  $("subline").textContent = todaySkills
    ? `You've practiced ${todaySkills} skill${todaySkills > 1 ? "s" : ""} today. Keep it up!`
    : "Nothing logged yet today. Even 10 minutes counts.";
  $("avatar").textContent = state.name.slice(0, 2).toUpperCase();

 
  const ranked = state.skills.map((s) => ({ s, m: totalMin(sessionsOf(s.id)) })).sort((a, b) => b.m - a.m);
  const top = ranked[0] && ranked[0].m ? ranked[0].s : null;
  $("topSkill").textContent = top ? top.name : "No sessions yet";
  const pct = top ? progress(top) : null;
  $("ringPct").textContent = pct === null ? "–" : pct + "%";
  $("ringFg").style.strokeDashoffset = 326.7 * (1 - (pct || 0) / 100);
  document.querySelector(".ring span").textContent = top && top.goalType === "total" ? "of total goal" : "of weekly goal";
  $("totalH").textContent = hours(totalMin(state.sessions));
  $("streak").textContent = "🔥 " + streakOf(state.sessions);
  const last = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date))[0];
  const ago = last ? Math.round((t - new Date(last.date + "T00:00")) / 864e5) : 0;
  $("lastSession").textContent = last
    ? `Last session: ${ago === 0 ? "Today" : ago === 1 ? "Yesterday" : ago + " days ago"} — ${last.min} min` : "Log your first session to get started.";


  $("skills").innerHTML = state.skills.map((s) => {
    const list = sessionsOf(s.id), p = progress(s), st = streakOf(list);
    return `<div class="skill">
      <button class="edit" data-edit="${s.id}">Edit</button>
      <div class="name"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}</div>
      <b>${hours(totalMin(list))}</b>
      <div class="meta">${st ? "🔥 " + st + "-day streak" : "No streak"}${p === null ? "" : " · " + p + "% of goal"}</div>
      ${p === null ? "" : `<div class="bar"><i style="width:${p}%;background:${s.color}"></i></div>`}
    </div>`;
  }).join("") + `<button class="skill add" data-open="skill">+ Add skill</button>`;

  renderHeat($("heat"));
  $("recent").innerHTML = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map((s) => {
    const sk = skillById(s.skillId) || { name: "Deleted", color: "#999" };
    return `<li><span class="dot" style="background:${sk.color}"></span>
      <div class="grow"><b>${esc(sk.name)}</b> · ${s.min} min<small>${s.date}${s.note ? " — " + esc(s.note) : ""}</small></div>
      <button data-del="${s.id}" aria-label="Delete session">✕</button></li>`;
  }).join("") || `<li class="muted">No sessions yet. Press "Log session".</li>`;
}

function renderHeat(el, demo) {
  const t = today(), start = addDays(weekStart(), -17 * 7);
  const perDay = {};
  if (!demo) state.sessions.forEach((s) => (perDay[s.date] = (perDay[s.date] || 0) + s.min));
  let html = "";
  for (let i = 0; i < 126; i++) {
    const d = addDays(start, i), k = dkey(d);
    const m = demo ? (Math.sin(i * 12.9898) * 43758 % 1 + 1) % 1 * (i / 126) * 140 : perDay[k] || 0;
    const lvl = d > t ? "future" : m === 0 ? "" : m < 15 ? "l1" : m < 30 ? "l2" : m < 60 ? "l3" : m < 90 ? "l4" : "l5";
    html += `<i class="${lvl}" title="${k}: ${Math.round(m)} min"></i>`;
  }
  el.innerHTML = html;
}

function showApp() {
  $("landing").hidden = true; $("app").hidden = false; render();
}
function showLanding() {
  $("app").hidden = true; $("landing").hidden = false; renderHeat($("demoHeat"), true);
}


function openLog() {
  if (!state.skills.length) { toast("Add a skill first"); return openSkill(); }
  logSkill = logSkill && skillById(logSkill) ? logSkill : state.skills[0].id;
  $("logSkills").innerHTML = state.skills.map((s) =>
    `<button type="button" class="chip" data-skill="${s.id}" aria-pressed="${s.id === logSkill}"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}</button>`).join("");
  $("logDur").innerHTML = [15, 30, 45, 60].map((m) => `<button type="button" class="chip" data-min="${m}" aria-pressed="false">${m} min</button>`).join("");
  $("logMin").value = 30; $("logDate").value = dkey(today()); $("logNote").value = "";
  $("logDate").max = dkey(today());
  $("logDlg").showModal();
}
$("logSkills").onclick = (e) => {
  const b = e.target.closest("[data-skill]"); if (!b) return;
  logSkill = b.dataset.skill;
  document.querySelectorAll("#logSkills .chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
};
$("logDur").onclick = (e) => {
  const b = e.target.closest("[data-min]"); if (!b) return;
  $("logMin").value = b.dataset.min;
  document.querySelectorAll("#logDur .chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
};
$("logForm").onsubmit = () => {
  state.sessions.push({ id: uid(), skillId: logSkill, date: $("logDate").value, min: +$("logMin").value, note: $("logNote").value.trim() });
  save(); render(); toast("Session logged");
};


function openSkill(id) {
  editingId = id || null;
  const s = id ? skillById(id) : { name: "", color: COLORS[state.skills.length % COLORS.length], goalType: "weekly", goal: 5 };
  $("skillTitle").textContent = id ? "Edit skill" : "New skill";
  $("skName").value = s.name; $("skType").value = s.goalType; $("skGoal").value = s.goal || 5;
  $("skDelete").hidden = !id; skColor = s.color;
  paintColors(); $("skillDlg").showModal();
}
function paintColors() {
  $("skColors").innerHTML = COLORS.map((c) =>
    `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${c === skColor}"></button>`).join("");
}
$("skColors").onclick = (e) => { const b = e.target.closest("[data-color]"); if (b) { skColor = b.dataset.color; paintColors(); } };
$("skillForm").onsubmit = () => {
  const data = { name: $("skName").value.trim(), color: skColor, goalType: $("skType").value, goal: +$("skGoal").value };
  if (editingId) Object.assign(skillById(editingId), data);
  else state.skills.push({ id: uid(), ...data });
  save(); render();
};
$("skDelete").onclick = () => {
  if (!confirm("Delete this skill and all its sessions?")) return;
  state.skills = state.skills.filter((s) => s.id !== editingId);
  state.sessions = state.sessions.filter((s) => s.skillId !== editingId);
  save(); $("skillDlg").close(); render();
};

document.addEventListener("click", (e) => {
  const o = e.target.closest("[data-open]");
  if (o) { const w = o.dataset.open; w === "log" ? openLog() : w === "skill" ? openSkill() : $("signupDlg").showModal(); }
  const ed = e.target.closest("[data-edit]"); if (ed) openSkill(ed.dataset.edit);
  const del = e.target.closest("[data-del]");
  if (del) { state.sessions = state.sessions.filter((s) => s.id !== del.dataset.del); save(); render(); }
  if (e.target.closest("[data-close]")) e.target.closest("dialog").close();
});
$("guestBtn").onclick = () => { state = sampleData(); save(); showApp(); };
$("signupForm").onsubmit = () => {
  state = { name: $("suName").value.trim(), skills: [], sessions: [] };
  save(); showApp(); setTimeout(() => openSkill(), 200);
};
$("avatar").onclick = () => {
  if (confirm("Log out? Your data will be cleared from this browser.")) { localStorage.removeItem(KEY); state = null; showLanding(); }
};


try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
state ? showApp() : showLanding();