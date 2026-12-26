import ar from "js-aruco2/src/aruco.js";
import posit from "js-aruco2/src/posit1.js";
import {
  centeredCorners,
  smoothPose,
  trackingStatus,
} from "../../../packages/ar-tracking/src/index";
import type {
  Pose,
  TrackingStatus,
} from "../../../packages/ar-tracking/src/index";
export class MarkerTracker {
  private detector = new ar.AR.Detector({ dictionaryName: "ARUCO" });
  private poseEstimator: InstanceType<typeof posit.POS.Posit> | null = null;
  private previous: Pose | null = null;
  private lastSeen = 0;
  private lastWidth = 0;
  private canvas = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;
  read(video: HTMLVideoElement): {
    status: TrackingStatus;
    pose: Pose | null;
    aspect: number;
  } {
    const w = 480,
      h = Math.round((w * video.videoHeight) / video.videoWidth);
    if (!h || !Number.isFinite(h))
      return { status: "searching", pose: null, aspect: 1 };
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    if (this.lastWidth !== w) {
      this.poseEstimator = new posit.POS.Posit(1, w);
      this.lastWidth = w;
    }
    this.ctx.drawImage(video, 0, 0, w, h);
    const marker = this.detector
      .detect(this.ctx.getImageData(0, 0, w, h))
      .find((m) => m.id === 0);
    const now = performance.now();
    if (marker && this.poseEstimator) {
      const p = this.poseEstimator.pose(centeredCorners(marker.corners, w, h));
      if (
        Number.isFinite(p.bestError) &&
        p.bestTranslation.every(Number.isFinite) &&
        p.bestError < 20
      ) {
        const pose = smoothPose(this.previous, {
          rotation: p.bestRotation,
          translation: p.bestTranslation,
          error: p.bestError,
        });
        this.previous = pose;
        this.lastSeen = now;
        return { status: "tracking", pose, aspect: w / h };
      }
    }
    const status = trackingStatus(false, this.lastSeen, now);
    if (status === "searching") this.previous = null;
    return {
      status,
      pose: status === "temporarilyLost" ? this.previous : null,
      aspect: w / h,
    };
  }
}
