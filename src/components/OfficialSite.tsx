import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BedDouble,
  BookOpen,
  Compass,
  ExternalLink,
  Handshake,
  Instagram,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  Play,
  X,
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
import { buildInstagramUrl, buildWhatsAppUrl } from '../utils/brDate';
import { DEFAULT_DIARY_DESTINATIONS } from '../utils/diaryDefaults';
import { NomadeVideoMap } from './NomadeVideoMap';
import { NomadeSponsorsStrip } from './NomadeSponsorsStrip';
import Footer from './Footer';

const HERO_IMG = '/src/assets/images/site_hero_nomade_road_1798222500819.jpg';
const BUTTERFLY_IMG = '/src/assets/images/site_purpose_butterfly_1798222500731.jpg';
const STORY_IMG = '/src/assets/images/site_story_longboard_camp_1798222500483.jpg';

const JOURNEY_MILESTONES = [
  {
    km: 'KM 0',
    title: 'Saída de Porto Alegre',
    desc: 'Deixar para trás a rotina, colocar a mochila nas costas e transformar a dor em propósito sobre rodas.',
    tone: 'cream' as const,
  },
  {
    km: 'KM 1.200',
    title: 'Brasil & Uruguai',
    desc: 'Estradas de costa, vento de frente, acolhimento genuíno em pequenas cidades e encontros inesquecíveis.',
    tone: 'white' as const,
  },
  {
    km: 'KM 4.600',
    title: 'Argentina & Patagônia',
    desc: 'Subidas duras, frio intenso, descidas alucinantes e paisagens de tirar o fôlego na companhia do vento.',
    tone: 'blue' as const,
  },
  {
    km: 'KM 7.450',
    title: 'Ushuaia · Fim do Mundo',
    desc: 'Sete meses depois, a chegada simbólica que provou que um homem com propósito vai até o fim do mundo por quem ama.',
    tone: 'petrol' as const,
  },
];

interface OfficialSiteProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  brands: BrandProfile[];
  events: CommunityEvent[];
  onNavigate: (route: AppRoute) => void;
}

