"use client";
import React, { useEffect, useRef } from "react";

export const BackgroundBeams = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.offsetWidth;
    let height = container.offsetHeight;
    let beams: Beam[] = [];
    const beamCount = 30;
    const beamRadius = 3;

    const resizeCanvas = () => {
      width = container.offsetWidth;
      height = container.offsetHeight;
      canvas.width = width;
      canvas.height = height;
    };

    class Beam {
      x: number;
      y: number;
      vx: number;
      vy: number;

      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.6;
        this.vy = (Math.random() - 0.5) * 0.6;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;

        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
      }

      draw() {
        ctx!.beginPath();
        ctx!.arc(this.x, this.y, beamRadius, 0, Math.PI * 2);
        ctx!.fillStyle = "rgba(100, 100, 255, 0.2)";
        ctx!.fill();
      }
    }

    const init = () => {
      beams = [];
      for (let i = 0; i < beamCount; i++) {
        beams.push(new Beam());
      }
    };

    const animate = () => {
      ctx!.clearRect(0, 0, width, height);

      for (let i = 0; i < beams.length; i++) {
        beams[i].update();
        beams[i].draw();

        for (let j = i + 1; j < beams.length; j++) {
          const distance = Math.hypot(beams[i].x - beams[j].x, beams[i].y - beams[j].y);
          if (distance < 250) {
            ctx!.beginPath();
            ctx!.moveTo(beams[i].x, beams[i].y);
            ctx!.lineTo(beams[j].x, beams[j].y);
            ctx!.strokeStyle = `rgba(100, 100, 255, ${1 - distance / 250})`;
            ctx!.lineWidth = 0.5;
            ctx!.stroke();
          }
        }
      }

      requestAnimationFrame(animate);
    };

    resizeCanvas();
    init();
    animate();

    window.addEventListener("resize", () => {
      resizeCanvas();
      init();
    });

    return () => {
      window.removeEventListener("resize", () => {
        resizeCanvas();
        init();
      });
    };
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 z-0">
      <canvas ref={canvasRef} />
    </div>
  );
};