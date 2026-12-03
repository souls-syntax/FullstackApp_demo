import { useWebcam } from '../../hooks/useWebcam';

export interface WebcamMonitorProps {
  examId: number | null | undefined;
  onViolation?: (kind: 'noFace' | 'multi') => void;
  disabled?: boolean;
}

export default function WebcamMonitor({ examId, onViolation, disabled }: WebcamMonitorProps) {
  const { videoRef, canvasRef, camOk, faceStatus, violations } = useWebcam(disabled ? null : examId, disabled ? undefined : onViolation);
  if (disabled) return null;
  const stCls = faceStatus === 'ok' ? 'bg-[rgba(26,166,194,.1)] border border-[rgba(26,166,194,.25)] text-accent' : faceStatus === 'multiple' ? 'bg-[rgba(224,69,94,.1)] border border-[rgba(224,69,94,.25)] text-danger' : 'bg-[rgba(224,144,42,.1)] border border-[rgba(224,144,42,.25)] text-warning';
  const stMsg = faceStatus === 'ok' ? '🟢 Face detected' : faceStatus === 'no_face' ? '🟡 Please position your face inside the frame' : '🔴 Multiple faces detected';
  return (
    <div>
      <div className="bg-[#0f2438] rounded-2xl border border-line-strong overflow-hidden relative">
        <div className="absolute top-1.75 left-1.75 bg-[rgba(15,36,56,.82)] rounded-md px-2 py-0.75 text-[10px] font-bold flex items-center gap-1.25 z-10 text-white"><div className="w-1.5 h-1.5 rounded-full bg-[#5ce0a0] animate-blink" />LIVE · AI</div>
        {camOk === null && <div className="p-3 text-xs text-muted text-center">📷 Requesting camera…</div>}
        {camOk === false && (
          <div className="p-3 text-xs text-danger text-center leading-normal">
            📷 Camera access denied<br />
            <span className="text-muted font-normal">
              Click the <strong>🔒 / 📷 icon</strong> in your browser&apos;s address bar → set Camera to <strong>Allow</strong> → reload.
            </span>
          </div>
        )}
        <video ref={videoRef} autoPlay muted playsInline className={`w-full aspect-4/3 object-cover block -scale-x-100 ${camOk === true ? "block" : "hidden"}`} />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10 -scale-x-100" />
      </div>
      {camOk === true && <div className={`flex items-center gap-1.5 px-2.5 py-2 rounded-[10px] text-[11.5px] font-bold mt-1.5 ${stCls}`}>{stMsg}</div>}
      {(violations.noFace > 0 || violations.multi > 0) && (
        <div className="bg-[rgba(249,69,96,0.08)] border border-[rgba(249,69,96,0.2)] rounded-lg px-2.5 py-1.5 mt-1.25 text-[11px] text-danger font-semibold">
          👁 {violations.noFace}× absent · {violations.multi}× multi-face
        </div>
      )}
    </div>
  );
}
