import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Save,
  Plus,
  Trash2,
  MapPin,
  Home,
  Loader2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DiaryDestination,
  DiaryLodging,
  DiaryRoadCondition,
  DiaryTouristSpot,
} from '../types';
import { ROAD_CONDITION_META } from '../utils/diaryDefaults';
import { compressToSquareWebP1080 } from '../utils/imageCompressor';
import { api } from '../services/apiClient';

interface NomadeDestinationEditorProps {
  open: boolean;
  initial: DiaryDestination | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: (dest: DiaryDestination) => void;
  onDeleted?: (id: string) => void;
}

const EMPTY_FORM = (nextOrder: number): Omit<DiaryDestination, 'id' | 'createdAt' | 'updatedAt'> => ({
  order: nextOrder,
  title: '',
  city: '',
  stateOrRegion: '',
  country: 'Brasil',
  countryCode: 'BR',
  routeGroup: 'Rota Brasil',
  lat: -23.5505,
  lng: -46.6333,
  visitedDateLabel: '2026',
  kmMarker: 0,
  roadCondition: 'bom',
  isCurrentLocation: false,
  coverImage: '',
  publicTeaser: '',
  storyText: '',
  tipsFood: '',
  tipsSafety: '',
  tipsBudget: '',
  tipsWeather: '',
  highlights: [],
  touristSpots: [],
  lodgings: [],
  youtubeUrl: '',
  instagramUrl: '',
  active: true,
});

