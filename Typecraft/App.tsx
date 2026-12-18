import { Bed, desks } from "./Mechanism";
import { Images } from "lucide-react";
import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Settings2,
  Library,
  Layers,
  FilePlus2,
  Volume2,
  VolumeX,
  LampDesk,
  Ellipsis,
  Check,
  CloudOff,
} from "lucide-react";
import { state, current, init, open, write, save, patch } from "./store";
import { fresh, words } from "./model";
import { Keyboard } from "./Keyboard";
import { Keyboard as Keys } from "lucide-react";
import { play, silence } from "./Audio";
import { Editor } from "./Editor";
import Panels from "./Panels";
function Machine() {
  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M6 10V3h12v7M9 6h6M2 10h20M5 10l-3 8v3h20v-3l-3-8M7 18h10M7 14h.4m2.7 0h.4m2.7 0h.4m2.7 0h.4" />
    </svg>
  );
}
export default function App() {
  const [panel, show] = useState(""),
    [focus, dim] = useState(false);
  const p = state((s) => s.p),
    page = state((s) => s.page),
    id = state((s) => s.id);
  const paper = state(() => current()?.paper),
    m = state(() => current()?.machine);
  const [keys, toggle] = useState(true);
  useEffect(() => {
    if (!p.sound) silence();
  }, [p.sound]);
  function close() {
    show("");
    requestAnimationFrame(() => document.querySelector("textarea")?.focus());
  }
  function create() {
    play(p, m, 5);
    open(fresh(p));
    close();
  }
  function lamp() {
    dim((x) => !x);
    close();
  }
  useEffect(() => {
    void init();
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (panel) close();
        else dim(false);
      }
      if (!e.ctrlKey && !e.metaKey) return;
      const fn: Record<string, () => void> = {
        s: () => {
          void save().then(() => {
            if (state.getState().status === "Saved locally") play(p, m, 6);
          });
        },
        b: () => show("Library"),
        e: () => show("Export"),
        j: create,
        "/": lamp,
        p: () => show("Export"),
      };
      if (fn[e.key]) {
        e.preventDefault();
        fn[e.key]();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (!id) return null;
  function previous() {
    if (page) open(current(), page - 1);
  }
  const tools: [string, React.ReactNode, () => void][] = [
    [
      "Previous page",
      <ChevronLeft />,
      () => {
        previous();
        close();
      },
    ],
    ["Paper", <Layers />, () => show("Paper")],
    ["Typewriter", <Machine />, () => show("Typewriter")],
    ["New note", <FilePlus2 />, create],
    ["Sound", p.sound ? <Volume2 /> : <VolumeX />, () => show("Sound")],
    ["Focus mode", <LampDesk />, lamp],
    ["More", <Ellipsis />, () => show("More")],
  ];
  return (
    <main
      data-desk={p.desk ?? desks[0]}
      className={
        (keys ? "withKeys " : "") +
        p.light +
        " m" +
        m +
        (focus ? " focus" : "") +
        (p.feed ? " feed" : "")
      }
      style={{ "--width": p.width + "vw" } as React.CSSProperties}
      onClickCapture={(e) => {
        if (
          (e.target as Element).closest("button") &&
          !(e.target as Element).closest(".deck,aside,.returnArm")
        )
          play(p, m, 7);
      }}
    >
      <header>
        <div className="brand">
          <Machine />
          Typecraft
        </div>
        <div className="flex items-center gap-5">
          <button
            aria-label="Background"
            title="Background"
            onClick={() => show("Background")}
          >
            <Images />
          </button>
          <button
            title={keys ? "Hide keyboard" : "Show keyboard"}
            aria-label={keys ? "Hide keyboard" : "Show keyboard"}
            onClick={() => {
              toggle(!keys);
              close();
            }}
          >
            <Keys />
          </button>
          <button onClick={() => show("Library")} aria-label="Library">
            <Library />
            <span>Library</span>
          </button>
          <button
            aria-label="Settings"
            title="Settings"
            onClick={() => show("Settings")}
          >
            <Settings2 />
          </button>
        </div>
      </header>
      <div className="rig" key={id + "-" + page}>
        <article className={"paper p" + paper}>
          <div className="ornament">
            <span>✦</span>
          </div>
          <Writer keyboard={keys} p={p} m={m} previous={previous} />
        </article>
        <Bed />
        <nav aria-label="Writing tools">
          {tools.map(([name, icon, fn], i) => (
            <button
              key={name}
              aria-label={name}
              data-tip={name}
              disabled={!i && !page}
              className={focus && i === 5 ? "lit" : ""}
              onClick={fn}
            >
              {icon}
            </button>
          ))}
        </nav>
      </div>
      {keys && <Keyboard machine={m} />}
      <Status show={show} />
      {panel && (
        <Panels panel={panel} show={show} close={close} create={create} />
      )}
    </main>
  );
}
function Writer(
  props: Omit<
    React.ComponentProps<typeof Editor>,
    "value" | "update" | "advance"
  >,
) {
  const value = state((s) => current().pages[s.page] ?? "");
  return (
    <Editor {...props} value={value} update={(s) => write(s)} advance={write} />
  );
}
function Status({ show }: { show: (s: string) => void }) {
  const status = state((s) => s.status),
    saved = state((s) => s.saved),
    n = state(() => current()),
    i = state((s) => s.page);
  const count = words(n.pages.join(""));
  return (
    <footer>
      <button onClick={() => show("Rename")}>{n.title || "Untitled"}</button>
      <div className="flex items-center gap-2">
        <button onClick={() => show("Pages")}>
          Page {i + 1} / {n.pages.length}
        </button>
        {i < n.pages.length - 1 && (
          <button aria-label="Next page" onClick={() => open(n, i + 1)}>
            <ChevronRight />
          </button>
        )}
        <span>·</span>
        {count} {count === 1 ? "word" : "words"}
      </div>
      <button
        title={new Date(saved).toLocaleString()}
        onClick={() => show("More")}
      >
        {status === "Saved locally" ? (
          <Check />
        ) : status.startsWith("Sav") ? null : (
          <CloudOff />
        )}
        {status}
      </button>
    </footer>
  );
}
