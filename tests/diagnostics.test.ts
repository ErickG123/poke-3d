import { describe, expect, it } from "vitest";
import { TrackingDiagnostics } from "../packages/ar-tracking/src/diagnostics";

describe("diagnóstico AR", () => {
  it("mede perdas e recuperação sem exportar frames ou poses", () => {
    const d = new TrackingDiagnostics();
    const pose = {
      rotation: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      translation: [0, 0, 4],
      error: 2,
    };
    d.record({ time: 10, status: "tracking", pose });
    d.record({
      time: 20,
      status: "tracking",
      pose: { ...pose, translation: [1, 0, 4] },
    });
    d.record({ time: 30, status: "searching", pose: null });
    d.record({ time: 80, status: "tracking", pose });
    const r = d.report();
    expect(r).toMatchObject({
      samples: 4,
      losses: 1,
      recoveries: 1,
      trackingRatio: 0.75,
    });
    expect(r.recoveryMs?.p95).toBe(50);
    expect(r.translationStepMarkerWidths?.p95).toBe(1);
    expect(JSON.stringify(r)).not.toContain("rotation");
  });
});
