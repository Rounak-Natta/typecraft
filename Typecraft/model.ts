export const papers = [
  "Classic Ivory",
  "Antique Parchment",
  "Office Manuscript",
  "Midnight Paper",
];
export const machines = [
  "The Classic",
  "The Royal",
  "The Portable",
  "The Midnight",
];
export const effects = [
  "Key",
  "Space",
  "Return",
  "Feed",
  "Correction",
  "New sheet",
  "Save",
  "Controls",
];
export const defaults = {
  paper: 0,
  machine: 0,
  desk: "Walnut",
  light: "Warm",
  size: 21,
  line: 1.6,
  width: 68,
  strict: true,
  erase: true,
  blink: true,
  slide: true,
  feed: true,
  sound: true,
  volume: 50,
  levels: effects.map(() => 80),
  save: 350,
  start: false,
  font: "Special Elite",
  format: "TXT",
};
export type Settings = typeof defaults;
export function fresh(p: Settings) {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title: "Untitled",
    pages: [""],
    paper: p.paper,
    machine: p.machine,
    created: now,
    updated: now,
    pinned: false,
    archived: false,
    deleted: false,
    version: 0,
    dirty: true,
    owner: "",
  };
}
export type Note = ReturnType<typeof fresh>;
export const words = (s: string) => s.match(/\S+/g)?.length || 0;
