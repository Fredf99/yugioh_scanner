import { useRef, useEffect, useCallback, useState } from 'react';
import { createWorker } from 'tesseract.js';
import type { Worker } from 'tesseract.js';
import { useOpenCV } from '@/useOpencv';
import Webcam from 'react-webcam';
import { Button } from '../retroui/Button';
import { findCardContour, warpCard, removeBorder } from '@/lib/cardDetection';
import { estraiTitolo } from '@/lib/titleExtractor';
import { matchCardName } from '@/lib/cardMatcher';

const SCAN_DURATION_MS = 4000;

type ScanPhase = 'idle' | 'scanning' | 'result';
interface VoteEntry { totalScore: number; count: number; }
interface ScanResult { name: string; avgScore: number; samples: number; }

interface Props {
  onCardScanned: (name: string) => void;
}

export default function ScannerView({ onCardScanned }: Props) {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const frameCounterRef = useRef(0);
  const isOcrRunningRef = useRef(false);
  const workerRef = useRef<Worker | null>(null);
  const votesRef = useRef<Map<string, VoteEntry>>(new Map());
  const scanStartRef = useRef<number>(0);
  const phaseRef = useRef<ScanPhase>('idle');

  const [phase, setPhase] = useState<ScanPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [samples, setSamples] = useState(0);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [debugImg, setDebugImg] = useState<string | null>(null);
  const { cv, isLoaded } = useOpenCV();

  useEffect(() => { phaseRef.current = phase; }, [phase]);

  useEffect(() => {
    let worker: Worker;
    createWorker('eng').then((w) => {
      workerRef.current = w;
      worker = w;
    });
    return () => { worker?.terminate(); };
  }, []);

  const finalizeScan = useCallback(() => {
    let bestName = '';
    let bestAvg = 0;
    let totalSamples = 0;

    for (const [name, { totalScore, count }] of votesRef.current) {
      totalSamples += count;
      const avg = totalScore / count;
      if (avg > bestAvg) {
        bestAvg = avg;
        bestName = name;
      }
    }

    setResult(bestName ? { name: bestName, avgScore: Math.round(bestAvg), samples: totalSamples } : null);
    setProgress(100);
    setPhase('result');
  }, []);

  const detectLoop = useCallback(() => {
    const video = webcamRef.current?.video;
    const canvas = canvasRef.current;
    if (!cv || !video || !canvas || video.readyState !== 4) {
      rafRef.current = requestAnimationFrame(detectLoop);
      return;
    }

    const { videoWidth: w, videoHeight: h } = video;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.drawImage(video, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    const src = new cv.Mat(h, w, cv.CV_8UC4);
    src.data.set(imageData.data);
    ctx.clearRect(0, 0, w, h);

    const contour = findCardContour(cv, src);

    if (contour) {
      const pts: [number, number][] = [];
      for (let i = 0; i < 4; i++) pts.push([contour.intAt(i, 0), contour.intAt(i, 1)]);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.strokeStyle = phaseRef.current === 'scanning' ? '#facc15' : '#00ff00';
      ctx.lineWidth = 4;
      ctx.stroke();

      if (phaseRef.current === 'scanning') {
        const elapsed = Date.now() - scanStartRef.current;
        setProgress(Math.min(100, Math.round((elapsed / SCAN_DURATION_MS) * 100)));

        if (elapsed >= SCAN_DURATION_MS) {
          phaseRef.current = 'result';
          finalizeScan();
        } else {
          frameCounterRef.current++;
          if (frameCounterRef.current % 15 === 0 && !isOcrRunningRef.current && workerRef.current) {
            isOcrRunningRef.current = true;
            const srcClone = src.clone();
            const contourClone = contour.clone();

            (async () => {
              try {
                const warped = warpCard(cv, srcClone, contourClone);
                const cropped = removeBorder(cv, warped);
                const { title, debugDataUrl } = await estraiTitolo(cv, cropped, workerRef.current!);
                cropped.delete();
                warped.delete();
                setDebugImg(debugDataUrl);

                const match = matchCardName(title);
                console.log(`OCR: "${title}" → ${match?.name} (${match?.score}%)`);

                if (match) {
                  const existing = votesRef.current.get(match.name) ?? { totalScore: 0, count: 0 };
                  votesRef.current.set(match.name, {
                    totalScore: existing.totalScore + match.score,
                    count: existing.count + 1,
                  });
                  setSamples((s) => s + 1);
                }
              } finally {
                srcClone.delete();
                contourClone.delete();
                isOcrRunningRef.current = false;
              }
            })();
          }
        }
      }

      contour.delete();
    }

    src.delete();
    rafRef.current = requestAnimationFrame(detectLoop);
  }, [cv, finalizeScan]);

  useEffect(() => {
    if (!isLoaded) return;
    rafRef.current = requestAnimationFrame(detectLoop);
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); };
  }, [isLoaded, detectLoop]);

  const startScan = useCallback(() => {
    votesRef.current = new Map();
    scanStartRef.current = Date.now();
    frameCounterRef.current = 14; // trigger OCR on first eligible frame
    setSamples(0);
    setProgress(0);
    setResult(null);
    setDebugImg(null);
    setPhase('scanning');
  }, []);

  const resetScan = useCallback(() => {
    setSamples(0);
    setProgress(0);
    setResult(null);
    setDebugImg(null);
    setPhase('idle');
  }, []);

  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900 text-white">
        <h2>Inizializzazione Scanner Olografico in corso...</h2>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black">
      <Webcam
        ref={webcamRef}
        className="absolute top-0 left-0 h-full w-full object-cover"
        videoConstraints={{ facingMode: 'environment' }}
      />

      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 h-full w-full object-cover pointer-events-none"
      />

      {/* Top status banner */}
      <div className={`absolute top-0 left-0 w-full px-5 py-3 z-10 transition-colors ${
        phase === 'result' ? 'bg-green-900/90' : 'bg-black/70'
      }`}>
        {phase === 'idle' && (
          <p className="text-cyan-300 text-xl font-bold tracking-widest">
            Inquadra la carta e premi SCANSIONA
          </p>
        )}
        {phase === 'scanning' && (
          <>
            <p className="text-yellow-300 text-xl font-bold tracking-widest">
              Scansione in corso... ({samples} campioni)
            </p>
            {/* Progress bar */}
            <div className="mt-2 w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-yellow-400 h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        )}
        {phase === 'result' && result && (
          <>
            <p className="text-green-300 text-xl font-bold tracking-widest truncate">
              ✓ {result.name}
            </p>
            <p className="text-sm text-gray-300 mt-0.5">
              Confidenza media:{' '}
              <span className="text-green-400 font-bold">{result.avgScore}%</span>
              {' '}· {result.samples} campioni
            </p>
          </>
        )}
        {phase === 'result' && !result && (
          <p className="text-red-400 text-xl font-bold">Nessuna carta riconosciuta</p>
        )}
      </div>

      {/* Debug preview */}
      {debugImg && phase !== 'idle' && (
        <div className="absolute top-20 right-4 z-10 border-2 border-cyan-400 bg-black/80 p-1">
          <p className="text-cyan-400 text-xs mb-1">OCR input:</p>
          <img src={debugImg} alt="debug title" className="max-w-xs" />
        </div>
      )}

      <div className="absolute bottom-10 left-0 w-full flex justify-center gap-3 z-10">
        {phase === 'idle' && (
          <Button onClick={startScan}>SCANSIONA CARTA</Button>
        )}
        {phase === 'scanning' && (
          <Button onClick={finalizeScan}>STOPPA E CALCOLA</Button>
        )}
        {phase === 'result' && (
          <>
            {result && (
              <Button onClick={() => onCardScanned(result.name)}>
                CERCA CARTA
              </Button>
            )}
            <Button variant="secondary" onClick={resetScan}>SCANSIONA DI NUOVO</Button>
          </>
        )}
      </div>
    </div>
  );
}