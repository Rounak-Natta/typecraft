// @vitest-environment jsdom
import React from "react";
import { it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { Editor } from "./Editor";
import { defaults } from "./model";
it("blocks navigation in strict mode and accepts text", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  Object.defineProperty(document, "fonts", {
    value: { ready: Promise.resolve() },
  });
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  const update = vi.fn();
  const ui = render(
    <Editor
      value=""
      p={defaults}
      m={0}
      previous={vi.fn()}
      update={update}
      advance={vi.fn()}
    />,
  );
  const el = ui.getByRole("textbox");
  expect(fireEvent.keyDown(el, { key: "ArrowLeft" })).toBe(false);
  fireEvent.change(el, { target: { value: "hello" } });
  expect(update).toHaveBeenCalledWith("hello");
  ui.unmount();
});

import { play, returnMs } from "./Audio";
it("starts the sampled strikes immediately and pairs the bell with the return", () => {
  const events: { duration: number; rate: number }[] = [];
  const node = {
    connect() {
      return node;
    },
    disconnect() {},
  };
  class Context {
    currentTime = 1;
    createDynamicsCompressor() {
      return { ...node, attack: { value: 0 }, release: { value: 0 } };
    }
    createBuffer(_: number, n: number, hz: number) {
      return { duration: n / hz, getChannelData: () => new Float32Array(n) };
    }
    createGain() {
      return { ...node, gain: { value: 0 } };
    }
    createBufferSource() {
      return {
        ...node,
        buffer: { duration: 0 },
        playbackRate: { value: 1 },
        start(at: number) {
          expect(at).toBe(1);
          events.push({
            duration: this.buffer.duration,
            rate: this.playbackRate.value,
          });
        },
        stop() {},
      };
    }
  }
  vi.stubGlobal("AudioContext", Context);
  play({ ...defaults, sound: false }, 0, 0);
  expect(events).toHaveLength(0);
  for (let i = 0; i < 6; i++) play(defaults, 0, 0);
  expect(events.every((x) => x.duration > 0.1 && x.duration < 0.4)).toBe(true);
  for (let i = 0; i < 4; i++) {
    play(defaults, i, 2);
    const e = events.at(-1)!;
    expect(e.duration).toBeGreaterThan(1);
    expect(e.rate * returnMs(i)).toBeCloseTo(420);
  }
  vi.unstubAllGlobals();
});

import { travel, desks } from "./Mechanism";
it("moves left on the very first strike and throughout a line", () => {
  for (const [paper, viewport] of [
    [890, 1363],
    [328, 390],
    [640, 820],
    [800, 1920],
  ]) {
    const positions = Array.from({ length: 41 }, (_, i) =>
      travel(paper, viewport, paper * (0.12 + (0.76 * i) / 40)),
    );
    expect(positions.every((x, i) => !i || x < positions[i - 1])).toBe(true);
    expect(positions[0]).toBeCloseTo(-positions[40]);
    expect(positions[20]).toBeCloseTo(0);
    expect(positions[0] + paper / 2).toBeLessThan(viewport / 2);
  }
});
it("offers five distinct desk finishes and a valid default", () => {
  expect(new Set(desks).size).toBe(5);
  expect(desks).toContain(defaults.desk);
});
