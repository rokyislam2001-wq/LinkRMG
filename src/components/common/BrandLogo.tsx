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

        // Strip white background and adjust for theme
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // 1. Detect pure white or near-white background
          if (r > 220 && g > 220 && b > 220) {
            const minC = Math.min(r, g, b);
            if (minC > 240) {
              data[i + 3] = 0; // Pure transparent
            } else {
              // Smooth anti-aliased edge feathering
              const factor = (240 - minC) / 20;
              data[i + 3] = Math.round(data[i + 3] * factor);
            }
          } 
          // 2. In dark theme: optimize dark text for deep backgrounds
          else if (theme === 'dark') {
            // Is it bright/vibrant green? (Gear, Leaf, RMG text)
            const isVibrantGreen = (g > r + 30 && g > b + 30) || (g > 140 && g > r);
            if (!isVibrantGreen) {
              // It's the dark green "Link" text or dark tagline text
              const luminance = (r * 0.299 + g * 0.587 + b * 0.114);
              if (luminance < 130) {
                // Convert dark green text to luminous crisp white/silver for dark header
                data[i] = 245;
                data[i + 1] = 250;
                data[i + 2] = 248;
              }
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

  const content = (
    <div
      className={`relative inline-flex items-center justify-center p-1 rounded-2xl transition-all duration-300 group-hover:scale-[1.03] ${className}`}
    >
      {/* Subtle ambient luxury emerald/lime backlight glow on hover */}
      <div 
        className="absolute -inset-1.5 rounded-2xl bg-gradient-to-r from-emerald-500/0 via-lime-accent/15 to-emerald-500/0 opacity-0 group-hover:opacity-100 blur-md transition-opacity duration-500 pointer-events-none" 
        aria-hidden="true"
      />

      {/* Transparent Logo Image with dynamic drop-shadow for depth */}
      <img
        src={processedSrc || '/linkrmg_logo.png'}
        alt="LinkRMG - Bangladesh RMG Ecosystem"
        className={`${sizeClasses[size]} w-auto object-contain transition-all duration-300 ${
          theme === 'dark'
            ? 'filter drop-shadow-[0_2px_8px_rgba(16,185,129,0.25)] group-hover:drop-shadow-[0_0_14px_rgba(201,239,117,0.5)]'
            : 'filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.08)] group-hover:drop-shadow-[0_4px_12px_rgba(16,185,129,0.2)]'
        }`}
        loading="eager"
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
