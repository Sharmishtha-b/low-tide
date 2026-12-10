import { SPECIMENS } from "./coasts.js";
import { TOPICS, topicsFor, leadOf, pinFor, brief, shareOf } from "./topics.js";
import { compare as split } from "./compare.js";
import { care } from "./care.js";
import { words, riseIn, hasFuture, hasReef } from "./ahead.js";
import { MOMENTS, report } from "./reports.js";
import { special } from "./special.js";
import { listPlaces, beenTo, somewhere } from "./travel.js";
import { ANIMALS, animals } from "./animals.js";
import { toggleSound, note } from "./sound.js";
import { show as showToday, headline } from "./today.js";
import { show as showBorn, ageLine } from "./born.js";
import { list as bottleList, noteFor, tally, all } from "./bottles.js";

const $ = (s) => document.querySelector(s);

export function mountUI({ coasts, main, onYear, onClose, onHome, onPick, onPoint, onTopic, onSwim, onCompare, onAhead }) {
  const range = $("#year"), bars = $("#bars"), play = $("#play"), line = $("#line"), sub = $("#sub"), pins = $("#pins"), big = $("#big"), home = $("#home");
  const list = coasts[0].data.years.map((y) => y.year), first = list[0], last = list.at(-1);
  let heights = [], coast = null, items, timer = 0, current = null, faded = 1, topic = TOPICS[0], before = null, look = 0, floor = 9999; // coast is null while the whole world is showing
  const say = (a, b) => { line.textContent = a; sub.textContent = b; };
  const moments = () => MOMENTS[coast ? coast.id : "world"] ?? {};
  const heat = (c, year) => c.data.years.find((y) => y.year === year);
  range.min = first; range.max = last; range.value = first;

  // Where the longest run of years without a bar starts: the chart's note goes there.
  function emptiest(values) { let best = 0, from = 0, long = 0; values.forEach((v, i) => { if (v.value !== null) from = i + 1; else if (i - from + 1 > long) { long = i - from + 1; best = from; } }); return best; }
  // One bar per year, for the chosen topic.
  function chart() {
    const { values, guides, label, note } = topic.chart(coast), max = Math.max(1e-9, ...values.map((v) => v.value ?? 0)); heights = values.map((v) => (v.value === null || v.kind === "flat" || v.kind === "none" ? null : v.value / max));
    bars.innerHTML = values.map((v) => `<i style="--h:${Math.max((v.value ?? 0) / max, 0.012).toFixed(3)}" class="${v.kind}"></i>`).join("")
      + guides.filter(([v]) => v <= max).map(([v, text], i, all) => `<b style="--y:${(v / max).toFixed(3)}">${all[i + 1] && (all[i + 1][0] - v) / max < 0.125 ? "" : text}</b>`).join("") + (note ? `<em style="--x:${(emptiest(values) / values.length).toFixed(3)}">${note}</em>` : "")
      + Object.keys(moments()).map((y) => `<u data-year="${y}" style="--x:${((y - first + 0.5) / list.length).toFixed(4)}"></u>`).join("")
      + [first, 1995, 2005, 2015, last].map((v) => `<span style="--x:${((v - first + 0.5) / list.length).toFixed(4)}">${v}</span>`).join("");
    items = [...bars.querySelectorAll("i")]; range.setAttribute("aria-label", label);
  }
  const light = (year) => { range.value = year; items.forEach((el, i) => el.classList.toggle("on", list[i] === year)); bars.querySelectorAll("u").forEach((el) => el.classList.toggle("on", +el.dataset.year === year)); };
  const tag = (year) => [...pins.children].forEach((el, i) => { const p = i < main ? pinFor(topic, coasts[i], year) : { level: "", text: "" }; el.className = `${el.classList.contains("near") ? "near " : ""}${i < main ? "" : "visit "}${p.level}`; el.lastChild.textContent = p.text; el.w = undefined; });

  function show(year) {
    present(); if (year === current) return; current = year; light(year); onYear(year); note(heights[year - first], items[year - first].className.split(" ")[0]);
    big.textContent = year; tag(year); tell(year); label();
  }
  // The line down the pool: 1985 on one side, the chosen year on the other. At 1985 itself, the other side is the latest year.
  const flip = $("#flip"); let comparing = false;
  const newest = () => (coast && heat(coast, last).dhw === null && heat(coast, last - 1).dhw !== null ? last - 1 : last); // some heat maps only come when the year ends
  function compare(on) { if (ahead) present(); if (on === comparing) return; comparing = on; flip.textContent = on ? "Stop comparing" : `Compare with ${first}`; flip.setAttribute("aria-pressed", on); document.body.classList.toggle("comparing", on); if (on) { const y = current ?? +range.value; if (y === first || y > newest()) show(newest()); } label(); onCompare(on); }
  const label = () => { ear(); if (!comparing || !coast) return; const y = current ?? +range.value; split.say([first, brief(topic, coast, first)], [y, brief(topic, coast, y)], "Line between 1985 and the chosen year"); };
  // Past the end of the timeline: the same place in 2050 or 2100, if we act and if we carry on.
  let ahead = 0; const nexts = [...document.querySelectorAll("#ahead button")];
  function future(y) {
    if (y === ahead) return present(); if (!hasFuture(coast)) return; stop(); if (comparing) { comparing = false; flip.setAttribute("aria-pressed", false); } if (!coast) { opening(false); if (current !== last - 1) show(last - 1); } ahead = y; document.body.classList.add("ahead", "ended");
    const w = words(coast, y); split.say(w.act, w.path, `Line between two futures in ${y}`); say(w.line, w.sub); $("#age").textContent = ""; big.textContent = y; $("#moment").textContent = w.moment; $("#src").innerHTML = w.src; flip.textContent = `Back to ${current ?? +range.value}`;
    nexts.forEach((b) => b.setAttribute("aria-pressed", +b.value === y)); items.forEach((el) => el.classList.remove("on")); bars.querySelectorAll("u").forEach((el) => el.classList.remove("on"));
    [...pins.children].forEach((el, i) => { const r = i < main && riseIn(coasts[i], y); el.lastChild.textContent = r ? `${r[1] < 0 ? "−" : "+"}${Math.abs(Math.round(r[1] * 100))} cm` : ""; el.classList.remove("hot", "warm"); el.w = undefined; });
    onAhead(y); ear();
  }
  function present() { if (!ahead) return; ahead = 0; const y = current ?? +range.value; document.body.classList.remove("ahead"); nexts.forEach((b) => b.setAttribute("aria-pressed", false)); flip.textContent = `Compare with ${first}`; onAhead(0); light(y); tag(y); tell(y); ear(); }
  nexts.forEach((b) => b.addEventListener("click", () => future(+b.value)));
  // The sound is off until someone asks. While the line is down a reef, offer it there.
  const hear = $("#hear"); let sounding = false;
  const ear = () => (hear.hidden = sounding || !coast || !hasReef(coast) || !(comparing || ahead));
  const sound = () => { sounding = toggleSound(); $("#sound").textContent = sounding ? "Sound on" : "Sound off"; $("#sound").setAttribute("aria-pressed", sounding); ear(); };
  hear.addEventListener("click", () => { stop(); sound(); split.sweep(); $("#split").focus({ preventScroll: true }); });
  flip.addEventListener("click", () => { stop(); if (ahead) return present(); compare(!comparing); });
  const age = (year) => { const text = ageLine(year); $("#age").textContent = coast ? text : ""; big.textContent = year; if (text && !coast) { const el = document.createElement("small"); el.textContent = text; big.append(el); } }; // on the globe it sits beside the big year
  const tell = (year) => { $("#src").textContent = ""; document.body.classList.remove("ended"); say(...topic.tell(coast, year)); age(year); $("#moment").textContent = moments()[year] ?? ""; range.setAttribute("aria-valuetext", `${year}, ${line.textContent} ${moments()[year] ?? ""}`); };
  function tabs() { // only what this coast has a record of
    const some = topicsFor(coast), el = $("#topics"), had = el.contains(document.activeElement); el.innerHTML = some.map((t) => `<button type="button" aria-pressed="${t === topic}">${t.id === "own" ? coast.own.name : t.name}</button>`).join("");
    [...el.children].forEach((b, i) => b.addEventListener("click", () => { stop(); before = null; pick(some[i]); })); if (had) el.querySelector("[aria-pressed=true]")?.focus();
  }
  function pick(t) {
    present(); topic = t; tabs(); onTopic(t.id);
    const year = current ?? +range.value; chart(); light(year); tag(year); tell(year); label();
  }
  const swap = () => document.body.classList.toggle("world", !coast);

  function stop() { clearTimeout(timer); timer = 0; play.textContent = "Play the years"; $("#story").setAttribute("aria-live", "polite"); }
  function start() {
    const end = coast ? newest() : last - 1; let y = current === null || current >= end ? first : current; play.textContent = "Pause"; $("#story").setAttribute("aria-live", "off");
    const step = () => { show(y); if (y >= end) { stop(); return finish(); } const d = coast && heat(coast, y).dhw; timer = setTimeout(step, moments()[y] ? 3600 : coast ? (y >= 2023 ? 3600 : d >= 4 ? 1000 : 420) : y >= 2023 ? 1500 : y >= 2014 ? 520 : 260); y++; };
    step();
  }

  // The last year has played: put it next to the first, and point to what helps.
  function finish() { document.body.classList.add("ended"); if (coast) compare(true); else if (topic.id === "heat") $("#moment").textContent = `In ${first + 1}, ${shareOf(first + 1)} of the sea was this hot. In ${last - 1}, ${shareOf(last - 1)}.`; }

  range.addEventListener("input", () => { stop(); show(+range.value); });
  range.addEventListener("pointerdown", () => { stop(); requestAnimationFrame(() => show(+range.value)); });
  play.addEventListener("click", () => (timer ? stop() : start()));
  $("#sound").addEventListener("click", sound);
  $("#about-open").addEventListener("click", () => $("#about").showModal());
  $("#about").addEventListener("click", (e) => e.target.id === "about" && e.target.close());
  for (const [id, fill] of [["report", (c) => (c.visit ? special(c) : report(c))], ["animals", animals]]) {
    const el = $("#" + id); $(`#${id}-open`).addEventListener("click", () => { stop(); el.innerHTML = fill(coast); el.showModal(); el.scrollTop = 0; });
    el.addEventListener("click", (e) => e.target === el && el.close());
  }
  const count = () => { const [n, of] = tally(); $("#bottles-open").textContent = `Bottles ${n}/${of}`; $("#swim").hidden = !all(); }; count(); let swimming = false;
  $("#places-open").addEventListener("click", () => { stop(); listPlaces($("#places"), coast, dive); });
  const dive = (i) => { if (!coast) return onPick(i); if (coasts[i] !== coast) { next = i; onHome(); } }; let next = -1;
  $("#today-open").addEventListener("click", () => { stop(); showToday($("#today"), dive); }); $("#live").addEventListener("click", () => { stop(); showToday($("#today"), dive); });
  headline().then((text) => { $("#live").textContent = text; });
  $("#born-open").addEventListener("click", () => { stop(); showBorn($("#born"), { onPlay: (y) => { opening(false); current = null; show(y); start(); }, onChange: () => age(current ?? +range.value) }); });
  $("#bottles-open").addEventListener("click", () => { stop(); $("#note").innerHTML = bottleList(Object.fromEntries(coasts.map((c) => [c.id, c.name]))); $("#note").showModal(); $("#note").scrollTop = 0; });
  $("#swim").addEventListener("click", (e) => { swimming = !swimming; e.currentTarget.setAttribute("aria-pressed", swimming); onSwim(swimming); });
  for (const id of ["care-open", "care-more"]) $("#" + id).addEventListener("click", () => { stop(); care($("#care"), coast, coasts, dive); });
  for (const id of ["today", "born", "note", "places", "care"]) $("#" + id).addEventListener("click", (e) => e.target.id === id && e.target.close());
  $("#card-close").addEventListener("click", onClose); home.addEventListener("click", () => (coast ? onHome() : open()));
  addEventListener("keydown", (e) => { if (e.key !== "Escape" || $("dialog[open]")) return; if (!$("#card").hidden) onClose(); else if (coast) onHome(); });

  $("#coasts").innerHTML = coasts.slice(0, main).map((c) => `<li><button type="button">${c.name}</button></li>`).join("") + `<li><button type="button" class="more">All ${coasts.length} places</button></li><li><button type="button" class="more">Surprise me</button></li>`;
  const [every, lucky] = document.querySelectorAll("#coasts .more"); every.addEventListener("click", () => $("#places-open").click()); lucky.addEventListener("click", () => dive(somewhere(coast)));
  document.querySelectorAll("#coasts button:not(.more)").forEach((b, i) => { b.addEventListener("click", () => onPick(i)); b.addEventListener("pointerenter", () => onPoint(i)); b.addEventListener("focus", () => onPoint(i)); });
  pins.innerHTML = coasts.map((c) => `<span>${c.name} <b></b></span>`).join(""); const tags = [...pins.children];

  // The opening says what this is. It stays until someone starts the years, or goes anywhere.
  const opening = (on) => document.body.classList.toggle("opening", on);
  const open = () => { stop(); if (topic !== TOPICS[0]) pick(TOPICS[0]); show(2025); opening(true); };
  $("#begin").addEventListener("click", () => { opening(false); current = null; if (matchMedia("(prefers-reduced-motion: reduce)").matches) show(first); else start(); play.focus({ preventScroll: true }); });
  $("#begin-anywhere").addEventListener("click", () => dive(somewhere(null)));

  tabs();

  return {
    open, leaveOpening: () => opening(false), topicId: () => topic.id, future,
    topic: (id) => pick(topicsFor(coast).find((t) => t.id === id)), say, compare, meet([name, fact]) { stop(); say(`${name}.`, fact); $("#moment").textContent = $("#src").textContent = ""; },
    found({ name, harm, help, sources }, picked, left) { say(`${name}.`, harm); $("#age").textContent = left ? `${picked} picked up, ${left} left here` : "All clear, for now"; $("#moment").textContent = `What helps: ${help[0].toLowerCase()}${help.slice(1)}`; $("#src").innerHTML = `From ${sources}`; document.body.classList.add("ended"); },
    back(more) { say("And here comes more.", more); $("#age").textContent = ""; $("#moment").textContent = "Picking it up helps. Stopping it at the source helps more."; $("#src").textContent = ""; document.body.classList.add("ended"); }, stop, start, show,
    coast(c, year) {
      const keep = ahead; stop(); compare(false); $("#track").classList.toggle("only", !hasFuture(c)); if (keep && hasFuture(c)) setTimeout(() => coast === c && !ahead && future(keep), 1100); $("#src").textContent = ""; document.body.classList.remove("ended"); coast = c; current = null; beenTo(c.id); if (!topic.has(c) || (topic === TOPICS[0] && leadOf(c) !== topic)) { before = topic; topic = leadOf(c); onTopic(topic.id); } tabs(); swap(); $("#report-open").textContent = c.visit ? "What’s special here" : "Report card"; $("#animals-open").hidden = !ANIMALS[c.id]; this.fade(1); $("#place").textContent = c.name; home.disabled = false; document.title = `Low Tide: ${c.name}`; pins.classList.remove("on"); chart(); light(year);
      $("#moment").textContent = ""; age(year); if (topic === leadOf(c)) say(...c.intro); else tell(year);
      if (c.data.updated) $("#updated").textContent = `Latest reef heat reading: ${new Date(c.data.updated + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`;
    },
    bottle(id, fresh) { stop(); count(); $("#note").innerHTML = noteFor(id, fresh); $("#note").showModal(); $("#note").scrollTop = 0; },
    world() { stop(); compare(false); coast = null; $("#track").classList.remove("only"); ear(); if (before || !topic.has(null)) { topic = before ?? TOPICS[0]; before = null; onTopic(topic.id); } tabs(); if (next >= 0) { const i = next; next = -1; setTimeout(() => onPick(i), 900); } swap(); $("#place").textContent = "Low Tide"; home.disabled = false; document.title = "Low Tide"; pins.classList.add("on"); chart(); current = null; show(+range.value); },
    card(kind) {
      const card = $("#card"); card.hidden = !kind; document.body.classList.toggle("lifted", !!kind); if (!kind) return;
      stop(); const s = SPECIMENS[kind]; for (const k of ["latin", "name", "fact", "origin"]) $("#card-" + k).textContent = s[k]; $("#card-close").focus({ preventScroll: true });
    },
    fade(k) { if (k !== faded) $("#story").style.opacity = faded = k; },
    labels(places, active, hover = -1) {
      if (!(look++ % 40)) floor = $("#row").getBoundingClientRect().top - 14; // names stay clear of the menu above and the buttons below
      const taken = []; // the ten main coasts stack when they're close. Other names show only where there's room, or when you point at them.
      const rank = (i) => (i === hover ? 0 : i < main ? 1 : 2);
      tags.map((el, i) => ({ el, i, l: places[i] })).sort((a, b) => rank(a.i) - rank(b.i) || (a.i < main ? a.l.y - b.l.y : b.l.front - a.l.front)).forEach(({ el, i, l }) => {
        const front = l.front > (i === hover ? 0.1 : i < main ? 0.25 : 0.45) && (i === active || (l.y > 62 && l.y < floor)); if (!front || (active >= 0 && i !== active)) { if (el.on) el.classList.remove("near"); el.on = false; return; }
        const w = (el.w ??= el.offsetWidth), x = Math.min(l.x, innerWidth - w - 32); let y = l.y + (x < l.x - 6 ? 34 : 0), free = true;
        for (const t of taken) if (x < t.x + t.w + 4 && x + w + 4 > t.x && Math.abs(y - t.y) < 31) { free = false; y = t.y + 31; }
        const near = free || i < main || i === hover; if (near) { taken.push({ x, y, w }); l.width = 34 + w; l.at = y; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
        if (el.on !== near) { el.on = near; el.classList.toggle("near", near); }
      });
    },
  };
}
