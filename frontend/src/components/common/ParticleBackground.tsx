import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useSettings } from "../../context/SettingsContext";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

export const ParticleBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const { bundle, theme } = useSettings();

  const enabled = (bundle?.settings?.show_particles ?? true) && !shouldReduceMotion;

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = Math.min(48, Math.max(20, Math.floor((width * height) / 36000)));
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      radius: Math.random() * 1.8 + 0.8,
      alpha: Math.random() * 0.45 + 0.2,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const dotColor = theme === "dark" ? "96, 165, 250" : "37, 99, 235";
      const lineColor = theme === "dark" ? "139, 92, 246" : "79, 70, 229";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotColor}, ${p.alpha})`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 18000) {
            const opacity = (1 - distSq / 18000) * (theme === "dark" ? 0.14 : 0.08);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(${lineColor}, ${opacity})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, [enabled, theme]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Subtle futuristic ambient gradient orbs */}
      <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-electric-500/15 dark:bg-electric-500/20 blur-[120px]" />
      <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-aurora-500/15 dark:bg-aurora-500/20 blur-[130px]" />
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-cyber-500/10 dark:bg-cyber-500/15 blur-[120px]" />
      {enabled && <canvas ref={canvasRef} className="w-full h-full opacity-90" />}
    </div>
  );
};
