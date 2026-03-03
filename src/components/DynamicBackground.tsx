"use client"

import React, { useEffect, useRef, useState } from 'react';

export function DynamicBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];
    const particleCount = 45;
    const connectionDistance = 160;

    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;

      constructor(width: number, height: number) {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.6;
        this.vy = (Math.random() - 0.5) * 0.6;
        this.size = Math.random() * 2.5 + 1;
      }

      update(width: number, height: number) {
        this.x += this.vx;
        this.y += this.vy;

        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
      }

      draw(context: CanvasRenderingContext2D) {
        context.beginPath();
        context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        context.fillStyle = 'rgba(0, 186, 255, 0.6)';
        context.fill();
      }
    }

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      init();
    };

    const init = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle(canvas.width, canvas.height));
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      particles.forEach((p, i) => {
        p.update(canvas.width, canvas.height);
        p.draw(ctx);

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < connectionDistance) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(0, 186, 255, ${0.3 * (1 - dist / connectionDistance)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    window.addEventListener('resize', resize);
    resize();
    animate();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#05070a]">
      {/* Background Glows - Increased opacity for brightness */}
      <div className="absolute top-[-15%] left-[-10%] w-[60%] h-[60%] rounded-full bg-primary/20 blur-[140px] animate-glow" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[60%] h-[60%] rounded-full bg-secondary/20 blur-[140px] animate-glow [animation-delay:4s]" />
      <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-accent/10 blur-[120px] animate-glow [animation-delay:2s]" />

      {/* Main Grid - Slightly more visible */}
      <div className="absolute inset-0 cyber-grid opacity-30" />

      {/* Network Nodes Canvas - Increased opacity */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 opacity-60 pointer-events-none"
      />

      {/* Binary Stream Overlay - Slightly more visible */}
      <div className="absolute inset-0 binary-stream select-none pointer-events-none overflow-hidden flex justify-around opacity-15">
        {[...Array(14)].map((_, i) => (
          <div 
            key={i} 
            className="text-[10px] font-mono text-primary break-all w-5 animate-binary"
            style={{ 
              animationDuration: `${15 + i * 4}s`,
              animationDelay: `${i * -1.5}s`
            }}
          >
            {Array(150).fill(0).map(() => (Math.random() > 0.5 ? '1' : '0')).join('')}
          </div>
        ))}
      </div>

      {/* Holographic Scanline */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-primary/40 to-transparent shadow-[0_0_25px_rgba(0,186,255,0.5)] animate-[scan_10s_linear_infinite]" />
      </div>

      {/* Radial Vignette - Lightened for overall brightness */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(5,7,10,0.4)_100%)]" />

      <style jsx>{`
        @keyframes scan {
          0% { transform: translateY(-100%); opacity: 0; }
          5% { opacity: 1; }
          95% { opacity: 1; }
          100% { transform: translateY(100vh); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
