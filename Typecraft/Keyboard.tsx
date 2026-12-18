import React, { useState, useEffect } from "react";
import { CornerDownLeft, Delete, ArrowBigUp } from "lucide-react";
import { machines } from "./model";
const rows = ["1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"];
const shifted = ["!@#$%^&*()_+", "QWERTYUIOP{}", 'ASDFGHJKL:"', "ZXCVBNM<>?"];
export function Keyboard({ machine }: { machine: number }) {
  const [shift, set] = useState(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!(e.target instanceof HTMLTextAreaElement) || e.ctrlKey || e.metaKey)
        return;
      const code = e.code === "ShiftRight" ? "ShiftLeft" : e.code;
      const k = Array.from(
        document.querySelectorAll<HTMLElement>(".deck button"),
      ).find(
        (k) =>
          k.dataset.code === code || k.dataset.char === e.key.toLowerCase(),
      );
      k?.animate(
        [
          { transform: "translateY(0)" },
          {
            transform: "translateY(4px)",
            filter: "brightness(1.65)",
            offset: 0.24,
          },
          { transform: "translateY(0)" },
        ],
        {
          duration: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 1
            : 145,
        },
      );
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
  function send(key: string) {
    if (key === "Shift") {
      set(!shift);
      return;
    }
    const el = document.querySelector("textarea")!;
    el.focus({ preventScroll: true });
    document.execCommand(
      key === "Backspace" ? "delete" : "insertText",
      false,
      key === "Enter" ? "\n" : key,
    );
    set(false);
  }
  function keycap(label: string, value: string, code = "", extra = "") {
    return (
      <button
        type="button"
        key={label}
        data-char={value.toLowerCase()}
        data-code={code}
        aria-label={label}
        className={extra}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => send(value)}
      >
        {value === "Enter" ? (
          <>
            <CornerDownLeft />
            <span>Return</span>
          </>
        ) : value === "Backspace" ? (
          <Delete />
        ) : value === "Shift" ? (
          <ArrowBigUp />
        ) : label === "Space" ? (
          <i />
        ) : (
          label
        )}
      </button>
    );
  }
  return (
    <section className="deck" aria-label="Typewriter keyboard">
      <div className="nameplate">
        <i />
        {machines[machine].replace("The ", "")}
        <i />
      </div>
      {rows.map((row, i) => (
        <div className="keys" key={row}>
          {i === 3 &&
            keycap(
              "Shift",
              "Shift",
              "ShiftLeft",
              "wide " + (shift ? "pressed" : ""),
            )}
          {[...row].map((c, j) =>
            keycap(
              shift ? shifted[i][j] : c.toUpperCase(),
              shift ? shifted[i][j] : c,
            ),
          )}
          {i === 0 && keycap("Backspace", "Backspace", "Backspace", "wide")}
          {i === 2 && keycap("Return", "Enter", "Enter", "wide enter")}
          {i === 3 &&
            keycap(
              "Shift",
              "Shift",
              "ShiftRight",
              "wide " + (shift ? "pressed" : ""),
            )}
        </div>
      ))}
      <div className="keys bottom">
        {keycap("Space", " ", "Space", "space")}
      </div>
    </section>
  );
}
