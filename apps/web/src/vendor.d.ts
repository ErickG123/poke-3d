declare module "js-aruco2/src/aruco.js" {
  const api: {
    AR: {
      Detector: new (options: { dictionaryName: string }) => {
        detect: (
          data: ImageData,
        ) => { id: number; corners: { x: number; y: number }[] }[];
      };
    };
  };
  export default api;
}
declare module "js-aruco2/src/posit1.js" {
  const api: {
    POS: {
      Posit: new (
        size: number,
        focal: number,
      ) => {
        pose: (corners: { x: number; y: number }[]) => {
          bestError: number;
          bestRotation: number[][];
          bestTranslation: number[];
        };
      };
    };
  };
  export default api;
}
