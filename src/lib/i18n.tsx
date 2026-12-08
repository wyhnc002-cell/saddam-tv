"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "ar" | "fr";

const dict: Record<string, { ar: string; fr: string }> = {
  appName: { ar: "SADDAM", fr: "SADDAM" },
  tagline: { ar: "تطبيقك الذهبي للمشاهدة", fr: "Votre app dorée de streaming" },
  skipIntro: { ar: "تخطي", fr: "Passer" },
  navHome: { ar: "الرئيسية", fr: "Accueil" },
  navTv: { ar: "بث مباشر", fr: "TV" },
  navMovies: { ar: "أفلام", fr: "Films" },
  navSeries: { ar: "مسلسلات", fr: "Séries" },
  navSettings: { ar: "الإعدادات", fr: "Réglages" },
  navAccount: { ar: "حسابي", fr: "Compte" },
  navAdmin: { ar: "الأدمين", fr: "Admin" },
  search: { ar: "بحث", fr: "Rechercher" },
  searchPh: { ar: "ابحث عن عنوان...", fr: "Titre..." },
  play: { ar: "تشغيل", fr: "Lecture" },
  moreInfo: { ar: "المزيد", fr: "Plus d'infos" },
  close: { ar: "إغلاق", fr: "Fermer" },
  cancel: { ar: "إلغاء", fr: "Annuler" },
  copy: { ar: "نسخ", fr: "Copier" },
  copied: { ar: "تم النسخ", fr: "Copié" },
  loading: { ar: "جارِ التحميل...", fr: "Chargement..." },
  retry: { ar: "إعادة المحاولة", fr: "Réessayer" },
  error: { ar: "حدث خطأ", fr: "Erreur" },
  days: { ar: "يوم", fr: "jours" },
  daysLeft: { ar: "يوم متبقي", fr: "jours restants" },
  version: { ar: "الإصدار", fr: "Version" },
  device: { ar: "الجهاز", fr: "Appareil" },
  expire: { ar: "تنتهي في", fr: "Expire le" },
  identifier: { ar: "المعرّف", fr: "Identifiant" },
  code: { ar: "رمز التفعيل", fr: "Code d'activation" },
  activate: { ar: "تفعيل", fr: "Activer" },
  scanQr: { ar: "مسح رمز QR", fr: "Scanner un QR code" },
  scanQrDesc: {
    ar: "وجّه الكاميرا نحو رمز QR الذي أرسله لك الأدمين",
    fr: "Dirigez la caméra vers le QR code envoyé par l'admin",
  },
  activateDesc: {
    ar: "أدخل رمز التفعيل أو امسح رمز QR لفتح التطبيق",
    fr: "Saisissez votre code ou scannez le QR code pour déverrouiller",
  },
  getCodes: {
    ar: "رموز التفعيل والاشتراكات تُرسل من الأدمين فقط على شكل رمز QR",
    fr: "Codes et abonnements sont envoyés par l'admin en QR code",
  },
  invalidCode: { ar: "رمز غير صالح", fr: "Code invalide" },
  usedCode: { ar: "هذا الرمز مستعمل من قبل", fr: "Code déjà utilisé" },
  expiredSub: { ar: "انتهى الاشتراك", fr: "Abonnement expiré" },
  recharge: { ar: "شحن الحساب", fr: "Recharger mon compte" },
  rechargeDesc: {
    ar: "أضف مدة إلى اشتراكك برمز جديد — المدة تُضاف لتاريخ الانتهاء",
    fr: "Ajoutez du temps avec un code — la durée s'ajoute à l'expiration",
  },
  connect: { ar: "ربط اشتراك Xtream", fr: "Connecter un abonnement" },
  connectDesc: {
    ar: "امسح رمز QR للاشتراك أو أدخل بيانات الخادم يدوياً",
    fr: "Scannez le QR de l'abonnement ou saisissez le serveur",
  },
  disconnect: { ar: "قطع الربط", fr: "Déconnecter" },
  portal: { ar: "رابط الخادم", fr: "URL du portail" },
  username: { ar: "المستخدم", fr: "Utilisateur" },
  password: { ar: "كلمة السر", fr: "Mot de passe" },
  label: { ar: "التسمية", fr: "Libellé" },
  note: { ar: "ملاحظة", fr: "Note" },
  duration: { ar: "المدة (أيام)", fr: "Durée (jours)" },
  count: { ar: "العدد", fr: "Quantité" },
  linkedSub: { ar: "اشتراك مرفق (اختياري)", fr: "Abonnement lié (option)" },
  none: { ar: "بدون", fr: "Aucun" },
  create: { ar: "إنشاء", fr: "Créer" },
  delete: { ar: "حذف", fr: "Supprimer" },
  status: { ar: "الحالة", fr: "Statut" },
  unused: { ar: "غير مستعمل", fr: "Non utilisé" },
  activeSub: { ar: "نشط", fr: "Actif" },
  redeemedAt: { ar: "تاريخ التفعيل", fr: "Activé le" },
  createdAt: { ar: "تاريخ الإنشاء", fr: "Créé le" },
  qr: { ar: "رمز QR", fr: "QR code" },
  categories: { ar: "التصنيفات", fr: "Catégories" },
  channels: { ar: "القنوات", fr: "Chaînes" },
  all: { ar: "الكل", fr: "Toutes" },
  favorites: { ar: "المفضلة", fr: "Favoris" },
  popularChannels: { ar: "قنوات شائعة", fr: "Chaînes populaires" },
  popularMovies: { ar: "أفلام شائعة", fr: "Films populaires" },
  popularSeries: { ar: "مسلسلات شائعة", fr: "Séries populaires" },
  featured: { ar: "مميز اليوم", fr: "À la une" },
  noData: { ar: "لا توجد بيانات", fr: "Aucune donnée" },
  needConnect: {
    ar: "اربط اشتراك Xtream Codes لمشاهدة المحتوى",
    fr: "Connectez un abonnement Xtream Codes pour voir le contenu",
  },
  episodes: { ar: "الحلقات", fr: "Épisodes" },
  season: { ar: "الموسم", fr: "Saison" },
  live: { ar: "مباشر", fr: "DIRECT" },
  installApp: { ar: "تحميل التطبيق", fr: "Installer l'app" },
  installDesc: {
    ar: "ثبّت SADDAM على الهاتف أو التلفاز: من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق». على تلفاز أندرويد افتح المتصفح وأدخل رابط الموقع ثم ثبّته من القائمة.",
    fr: "Sur téléphone/TV : ouvrez le site dans le navigateur puis « Ajouter à l'écran d'accueil » / « Installer l'application ».",
  },
  installNow: { ar: "تثبيت التطبيق الآن", fr: "Installer maintenant" },
  language: { ar: "اللغة", fr: "Langue" },
  general: { ar: "عام", fr: "Général" },
  simpleHome: { ar: "واجهة بسيطة (أزرار كبيرة)", fr: "Accueil simple (grands boutons)" },
  simpleHomeDesc: {
    ar: "استبدال الرئيسية بأزرار كبيرة: بث، أفلام، مسلسلات",
    fr: "Grands boutons TV, Films, Séries au lieu de la une",
  },
  helpKeys: { ar: "إظهار شريط المساعدة", fr: "Afficher l'aide des touches" },
  helpKeysDesc: {
    ar: "شريط مفاتيح التنقل أسفل الشاشة",
    fr: "Barre de touches en bas des pages",
  },
  clearData: { ar: "مسح بيانات الجهاز", fr: "Effacer les données" },
  clearDataDesc: {
    ar: "حذف الجلسة والمفضلة من هذا الجهاز",
    fr: "Supprime session et favoris de cet appareil",
  },
  adminLogin: { ar: "دخول الأدمين", fr: "Connexion admin" },
  adminDesc: {
    ar: "لوحة الأدمين: إنشاء رموز التفعيل والاشتراكات كرموز QR",
    fr: "Console admin : codes d'activation et abonnements en QR",
  },
  login: { ar: "دخول", fr: "Se connecter" },
  logoutAdmin: { ar: "خروج", fr: "Déconnexion" },
  changePass: { ar: "تغيير كلمة السر", fr: "Changer le mot de passe" },
  newPassword: { ar: "كلمة السر الجديدة", fr: "Nouveau mot de passe" },
  security: { ar: "الأمان", fr: "Sécurité" },
  activations: { ar: "رموز التفعيل", fr: "Codes d'activation" },
  subscriptions: { ar: "اشتراكات Xtream", fr: "Abonnements Xtream" },
  github: { ar: "ربط GitHub", fr: "Liaison GitHub" },
  githubDesc: {
    ar: "اربط مشروع SADDAM بحسابك على GitHub وانشره كتطبيق حقيقي",
    fr: "Liez le projet SADDAM à votre compte GitHub et publiez-le",
  },
  tokenPh: { ar: "الصق Personal Access Token", fr: "Collez un Personal Access Token" },
  verify: { ar: "تحقق", fr: "Vérifier" },
  connectedAs: { ar: "متصل باسم", fr: "Connecté en tant que" },
  repoName: { ar: "اسم المستودع", fr: "Nom du dépôt" },
  createRepo: { ar: "إنشاء مستودع", fr: "Créer le dépôt" },
  privateRepo: { ar: "خاص", fr: "Privé" },
  commands: { ar: "أوامر الدفع", fr: "Commandes push" },
  deployGuide: { ar: "دليل النشر الكامل", fr: "Guide de déploiement" },
  keyCats: { ar: "تصنيفات", fr: "Catégories" },
  keyChans: { ar: "قنوات", fr: "Chaînes" },
  keyOpen: { ar: "فتح", fr: "Ouvrir" },
  keyBack: { ar: "رجوع", fr: "Retour" },
  keyMenu: { ar: "القائمة", fr: "Menu" },
  subscriptionActive: { ar: "اشتراك نشط", fr: "Abonnement actif" },
  catalogUpdated: { ar: "تحديث الكتالوج", fr: "Catalogue mis à jour" },
  screens: { ar: "شاشات التشغيل", fr: "Lectures en cours" },
  myProfile: { ar: "ملفي", fr: "Mon profil" },
  accountSettings: { ar: "إعدادات الحساب", fr: "Réglages du compte" },
  preferences: { ar: "التفضيلات", fr: "Préférences" },
  exitApp: { ar: "خروج", fr: "Quitter" },
  cameraErr: {
    ar: "تعذر فتح الكاميرا — أدخل الرمز يدوياً",
    fr: "Caméra indisponible — saisissez le code",
  },
  waitingQr: { ar: "بانتظار رمز QR...", fr: "En attente du QR code..." },
  saved: { ar: "تم الحفظ", fr: "Enregistré" },
  siteUrl: { ar: "الرابط العام للتطبيق", fr: "URL publique du site" },
  siteUrlDesc: {
    ar: "يُضمَّن داخل رموز QR — عند المسح يفتح الموقع ويفعّل تلقائياً",
    fr: "Inclus dans les QR codes : le scan ouvre le site et active seul",
  },
  flashActivated: { ar: "تم التفعيل عبر الرابط بنجاح", fr: "Activation via le lien réussie" },
  flashXtream: { ar: "تم حفظ اشتراك Xtream من الرابط", fr: "Abonnement Xtream enregistré via le lien" },
  flashUsed: { ar: "هذا الرمز مستعمل من قبل", fr: "Code déjà utilisé" },
  flashBad: { ar: "الرابط غير صالح", fr: "Lien invalide" },
  tokenSaved: { ar: "التوكن محفوظ في السيرفر", fr: "Token enregistré côté serveur" },
  pushDesc: {
    ar: "بعد حفظ التوكن نفّذ من مجلد المشروع: bash scripts/push-github.sh — ينشئ المستودع ويرفع كل الكود تلقائياً",
    fr: "Après le token : lancez bash scripts/push-github.sh — crée le dépôt et pousse tout le code",
  },
  opTab: { ar: "المشغل", fr: "Opérateur" },
  opDesc: {
    ar: "سيرفر Xtream حقيقي باسمك: قنواتك، أفلامك ومشتركيك — يرتبط بيه أي تطبيق IPTV",
    fr: "Un vrai serveur Xtream à votre nom : chaînes, films et abonnés",
  },
  opPortal: { ar: "رابط المشغل", fr: "URL opérateur" },
  importM3u: { ar: "استيراد قائمة M3U", fr: "Importer une liste M3U" },
  addChannel: { ar: "إضافة قناة", fr: "Ajouter une chaîne" },
  addVod: { ar: "إضافة فيلم", fr: "Ajouter un film" },
  createSub: { ar: "إنشاء مشترك", fr: "Créer un abonné" },
  subsList: { ar: "المشتركون", fr: "Abonnés" },
  chansList: { ar: "القنوات", fr: "Chaînes" },
  vodList: { ar: "الأفلام", fr: "Films" },
  channelName: { ar: "اسم القناة", fr: "Nom de la chaîne" },
  channelUrl: { ar: "رابط البث (m3u8)", fr: "URL du flux (m3u8)" },
  channelGroup: { ar: "المجموعة", fr: "Groupe" },
  vodName: { ar: "اسم الفيلم", fr: "Nom du film" },
  vodUrl: { ar: "رابط الفيلم (mp4)", fr: "URL du film (mp4)" },
  subDays: { ar: "مدة الاشتراك (أيام)", fr: "Durée (jours)" },
  opPortalHint: {
    ar: "مشغل SADDAM الداخلي: الرابط = موقعك/operator + مستخدم وكلمة سر من تبويب المشغل",
    fr: "Opérateur SADDAM interne : URL = votresite/operator + identifiants de l'onglet Opérateur",
  },
  step1: { ar: "الأدمين ينشئ الرمز", fr: "L'admin crée le code" },
  step2: { ar: "توصّلو للزبون ويمسحو", fr: "Envoyé au client qui scanne" },
  step3: { ar: "الموقع يفتح ويفعّل وحده", fr: "Le site s'ouvre et active seul" },
};

type Ctx = { lang: Lang; dir: "rtl" | "ltr"; t: (k: keyof typeof dict | string) => string; setLang: (l: Lang) => void };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  useEffect(() => {
    const saved = (typeof localStorage !== "undefined" && localStorage.getItem("saddam_lang")) as Lang | null;
    if (saved === "ar" || saved === "fr") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("saddam_lang", l);
  }, []);
  const t = useCallback((k: string) => dict[k]?.[lang] ?? k, [lang]);
  const value = useMemo<Ctx>(() => ({ lang, dir: lang === "ar" ? "rtl" : "ltr", t, setLang }), [lang, t, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n outside provider");
  return ctx;
}
