import { expect, it } from "vitest";
import { PreviewClock } from "../src/rendering/preview";
it.each([60, 90, 120, 144])(
  "caps idle work at %i Hz and preserves animation time",
  (hz) => {
    const clock = new PreviewClock();
    expect(clock.tick("home", 0, true)).toBe(0);
    const frames = Array.from({ length: hz }, () =>
      clock.tick("home", 1 / hz, true),
    ).filter((v) => v !== null);
    expect(frames).toHaveLength(30);
    expect(frames.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  },
);
it("redraws a still menu after resizing, loading tiles or changing rigs", () => {
  const clock = new PreviewClock();
  for (const key of ["home", "resized", "tiles"]) {
    expect(clock.tick(key, 0, false)).toBe(0);
    expect(clock.tick(key, 1, false)).toBeNull();
  }
  clock.reset();
  expect(clock.tick("tiles", 0, false)).toBe(0);
});
