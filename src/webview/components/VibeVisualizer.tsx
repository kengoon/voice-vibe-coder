import React, { useEffect, useRef } from 'react';

interface Props {
  analyserNode: AnalyserNode | null;
  isActive: boolean;
}

export default function VibeVisualizer({ analyserNode, isActive }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Animation frame loop for extracting frequency bins and transforming the SVG
  useEffect(() => {
    if (!isActive || !svgRef.current) return;

    let animationId: number;
    let currentColorH = 200; // start at blue
    let fakeTime = 0;

    const draw = () => {
      animationId = requestAnimationFrame(draw);

      let averageVolume = 0;
      if (analyserNode) {
        const dataArray = new Uint8Array(analyserNode.frequencyBinCount);
        analyserNode.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((acc, val) => acc + val, 0);
        averageVolume = sum / dataArray.length;
      } else {
        fakeTime += 0.05;
        averageVolume = (Math.sin(fakeTime) * 0.5 + 0.5) * 50 + 20;
      }
      
      const scale = 1 + (averageVolume / 255) * 1.5;
      
      // Shift hue somewhat based on volume intensity
      // Baseline 200 (Cool Blue), shifts towards Gold (50) under intensity
      currentColorH = 200 - (averageVolume / 255) * 150;
      
      const pathElements = svgRef.current?.querySelectorAll('circle');
      if (pathElements) {
        pathElements.forEach((el, index) => {
          // Inner circles pulse more with volume
          const layerScale = scale * (1 - index * 0.15);
          el.style.transform = `scale(${layerScale})`;
          el.style.transformOrigin = 'center';
          el.style.opacity = String(0.3 + (averageVolume / 255) * 0.5);
          
          if (index === pathElements.length - 1) {
            // Center element is more distinctly colored
            el.style.fill = `hsl(${Math.max(40, currentColorH)}, 80%, 60%)`;
          } else {
             el.style.fill = `hsl(${Math.max(40, currentColorH - 20 * index)}, 70%, ${50 - index * 10}%)`;
          }
        });
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [isActive, analyserNode]);

  return (
    <div className="absolute inset-0 flex items-center justify-center p-8 pointer-events-none">
      <svg
        ref={svgRef}
        viewBox="0 0 200 200"
        className={`w-full h-full transition-opacity duration-1000 ${isActive ? 'opacity-100' : 'opacity-10'}`}
      >
        {/* Glow backdrop */}
        <defs>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.4" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
        </defs>
        
        {/* Expanding rings representing the "Vibe" */}
        <circle cx="100" cy="100" r="100" fill="url(#glow)" style={{ transformOrigin: 'center', transition: 'transform 0.1s linear' }} />
        <circle cx="100" cy="100" r="70" fill="currentColor" fillOpacity="0.1" style={{ transformOrigin: 'center', transition: 'transform 0.1s linear' }} />
        <circle cx="100" cy="100" r="50" fill="currentColor" fillOpacity="0.2" style={{ transformOrigin: 'center', transition: 'transform 0.1s linear' }} />
        <circle cx="100" cy="100" r="30" fill="currentColor" fillOpacity="0.8" style={{ transformOrigin: 'center', transition: 'all 0.1s linear' }} />
      </svg>
    </div>
  );
}
