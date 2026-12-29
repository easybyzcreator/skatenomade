import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { BusinessCategory, CommunitySettings } from '../types';

export const DEFAULT_COMMUNITY_SETTINGS: CommunitySettings = {
  brandName: 'Skate Nômade',
  slogan: 'Rodando o mundo de skate. Histórias reais, rotas da estrada e liberdade sobre rodas.',
  slug: 'skate-nomade',
  logo: '/icon-512.png',
  backgroundImage: '',
  primaryColor: '#357F9E',
  buttonColor: '#1F393D',
  glassColor: '#FBF5E6',
  textColor: '#2F3E3D',
  categoryTextColor: '#357F9E',
  brandTextColor: '#1F393D',
  detailsColor: '#4D9BBB',
  darkMode: false,
  adminWhatsapp: '',
  instagramUrl: 'https://instagram.com/skate.nomade',
  introEnabled: false,
  introTitle: 'Skate Nômade',
  introSubtitle: 'Diário de Bordo sobre Rodas',
  introDescription:
    'Explore o mapa das nossas viagens pelo Brasil e América do Sul, descubra hospedagens parceiras e entre para o Diário Skate Nômade.',
  introButtonText: 'EXPLORAR MAPA',
  introBottomText: 'SKATE NÔMADE · GUIA & DIÁRIO DE VIAGEM',
  siteHeroBadge: 'DIÁRIO & COMUNIDADE SKATE NÔMADE',
  siteHeroTitle: 'Liberdade na estrada, propósito no peito e histórias reais sobre rodas.',
  siteHeroSubtitle:
    'Do Brasil até Ushuaia, o Skate Nômade reúne mapas, dicas práticas de estrada, hospedagens parceiras e encontros com quem acredita em viajar com pouco e viver de verdade.',
  siteAboutTitle: 'Mais que um diário de viagem: um mapa vivo de experiências e parcerias',
  siteAboutText:
    'Aqui você acompanha nossa rota pelo mundo, conhece pousadas e locais incríveis onde nos hospedamos, acessa dicas exclusivas no Clube e pode conversar diretamente com o Rogi.',
  siteMembersCountLabel: '+182 mil seguidores na estrada',
  sitePillarsTitle: 'Como funciona o ecossistema Skate Nômade',
  siteCtaTitle: 'Quer acompanhar de perto o Diário Skate Nômade?',
  siteCtaText:
    'Assinantes desbloqueiam todas as dicas exclusivas da estrada, custos reais, descontos em hospedagens e a sala de perguntas com o Rogi.',
  showcaseSubtitle:
    'Explore o mapa da nossa jornada, conheça hospedagens parceiras abertas a todo mundo e desbloqueie o Diário completo no Clube.',
  showcaseJoinLabel: 'Quero ser assinante',
  footerButtonsEnabled: false,
  footerBtn1Enabled: false,
  footerBtn1Label: 'ROTA ATUAL',
  footerBtn1Image: '',
  footerBtn2Enabled: false,
  footerBtn2Label: 'DIÁRIO',
  footerBtn2Image: '',
  asaasMonthlyPrice: 14.9,
  asaasToleranceDays: 5,
  asaasEnabled: false,
};

export const DEFAULT_BUSINESS_CATEGORIES: BusinessCategory[] = [
  { id: 'cat_beleza', title: 'Beleza & Estética', order: 1, active: true },
  { id: 'cat_gastronomia', title: 'Gastronomia & Confeitaria', order: 2, active: true },
  { id: 'cat_saude', title: 'Saúde & Bem-Estar', order: 3, active: true },
  { id: 'cat_moda', title: 'Moda & Acessórios', order: 4, active: true },
  { id: 'cat_negocios', title: 'Consultoria & Negócios', order: 5, active: true },
  { id: 'cat_marketing', title: 'Marketing & Digital', order: 6, active: true },
  { id: 'cat_casa', title: 'Casa & Decoração', order: 7, active: true },
  { id: 'cat_educacao', title: 'Educação & Mentoria', order: 8, active: true },
  { id: 'cat_eventos', title: 'Eventos & Fotografia', order: 9, active: true },
  { id: 'cat_servicos', title: 'Serviços Profissionais', order: 10, active: true },
];

let seedPromise: Promise<void> | null = null;

/**
 * Ensures initial community settings and default Brazilian business categories exist in Firestore
 * on first boot of `skate-nomade` without overwriting user-customized data.
 */
export async function ensureCommunitySeed(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    try {
      const settingsRef = doc(db, 'configuracoes', 'geral');
      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) {
        await setDoc(settingsRef, DEFAULT_COMMUNITY_SETTINGS);
      }

      const catsSnap = await getDocs(collection(db, 'categorias'));
      if (catsSnap.empty) {
        await Promise.all(
          DEFAULT_BUSINESS_CATEGORIES.map((cat) => setDoc(doc(db, 'categorias', cat.id), cat))
        );
      }
    } catch (err) {
      console.warn('[communitySeed] Seed skipped or awaiting Firestore rules:', err);
    }
  })();
  return seedPromise;
}
