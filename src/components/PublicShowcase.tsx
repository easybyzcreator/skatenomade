import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  Home,
  Lock,
  MapPin,
  Navigation,
  Search,
  Tag,
  Youtube,
  Instagram,
  ExternalLink,
  ArrowRight,
  Newspaper,
  Mic,
  PlayCircle,
  Quote,
  Utensils,
  BookOpen,
} from 'lucide-react';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
  DiaryDestination,
  DiaryLodging,
} from '../types';
import { api } from '../services/apiClient';
import { DEFAULT_DIARY_DESTINATIONS, ROAD_CONDITION_META } from '../utils/diaryDefaults';
import { NOMADE_MEDIA } from '../utils/nomadeMedia';
import { sanitizeExternalUrl } from '../utils/brDate';
import { NomadeHeroHeader } from './NomadeHeroHeader';
import { NomadeVideoMap } from './NomadeVideoMap';
import { NomadeLodgingModal } from './NomadeLodgingModal';
import { NomadeSponsorsStrip } from './NomadeSponsorsStrip';
import { PreRegisterModal } from './PreRegisterModal';
import { PwaInstallBanner } from './PwaInstallBanner';
import { TikTokIcon } from './TikTokIcon';

interface PublicShowcaseProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  brands: BrandProfile[];
  events?: CommunityEvent[];
  loading: boolean;
  onNavigate: (route: AppRoute) => void;
  onIntroVisibilityChange?: (visible: boolean) => void;
}

