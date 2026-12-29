import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  ExternalLink,
  Globe,
  Home,
  Instagram,
  MapPin,
  Utensils,
  Youtube,
} from 'lucide-react';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
  DiaryDestination,
} from '../types';
import { api } from '../services/apiClient';
import { DEFAULT_DIARY_DESTINATIONS } from '../utils/diaryDefaults';
import { NOMADE_MEDIA } from '../utils/nomadeMedia';
import { sanitizeExternalUrl } from '../utils/brDate';
import { NomadeVideoMap } from './NomadeVideoMap';
import { PreRegisterModal } from './PreRegisterModal';
import { TikTokIcon } from './TikTokIcon';
import Footer from './Footer';

interface BioLinksPageProps {
  settings: CommunitySettings;
  brands?: BrandProfile[];
  categories: BusinessCategory[];
  events: CommunityEvent[];
  onNavigate: (route: AppRoute) => void;
}

export const BioLinksPage: React.FC<BioLinksPageProps> = ({
  settings,
  brands = [],
  categories,
  onNavigate,
}) => {
  const [destinations, setDestinations] = useState<DiaryDestination[]>(DEFAULT_DIARY_DESTINATIONS);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .diaryPublic()
      .then((res) => {
        if (!active || !Array.isArray(res.destinations) || res.destinations.length === 0) return;
        setDestinations(res.destinations);
        const current =
          res.destinations.find((d: DiaryDestination) => d.isCurrentLocation)?.id ||
          res.destinations[0]?.id ||
          null;
        setSelectedStopId(current);
      })
      .catch(() => {
        // fallback gracefully to default destinations
      });
    return () => {
      active = false;
    };
  }, []);

  const sortedStops = useMemo(
    () => [...destinations].sort((a, b) => (a.order || 0) - (b.order || 0)),
    [destinations]
  );

  // 4 Advertising / Sponsorship Slots (reads saved bioSponsors when present)
  const adSlots = useMemo(() => {
    const saved = Array.isArray(settings.bioSponsors) ? settings.bioSponsors : [];
    const brandsMap = new Map(brands.map((b) => [b.id, b]));
    return Array.from({ length: 4 }, (_, idx) => {
      const item = saved[idx];
      const matched = item?.brandId ? brandsMap.get(item.brandId) : undefined;
      return {
        id: item?.id || `ad_slot_${idx + 1}`,
        labelIndex: String(idx + 1).padStart(2, '0'),
        name: (item?.name || matched?.brandName || '').trim(),
        logo: (item?.logo || matched?.logo || '').trim(),
        url: item?.url ? sanitizeExternalUrl(item.url) : '',
      };
    });
  }, [settings.bioSponsors, brands]);

  return (
    <div className="min-h-screen w-full overflow-x-clip sn-road-grid-bg text-[#2F3E3D] flex flex-col items-center px-3.5 sm:px-6 py-5 sm:py-8">
      {/* Compact Mobile-First Link-in-Bio Column */}
      <main className="w-full max-w-[500px] space-y-5">
        {/* Compact Bio Profile Header Card with Rogi Photo & Fume */}
        <header className="relative rounded-3xl overflow-hidden bg-[#0E1A1D] text-[#FBF5E6] shadow-[0_20px_50px_rgba(14,26,29,0.22)] border border-[#1F393D]">
          <div className="relative h-[245px] sm:h-[268px] w-full overflow-hidden">
            <img
              src={NOMADE_MEDIA.rogiHero}
              alt="Rogi — Skate Nômade"
              className="w-full h-full object-cover object-[64%_22%] brightness-[1.08] contrast-[1.04]"
            />
            {/* Soft fume concentrated on the left & bottom edge so Rogi's face stays bright and clear */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(14,26,29,0.78) 0%, rgba(14,26,29,0.34) 24%, rgba(14,26,29,0.03) 44%, rgba(14,26,29,0) 100%), linear-gradient(180deg, rgba(14,26,29,0.08) 0%, rgba(14,26,29,0) 62%, rgba(14,26,29,0.58) 100%)',
              }}
              aria-hidden="true"
            />
            <div className="absolute inset-0 flex flex-col items-start justify-end text-left px-5 pb-5 gap-2">
              <img
                src={NOMADE_MEDIA.whiteLogo}
                alt="Skate Nômade"
                className="h-11 w-auto object-contain brightness-0 invert drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
              />
              <div className="space-y-0.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.78)]">
                <h1 className="text-xl sm:text-2xl font-bold !text-[#FBF5E6] font-playfair leading-tight">
                  Skate Nômade
                </h1>
                <p className="text-[11px] font-semibold text-[#E8B84B] tracking-wide">
                  @skate.nomade · BR · UY · AR · CL
                </p>
              </div>
            </div>
          </div>

          <div className="sn-highway-divider bg-transparent opacity-85" aria-hidden="true" />

          <div className="px-5 py-4 text-center space-y-3 bg-[#142326]">
            <p className="text-xs sm:text-[13px] text-[#FBF5E6]/85 leading-relaxed">
              Acompanhe o Skate Nômade na estrada, acesse os e-books oficiais e descubra dicas reais de lugares e hospedagens.
            </p>
            <div className="flex items-center justify-center gap-2 pt-0.5">
              <a
                href={NOMADE_MEDIA.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Skate Nômade"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 flex items-center justify-center text-[#F2C94C] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={NOMADE_MEDIA.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok Skate Nômade"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 flex items-center justify-center text-[#FBF5E6] transition-colors"
              >
                <TikTokIcon className="w-4 h-4" />
              </a>
              <a
                href={NOMADE_MEDIA.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube Skate Nômade"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 flex items-center justify-center text-[#F87171] transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                aria-label="Abrir site e mapa completo"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 flex items-center justify-center text-[#8ECAE2] transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* 1. Compact Interactive Route Map */}
        <section id="mapa-bio" className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#357F9E] px-1">
            Mapa da Estrada
          </p>
          <NomadeVideoMap
            destinations={sortedStops}
            selectedId={selectedStopId}
            initialPreset="mundo"
            accessMode="public"
            embedded
            onSubscribeClick={() => onNavigate('querofazerparte')}
            onMemberLoginClick={() => onNavigate('clube')}
            onSelect={(dest) => setSelectedStopId(dest.id)}
          />
        </section>

        {/* 2. Vertical 9:16 Video + Rogi Quote Card */}
        <section className="rounded-3xl bg-[#142326] text-[#FBF5E6] border border-[#1F393D] overflow-hidden shadow-md">
          <div className="sn-highway-divider bg-transparent opacity-75" aria-hidden="true" />
          <div className="p-5 sm:p-6 space-y-5 flex flex-col items-center">
            <div className="relative aspect-[9/16] w-full max-w-[270px] rounded-2xl overflow-hidden bg-[#0D1719] border border-white/14 shadow-[0_16px_42px_rgba(0,0,0,0.45)]">
              <iframe
                src={NOMADE_MEDIA.driveVideoPreview}
                title="Skate Nômade — Vídeo na Estrada"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                loading="lazy"
                className="absolute inset-0 w-full h-full border-0"
              />
            </div>

            <div className="pl-4 border-l-2 border-[#E8B84B] space-y-3 w-full">
              <blockquote className="text-[15px] sm:text-base font-playfair leading-relaxed text-[#FBF5E6]">
                “Às vezes a gente complica tanto a vida, quando no fim o que realmente importa é ter saúde pra correr atrás dos nossos sonhos e ter por perto quem a gente ama. O resto a gente conquista no caminho.”
              </blockquote>
              <p className="text-sm font-playfair italic text-[#8ECAE2] leading-relaxed">
                Que a gente nunca esqueça o privilégio que é simplesmente estar vivo.
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#E8B84B] pt-1">
                Rogi · Skate Nômade
              </p>
            </div>
          </div>
        </section>

        {/* 3. O que é o Skate Nômade + 4. Assine + 5. Divulgue */}
        <section className="space-y-3">
          <div className="rounded-2xl bg-white/95 border border-[#1F393D]/14 p-5 space-y-2 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#357F9E]">
              O que é o Skate Nômade
            </p>
            <h2 className="text-xl font-bold !text-[#1F393D] font-playfair leading-snug">
              Uma jornada real sobre rodas, histórias e conexões.
            </h2>
            <p className="text-xs sm:text-[13px] text-[#2F3E3D]/85 leading-relaxed">
              O Skate Nômade nasceu da coragem de cruzar estradas de longboard levando uma promessa e a borboleta azul no peito. Um guia vivo de lugares reais, pessoas generosas e descobertas que merecem ser compartilhadas.
            </p>
          </div>

          <article className="rounded-2xl bg-[#1F393D] text-[#FBF5E6] p-5 space-y-4 border border-[#1F393D] shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E8B84B] text-[#1F393D] flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8ECAE2]">
                  Para quem quer viver junto
                </p>
                <h3 className="text-lg font-bold font-playfair !text-[#FBF5E6] leading-tight">
                  Assine o Diário Skate Nômade
                </h3>
                <p className="text-xs text-[#FBF5E6]/82 leading-relaxed">
                  Bastidores de cada trecho, relatos completos, dicas de custos, segurança e clima e sala exclusiva com o Rogi.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('querofazerparte')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E8B84B] text-[#1F393D] text-xs font-bold hover:bg-[#f0c766] transition-colors cursor-pointer whitespace-nowrap"
              >
                Assinar o Diário
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('clube')}
                className="px-4 py-2.5 rounded-xl border border-white/28 text-[#FBF5E6] text-xs font-bold hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Já sou assinante
              </button>
            </div>
          </article>

          <article className="rounded-2xl bg-white text-[#1F393D] p-5 space-y-4 border border-[#1F393D]/15 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                <div className="w-8 h-8 rounded-lg bg-[#357F9E]/12 text-[#357F9E] flex items-center justify-center">
                  <Home className="w-4 h-4" />
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#E8B84B]/20 text-[#1F393D] flex items-center justify-center">
                  <Utensils className="w-3.5 h-3.5" />
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#D63B2F]/12 text-[#D63B2F] flex items-center justify-center">
                  <MapPin className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="space-y-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#357F9E]">
                  Para negócios locais
                </p>
                <h3 className="text-lg font-bold font-playfair !text-[#1F393D] leading-tight">
                  Divulgue seu espaço no mapa
                </h3>
                <p className="text-xs text-[#2F3E3D]/85 leading-relaxed">
                  Hospedagem, restaurante ou ponto turístico? Apareça direto para viajantes que buscam recomendações reais.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPartnerModalOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors cursor-pointer"
            >
              Quero divulgar meu local
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>
        </section>

        {/* 6. Publicidade (4 Advertising / Sponsorship Slots - 2x2 Grid) */}
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#357F9E]">
                Apoio &amp; Publicidade
              </p>
              <h2 className="text-lg font-bold !text-[#1F393D] font-playfair">
                Marcas que apoiam a jornada
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPartnerModalOpen(true)}
              className="px-3 py-1.5 rounded-xl border border-[#1F393D]/20 bg-white text-[#1F393D] text-[11px] font-bold hover:bg-[#1F393D] hover:text-[#FBF5E6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              + Anunciar
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {adSlots.map((slot) => {
              if (slot.logo) {
                const inner = (
                  <div className="aspect-[4/3] rounded-2xl bg-white border border-[#1F393D]/18 p-3.5 flex flex-col items-center justify-center gap-1.5 shadow-xs hover:border-[#357F9E] hover:shadow-md transition-all">
                    <img
                      src={slot.logo}
                      alt={slot.name || `Publicidade ${slot.labelIndex}`}
                      referrerPolicy="no-referrer"
                      className="max-h-14 w-auto object-contain"
                    />
                    {slot.name && (
                      <span className="text-[11px] font-bold text-[#1F393D] truncate max-w-full">
                        {slot.name}
                      </span>
                    )}
                  </div>
                );
                return slot.url ? (
                  <a
                    key={slot.id}
                    href={slot.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    {inner}
                  </a>
                ) : (
                  <div key={slot.id}>{inner}</div>
                );
              }

              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setPartnerModalOpen(true)}
                  className="aspect-[4/3] rounded-2xl border-2 border-dashed border-[#1F393D]/24 bg-white/85 hover:bg-white hover:border-[#357F9E] p-3 flex flex-col items-center justify-center text-center gap-1 transition-colors cursor-pointer"
                >
                  <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#357F9E]">
                    Espaço {slot.labelIndex}
                  </span>
                  <span className="text-[13px] font-bold text-[#1F393D] font-playfair leading-tight">
                    Sua marca aqui
                  </span>
                  <span className="text-[10px] font-semibold text-[#2F3E3D]/60">
                    Anunciar no Skate Nômade
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7. Os Livros (2 Official E-books Section) */}
        <section id="ebooks-bio" className="space-y-3">
          <div className="flex items-center gap-1.5 px-1">
            <BookOpen className="w-3.5 h-3.5 text-[#357F9E]" />
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#357F9E]">
              E-books Oficiais
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                key: 'bio-ebook-1',
                label: 'Livro 01',
                title: 'Skate Nômade',
                cover: NOMADE_MEDIA.ebookCover,
                url: NOMADE_MEDIA.ebookUrl,
              },
              {
                key: 'bio-ebook-2',
                label: 'Livro 02',
                title: 'Skate Nômade · Vol. 2',
                cover: NOMADE_MEDIA.ebook2Cover,
                url: NOMADE_MEDIA.ebook2Url,
              },
            ].map((book) => (
              <a
                key={book.key}
                href={book.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl bg-[#142326] text-[#FBF5E6] border border-[#1F393D] p-3 flex flex-col justify-between gap-3 shadow-sm hover:border-[#E8B84B] transition-colors group"
              >
                <div className="rounded-xl bg-[#0E1A1D] p-2 flex items-center justify-center">
                  <img
                    src={book.cover}
                    alt={`Capa do E-book ${book.title}`}
                    className="w-full max-w-[140px] aspect-[3/4] object-contain rounded-lg shadow-md group-hover:scale-[1.02] transition-transform"
                  />
                </div>
                <div className="space-y-2 text-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8ECAE2]">
                      {book.label}
                    </p>
                    <p className="text-xs sm:text-[13px] font-bold !text-[#FBF5E6] font-playfair leading-snug mt-0.5">
                      {book.title}
                    </p>
                  </div>
                  <span className="inline-flex items-center justify-center gap-1 w-full px-2.5 py-2 rounded-xl bg-[#E8B84B] group-hover:bg-[#f0c766] text-[#1F393D] text-[11px] font-bold transition-colors">
                    Acessar
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* 8. Redes Sociais & Abrir Diário (at the bottom of the page) */}
        <section aria-label="Redes sociais e acesso completo" className="space-y-2.5 pt-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#357F9E] px-1">
            Redes Sociais
          </p>

          <a
            href={NOMADE_MEDIA.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-2xl bg-white border border-[#1F393D]/15 hover:border-[#357F9E] px-4 py-3.5 flex items-center justify-between gap-3 shadow-xs transition-all group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1F393D] text-[#F2C94C] flex items-center justify-center shrink-0">
                <Instagram className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1F393D] truncate">Instagram Oficial</p>
                <p className="text-[11px] text-[#2F3E3D]/65 truncate">@skate.nomade</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1F393D]/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </a>

          <a
            href={NOMADE_MEDIA.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-2xl bg-white border border-[#1F393D]/15 hover:border-[#0E1A1D] px-4 py-3.5 flex items-center justify-between gap-3 shadow-xs transition-all group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#0E1A1D] text-white flex items-center justify-center shrink-0">
                <TikTokIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1F393D] truncate">TikTok Oficial</p>
                <p className="text-[11px] text-[#2F3E3D]/65 truncate">@skate.nomade</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1F393D]/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </a>

          <a
            href={NOMADE_MEDIA.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-2xl bg-white border border-[#1F393D]/15 hover:border-[#D63B2F] px-4 py-3.5 flex items-center justify-between gap-3 shadow-xs transition-all group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#D63B2F] text-white flex items-center justify-center shrink-0">
                <Youtube className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1F393D] truncate">Canal no YouTube</p>
                <p className="text-[11px] text-[#2F3E3D]/65 truncate">@skatenomade</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1F393D]/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </a>

          <button
            type="button"
            onClick={() => onNavigate('vitrine')}
            className="w-full rounded-2xl bg-[#1F393D] hover:bg-[#142326] text-[#FBF5E6] border border-[#1F393D] px-4 py-3.5 flex items-center justify-between gap-3 shadow-sm transition-all group cursor-pointer text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#E8B84B] text-[#1F393D] flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">Abrir Diário &amp; Mapa Completo</p>
                <p className="text-[11px] text-[#FBF5E6]/70 truncate">Rota, história e parceiros da estrada</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#E8B84B] group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </section>

        {/* Minimal Brand Label */}
        <div className="pt-2 flex flex-col items-center gap-1 text-center">
          <p className="text-[11px] font-medium text-[#2F3E3D]/60">
            Skate Nômade · @skate.nomade
          </p>
        </div>
      </main>

      {/* Official Easy Byz Footer */}
      <div className="w-full mt-2">
        <Footer settings={settings} variant="editorial" hideActionButtons />
      </div>

      <PreRegisterModal
        open={partnerModalOpen}
        mode="externo"
        settings={settings}
        categories={categories}
        onClose={() => setPartnerModalOpen(false)}
      />
    </div>
  );
};
