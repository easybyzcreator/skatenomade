import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  BedDouble,
  CheckCircle2,
  Compass,
  Edit3,
  ExternalLink,
  Instagram,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Navigation,
  Pin,
  Plus,
  Search,
  Send,
  Shield,
  Tag,
  Trash2,
  Utensils,
  Wallet,
  CloudSun,
  Youtube,
  Home,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunitySettings,
  DiaryDestination,
  DiaryLodging,
  DiaryQuestion,
  DiaryQuestionTopic,
  MemberSessionInfo,
} from '../types';
import {
  api,
  getAdminToken,
  getMemberToken,
  setAdminToken,
  setMemberToken,
} from '../services/apiClient';
import {
  DEFAULT_DIARY_DESTINATIONS,
  DEFAULT_DIARY_QUESTIONS,
  QUESTION_TOPIC_META,
  ROAD_CONDITION_META,
} from '../utils/diaryDefaults';
import { maskPhoneBR, sanitizeExternalUrl } from '../utils/brDate';
import { NomadeVideoMap } from './NomadeVideoMap';
import { NomadeLodgingModal } from './NomadeLodgingModal';
import { NomadeSponsorsStrip } from './NomadeSponsorsStrip';
import { NomadeDestinationEditor } from './NomadeDestinationEditor';

interface MembersClubProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  onNavigate: (route: AppRoute) => void;
}

type ClubTab = 'mapa' | 'hospedagens' | 'pergunta_rogi';
type StopDetailTab = 'historia' | 'dicas' | 'onde_ficamos' | 'videos';

