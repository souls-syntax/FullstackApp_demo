import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { connectWs, subscribeWs } from '../../../services/wsClient';

type EventType = 'TAB_SWITCH' | 'FULLSCREEN_EXIT' | 'FACE_ALERT' | string;

interface LiveEvent {
  id: string;
  type: EventType;
  studentId: number;
  studentName?: string;
  violationCount?: number;
  faceStatus?: 'no_face' | 'multi_face' | string;
  timestamp: number;
}

const EVENT_LABEL: Record<string, { icon: string; label: string; color: string }> = {
  TAB_SWITCH: { icon: '↩️', label: 'Tab switch', color: 'var(--warn)' },
  FULLSCREEN_EXIT: { icon: '🖥', label: 'Left fullscreen', color: 'var(--danger)' },
  FACE_ALERT: { icon: '👁', label: 'Face check', color: 'var(--danger)' },
};

/**
 * Watch tab-switch / fullscreen-exit / face-check events for one exam as they
 * happen, over the same WebSocket channel students' exam sessions publish to
 * (/topic/exam/{examId}). See wsClient.ts for the auth caveat — this trusts
 * whatever examId/studentId the client-side exam session reports.
 */
export default function LiveMonitor() {
  const { state } = useAuth();
  const { exams } = state;
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [connError, setConnError] = useState('');
  const feedEndRef = useRef<HTMLDivElement>(null);

  const activeExams = exams.filter(e => e.status === 'active');

  useEffect(() => {
    if (!selectedExamId) return;
    setEvents([]); setConnected(false); setConnError('');
    let unsub = () => { };
    const disconnect = connectWs({
      onConnect: () => {
        setConnected(true);
        unsub = subscribeWs(`/topic/exam/${selectedExamId}`, msg => {
          const m = msg as Omit<LiveEvent, 'id'>;
          setEvents(evs => [...evs, { ...m, id: `${m.timestamp}-${Math.random()}` }].slice(-200));
        });
      },
      onError: msg => setConnError(msg || 'Could not connect to the live-monitoring server.'),
    });
    return () => { unsub(); disconnect(); };
  }, [selectedExamId]);

  useEffect(() => { feedEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [events.length]);

  const violationCounts: Record<number, number> = {};
  events.forEach(e => {
    if (e.type === 'TAB_SWITCH' || e.type === 'FULLSCREEN_EXIT') {
      violationCounts[e.studentId] = Math.max(violationCounts[e.studentId] || 0, e.violationCount || 0);
    }
  });

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div>
            <div className="font-display text-[15px] font-bold text-secondary">🔴 Live Proctoring Monitor</div>
            <div className="text-[11.5px] text-muted mt-0.5">Watch tab-switches, fullscreen exits, and face-check alerts as students take an exam.</div>
          </div>
          {selectedExamId && (
            <Badge cls={connected ? 'b-green' : 'b-yellow'}>{connected ? '● Connected' : 'Connecting…'}</Badge>
          )}
        </div>
        {activeExams.length === 0 ? (
          <div className="text-center p-6 text-[13px] text-muted">No exams are currently active.</div>
        ) : (
          <div className="flex gap-2 flex-wrap pt-4">
            {activeExams.map(e => (
              <button
                key={e.id}
                className={`px-3.25 py-1.75 border-none rounded-lg cursor-pointer font-sans text-[12px] font-semibold bg-transparent text-muted transition-all${selectedExamId === e.id ? ' bg-(image:--grad) text-white' : ''}`}
                onClick={() => setSelectedExamId(e.id)}
              >
                {e.title} {e.webcamEnabled !== false && '📷'}
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedExamId && (
        <div className="grid grid-cols-[1fr_260px] gap-3.5">
          <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card overflow-hidden">
            <div className="px-4 py-2.5 border-b border-line font-semibold text-[13px] text-foreground">Live Event Feed</div>
            <div className="h-110 overflow-y-auto px-4 py-2.5">
              {connError && <div className="text-[12.5px] text-danger py-2.5">⚠️ {connError}</div>}
              {events.length === 0 && !connError && (
                <div className="text-center px-5 py-15 text-[12.5px] text-muted">
                  Waiting for activity… nothing to show until a student switches tabs or exits fullscreen.
                </div>
              )}
              {events.map(ev => {
                const meta = EVENT_LABEL[ev.type] || { icon: '•', label: ev.type, color: 'var(--tx2)' };
                return (
                  <div key={ev.id} className="flex gap-2.25 items-start py-1.75 border-b border-line text-[12.5px]">
                    <span className="text-[15px]">{meta.icon}</span>
                    <div className="flex-1">
                      <span className="font-semibold">{ev.studentName || `Student #${ev.studentId}`}</span>
                      <span style={{ color: meta.color }}> — {meta.label}</span>
                      {ev.violationCount != null && <span className="text-muted"> (warning {ev.violationCount})</span>}
                      {ev.faceStatus && <span className="text-muted"> — {ev.faceStatus === 'no_face' ? 'no face detected' : 'multiple faces detected'}</span>}
                    </div>
                    <span className="text-muted text-[11px] shrink-0">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>
                );
              })}
              <div ref={feedEndRef} />
            </div>
          </div>

          <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
            <div className="font-semibold text-[13px] text-foreground mb-2.5">⚠️ Warning Counts</div>
            {Object.keys(violationCounts).length === 0 ? (
              <div className="text-xs text-muted">No violations reported yet.</div>
            ) : (
              Object.entries(violationCounts).map(([studentId, count]) => {
                const student = events.find(e => String(e.studentId) === studentId);
                return (
                  <div key={studentId} className="flex justify-between py-1.5 border-b border-line text-[12.5px]">
                    <span>{student?.studentName || `Student #${studentId}`}</span>
                    <Badge cls={count >= 3 ? 'b-red' : 'b-yellow'}>{count}</Badge>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
