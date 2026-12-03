/**
 * Proctoring Service — uploads a webcam frame for server-side face detection
 * (OpenCV/Haar-cascade; see ProctoringService.java on the backend).
 */
import { apiPost } from './apiClient';

export type FaceStatus = 'ok' | 'no_face' | 'multi_face';

export interface SnapshotResult {
  faceStatus: FaceStatus;
}

export const uploadSnapshot = async (examId: number, base64Image: string): Promise<SnapshotResult> =>
  apiPost<SnapshotResult>(`/proctoring/snapshot/${examId}`, { image: base64Image });
