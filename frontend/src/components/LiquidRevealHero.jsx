import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Coins, Sparkles } from 'lucide-react';

const BRUSH_RADIUS_CSS = 132; // Within 120-145 CSS px target
const INTERPOLATION_STEP_RATIO = 0.3; // ~30% of brush radius
const TRAIL_ACTIVE_MS = 2600; // Stop RAF loop after trail fully decays

function drawObjectCover(ctx, img, canvasW, canvasH) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = canvasW / canvasH;
  let drawW;
  let drawH;
  let offsetX;
  let offsetY;

  if (canvasRatio > imgRatio) {
    drawW = canvasW;
    drawH = canvasW / imgRatio;
    offsetX = 0;
    offsetY = (canvasH - drawH) / 2;
  } else {
    drawH = canvasH;
    drawW = canvasH * imgRatio;
    offsetX = (canvasW - drawW) / 2;
    offsetY = 0;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export function LiquidRevealHero({
  selectedMember,
  totalOffersCount,
  healthStatus,
  onNavigate,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const maskCanvasRef = useRef(null);
  const revealImgRef = useRef(null);
  const rafRef = useRef(null);
  const lastPointRef = useRef(null);
  const pendingPointsRef = useRef([]);
  const lastActivityRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });

  const [revealReady, setRevealReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Load reveal image & set up ResizeObserver
  useEffect(() => {
    if (reducedMotion) return undefined;

    let cancelled = false;
    const img = new Image();
    img.src = '/images/hero-reveal.jpg';
    img.onload = () => {
      if (!cancelled) {
        revealImgRef.current = img;
        setRevealReady(true);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setRevealReady(false);
      }
    };

    const maskCanvas = document.createElement('canvas');
    maskCanvasRef.current = maskCanvas;

    const updateCanvasSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));

      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      maskCanvas.width = canvas.width;
      maskCanvas.height = canvas.height;
    };

    updateCanvasSize();
    const ro = new ResizeObserver(updateCanvasSize);
    if (containerRef.current) {
      ro.observe(containerRef.current);
    }

    return () => {
      cancelled = true;
      ro.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      revealImgRef.current = null;
      maskCanvasRef.current = null;
    };
  }, [reducedMotion]);

  const paintBrushStamp = (maskCtx, xCss, yCss, dpr, timeSec) => {
    const r = BRUSH_RADIUS_CSS * dpr;
    const cx = xCss * dpr;
    const cy = yCss * dpr;

    // Subtle organic boundary wobble using layered soft radial stamps
    const wobbleX = Math.sin(timeSec * 3.1 + xCss * 0.02) * r * 0.07;
    const wobbleY = Math.cos(timeSec * 2.7 + yCss * 0.02) * r * 0.07;

    const grad = maskCtx.createRadialGradient(
      cx + wobbleX,
      cy + wobbleY,
      r * 0.14,
      cx,
      cy,
      r
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    maskCtx.fillStyle = grad;
    maskCtx.beginPath();
    maskCtx.arc(cx, cy, r, 0, Math.PI * 2);
    maskCtx.fill();
  };

  const startLoopIfNeeded = () => {
    if (rafRef.current || reducedMotion || !revealReady) return;
    lastFrameTimeRef.current = performance.now();

    const tick = (now) => {
      const canvas = canvasRef.current;
      const maskCanvas = maskCanvasRef.current;
      const revealImg = revealImgRef.current;
      if (!canvas || !maskCanvas || !revealImg) {
        rafRef.current = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      const ctx = canvas.getContext('2d');
      const maskCtx = maskCanvas.getContext('2d');
      if (!ctx || !maskCtx) {
        rafRef.current = null;
        return;
      }

      const { dpr } = sizeRef.current;

      // 1. Gradually decay existing trail
      const decayAlpha = Math.min(0.18, dt * 1.9);
      maskCtx.save();
      maskCtx.globalCompositeOperation = 'destination-out';
      maskCtx.fillStyle = `rgba(0, 0, 0, ${decayAlpha})`;
      maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
      maskCtx.restore();

      // 2. Stamp queued pointer points onto mask
      const points = pendingPointsRef.current;
      if (points.length > 0) {
        maskCtx.save();
        maskCtx.globalCompositeOperation = 'source-over';
        const timeSec = now * 0.001;
        for (let i = 0; i < points.length; i += 1) {
          paintBrushStamp(maskCtx, points[i].x, points[i].y, dpr, timeSec);
        }
        maskCtx.restore();
        pendingPointsRef.current = [];
      }

      // 3. Composite reveal photograph masked by maskCanvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      drawObjectCover(ctx, revealImg, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(maskCanvas, 0, 0);
      ctx.restore();

      // Stop RAF loop once trail has decayed to save resources
      if (now - lastActivityRef.current < TRAIL_ACTIVE_MS) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const enqueuePointer = (clientX, clientY) => {
    if (reducedMotion || !revealReady || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const prev = lastPointRef.current;
    const step = BRUSH_RADIUS_CSS * INTERPOLATION_STEP_RATIO;

    if (prev) {
      const dx = x - prev.x;
      const dy = y - prev.y;
      const dist = Math.hypot(dx, dy);
      const count = Math.max(1, Math.ceil(dist / step));
      for (let i = 1; i <= count; i += 1) {
        const t = i / count;
        pendingPointsRef.current.push({
          x: prev.x + dx * t,
          y: prev.y + dy * t,
        });
      }
    } else {
      pendingPointsRef.current.push({ x, y });
    }

    lastPointRef.current = { x, y };
    lastActivityRef.current = performance.now();
    startLoopIfNeeded();
  };

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch' && e.buttons === 0) return;
    enqueuePointer(e.clientX, e.clientY);
  };

  const handlePointerDown = (e) => {
    lastPointRef.current = null;
    enqueuePointer(e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    lastPointRef.current = null;
  };

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerLeave}
      className="hs-surface-elevated relative overflow-hidden rounded-3xl border border-[var(--line)] bg-[#111820] text-white ring-1 ring-inset ring-white/10"
    >
      {/* Layer 1: Base Photograph (eagerly loaded for LCP) */}
      <img
        src="/images/hero-base.jpg"
        alt="Close-up of hands sketching architectural wireframes on warm paper at a studio desk"
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center"
      />

      {/* Layer 2: Interactive 2D Canvas Liquid Reveal */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      {/* Layer 3: Editorial Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/90 via-[#0a0a0a]/65 to-[#0a0a0a]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/75 via-transparent to-transparent"
      />

      {/* Layer 4: Accessible HTML Editorial Content */}
      <div className="relative z-10 flex min-h-[380px] flex-col justify-between gap-8 p-6 sm:min-h-[430px] sm:p-9 lg:min-h-[470px] lg:p-11">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-xs">
            <Sparkles className="h-3 w-3 text-[var(--accent-from)]" />
            <span>HunarSetu • हुनर से हुनर तक।</span>
          </p>

          {!reducedMotion && (
            <span className="hidden items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-white/80 backdrop-blur-xs md:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent-from)]" />
              Move to Discover
            </span>
          )}
        </div>

        <div className="max-w-xl space-y-4">
          <h1 className="text-3xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            Discover your next skill.
          </h1>
          <p className="text-sm leading-relaxed text-white/80 sm:text-base">
            <strong className="font-semibold text-white">Your Skills. Someone&apos;s Future.</strong>{' '}
            Book peer-taught sessions with time credits, or share your expertise to earn credits in
            return.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#discover-skills"
              className="hs-btn-3d inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#111820] hover:bg-[var(--accent-from)] hover:text-[#111820] focus:outline-none focus:ring-2 focus:ring-[var(--accent-from)]"
            >
              <span>Explore Skills</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('mentor-desk')}
                className="hs-btn-3d inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#111820]/55 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-xs hover:border-white/50 hover:bg-[#19242D]/80 focus:outline-none focus:ring-2 focus:ring-white/40"
              >
                <span>Teach a Skill</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Metadata & Active Balance Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4 text-xs text-white/80">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Coins className="h-4 w-4 text-[var(--accent-from)]" />
              {selectedMember
                ? `${selectedMember.balance} Credits (${selectedMember.name})`
                : 'Loading balance...'}
            </span>
            <span>
              <strong className="text-white">{totalOffersCount || 14}</strong> Live Offers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  healthStatus === 'ok' ? 'bg-emerald-400' : 'bg-[var(--accent-from)]'
                }`}
              />
              {healthStatus === 'ok' ? 'API Healthy' : 'Connecting...'}
            </span>
          </div>

          <span className="font-mono text-[11px] text-white/65">Roll No. 2601040001</span>
        </div>
      </div>
    </section>
  );
}
