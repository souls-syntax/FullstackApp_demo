import { useEffect, useRef, useState, type RefObject } from 'react';
import { uploadSnapshot, type FaceStatus } from '../services/proctoringService';
import type { FaceViolations } from '../types';
import { getErrorMessage } from '../utils/helpers';

export type UiFaceStatus = 'loading' | 'ok' | 'no_face' | 'multiple';
type ViolationKind = keyof FaceViolations;

export interface UseWebcamResult {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  camOk: boolean | null;
  faceStatus: UiFaceStatus;
  violations: FaceViolations;
}

/**
 * Webcam hook — returns { videoRef, canvasRef, camOk, faceStatus, violations }.
 * Requests camera access only when examId is provided (proctored exam context).
 * Captures a frame every check interval and sends it to the backend's face
 * detector (POST /api/proctoring/snapshot/{examId}). Pass examId as
 * null/undefined for a preview-only context with no detection calls.
 */
export function useWebcam(examId: number | null | undefined, onViolation?: (kind: ViolationKind) => void): UseWebcamResult {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const itvRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [camOk, setCamOk] = useState<boolean | null>(null);
  const [faceStatus, setFaceStatus] = useState<UiFaceStatus>('loading');
  const [violations, setViolations] = useState<FaceViolations>({ noFace: 0, multi: 0 });
  const lastStatusRef = useRef<UiFaceStatus>("loading");
  const checkingRef = useRef(false); // in-flight guard
  const noFaceCount = useRef(0);
  const multiFaceCount = useRef(0);

  // Request camera only in a proctored context (examId present).
  useEffect(() => {
    if (examId == null) {
      setCamOk(false);
      setFaceStatus("ok");
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCamOk(false);
      return;
    }
    let cancelled = false;
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    }).then(async (stream) => {
      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      if (!videoRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      try {
        await videoRef.current.play();
        setCamOk(true);
      } catch (e) {
        console.error("video.play() failed", e);
      }
    })
      .catch((err) => {
        console.error("getUserMedia failed", err);
        setCamOk(false);
      });
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      if (itvRef.current) {
        clearInterval(itvRef.current);
      }
      noFaceCount.current = 0;
      multiFaceCount.current = 0;
      lastStatusRef.current = "loading";
      checkingRef.current = false;
    };
  }, [examId]);

  useEffect(() => {
    if (!camOk) return;

    const drawBox = (status: UiFaceStatus) => {
      if (!canvasRef.current || !videoRef.current) return;
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const boxW = w * 0.36;
      const boxH = h * 0.62;
      const x = (w - boxW) / 2;
      const y = (h - boxH) / 2;
      ctx.lineWidth = 3;
      switch (status) {
        case "ok":
          ctx.strokeStyle = "#10d9a0";
          ctx.strokeRect(x, y, boxW, boxH);
          break;
        case "no_face":
          ctx.strokeStyle = "#f5b041";
          ctx.strokeRect(x, y, boxW, boxH);
          break;
        case "multiple":
          ctx.strokeStyle = "#f94560";
          ctx.strokeRect(x - 55, y, boxW, boxH);
          ctx.strokeRect(x + 55, y, boxW, boxH);
          break;
      }
    };

    const captureAndCheck = async () => {
      if (!videoRef.current || checkingRef.current) return;
      const snap = document.createElement('canvas');
      snap.width = videoRef.current.videoWidth || 280;
      snap.height = videoRef.current.videoHeight || 210;
      const ctx = snap.getContext('2d');
      if (!ctx) return;
      if (videoRef.current.readyState < 2) return;
      ctx.drawImage(videoRef.current, 0, 0, snap.width, snap.height);
      const dataUrl = snap.toDataURL('image/jpeg', 0.7);

      if (!examId) { setFaceStatus('ok'); return; } // preview-only context — no detection call
      checkingRef.current = true;
      try {
        const { faceStatus: real } = await uploadSnapshot(examId, dataUrl);
        const normalized: UiFaceStatus = (real as FaceStatus) === "multi_face" ? "multiple" : (real as UiFaceStatus);
        setFaceStatus(prev => (prev === normalized ? prev : normalized));
        if (lastStatusRef.current !== normalized) {
          drawBox(normalized);
          lastStatusRef.current = normalized;
        }
        if (normalized === "ok") {
          noFaceCount.current = 0;
          multiFaceCount.current = 0;
        }
        else if (normalized === "no_face") {
          noFaceCount.current++;
          multiFaceCount.current = 0;
          if (noFaceCount.current >= 2) {
            setViolations(v => ({
              ...v,
              noFace: v.noFace + 1
            }));
            queueMicrotask(() => {
              onViolation?.("noFace");
            });
            noFaceCount.current = 0;
          }
        }
        else if (normalized === "multiple") {
          multiFaceCount.current++;
          noFaceCount.current = 0;
          if (multiFaceCount.current >= 2) {
            setViolations(v => ({
              ...v,
              multi: v.multi + 1
            }));
            queueMicrotask(() => {
              onViolation?.("multi");
            });
            multiFaceCount.current = 0;
          }
        }
      } catch (err) {
        // Skip this check on a network error rather than penalize the student.
        console.warn('[WebcamMonitor] Snapshot check failed:', getErrorMessage(err));
      } finally {
        checkingRef.current = false;
      }
    };

    // Poll every 5s — each check is a real round trip + server-side face detection.
    captureAndCheck();
    itvRef.current = setInterval(captureAndCheck, 5000);
    return () => { if (itvRef.current) clearInterval(itvRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camOk, examId]);

  return { videoRef, canvasRef, camOk, faceStatus, violations };
}
