import type cvModule from '@techstark/opencv-js';
import type { Worker } from 'tesseract.js';

type CV = typeof cvModule;


export interface TitoloResult {
  title: string;
  debugDataUrl: string;
}

export async function estraiTitolo(
  cv: CV,
  cartaDritta: cvModule.Mat,
  worker: Worker,
): Promise<TitoloResult> {
  const ch = cartaDritta.rows;
  const cw = cartaDritta.cols;

  const rect = new cv.Rect(
    Math.floor(cw * 0.03),
    Math.floor(ch * 0.025),
    Math.floor(cw * 0.85) - Math.floor(cw * 0.03),
    Math.floor(ch * 0.085) - Math.floor(ch * 0.025),
  );
  const roiView = cartaDritta.roi(rect);

  const resized = new cv.Mat();
  cv.resize(roiView, resized, new cv.Size(0, 0), 4, 4, cv.INTER_LANCZOS4);
  roiView.delete();

  const gray = new cv.Mat();
  cv.cvtColor(resized, gray, cv.COLOR_RGBA2GRAY);
  resized.delete();


  const equalized = new cv.Mat();
  cv.equalizeHist(gray, equalized);
  gray.delete();

  const blurred = new cv.Mat();
  cv.GaussianBlur(equalized, blurred, new cv.Size(0, 0), 3);
  const sharpened = new cv.Mat();
  cv.addWeighted(equalized, 1.5, blurred, -0.5, 0, sharpened);
  blurred.delete();
  equalized.delete();

  const binary = new cv.Mat();
  cv.adaptiveThreshold(
    sharpened, binary, 255,
    cv.ADAPTIVE_THRESH_GAUSSIAN_C,
    cv.THRESH_BINARY,
    31, 
    10, 
  );
  sharpened.delete();

  const nonZero = cv.countNonZero(binary);
  if (nonZero < binary.rows * binary.cols * 0.4) {
    cv.bitwise_not(binary, binary);
  }

  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(2, 2));
  const cleaned = new cv.Mat();
  cv.morphologyEx(binary, cleaned, cv.MORPH_OPEN, kernel);
  binary.delete();
  kernel.delete();

  const canvas = document.createElement('canvas');
  canvas.width = cleaned.cols;
  canvas.height = cleaned.rows;
  cv.imshow(canvas, cleaned);
  cleaned.delete();

  await worker.setParameters({
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789- &',
    psm: 7,
  });

  const debugDataUrl = canvas.toDataURL('image/png');

  const { data } = await worker.recognize(canvas);

  return { title: data.text.trim(), debugDataUrl };
}
