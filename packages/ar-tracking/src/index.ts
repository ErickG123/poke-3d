export interface Point {
  x: number;
  y: number;
}
export interface Pose {
  rotation: number[][];
  translation: number[];
  error: number;
}
export type TrackingStatus =
  "idle" | "searching" | "tracking" | "temporarilyLost" | "stopped";
export function centeredCorners(
  corners: Point[],
  width: number,
  height: number,
): Point[] {
  return corners.map((p) => ({ x: p.x - width / 2, y: height / 2 - p.y }));
}
export function smoothPose(
  previous: Pose | null,
  next: Pose,
  weight = 0.35,
): Pose {
  if (!previous || previous.error > next.error + 5) return next;
  // Translation smoothing preserves the orthonormal rotation returned by POSIT.
  return {
    ...next,
    translation: next.translation.map(
      (v, i) => previous.translation[i] * (1 - weight) + v * weight,
    ),
  };
}
export function trackingStatus(
  found: boolean,
  lastSeen: number,
  now: number,
): TrackingStatus {
  return found
    ? "tracking"
    : now - lastSeen < 350
      ? "temporarilyLost"
      : "searching";
}
