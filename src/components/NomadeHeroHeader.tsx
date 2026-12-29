import React from 'react';
import { Lock } from 'lucide-react';
import { AppRoute } from '../types';
import { NOMADE_MEDIA } from '../utils/nomadeMedia';

interface NomadeHeroHeaderProps {
  onNavigate: (route: AppRoute) => void;
  activeRoute?: 'vitrine' | 'links';
}

export const NomadeHeroHeader: React.FC<NomadeHeroHeaderProps> = ({
  onNavigate,
  activeRoute = 'vitrine',
}) => {
  return (
    <section className="relative w-full min-h-[670px] sm:min-h-[700px] lg:min-h-[710px] flex flex-col justify-end lg:justify-center overflow-hidden bg-[#0E1A1D]">
      {/* Mobile/Tablet Rogi Photo framed in the upper zone above the copy */}
      <img
        src={NOMADE_MEDIA.rogiHero}
        alt="Rogi do Skate Nômade na estrada com seu longboard"
        className="lg:hidden absolute inset-x-0 top-0 h-[440px] sm:h-[490px] w-full object-cover object-[48%_16%] brightness-[1.06] pointer-events-none select-none"
      />

      {/* Desktop Uncropped Rogi Photo shifted right so he appears full head-to-toe clear of text */}
      <img
        src={NOMADE_MEDIA.rogiHero}
        alt="Rogi do Skate Nômade na estrada com seu longboard"
        style={{
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.45) 14%, rgba(0,0,0,0.96) 32%, black 100%)',
          maskImage:
            'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.45) 14%, rgba(0,0,0,0.96) 32%, black 100%)',
        }}
        className="hidden lg:block absolute top-0 right-[-7%] xl:right-[-4%] 2xl:right-0 h-full w-auto max-w-none pointer-events-none select-none"
      />

      {/* Mobile Vertical Fume below Rogi's face so text sits on clean dark base */}
      <div
        aria-hidden="true"
        className="lg:hidden absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,26,29,0.22) 0%, rgba(14,26,29,0.02) 20%, rgba(14,26,29,0.04) 40%, rgba(14,26,29,0.82) 56%, rgba(14,26,29,0.98) 66%, #0E1A1D 100%)',
        }}
      />

      {/* Desktop Smoky Left-Side Gradient Overlay */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(14,26,29,0.94) 0%, rgba(14,26,29,0.84) 30%, rgba(14,26,29,0.42) 52%, rgba(14,26,29,0.08) 76%, rgba(14,26,29,0.16) 100%)',
        }}
      />

      {/* Subtle Top Smoke behind Transparent Menu */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-28 sm:h-32 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,18,21,0.68) 0%, rgba(10,18,21,0.26) 60%, rgba(10,18,21,0) 100%)',
        }}
      />

      {/* Transparent White Top Menu overlaid directly on the photo + Yellow Dashed Line */}
      <header className="absolute inset-x-0 top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => {
              if (activeRoute === 'vitrine') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                onNavigate('vitrine');
              }
            }}
            className="flex items-center shrink-0 cursor-pointer"
            aria-label="Skate Nômade — início"
          >
            <img
              src={NOMADE_MEDIA.whiteLogo}
              alt="Skate Nômade"
              className="h-11 sm:h-12 w-auto object-contain brightness-0 invert drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
            />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
            <a
              href="#mapa-nomade"
              className="hover:text-[#F2C94C] transition-colors whitespace-nowrap shrink-0"
            >
              Mapa
            </a>
            {activeRoute === 'vitrine' ? (
              <a
                href="#hospedagens-abertas"
                className="hover:text-[#F2C94C] transition-colors whitespace-nowrap shrink-0"
              >
                Hospedagens
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                className="hover:text-[#F2C94C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hospedagens
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('site')}
              className="hover:text-[#F2C94C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Site Oficial
            </button>
            <button
              type="button"
              onClick={() => onNavigate('links')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeRoute === 'links' ? 'text-[#F2C94C]' : 'hover:text-[#F2C94C]'
              }`}
            >
              Links
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('clube')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/14 backdrop-blur-xs border border-white/45 text-white text-xs font-bold hover:bg-[#F2C94C] hover:text-[#1B201F] hover:border-[#F2C94C] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Lock className="w-3.5 h-3.5 text-[#F2C94C]" />
            Entrar no Diário
          </button>
        </div>

        <div className="sn-highway-divider bg-transparent opacity-95" aria-hidden="true" />
      </header>

      {/* Left-Aligned Hero Copy & CTAs (lowered on mobile so Rogi's face is unobstructed) */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-[310px] pb-20 sm:pt-[345px] sm:pb-24 lg:pt-32 lg:pb-36">
        <div className="max-w-md lg:max-w-[495px] space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="px-2.5 py-1 rounded-lg bg-[#E8B84B] text-[#1F393D] border-2 border-[#1F393D] font-mono text-[11px] font-extrabold tabular-nums shadow-sm">
              BR · UY · AR · CL
            </div>
            <span className="text-xs font-semibold text-[#8ECAE2] tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              {activeRoute === 'links' ? 'Links Oficiais · Skate Nômade' : 'Guia Aberto da Estrada'}
            </span>
          </div>

          <h1 className="text-[28px] sm:text-[38px] lg:text-[46px] font-bold text-[#FBF5E6] leading-[1.1] lg:leading-[1.08] font-playfair [text-wrap:balance] drop-shadow-[0_2px_10px_rgba(0,0,0,0.38)]">
            Acompanhe o Skate Nômade na estrada e viva cada trecho com a gente.
          </h1>

          <p className="text-[13px] sm:text-base text-[#FBF5E6]/90 leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]">
            Assine o diário do Skate Nômade para acompanhar de perto as nossas viagens e acessar dicas de lugares e hospedagens que valem a parada.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1.5 sm:pt-2">
            <button
              type="button"
              onClick={() => onNavigate('querofazerparte')}
              className="px-5 py-3 rounded-xl bg-[#357F9E] text-white text-sm font-bold hover:bg-[#2C6C87] transition-colors cursor-pointer shadow-lg whitespace-nowrap"
            >
              Assinar o Diário
            </button>
            <button
              type="button"
              onClick={() => onNavigate('clube')}
              className="px-5 py-3 rounded-xl bg-white/14 backdrop-blur-xs border border-white/45 text-[#FBF5E6] text-sm font-bold hover:bg-white/24 transition-colors cursor-pointer whitespace-nowrap"
            >
              Já sou assinante
            </button>
          </div>
        </div>
      </div>

      {/* Seamless Bottom Fog Dissolve into Pure White Editorial Map */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-16 sm:h-24 lg:h-32 pointer-events-none z-20"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.24) 38%, rgba(255,255,255,0.72) 74%, #FFFFFF 100%)',
        }}
      />
    </section>
  );
};
