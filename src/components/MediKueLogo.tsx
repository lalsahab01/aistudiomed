/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

interface MediKueLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
}

export default function MediKueLogo({
  className = "",
  size = "md",
  showText = true,
}: MediKueLogoProps) {
  // Compute dimensions based on size presets
  const dims = {
    sm: { iconWidth: 28, iconHeight: 28, textClass: "text-base" },
    md: { iconWidth: 40, iconHeight: 40, textClass: "text-lg" },
    lg: { iconWidth: 64, iconHeight: 64, textClass: "text-2xl" },
    xl: { iconWidth: 96, iconHeight: 96, textClass: "text-3xl" },
  }[size];

  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      {/* Dynamic Handshake Arrow-Circle MediKue SVG Icon */}
      <svg
        width={dims.iconWidth}
        height={dims.iconHeight}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="transition-transform duration-350 hover:rotate-3"
      >
        <defs>
          <linearGradient id="circleGreenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f4c3a" />
            <stop offset="50%" stopColor="#1b855a" />
            <stop offset="100%" stopColor="#24a872" />
          </linearGradient>
          <linearGradient id="accentArrowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#24a872" />
            <stop offset="100%" stopColor="#4ade80" />
          </linearGradient>
          <linearGradient id="handshakeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0a3528" />
            <stop offset="100%" stopColor="#24a872" />
          </linearGradient>
        </defs>

        {/* Outer Circular Flow with Arrow pointing up-right */}
        {/* Main circular band */}
        <path
          d="M 50 15 
             C 72 15, 85 30, 85 50 
             C 85 71, 67 85, 50 85 
             C 31 85, 15 69, 15 50 
             C 15 35, 25 24, 38 18"
          stroke="url(#circleGreenGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />

        {/* Swooping Arrow Head going up-right */}
        <path
          d="M 50 22 L 62 8 L 60 26 Z"
          fill="url(#accentArrowGrad)"
          stroke="url(#accentArrowGrad)"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* The Plus Medical Symbol helper inside circle (Top-Right) */}
        <g transform="translate(62, 36)">
          <rect x="-3" y="-10" width="6" height="20" rx="3" fill="#24a872" />
          <rect x="-10" y="-3" width="20" height="6" rx="3" fill="#24a872" />
        </g>

        {/* Central Stylized "K" representation embedded with a bottom handshake */}
        {/* Left vertical pillar of K */}
        <path
          d="M 37 34 L 37 66"
          stroke="#0f4c3a"
          strokeWidth="7.5"
          strokeLinecap="round"
        />

        {/* Top diagonal leg of K */}
        <path
          d="M 38 50 C 45 46, 51 40, 58 35"
          stroke="#0f4c3a"
          strokeWidth="6.5"
          strokeLinecap="round"
        />

        {/* Bottom diagonal leg of K which merges into a Handshake loop */}
        <path
          d="M 38 50 C 43 51, 51 57, 57 66"
          stroke="url(#circleGreenGrad)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />

        {/* Embedded Shaking Hands at the bottom center of the circle */}
        <g transform="translate(48, 62) scale(0.9)">
          {/* Hand hook 1 (from left) */}
          <path
            d="M -10 5 Q -4 10, 2 5"
            stroke="url(#handshakeGrad)"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Hand hook 2 (from right) */}
          <path
            d="M 10 5 Q 4 11, -2 6"
            stroke="url(#circleGreenGrad)"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Linked finger clasp details */}
          <circle cx="-1" cy="5.5" r="2" fill="#24a872" />
          <circle cx="2" cy="7" r="1.8" fill="#1b855a" />
        </g>
      </svg>

      {/* Modern High-Contrast Typography */}
      {showText && (
        <div className="flex font-sans leading-none tracking-tight font-extrabold select-none">
          <span className="text-[#0f4c3a]" style={{ marginRight: "0.5px" }}>
            Medi
          </span>
          <span className="text-[#24a872]">Kue</span>
          <span className="text-emerald-500 font-normal ml-0.5">+</span>
        </div>
      )}
    </div>
  );
}
