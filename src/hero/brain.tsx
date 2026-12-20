"use client";

import { useEffect, useRef } from "react";

import { bodyPath, GLOW, MARK, markPath, RIMS, STOPS } from "./logo-shape";
import { mix, MODULES } from "./modules";
import { animate } from "./motion";
import { CENTER, RADIUS, REST, SIZE } from "./scene";
import { dropPath, threadPath } from "./thread";

/**
 * Le second cerveau : on lui dit une phrase, il l'avale et l'envoie au bon module par le fil.
 * Le rendu React est l'image de départ ; `motion.ts` redessine ensuite les éléments `data-*`.
 * Décoratif : on peut tirer les gouttes, ou en toucher une pour voir son exemple.
 */
export function Brain({ className = "" }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => (ref.current ? animate(ref.current) : undefined), []);

  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className={`block aspect-square overflow-visible select-none ${className}`}
    >
      <defs>
        <radialGradient
          id="logo"
          gradientUnits="userSpaceOnUse"
          cx={GLOW.cx * RADIUS}
          cy={GLOW.cy * RADIUS}
          r={GLOW.r * RADIUS}
        >
          {STOPS.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </radialGradient>
        <linearGradient id="sheen" x1="0.2" y1="0.1" x2="0.6" y2="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {MODULES.map((m, i) => (
          <linearGradient key={m.name} id={`bubble-${i}`} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0" stopColor={mix(m.color, "#ffffff", 0.65)} />
            <stop offset="0.5" stopColor={m.color} />
            <stop offset="1" stopColor={mix(m.color, "#000000", 0.45)} />
          </linearGradient>
        ))}
        {MODULES.map((m, i) => (
          <linearGradient
            key={m.name}
            id={`thread-${i}`}
            data-flow
            gradientUnits="userSpaceOnUse"
            x1={CENTER.x}
            y1={CENTER.y}
            x2={m.x}
            y2={m.y}
          >
            <stop offset="0" stopColor={REST} />
            <stop offset="0" stopColor={REST} />
          </linearGradient>
        ))}
        <path id="logo-body" data-body d={bodyPath(0, 1, RADIUS)} />
      </defs>

      <g className="scene-parts" data-parts>
        {MODULES.map((m, i) => (
          <path
            key={m.name}
            data-thread
            d={threadPath(CENTER, m, RADIUS, m.size / 2, m.bend, null)}
            fill={`url(#thread-${i})`}
          />
        ))}
        {MODULES.map((m, i) => (
          <g key={m.name}>
            <text
              data-label
              x={m.x}
              y={m.y + m.size / 2 + 28}
              textAnchor="middle"
              fontSize="22"
              fontWeight="600"
              fill={m.color}
              opacity="0"
              className="font-display"
            >
              {m.name}
            </text>
            <g
              data-bubble={i}
              transform={`translate(${m.x} ${m.y})`}
              className="cursor-grab active:cursor-grabbing"
            >
              <g data-blob>
                <path d={dropPath(i * 1.7, m.size / 2)} fill={`url(#bubble-${i})`} />
                <path d={dropPath(i * 1.7, m.size / 2)} fill="url(#sheen)" />
              </g>
              <g
                transform={`scale(${(m.size * 0.44) / 24}) translate(-12 -12)`}
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={m.icon} stroke="#000" strokeOpacity="0.25" transform="translate(.6 .6)" />
                <path d={m.icon} stroke="#fff" strokeOpacity="0.95" />
              </g>
            </g>
          </g>
        ))}
        <g data-pill opacity="0">
          <rect height="60" rx="30" />
          <text textAnchor="middle" dy="9" fontSize="26" fontWeight="500" fill="#0a0a0a" />
        </g>
      </g>

      <g data-logo transform={`translate(${CENTER.x} ${CENTER.y})`}>
        <use href="#logo-body" fill="url(#logo)" />
        {RIMS.map((rim) => {
          const scale = 1 - rim.width / 2;
          return (
            <use
              key={rim.width}
              href="#logo-body"
              fill="none"
              stroke={rim.color}
              strokeOpacity={rim.opacity}
              strokeWidth={Math.round(((rim.width * RADIUS) / scale) * 100) / 100}
              transform={`scale(${scale})`}
            />
          );
        })}
        <path data-mark d={markPath(0, RADIUS)} fill={MARK} />
      </g>
    </svg>
  );
}
