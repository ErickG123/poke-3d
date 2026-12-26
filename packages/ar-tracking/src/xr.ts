export interface HitResult {
  getPose(space: XRSpace): XRPose | null;
}
export interface HitSource {
  cancel(): void;
}
export type HitSession = XRSession & {
  requestHitTestSource?: (options: { space: XRSpace }) => Promise<HitSource>;
};
export type HitFrame = XRFrame & {
  getHitTestResults?: (source: HitSource) => HitResult[];
};
export async function supportsXR(): Promise<boolean> {
  if (!globalThis.isSecureContext || !navigator.xr) return false;
  try {
    return await navigator.xr.isSessionSupported("immersive-ar");
  } catch {
    return false;
  }
}
export class XRHitProvider {
  private source: HitSource | null = null;
  async start(session: HitSession) {
    if (!session.requestHitTestSource) throw Error("Hit test indisponível");
    const viewer = await session.requestReferenceSpace("viewer");
    this.source =
      (await session.requestHitTestSource({ space: viewer })) ?? null;
    if (!this.source) throw Error("Hit test indisponível");
  }
  matrix(frame: HitFrame, space: XRSpace): Float32Array | null {
    const hit = this.source && frame.getHitTestResults?.(this.source)[0];
    return hit?.getPose(space)?.transform.matrix ?? null;
  }
  stop() {
    this.source?.cancel();
    this.source = null;
  }
}
