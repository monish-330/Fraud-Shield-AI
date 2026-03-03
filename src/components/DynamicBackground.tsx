"use client"

import React, { useEffect, useState } from 'react';

export function DynamicBackground() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#020408]">
      {/* Deep Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-primary/20 blur-[120px] animate-glow" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-secondary/15 blur-[120px] animate-glow [animation-delay:4s]" />
      <div className="absolute top-[30%] right-[10%] w-[40%] h-[40%] rounded-full bg-accent/10 blur-[100px] animate-glow [animation-delay:2s]" />

      {/* Cybersecurity Grid */}
      <div className="absolute inset-0 cyber-grid opacity-30" />

      {/* Perspective Grid Line */}
      <div className="absolute bottom-0 left-0 right-0 h-[30vh] bg-gradient-to-t from-primary/10 to-transparent border-t border-primary/20 skew-y-[-1deg]" />

      {/* Binary Stream Effect */}
      <div className="absolute inset-0 binary-stream select-none pointer-events-none overflow-hidden flex justify-around">
        {[...Array(10)].map((_, i) => (
          <div 
            key={i} 
            className="text-[10px] font-mono text-primary/40 break-all w-4 animate-binary"
            style={{ 
              animationDuration: `${15 + i * 2}s`,
              animationDelay: `${i * -1.5}s`
            }}
          >
            {Array(100).fill(0).map(() => (Math.random() > 0.5 ? '1' : '0')).join('')}
            {Array(100).fill(0).map(() => (Math.random() > 0.5 ? '1' : '0')).join('')}
          </div>
        ))}
      </div>

      {/* Scanning Line */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="w-full h-[1px] bg-primary/20 shadow-[0_0_15px_rgba(0,186,255,0.5)] animate-[scan_8s_linear_infinite]" />
      </div>

      <style jsx>{`
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(1000%); }
        }
      `}</style>
    </div>
  );
}
