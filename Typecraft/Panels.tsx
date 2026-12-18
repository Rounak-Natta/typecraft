import { desks } from "./Mechanism";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, X, Pin, Archive, Trash2, Copy, Plus } from "lucide-react";
import { papers, machines, effects, defaults, fresh, type Note } from "./model";
import {
  state,
  current,
  open,
  pref,
  patch,
  write,
  stats,
  auth,
  sync,
} from "./store";
import { output } from "./Export";
import { play } from "./Audio";
export default function Panels({
  panel,
  show,
  close,
  create,
}: {
  panel: string;
  show: (s: string) => void;
  close: () => void;
  create: () => void;
}) {
  const { p, all, page, cloud, email, saved } = state(),
    n = current(),
    info = stats(n);
  const [q, search] = useState(""),
    [arch, toggle] = useState(false),
    [single, scope] = useState(false),
    [title, rename] = useState(n.title);
  const [usage, setUsage] = useState("");
  React.useEffect(() => {
    navigator.storage
      ?.estimate()
      .then((s) => setUsage(((s.usage || 0) / 1024).toFixed(1) + " KB"));
  }, []);
  function select(
    label: string,
    key: keyof typeof p,
    opts: string[],
    index = false,
  ) {
    return (
      <label>
        {label}
        <select
          value={String(p[key])}
          onChange={(e) =>
            pref({ [key]: index ? +e.target.value : e.target.value })
          }
        >
          {opts.map((s, i) => (
            <option key={s} value={index ? i : s}>
              {s}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function flag(label: string, key: keyof typeof p) {
    return (
      <label>
        {label}
        <input
          type="checkbox"
          checked={!!p[key]}
          onChange={() => pref({ [key]: !p[key] })}
        />
      </label>
    );
  }
  function range(
    label: string,
    key: keyof typeof p,
    min: number,
    max: number,
    step = 1,
  ) {
    return (
      <label>
        {label} {String(p[key])}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number(p[key])}
          onChange={(e) => pref({ [key]: +e.target.value })}
        />
      </label>
    );
  }
  function load(d: Note, i?: number) {
    open(d, i);
    close();
  }
  function links(items: string[]) {
    return items.map((x) => (
      <button key={x} onClick={() => show(x)}>
        {x} <span>›</span>
      </button>
    ));
  }
  return (
    <div
      className="shade"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <motion.aside
        role="dialog"
        aria-label={panel}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{
          duration: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 0
            : 0.16,
        }}
        key={panel}
      >
        <h2>
          {panel}
          <button autoFocus aria-label="Close" onClick={close}>
            <X />
          </button>
        </h2>
        {panel === "Library" && (
          <>
            <input
              type="search"
              placeholder="Search notes"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <div className="row">
              <button onClick={create}>
                <Plus /> New note
              </button>
              <button onClick={() => toggle(!arch)}>
                {arch ? "Recent" : "Archived"}
              </button>
            </div>
            {all
              .filter(
                (d) =>
                  !d.deleted &&
                  d.archived === arch &&
                  (d.title + d.pages.join(" "))
                    .toLowerCase()
                    .includes(q.toLowerCase()),
              )
              .sort(
                (a, b) =>
                  Number(b.pinned) - Number(a.pinned) || b.updated - a.updated,
              )
              .map((d) => (
                <div key={d.id} className="note">
                  <button onClick={() => load(d)}>{d.title}</button>
                  <small>
                    {d.pages.join(" ").slice(0, 52) || "Blank sheet"} ·{" "}
                    {new Date(d.updated).toLocaleDateString()}
                  </small>
                  <div className="row">
                    <button
                      title="Rename"
                      onClick={() => {
                        open(d);
                        rename(d.title);
                        show("Rename");
                      }}
                    >
                      Rename
                    </button>
                    <button
                      title="Pin"
                      className={d.pinned ? "gold" : ""}
                      onClick={() => patch({ pinned: !d.pinned }, d.id)}
                    >
                      <Pin />
                    </button>
                    <button
                      title="Duplicate"
                      onClick={() =>
                        load({
                          ...d,
                          ...fresh(p),
                          paper: d.paper,
                          machine: d.machine,
                          title: d.title + " copy",
                          pages: d.pages.slice(),
                        })
                      }
                    >
                      <Copy />
                    </button>
                    <button
                      title={arch ? "Restore" : "Archive"}
                      onClick={() => patch({ archived: !arch }, d.id)}
                    >
                      <Archive />
                    </button>
                    <button
                      title="Delete"
                      onClick={() => {
                        if (confirm("Delete " + d.title + "?"))
                          patch({ deleted: true }, d.id);
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
              ))}
            {!all.some((d) => !d.deleted && d.archived === arch) && (
              <p>No notes here yet.</p>
            )}
          </>
        )}
        {panel === "Rename" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              patch({ title: title.trim() || "Untitled" });
              close();
            }}
          >
            <input
              aria-label="Title"
              value={title}
              maxLength={120}
              onChange={(e) => rename(e.target.value)}
            />
            <button>Save title</button>
          </form>
        )}
        {panel === "Pages" && (
          <>
            <button
              onClick={() => {
                write(n.pages[page], [""]);
                close();
                play(p, n.machine, 5);
              }}
            >
              <Plus /> Insert page after this one
            </button>
            {n.pages.map((s, i) => (
              <button key={i} onClick={() => load(n, i)}>
                {i + 1} · {s.slice(0, 24) || "Blank sheet"}
                {i === page && <Check />}
              </button>
            ))}
          </>
        )}
        {(panel === "Paper" || panel === "Typewriter") &&
          (panel === "Paper" ? papers : machines).map((name, i) => (
            <button
              key={name}
              onClick={() => {
                patch(panel === "Paper" ? { paper: i } : { machine: i });
                if (panel === "Typewriter") play(p, i, 0);
                close();
              }}
            >
              <span className="flex items-center gap-3">
                {panel === "Paper" ? (
                  <b className={"sample paper p" + i} />
                ) : (
                  <b className={"sample m" + i}>
                    <span className="plate">
                      <i />
                      <i />
                      <i />
                    </span>
                  </b>
                )}
                {name}
              </span>
              {(panel === "Paper" ? n.paper : n.machine) === i && <Check />}
            </button>
          ))}
        {panel === "More" && (
          <>
            <p>
              {info.words} words · {info.characters} characters
              <br />
              {saved
                ? "Last saved " + new Date(saved).toLocaleTimeString()
                : "Saving…"}
            </p>
            {flag("Strict typewriter mode", "strict")}
            {links([
              "Library",
              "Rename",
              "Pages",
              "Read note",
              "Export",
              "Settings",
              "Cloud",
            ])}
          </>
        )}
        {panel === "Background" &&
          desks.map((d) => (
            <button
              key={d}
              onClick={() => {
                pref({ desk: d });
                close();
              }}
            >
              <span className="flex items-center gap-3">
                <b className="deskChip" data-desk={d} />
                {d}
              </span>
              {d === p.desk && <Check />}
            </button>
          ))}
        {panel === "Settings" && (
          <>
            {links([
              "Background",
              "Paper",
              "Typewriter",
              "Sound",
              "Export",
              "Cloud",
            ])}
            {select("Lighting", "light", ["Warm", "Neutral", "Dim"])}
            {select("Typeface", "font", ["Special Elite", "Courier Prime"])}
            {range("Font size", "size", 16, 30)}
            {range("Line spacing", "line", 1.2, 2.2, 0.1)}
            {range("Paper width", "width", 52, 88)}
            {flag("Strict typewriter mode", "strict")}
            {flag("Allow backspace in strict mode", "erase")}
            {flag("Blink cursor", "blink")}
            {flag("Move carriage", "slide")}
            {flag("Animate paper", "feed")}
            <h3>New notes</h3>
            {select("Paper", "paper", papers, true)}
            {select("Machine", "machine", machines, true)}
            {flag("Open on a new sheet", "start")}
            {range("Autosave (ms)", "save", 100, 1500, 50)}
            <p>
              Ctrl / Cmd + S to save, B for library, J for a new note, E to
              export, / for focus. Esc closes a panel.
            </p>
            <p>Local storage · {usage}</p>
            <button onClick={() => pref(defaults)}>Reset settings</button>
          </>
        )}
        {panel === "Sound" && (
          <>
            {flag("Mechanical sounds", "sound")}
            {range("Master volume", "volume", 0, 100)}
            {effects.map((x, i) => (
              <label key={x}>
                <button onClick={() => play(p, n.machine, i)}>{x}</button>
                <input
                  aria-label={x}
                  type="range"
                  value={p.levels[i]}
                  onChange={(e) =>
                    pref({
                      levels: p.levels.map((v, j) =>
                        i === j ? +e.target.value : v,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </>
        )}
        {panel === "Read note" &&
          n.pages.map((s, i) => (
            <section key={i}>
              <h3>Page {i + 1}</h3>
              <div
                style={{
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  lineHeight: 1.7,
                }}
              >
                {s}
              </div>
            </section>
          ))}
        {panel === "Export" && (
          <>
            <label>
              Current page only
              <input
                type="checkbox"
                checked={single}
                onChange={() => scope(!single)}
              />
            </label>
            {select("Format", "format", ["TXT", "Markdown", "PDF", "Print"])}
            {p.format === "PDF" && (
              <p>
                Choose Save as PDF in your print dialog. Enable background
                graphics to retain the paper texture.
              </p>
            )}
            <button onClick={() => output(p.format, single)}>
              {["PDF", "Print"].includes(p.format)
                ? "Open print dialog"
                : "Download " + p.format}
            </button>
          </>
        )}
        {panel === "Cloud" && (
          <>
            {import.meta.env.VITE_CLOUD === "true" ? (
              email ? (
                <>
                  <p>{email}</p>
                  <button onClick={() => void sync()}>Sync now</button>
                  <button onClick={() => void auth("logout")}>Sign out</button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    void auth(
                      (
                        (e.nativeEvent as SubmitEvent)
                          .submitter as HTMLButtonElement
                      ).value,
                      String(data.get("email")),
                      String(data.get("password")),
                    );
                  }}
                >
                  <p>
                    Signing in syncs unlinked local notes to this account. Local
                    copies remain on this device after logout.
                  </p>
                  <input
                    type="email"
                    name="email"
                    placeholder="Email"
                    required
                  />
                  <input
                    type="password"
                    name="password"
                    minLength={10}
                    placeholder="Password · 10+ characters"
                    required
                  />
                  <button value="login">Sign in</button>
                  <button value="register">Register</button>
                </form>
              )
            ) : (
              <p>
                This edition saves notes on this device. Cloud sync requires the
                included Node server and a MongoDB connection.
              </p>
            )}
            <p>{cloud}</p>
          </>
        )}
      </motion.aside>
    </div>
  );
}
