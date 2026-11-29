import { describe, expect, it } from 'vitest';
import { isBlankWalkFrame, prefersDirectWalkRendering } from '../../src/features/street-leonida/walk-postprocessing';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPAD_AS_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

function frame(color: [number, number, number], brightAt?: number) {
  let calls = 0;
  return {
    RGBA: 6408 as const,
    UNSIGNED_BYTE: 5121 as const,
    readPixels(_x: number, _y: number, _w: number, _h: number, _format: number, _type: number, out: ArrayBufferView | null) {
      const pixel = out as Uint8Array;
      const value = brightAt === calls ? [90, 120, 150] : color;
      pixel.set([...value, 255]);
      calls += 1;
    },
    get calls() {
      return calls;
    },
  };
}

describe('3D view on devices with unreliable offscreen targets', () => {
  it('renders directly on iPhone and iPad and keeps the full pipeline elsewhere', () => {
    expect(prefersDirectWalkRendering({ userAgent: IPHONE, platform: 'iPhone', maxTouchPoints: 5 })).toBe(true);
    expect(prefersDirectWalkRendering({ userAgent: IPAD_AS_MAC, platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true);
    expect(prefersDirectWalkRendering({ userAgent: IPAD_AS_MAC, platform: 'MacIntel', maxTouchPoints: 0 })).toBe(false);
    expect(prefersDirectWalkRendering({ userAgent: ANDROID, platform: 'Linux armv81', maxTouchPoints: 5 })).toBe(false);
    expect(prefersDirectWalkRendering({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0' })).toBe(false);
  });

  it('recognises a frame that came out black and stops at the first lit pixel', () => {
    const black = frame([0, 0, 0]);
    expect(isBlankWalkFrame(black, 786, 1704)).toBe(true);
    expect(black.calls).toBe(9);
    // Near-black noise from dithering is still a blank frame.
    expect(isBlankWalkFrame(frame([2, 3, 1]), 786, 1704)).toBe(true);
    const lit = frame([0, 0, 0], 4);
    expect(isBlankWalkFrame(lit, 786, 1704)).toBe(false);
    expect(lit.calls).toBe(5);
    expect(isBlankWalkFrame(frame([23, 50, 75]), 786, 1704)).toBe(false);
  });
});
