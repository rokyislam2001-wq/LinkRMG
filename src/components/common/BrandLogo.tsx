import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'dark' | 'light';
  showLink?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 'md',
  theme = 'dark',
  showLink = true,
}) => {
  const [processedSrc, setProcessedSrc] = useState<string>('');
  const processingRef = useRef(false);

  // Height definitions for responsive scaling
  const sizeClasses = {
    sm: 'h-8 sm:h-9',
    md: 'h-9 sm:h-10 md:h-11',
    lg: 'h-12 sm:h-14',
    xl: 'h-16 sm:h-20',
  };

  useEffect(() => {
    let isMounted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/linkrmg_logo.png';

    img.onload = () => {
      if (!isMounted) return;
      try {
        const canvas = document.createElement('canvas');
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setProcessedSrc('/linkrmg_logo.png');
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const splitX = Math.floor(w * 0.308);

        // Strip white background, eliminate yellow-green cast, and brighten cleanly
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const a = data[i + 3];
            if (a < 5) continue;

            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // 1. Detect pure white or near-white background
            if (r > 220 && g > 220 && b > 220) {
              const minC = Math.min(r, g, b);
              if (minC > 240) {
                data[i + 3] = 0;
              } else {
                const factor = (240 - minC) / 20;
                data[i + 3] = Math.round(a * factor);
              }
              continue;
            }

            if (theme === 'dark') {
              const isEmblem = x < splitX;
              const isBrightGreen = g > r + 25 && g > 110;

              if (isEmblem || isBrightGreen) {
                // Cool emerald-to-mint ramp (low red, higher blue -> zero yellow tint)
                const t = Math.max(0, Math.min(1, (g - 50) / 165));
                data[i] = Math.round(16 + t * 36);      // 16 -> 52
                data[i + 1] = Math.round(155 + t * 75); // 155 -> 230
                data[i + 2] = Math.round(105 + t * 58); // 105 -> 163
              } else {
                // "Link" & tagline -> pure crisp white
                data[i] = 255;
                data[i + 1] = 255;
                data[i + 2] = 255;
              }
            } else if (g > r + 20 && g > b + 15) {
              // Light theme: preserve deep forest "Link", replace yellow-green with cool emerald
              const t = Math.max(0, Math.min(1, (g - 50) / 165));
              data[i] = Math.round(6 + t * 22);       // 6 -> 28
              data[i + 1] = Math.round(68 + t * 135); // 68 -> 203
              data[i + 2] = Math.round(42 + t * 92);  // 42 -> 134
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        if (isMounted) {
          setProcessedSrc(canvas.toDataURL('image/png'));
        }
      } catch (err) {
        console.error('Logo background removal fallback:', err);
        if (isMounted) setProcessedSrc('/linkrmg_logo.png');
      }
    };

    img.onerror = () => {
      if (isMounted) setProcessedSrc('/linkrmg_logo.png');
    };

    return () => {
      isMounted = false;
    };
  }, [theme]);

  const isDark = theme === 'dark';

  const content = (
    <div
      className={`group/logo relative inline-flex items-center justify-center px-1 py-1 transition-all duration-300 ease-out hover:scale-[1.04] hover:-translate-y-0.5 active:scale-[0.98] ${className}`}
    >
      {/* Logo wrapper with diagonal shimmer sweep */}
      <div className="relative overflow-hidden rounded-xl">
        {/* Crisp Logo Image without light shadow or halo */}
        <img
          src={processedSrc || '/linkrmg_logo.png'}
          alt="LinkRMG - Bangladesh RMG Ecosystem"
          className={`${sizeClasses[size]} w-auto object-contain transition-all duration-300 ${
            processedSrc ? 'opacity-100' : 'opacity-0'
          } ${
            isDark
              ? 'brightness-110 contrast-105 group-hover/logo:brightness-125'
              : 'brightness-105 contrast-105 group-hover/logo:brightness-110'
          }`}
          loading="eager"
        />

        {/* Periodic + hover-boosted metallic sheen sweep */}
        <div
          className={`animate-logo-shimmer pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent ${
            isDark ? 'via-white/40' : 'via-white/65'
          } to-transparent group-hover/logo:opacity-100`}
          aria-hidden="true"
        />
      </div>

      {/* Subtle bottom accent bar expanding on hover */}
      <span
        className={`pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-0 group-hover/logo:w-3/4 rounded-full transition-all duration-300 ${
          isDark
            ? 'bg-gradient-to-r from-transparent via-emerald-300 to-transparent'
            : 'bg-gradient-to-r from-transparent via-emerald-500 to-transparent'
        }`}
        aria-hidden="true"
      />
    </div>
  );

  if (showLink) {
    return (
      <Link to="/" className="inline-flex items-center group focus:outline-none" aria-label="LinkRMG Home">
        {content}
      </Link>
    );
  }

  return content;
};

export default BrandLogo;
