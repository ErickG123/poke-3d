import type { Pose, TrackingStatus } from "./index";

export interface TrackingSample {
  time: number;
  status: TrackingStatus;
  pose: Pose | null;
}

function distribution(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const at = (p: number) => sorted[Math.floor((sorted.length - 1) * p)];
  return { p50: at(0.5), p95: at(0.95), max: sorted[sorted.length - 1] };
}

// Only numeric aggregates are exported. No frames, device IDs or pose history.
export class TrackingDiagnostics {
  private intervals: number[] = [];
  private errors: number[] = [];
  private deltas: number[] = [];
  private recovery: number[] = [];
  private previous: TrackingSample | null = null;
  private lostAt: number | null = null;
  private samples = 0;
  private tracked = 0;
  private losses = 0;
  private recoveries = 0;
  private firstTime: number | null = null;
  private add(values: number[], value: number) {
    if (!Number.isFinite(value)) return;
    values.push(value);
    if (values.length > 2048) values.shift();
  }
  record(sample: TrackingSample) {
    this.firstTime ??= sample.time;
    const prev = this.previous;
    if (prev && sample.time > prev.time)
      this.add(this.intervals, sample.time - prev.time);
    const found = sample.status === "tracking";
    const wasFound = prev?.status === "tracking";
    this.samples++;
    if (found) {
      this.tracked++;
      if (sample.pose) this.add(this.errors, sample.pose.error);
      if (wasFound && prev?.pose && sample.pose) {
        this.add(
          this.deltas,
          Math.hypot(
            ...sample.pose.translation.map(
              (v, i) => v - prev.pose!.translation[i],
            ),
          ),
        );
      }
      if (this.lostAt !== null) {
        this.recoveries++;
        this.add(this.recovery, sample.time - this.lostAt);
        this.lostAt = null;
      }
    } else if (wasFound) {
      this.losses++;
      this.lostAt = sample.time;
    }
    this.previous = sample;
  }
  report() {
    const durationMs =
      this.firstTime === null || !this.previous
        ? 0
        : this.previous.time - this.firstTime;
    return {
      samples: this.samples,
      durationMs,
      trackingRatio: this.samples ? this.tracked / this.samples : null,
      samplingHz:
        durationMs > 0 ? ((this.samples - 1) * 1000) / durationMs : null,
      sampleIntervalMs: distribution(this.intervals),
      positErrorPx: distribution(this.errors),
      translationStepMarkerWidths: distribution(this.deltas),
      losses: this.losses,
      recoveries: this.recoveries,
      recoveryMs: distribution(this.recovery),
      percentileWindow: "últimas 2048 amostras válidas",
    };
  }
}
