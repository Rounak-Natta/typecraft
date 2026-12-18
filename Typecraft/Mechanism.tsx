import React from "react";
import { returnMs } from "./Audio";
import type { Settings } from "./model";
import "./machine.css";

export const desks = ["Walnut", "Green felt", "Midnight", "Oak", "Slate"];
export function travel(width: number, viewport: number, caret: number) {
  // Reserve the protruding lever at each edge, then share the remaining
  // travel across the line. The guide takes up the balance on small screens.
  if (width <= 0) return 0;
  const reserve =
    viewport <= 600
      ? Math.min(24, viewport * 0.065)
      : viewport <= 900
        ? viewport * 0.04
        : Math.min(105, viewport * 0.07) + width * 0.01;
  const room = Math.max(0, (viewport - width) / 2 - reserve);
  const limit = Math.min(width * 0.38, room);
  return (
    limit * Math.max(-1, Math.min(1, (width / 2 - caret) / (width * 0.38)))
  );
}
export function move(
  host: HTMLElement,
  x: number,
  duration: string,
  p: Settings,
) {
  const rig = host.closest<HTMLElement>(".rig");
  if (!rig) return;
  const shift = p.slide ? travel(host.clientWidth, rig.clientWidth, x) : 0;
  rig.style.setProperty("--shift", shift + "px");
  rig.style.setProperty("--strike", x + shift - host.clientWidth / 2 + "px");
  rig.style.setProperty("--motion", duration);
}
export function actuate(
  host: HTMLElement,
  key: string,
  returning: boolean,
  p: Settings,
  m: number,
) {
  const rig = host.closest<HTMLElement>(".rig");
  if (!rig || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const animate = (
    selector: string,
    frames: Keyframe[],
    duration: number,
    delay = 0,
  ) => {
    const part = rig.querySelector<HTMLElement>(selector);
    if (!part) return;
    part.getAnimations().forEach((a) => a.cancel());
    part.animate(frames, { duration, delay, easing: "ease-out" });
  };
  if (returning) {
    const time = returnMs(m);
    if (p.slide) {
      animate(
        ".returnArm",
        [
          { rotate: "0deg" },
          { rotate: "-19deg", offset: 0.22 },
          { rotate: "-15deg", offset: 0.65 },
          { rotate: "0deg" },
        ],
        time,
      );
      animate(
        ".chime",
        [
          { rotate: "0deg" },
          { rotate: "-7deg" },
          { rotate: "5deg" },
          { rotate: "-2deg" },
          { rotate: "0deg" },
        ],
        150,
        time,
      );
    }
    if (p.feed) {
      rig.style.setProperty(
        "--roll",
        Number(rig.style.getPropertyValue("--roll")) + 1 + "",
      );
      animate(
        ".rubber",
        [{ transform: "translateY(0)" }, { transform: "translateY(-12px)" }],
        time * 0.72,
      );
    }
  } else if (key.trim() && p.slide) {
    const dir = key.charCodeAt(0) % 2 ? 1 : -1;
    animate(
      ".typebar",
      [
        { rotate: dir * 62 + "deg", opacity: 0 },
        { rotate: "0deg", opacity: 1, offset: 0.27 },
        { rotate: "0deg", opacity: 1, offset: 0.39 },
        { rotate: dir * 62 + "deg", opacity: 0 },
      ],
      112,
    );
    animate(
      ".vibrator",
      [
        { translate: "0 0" },
        { translate: "0 -9px", offset: 0.29 },
        { translate: "0 0" },
      ],
      120,
    );
    rig.style.setProperty(
      "--turn",
      String(Number(rig.style.getPropertyValue("--turn")) + 1),
    );
  }
}
export const Roller = React.memo(function Roller() {
  return (
    <div className="roller">
      <div className="bail">
        <b />
        <b />
      </div>
      <div className="barrel">
        <div className="rubber" />
      </div>
      <div className="scaleRail">
        {Array.from({ length: 11 }, (_, i) => (
          <span key={i}>{i * 10}</span>
        ))}
      </div>
      <div className="knob leftKnob" />
      <div className="knob rightKnob" />
      <button
        className="returnArm"
        title="Carriage return"
        aria-label="Carriage return"
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => {
          const el = document.querySelector("textarea")!;
          el.focus({ preventScroll: true });
          document.execCommand("insertText", false, "\n");
        }}
      >
        <span />
      </button>
    </div>
  );
});
export const Bed = React.memo(function Bed() {
  return (
    <div className="mechanics" aria-hidden>
      <div className="basket">
        {Array.from({ length: 31 }, (_, i) => (
          <i
            key={i}
            style={{ transform: "rotate(" + (i - 15) * 4.4 + "deg)" }}
          />
        ))}
      </div>
      <div className="ribbon" />
      <div className="reel first">
        <b />
      </div>
      <div className="reel second">
        <b />
      </div>
      <div className="chime" />
      <div className="guide">
        <div className="typebar" />
        <div className="vibrator" />
      </div>
    </div>
  );
});
