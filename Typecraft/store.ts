import Dexie, { type Table } from "dexie";
import { create } from "zustand";
import { fresh, defaults, type Note, type Settings, words } from "./model";
const db = new Dexie("typecraft");
db.version(1).stores({ notes: "id,updated", prefs: "id" });
const notes: Table<Note, string> = db.table("notes");
export const state = create(() => ({
  all: [] as Note[],
  id: "",
  page: 0,
  p: defaults,
  status: "Loading…",
  saved: 0,
  cloud: "",
  email: "",
}));
const get = state.getState,
  set = state.setState;
export const current = () => get().all.find((x) => x.id === get().id)!;
let timer: number,
  rev = 0;
export async function save() {
  if (!get().id) return;
  clearTimeout(timer);
  const snapshot = get(),
    r = ++rev;
  try {
    await db.transaction("rw", db.tables, async () => {
      await notes.bulkPut(snapshot.all);
      await db
        .table("prefs")
        .put({
          id: 1,
          p: snapshot.p,
          active: snapshot.id,
          page: snapshot.page,
        });
    });
    if (rev === r) set({ status: "Saved locally", saved: Date.now() });
  } catch {
    set({ status: "Save failed · export a copy" });
  }
}
function schedule() {
  clearTimeout(timer);
  rev++;
  set({ status: "Saving…" });
  timer = window.setTimeout(save, get().p.save);
}
export async function init() {
  try {
    const all = await notes.toArray(),
      s = await db.table("prefs").get(1),
      p = { ...defaults, ...s?.p };
    const n =
      (!p.start && all.find((x) => x.id === s?.active && !x.deleted)) ||
      fresh(p);
    if (!all.includes(n)) all.push(n);
    set({ all, p, id: n.id, page: Math.min(n.pages.length - 1, s?.page || 0) });
    await save();
  } catch {
    const n = fresh(defaults);
    set({ id: n.id, all: [n], status: "Storage unavailable" });
  }
}
export function pref(p: Partial<Settings>) {
  set({ p: { ...get().p, ...p } });
  schedule();
}
export function open(n: Note, page = n.pages.length - 1) {
  const all = get().all;
  set({ all: all.includes(n) ? all : [n, ...all], id: n.id, page });
  void save();
}
export function patch(data: Partial<Note>, id = get().id) {
  set({
    all: get().all.map((x) =>
      x.id === id ? { ...x, ...data, dirty: true, updated: Date.now() } : x,
    ),
  });
  if (data.deleted && id === get().id)
    open(get().all.find((x) => !x.deleted && !x.archived) || fresh(get().p));
  else schedule();
}
export function write(s: string, rest?: string[]) {
  const pages = current().pages.slice(),
    i = get().page;
  pages[i] = s;
  if (rest !== undefined) {
    pages.splice(i + 1, 0, ...rest);
    set({ page: i + rest.length });
  }
  patch({ pages });
}
export function stats(n: Note) {
  const s = n.pages.join("");
  return { words: words(s), characters: s.length, pages: n.pages.length };
}
window.addEventListener("pagehide", () => void save());
document.addEventListener("visibilitychange", () => {
  if (document.hidden && get().id) void save();
});
let token = "",
  busy = false;
async function api(path: string, data: unknown): Promise<any> {
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(data),
  });
  if (!res.headers.get("content-type")?.includes("json"))
    throw Error("Cloud service unavailable");
  const body = await res.json();
  if (res.status === 401 && token && !path.startsWith("auth/")) {
    token = "";
    const r = await api("auth/refresh", {});
    token = r.token;
    return api(path, data);
  }
  if (!res.ok) throw Error(body.error || "Sync failed");
  return body;
}
export async function auth(action: string, email = "", password = "") {
  try {
    const r = await api("auth/" + action, { email, password });
    token = r.token || "";
    set({ email: r.email || "", cloud: "" });
    if (token) await sync();
  } catch (e) {
    set({ cloud: String(e) });
  }
}
export async function sync() {
  if (!token || busy) return;
  busy = true;
  set({ cloud: "Syncing…" });
  try {
    const email = get().email;
    for (const n of get().all.filter(
      (x) => x.dirty && (!x.owner || x.owner === email),
    )) {
      const { doc, conflict } = await api("sync/push", { ...n, owner: email });
      const local = get().all.find((x) => x.id === n.id)!;
      if (conflict && !doc)
        throw Error(
          "Remote record missing. Duplicate this note to sync a new copy.",
        );
      if (conflict) {
        const copy = {
          ...local,
          id: crypto.randomUUID(),
          title: local.title + " (local conflict)",
          deleted: false,
          version: 0,
          dirty: true,
        };
        set({
          all: [copy, ...get().all.map((x) => (x.id === n.id ? doc : x))],
          id: get().id === n.id ? copy.id : get().id,
        });
      } else
        set({
          all: get().all.map((x) =>
            x.id === n.id
              ? { ...x, owner: email, version: doc.version, dirty: x !== n }
              : x,
          ),
        });
    }
    let after = "";
    do {
      const { docs } = await api("sync/pull", { after });
      for (const d of docs as Note[]) {
        const existing = get().all.find((x) => x.id === d.id);
        if (!existing) set({ all: [d, ...get().all] });
        else if (
          existing.owner === email &&
          !existing.dirty &&
          existing.version < d.version
        ) {
          set({ all: get().all.map((x) => (x === existing ? d : x)) });
          if (get().id === d.id) open(d.deleted ? fresh(get().p) : d);
        }
      }
      after = docs.length === 50 ? docs.at(-1).id : "";
    } while (after);
    await save();
    set({
      cloud: get().all.some((x) => x.dirty && (!x.owner || x.owner === email))
        ? "Changes queued"
        : "Synced · " + new Date().toLocaleTimeString(),
    });
  } catch (e) {
    set({ cloud: navigator.onLine ? "Sync failed · " + String(e) : "Offline" });
  } finally {
    busy = false;
  }
}
setInterval(() => {
  if (token) void sync();
}, 30000);
window.addEventListener("online", () => void sync());
