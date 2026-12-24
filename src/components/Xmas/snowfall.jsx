import { useEffect, useRef } from "react";

// Nieve cayendo en un solo <canvas> fijo, sin bloquear clics. Liviano a propósito: pocos copos
// en celular, se frena con la pestaña oculta y no se dibuja dentro de los juegos (ver App.jsx).
export default function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return undefined;
    // Con "reducir movimiento" activado en el sistema, sin nieve.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    // En celular (pantalla tactil) se dibuja a ~30 cuadros por segundo: la nieve se ve igual y gasta la mitad.
    const minFrameMs = window.matchMedia?.("(pointer: coarse)").matches ? 33 : 0;

    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let last = 0;
    let running = true;

    const makeFlake = (startAtTop) => ({
      x: Math.random() * width,
      y: startAtTop ? -10 - Math.random() * height * 0.3 : Math.random() * height,
      r: 0.8 + Math.random() * 2.4,
      speed: 18 + Math.random() * 42, // px por segundo
      drift: 6 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.5,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(110, Math.max(28, width / 14)));
      while (flakes.length < target) flakes.push(makeFlake(false));
      flakes.length = target;
    };

    const draw = (time) => {
      if (!running) return;
      if (minFrameMs && last && time - last < minFrameMs) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
      last = time;
      ctx.clearRect(0, 0, width, height);
      // En modo claro un copo blanco sobre fondo blanco no se ve: va celeste hielo con el centro blanco
      const light = document.documentElement.classList.contains("theme-light");
      for (const f of flakes) {
        f.phase += dt * 0.9;
        f.y += f.speed * dt;
        f.x += Math.sin(f.phase) * f.drift * dt;
        if (f.y - f.r > height) Object.assign(f, makeFlake(true));
        if (f.x < -10) f.x = width + 10;
        if (f.x > width + 10) f.x = -10;
        ctx.globalAlpha = light ? Math.min(1, f.alpha + 0.2) : f.alpha;
        ctx.fillStyle = light ? "#9fc3ea" : "#ffffff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, light ? f.r + 0.8 : f.r, 0, Math.PI * 2);
        ctx.fill();
        if (light) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(f.x - f.r * 0.2, f.y - f.r * 0.2, (f.r + 0.8) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      running = !document.hidden;
      last = 0;
      if (running) frame = requestAnimationFrame(draw);
    };

    // Arranca cuando la página ya cargó (no compite con la carga inicial del celular).
    let started = false;
    const start = () => {
      if (started || !running) return;
      started = true;
      resize();
      window.addEventListener("resize", resize);
      document.addEventListener("visibilitychange", onVisibility);
      frame = requestAnimationFrame(draw);
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 3500 })
      : window.setTimeout(start, 1500);
    return () => {
      running = false;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="xmas-snow" aria-hidden="true" />;
}
