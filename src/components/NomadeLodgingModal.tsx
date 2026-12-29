import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  MapPin,
  Instagram,
  Globe,
  CheckCircle2,
  Tag,
  MessageCircle,
  ExternalLink,
  Home,
} from 'lucide-react';
import { DiaryLodging } from '../types';
import { buildInstagramUrl, buildWhatsAppUrl, sanitizeExternalUrl } from '../utils/brDate';
import { WhatsAppIcon } from './WhatsAppIcon';

interface NomadeLodgingModalProps {
  lodging: DiaryLodging | null;
  destinationTitle?: string;
  onClose: () => void;
}

export const NomadeLodgingModal: React.FC<NomadeLodgingModalProps> = ({
  lodging,
  destinationTitle,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {lodging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#0E1D1F]/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FBF5E6] border-2 border-[#1F393D]/20 shadow-2xl"
          >
            {/* Cover Photo */}
            <div className="relative h-56 sm:h-64 w-full bg-[#1F393D] overflow-hidden">
              {lodging.image ? (
                <img
                  src={lodging.image}
                  alt={lodging.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#FBF5E6]/70 gap-2">
                  <Home className="w-10 h-10" />
                  <span className="text-sm font-medium">{lodging.type}</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F393D]/85 via-[#1F393D]/25 to-transparent" />

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar detalhes da hospedagem"
                className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-[#1F393D]/85 text-[#FBF5E6] border border-white/25 flex items-center justify-center hover:bg-[#1F393D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute bottom-4 left-5 right-5">
                <p className="text-xs font-medium text-[#E8B84B] tracking-wide mb-1">
                  {lodging.type}
                  {destinationTitle ? ` · ${destinationTitle}` : ''}
                </p>
                <h3 className="text-2xl font-bold text-[#FBF5E6] leading-tight">
                  {lodging.name}
                </h3>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-5 text-[#2F3E3D]">
              {/* Status Line (unboxed clean editorial text) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#1F393D]">
                {lodging.stayedHere && (
                  <span className="inline-flex items-center gap-1.5 text-[#1F393D] font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-[#357F9E]" />
                    Ficamos aqui na estrada
                  </span>
                )}
                {lodging.address && (
                  <span className="inline-flex items-center gap-1.5 text-[#2F3E3D]/80">
                    <MapPin className="w-3.5 h-3.5 text-[#D63B2F]" />
                    {lodging.address}
                  </span>
                )}
              </div>

              {lodging.subscriberPerk && (
                <div className="rounded-2xl bg-[#357F9E]/12 border border-[#357F9E]/30 p-4 flex items-start gap-3">
                  <Tag className="w-4 h-4 text-[#357F9E] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-[#1F393D]">Benefício Skate Nômade</p>
                    <p className="text-sm text-[#2F3E3D] mt-0.5">{lodging.subscriberPerk}</p>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-sm font-bold text-[#1F393D] mb-1.5">Sobre o local</h4>
                <p className="text-sm leading-relaxed text-[#2F3E3D]/90 whitespace-pre-line">
                  {lodging.fullDescription || lodging.shortDescription}
                </p>
              </div>

              {lodging.priceRange && (
                <p className="text-xs text-[#2F3E3D]/70 border-t border-[#1F393D]/12 pt-3">
                  Referência: <strong className="text-[#1F393D]">{lodging.priceRange}</strong>
                </p>
              )}

              {/* Direct Contact Actions */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                {lodging.whatsapp && (
                  <a
                    href={buildWhatsAppUrl(
                      lodging.whatsapp,
                      `Olá! Vi a indicação da ${lodging.name} no Diário Skate Nômade e gostaria de informações sobre hospedagem!`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F393D] text-[#FBF5E6] text-xs font-semibold hover:bg-[#2F3E3D] transition-colors flex-1 min-w-[160px]"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-[#4ADE80]" />
                    Reservar no WhatsApp
                  </a>
                )}

                {lodging.instagram && (
                  <a
                    href={buildInstagramUrl(lodging.instagram)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#1F393D]/25 text-[#1F393D] text-xs font-semibold hover:bg-[#1F393D]/8 transition-colors flex-1 min-w-[140px]"
                  >
                    <Instagram className="w-4 h-4" />
                    Instagram
                  </a>
                )}

                {lodging.website && (
                  <a
                    href={sanitizeExternalUrl(lodging.website)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#1F393D]/25 text-[#1F393D] text-xs font-semibold hover:bg-[#1F393D]/8 transition-colors flex-1 min-w-[130px]"
                  >
                    <Globe className="w-4 h-4" />
                    Site oficial
                    <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                  </a>
                )}

                {!lodging.whatsapp && !lodging.instagram && !lodging.website && (
                  <p className="text-xs text-[#2F3E3D]/65 inline-flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5" />
                    Adicione WhatsApp, Instagram ou site deste parceiro no painel de gestão.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
