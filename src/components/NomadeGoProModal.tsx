import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Compass,
  ExternalLink,
  Home,
  Instagram,
  Lock,
  MapPin,
  Shield,
  Sparkles,
  Utensils,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import { DiaryDestination } from '../types';
import { ROAD_CONDITION_META } from '../utils/diaryDefaults';
import { FisheyePhotoCanvas } from './FisheyePhotoCanvas';

interface NomadeGoProModalProps {
  open: boolean;
  destination: DiaryDestination | null;
  destinations: DiaryDestination[];
  accessMode?: 'public' | 'member';
  onClose: () => void;
  onSelectStop: (dest: DiaryDestination) => void;
  onSubscribeClick?: () => void;
  onMemberLoginClick?: () => void;
}

export const NomadeGoProModal: React.FC<NomadeGoProModalProps> = ({
  open,
  destination,
  destinations,
  accessMode = 'public',
  onClose,
  onSelectStop,
  onSubscribeClick,
  onMemberLoginClick,
}) => {
  const [fisheyeEnabled, setFisheyeEnabled] = useState(true);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const currentIndex = destination
    ? destinations.findIndex((s) => s.id === destination.id)
    : -1;
  const prevStop = currentIndex > 0 ? destinations[currentIndex - 1] : null;
  const nextStop =
    currentIndex >= 0 && currentIndex < destinations.length - 1
      ? destinations[currentIndex + 1]
      : null;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && prevStop) onSelectStop(prevStop);
      else if (e.key === 'ArrowRight' && nextStop) onSelectStop(nextStop);
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose, prevStop, nextStop, onSelectStop]);

  const roadMeta = destination ? ROAD_CONDITION_META[destination.roadCondition] : null;
  const hasTips = Boolean(
    destination &&
      (destination.tipsFood ||
        destination.tipsSafety ||
        destination.tipsBudget ||
        destination.tipsWeather)
  );
  const canViewFullTips = accessMode === 'member' || !destination?.lockedForPublic;

  return (
    <AnimatePresence>
      {open && destination && (
        <motion.div
          key="gopro-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`Visão GoPro — ${destination.title}`}
          className="fixed inset-0 z-[90] bg-[#102226]/78 p-3 sm:p-5 md:p-7 flex items-center justify-center overflow-y-auto"
        >
          <motion.div
            key="gopro-panel"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[92vh] rounded-[28px] bg-[#FBF5E6] border border-[#1F393D]/20 shadow-[0_32px_90px_rgba(6,22,28,0.52)] overflow-hidden flex flex-col"
          >
            {/* Top Navigation Bar */}
            <div className="px-4 sm:px-6 py-3 bg-[#1B201F] text-[#FAF8F3] flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-[#FAF8F3] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#E8B84B]" />
                Voltar ao mapa-múndi
              </button>

              <div className="flex items-center gap-2 text-[11px] font-semibold text-[#FBF5E6]/85">
                <button
                  type="button"
                  onClick={() => setFisheyeEnabled((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${
                    fisheyeEnabled
                      ? 'bg-[#E8B84B] text-[#1F393D] border-[#E8B84B]'
                      : 'bg-white/10 text-[#FBF5E6] border-white/20 hover:bg-white/20'
                  }`}
                >
                  {fisheyeEnabled ? 'Wide · 170° ativo' : 'Ver foto normal'}
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar experiência GoPro"
                className="p-1.5 rounded-xl bg-[#FBF5E6]/10 hover:bg-[#FBF5E6]/22 text-[#FBF5E6] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto flex-1">
              {/* === CLEAN WIDE-ANGLE GOPRO PHOTO VIEWPORT === */}
              <div className="p-3 sm:p-5 bg-[#16292D]">
                <div className="relative mx-auto rounded-2xl sm:rounded-[26px] overflow-hidden border border-white/15 bg-[#0D1A1D] shadow-[0_18px_40px_rgba(0,0,0,0.36)]">
                  <div
                    className="relative aspect-[16/9] sm:aspect-[2/1] w-full overflow-hidden"
                    onPointerMove={(e) => {
                      if (!fisheyeEnabled) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
                      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
                      setTilt({ x: nx, y: ny });
                    }}
                    onPointerLeave={() => setTilt({ x: 0, y: 0 })}
                  >
                    <FisheyePhotoCanvas
                      src={destination.coverImage}
                      alt={destination.title}
                      enabled={fisheyeEnabled}
                      panX={tilt.x}
                      panY={tilt.y}
                    />

                    {/* Subtle natural wide-angle edge vignette (keeps center crisp and colors faithful) */}
                    {fisheyeEnabled && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'radial-gradient(ellipse 88% 86% at 50% 50%, rgba(0,0,0,0) 62%, rgba(6,14,18,0.22) 88%, rgba(4,10,14,0.38) 100%)',
                        }}
                      />
                    )}

                    {/* Top-Left Road Sign KM Marker */}
                    <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#E8B84B] text-[#1F393D] border-2 border-[#1F393D] font-mono font-extrabold text-[11px] tabular-nums leading-none shadow-md">
                        KM {destination.kmMarker ?? 0}
                      </span>
                      {destination.isCurrentLocation && (
                        <span className="px-2 py-1 rounded-lg bg-[#D63B2F] text-white text-[10px] font-bold uppercase tracking-wide shadow-md">
                          Agora
                        </span>
                      )}
                    </div>

                    {/* Top-Right Discrete Wide-Angle Spec Badge */}
                    <div className="absolute top-3 right-3 sm:top-4 sm:right-4 px-2.5 py-1 rounded-lg bg-[#0D1A1D]/55 border border-white/18 text-[#FBF5E6]/95 text-[10px] font-mono tracking-wide backdrop-blur-xs pointer-events-none">
                      {fisheyeEnabled ? 'WIDE · 170°' : 'NORMAL · 1X'}
                    </div>

                    {/* Prev / Next Stop Controls inside GoPro View */}
                    {prevStop && (
                      <button
                        type="button"
                        onClick={() => onSelectStop(prevStop)}
                        aria-label={`Parada anterior: ${prevStop.city}`}
                        title={`Anterior: ${prevStop.city}`}
                        className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0D1A1D]/68 hover:bg-[#E8B84B] text-[#FBF5E6] hover:text-[#1F393D] border border-white/25 flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                    )}
                    {nextStop && (
                      <button
                        type="button"
                        onClick={() => onSelectStop(nextStop)}
                        aria-label={`Próxima parada: ${nextStop.city}`}
                        title={`Próxima: ${nextStop.city}`}
                        className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0D1A1D]/68 hover:bg-[#E8B84B] text-[#FBF5E6] hover:text-[#1F393D] border border-white/25 flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    )}

                    {/* Bottom Curved Title Overlay */}
                    <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-[#0A181C]/90 via-[#0A181C]/48 to-transparent flex flex-wrap items-end justify-between gap-2">
                      <div className="space-y-0.5 text-[#FBF5E6]">
                        <p className="text-[11px] font-semibold text-[#E8B84B] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {destination.city}
                          {destination.stateOrRegion ? `, ${destination.stateOrRegion}` : ''} ·{' '}
                          {destination.country}
                        </p>
                        <h2 className="text-xl sm:text-2xl md:text-3xl font-bold font-playfair leading-tight">
                          {destination.title}
                        </h2>
                      </div>
                      <div className="text-right text-[11px] text-[#FBF5E6]/85 font-mono">
                        <p>
                          Parada {currentIndex >= 0 ? currentIndex + 1 : 1}/{destinations.length}
                        </p>
                        <p className="text-[#FBF5E6]/65">{destination.visitedDateLabel}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compact Route Metadata Row */}
                <div className="mt-3 px-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#FBF5E6]/80">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5 text-[#4D9BBB]" />
                      {destination.routeGroup}
                    </span>
                    {roadMeta && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-[#FBF5E6]">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: roadMeta.color }}
                        />
                        Asfalto: {roadMeta.label}
                      </span>
                    )}
                    <span className="font-mono text-[#FBF5E6]/55">
                      {destination.lat.toFixed(2)}°, {destination.lng.toFixed(2)}°
                    </span>
                  </div>

                  {/* Direct Social Road Video Links */}
                  <div className="flex items-center gap-2">
                    {destination.youtubeUrl && (
                      <a
                        href={destination.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D63B2F] text-white font-bold hover:bg-[#b9291e] transition-colors"
                      >
                        <Youtube className="w-3.5 h-3.5" />
                        Ver no YouTube
                      </a>
                    )}
                    {destination.instagramUrl && (
                      <a
                        href={destination.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/12 text-[#FBF5E6] font-bold hover:bg-white/22 transition-colors"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                        Instagram
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* === STOP STORY, HIGHLIGHTS, TIPS & OPEN PARTNER LODGINGS === */}
              <div className="p-5 sm:p-6 space-y-6 text-[#2F3E3D]">
                {/* Story / Teaser */}
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#357F9E]">
                    Diário da parada
                  </p>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#2F3E3D] whitespace-pre-line">
                    {canViewFullTips ? destination.storyText || destination.publicTeaser : destination.publicTeaser}
                  </p>
                </div>

                {/* Highlights */}
                {destination.highlights?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1F393D] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#E8B84B]" />
                      Destaques do trecho
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {destination.highlights.map((hl) => (
                        <span
                          key={hl}
                          className="px-3 py-1 rounded-xl bg-white border border-[#1F393D]/14 text-xs font-semibold text-[#1F393D]"
                        >
                          {hl}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Exclusive Tips (Unlocked for Members, Clean CTA for Public) */}
                {hasTips && (
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1F393D]">
                      Dicas práticas da estrada
                    </p>
                    {canViewFullTips ? (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {destination.tipsFood && (
                          <div className="p-3.5 rounded-2xl bg-white border border-[#1F393D]/12 space-y-1">
                            <p className="text-xs font-bold text-[#1F393D] flex items-center gap-1.5">
                              <Utensils className="w-3.5 h-3.5 text-[#E8B84B]" />
                              Alimentação
                            </p>
                            <p className="text-xs leading-relaxed text-[#2F3E3D]/85">
                              {destination.tipsFood}
                            </p>
                          </div>
                        )}
                        {destination.tipsSafety && (
                          <div className="p-3.5 rounded-2xl bg-white border border-[#1F393D]/12 space-y-1">
                            <p className="text-xs font-bold text-[#1F393D] flex items-center gap-1.5">
                              <Shield className="w-3.5 h-3.5 text-[#357F9E]" />
                              Segurança &amp; Estrada
                            </p>
                            <p className="text-xs leading-relaxed text-[#2F3E3D]/85">
                              {destination.tipsSafety}
                            </p>
                          </div>
                        )}
                        {destination.tipsBudget && (
                          <div className="p-3.5 rounded-2xl bg-white border border-[#1F393D]/12 space-y-1">
                            <p className="text-xs font-bold text-[#1F393D] flex items-center gap-1.5">
                              <Wallet className="w-3.5 h-3.5 text-[#2E7D54]" />
                              Custos &amp; Economia
                            </p>
                            <p className="text-xs leading-relaxed text-[#2F3E3D]/85">
                              {destination.tipsBudget}
                            </p>
                          </div>
                        )}
                        {destination.tipsWeather && (
                          <div className="p-3.5 rounded-2xl bg-white border border-[#1F393D]/12 space-y-1">
                            <p className="text-xs font-bold text-[#1F393D] flex items-center gap-1.5">
                              <CloudSun className="w-3.5 h-3.5 text-[#4D9BBB]" />
                              Clima &amp; Vento
                            </p>
                            <p className="text-xs leading-relaxed text-[#2F3E3D]/85">
                              {destination.tipsWeather}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl p-4 bg-[#1F393D]/6 border border-[#1F393D]/15 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <Lock className="w-4 h-4 text-[#357F9E] mt-0.5 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-[#1F393D]">
                              Dicas completas e relato real disponíveis no Diário dos Assinantes
                            </p>
                            <p className="text-[11px] text-[#2F3E3D]/75">
                              Inclui alimentação, segurança no trecho, custos diários, clima e sala direta com o Rogi.
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {onMemberLoginClick && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onMemberLoginClick();
                              }}
                              className="px-3 py-1.5 rounded-xl border border-[#1F393D]/25 text-[#1F393D] text-xs font-bold hover:bg-[#1F393D]/8 transition-colors cursor-pointer"
                            >
                              Já sou assinante
                            </button>
                          )}
                          {onSubscribeClick && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSubscribeClick();
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-[#357F9E] text-white text-xs font-bold hover:bg-[#2c6c87] transition-colors cursor-pointer"
                            >
                              Assinar o Diário
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Open Partner Lodgings */}
                {destination.lodgings?.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1F393D] flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-[#357F9E]" />
                      Hospedagens &amp; pontos parceiros ({destination.lodgings.length})
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {destination.lodgings.map((lodge) => (
                        <div
                          key={lodge.id}
                          className="rounded-2xl overflow-hidden bg-white border border-[#1F393D]/14 flex flex-col"
                        >
                          {lodge.image && (
                            <div className="relative h-28 w-full overflow-hidden bg-[#1F393D]/10">
                              <img
                                src={lodge.image}
                                alt={lodge.name}
                                className="w-full h-full object-cover"
                              />
                              {lodge.stayedHere && (
                                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#E8B84B] text-[#1F393D] text-[10px] font-bold shadow-sm">
                                  Ficamos aqui!
                                </span>
                              )}
                            </div>
                          )}
                          <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                            <div>
                              <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#357F9E]">
                                {lodge.type}
                                {lodge.priceRange ? ` · ${lodge.priceRange}` : ''}
                              </p>
                              <h4 className="text-sm font-bold text-[#1F393D]">{lodge.name}</h4>
                              <p className="text-xs text-[#2F3E3D]/78 line-clamp-2 mt-0.5">
                                {lodge.shortDescription}
                              </p>
                            </div>
                            <div className="pt-2 flex flex-wrap items-center gap-2">
                              {lodge.subscriberPerk && accessMode === 'member' && (
                                <span className="text-[10px] font-bold text-[#2E7D54] bg-[#2E7D54]/10 px-2 py-0.5 rounded-md">
                                  {lodge.subscriberPerk}
                                </span>
                              )}
                              {lodge.instagram && (
                                <a
                                  href={
                                    lodge.instagram.startsWith('http')
                                      ? lodge.instagram
                                      : `https://instagram.com/${lodge.instagram.replace('@', '')}`
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#357F9E] hover:underline ml-auto"
                                >
                                  Instagram
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bottom Return Action */}
                <div className="pt-3 border-t border-[#1F393D]/12 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {prevStop && (
                      <button
                        type="button"
                        onClick={() => onSelectStop(prevStop)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#1F393D]/18 bg-white text-[#1F393D] text-xs font-bold hover:bg-[#1F393D]/6 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        {prevStop.city}
                      </button>
                    )}
                    {nextStop && (
                      <button
                        type="button"
                        onClick={() => onSelectStop(nextStop)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#1F393D]/18 bg-white text-[#1F393D] text-xs font-bold hover:bg-[#1F393D]/6 transition-colors cursor-pointer"
                      >
                        {nextStop.city}
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors cursor-pointer shadow-xs"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#E8B84B]" />
                    Voltar ao mapa-múndi
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