export const MembersClub: React.FC<MembersClubProps> = ({ settings, onNavigate }) => {
  const [whatsapp, setWhatsapp] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [sessionRole, setSessionRole] = useState<'member' | 'admin' | null>(() => {
    if (getAdminToken()) return 'admin';
    if (getMemberToken()) return 'member';
    return null;
  });
  const [memberInfo, setMemberInfo] = useState<MemberSessionInfo | null>(null);

  const [clubTab, setClubTab] = useState<ClubTab>('mapa');
  const [stopTab, setStopTab] = useState<StopDetailTab>('historia');
  const [loading, setLoading] = useState(false);
  const [destinations, setDestinations] = useState<DiaryDestination[]>([]);
  const [questions, setQuestions] = useState<DiaryQuestion[]>([]);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [selectedLodging, setSelectedLodging] = useState<{
    lodging: DiaryLodging;
    destinationTitle: string;
  } | null>(null);
  const [lodgingSearch, setLodgingSearch] = useState('');
  const [brandsPreview, setBrandsPreview] = useState<BrandProfile[]>([]);

  // Q&A room state
  const [topicFilter, setTopicFilter] = useState<DiaryQuestionTopic | 'todos'>('todos');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionTopic, setNewQuestionTopic] = useState<DiaryQuestionTopic>('rotas');
  const [sendingQuestion, setSendingQuestion] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  // Admin editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<DiaryDestination | null>(null);

  const isAdmin = sessionRole === 'admin';
  const brandLogo = '/icon-512.png';

  const loadClubData = useCallback(async (role: 'member' | 'admin') => {
    setLoading(true);
    try {
      const res = await api.diaryClub(role);
      const stops: DiaryDestination[] = Array.isArray(res.destinations) ? res.destinations : [];
      const qs: DiaryQuestion[] = Array.isArray(res.questions) ? res.questions : [];
      setDestinations(stops);
      setQuestions(qs);
      setSelectedStopId((prev) => {
        if (prev && stops.some((s) => s.id === prev)) return prev;
        return stops.find((s) => s.isCurrentLocation)?.id || stops[0]?.id || null;
      });
    } catch (err: any) {
      if (err?.status === 401) {
        if (role === 'member') setMemberToken(null);
        else setAdminToken(null);
        setSessionRole(null);
        toast.error('Sua sessão expirou. Entre novamente.');
      } else {
        // Fallback visual seguro para pré-visualização caso o Firestore ainda esteja configurando
        setDestinations(DEFAULT_DIARY_DESTINATIONS);
        setQuestions(DEFAULT_DIARY_QUESTIONS);
        setSelectedStopId(
          DEFAULT_DIARY_DESTINATIONS.find((s) => s.isCurrentLocation)?.id ||
            DEFAULT_DIARY_DESTINATIONS[0]?.id ||
            null
        );
        toast.warning('Exibindo rota inicial local. Verifique conexão/regras do Firebase.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionRole) {
      loadClubData(sessionRole);
    }
  }, [sessionRole, loadClubData]);

  // Keep brands empty if not loaded; sponsor strip uses settings.bioSponsors cleanly
  useEffect(() => {
    setBrandsPreview([]);
  }, []);

  const handleMemberLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsapp.trim() || !accessCode.trim()) {
      toast.error('Informe seu WhatsApp e sua senha de assinante.');
      return;
    }
    setLoggingIn(true);
    try {
      const res = await api.memberLogin(whatsapp.trim(), accessCode.trim());
      setMemberToken(res.token);
      setMemberInfo(res.member);
      setSessionRole('member');
      toast.success(`Bem-vindo(a) ao Diário Skate Nômade, ${res.member?.name?.split(' ')[0] || 'viajante'}!`);
    } catch (err: any) {
      toast.error(err?.message || 'WhatsApp ou senha inválidos.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    if (sessionRole === 'member') {
      setMemberToken(null);
      setMemberInfo(null);
    } else if (sessionRole === 'admin') {
      setAdminToken(null);
    }
    setSessionRole(null);
    setDestinations([]);
    setQuestions([]);
    toast.info('Você saiu do Diário Skate Nômade.');
  };

  const sortedStops = useMemo(
    () => [...destinations].sort((a, b) => (a.order || 0) - (b.order || 0)),
    [destinations]
  );
  const selectedStop =
    sortedStops.find((s) => s.id === selectedStopId) ||
    sortedStops.find((s) => s.isCurrentLocation) ||
    sortedStops[0] ||
    null;
  const currentLocationStop = sortedStops.find((s) => s.isCurrentLocation);

  const allLodgings = useMemo(() => {
    const q = lodgingSearch.trim().toLowerCase();
    const list: Array<{ lodging: DiaryLodging; destination: DiaryDestination }> = [];
    for (const dest of sortedStops) {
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
  }, [sortedStops, lodgingSearch]);

  const filteredQuestions = useMemo(() => {
    if (topicFilter === 'todos') return questions;
    return questions.filter((q) => q.topic === topicFilter);
  }, [questions, topicFilter]);

  const handleSendQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newQuestionText.trim().length < 8) {
      toast.error('Escreva sua dúvida com pelo menos 8 caracteres.');
      return;
    }
    setSendingQuestion(true);
    try {
      const res = await api.diaryAskQuestion({
        question: newQuestionText.trim(),
        topic: newQuestionTopic,
        authorName: isAdmin ? 'Rogi · Skate Nômade' : memberInfo?.name,
      });
      setQuestions((prev) => [res.question, ...prev]);
      setNewQuestionText('');
      toast.success('Pergunta enviada para a sala do Rogi!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao enviar pergunta.');
    } finally {
      setSendingQuestion(false);
    }
  };

  const handleAnswerQuestion = async (q: DiaryQuestion) => {
    const draft = (replyDrafts[q.id] || '').trim();
    if (!draft) {
      toast.error('Digite a resposta antes de publicar.');
      return;
    }
    setReplyingId(q.id);
    try {
      const res = await api.diaryAnswerQuestion(q.id, {
        answer: draft,
        answeredBy: 'Rogi & Ketherin · Skate Nômade',
        pinned: q.pinned,
      });
      setQuestions((prev) => prev.map((item) => (item.id === q.id ? res.question : item)));
      setReplyDrafts((prev) => ({ ...prev, [q.id]: '' }));
      toast.success('Resposta publicada na sala!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar resposta.');
    } finally {
      setReplyingId(null);
    }
  };

  const handleTogglePinQuestion = async (q: DiaryQuestion) => {
    try {
      const res = await api.diaryAnswerQuestion(q.id, {
        answer: q.answer || 'Em breve respondemos por aqui!',
        answeredBy: q.answeredBy || 'Rogi · Skate Nômade',
        pinned: !q.pinned,
      });
      setQuestions((prev) =>
        [...prev.map((item) => (item.id === q.id ? res.question : item))].sort((a, b) => {
          if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
          return (b.createdAt || 0) - (a.createdAt || 0);
        })
      );
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível fixar.');
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    try {
      await api.diaryDeleteQuestion(id);
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      toast.success('Pergunta removida.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir.');
    }
  };

  // =========================================================================
  // LOGIN GATE (PRIVATE CLUB ACCESS — SUBSCRIBER PASSWORD OR ADMIN/ROGI)
  // =========================================================================
  if (!sessionRole) {
    return (
      <div className="min-h-screen w-full sn-road-grid-bg text-[#2F3E3D] flex flex-col">
        {/* Clean Top Bar */}
        <header className="w-full px-4 sm:px-8 py-4 border-b border-[#1F393D]/12 bg-[#FBF5E6]/92 backdrop-blur-xs flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('vitrine')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F393D] hover:text-[#357F9E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Guia Aberto
          </button>

          <button
            type="button"
            onClick={() => onNavigate('site')}
            className="text-xs font-semibold text-[#1F393D]/80 hover:text-[#1F393D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Site Oficial
          </button>
        </header>

        <div className="sn-highway-divider bg-[#2F3E3D]" aria-hidden="true" />

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md rounded-3xl bg-[#FBF5E6] border-2 border-[#1F393D]/18 shadow-[0_24px_60px_rgba(31,57,61,0.16)] overflow-hidden"
          >
            {/* Brand Header */}
            <div className="px-6 pt-7 pb-6 bg-[#1F393D] text-[#FBF5E6] text-center relative">
              <div className="w-24 h-24 mx-auto rounded-full bg-[#F5EFDB] border-2 border-[#E8B84B] shadow-lg flex items-center justify-center overflow-hidden p-1.5 mb-3">
                <img
                  src={brandLogo}
                  alt="Logo Skate Nômade"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="text-[11px] font-semibold tracking-wider text-[#E8B84B] uppercase">
                Clube Exclusivo · Acesso com Senha
              </p>
              <h1 className="text-2xl font-bold text-[#FBF5E6] mt-1">
                Diário Skate Nômade
              </h1>
              <p className="text-xs text-[#FBF5E6]/80 mt-1.5 max-w-xs mx-auto leading-relaxed">
                Mapa-múndi interativo, dicas reais da estrada, cupons de hospedagens e a sala exclusiva com o Rogi.
              </p>
            </div>

            {/* Subscriber Login Only */}
            <div className="p-5 sm:p-6 space-y-5">
              <form onSubmit={handleMemberLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">
                    Seu WhatsApp cadastrado
                  </label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(maskPhoneBR(e.target.value))}
                    placeholder="(00) 00000-0000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm text-[#1F393D]"
                    autoComplete="tel"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">
                    Sua senha / PIN de acesso
                  </label>
                  <input
                    type="password"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Digite seu código"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm text-[#1F393D]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full py-3 rounded-xl bg-[#357F9E] hover:bg-[#2C6C87] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
                >
                  {loggingIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  Entrar no Diário
                </button>
              </form>

              <div className="pt-3 border-t border-[#1F393D]/12 text-center space-y-2">
                <p className="text-xs text-[#2F3E3D]/75">
                  Ainda não faz parte do Diário?
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => onNavigate('querofazerparte')}
                    className="text-[#357F9E] hover:underline cursor-pointer"
                  >
                    Quero assinar o Clube
                  </button>
                  <span aria-hidden="true" className="text-[#1F393D]/30">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('vitrine')}
                    className="text-[#1F393D] hover:underline cursor-pointer"
                  >
                    Ver mapa aberto
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED DIÁRIO SKATE NÔMADE EXPERIENCE
  // =========================================================================
  const pendingCount = questions.filter((q) => !q.answer).length;

  return (
    <div className="min-h-screen w-full overflow-x-clip sn-road-grid-bg text-[#2F3E3D] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FBF5E6]/95 backdrop-blur-md border-b border-[#1F393D]/15 px-4 sm:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('vitrine')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#F5EFDB] border border-[#1F393D]/25 overflow-hidden flex items-center justify-center p-0.5 shrink-0">
              <img src={brandLogo} alt="Skate Nômade" className="w-full h-full object-contain" />
            </div>
            <span className="text-base sm:text-lg font-bold text-[#1F393D] whitespace-nowrap font-playfair">
              Diário Skate Nômade
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#2F3E3D]/80">
            <button
              type="button"
              onClick={() => setClubTab('mapa')}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                clubTab === 'mapa'
                  ? 'border-[#357F9E] text-[#1F393D] font-bold'
                  : 'border-transparent hover:text-[#1F393D]'
              }`}
            >
              Mapa & Diário
            </button>
            <button
              type="button"
              onClick={() => setClubTab('hospedagens')}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                clubTab === 'hospedagens'
                  ? 'border-[#357F9E] text-[#1F393D] font-bold'
                  : 'border-transparent hover:text-[#1F393D]'
              }`}
            >
              Hospedagens
            </button>
            <button
              type="button"
              onClick={() => setClubTab('pergunta_rogi')}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                clubTab === 'pergunta_rogi'
                  ? 'border-[#357F9E] text-[#1F393D] font-bold'
                  : 'border-transparent hover:text-[#1F393D]'
              }`}
            >
              Pergunte pro Rogi{isAdmin && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="whitespace-nowrap shrink-0 pb-0.5 border-b-2 border-transparent hover:text-[#1F393D] transition-colors cursor-pointer"
            >
              Guia Aberto
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingStop(null);
                  setEditorOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#357F9E] text-white text-xs font-semibold hover:bg-[#2C6C87] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova parada
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#1F393D]/20 text-[#1F393D] text-xs font-semibold hover:bg-[#1F393D]/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Mobile Tab Row */}
        <div className="md:hidden flex items-center gap-1.5 mt-3 overflow-x-auto pb-0.5">
          {[
            { id: 'mapa' as ClubTab, label: 'Mapa & Diário' },
            { id: 'hospedagens' as ClubTab, label: 'Hospedagens' },
            {
              id: 'pergunta_rogi' as ClubTab,
              label: `Pergunte pro Rogi${isAdmin && pendingCount > 0 ? ` (${pendingCount})` : ''}`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setClubTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                clubTab === tab.id
                  ? 'bg-[#1F393D] text-[#FBF5E6]'
                  : 'bg-[#EFE5CC] text-[#2F3E3D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="sn-highway-divider bg-[#2F3E3D]" aria-hidden="true" />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8 flex-1">
        {/* Live Location Road-Sign Banner */}
        {currentLocationStop && (
          <section className="rounded-3xl bg-[#1F393D] text-[#FBF5E6] px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-4 shadow-md border border-[#2F3E3D]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#D63B2F] text-white flex items-center justify-center shrink-0 border-2 border-[#FBF5E6]/90 shadow-xs">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-[#E8B84B]">
                  Onde estamos agora · {currentLocationStop.routeGroup}
                </p>
                <h2 className="text-lg sm:text-xl font-bold text-[#FBF5E6] truncate">
                  {currentLocationStop.title}
                </h2>
                <p className="text-xs text-[#FBF5E6]/75 truncate">
                  {currentLocationStop.visitedDateLabel}
                  {currentLocationStop.kmMarker ? ` · KM ${currentLocationStop.kmMarker}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-semibold text-[#FBF5E6] whitespace-nowrap cursor-pointer"
                >
                  Painel Admin
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setClubTab('mapa');
                  setSelectedStopId(currentLocationStop.id);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E8B84B] text-[#1F393D] text-xs font-bold hover:bg-[#f0c766] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                Ver parada atual
              </button>
            </div>
          </section>
        )}

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-[#1F393D]">
            <Loader2 className="w-8 h-8 animate-spin text-[#357F9E]" />
            <p className="text-sm font-medium">Carregando mapa e diário da estrada...</p>
          </div>
        ) : (
          <>
            {/* TAB 1: MAPA & DIÁRIO */}
            {clubTab === 'mapa' && (
              <div className="space-y-7">
                <NomadeVideoMap
                  destinations={sortedStops}
                  selectedId={selectedStopId}
                  initialPreset="mundo"
                  accessMode="member"
                  onSelect={(dest) => {
                    setSelectedStopId(dest.id);
                    setStopTab('historia');
                  }}
                />

                {/* Route Exit Strip (Horizontal Road Sign Markers) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#1F393D] flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#357F9E]" />
                      Paradas da jornada ({sortedStops.length})
                    </p>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStop(null);
                          setEditorOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#357F9E] hover:underline cursor-pointer sm:hidden"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Nova parada
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-2">
                    {sortedStops.map((stop, idx) => {
                      const active = selectedStop?.id === stop.id;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => {
                            setSelectedStopId(stop.id);
                            setStopTab('historia');
                          }}
                          className={`px-3.5 py-2.5 rounded-2xl border text-left transition-all shrink-0 min-w-[155px] cursor-pointer ${
                            active
                              ? 'bg-[#1F393D] text-[#FBF5E6] border-[#1F393D] shadow-md'
                              : 'bg-white/90 text-[#2F3E3D] border-[#1F393D]/15 hover:border-[#357F9E]'
                          }`}
                        >
                          <p
                            className={`text-[10px] font-mono font-bold tabular-nums ${
                              active ? 'text-[#E8B84B]' : 'text-[#357F9E]'
                            }`}
                          >
                            {String(idx + 1).padStart(2, '0')} · {stop.countryCode}
                            {stop.isCurrentLocation ? ' · ATUAL' : ''}
                          </p>
                          <p className="text-xs font-bold truncate mt-0.5">{stop.city}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Destination Diary Sheet */}
                <AnimatePresence mode="wait">
                  {selectedStop && (
                    <motion.article
                      key={selectedStop.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="rounded-3xl overflow-hidden bg-white border border-[#1F393D]/16 shadow-[0_18px_46px_rgba(31,57,61,0.1)]"
                    >
                      {/* Cover Photo */}
                      <div className="relative h-56 sm:h-72 w-full bg-[#1F393D] overflow-hidden">
                        {selectedStop.coverImage ? (
                          <img
                            src={selectedStop.coverImage}
                            alt={selectedStop.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#FBF5E6]/70">
                            <Compass className="w-12 h-12" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1F393D]/90 via-[#1F393D]/35 to-transparent" />

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStop(selectedStop);
                              setEditorOpen(true);
                            }}
                            className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FBF5E6] text-[#1F393D] text-xs font-bold shadow-md hover:bg-white cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar parada
                          </button>
                        )}

                        <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#E8B84B] font-semibold tracking-wide">
                              {selectedStop.routeGroup} · {selectedStop.visitedDateLabel}
                              {selectedStop.kmMarker ? ` · KM ${selectedStop.kmMarker}` : ''}
                            </p>
                            <h2 className="text-2xl sm:text-3xl font-bold text-[#FBF5E6] mt-1 leading-tight">
                              {selectedStop.title}
                            </h2>
                            <p className="text-xs sm:text-sm text-[#FBF5E6]/85 mt-1">
                              {selectedStop.city}
                              {selectedStop.stateOrRegion ? `, ${selectedStop.stateOrRegion}` : ''} ·{' '}
                              {selectedStop.country} ·{' '}
                              {ROAD_CONDITION_META[selectedStop.roadCondition]?.label}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Destination Inner Tabs */}
                      <div className="px-4 sm:px-7 pt-4 border-b border-[#1F393D]/12 flex items-center gap-2 overflow-x-auto bg-[#FBF5E6]/60">
                        {[
                          { id: 'historia' as StopDetailTab, label: 'História & Pontos' },
                          { id: 'dicas' as StopDetailTab, label: 'Dicas da Estrada' },
                          {
                            id: 'onde_ficamos' as StopDetailTab,
                            label: `Onde ficamos (${(selectedStop.lodgings || []).length})`,
                          },
                          { id: 'videos' as StopDetailTab, label: 'Vídeos & Links' },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStopTab(tab.id)}
                            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              stopTab === tab.id
                                ? 'border-[#357F9E] text-[#1F393D]'
                                : 'border-transparent text-[#2F3E3D]/65 hover:text-[#1F393D]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {/* Tab Body */}
                      <div className="p-5 sm:p-7">
                        {stopTab === 'historia' && (
                          <div className="space-y-6">
                            <div>
                              <h3 className="text-lg font-bold text-[#1F393D] mb-2">
                                Relato da Estrada
                              </h3>
                              <p className="text-sm sm:text-[15px] leading-relaxed text-[#2F3E3D]/90 whitespace-pre-line">
                                {selectedStop.storyText || selectedStop.publicTeaser}
                              </p>
                            </div>

                            {selectedStop.highlights?.length > 0 && (
                              <div className="pt-4 border-t border-[#1F393D]/10">
                                <p className="text-xs font-bold text-[#357F9E] mb-2">
                                  Destaques dessa parada
                                </p>
                                <p className="text-sm text-[#2F3E3D]">
                                  {selectedStop.highlights.join(' · ')}
                                </p>
                              </div>
                            )}

                            {selectedStop.touristSpots?.length > 0 && (
                              <div className="pt-4 border-t border-[#1F393D]/10 space-y-3">
                                <h4 className="text-base font-bold text-[#1F393D]">
                                  Pontos Turísticos Visitados
                                </h4>
                                <div className="grid sm:grid-cols-2 gap-3.5">
                                  {selectedStop.touristSpots.map((spot) => (
                                    <div
                                      key={spot.id}
                                      className="p-4 rounded-2xl bg-[#FBF5E6] border border-[#1F393D]/12"
                                    >
                                      <h5 className="text-sm font-bold text-[#1F393D]">
                                        {spot.name}
                                      </h5>
                                      <p className="text-xs text-[#2F3E3D]/85 mt-1 leading-relaxed">
                                        {spot.description}
                                      </p>
                                      {(spot.costInfo || spot.bestTime) && (
                                        <p className="text-[11px] font-medium text-[#357F9E] mt-2">
                                          {[spot.costInfo, spot.bestTime].filter(Boolean).join(' · ')}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {stopTab === 'dicas' && (
                          <div className="grid sm:grid-cols-2 gap-4">
                            {[
                              {
                                icon: Utensils,
                                title: 'Onde comer barato',
                                text: selectedStop.tipsFood,
                              },
                              {
                                icon: Shield,
                                title: 'Segurança na estrada',
                                text: selectedStop.tipsSafety,
                              },
                              {
                                icon: Wallet,
                                title: 'Orçamento & economia',
                                text: selectedStop.tipsBudget,
                              },
                              {
                                icon: CloudSun,
                                title: 'Clima & equipamento',
                                text: selectedStop.tipsWeather,
                              },
                            ].map((tip) => (
                              <div
                                key={tip.title}
                                className="p-4 rounded-2xl bg-[#FBF5E6] border border-[#1F393D]/12 flex items-start gap-3"
                              >
                                <div className="w-9 h-9 rounded-xl bg-[#357F9E]/15 text-[#357F9E] flex items-center justify-center shrink-0">
                                  <tip.icon className="w-4 h-4" />
                                </div>
                                <div>
                                  <h4 className="text-sm font-bold text-[#1F393D]">{tip.title}</h4>
                                  <p className="text-xs sm:text-sm text-[#2F3E3D]/85 mt-1 leading-relaxed">
                                    {tip.text || 'Dica sendo adicionada pelo Rogi e Ketherin em breve.'}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {stopTab === 'onde_ficamos' && (
                          <div className="space-y-4">
                            {(selectedStop.lodgings || []).length === 0 ? (
                              <div className="p-8 rounded-2xl bg-[#FBF5E6] border border-dashed border-[#1F393D]/25 text-center space-y-2">
                                <BedDouble className="w-8 h-8 mx-auto text-[#357F9E]" />
                                <p className="text-sm font-bold text-[#1F393D]">
                                  Espaço aberto para hospedagens parceiras em {selectedStop.city}
                                </p>
                                <p className="text-xs text-[#2F3E3D]/75 max-w-md mx-auto">
                                  Conhece uma pousada, hostel ou camping incrível nessa região? Indique ou anuncie no Skate Nômade!
                                </p>
                              </div>
                            ) : (
                              <div className="grid sm:grid-cols-2 gap-4">
                                {selectedStop.lodgings.map((lod) => (
                                  <button
                                    key={lod.id}
                                    type="button"
                                    onClick={() =>
                                      setSelectedLodging({
                                        lodging: lod,
                                        destinationTitle: selectedStop.title,
                                      })
                                    }
                                    className="text-left rounded-2xl overflow-hidden bg-[#FBF5E6] border border-[#1F393D]/16 hover:border-[#357F9E] transition-all shadow-xs hover:shadow-md cursor-pointer flex flex-col"
                                  >
                                    <div className="relative h-44 bg-[#1F393D] overflow-hidden">
                                      {lod.image ? (
                                        <img
                                          src={lod.image}
                                          alt={lod.name}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#FBF5E6]/60">
                                          <Home className="w-8 h-8" />
                                        </div>
                                      )}
                                    </div>
                                    <div className="p-4 flex-1 flex flex-col">
                                      <p className="text-[11px] font-semibold text-[#357F9E]">
                                        {lod.type}
                                        {lod.stayedHere ? ' · Ficamos aqui' : ''}
                                      </p>
                                      <h4 className="text-base font-bold text-[#1F393D] mt-0.5">
                                        {lod.name}
                                      </h4>
                                      <p className="text-xs text-[#2F3E3D]/80 mt-1.5 line-clamp-2 flex-1">
                                        {lod.shortDescription}
                                      </p>
                                      {lod.subscriberPerk && (
                                        <p className="mt-3 text-[11px] font-semibold text-[#1F393D] inline-flex items-center gap-1">
                                          <Tag className="w-3 h-3 text-[#357F9E]" />
                                          {lod.subscriberPerk}
                                        </p>
                                      )}
                                      <span className="mt-3 text-xs font-bold text-[#357F9E]">
                                        Ver detalhes e contatos →
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {stopTab === 'videos' && (
                          <div className="flex flex-wrap gap-3">
                            {sanitizeExternalUrl(selectedStop.youtubeUrl) && (
                              <a
                                href={sanitizeExternalUrl(selectedStop.youtubeUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D63B2F] text-white text-sm font-bold hover:bg-[#B9291E] transition-colors"
                              >
                                <Youtube className="w-4 h-4" />
                                Assistir no YouTube
                                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                              </a>
                            )}
                            {sanitizeExternalUrl(selectedStop.instagramUrl) && (
                              <a
                                href={sanitizeExternalUrl(selectedStop.instagramUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-sm font-bold hover:bg-[#2F3E3D] transition-colors"
                              >
                                <Instagram className="w-4 h-4" />
                                Ver Reels / Post no Instagram
                                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                              </a>
                            )}
                            {!selectedStop.youtubeUrl && !selectedStop.instagramUrl && (
                              <p className="text-sm text-[#2F3E3D]/70">
                                Links de vídeos desta parada serão adicionados em breve.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.article>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* TAB 2: HOSPEDAGENS PARCEIRAS */}
            {clubTab === 'hospedagens' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#357F9E]">Guia de Apoios Locais</p>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#1F393D]">
                      Onde Ficamos & Hospedagens Parceiras
                    </h2>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#2F3E3D]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={lodgingSearch}
                      onChange={(e) => setLodgingSearch(e.target.value)}
                      placeholder="Buscar por cidade ou nome..."
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-xs text-[#1F393D]"
                    />
                  </div>
                </div>

                {allLodgings.length === 0 ? (
                  <div className="p-10 rounded-3xl bg-white border border-[#1F393D]/12 text-center text-sm text-[#2F3E3D]/75">
                    Nenhuma hospedagem encontrada para essa busca.
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {allLodgings.map(({ lodging, destination }) => (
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
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: SALA "PERGUNTE PRO ROGI" */}
            {clubTab === 'pergunta_rogi' && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-semibold text-[#357F9E]">Espaço Exclusivo de Assinantes</p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#1F393D]">
                    Sala Pergunte pro Rogi
                  </h2>
                  <p className="text-sm text-[#2F3E3D]/80 mt-1 max-w-2xl">
                    Tire dúvidas diretas sobre rotas, skate, equipamentos, como viajar com pouco e bastidores da jornada. As respostas ficam salvas aqui como acervo para toda a comunidade.
                  </p>
                </div>

                {/* Ask Form */}
                <form
                  onSubmit={handleSendQuestion}
                  className="rounded-3xl bg-white border border-[#1F393D]/15 p-5 sm:p-6 space-y-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="text-sm font-bold text-[#1F393D] flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#357F9E]" />
                      Mande sua pergunta para o Rogi & Ketherin
                    </label>
                    <select
                      value={newQuestionTopic}
                      onChange={(e) => setNewQuestionTopic(e.target.value as DiaryQuestionTopic)}
                      className="px-3 py-1.5 rounded-xl bg-[#FBF5E6] border border-[#1F393D]/20 text-xs font-semibold text-[#1F393D]"
                    >
                      {(Object.keys(QUESTION_TOPIC_META) as DiaryQuestionTopic[]).map((topic) => (
                        <option key={topic} value={topic}>
                          {QUESTION_TOPIC_META[topic].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    placeholder="Ex: Qual mochila ou capa de chuva vocês recomendam para trechos longos?"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FBF5E6] border border-[#1F393D]/20 text-sm text-[#1F393D]"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={sendingQuestion}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#357F9E] hover:bg-[#2C6C87] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {sendingQuestion ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      Publicar pergunta
                    </button>
                  </div>
                </form>

                {/* Topic Filters */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setTopicFilter('todos')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      topicFilter === 'todos'
                        ? 'bg-[#1F393D] text-[#FBF5E6]'
                        : 'bg-white border border-[#1F393D]/15 text-[#2F3E3D]'
                    }`}
                  >
                    Todas ({questions.length})
                  </button>
                  {(Object.keys(QUESTION_TOPIC_META) as DiaryQuestionTopic[]).map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setTopicFilter(topic)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        topicFilter === topic
                          ? 'bg-[#1F393D] text-[#FBF5E6]'
                          : 'bg-white border border-[#1F393D]/15 text-[#2F3E3D]'
                      }`}
                    >
                      {QUESTION_TOPIC_META[topic].label}
                    </button>
                  ))}
                </div>

                {/* Q&A List */}
                <div className="space-y-4">
                  {filteredQuestions.map((q) => {
                    const topicMeta = QUESTION_TOPIC_META[q.topic] || QUESTION_TOPIC_META.geral;
                    return (
                      <article
                        key={q.id}
                        className="rounded-3xl bg-white border border-[#1F393D]/14 p-5 sm:p-6 space-y-3.5 shadow-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-[#357F9E]">
                              {topicMeta.label} · Pergunta de {q.authorName}
                              {q.pinned ? ' · Fixada' : ''}
                            </p>
                            <h3 className="text-base font-bold text-[#1F393D] leading-snug">
                              {q.question}
                            </h3>
                          </div>

                          {isAdmin && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleTogglePinQuestion(q)}
                                title="Fixar pergunta"
                                className={`p-2 rounded-lg cursor-pointer ${
                                  q.pinned
                                    ? 'bg-[#E8B84B]/25 text-[#1F393D]'
                                    : 'hover:bg-[#1F393D]/8 text-[#2F3E3D]/60'
                                }`}
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteQuestion(q.id)}
                                title="Excluir pergunta"
                                className="p-2 rounded-lg hover:bg-red-50 text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        {q.answer ? (
                          <div className="rounded-2xl bg-[#FBF5E6] border border-[#357F9E]/25 p-4">
                            <p className="text-xs font-bold text-[#357F9E] inline-flex items-center gap-1.5 mb-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {q.answeredBy || 'Rogi · Skate Nômade'}
                            </p>
                            <p className="text-sm text-[#2F3E3D] leading-relaxed whitespace-pre-line">
                              {q.answer}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-[#2F3E3D]/60 italic">
                            Aguardando resposta do Rogi & Ketherin...
                          </p>
                        )}

                        {isAdmin && (
                          <div className="pt-2 flex flex-col sm:flex-row gap-2">
                            <input
                              value={replyDrafts[q.id] || ''}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              placeholder={
                                q.answer
                                  ? 'Atualizar resposta...'
                                  : 'Escreva a resposta como Rogi & Ketherin...'
                              }
                              className="flex-1 px-3.5 py-2 rounded-xl bg-[#FBF5E6] border border-[#1F393D]/20 text-xs text-[#1F393D]"
                            />
                            <button
                              type="button"
                              disabled={replyingId === q.id}
                              onClick={() => handleAnswerQuestion(q)}
                              className="px-4 py-2 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-bold hover:bg-[#2F3E3D] whitespace-nowrap cursor-pointer"
                            >
                              {replyingId === q.id ? 'Salvando...' : 'Responder'}
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sponsors Strip always visible inside the Club */}
            <NomadeSponsorsStrip
              settings={settings}
              brands={brandsPreview}
              onBecomeSponsor={() => onNavigate('querofazerparte')}
            />
          </>
        )}
      </main>

      <NomadeLodgingModal
        lodging={selectedLodging?.lodging || null}
        destinationTitle={selectedLodging?.destinationTitle}
        onClose={() => setSelectedLodging(null)}
      />

      <NomadeDestinationEditor
        open={editorOpen}
        initial={editingStop}
        nextOrder={sortedStops.length + 1}
        onClose={() => setEditorOpen(false)}
        onSaved={(saved) => {
          setDestinations((prev) => {
            const exists = prev.some((p) => p.id === saved.id);
            const base = saved.isCurrentLocation
              ? prev.map((p) => ({ ...p, isCurrentLocation: false }))
              : prev;
            return exists ? base.map((p) => (p.id === saved.id ? saved : p)) : [...base, saved];
          });
          setSelectedStopId(saved.id);
        }}
        onDeleted={(id) => {
          setDestinations((prev) => prev.filter((p) => p.id !== id));
          setSelectedStopId(null);
        }}
      />
    </div>
  );
};
