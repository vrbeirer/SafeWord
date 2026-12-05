import { useEffect, useRef } from 'react';

export function Waveform({ sample }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ink = canvas.getContext('2d');
    if (!ink) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const history = Array.from({ length: 57 }, () => 0);
    let live = true;
    let stream, context, analyser, buffer, frame;
    let last = 0;

    async function connect() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (!live) { stream.getTracks().forEach(track => track.stop()); return; }
        context = new AudioContext();
        analyser = context.createAnalyser();
        analyser.fftSize = 256;
        buffer = new Float32Array(analyser.fftSize);
        context.createMediaStreamSource(stream).connect(analyser);
        await context.resume();
      } catch {
        // Speech recognition can continue when the optional meter is unavailable.
        stream?.getTracks().forEach(track => track.stop());
      }
    }

    function draw(now) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      if (now - last > 48 && !reduced.matches) {
        last = now;
        let level = 0;
        if (sample) level = Math.abs(Math.sin(now / 133)) * Math.abs(Math.sin(now / 560)) * 0.7;
        else if (analyser) {
          analyser.getFloatTimeDomainData(buffer);
          level = Math.min(1, Math.sqrt(buffer.reduce((sum, point) => sum + point ** 2, 0) / buffer.length) * 6);
        }
        history.push(level);
        history.shift();
      }
      ink.setTransform(scale, 0, 0, scale, 0, 0);
      ink.clearRect(0, 0, width, height);
      ink.fillStyle = '#365b82';
      const interval = width / (history.length + 1);
      history.forEach((level, index) => {
        const amplitude = reduced.matches ? 2 : 2 + level * height * .79;
        ink.globalAlpha = .32 + .66 * index / history.length;
        ink.fillRect((index + 1) * interval, (height - amplitude) / 2, 2, amplitude);
      });
      frame = requestAnimationFrame(draw);
    }

    if (!sample && !reduced.matches) void connect();
    frame = requestAnimationFrame(draw);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => track.stop());
      void context?.close().catch(() => {});
    };
  }, [sample]);

  return <canvas ref={ref} className="waveform" aria-hidden="true" />;
}
