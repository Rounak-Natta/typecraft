import type { Settings } from "./model";
const clips = import.meta.glob("./samples/*.pcm", {
  query: "?inline",
  import: "default",
  eager: true,
}) as Record<string, string>;
let ctx: AudioContext,
  bus: DynamicsCompressorNode,
  serial = 0;
const samples = new Map<string, AudioBuffer>();
const live = new Map<number, AudioBufferSourceNode[]>();
export const speed = (m: number) => [1, 0.93, 1.08, 0.97][m];
export const returnMs = (m: number) => 420 / speed(m);
function prepare() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    bus = ctx.createDynamicsCompressor();
    bus.attack.value = 0.002;
    bus.release.value = 0.1;
    bus.connect(ctx.destination);
    for (const [path, url] of Object.entries(clips)) {
      const raw = atob(url.split(",")[1]),
        b = ctx.createBuffer(1, raw.length / 2, 24000),
        v = b.getChannelData(0);
      for (let i = 0; i < v.length; i++)
        v[i] =
          (((raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8)) << 16) >>
            16) /
          32768;
      samples.set(path.split("/").pop()!.split(".")[0], b);
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
}
if (typeof window !== "undefined")
  for (const event of ["pointerdown", "keydown"])
    window.addEventListener(event, prepare, { once: true, capture: true });
export function silence() {
  for (const list of live.values()) for (const s of list) s.stop();
  live.clear();
}
export function play(p: Settings, m: number, k: number) {
  if (!p.sound || !window.AudioContext) return;
  prepare();
  const name =
    k === 2
      ? "return0"
      : k === 0
        ? ["hit0", "key0", "key1", "key2", "key3", "key4"][serial++ % 6]
        : ["", "hit0", "", "key5", "key1", "key5", "key3", "key0"][k];
  const source = ctx.createBufferSource(),
    g = ctx.createGain(),
    now = ctx.currentTime;
  source.buffer = samples.get(name)!;
  source.playbackRate.value =
    speed(m) * [1, 0.78, 1, 1.1, 0.85, 0.87, 1.16, 1.35][k];
  const gain =
    ((p.volume * p.levels[k]) / 10000) *
    [1, 0.83, 0.92, 0.62, 0.8, 0.76, 0.36, 0.18][k];
  g.gain.value = gain;
  source.connect(g).connect(bus);
  const list = live.get(k) || [];
  live.set(k, list);
  if (list.length >= (k === 0 ? 5 : 1)) list.shift()?.stop();
  list.push(source);
  source.onended = () => {
    const i = list.indexOf(source);
    if (i >= 0) list.splice(i, 1);
    source.disconnect();
    g.disconnect();
  };
  source.start(now);
}
