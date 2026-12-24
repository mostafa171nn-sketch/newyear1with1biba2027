"use client";

import { useEffect, useRef, useState } from "react";

// Reusable SVG component for a realistic Santa hat
// Props: position and size as percentages of the portrait container
const SantaHatSVG = ({
  // Horizontal position: 0 = left, 0.5 = center, 1 = right
  xPercent = 0.5,
  // Vertical position: 0 = top, 1 = bottom
  yPercent = 0.1, // 10% from top = head/hair area with ~5px spacing
  // Size: percentage of portrait width
  hatSizePercent = 22,
  // Rotation in degrees
  tiltDegrees = 0,
}: {
  xPercent: number;
  yPercent: number;
  hatSizePercent: number;
  tiltDegrees?: number;
}) => {
  const [isMounted, setIsMounted] = useState(false);
  const hatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      setIsMounted(false);
    };
  }, []);

  if (!isMounted) return null;

  // Compute translated/rotated position
  const tiltRad = (tiltDegrees * Math.PI) / 180;
  const hatWidth = `${22}vw`; // fixed size proportion

  return (
    <div
      ref={hatRef}
      style={{
        position: "absolute",
        width: "22vw",
        top: "auto",
        bottom: "auto",
        transform: `translate(${calculateX(xPercent)}vw) translateY(${calculateY(yPercent)}vw) rotate(${tiltRad}rad)`,
        pointerEvents: "none",
        zIndex: "10",
      }}
      aria-hidden="true"
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        style={{ display: "block" }}
      >
        {/* Red hat base - curved shape with deep red gradient colors */}
        <path
          fill="rgb(167, 29, 26)"
          d="M 50 5
             C 20 0, -10 15, 50 35
             C 80 15, 110 0, 50 5 Z"
        />
        {/* White fur brim - thick and fluffy */}
        <path
          fill="rgb(245, 245, 245)"
          d="M 0 55
             C 15 55, 30 52, 50 48
             C 70 52, 85 55, 100 55 Z"
        />
        {/* Red hat band */}
        <path
          fill="rgb(196, 48, 41)"
          d="M 15 50
             C 20 55, 30 55, 35 50
             C 40 45, 45 40, 45 35 Z"
        />
        {/* White pom-pom at the tip */}
        <g>
          <circle cx="50" cy="3" r="4" fill="white" />
          <circle cx="50" r="3" fill="#e0e0e0" />
        </g>
        {/* Subtle inner highlight */}
        <path
          fill="rgb(255, 255, 255)"
          fillOpacity="0.15"
          d="M 20 20 L 50 5 L 80 20 Z"
        />
      </svg>
    </div>
  );
};

export default SantaHatSVG;

// Helper calculations for positioning
const calculateX = (xPercent: number): number => {
  // Center the hat based on percentage (hat is 22% wide)
  const offset = 11; // half of 22
  return xPercent * 100 - offset;
};

const calculateY = (yPercent: number): number => {
  return yPercent * 100;
};