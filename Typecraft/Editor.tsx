import React, { useRef, useLayoutEffect } from "react";
import { play, returnMs } from "./Audio";
import type { Settings } from "./model";
export function Editor({
  value,
  p,
  m,
  update,
  advance,
  previous,
  keyboard,
}: {
  keyboard?: boolean;
  value: string;
  p: Settings;
  m: number;
  update: (s: string) => void;
  advance: (s: string, rest: string[]) => void;
  previous: () => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null),
    mirror = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  function locate(typing = false) {
    const el = input.current!,
      box = mirror.current!,
      host = stage.current!;
    if (!el || !box || !host) return;
    const pos = el.selectionEnd;
    box.textContent = el.value + "\u200b";
    const r = document.createRange();
    r.setStart(box.firstChild!, pos);
    r.collapse(true);
    const rect = r.getBoundingClientRect(),
      origin = box.getBoundingClientRect();
    const x = rect.left - origin.left,
      lh = parseFloat(getComputedStyle(el).lineHeight) || 32,
      row = Math.round((rect.top - origin.top) / lh);
    const target = el.offsetLeft + x + "px";
    const prior = host.style.getPropertyValue("--beam");
    host.style.setProperty("--beam", target);
    const y = Math.max(0, row) * lh;
    el.style.top = -y + "px";
    el.style.height = Math.max(box.scrollHeight + lh, host.offsetHeight) + "px";
    host.style.setProperty("--y", -y + "px");
    if (prior !== target)
      host.style.setProperty(
        "--travel",
        !prior || !p.slide
          ? "0s"
          : row !== last.current
            ? returnMs(m) + "ms"
            : [".052s", ".085s", ".035s", ".064s"][m],
      );
    if (
      row !== last.current &&
      p.feed &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      host
        .querySelector(".shaft")
        ?.animate(
          [{ backgroundPositionY: "0" }, { backgroundPositionY: "14px" }],
          180,
        );
    const returning = typing && row > last.current;
    if (
      returning &&
      p.feed &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      el.animate(
        [
          { transform: "translateY(" + lh + "px)" },
          { transform: "translateY(0)" },
        ],
        { duration: returnMs(m) * 0.76, easing: "cubic-bezier(.2,.7,.24,1)" },
      );
    }
    last.current = row;
    return returning;
  }
  function lock() {
    const el = input.current!;
    if (
      p.strict &&
      (el.selectionStart !== el.value.length ||
        el.selectionEnd !== el.value.length)
    )
      el.setSelectionRange(el.value.length, el.value.length);
  }
  useLayoutEffect(() => {
    const el = input.current!;
    el.focus({ preventScroll: true });
    el.setSelectionRange(value.length, value.length);
    const ro = new ResizeObserver(() => locate());
    ro.observe(stage.current!);
    document.fonts.ready.then(() => locate());
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    lock();
    locate();
  });
  function changed(el: HTMLTextAreaElement) {
    const s = el.value,
      box = mirror.current!;
    box.textContent = s + "\u200b";
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 32;
    const cap = Math.max(8, Math.floor((box.clientWidth * 1.32) / lh));
    const full = (str: string) => {
      box.textContent = str + "\u200b";
      return box.scrollHeight > lh * cap + 1;
    };
    if (p.strict && s.length > value.length && full(s) && box.clientWidth) {
      const chunks: string[] = [];
      let remaining = s;
      while (full(remaining)) {
        let lo = 0,
          hi = remaining.length;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (full(remaining.slice(0, mid))) hi = mid;
          else lo = mid;
        }
        if (/[\uD800-\uDBFF]/.test(remaining[lo - 1])) lo--;
        if (!lo) break;
        chunks.push(remaining.slice(0, lo));
        remaining = remaining.slice(lo);
      }
      chunks.push(remaining);
      advance(chunks[0], chunks.slice(1));
      play(p, m, 2);
      return;
    }
    const returning = locate(s.length > value.length);
    update(s);
    play(
      p,
      m,
      s.length < value.length
        ? 4
        : returning || s[el.selectionEnd - 1] === "\n"
          ? 2
          : s[el.selectionEnd - 1] === " "
            ? 1
            : 0,
    );
  }
  return (
    <div
      className="stage"
      ref={stage}
      onClick={() => input.current?.focus()}
      style={
        {
          "--lh": p.line + "em",
          fontFamily: p.font + ",monospace",
          fontSize: "clamp(14px," + p.size / 7 + "vw," + p.size + "px)",
        } as React.CSSProperties
      }
    >
      <div className="ink">
        <div className="writing">
          <div className="mirror" ref={mirror} aria-hidden />
          <textarea
            aria-label="Writing paper"
            inputMode={keyboard ? "none" : "text"}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            ref={input}
            value={value}
            placeholder="Begin typing…"
            onChange={(e) => changed(e.target)}
            onSelect={() => {
              lock();
              locate();
            }}
            onPointerDown={(e) => {
              if (p.strict) {
                e.preventDefault();
                input.current?.focus();
                lock();
              }
            }}
            onBeforeInput={(e) => {
              if (
                p.strict &&
                !p.erase &&
                (e.nativeEvent as InputEvent).inputType?.startsWith("delete")
              )
                e.preventDefault();
            }}
            onCut={(e) => {
              if (p.strict) e.preventDefault();
            }}
            onDrop={(e) => {
              if (p.strict) e.preventDefault();
            }}
            onKeyDown={(e) => {
              if (!p.strict) return;
              lock();
              if (
                /^(Arrow.*|Home|End|PageUp|PageDown|Delete)$/.test(e.key) ||
                ((e.ctrlKey || e.metaKey) && /^[azxy]$/i.test(e.key)) ||
                (e.key === "Backspace" && !p.erase)
              )
                e.preventDefault();
              if (e.key === "Backspace" && !value && p.erase) previous();
              if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey) {
                /* Leave Tab available for keyboard navigation. */
              }
            }}
          />
        </div>
      </div>
      <div className="lamp" />
      <div className="shaft" />
      <div className="head">
        <div className="fork" />
        <div className="plate">
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className={"cursor " + (p.blink ? "blink" : "")} />
    </div>
  );
}
