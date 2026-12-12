// live camera preview
import { useEffect, useRef } from 'react';

type Props = {
  stream: MediaStream | null;
  className?: string;
};

export function CameraPreview({ stream, className = '' }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    video.play().catch(() => {});
  }, [stream]);

  return (
    <video
      ref={videoRef}
      muted
      playsInline
      className={`rounded-xl bg-slate-900 object-cover ${className}`}
    />
  );
}
