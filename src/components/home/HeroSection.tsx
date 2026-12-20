import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, ShieldCheck, CheckCircle2, Factory as FactoryIcon, Sparkles, MapPin } from 'lucide-react';
import { useData } from '../../context/DataContext';

export const HeroSection: React.FC = () => {
  const navigate = useNavigate();
  const { factories } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [district, setDistrict] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const tickerRef = useRef<HTMLDivElement>(null);
  const scrollPosRef = useRef(0);
  const isPausedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startScroll: 0,
    pointerId: -1,
  });

  // Seamless right-to-left auto-scroll that pauses on hover/focus/drag
  useEffect(() => {
    const el = tickerRef.current;
    if (!el) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let frameId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 42;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isPausedRef.current && !dragRef.current.active) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          scrollPosRef.current += speedPxPerSec * dt;
          if (scrollPosRef.current >= halfWidth) {
            scrollPosRef.current -= halfWidth;
          }
          el.scrollLeft = scrollPosRef.current;
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const wrapScrollPos = (el: HTMLDivElement, rawPos: number) => {
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth <= 0) return 0;
    return ((rawPos % halfWidth) + halfWidth) % halfWidth;
  };

  const handleTickerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = tickerRef.current;
    if (!el) return;

    scrollPosRef.current = el.scrollLeft;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startScroll: el.scrollLeft,
      pointerId: e.pointerId,
    };
  };

  const handleTickerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const el = tickerRef.current;
    if (!drag.active || !el) return;

    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 4) {
      drag.moved = true;
      setIsDragging(true);
      try {
        el.setPointerCapture(drag.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    if (drag.moved) {
      const wrapped = wrapScrollPos(el, drag.startScroll - dx);
      scrollPosRef.current = wrapped;
      el.scrollLeft = wrapped;
    }
  };

  const endTickerDrag = () => {
    const drag = dragRef.current;
    const el = tickerRef.current;
    if (!drag.active) return;

    if (drag.moved) {
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }

    if (el && el.hasPointerCapture?.(drag.pointerId)) {
      try {
        el.releasePointerCapture(drag.pointerId);
      } catch {
        // Ignore release errors
      }
    }

    dragRef.current.active = false;
    dragRef.current.moved = false;
    setIsDragging(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery) params.append('q', searchQuery);
    if (district) params.append('district', district);
    navigate(`/factories?${params.toString()}`);
  };

  const trendingTags = [
    'Knitwear',
    'Denim Jeans',
    'Organic Cotton',
    'Puffer Jackets',
    'LEED Platinum',
    'Activewear',
    'Polo Shirts',
    'Sweaters & Cardigans',
    'Woven Trousers',
    'Kids Wear',
    'Home Textiles',
    'Sportswear',
    'Recycled Polyester',
    'Fleece Hoodies',
  ];

  const handleTagClick = (tag: string) => {
    if (suppressClickRef.current) return;
    navigate(`/factories?q=${encodeURIComponent(tag)}`);
  };

  const totalCapacity = factories.reduce((acc, f) => 
    acc + f.capabilities.reduce((sum, c) => sum + c.monthlyCapacity, 0), 0
  );

  const verifiedSnapshots = useMemo(
    () => factories.filter(f => f.verificationStatus === 'verified'),
    [factories]
  );

  const [snapshotIdx, setSnapshotIdx] = useState(0);
  const [snapshotPaused, setSnapshotPaused] = useState(false);

  // Auto-cycle Verified Facility Snapshot every 4.5s
  useEffect(() => {
    if (verifiedSnapshots.length <= 1 || snapshotPaused) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setSnapshotIdx(prev => (prev + 1) % verifiedSnapshots.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [verifiedSnapshots.length, snapshotPaused]);

  const activeIndex = verifiedSnapshots.length > 0 ? snapshotIdx % verifiedSnapshots.length : 0;
  const activeFactory = verifiedSnapshots[activeIndex];

  const formatCapacity = (cap: number) => {
    if (cap >= 1_000_000) return `${(cap / 1_000_000).toFixed(1)}M pcs`;
    if (cap >= 1_000) return `${Math.round(cap / 1_000)}k pcs`;
    return `${cap} pcs`;
  };

  const activeMachines = activeFactory
    ? activeFactory.machinery.reduce((sum, m) => sum + m.quantity, 0)
    : 0;
  const activeCapacity = activeFactory
    ? activeFactory.capabilities.reduce((sum, c) => sum + c.monthlyCapacity, 0)
    : 850_000;
  const primaryCert =
    activeFactory?.certifications.find(c => c.verificationStatus === 'verified')?.certificationType ||
    activeFactory?.certifications[0]?.certificationType ||
    'LEED Plat.';
  const shortCert = primaryCert
    .replace('OEKO-TEX Standard 100', 'OEKO-TEX')
    .replace('LEED Certified', 'LEED Cert.')
    .replace('SEDEX SMETA', 'SEDEX');
  const machineSummary =
    activeFactory && activeFactory.machinery.length > 0
      ? activeFactory.machinery
          .slice(0, 2)
          .map(m => `${m.quantity} ${m.brandModel || m.machineType}`)
          .join(', ')
      : 'Real machine counts (Juki lockstitch, Pegasus overlock)';
  const certSummary =
    activeFactory && activeFactory.certifications.length > 0
      ? `Audited credentials: ${activeFactory.certifications
          .slice(0, 3)
          .map(c => c.certificationType)
          .join(', ')}`
      : 'Audited environmental & social compliance credentials';

  return (
    <section className="relative bg-rmg-900 text-white overflow-hidden pt-6 pb-10 lg:pt-7 lg:pb-12 border-b border-rmg-800">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-rmg-800/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-lime-accent/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* Left Column: Headline, Copy, Sourcing Search */}
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rmg-800/80 border border-rmg-700 text-xs font-semibold text-lime-accent">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bangladesh RMG Sourcing & Supply Chain Ecosystem</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Discover Bangladesh's RMG Industry <span className="text-lime-accent">in One Place.</span>
            </h1>

            <p className="text-sm sm:text-base text-rmg-100/90 max-w-2xl leading-relaxed">
              Connect directly with verified garment manufacturers, international buyers, fabric mills, trims vendors, and RMG professionals across Gazipur, Narayanganj, Savar, and Chattogram.
            </p>

            {/* Sourcing Search Box */}
            <form onSubmit={handleSearch} className="bg-white rounded-2xl p-2.5 sm:p-3 shadow-2xl border border-white/20">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6 relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Product or process (e.g. Denim Jeans, Polo)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800"
                  />
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={district}
                    onChange={e => setDistrict(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-rmg-800 bg-white"
                  >
                    <option value="">All Districts</option>
                    <option value="Gazipur">Gazipur</option>
                    <option value="Narayanganj">Narayanganj</option>
                    <option value="Dhaka">Dhaka / DEPZ</option>
                    <option value="Chattogram">Chattogram</option>
                    <option value="Mymensingh">Mymensingh</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full h-full py-2.5 px-4 bg-rmg-800 hover:bg-rmg-700 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <span>Search</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Filter Tags - Auto-scroll Right-to-Left + Grab & Drag */}
            <div className="flex items-center gap-2.5 pt-1 text-xs">
              <span className="text-rmg-200 font-semibold shrink-0">Trending:</span>
              <div
                ref={tickerRef}
                onMouseEnter={() => {
                  isPausedRef.current = true;
                }}
                onMouseLeave={() => {
                  isPausedRef.current = false;
                }}
                onFocus={() => {
                  isPausedRef.current = true;
                }}
                onBlur={() => {
                  isPausedRef.current = false;
                }}
                onPointerDown={handleTickerPointerDown}
                onPointerMove={handleTickerPointerMove}
                onPointerUp={endTickerDrag}
                onPointerCancel={endTickerDrag}
                onScroll={() => {
                  if (!dragRef.current.active && tickerRef.current) {
                    scrollPosRef.current = tickerRef.current.scrollLeft;
                  }
                }}
                className={`no-scrollbar relative flex-1 min-w-0 overflow-x-auto select-none touch-none py-0.5 ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <div className="flex w-max items-center">
                  {[false, true].map(isDuplicate => (
                    <div
                      key={isDuplicate ? 'dup' : 'primary'}
                      aria-hidden={isDuplicate || undefined}
                      className="flex shrink-0 items-center gap-2 pr-2"
                    >
                      {trendingTags.map(tag => (
                        <button
                          key={`${isDuplicate ? 'dup' : 'primary'}-${tag}`}
                          type="button"
                          tabIndex={isDuplicate ? -1 : undefined}
                          onClick={() => handleTagClick(tag)}
                          className={`shrink-0 whitespace-nowrap px-3 py-1 rounded-full bg-rmg-800 hover:bg-rmg-700 hover:border-lime-accent/60 text-white border border-rmg-600 transition-colors ${
                            isDragging ? 'cursor-grabbing' : 'cursor-pointer'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => navigate('/factories')}
                className="px-6 py-3 bg-lime-accent text-rmg-950 font-extrabold rounded-xl text-sm hover:bg-lime-soft transition-all shadow-md flex items-center gap-2"
              >
                <span>Explore Factories</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigate('/factories/register')}
                className="px-6 py-3 bg-rmg-800/80 hover:bg-rmg-800 text-white font-semibold rounded-xl text-sm border border-rmg-700 transition-all flex items-center gap-2"
              >
                <FactoryIcon className="w-4 h-4 text-lime-accent" />
                <span>Factory Registration</span>
              </button>
            </div>
          </div>

          {/* Right Column: Hero Visual Card with Auto-Cycling Verified Factory Snapshot */}
          <div className="lg:col-span-5 relative">
            <div
              onMouseEnter={() => setSnapshotPaused(true)}
              onMouseLeave={() => setSnapshotPaused(false)}
              onFocusCapture={() => setSnapshotPaused(true)}
              onBlurCapture={() => setSnapshotPaused(false)}
              className="bg-white rounded-3xl p-4 sm:p-5 shadow-2xl border border-white/10 text-gray-900 transform lg:rotate-1 hover:rotate-0 transition-transform duration-300"
            >
              <div key={activeFactory?.id ?? 'default-snapshot'} className="animate-snapshot-enter">
                {/* Card Header Photo */}
                <div
                  onClick={() => activeFactory && navigate(`/factories/${activeFactory.slug}`)}
                  className={`relative h-40 rounded-2xl overflow-hidden bg-gray-900 mb-3.5 ${
                    activeFactory ? 'cursor-pointer group/snap' : ''
                  }`}
                >
                  <img
                    src={
                      activeFactory?.coverImage ||
                      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80'
                    }
                    alt={activeFactory?.name || 'Garment sewing line'}
                    onError={e => {
                      e.currentTarget.src =
                        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80';
                    }}
                    className="w-full h-full object-cover opacity-90 group-hover/snap:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                  {verifiedSnapshots.length > 1 && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-[11px] font-bold text-white border border-white/15">
                      {activeIndex + 1} / {verifiedSnapshots.length}
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-lime-accent mb-0.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Verified Facility Snapshot</span>
                    </div>
                    <h3 className="font-extrabold text-base leading-snug line-clamp-1 group-hover/snap:text-lime-accent transition-colors">
                      {activeFactory?.name || 'Konabari Knitwear Manufacturing Hub'}
                    </h3>
                    {activeFactory && (
                      <div className="flex items-center gap-1 text-[11px] text-gray-200 mt-0.5">
                        <MapPin className="w-3 h-3 text-lime-accent shrink-0" />
                        <span className="truncate">
                          {activeFactory.industrialArea
                            ? `${activeFactory.industrialArea}, ${activeFactory.district}`
                            : activeFactory.district}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Data Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 text-center mb-3.5">
                  <div className="bg-surface-muted p-2 rounded-xl border border-gray-100">
                    <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                      {activeMachines > 0 ? 'Machines' : 'Lines'}
                    </span>
                    <strong className="text-gray-900 text-sm font-extrabold">
                      {activeMachines > 0 ? `${activeMachines.toLocaleString()} Units` : '24 Lines'}
                    </strong>
                  </div>
                  <div className="bg-surface-muted p-2 rounded-xl border border-gray-100">
                    <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider">Mo. Capacity</span>
                    <strong className="text-gray-900 text-sm font-extrabold">{formatCapacity(activeCapacity)}</strong>
                  </div>
                  <div className="bg-surface-muted p-2 rounded-xl border border-gray-100">
                    <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider">Audit</span>
                    <strong className="text-emerald-700 text-sm font-extrabold truncate block">{shortCert}</strong>
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-1.5 text-xs text-gray-600 border-t border-gray-100 pt-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="line-clamp-1">{machineSummary}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="line-clamp-1">{certSummary}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="line-clamp-1">
                      {activeFactory
                        ? `${activeFactory.complianceScore}% Compliance Score • ${activeFactory.totalWorkers.toLocaleString()} Workers`
                        : 'Direct contact with owners & senior merchandisers'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Floating Note + Snapshot Indicator Dots */}
              <div className="mt-3 p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
                {verifiedSnapshots.length > 1 ? (
                  <>
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Verified facility snapshots">
                      {verifiedSnapshots.map((fac, idx) => (
                        <button
                          key={fac.id}
                          type="button"
                          role="tab"
                          onClick={() => setSnapshotIdx(idx)}
                          aria-label={`Show ${fac.name}`}
                          aria-selected={idx === activeIndex}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            idx === activeIndex
                              ? 'w-5 bg-emerald-700'
                              : 'w-2 bg-emerald-300 hover:bg-emerald-500'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => activeFactory && navigate(`/factories/${activeFactory.slug}`)}
                      className="font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 shrink-0"
                    >
                      <span>View Facility</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-semibold">Better sourcing starts with verified facts.</div>
                    <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded text-emerald-800 font-bold">100% Sourced</span>
                  </>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
