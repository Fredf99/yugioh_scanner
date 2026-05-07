import type cvModule from '@techstark/opencv-js';

type CV = typeof cvModule;
type Point2f = [number, number];


export function orderPoints(pts: Point2f[]): [Point2f, Point2f, Point2f, Point2f] {
  const sums = pts.map(([x, y]) => x + y);
  const diffs = pts.map(([x, y]) => y - x);

  const tl = pts[sums.indexOf(Math.min(...sums))];  
  const br = pts[sums.indexOf(Math.max(...sums))];  
  const tr = pts[diffs.indexOf(Math.min(...diffs))];
  const bl = pts[diffs.indexOf(Math.max(...diffs))];

  return [tl, tr, br, bl];
}

function dist(a: Point2f, b: Point2f): number {
  return Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
}


export function warpCard(cv: CV, img: cvModule.Mat, contour: cvModule.Mat): cvModule.Mat {
  const raw: Point2f[] = [];
  for (let i = 0; i < 4; i++) {
    raw.push([contour.intAt(i, 0), contour.intAt(i, 1)]);
  }

  const [tl, tr, br, bl] = orderPoints(raw);

  const width = Math.round(Math.max(dist(br, bl), dist(tr, tl)));
  const height = Math.round(Math.max(dist(tr, br), dist(tl, bl)));

  const srcPts = cv.matFromArray(4, 1, cv.CV_32FC2, [
    ...tl, ...tr, ...br, ...bl,
  ]);

  const dstPts = cv.matFromArray(4, 1, cv.CV_32FC2, [
    0,         0,
    width - 1, 0,
    width - 1, height - 1,
    0,         height - 1,
  ]);

  const M = cv.getPerspectiveTransform(srcPts, dstPts);
  const warped = new cv.Mat();
  cv.warpPerspective(img, warped, M, new cv.Size(width, height));

  srcPts.delete();
  dstPts.delete();
  M.delete();

  return warped;
}

export function removeBorder(cv: CV, cardImg: cvModule.Mat, borderPct = 0.04): cvModule.Mat {
  const h = cardImg.rows;
  const w = cardImg.cols;
  const bh = Math.floor(h * borderPct);
  const bw = Math.floor(w * borderPct);
  const rect = new cv.Rect(bw, bh, w - 2 * bw, h - 2 * bh);
  return cardImg.roi(rect);
}

export function findCardContour(cv: CV, src: cvModule.Mat): cvModule.Mat | null {
  const gray = new cv.Mat();
  const blurred = new cv.Mat();
  const edged = new cv.Mat();
  const dilated = new cv.Mat();
  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();
  const kernel = cv.Mat.ones(3, 3, cv.CV_8U);

  try {
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);
    cv.Canny(blurred, edged, 30, 100);
    cv.dilate(edged, dilated, kernel, new cv.Point(-1, -1), 2);
    cv.findContours(dilated, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

    if (contours.size() === 0) return null;
    let maxArea = 0;
    let maxIdx = 0;
    for (let i = 0; i < contours.size(); i++) {
      const area = cv.contourArea(contours.get(i));
      if (area > maxArea) {
        maxArea = area;
        maxIdx = i;
      }
    }
    const largest = contours.get(maxIdx);
    const peri = cv.arcLength(largest, true);
    const approx = new cv.Mat();
    cv.approxPolyDP(largest, approx, 0.02 * peri, true);
    if (approx.rows === 4 && maxArea > 20000) {
      return approx;
    }

    approx.delete();
    return null;
  } finally {
    gray.delete();
    blurred.delete();
    edged.delete();
    dilated.delete();
    contours.delete();
    hierarchy.delete();
    kernel.delete();
  }
}



