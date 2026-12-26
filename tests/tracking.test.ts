import { describe, it, expect } from "vitest";
import {
  centeredCorners,
  smoothPose,
  trackingStatus,
} from "../packages/ar-tracking/src/index";
describe("rastreamento", () => {
  it("converte coordenadas e suaviza translação", () => {
    expect(centeredCorners([{ x: 0, y: 0 }], 480, 320)).toEqual([
      { x: -240, y: 160 },
    ]);
    const p = {
      rotation: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      translation: [0, 0, 2],
      error: 1,
    };
    expect(
      smoothPose(p, { ...p, translation: [2, 0, 2] }, 0.5).translation,
    ).toEqual([1, 0, 2]);
    expect(trackingStatus(false, 100, 200)).toBe("temporarilyLost");
    expect(trackingStatus(false, 100, 500)).toBe("searching");
  });
});