export const NomadeDestinationEditor: React.FC<NomadeDestinationEditorProps> = ({
  open,
  initial,
  nextOrder,
  onClose,
  onSaved,
  onDeleted,
}) => {
  const [form, setForm] = useState(EMPTY_FORM(nextOrder));
  const [highlightsText, setHighlightsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        order: initial.order,
        title: initial.title,
        city: initial.city,
        stateOrRegion: initial.stateOrRegion || '',
        country: initial.country,
        countryCode: initial.countryCode,
        routeGroup: initial.routeGroup,
        lat: initial.lat,
        lng: initial.lng,
        visitedDateLabel: initial.visitedDateLabel,
        kmMarker: initial.kmMarker ?? 0,
        roadCondition: initial.roadCondition,
        isCurrentLocation: Boolean(initial.isCurrentLocation),
        coverImage: initial.coverImage || '',
        publicTeaser: initial.publicTeaser || '',
        storyText: initial.storyText || '',
        tipsFood: initial.tipsFood || '',
        tipsSafety: initial.tipsSafety || '',
        tipsBudget: initial.tipsBudget || '',
        tipsWeather: initial.tipsWeather || '',
        highlights: initial.highlights || [],
        touristSpots: initial.touristSpots || [],
        lodgings: initial.lodgings || [],
        youtubeUrl: initial.youtubeUrl || '',
        instagramUrl: initial.instagramUrl || '',
        active: initial.active !== false,
      });
      setHighlightsText((initial.highlights || []).join(', '));
    } else {
      setForm(EMPTY_FORM(nextOrder));
      setHighlightsText('');
    }
  }, [open, initial, nextOrder]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const res = await compressToSquareWebP1080(file, 175_000);
      setForm((prev) => ({ ...prev, coverImage: res.dataUrl }));
      toast.success('Imagem de capa pronta!');
    } catch {
      toast.error('Erro ao processar imagem.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleLodgingImageUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressToSquareWebP1080(file, 150_000);
      setForm((prev) => {
        const next = [...prev.lodgings];
        next[idx] = { ...next[idx], image: res.dataUrl };
        return { ...prev, lodgings: next };
      });
      toast.success('Foto da hospedagem atualizada!');
    } catch {
      toast.error('Erro ao enviar foto.');
    }
  };

  const addSpot = () => {
    const spot: DiaryTouristSpot = {
      id: `sp_${Date.now()}`,
      name: '',
      description: '',
      costInfo: '',
      bestTime: '',
    };
    setForm((prev) => ({ ...prev, touristSpots: [...prev.touristSpots, spot] }));
  };

  const addLodging = () => {
    const lodging: DiaryLodging = {
      id: `lod_${Date.now()}`,
      name: '',
      type: 'Pousada / Hostel',
      stayedHere: true,
      image: '',
      shortDescription: '',
      fullDescription: '',
      address: `${form.city}${form.stateOrRegion ? `, ${form.stateOrRegion}` : ''}`,
      priceRange: '',
      subscriberPerk: '',
      whatsapp: '',
      instagram: '',
      website: '',
    };
    setForm((prev) => ({ ...prev, lodgings: [...prev.lodgings, lodging] }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.city.trim()) {
      toast.error('Preencha pelo menos o título da parada e a cidade.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        highlights: highlightsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        touristSpots: form.touristSpots.filter((s) => s.name.trim()),
        lodgings: form.lodgings.filter((l) => l.name.trim()),
      };
      const res = initial
        ? await api.diaryUpdateDestination(initial.id, payload)
        : await api.diaryCreateDestination(payload);
      toast.success(initial ? 'Parada atualizada no mapa!' : 'Nova parada adicionada ao mapa!');
      onSaved(res.destination);
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar destino.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initial || !onDeleted) return;
    setSaving(true);
    try {
      await api.diaryDeleteDestination(initial.id);
      toast.success('Parada removida do mapa.');
      onDeleted(initial.id);
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir parada.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#0E1D1F]/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.form
            onSubmit={handleSave}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FBF5E6] border-2 border-[#1F393D]/20 shadow-2xl text-[#2F3E3D]"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 px-6 py-4 bg-[#1F393D] text-[#FBF5E6] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-5 h-5 text-[#E8B84B]" />
                <h3 className="text-lg font-bold">
                  {initial ? `Editar parada: ${initial.city}` : 'Nova parada no Mapa-Múndi'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Título da Parada *</label>
                  <input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex: Florianópolis"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Cidade *</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Ex: Florianópolis"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Estado / Região</label>
                  <input
                    value={form.stateOrRegion}
                    onChange={(e) => setForm({ ...form, stateOrRegion: e.target.value })}
                    placeholder="Ex: SC"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">País</label>
                  <input
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    placeholder="Brasil"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">
                    Latitude (ex: -27.5954)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">
                    Longitude (ex: -48.5480)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Ordem na Rota</label>
                  <input
                    type="number"
                    value={form.order}
                    onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">KM Acumulado</label>
                  <input
                    type="number"
                    value={form.kmMarker ?? 0}
                    onChange={(e) => setForm({ ...form, kmMarker: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Grupo / Trecho</label>
                  <input
                    value={form.routeGroup}
                    onChange={(e) => setForm({ ...form, routeGroup: e.target.value })}
                    placeholder="Ex: Rota Brasil, POA → Ushuaia"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Condição da Estrada</label>
                  <select
                    value={form.roadCondition}
                    onChange={(e) =>
                      setForm({ ...form, roadCondition: e.target.value as DiaryRoadCondition })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  >
                    {(Object.keys(ROAD_CONDITION_META) as DiaryRoadCondition[]).map((k) => (
                      <option key={k} value={k}>
                        {ROAD_CONDITION_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-semibold text-[#1F393D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isCurrentLocation)}
                  onChange={(e) => setForm({ ...form, isCurrentLocation: e.target.checked })}
                  className="w-4 h-4 accent-[#D63B2F]"
                />
                Marcar como &ldquo;Onde estamos agora&rdquo; (pin vermelho pulsante no mapa)
              </label>

              {/* Cover photo */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1F393D]">Foto de Capa</label>
                <div className="flex flex-wrap items-center gap-3">
                  {form.coverImage && (
                    <img
                      src={form.coverImage}
                      alt="Capa"
                      className="w-24 h-16 rounded-xl object-cover border border-[#1F393D]/20"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#1F393D]/25 text-xs font-semibold cursor-pointer hover:bg-[#1F393D]/5">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCover ? 'Processando...' : 'Enviar foto'}
                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Texts */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">
                    Resumo Público (exibido na Vitrine Aberta)
                  </label>
                  <textarea
                    rows={2}
                    value={form.publicTeaser}
                    onChange={(e) => setForm({ ...form, publicTeaser: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">
                    Relato Exclusivo do Diário (somente assinantes)
                  </label>
                  <textarea
                    rows={4}
                    value={form.storyText}
                    onChange={(e) => setForm({ ...form, storyText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">
                    Destaques (separados por vírgula)
                  </label>
                  <input
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    placeholder="Ex: Mirante, Praia, Pôr do sol"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F393D]/20 text-sm"
                  />
                </div>
              </div>

              {/* Road Tips */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Onde comer barato</label>
                  <textarea
                    rows={2}
                    value={form.tipsFood}
                    onChange={(e) => setForm({ ...form, tipsFood: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#1F393D]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Segurança</label>
                  <textarea
                    rows={2}
                    value={form.tipsSafety}
                    onChange={(e) => setForm({ ...form, tipsSafety: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#1F393D]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Orçamento / Economia</label>
                  <textarea
                    rows={2}
                    value={form.tipsBudget}
                    onChange={(e) => setForm({ ...form, tipsBudget: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#1F393D]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Clima & Equipamento</label>
                  <textarea
                    rows={2}
                    value={form.tipsWeather}
                    onChange={(e) => setForm({ ...form, tipsWeather: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#1F393D]/20 text-xs"
                  />
                </div>
              </div>

              {/* Links */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Link do vídeo no YouTube</label>
                  <input
                    value={form.youtubeUrl}
                    onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                    placeholder="https://youtube.com/..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#1F393D]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1F393D] mb-1">Link do Post/Reels no Instagram</label>
                  <input
                    value={form.instagramUrl}
                    onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#1F393D]/20 text-xs"
                  />
                </div>
              </div>

              {/* Tourist Spots */}
              <div className="space-y-3 border-t border-[#1F393D]/15 pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#1F393D]">Pontos Turísticos Visitados</h4>
                  <button
                    type="button"
                    onClick={addSpot}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#357F9E] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar ponto
                  </button>
                </div>
                {form.touristSpots.map((spot, idx) => (
                  <div key={spot.id} className="p-3.5 rounded-2xl bg-white border border-[#1F393D]/15 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        value={spot.name}
                        onChange={(e) => {
                          const next = [...form.touristSpots];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setForm({ ...form, touristSpots: next });
                        }}
                        placeholder="Nome do ponto turístico"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            touristSpots: form.touristSpots.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={spot.description}
                      onChange={(e) => {
                        const next = [...form.touristSpots];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setForm({ ...form, touristSpots: next });
                      }}
                      placeholder="Descrição curta"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs"
                    />
                  </div>
                ))}
              </div>

              {/* Lodgings / Partner Spaces */}
              <div className="space-y-3 border-t border-[#1F393D]/15 pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Home className="w-4 h-4 text-[#357F9E]" />
                    <h4 className="text-sm font-bold text-[#1F393D]">
                      Onde Ficamos / Hospedagens Parceiras (abertas na Vitrine)
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={addLodging}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1F393D] text-[#FBF5E6] text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nova hospedagem
                  </button>
                </div>

                {form.lodgings.map((lod, idx) => (
                  <div key={lod.id} className="p-4 rounded-2xl bg-white border border-[#1F393D]/15 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        value={lod.name}
                        onChange={(e) => {
                          const next = [...form.lodgings];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setForm({ ...form, lodgings: next });
                        }}
                        placeholder="Nome da pousada / hostel / restaurante"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            lodgings: form.lodgings.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        value={lod.type}
                        onChange={(e) => {
                          const next = [...form.lodgings];
                          next[idx] = { ...next[idx], type: e.target.value };
                          setForm({ ...form, lodgings: next });
                        }}
                        placeholder="Tipo (Hostel, Pousada, Camping)"
                        className="px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs"
                      />
                      <input
                        value={lod.whatsapp || ''}
                        onChange={(e) => {
                          const next = [...form.lodgings];
                          next[idx] = { ...next[idx], whatsapp: e.target.value };
                          setForm({ ...form, lodgings: next });
                        }}
                        placeholder="WhatsApp (com DDD)"
                        className="px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs"
                      />
                      <input
                        value={lod.instagram || ''}
                        onChange={(e) => {
                          const next = [...form.lodgings];
                          next[idx] = { ...next[idx], instagram: e.target.value };
                          setForm({ ...form, lodgings: next });
                        }}
                        placeholder="Instagram (@perfil ou link)"
                        className="px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs"
                      />
                      <input
                        value={lod.subscriberPerk || ''}
                        onChange={(e) => {
                          const next = [...form.lodgings];
                          next[idx] = { ...next[idx], subscriberPerk: e.target.value };
                          setForm({ ...form, lodgings: next });
                        }}
                        placeholder="Desconto p/ assinantes (opcional)"
                        className="px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={lod.shortDescription}
                      onChange={(e) => {
                        const next = [...form.lodgings];
                        next[idx] = {
                          ...next[idx],
                          shortDescription: e.target.value,
                          fullDescription: e.target.value,
                        };
                        setForm({ ...form, lodgings: next });
                      }}
                      placeholder="Descrição da hospedagem / experiência"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#FBF5E6] border border-[#1F393D]/15 text-xs"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={lod.stayedHere}
                          onChange={(e) => {
                            const next = [...form.lodgings];
                            next[idx] = { ...next[idx], stayedHere: e.target.checked };
                            setForm({ ...form, lodgings: next });
                          }}
                          className="accent-[#357F9E]"
                        />
                        Exibir selo &ldquo;Ficamos aqui!&rdquo;
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#1F393D]/20 text-[11px] font-semibold cursor-pointer hover:bg-[#1F393D]/5">
                        <Upload className="w-3 h-3" />
                        Foto da hospedagem
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleLodgingImageUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="sticky bottom-0 px-6 py-4 bg-[#F4EAD2] border-t border-[#1F393D]/15 flex flex-wrap items-center justify-between gap-3">
              <div>
                {initial && onDeleted && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-100/70 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir parada
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-[#1F393D]/25 text-xs font-semibold text-[#1F393D] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-semibold hover:bg-[#2F3E3D] cursor-pointer"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Salvar no mapa
                </button>
              </div>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
