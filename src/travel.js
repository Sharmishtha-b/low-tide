import { ALL, GROUPS, MAIN } from "./all.js";

// Where you can go, and where you've been. The list of visits stays in this browser.
const KEY = "low-tide-been", been = new Set((() => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } })());
export function beenTo(id) { been.add(id); try { localStorage.setItem(KEY, JSON.stringify([...been])); } catch {} }
export function somewhere(now) { const all = ALL.map((c, i) => i).filter((i) => ALL[i] !== now), fresh = all.filter((i) => !been.has(ALL[i].id)), from = fresh.length ? fresh : all; return from[Math.floor(Math.random() * from.length)]; }

export function listPlaces(el, now, go) {
  const n = ALL.filter((c) => been.has(c.id)).length, item = (c) => `<li><button type="button" data-i="${ALL.indexOf(c)}"><b>${c.name}</b>${c === now ? "<em>you’re here</em>" : been.has(c.id) ? "<em>visited</em>" : ""}<span>${c.hook ?? c.line ?? c.lead}</span></button></li>`;
  const part = (name, list) => `<h3>${name}</h3><ul>${list.map(item).join("")}</ul>`;
  el.innerHTML = `<h2 id="places-h">Where to?</h2><p class="lead">${n ? `You’ve been to ${n} of ${ALL.length} places.` : `${ALL.length} coasts, lakes and reefs to visit.`}</p><button type="button" class="go">Take me somewhere new</button>
  ${part("The ten main coasts, with the most years on record", ALL.slice(0, MAIN))}${GROUPS.map(([id, name]) => part(name, ALL.filter((c) => c.group === id))).join("")}<form method="dialog"><button>Close</button></form>`;
  el.querySelector(".go").onclick = () => { el.close(); go(somewhere(now)); };
  el.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { el.close(); if (ALL[b.dataset.i] !== now) go(+b.dataset.i); })); el.showModal(); el.scrollTop = 0;
}
