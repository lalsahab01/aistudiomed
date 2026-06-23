/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
// @ts-ignore
import medikueLogoImg from "../assets/images/medikue_logo_1782240856468.jpg";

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
    sm: { iconWidth: 32, iconHeight: 32, textClass: "text-base" },
    md: { iconWidth: 46, iconHeight: 46, textClass: "text-lg" },
    lg: { iconWidth: 76, iconHeight: 76, textClass: "text-2xl" },
    xl: { iconWidth: 108, iconHeight: 108, textClass: "text-3xl" },
  }[size];

  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      {/* Brand logo image exactly matching user's request */}
      <img
        src={medikueLogoImg}
        alt="Medikue+"
        width={dims.iconWidth}
        height={dims.iconHeight}
        className="object-contain rounded-xl hover:scale-105 transition-transform duration-200"
        referrerPolicy="no-referrer"
      />

      {/* Modern High-Contrast Typography */}
      {showText && (
        <div className={`flex font-sans leading-none tracking-tight font-extrabold select-none ${dims.textClass}`}>
          <span className="text-[#0c4739]" style={{ marginRight: "0.5px" }}>
            Medi
          </span>
          <span className="text-[#24a872]">kue</span>
          <span className="text-emerald-500 font-normal ml-0.5">+</span>
        </div>
      )}
    </div>
  );
}
