// watches the face and takes snapshots
import { useEffect, useRef, useState } from 'react';
import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';
import { getUploadSignature } from '../../api/uploads.api';
import { saveBaseline, saveSnapshot } from '../../api/proctoring.api';

type Props = {
  stream: MediaStream | null;
  attemptId: string;
  snapshotIntervalSeconds: number;
  onViolation: (type: 'no_face' | 'multiple_faces' | 'camera_off') => void;
};

export function FaceMonitor({ stream, attemptId, snapshotIntervalSeconds, onViolation }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const detectorRef = useRef<FaceDetector | null>(null);
  const noFaceSince = useRef<number | null>(null);
  const lastSent = useRef<Record<string, number>>({});
  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;
  const [error, setError] = useState('');

  // attach the stream
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    video.play().catch(() => {});
  }, [stream]);

  // capture one small jpeg
  function capture(): Promise<Blob | null> {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return Promise.resolve(null);

    const canvas = document.createElement('canvas');
    const width = 320;
    const height = Math.round((video.videoHeight / video.videoWidth) * width);
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.drawImage(video, 0, 0, width, height);

    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.6));
  }

  // uploads one image to cloudinary
  async function uploadImage(): Promise<{ publicId: string; format: string } | null> {
    const blob = await capture();
    if (!blob) return null;

    const sign = await getUploadSignature('snapshot');
    const form = new FormData();
    form.append('file', blob, 'snapshot.jpg');
    form.append('api_key', sign.apiKey);
    form.append('timestamp', String(sign.timestamp));
    form.append('folder', sign.folder);
    form.append('signature', sign.signature);
    form.append('type', sign.type);

    const response = await fetch(sign.uploadUrl, { method: 'POST', body: form });
    const data = await response.json();
    if (!response.ok) throw new Error('upload failed');

    return { publicId: data.public_id, format: data.format };
  }

  // saves a snapshot, never blocking the test
  async function takeSnapshot(flagged: boolean, reason?: string) {
    try {
      const uploaded = await uploadImage();
      if (!uploaded) return;
      await saveSnapshot(attemptId, { ...uploaded, flagged, reason });
    } catch {
      // ignore
    }
  }

  // baseline photo once
  useEffect(() => {
    if (!stream) return;
    const timer = setTimeout(async () => {
      try {
        const uploaded = await uploadImage();
        if (uploaded) await saveBaseline(attemptId, uploaded);
      } catch {
        // ignore
      }
    }, 2000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream, attemptId]);

  // load the face detector
  useEffect(() => {
    let cancelled = false;

    FilesetResolver.forVisionTasks('/mediapipe-wasm')
      .then((fileset) =>
        FaceDetector.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: '/models/blaze_face_short_range.tflite' },
          runningMode: 'VIDEO',
          minDetectionConfidence: 0.5,
        })
      )
      .then((detector) => {
        if (!cancelled) detectorRef.current = detector;
      })
      .catch(() => setError('Face detection could not start'));

    return () => {
      cancelled = true;
      detectorRef.current?.close();
      detectorRef.current = null;
    };
  }, []);

  // check every 3 seconds
  useEffect(() => {
    if (!stream) return;
    let lastSnapshot = Date.now();

    const check = setInterval(() => {
      const video = videoRef.current;
      const detector = detectorRef.current;
      if (!video || !detector || video.readyState < 2) return;

      let faceCount = 0;
      try {
        faceCount = detector.detectForVideo(video, performance.now()).detections.length;
      } catch {
        return;
      }

      const now = Date.now();
      function send(type: 'no_face' | 'multiple_faces' | 'camera_off', reason: string) {
        if (now - (lastSent.current[type] ?? 0) < 30000) return;
        lastSent.current[type] = now;
        onViolationRef.current(type);
        takeSnapshot(true, reason);
      }

      if (faceCount === 0) {
        if (noFaceSince.current === null) noFaceSince.current = now;
        if (now - noFaceSince.current > 6000) send('no_face', 'No face seen');
      } else {
        noFaceSince.current = null;
      }

      if (faceCount > 1) send('multiple_faces', 'More than one face');

      if (stream.getVideoTracks().every((track) => track.readyState === 'ended')) {
        send('camera_off', 'Camera stopped');
      }

      if (now - lastSnapshot >= snapshotIntervalSeconds * 1000) {
        lastSnapshot = now;
        takeSnapshot(false);
      }
    }, 3000);

    return () => clearInterval(check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream, attemptId, snapshotIntervalSeconds]);

  return (
    <div>
      <video
        ref={videoRef}
        muted
        playsInline
        className="h-28 w-full rounded-xl bg-slate-900 object-cover"
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