export const PublicShowcase: React.FC<PublicShowcaseProps> = ({
  settings,
  categories,
  brands,
  onNavigate,
  onIntroVisibilityChange,
}) => {
  const [destinations, setDestinations] = useState<DiaryDestination[]>(DEFAULT_DIARY_DESTINATIONS);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(
    DEFAULT_DIARY_DESTINATIONS.find((d) => d.isCurrentLocation)?.id ||
      DEFAULT_DIARY_DESTINATIONS[0]?.id ||
      null
  );
  const [selectedLodging, setSelectedLodging] = useState<{
    lodging: DiaryLodging;
    destinationTitle: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState<string>('TODOS');
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);

  // Never show the legacy Damas full-screen intro veil on the new Skate Nômade guide
  useEffect(() => {
    onIntroVisibilityChange?.(false);
  }, [onIntroVisibilityChange]);

  useEffect(() => {
    let cancelled = false;
    api
      .diaryPublic()
      .then((res) => {
        if (cancelled) return;
        if (Array.isArray(res.destinations) && res.destinations.length > 0) {
          setDestinations(res.destinations);
          setIsUnlocked(Boolean(res.isUnlocked));
          setSelectedStopId(
            res.destinations.find((d: DiaryDestination) => d.isCurrentLocation)?.id ||
              res.destinations[0]?.id ||
              null
          );
        }
      })
      .catch(() => {
        // Keep default editorial preview seamlessly
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const sortedStops = useMemo(
    () => [...destinations].sort((a, b) => (a.order || 0) - (b.order || 0)),
    [destinations]
  );

  const selectedStop =
    sortedStops.find((s) => s.id === selectedStopId) ||
    sortedStops.find((s) => s.isCurrentLocation) ||
    sortedStops[0] ||
    null;

  const countries = useMemo(() => {
    const set = new Set<string>();
    sortedStops.forEach((s) => set.add(s.country));
    return ['TODOS', ...Array.from(set)];
  }, [sortedStops]);

  const publicLodgings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list: Array<{ lodging: DiaryLodging; destination: DiaryDestination }> = [];
    for (const dest of sortedStops) {
      if (countryFilter !== 'TODOS' && dest.country !== countryFilter) continue;
      for (const lod of dest.lodgings || []) {
        if (
          !q ||
          lod.name.toLowerCase().includes(q) ||
          lod.type.toLowerCase().includes(q) ||
          dest.city.toLowerCase().includes(q) ||
          dest.country.toLowerCase().includes(q)
        ) {
          list.push({ lodging: lod, destination: dest });
        }
      }
    }
    return list;
  }, [sortedStops, searchQuery, countryFilter]);

  const totalCountries = useMemo(() => new Set(sortedStops.map((s) => s.country)).size, [sortedStops]);
  const maxKm = useMemo(
    () => Math.max(0, ...sortedStops.map((s) => Number(s.kmMarker) || 0)),
    [sortedStops]
  );
  const currentStop = sortedStops.find((s) => s.isCurrentLocation);

  return (
    <div className="min-h-screen w-full overflow-x-clip sn-road-grid-bg text-[#2F3E3D] flex flex-col">
      <NomadeHeroHeader onNavigate={onNavigate} activeRoute="vitrine" />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 pb-8 -mt-px space-y-8 flex-1">
        {/* Flagship Full-Bleed Vector World Map -> Wide-Angle GoPro Stop Experience */}
        <section id="mapa-nomade" className="scroll-mt-24 space-y-6">
          <NomadeVideoMap
            destinations={sortedStops}
            selectedId={selectedStopId}
            initialPreset="mundo"
            accessMode="public"
            seamlessTop
            onSubscribeClick={() => onNavigate('querofazerparte')}
            onMemberLoginClick={() => onNavigate('clube')}
            onSelect={(dest) => setSelectedStopId(dest.id)}
          />
        </section>

        {/* Bloco 1: Vídeo 9:16 (Google Drive) + Frase do Rogi */}
        <section className="w-screen relative left-1/2 -translate-x-1/2 bg-[#142326] text-[#FBF5E6] border-y border-[#1F393D]/40 !mt-0">
          <div className="sn-highway-divider bg-transparent opacity-80" aria-hidden="true" />
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 sm:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 flex flex-col items-center space-y-3">
              <div className="relative aspect-[9/16] w-full max-w-[320px] sm:max-w-[350px] rounded-2xl overflow-hidden bg-[#0D1719] border border-white/14 shadow-[0_22px_58px_rgba(0,0,0,0.48)]">
                <iframe
                  src="https://drive.google.com/file/d/12GpJfmyIq6DLiObE1nWggDBLD2726zvd/preview"
                  title="Skate Nômade — Vídeo na Estrada"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="absolute inset-0 w-full h-full border-0"
                />
              </div>
              <a
                href="https://drive.google.com/file/d/12GpJfmyIq6DLiObE1nWggDBLD2726zvd/view"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#FBF5E6]/65 hover:text-[#F2C94C] transition-colors"
              >
                Abrir vídeo em nova aba
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="lg:col-span-7 space-y-6 lg:pl-4">
              <div className="pl-5 sm:pl-7 border-l-2 border-[#E8B84B] space-y-5 max-w-2xl">
                <blockquote className="text-xl sm:text-2xl lg:text-[30px] font-playfair leading-[1.42] text-[#FBF5E6]">
                  “Às vezes a gente complica tanto a vida, quando no fim o que realmente importa é ter saúde pra correr atrás dos nossos sonhos e ter por perto quem a gente ama. O resto a gente conquista no caminho.”
                </blockquote>
                <p className="text-base sm:text-xl font-playfair italic text-[#8ECAE2] leading-relaxed">
                  Que a gente nunca esqueça o privilégio que é simplesmente estar vivo.
                </p>
              </div>

              <div className="pl-5 sm:pl-7 flex items-center gap-3 pt-1">
                <span className="h-px w-8 bg-[#FBF5E6]/35" aria-hidden="true" />
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E8B84B]">
                  Rogi · Skate Nômade
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bloco 2: Foto do Rogi em Ushuaia + Carta "Um homem com propósito" (alternando lados no desktop) */}
        <section className="py-6 sm:py-10">
          <div className="rounded-3xl bg-white/95 border border-[#1F393D]/14 shadow-[0_18px_48px_rgba(31,57,61,0.08)] overflow-hidden divide-y divide-[#1F393D]/10">
            {/* Linha 1: Foto 1 (esquerda) + Primeira parte do texto (direita) */}
            <div className="grid lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-5 p-4 pb-0 sm:p-6 sm:pb-0 lg:p-6 lg:pr-0 flex">
                <div className="w-full relative min-h-[290px] sm:min-h-[340px] rounded-2xl overflow-hidden bg-[#142326] shadow-sm">
                  <img
                    src={NOMADE_MEDIA.rogiUshuaia}
                    alt="Rogi em Ushuaia — Skate Nômade"
                    className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center gap-4 text-[#2F3E3D]">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#357F9E] tracking-wide">
                  <span>@skate.nomade</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold !text-[#1F393D] font-playfair leading-tight [text-wrap:balance]">
                  Um homem com propósito vai até o fim do mundo por quem ama! 🦋
                </h2>

                <div className="space-y-4 text-sm sm:text-[15px] leading-[1.78] text-[#2F3E3D]/92">
                  <p>
                    Há três anos perdi uma das pessoas que mais amei nesse mundo. Sentado ao lado dela, segurando sua mão até seus últimos suspiros, sem poder fazer nada... Só pude dar amor, conforto e promessas. Prometi que jamais a esqueceria e que realizaria nosso sonho de viajar pelo mundo.
                    <br />
                    Promessas que ela jamais saberia se iriam ser realizadas ou não...
                  </p>

                  <p>
                    E hoje, depois de tanto procurar respostas pra essa dor, eu encontrei: A resposta foi em viver.
                    <br />
                    Viver tão intenso, porque a partir daquele momento eu estaria vivendo por nós dois.
                  </p>

                  <p>
                    Há 7 meses saí de casa em direção a Ushuaia, não pelo destino, mas por tudo que viveria até o fim do mundo.
                    <br />
                    Usando o meio que me escolheu: Esse skate.
                    <br />
                    Saí sem saber se chegaria, sequer se voltaria.
                  </p>

                  <p>
                    Só eu sei das barreiras físicas e internas, do frio que quase congelou, dos dias de chuva, do sol que queimou, das estradas infinitas e dos ventos que não me deixavam ficar de pé. Das subidas, das descidas perigosas, dos caminhões que quase me atropelavam, das dores de carregar muito peso. Sem contar as cidades onde cheguei sem nada e sempre apareceram pessoas incríveis para me ajudar.
                  </p>
                </div>
              </div>
            </div>

            {/* Linha 2: Segunda parte do texto (esquerda no desktop) + Foto 2 (direita no desktop) */}
            <div className="grid lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 order-2 lg:order-1 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
                <div className="space-y-4 text-sm sm:text-[15px] leading-[1.78] text-[#2F3E3D]/92">
                  <p>
                    Passei fome, sede, medo. Dormi em lugares que nunca imaginei.
                    <br />
                    Senti a dor de estar longe de quem amo.
                    <br />
                    Carreguei sempre a fé, o amor e a coragem.
                  </p>

                  <p>
                    Deus me abençoou com discernimento e sabedoria pra poder filtrar as energias, das mais ruins às mais boas.
                    <br />
                    E hoje eu entendi: eu não cheguei sozinho.
                    <br />
                    Cada quilômetro, cada segundo, cada dor, cada lágrima...
                    <br />
                    Ela estava comigo.
                  </p>

                  <p>
                    Não foi apenas sobre chegar ao fim do mundo.
                    <br />
                    Eu saí de casa sendo um menino que achava que entendia a vida... E chego aqui como um homem que foi transformado por ela, que aprendeu a senti-la em cada dor, em cada passo, em cada recomeço.
                    <br />
                    Aqui no silêncio desse fim do mundo, eu sinto, com o coração inteiro, que onde ela estiver, ela está orgulhosa de mim.
                  </p>

                  <p className="font-semibold text-[#1F393D]">
                    Isso é maior do que qualquer chegada.
                  </p>

                  <p>
                    Eu não venci sozinho.
                    <br />
                    Venceram comigo todos que ainda escolhem o amor quando o mundo endurece, que insistem na esperança quando tudo desaba, que defendem a liberdade de ser e honram a própria essência.
                    <br />
                    A vitória se torna de todos que ainda acreditam no amor.
                  </p>
                </div>

                <div className="pt-3 border-t border-[#1F393D]/10">
                  <p className="text-[11px] font-medium tracking-wide text-[#2F3E3D]/55">
                    abril/2026
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 order-1 lg:order-2 p-4 pb-0 sm:p-6 sm:pb-0 lg:p-6 lg:pl-0 flex">
                <div className="w-full relative min-h-[290px] sm:min-h-[360px] rounded-2xl overflow-hidden bg-[#142326] shadow-sm">
                  <img
                    src={NOMADE_MEDIA.rogiEstrada}
                    alt="Rogi na estrada com o Skate Nômade"
                    className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Road Stats Strip + Selected Stop Preview Card (posicionado após o bloco do propósito) */}
        <section className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: 'Paradas no mapa', value: String(sortedStops.length) },
              { label: 'Países na rota', value: String(totalCountries) },
              { label: 'KM mapeados', value: `${maxKm.toLocaleString('pt-BR')} km` },
              {
                label: 'Onde estamos agora',
                value: currentStop ? currentStop.city : 'Na estrada',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/90 border border-[#1F393D]/14 px-4 py-3.5 shadow-xs"
              >
                <p className="text-[11px] font-medium text-[#2F3E3D]/70">{stat.label}</p>
                <p className="text-lg sm:text-xl font-bold text-[#1F393D] mt-0.5 tabular-nums truncate">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {selectedStop && (
              <motion.article
                key={selectedStop.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="rounded-3xl overflow-hidden bg-white border border-[#1F393D]/15 shadow-lg grid lg:grid-cols-12 items-stretch"
              >
                <div className="lg:col-span-5 relative min-h-[220px] bg-[#1F393D]">
                  {selectedStop.coverImage ? (
                    <img
                      src={selectedStop.coverImage}
                      alt={selectedStop.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover lg:absolute lg:inset-0"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#FBF5E6]/60">
                      <Compass className="w-10 h-10" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1F393D]/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-[#FBF5E6]">
                    <p className="text-[11px] font-semibold text-[#E8B84B]">
                      {selectedStop.routeGroup} · {ROAD_CONDITION_META[selectedStop.roadCondition]?.shortLabel}
                    </p>
                    <h3 className="text-xl font-bold leading-tight">{selectedStop.title}</h3>
                  </div>
                </div>

                <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#357F9E] font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#D63B2F]" />
                      <span>
                        {selectedStop.city}, {selectedStop.country}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedStop.visitedDateLabel}</span>
                    </div>

                    <p className="text-sm text-[#2F3E3D]/90 leading-relaxed">
                      {selectedStop.publicTeaser}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {sanitizeExternalUrl(selectedStop.youtubeUrl) && (
                        <a
                          href={sanitizeExternalUrl(selectedStop.youtubeUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D63B2F] hover:underline"
                        >
                          <Youtube className="w-4 h-4" />
                          Episódio no YouTube
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {sanitizeExternalUrl(selectedStop.instagramUrl) && (
                        <a
                          href={sanitizeExternalUrl(selectedStop.instagramUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F393D] hover:underline ml-2"
                        >
                          <Instagram className="w-3.5 h-3.5" />
                          Instagram
                        </a>
                      )}
                    </div>
                  </div>

                  {!isUnlocked ? (
                    <div className="rounded-2xl bg-[#357F9E]/10 border border-[#357F9E]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <Lock className="w-4 h-4 text-[#357F9E] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-[#1F393D]">
                            Dicas reais, custos, pontos turísticos e chat com o Rogi
                          </p>
                          <p className="text-[11px] text-[#2F3E3D]/80 mt-0.5">
                            Conteúdo exclusivo para assinantes do Diário Skate Nômade.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('clube')}
                        className="px-4 py-2 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#2F3E3D] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Desbloquear no Clube
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('clube')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#357F9E] text-white text-xs font-bold cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Abrir relato completo no Diário
                    </button>
                  )}
                </div>
              </motion.article>
            )}
          </AnimatePresence>
        </section>

        {/* Bloco: O que é o Skate Nômade, Propósito & Por que fazer parte */}
        <section id="sobre-projeto" className="scroll-mt-24 py-6 sm:py-10 space-y-8">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#357F9E]">
              O que é o Skate Nômade
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1F393D] font-playfair leading-tight [text-wrap:balance]">
              Uma jornada real sobre rodas, feita de histórias, propósito e conexões na estrada.
            </h2>
            <p className="text-sm sm:text-base text-[#2F3E3D]/85 leading-relaxed">
              O Skate Nômade nasceu da coragem de cruzar estradas de longboard levando uma promessa e a borboleta azul no peito. Mais do que quilômetros rodados, é um guia vivo de lugares reais, pessoas generosas e descobertas que merecem ser compartilhadas.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {/* Para viajantes / assinantes */}
            <article className="rounded-3xl bg-[#1F393D] text-[#FBF5E6] p-6 sm:p-8 flex flex-col justify-between gap-6 border border-[#1F393D] shadow-[0_18px_42px_rgba(31,57,61,0.14)]">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-[#E8B84B] text-[#1F393D] flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8ECAE2]">
                    Para quem quer viver junto
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold font-playfair !text-[#FBF5E6]">
                    Assine o Diário Skate Nômade
                  </h3>
                  <p className="text-sm text-[#FBF5E6]/85 leading-relaxed">
                    Acompanhe os bastidores de cada trecho em tempo real, leia relatos completos da estrada, veja dicas práticas de custos, segurança e clima e converse direto na sala exclusiva com o Rogi.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('querofazerparte')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E8B84B] text-[#1F393D] text-xs font-bold hover:bg-[#f0c766] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Assinar o Diário
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('clube')}
                  className="px-4 py-2.5 rounded-xl border border-white/30 text-[#FBF5E6] text-xs font-bold hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Já sou assinante
                </button>
              </div>
            </article>

            {/* Para hospedagens, restaurantes e pontos turísticos */}
            <article className="rounded-3xl bg-white text-[#1F393D] p-6 sm:p-8 flex flex-col justify-between gap-6 border border-[#1F393D]/15 shadow-[0_14px_36px_rgba(31,57,61,0.06)]">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#357F9E]/12 text-[#357F9E] flex items-center justify-center">
                    <Home className="w-5 h-5" />
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-[#E8B84B]/20 text-[#1F393D] flex items-center justify-center">
                    <Utensils className="w-4 h-4" />
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-[#D63B2F]/12 text-[#D63B2F] flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#357F9E]">
                    Para negócios locais da rota
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold font-playfair !text-[#1F393D]">
                    Divulgue seu espaço no mapa
                  </h3>
                  <p className="text-sm text-[#2F3E3D]/85 leading-relaxed">
                    Tem uma hospedagem, lugar incrível para comer ou ponto turístico? Faça parte do guia aberto do Skate Nômade e apareça direto para viajantes que buscam recomendações reais — sem intermediários.
                  </p>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setPartnerModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Quero divulgar meu local
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Bloco: Na Mídia (Jornais, Podcasts e Entrevistas) */}
        <section id="na-midia" className="scroll-mt-24 w-screen relative left-1/2 -translate-x-1/2 bg-[#F2ECDA]/75 border-y border-[#1F393D]/12">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 sm:py-16 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#357F9E]">
                  Na Mídia &amp; Imprensa
                </p>
                <h2 className="text-2xl sm:text-[28px] lg:text-[31px] font-bold !text-[#1F393D] font-playfair leading-tight">
                  Matérias, podcasts e reportagens sobre o{' '}
                  <span className="whitespace-nowrap">Skate Nômade</span>
                </h2>
                <p className="text-sm text-[#2F3E3D]/80">
                  Espaço dedicado às entrevistas em jornais, portais, podcasts e vídeos onde a história do Rogi foi compartilhada.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('links')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-[#1F393D] text-xs font-bold hover:bg-[#1F393D] hover:text-[#FBF5E6] transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
              >
                Convites e imprensa
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {[
                {
                  format: 'Jornal · Portal',
                  icon: Newspaper,
                  title: 'Espaço para matéria ou reportagem',
                  description:
                    'Adicione aqui o link, título e veículo de reportagens em jornais e portais que contaram a travessia do Skate Nômade.',
                },
                {
                  format: 'Podcast · Áudio',
                  icon: Mic,
                  title: 'Espaço para episódio de podcast',
                  description:
                    'Adicione aqui o episódio em que o Rogi compartilhou os bastidores da estrada, os aprendizados e o propósito da viagem.',
                },
                {
                  format: 'Vídeo · Entrevista',
                  icon: PlayCircle,
                  title: 'Espaço para entrevista em vídeo',
                  description:
                    'Adicione aqui participações em programas, canais do YouTube ou matérias em TV sobre o projeto.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.format}
                    className="rounded-2xl bg-white/85 border border-dashed border-[#1F393D]/25 p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-[#1F393D]/8 text-[#1F393D] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[#357F9E]">
                          {item.format}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#1F393D] font-playfair">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#2F3E3D]/75 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <p className="text-[11px] font-semibold text-[#2F3E3D]/45">
                      Envie o link para publicar aqui
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bloco: Livro / E-book Skate Nômade (posicionado acima de Depoimentos) */}
        <section id="ebook" className="scroll-mt-24 py-6 sm:py-10">
          <div className="rounded-3xl bg-[#142326] text-[#FBF5E6] border border-[#1F393D] shadow-[0_22px_54px_rgba(20,35,38,0.18)] overflow-hidden p-6 sm:p-10 lg:p-12 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#E8B84B]">
                  <BookOpen className="w-4 h-4" />
                  <span>E-books Oficiais</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-bold !text-[#FBF5E6] font-playfair leading-tight [text-wrap:balance]">
                  Leve a história do Skate Nômade com você
                </h2>
                <p className="text-sm sm:text-base text-[#FBF5E6]/82 leading-relaxed">
                  Dois livros digitais na Kiwify com aprendizados, relatos e reflexões reais vividos na estrada.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={NOMADE_MEDIA.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#FBF5E6] text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4 text-[#F2C94C]" />
                  Instagram
                </a>

                <a
                  href={NOMADE_MEDIA.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#FBF5E6] text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Youtube className="w-4 h-4 text-[#D63B2F]" />
                  YouTube
                </a>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {[
                {
                  key: 'ebook-1',
                  badge: 'Livro 01 · Digital',
                  title: 'E-book Skate Nômade',
                  cover: NOMADE_MEDIA.ebookCover,
                  url: NOMADE_MEDIA.ebookUrl,
                  cta: 'Quero este e-book',
                },
                {
                  key: 'ebook-2',
                  badge: 'Livro 02 · Digital',
                  title: 'E-book Skate Nômade · Vol. 2',
                  cover: NOMADE_MEDIA.ebook2Cover,
                  url: NOMADE_MEDIA.ebook2Url,
                  cta: 'Quero este e-book',
                },
              ].map((book) => (
                <article
                  key={book.key}
                  className="rounded-2xl bg-[#0E1A1D] border border-white/12 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5 sm:gap-6"
                >
                  <img
                    src={book.cover}
                    alt={`Capa do ${book.title}`}
                    className="w-36 sm:w-40 h-auto object-contain rounded-xl shadow-[0_16px_38px_rgba(0,0,0,0.56)] shrink-0"
                  />
                  <div className="flex-1 text-center sm:text-left space-y-3 min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8ECAE2]">
                      {book.badge}
                    </p>
                    <h3 className="text-xl font-bold !text-[#FBF5E6] font-playfair leading-snug">
                      {book.title}
                    </h3>
                    <div className="pt-1">
                      <a
                        href={book.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E8B84B] hover:bg-[#f0c766] text-[#1F393D] text-xs font-bold transition-colors shadow-lg whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {book.cta}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Bloco: Depoimentos */}
        <section id="depoimentos" className="scroll-mt-24 py-6 sm:py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#357F9E]">
                Depoimentos
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F393D] font-playfair leading-tight">
                Quem cruza o caminho e vive essa história junto
              </h2>
              <p className="text-sm text-[#2F3E3D]/80">
                Mensagens reais de assinantes, apoiadores e hospedagens que fazem parte da jornada Skate Nômade.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                role: 'Assinante do Diário',
                prompt: 'Espaço reservado para o depoimento real de quem acompanha cada trecho pelo Clube.',
              },
              {
                role: 'Hospedagem Parceira',
                prompt: 'Espaço reservado para o relato de uma pousada, hostel ou apoio que recebeu o Rogi na estrada.',
              },
              {
                role: 'Comunidade na Estrada',
                prompt: 'Espaço reservado para a mensagem de quem cruzou com o skate ou se inspirou na travessia.',
              },
            ].map((slot) => (
              <article
                key={slot.role}
                className="rounded-2xl bg-white border border-dashed border-[#1F393D]/22 p-6 flex flex-col justify-between gap-5 shadow-xs"
              >
                <div className="space-y-3">
                  <Quote className="w-5 h-5 text-[#E8B84B]" />
                  <p className="text-sm text-[#2F3E3D]/72 leading-relaxed italic">
                    “{slot.prompt}”
                  </p>
                </div>
                <div className="pt-3 border-t border-[#1F393D]/10">
                  <p className="text-xs font-bold text-[#1F393D]">{slot.role}</p>
                  <p className="text-[11px] text-[#2F3E3D]/50">Aguardando depoimento real</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* OPEN PARTNER LODGINGS SECTION (100% visible to boost advertiser reach!) */}
        <section id="hospedagens-abertas" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#357F9E]">
                Aberto a todos os viajantes
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F393D] mt-0.5">
                Hospedagens & Parceiros da Estrada
              </h2>
              <p className="text-sm text-[#2F3E3D]/80 mt-1 max-w-xl">
                Restaurantes, açaí, pizzarias, pousadas, hostels e apoios locais que fazem parte do nosso caminho. Fale direto com o local — sem intermediários.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPartnerModalOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-[#1F393D]/25 text-[#1F393D] text-xs font-bold hover:bg-[#1F393D]/8 transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
            >
              + Anunciar meu espaço
            </button>
          </div>

          {/* Search & Country Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {countries.map((country) => (
                <button
                  key={country}
                  type="button"
                  onClick={() => setCountryFilter(country)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    countryFilter === country
                      ? 'bg-[#1F393D] text-[#FBF5E6]'
                      : 'bg-white border border-[#1F393D]/15 text-[#2F3E3D] hover:border-[#357F9E]'
                  }`}
                >
                  {country === 'TODOS' ? 'Todos os países' : country}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#2F3E3D]/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar local, tipo ou cidade..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#1F393D]/18 text-xs text-[#1F393D]"
              />
            </div>
          </div>

          {publicLodgings.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#1F393D]/12 text-center space-y-2">
              <Home className="w-8 h-8 mx-auto text-[#357F9E]" />
              <p className="text-sm font-bold text-[#1F393D]">
                Nenhuma hospedagem encontrada para esse filtro
              </p>
              <p className="text-xs text-[#2F3E3D]/70">
                Limpe a busca ou cadastre um novo parceiro pelo Painel de Gestão.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {publicLodgings.map(({ lodging, destination }) => {
                const isBrandPlaceholder =
                  Boolean(lodging.isPlaceholder) ||
                  lodging.name.toLowerCase().includes('sua marca');

                if (isBrandPlaceholder) {
                  return (
                    <button
                      key={`${destination.id}-${lodging.id}`}
                      type="button"
                      onClick={() => setPartnerModalOpen(true)}
                      className="text-center rounded-3xl overflow-hidden bg-white/85 hover:bg-white border-2 border-dashed border-[#1F393D]/28 hover:border-[#357F9E] shadow-xs hover:shadow-lg transition-all flex flex-col items-center justify-center p-8 min-h-[340px] gap-3 cursor-pointer group"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-[#E8B84B]/20 text-[#1F393D] flex items-center justify-center group-hover:scale-105 transition-transform">
                        <MapPin className="w-6 h-6 text-[#357F9E]" />
                      </div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#357F9E]">
                        Espaço aberto na rota
                      </p>
                      <h3 className="text-xl font-bold text-[#1F393D] font-playfair leading-snug">
                        {lodging.name || 'Sua marca pode estar aqui'}
                      </h3>
                      <p className="text-xs text-[#2F3E3D]/78 leading-relaxed max-w-[260px]">
                        {lodging.shortDescription ||
                          'Restaurante, açaí, pizzaria, hospedagem ou comércio local? Destaque seu negócio na estrada do Skate Nômade.'}
                      </p>
                      <span className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F393D] group-hover:bg-[#357F9E] text-[#FBF5E6] text-xs font-bold transition-colors">
                        Quero anunciar aqui
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={`${destination.id}-${lodging.id}`}
                    type="button"
                    onClick={() =>
                      setSelectedLodging({ lodging, destinationTitle: destination.title })
                    }
                    className="text-left rounded-3xl overflow-hidden bg-white border border-[#1F393D]/14 hover:border-[#357F9E] shadow-xs hover:shadow-lg transition-all flex flex-col cursor-pointer"
                  >
                    <div className="relative h-48 bg-[#1F393D] overflow-hidden">
                      {lodging.image ? (
                        <img
                          src={lodging.image}
                          alt={lodging.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#FBF5E6]/60">
                          <Home className="w-8 h-8" />
                        </div>
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <p className="text-[11px] font-medium text-[#357F9E]">
                        {destination.city} · {destination.country}
                        {lodging.type ? ` · ${lodging.type}` : ''}
                        {lodging.stayedHere ? ' · Ficamos aqui' : ''}
                      </p>
                      <h3 className="text-lg font-bold text-[#1F393D] mt-1">{lodging.name}</h3>
                      <p className="text-xs text-[#2F3E3D]/80 mt-1.5 line-clamp-2 flex-1">
                        {lodging.shortDescription}
                      </p>
                      {lodging.subscriberPerk && (
                        <p className="mt-3 text-[11px] font-semibold text-[#1F393D] inline-flex items-center gap-1">
                          <Tag className="w-3 h-3 text-[#357F9E]" />
                          {lodging.subscriberPerk}
                        </p>
                      )}
                      <span className="mt-3 text-xs font-bold text-[#357F9E]">
                        Ver fotos e contato →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Sponsors Strip */}
        <NomadeSponsorsStrip
          settings={settings}
          brands={brands}
          onBecomeSponsor={() => setPartnerModalOpen(true)}
        />
      </main>

      {/* Clean Editorial Footer with Official Social & E-book Links */}
      <footer className="w-full bg-[#142326] text-[#FBF5E6] mt-10">
        <div className="sn-highway-divider bg-transparent opacity-80" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={NOMADE_MEDIA.whiteLogo}
              alt="Skate Nômade"
              className="h-10 w-auto object-contain brightness-0 invert"
            />
            <div className="text-xs text-[#FBF5E6]/70">
              <p className="font-semibold text-[#FBF5E6]">Skate Nômade</p>
              <p>Rogi &amp; Ketherin · @skate.nomade</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={NOMADE_MEDIA.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#FBF5E6] text-xs font-bold transition-colors"
            >
              <Instagram className="w-4 h-4 text-[#F2C94C]" />
              Instagram
            </a>
            <a
              href={NOMADE_MEDIA.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#FBF5E6] text-xs font-bold transition-colors"
            >
              <TikTokIcon className="w-4 h-4 text-[#8ECAE2]" />
              TikTok
            </a>
            <a
              href={NOMADE_MEDIA.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#FBF5E6] text-xs font-bold transition-colors"
            >
              <Youtube className="w-4 h-4 text-[#D63B2F]" />
              YouTube
            </a>
            <a
              href={NOMADE_MEDIA.ebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8B84B] text-[#1F393D] text-xs font-bold hover:bg-[#f0c766] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              E-book
            </a>
            <button
              type="button"
              onClick={() => onNavigate('links')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/25 text-[#FBF5E6] text-xs font-bold hover:bg-white/10 transition-colors cursor-pointer"
            >
              Links
            </button>
          </div>
        </div>
      </footer>

      <NomadeLodgingModal
        lodging={selectedLodging?.lodging || null}
        destinationTitle={selectedLodging?.destinationTitle}
        onClose={() => setSelectedLodging(null)}
      />

      <PreRegisterModal
        open={partnerModalOpen}
        mode="externo"
        settings={settings}
        categories={categories}
        onClose={() => setPartnerModalOpen(false)}
      />

      <PwaInstallBanner settings={settings} />
    </div>
  );
};
