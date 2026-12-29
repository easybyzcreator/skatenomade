import React, { useEffect, useRef, useState } from 'react';

interface FisheyePhotoCanvasProps {
  src: string;
  alt: string;
  enabled: boolean;
  /** Subtle pointer tilt shift [-1..1] for gentle wide-angle camera feel */
  panX?: number;
  panY?: number;
  className?: string;
}

/**
 * Renders a photograph with a clean, sharp GoPro-style wide-angle lens look:
 * - Zero chromatic aberration (no rainbow fringes or streaking)
 * - Zero radial blur or edge-pixel clamping
 * - Very subtle, strictly monotonic barrel curvature (k = 0.055) preserving faces,
 *   text, architecture, and true photographic colors.
 */
export const FisheyePhotoCanvas: React.FC<FisheyePhotoCanvasProps> = ({
  src,
  alt,
  enabled,
  panX = 0,
  panY = 0,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcRef = useRef<{ data: Uint8ClampedArray; sw: number; sh: number; url: string } | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string>('');
  const [fallback, setFallback] = useState<boolean>(false);

  // Load source image once per URL into a crisp high-res offscreen buffer
  useEffect(() => {
    let cancelled = false;
    setFallback(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const maxSide = 1440;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const sw = Math.max(64, Math.round((img.naturalWidth || 1200) * scale));
        const sh = Math.max(64, Math.round((img.naturalHeight || 675) * scale));

        const off = document.createElement('canvas');
        off.width = sw;
        off.height = sh;
        const octx = off.getContext('2d');
        if (!octx) {
          setFallback(true);
          return;
        }
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(img, 0, 0, sw, sh);
        const pixels = octx.getImageData(0, 0, sw, sh).data;
        srcRef.current = { data: pixels, sw, sh, url: src };
        setLoadedUrl(src);
      } catch {
        // CORS-tainted external image safely falls back to clean native <img>
        setFallback(true);
      }
    };
    img.onerror = () => {
      if (!cancelled) setFallback(true);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  // Apply gentle, clean wide-angle barrel curvature (strictly inside bounds, no CA, no blur)
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const buffer = srcRef.current;
    if (!canvas || !buffer || buffer.url !== src || fallback) return;

    const DW = Math.min(1280, Math.max(960, buffer.sw));
    const DH = Math.round(DW * 0.52);
    if (canvas.width !== DW || canvas.height !== DH) {
      canvas.width = DW;
      canvas.height = DH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const out = ctx.createImageData(DW, DH);
    const dst = out.data;
    const { data: sp, sw, sh } = buffer;

    // Cover-crop mapping keeping natural aspect ratio
    const dstAspect = DW / DH;
    const srcAspect = sw / sh;
    let cropW = sw;
    let cropH = sh;
    if (srcAspect > dstAspect) {
      cropW = sh * dstAspect;
    } else {
      cropH = sw / dstAspect;
    }

    // Reserve a tiny margin inside the image so gentle tilt never clamps edge pixels
    const tiltMarginX = (sw - cropW) * 0.5;
    const tiltMarginY = (sh - cropH) * 0.5;
    const baseOffX = tiltMarginX + panX * Math.min(tiltMarginX, sw * 0.015);
    const baseOffY = tiltMarginY + panY * Math.min(tiltMarginY, sh * 0.015);

    const halfW = DW * 0.5;
    const halfH = DH * 0.5;
    const invHalfW = 1 / halfW;
    const invHalfH = 1 / halfH;

    // Gentle wide-angle barrel curve (1 - k * r²):
    // Strictly monotonic everywhere (1 - 3*0.055*2 = 0.67 > 0) and guaranteed strictly inside [0..1]
    // so there is ZERO streaking, ZERO rainbow aberration, and crisp center faces/signs.
    const k = 0.055;
    const maxSw = sw - 1.001;
    const maxSh = sh - 1.001;

    for (let y = 0; y < DH; y++) {
      const ny = (y + 0.5 - halfH) * invHalfH;
      const ny2 = ny * ny;

      for (let x = 0; x < DW; x++) {
        const nx = (x + 0.5 - halfW) * invHalfW;
        const r2 = nx * nx + ny2;
        const scale = 1 - k * r2;

        const ux = nx * scale * 0.5 + 0.5;
        const uy = ny * scale * 0.5 + 0.5;

        let sx = baseOffX + ux * cropW;
        let sy = baseOffY + uy * cropH;
        if (sx < 0) sx = 0;
        else if (sx > maxSw) sx = maxSw;
        if (sy < 0) sy = 0;
        else if (sy > maxSh) sy = maxSh;

        const x0 = sx | 0;
        const y0 = sy | 0;
        const tx = sx - x0;
        const ty = sy - y0;
        const row0 = y0 * sw + x0;
        const i00 = row0 * 4;
        const i10 = i00 + 4;
        const i01 = i00 + sw * 4;
        const i11 = i01 + 4;

        const w00 = (1 - tx) * (1 - ty);
        const w10 = tx * (1 - ty);
        const w01 = (1 - tx) * ty;
        const w11 = tx * ty;

        // Faithful natural colors with zero chromatic offset
        const idx = (y * DW + x) * 4;
        dst[idx] = sp[i00] * w00 + sp[i10] * w10 + sp[i01] * w01 + sp[i11] * w11;
        dst[idx + 1] = sp[i00 + 1] * w00 + sp[i10 + 1] * w10 + sp[i01 + 1] * w01 + sp[i11 + 1] * w11;
        dst[idx + 2] = sp[i00 + 2] * w00 + sp[i10 + 2] * w10 + sp[i01 + 2] * w01 + sp[i11 + 2] * w11;
        dst[idx + 3] = 255;
      }
    }

    ctx.putImageData(out, 0, 0);
  }, [src, loadedUrl, enabled, panX, panY, fallback]);

  // Native sharp <img> when Wide curvature is toggled off, before load completes, or on CORS fallback
  if (!enabled || fallback || loadedUrl !== src) {
    return (
      <img
        src={src}
        alt={alt}
        className={`w-full h-full object-cover block ${className}`}
        style={{
          transform:
            enabled && fallback
              ? `scale(1.03) perspective(1100px) rotateX(${(-panY * 1.1).toFixed(2)}deg) rotateY(${(panX * 1.3).toFixed(2)}deg)`
              : 'none',
          transition: 'transform 220ms ease-out',
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={alt}
      className={`w-full h-full object-cover block ${className}`}
    />
  );
};
