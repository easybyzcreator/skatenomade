import React from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { BrandProfile, CommunitySettings } from '../types';
import { sanitizeExternalUrl } from '../utils/brDate';

interface NomadeSponsorsStripProps {
  settings: CommunitySettings;
  brands?: BrandProfile[];
  onBecomeSponsor?: () => void;
  title?: string;
}

export const NomadeSponsorsStrip: React.FC<NomadeSponsorsStripProps> = ({
  settings,
  brands = [],
  onBecomeSponsor,
  title = 'Patrocinadores & Parceiros da Estrada',
}) => {
  const configuredSlots = (settings.bioSponsors || []).filter(
    (s) => s && (s.name?.trim() || s.logo?.trim())
  );

  const fallbackBrands =
    configuredSlots.length === 0
      ? brands
          .filter((b) => b.active !== false && b.featured)
          .slice(0, 6)
          .map((b) => ({
            id: b.id,
            name: b.brandName,
            logo: b.logo,
            url: b.website || b.instagram || '',
          }))
      : [];

  const displayItems =
    configuredSlots.length > 0
      ? configuredSlots
      : fallbackBrands.length > 0
        ? fallbackBrands
        : [
            {
              id: 'sp_sowskate',
              name: '@sowskate_',
              logo: '',
              url: 'https://instagram.com/sowskate_',
            },
          ];

  return (
    <section className="rounded-3xl bg-[#1F393D] text-[#FBF5E6] px-5 py-5 sm:px-7 sm:py-6 border border-[#2F3E3D] shadow-[0_14px_34px_rgba(31,57,61,0.16)]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#E8B84B] shrink-0" />
          <h3 className="text-xs sm:text-sm font-bold tracking-wide text-[#FBF5E6]">
            {title}
          </h3>
        </div>
        {onBecomeSponsor && (
          <button
            type="button"
            onClick={onBecomeSponsor}
            className="text-xs font-semibold text-[#E8B84B] hover:text-[#FBF5E6] transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            Seja patrocinador
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {displayItems.map((item) => {
          const href = sanitizeExternalUrl(item.url);
          const content = (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#FBF5E6]/10 border border-[#FBF5E6]/16 hover:bg-[#FBF5E6]/18 transition-colors">
              {item.logo ? (
                <img
                  src={item.logo}
                  alt={item.name || 'Patrocinador'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-contain bg-[#FBF5E6] p-0.5 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#357F9E]/30 border border-[#4D9BBB]/40 flex items-center justify-center text-[11px] font-bold text-[#FBF5E6] shrink-0">
                  {(item.name || 'SN').replace('@', '').slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="text-xs font-semibold text-[#FBF5E6] whitespace-nowrap">
                {item.name || 'Parceiro'}
              </span>
            </div>
          );

          return href ? (
            <a key={item.id} href={href} target="_blank" rel="noreferrer">
              {content}
            </a>
          ) : (
            <div key={item.id}>{content}</div>
          );
        })}

        {onBecomeSponsor && (
          <button
            type="button"
            onClick={onBecomeSponsor}
            className="px-3.5 py-2.5 rounded-2xl border border-dashed border-[#E8B84B]/55 text-xs font-medium text-[#E8B84B] hover:bg-[#E8B84B]/12 transition-colors cursor-pointer whitespace-nowrap"
          >
            + Anunciar minha marca aqui
          </button>
        )}
      </div>
    </section>
  );
};