export const OfficialSite: React.FC<OfficialSiteProps> = ({
  settings,
  brands,
  onNavigate,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [destinations, setDestinations] = useState<DiaryDestination[]>(DEFAULT_DIARY_DESTINATIONS);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(
    DEFAULT_DIARY_DESTINATIONS.find((d) => d.isCurrentLocation)?.id ||
      DEFAULT_DIARY_DESTINATIONS[0]?.id ||
      null
  );

  useEffect(() => {
    let active = true;
    api
      .diaryPublic()
      .then((res) => {
        if (!active) return;
        const stops = Array.isArray(res?.destinations) ? res.destinations : [];
        if (stops.length > 0) {
          setDestinations(stops);
          setSelectedStopId(
            stops.find((s) => s.isCurrentLocation)?.id || stops[0]?.id || null
          );
        }
      })
      .catch(() => {
        // Keeps bundled route defaults when offline or rules are pending
      });
    return () => {
      active = false;
    };
  }, []);

  const brandLogo = '/icon-512.png';
  const brandName = settings.brandName || 'Skate Nômade';
  const instagramUrl = buildInstagramUrl(settings.instagramUrl || 'https://instagram.com/skate.nomade');
  const youtubeUrl = 'https://www.youtube.com/@skatenomade';
  const partnerWhatsappUrl = buildWhatsAppUrl(
    settings.adminWhatsapp || settings.joinQuestionnaireWhatsapp || '',
    'Olá! Vi o site oficial do Skate Nômade e quero saber como divulgar minha hospedagem ou marca no Guia e no Diário.'
  );

  const sortedStops = useMemo(
    () => [...destinations].sort((a, b) => (a.order || 0) - (b.order || 0)),
    [destinations]
  );

  const totalLodgings = useMemo(
    () => sortedStops.reduce((acc, s) => acc + (s.lodgings?.length || 0), 0),
    [sortedStops]
  );

  const navItems = [
    { label: 'História', href: '#historia' },
    { label: 'Propósito', href: '#proposito' },
    { label: 'A Rota', href: '#rota' },
    { label: 'Vídeos', href: '#videos' },
    { label: 'Parceiros', href: '#parceiros' },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FBF5E6] text-[#2F3E3D] flex flex-col">
      {/* Clean 3-Zone Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#FBF5E6]/95 backdrop-blur-md border-b border-[#1F393D]/14 px-4 sm:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#F5EFDB] border border-[#1F393D]/25 overflow-hidden flex items-center justify-center p-0.5 shrink-0">
              <img src={brandLogo} alt={brandName} className="w-full h-full object-contain" />
            </div>
            <span className="text-base sm:text-lg font-bold text-[#1F393D] whitespace-nowrap font-playfair">
              {brandName}
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#2F3E3D]/80">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#1F393D] transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="hover:text-[#357F9E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Guia Aberto
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('clube')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors whitespace-nowrap cursor-pointer shadow-xs"
            >
              <Lock className="w-3.5 h-3.5 text-[#E8B84B]" />
              Entrar no Diário
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Abrir menu"
              className="lg:hidden w-10 h-10 rounded-xl border border-[#1F393D]/18 bg-white/80 flex items-center justify-center text-[#1F393D] cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {menuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-[#1F393D]/12 flex flex-col gap-2 max-w-6xl mx-auto">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-semibold text-[#1F393D] hover:bg-[#1F393D]/6"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigate('vitrine');
              }}
              className="px-3 py-2 rounded-xl text-left text-sm font-semibold text-[#357F9E] hover:bg-[#357F9E]/8 cursor-pointer"
            >
              Guia Aberto da Estrada
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigate('clube');
              }}
              className="mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#E8B84B]" />
              Entrar no Diário (Assinantes)
            </button>
          </div>
        )}
      </header>

      <div className="sn-highway-divider bg-[#2F3E3D]" aria-hidden="true" />

      <main className="flex-1">
        {/* HERO — Full-bleed Patagonian highway with high-contrast editorial typography */}
        <section className="relative w-full min-h-[540px] sm:min-h-[620px] flex items-end overflow-hidden bg-[#1F393D]">
          <img
            src={HERO_IMG}
            alt="Longboard em estrada da Patagônia ao nascer do sol"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(20,38,41,0.38) 0%, rgba(20,38,41,0.48) 45%, rgba(20,38,41,0.92) 100%)',
            }}
          />

          <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl space-y-5"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="px-2.5 py-1 rounded-lg bg-[#E8B84B] text-[#1F393D] border-2 border-[#1F393D] font-mono font-extrabold text-[11px] tabular-nums shadow-sm">
                  POA → USHUAIA · BR · UY · AR · CL
                </div>
                <span className="text-xs font-semibold tracking-wider uppercase text-[#8ECAE2]">
                  Diário Real Sobre Rodas
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-bold text-[#FBF5E6] leading-[1.06] font-playfair [text-wrap:balance]">
                Rodando o mundo de skate, com coragem e propósito.
              </h1>

              <p className="text-base sm:text-lg text-[#FBF5E6]/88 leading-relaxed max-w-xl">
                Histórias reais da estrada, perrengues, superações e um mapa vivo com cada parada e hospedagem onde passamos — agora aberto para você viajar junto.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('vitrine')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#E8B84B] hover:bg-[#f0c663] text-[#1F393D] text-sm font-bold transition-colors cursor-pointer shadow-lg whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" />
                  Explorar Guia Aberto
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('clube')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#357F9E] hover:bg-[#2C6C87] text-white text-sm font-bold transition-colors cursor-pointer shadow-lg whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" />
                  Conhecer o Diário (Clube)
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Road Stats Strip */}
        <section className="bg-[#1F393D] text-[#FBF5E6] border-t border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 grid grid-cols-2 md:grid-cols-4 gap-5">
            {[
              { value: '182 mil+', label: 'Seguidores no Instagram' },
              { value: '13,6 mil+', label: 'Inscritos no YouTube' },
              { value: '4 países', label: 'Na 1ª jornada · BR UY AR CL' },
              { value: '7.450+ km', label: 'Mapeados em cima do skate' },
            ].map((item) => (
              <div key={item.label} className="space-y-0.5">
                <p className="text-2xl sm:text-3xl font-bold text-[#E8B84B] font-playfair tabular-nums">
                  {item.value}
                </p>
                <p className="text-xs text-[#FBF5E6]/78">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="sn-highway-divider bg-[#2F3E3D]" aria-hidden="true" />

        {/* HISTÓRIA */}
        <section id="historia" className="scroll-mt-20 py-16 sm:py-24 px-4 sm:px-8 sn-road-grid-bg">
          <div className="max-w-6xl mx-auto space-y-14">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5 }}
                className="lg:col-span-6 space-y-5"
              >
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#357F9E]">
                  <MapPin className="w-4 h-4 text-[#D63B2F]" />
                  <span>Quem faz o Skate Nômade</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#1F393D] font-playfair leading-tight">
                  Trocar a rotina por liberdade, estrada e histórias de verdade
                </h2>
                <p className="text-sm sm:text-base text-[#2F3E3D]/85 leading-relaxed">
                  Salve! Eu sou o <strong>Rogi</strong> e comecei o Skate Nômade saindo de Porto Alegre rumo a Ushuaia, no fim do mundo, apenas com um longboard, uma mochila nas costas e uma vontade gigante de viver.
                </p>
                <p className="text-sm sm:text-base text-[#2F3E3D]/85 leading-relaxed">
                  Foram meses enfrentando subidas, vento contra, frio quase congelante, chuva e sol forte — mas também descobrindo pessoas incríveis, paisagens que renovam a alma e a certeza de que dá para viver com menos e sentir muito mais.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    @skate.nomade
                  </a>
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#1F393D]/25 text-[#1F393D] text-xs font-bold hover:bg-[#1F393D]/8 transition-colors"
                  >
                    <Youtube className="w-4 h-4 text-[#D63B2F]" />
                    Canal no YouTube
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5 }}
                className="lg:col-span-6"
              >
                <div className="relative rounded-3xl overflow-hidden border-2 border-[#1F393D]/18 shadow-[0_24px_50px_rgba(31,57,61,0.16)] bg-[#1F393D]">
                  <img
                    src={STORY_IMG}
                    alt="Viajante caminhando com longboard em estrada litorânea com placa Ruta 10"
                    className="w-full h-[360px] sm:h-[420px] object-cover"
                  />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#1F393D]/88 backdrop-blur-sm text-[#FBF5E6] border border-white/15">
                    <div>
                      <p className="text-[11px] font-semibold text-[#E8B84B] uppercase tracking-wider">
                        1ª Jornada Documentada
                      </p>
                      <p className="text-sm font-bold">Porto Alegre → Ushuaia de Skate</p>
                    </div>
                    <Navigation className="w-5 h-5 text-[#E8B84B] shrink-0" />
                  </div>
                </div>
              </motion.div>
            </div>

            {/* 4-Step Road Timeline */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {JOURNEY_MILESTONES.map((step) => {
                const cardClass =
                  step.tone === 'petrol'
                    ? 'bg-[#1F393D] text-[#FBF5E6] border-[#1F393D]'
                    : step.tone === 'blue'
                      ? 'bg-[#357F9E] text-white border-[#2C6C87]'
                      : step.tone === 'white'
                        ? 'bg-white text-[#2F3E3D] border-[#1F393D]/14'
                        : 'bg-[#F4EAD2] text-[#2F3E3D] border-[#1F393D]/14';
                return (
                  <div
                    key={step.km}
                    className={`rounded-2xl p-5 border shadow-xs flex flex-col gap-3 ${cardClass}`}
                  >
                    <div className="inline-flex self-start px-2.5 py-1 rounded-lg bg-[#E8B84B] text-[#1F393D] border-2 border-[#1F393D] font-mono text-[11px] font-extrabold tabular-nums">
                      {step.km}
                    </div>
                    <h3 className="text-lg font-bold font-playfair leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-xs leading-relaxed opacity-88">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PROPÓSITO — A BORBOLETA AZUL */}
        <section
          id="proposito"
          className="scroll-mt-20 py-16 sm:py-24 px-4 sm:px-8 bg-[#1F393D] text-[#FBF5E6] relative overflow-hidden"
        >
          <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden border border-[#4D9BBB]/40 shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
                <img
                  src={BUTTERFLY_IMG}
                  alt="Borboleta azul pousada sobre o shape do longboard"
                  className="w-full h-[320px] sm:h-[380px] object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-10 h-0.5 bg-[#4D9BBB]" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-widest text-[#8ECAE2]">
                  O Significado da Borboleta Azul
                </span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-bold font-playfair leading-tight text-[#FBF5E6]">
                &ldquo;Um homem com propósito vai até o fim do mundo por quem ama.&rdquo;
              </h2>

              <p className="text-sm sm:text-base text-[#FBF5E6]/85 leading-relaxed">
                A borboleta azul no centro do skate não é apenas uma marca visual. Antes de partir, uma das pessoas mais amadas da vida do Rogi prometeu que voltaria para aparecer como uma borboleta azul.
              </p>

              <p className="text-sm sm:text-base text-[#FBF5E6]/85 leading-relaxed">
                Cada quilômetro vencido, cada pôr do sol na estrada e cada história contada aqui carrega essa homenagem: escolher o amor, manter a esperança e viver com coragem — mesmo quando o caminho fica difícil.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#8ECAE2]">
                <span>Coragem na estrada</span>
                <span aria-hidden="true">·</span>
                <span>Amor que permanece</span>
                <span aria-hidden="true">·</span>
                <span>Liberdade com verdade</span>
              </div>
            </div>
          </div>
        </section>

        <div className="sn-highway-divider bg-[#2F3E3D]" aria-hidden="true" />

        {/* ROTA AO VIVO — Interactive World Map */}
        <section id="rota" className="scroll-mt-20 py-16 sm:py-24 px-4 sm:px-8 sn-road-grid-bg">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#357F9E]">
                  <Compass className="w-4 h-4" />
                  <span>Mapa-Múndi Interativo</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#1F393D] font-playfair leading-tight">
                  Acompanhe cada parada do skate pelo mapa
                </h2>
                <p className="text-sm text-[#2F3E3D]/80">
                  Explore o mapa-múndi claro em relevo e clique em qualquer pin amarelo para abrir a parada em visão GoPro. No Guia Aberto você vê todas as hospedagens parceiras; no Diário (Clube) desbloqueia dicas completas e fala direto com o Rogi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Abrir Guia Completo
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <NomadeVideoMap
              destinations={sortedStops}
              selectedId={selectedStopId}
              initialPreset="mundo"
              accessMode="public"
              onSubscribeClick={() => onNavigate('querofazerparte')}
              onMemberLoginClick={() => onNavigate('clube')}
              onSelect={(dest) => {
                setSelectedStopId(dest.id);
              }}
            />

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                className="group text-left rounded-2xl p-5 bg-white border border-[#1F393D]/14 hover:border-[#357F9E]/50 shadow-xs transition-all cursor-pointer flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#357F9E]">
                    Acesso livre · Sem senha
                  </p>
                  <h3 className="text-lg font-bold text-[#1F393D]">
                    Guia Aberto &amp; Hospedagens
                  </h3>
                  <p className="text-xs text-[#2F3E3D]/78 leading-relaxed">
                    {totalLodgings > 0
                      ? `${totalLodgings} hospedagens parceiras e pontos recomendados abertos para todo mundo conhecer.`
                      : 'Conheça pousadas, hostels e marcas que apoiam a jornada na estrada.'}
                  </p>
                </div>
                <BedDouble className="w-6 h-6 text-[#357F9E] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('clube')}
                className="group text-left rounded-2xl p-5 bg-[#1F393D] text-[#FBF5E6] border border-[#1F393D] hover:bg-[#27474B] shadow-md transition-all cursor-pointer flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#E8B84B]">
                    Exclusivo para assinantes
                  </p>
                  <h3 className="text-lg font-bold text-[#FBF5E6]">
                    Diário Skate Nômade (Clube)
                  </h3>
                  <p className="text-xs text-[#FBF5E6]/80 leading-relaxed">
                    Custos reais, dicas de alimentação e segurança, pontos turísticos completos e sala &ldquo;Pergunte pro Rogi&rdquo;.
                  </p>
                </div>
                <Lock className="w-6 h-6 text-[#E8B84B] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* VÍDEOS, CONTEÚDO & MATERIAIS */}
        <section id="videos" className="scroll-mt-20 py-16 sm:py-20 px-4 sm:px-8 bg-[#F3E9D2] border-y border-[#1F393D]/12">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#357F9E]">
                Acompanhe &amp; Apoie
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1F393D] font-playfair">
                Vídeos, bastidores e materiais da viagem
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="group rounded-3xl bg-white border border-[#1F393D]/14 p-6 flex flex-col justify-between gap-5 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#D63B2F]/12 text-[#D63B2F] flex items-center justify-center">
                    <Play className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1F393D] font-playfair">
                    Episódios no YouTube
                  </h3>
                  <p className="text-xs text-[#2F3E3D]/80 leading-relaxed">
                    Documentário real da estrada: de Porto Alegre até Ushuaia, cada subida, desafio e encontro em vídeo.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D63B2F] group-hover:underline">
                  Assistir @skatenomade
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>

              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="group rounded-3xl bg-white border border-[#1F393D]/14 p-6 flex flex-col justify-between gap-5 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#357F9E]/12 text-[#357F9E] flex items-center justify-center">
                    <Instagram className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1F393D] font-playfair">
                    Dia a dia no Instagram
                  </h3>
                  <p className="text-xs text-[#2F3E3D]/80 leading-relaxed">
                    Stories em tempo real, reels da rota, atualizações da jornada e comunidade com mais de 182 mil pessoas.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#357F9E] group-hover:underline">
                  Seguir @skate.nomade
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>

              <button
                type="button"
                onClick={() => onNavigate('querofazerparte')}
                className="group text-left rounded-3xl bg-[#1F393D] text-[#FBF5E6] border border-[#1F393D] p-6 flex flex-col justify-between gap-5 shadow-md hover:bg-[#27474B] transition-colors cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#E8B84B] text-[#1F393D] flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#FBF5E6] font-playfair">
                    Diário &amp; Ebooks
                  </h3>
                  <p className="text-xs text-[#FBF5E6]/80 leading-relaxed">
                    Acesso ao clube de assinantes para apoiar a estrada e receber o guia prático completo de quem vive o trecho.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E8B84B] group-hover:underline">
                  Quero fazer parte
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* PARCEIROS, HOSPEDAGENS & PATROCINADORES */}
        <section id="parceiros" className="scroll-mt-20 py-16 sm:py-24 px-4 sm:px-8 sn-road-grid-bg">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="rounded-3xl bg-white border border-[#1F393D]/15 shadow-lg overflow-hidden grid lg:grid-cols-12">
              <div className="lg:col-span-7 p-7 sm:p-10 space-y-5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#357F9E]">
                  <Handshake className="w-4 h-4" />
                  <span>Espaço para Hospedagens &amp; Marcas</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#1F393D] font-playfair leading-tight">
                  Sua pousada, hostel ou marca na rota de milhares de viajantes
                </h2>
                <p className="text-sm sm:text-base text-[#2F3E3D]/85 leading-relaxed">
                  Muitos lugares incríveis acolhem quem viaja na estrada, e o nosso propósito é retribuir gerando clientes reais. Oferecemos planos acessíveis para destacar sua hospedagem no <strong>Guia Aberto</strong> e dentro do <strong>Diário Skate Nômade</strong> — com fotos, descrição completa e link direto para o seu WhatsApp e Instagram.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {partnerWhatsappUrl ? (
                    <a
                      href={partnerWhatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors shadow-sm"
                    >
                      <MessageCircle className="w-4 h-4 text-[#E8B84B]" />
                      Conversar sobre parceria
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('querofazerparte')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#357F9E] transition-colors shadow-sm cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4 text-[#E8B84B]" />
                      Quero anunciar minha marca
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('links')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#1F393D]/22 text-[#1F393D] text-xs font-bold hover:bg-[#1F393D]/8 transition-colors cursor-pointer"
                  >
                    Ver todos os links
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#1F393D] text-[#FBF5E6] p-7 sm:p-10 flex flex-col justify-center gap-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#E8B84B]">
                  Por que anunciar aqui
                </p>
                <ul className="space-y-4 text-sm">
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-[#E8B84B] shrink-0" />
                    <span>Visibilidade aberta no mapa mesmo para quem não é assinante do clube.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-[#4D9BBB] shrink-0" />
                    <span>Botão direto para seu WhatsApp, Instagram e site sem intermediários.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-[#D63B2F] shrink-0" />
                    <span>Valores justos e acessíveis que ajudam a manter a estrada viva.</span>
                  </li>
                </ul>
              </div>
            </div>

            <NomadeSponsorsStrip
              settings={settings}
              brands={brands}
              onBecomeSponsor={() => onNavigate('querofazerparte')}
            />
          </div>
        </section>
      </main>

      <Footer settings={settings} variant="editorial" />
    </div>
  );
};
