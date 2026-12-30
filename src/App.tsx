import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type SyntheticEvent,
} from "react";
import { BureauSanctionsTab } from "./components/BureauSanctionsTab";
import { BadgeRadie, SanctionsGate } from "./components/SanctionsGate";
import { verifierEmailRadie } from "./lib/sanctionsSync";
import {
  EVENEMENTS_INIT,
  type Evenement,
  type NiveauSanction,
  type Sexe,
  type StatutAdherent,
} from "./data/clubData";
import { supabase, type ProfilAuth, type RoleCompte } from "./lib/supabase";
import { AuthModal } from "./components/AuthModal";
import { TopTab } from "./components/TopTab";
import { TopInterclubTab, type JoueurClubOption } from "./components/TopInterclubTab";
import { PokerSolverWidget } from "./components/PokerSolverWidget";
import {
  BureauTab,
  type FormMembreBureau,
  type JoueurDecouverteItem,
  type ProfilBureauItem,
  type SousBureau,
  type StatutEtenduBureau,
} from "./components/BureauTab";
import {
  calculerPointsSoiree,
  dateProchainJeudiFormatee,
  moisJeudiDepuisIso,
  prochainJeudiIsoParis,
  trierClassementJour,
  type JoueurJeudiLive,
} from "./lib/jeudiLive";
import {
  chargerJoueursJeudiDb,
  desinscrireJoueurJeudiDb,
  inscrireJoueurJeudiDb,
  majStatutJoueurJeudiDb,
} from "./lib/jeudiLiveSync";
import {
  chargerInscriptionsAgendaDb,
  supprimerInscriptionAgendaDb,
  upsertInscriptionAgendaDb,
  type AgendaInscriptionDb,
} from "./lib/agendaSync";
import {
  chargerResultatsInterclubDb,
  enregistrerResultatInterclubDb,
  supprimerResultatInterclubDb,
  type ResultatInterclub,
} from "./lib/interclubSync";
import {
  CAPITAL_INITIAL_GACHETTE,
  CAVE_MAX_GACHETTE,
  calculerCaveAutoriseeGachette,
  chargerStacksGachetteDb,
  enregistrerStackGachetteDb,
  type StackGachette,
} from "./lib/gachetteSync";

type Onglet = "accueil" | "calendrier" | "classements" | "club" | "profil" | "bureau";
type ModeSession = "bureau" | "membre" | "inscription";
type SousTop = "championnat" | "gachette" | "interclub";
type SousBureauVue = "membres" | "sanctions";
type SousClub =
  | "discussions"
  | "programme"
  | "esprit"
  | "reglement"
  | "boutique"
  | "medias"
  | "partenaires";
type FiltreAgenda = "tous" | "regulier" | "gachette" | "interclub" | "main_event";
type CategorieDiscussion = "discussion" | "tournoi_voisin" | "bon_plan";
type SexeCommande = "Homme" | "Femme" | "Unisexe";
type TailleCommande = "XS" | "S" | "M" | "L" | "XL" | "XXL" | "Taille unique";

type CleMarque =
  | "facebook"
  | "instagram"
  | "assoconnect"
  | "killtilt"
  | "texapoker"
  | "arenapokercamp"
  | "casinopompadour";

interface LigneCommandeBoutique {
  id: string;
  produit: string;
  sexe: SexeCommande;
  taille: TailleCommande;
  quantite: number;
}

interface MessageClub {
  id: string;
  auteurId: string | null;
  auteur: string;
  categorie: CategorieDiscussion;
  titre?: string;
  contenu: string;
  dateLieu?: string;
  lien?: string;
  creeLe: string;
  createdAtIso: string;
  likes: number;
}

interface PartenaireClub {
  cle: CleMarque;
  nom: string;
  role: string;
  description: string;
  url: string;
  cta: string;
}

interface VuesOnglets {
  accueil: string;
  calendrier: string;
  classements: string;
  club: string;
  bureau: string;
}

interface AlertesPersistantes {
  accueil: number;
  calendrier: number;
  club: number;
  bureau: number;
}

interface ProfilSupabase extends ProfilBureauItem {
  motif_radiation?: string | null;
}

const VERSION_ASSETS = "2026-12-29-2";
const CAVE_JEUDI_GACHETTE = CAVE_MAX_GACHETTE;
const CAPITAL_SAISON_GACHETTE = CAPITAL_INITIAL_GACHETTE;

const LIENS_CLUB = {
  facebook: "https://www.facebook.com/opc.since2009",
  instagram: "https://www.instagram.com/opcteamgollum/",
  assoconnect:
    "https://officiel-poker-club-19.assoconnect.com/collect/description/741212-e-adhesion-saison-2026-2027-club-opc-poker",
  statutsPdf: "/statuts-opc.pdf",
  reglementPdf: "/OPC_reglement_interieur.pdf",
  guideMembresPdf: "/guide_membres_opc19.pdf",
  annexeBureauPdf: "/annexe_bureau_opc19.pdf",
  espritImg: "/esprit-club.png",
  boutiqueImg: "/boutique-opc.png",
  programmeImg: "/programme-opc.png",
};

const SOURCES_LOGOS: Record<CleMarque, { primary: string; fallback: string; badge: string }> = {
  facebook: {
    primary: "https://cdn.simpleicons.org/facebook/1877F2",
    fallback: "https://www.google.com/s2/favicons?domain=facebook.com&sz=128",
    badge: "from-blue-500/45 to-sky-400/35 border-sky-200/60",
  },
  instagram: {
    primary: "https://cdn.simpleicons.org/instagram/E4405F",
    fallback: "https://www.google.com/s2/favicons?domain=instagram.com&sz=128",
    badge: "from-pink-500/45 via-amber-400/35 to-indigo-500/45 border-pink-200/60",
  },
  assoconnect: {
    primary: "https://www.google.com/s2/favicons?domain=assoconnect.com&sz=128",
    fallback: "/opc-badge.png",
    badge: "from-cyan-400/45 to-blue-600/40 border-cyan-200/60",
  },
  killtilt: {
    primary: "https://www.google.com/s2/favicons?domain=kill-tilt.fr&sz=128",
    fallback: "/opc-badge.png",
    badge: "from-sky-400/45 to-indigo-500/40 border-sky-200/60",
  },
  texapoker: {
    primary: "https://www.google.com/s2/favicons?domain=texapoker.net&sz=128",
    fallback: "/opc-badge.png",
    badge: "from-amber-400/45 to-orange-500/40 border-amber-200/60",
  },
  arenapokercamp: {
    primary: "https://www.google.com/s2/favicons?domain=arenapokercamp.com&sz=128",
    fallback: "/opc-badge.png",
    badge: "from-emerald-400/45 to-sky-500/40 border-emerald-200/60",
  },
  casinopompadour: {
    primary: "https://www.google.com/s2/favicons?domain=casino-pompadour.fr&sz=128",
    fallback: "/opc-badge.png",
    badge: "from-fuchsia-500/40 to-blue-600/45 border-fuchsia-200/60",
  },
};

const PRODUITS_BOUTIQUE = [
  "Veste sans manche",
  "Coupe-vent (léger et respirant)",
  "Chemisette (Polo)",
  "Casquette (ajustable)",
];

const PROGRAMME_SPORTIF_26_27 = [
  { titre: "Championnat CIM — Phase 1", date: "Jeu. 10 sept. au jeu. 17 déc. 2026 (15 journées)" },
  { titre: "Tournoi Bounty", date: "Sam. 19 déc. 2026 à 20h00" },
  { titre: "Championnat CIM — Phase 2", date: "Jeu. 7 janv. au jeu. 3 juin 2027 (22 journées)" },
  { titre: "Main Event", date: "Sam. 10 avril 2027" },
  { titre: "Rattrapage", date: "Sam. 5 juin 2027" },
  { titre: "Table Finale", date: "Dim. 13 juin 2027" },
  { titre: "Assemblée Générale 2027", date: "Dim. 27 juin 2027" },
];

const INTERCLUB_MANCHES = [
  "25 oct. 2026 : Brive",
  "29 nov. 2026 : OPC",
  "10 janv. 2027 : Meyssac",
  "21 févr. 2027 : Les Lotois",
  "Finale : Date à définir",
];

const PARTENAIRES_CLUB: PartenaireClub[] = [
  {
    cle: "killtilt",
    nom: "Kill Tilt",
    role: "Formation & communauté poker",
    description:
      "La référence francophone pour progresser au poker : vidéos stratégiques gratuites, guides complets, masterclass et communauté active pour affûter son jeu.",
    url: "https://www.kill-tilt.fr/",
    cta: "Découvrir Kill Tilt",
  },
  {
    cle: "texapoker",
    nom: "Texapoker",
    role: "Circuits & tournois live",
    description:
      "L'un des principaux organisateurs de tournois de poker live en France et en Europe : calendriers des festivals, étapes régionales et structures officielles.",
    url: "https://www.texapoker.net/fr/",
    cta: "Voir le calendrier Texapoker",
  },
  {
    cle: "arenapokercamp",
    nom: "Arena Poker Camp",
    role: "Stages & coaching immersif",
    description:
      "Des stages poker tout compris animés par des coachs reconnus pour vivre une expérience conviviale, revoir sa stratégie et franchir un cap aux tables.",
    url: "https://arenapokercamp.com/",
    cta: "Visiter Arena Poker Camp",
  },
  {
    cle: "casinopompadour",
    nom: "Casino de Pompadour",
    role: "Lieu de jeu & sorties club",
    description:
      "Le casino voisin pour nos sorties Team Gollum et soirées live : tables de jeux, animations, restauration et ambiance conviviale à deux pas de la Corrèze.",
    url: "https://www.casino-pompadour.fr/",
    cta: "Accéder au Casino de Pompadour",
  },
];

const TEXTES_EPREUVES: Record<Exclude<FiltreAgenda, "tous">, { titre: string; texte: string }> = {
  regulier: {
    titre: "Déroulement — Championnat Régulier (Jeudi soir)",
    texte:
      "Tournoi hebdomadaire du club comptant pour le classement général mensuel et annuel. L'inscription est synchronisée avec la page d'Accueil : dès que tu t'inscris ici ou sur l'Accueil, tu apparais dans le tableau du jour. Le Bureau gère les éliminations en direct.",
  },
  gachette: {
    titre: "Déroulement — La Gachette (Cave max 5 000 / jeudi — Capital 20 000)",
    texte:
      "Capital saisonnier de 20 000 jetons : chaque jeudi, 5 000 jetons maximum (ou le reste exact de ton stack) sont déduits dès l'inscription. À ta sortie, saisis tes jetons restants (ou 0) : ils sont ajoutés à ton stack total.",
  },
  interclub: {
    titre: "Sous-dossier Interclub — Pré-inscriptions",
    texte:
      "Rencontres entre clubs partenaires sur plusieurs étapes. Les pré-inscriptions apparaissent sous chaque épreuve en attente de validation par le Bureau.",
  },
  main_event: {
    titre: "Sous-dossier Main Event — Pré-inscriptions",
    texte:
      "Grand tournoi de la saison. Les pré-inscriptions apparaissent sous l'épreuve en attente de validation par le Bureau.",
  },
};

const META_CATEGORIE: Record<
  CategorieDiscussion,
  { label: string; emoji: string; badgeClass: string; actifClass: string }
> = {
  discussion: {
    label: "Discussion",
    emoji: "💬",
    badgeClass: "border-sky-200/70 bg-sky-500/35 text-white",
    actifClass:
      "border-sky-200/80 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-[0_8px_18px_-6px_rgba(14,165,233,0.7)] ring-1 ring-inset ring-white/35",
  },
  tournoi_voisin: {
    label: "Tournoi voisin",
    emoji: "🃏",
    badgeClass: "border-indigo-200/70 bg-indigo-500/35 text-indigo-100",
    actifClass:
      "border-indigo-200/80 bg-gradient-to-b from-indigo-400 to-slate-700 text-white shadow-[0_8px_18px_-6px_rgba(99,102,241,0.65)] ring-1 ring-inset ring-white/30",
  },
  bon_plan: {
    label: "Bon plan / Covoit",
    emoji: "🚗",
    badgeClass: "border-rose-200/75 bg-rose-500/35 text-rose-100",
    actifClass:
      "border-rose-200/80 bg-gradient-to-b from-rose-400 via-rose-500 to-red-600 text-white shadow-[0_8px_18px_-6px_rgba(244,63,94,0.7)] ring-1 ring-inset ring-white/35",
  },
};

const FOND_PAR_ONGLET: Record<Onglet, string> = {
  accueil:
    "radial-gradient(ellipse 90% 70% at 50% 10%, rgba(56,189,248,0.52) 0%, rgba(14,90,195,0.8) 55%, rgba(9,35,82,0.92) 100%), url('/fond-connexion-opc.jpg')",
  calendrier:
    "radial-gradient(ellipse 90% 70% at 50% 12%, rgba(14,165,233,0.52) 0%, rgba(12,76,158,0.8) 58%, rgba(8,36,84,0.92) 100%), url('/fond-connexion-opc.jpg')",
  classements:
    "radial-gradient(ellipse 90% 70% at 50% 12%, rgba(56,189,248,0.5) 0%, rgba(24,84,182,0.8) 58%, rgba(11,32,78,0.92) 100%), url('/fond-connexion-opc.jpg')",
  club:
    "radial-gradient(ellipse 85% 70% at 50% 16%, #38BDF8 0%, #1D75F2 44%, #0E56B8 78%, #CFE4FF 100%)",
  profil:
    "radial-gradient(ellipse 90% 70% at 50% 12%, rgba(59,130,246,0.52) 0%, rgba(16,68,154,0.8) 58%, rgba(9,30,72,0.92) 100%), url('/fond-connexion-opc.jpg')",
  bureau:
    "radial-gradient(ellipse 85% 70% at 50% 18%, #2589FF 0%, #0E56B8 50%, #1A4280 84%, #CFE4FF 100%)",
};

const PROFIL_SELECT =
  "id, email, role, statut, sanction, asso_connect_ok, photo_url, prenom, nom, pseudo, telephone, age, sexe, motif_radiation, archive_classement";

function normaliserRole(role: unknown): RoleCompte {
  if (role === "admin") return "admin";
  if (role === "bureau") return "bureau";
  return "membre";
}

function formaterDeltaJetons(delta: number): string {
  const signe = delta > 0 ? "+" : delta < 0 ? "-" : "";
  return `${signe}${Math.abs(delta).toLocaleString("fr-FR")}`;
}

function formaterDateCourteClub(iso: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mapperMessageClubRow(row: Record<string, unknown>): MessageClub {
  const createdAtIso = String(row.created_at || new Date().toISOString());
  return {
    id: String(row.id),
    auteurId: row.auteur_id ? String(row.auteur_id) : null,
    auteur: String(row.auteur_pseudo || "Membre"),
    categorie: (row.categorie as CategorieDiscussion) || "discussion",
    titre: row.titre ? String(row.titre) : undefined,
    contenu: String(row.contenu || ""),
    dateLieu: row.date_lieu ? String(row.date_lieu) : undefined,
    lien: row.lien ? String(row.lien) : undefined,
    likes: typeof row.likes === "number" ? row.likes : 0,
    createdAtIso,
    creeLe: formaterDateCourteClub(createdAtIso),
  };
}

function liseresEpreuve(type: Evenement["type"]): string {
  switch (type) {
    case "regulier":
      return "border-l-4 border-l-amber-400";
    case "interclub":
      return "border-l-4 border-l-emerald-400";
    case "main_event":
      return "border-l-4 border-l-cyan-300";
    default:
      return "border-l-4 border-l-purple-400";
  }
}

function IconeClubModerne({ cle }: { cle: SousClub }) {
  const common = "h-5 w-5 stroke-[2.2]";
  switch (cle) {
    case "discussions":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 10h8M8 14h5" strokeLinecap="round" />
        </svg>
      );
    case "programme":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={common}>
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M5 7H3a2 2 0 0 0 2 2M19 7h2a2 2 0 0 1-2 2" />
        </svg>
      );
    case "esprit":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={common}>
          <path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z" />
          <path d="M9.5 12.5l1.8 1.8 3.4-3.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "reglement":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" strokeLinecap="round" />
        </svg>
      );
    case "boutique":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={common}>
          <path d="M6 7h12l-1 13H7L6 7z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
      );
    case "medias":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={common}>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </svg>
      );
    case "partenaires":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
  }
}

function LogoMarque({ cle, nom }: { cle: CleMarque; nom: string }) {
  const cfg = SOURCES_LOGOS[cle];
  const [src, setSrc] = useState(cfg.primary);
  const [echecFinal, setEchecFinal] = useState(false);

  return (
    <div
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border bg-gradient-to-br ${cfg.badge} p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-sm`}
      aria-label={nom}
      title={nom}
    >
      {echecFinal ? (
        <span className="text-xs font-black tracking-tight text-white">
          {nom.slice(0, 3).toUpperCase()}
        </span>
      ) : (
        <img
          src={src}
          alt={`Logo ${nom}`}
          className="h-full w-full object-contain"
          onError={() => {
            if (src !== cfg.fallback) {
              setSrc(cfg.fallback);
            } else {
              setEchecFinal(true);
            }
          }}
        />
      )}
    </div>
  );
}

function ImageClub({ src, alt, label }: { src: string; alt: string; label: string }) {
  const [erreur, setErreur] = useState(false);
  const urlVersionnee = `${src}?v=${VERSION_ASSETS}`;

  if (erreur) {
    return (
      <div className="space-y-2 rounded-2xl border border-amber-300/45 bg-[#0A2548] p-4 text-center text-xs text-amber-100">
        <p className="font-bold">Visuel « {label} » indisponible</p>
        <p className="text-sky-200">Chemin testé : {src}</p>
        <a
          href={urlVersionnee}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-lg bg-amber-300 px-3 py-1.5 font-extrabold text-slate-950"
        >
          Tester le fichier en direct →
        </a>
      </div>
    );
  }

  return (
    <img
      src={urlVersionnee}
      alt={alt}
      loading="eager"
      onError={() => setErreur(true)}
      className="w-full object-cover"
    />
  );
}

function HorlogeAccueilCompacte() {
  const [maintenant, setMaintenant] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setMaintenant(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const heureParis = useMemo(
    () =>
      new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(maintenant),
    [maintenant],
  );

  const jourParis = useMemo(
    () =>
      new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        weekday: "short",
        day: "2-digit",
        month: "short",
      }).format(maintenant),
    [maintenant],
  );

  return (
    <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-sky-200/50 bg-[#0A2444]/95 px-3 py-1 text-[11px] text-sky-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
      <span className="font-semibold capitalize">{jourParis}</span>
      <span className="font-mono font-bold text-white">{heureParis}</span>
    </div>
  );
}

function BandeauOfficielPokerClub() {
  return (
    <div className="pointer-events-none relative mx-auto mb-3 w-full max-w-md select-none overflow-visible pt-2">
      <svg
        viewBox="0 0 420 36"
        className="mx-auto h-7 w-72 overflow-visible text-sky-200/90"
        aria-hidden="true"
      >
        <path
          d="M12 22 L95 10 L145 27 L215 7 L285 25 L345 11 L408 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="animate-pulse"
        />
        <path
          d="M162 4 L154 18 L171 18 L160 34"
          fill="none"
          stroke="#fde68a"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <div className="-rotate-3 rounded-2xl border border-amber-300/45 bg-gradient-to-r from-blue-500/35 via-[#0F3C78]/85 to-sky-400/35 px-4 py-2 text-center shadow-lg shadow-blue-950/50 backdrop-blur-sm">
        <p className="bg-gradient-to-r from-amber-200 via-white to-sky-200 bg-clip-text text-xl font-black italic tracking-[0.12em] text-transparent drop-shadow sm:text-2xl">
          OFFICIEL POKER CLUB
        </p>
      </div>
    </div>
  );
}

function EcranConnexionDirect({
  onNotifier,
  onOuvrirInscriptionModal,
}: {
  onNotifier: (msg: string) => void;
  onOuvrirInscriptionModal: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const soumettreConnexion = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setInfo(null);
    setChargement(true);

    const emailPropre = email.trim();
    const statutRadie = await verifierEmailRadie(emailPropre);
    if (statutRadie.estRadie) {
      setChargement(false);
      setErreur(`Compte radié : connexion refusée. Motif : ${statutRadie.motif}`);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: emailPropre,
      password,
    });

    setChargement(false);
    if (error) {
      setErreur(`Connexion impossible : ${error.message}`);
      return;
    }
    onNotifier("Connexion réussie.");
  };

  const resetMotDePasse = async () => {
    setErreur(null);
    setInfo(null);
    if (!email.trim()) {
      setErreur("Saisis ton adresse e-mail avant de demander la réinitialisation.");
      return;
    }
    setChargement(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    setChargement(false);
    if (error) {
      setErreur(`Erreur : ${error.message}`);
      return;
    }
    setInfo("Lien de réinitialisation envoyé si le compte existe.");
  };

  return (
    <div
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0E4FA8] bg-cover bg-center text-slate-100"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(37,137,255,0.16) 0%, rgba(14,79,168,0.25) 48%, rgba(10,48,110,0.72) 78%, rgba(235,244,255,0.92) 100%), url('/fond-connexion-opc.jpg')",
      }}
    >
      <header className="relative z-10 flex items-center justify-between border-b border-sky-200/25 bg-[#0D3870]/80 px-4 py-3 text-slate-100 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <img
            src="/opc-badge.png"
            alt="Logo OPC 19"
            className="h-9 w-9 rounded-full border border-sky-200/60 object-cover"
          />
          <div>
            <p className="text-xs font-black tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
              OPC 19 • TEAM GOLLUM
            </p>
            <p className="text-[10px] text-sky-200">Espace réservé aux membres</p>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col justify-end px-4 pb-10 pt-72">
        <form
          onSubmit={soumettreConnexion}
          className="w-full space-y-3.5 rounded-3xl border border-sky-200/40 bg-[#113C73]/90 p-5 text-left text-slate-100 shadow-[0_22px_45px_rgba(4,19,44,0.65)] ring-1 ring-inset ring-white/15 backdrop-blur-md"
        >
          <p className="text-center text-sm font-black tracking-[0.14em] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
            ♠️ CONNEXION
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-sky-100">
              Adresse e-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="prenom.nom@exemple.com"
              className="w-full rounded-xl border border-sky-200/30 bg-[#0A264E]/85 px-3.5 py-2.5 text-sm text-white placeholder:text-sky-300/60 outline-none focus:border-amber-300"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-sky-100">
              Mot de passe
            </label>
            <div className="relative">
              <input
                type={afficherMdp ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-sky-200/30 bg-[#0A264E]/85 py-2.5 pl-3.5 pr-16 text-sm text-white placeholder:text-sky-300/60 outline-none focus:border-amber-300"
              />
              <button
                type="button"
                onClick={() => setAfficherMdp((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-sky-100 hover:bg-white/10"
              >
                {afficherMdp ? "Masquer" : "Voir"}
              </button>
            </div>
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                onClick={resetMotDePasse}
                className="text-[11px] font-medium text-sky-100 underline-offset-2 hover:text-amber-200 hover:underline"
              >
                Mot de passe oublié ?
              </button>
            </div>
          </div>

          {erreur && (
            <p className="rounded-xl border border-rose-400/40 bg-rose-950/70 px-3 py-2 text-xs text-rose-200">
              {erreur}
            </p>
          )}
          {info && (
            <p className="rounded-xl border border-emerald-400/40 bg-emerald-950/70 px-3 py-2 text-xs text-emerald-200">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={chargement}
            className="w-full rounded-xl bg-gradient-to-b from-[#F5D076] via-[#E5B44C] to-[#C88E26] py-3 text-sm font-black text-slate-950 shadow-lg shadow-blue-950/40 transition hover:brightness-105 disabled:opacity-60"
          >
            {chargement ? "Connexion..." : "Se connecter"}
          </button>

          <button
            type="button"
            onClick={onOuvrirInscriptionModal}
            className="w-full rounded-xl border border-sky-200/35 bg-sky-400/15 py-2.5 text-xs font-bold text-white transition hover:bg-sky-400/25"
          >
            Créer un compte / Devenir membre
          </button>
        </form>
      </main>

      <footer className="relative z-10 py-3 text-center text-[11px] font-semibold text-sky-950">
        Association Officiel Poker Club • Corrèze (19) • Team Gollum
      </footer>
    </div>
  );
}

function estEvenementGachette(ev: Evenement): boolean {
  return String(ev.type) === "gachette" || ev.titre.toLowerCase().includes("gachette");
}

function lireStockage<T>(cle: string, valeurDefaut: T): T {
  try {
    const raw = localStorage.getItem(cle);
    return raw ? (JSON.parse(raw) as T) : valeurDefaut;
  } catch {
    return valeurDefaut;
  }
}

function heureJeudiParisMs(dateIso: string, heure: number, minute: number): number {
  const [y, m, d] = dateIso.split("-").map(Number);
  const utcCandidate = Date.UTC(y, (m || 1) - 1, d || 1, heure, minute, 0);
  const parisOffsetMinutes = (() => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Paris",
      timeZoneName: "shortOffset",
    }).formatToParts(new Date(utcCandidate));
    const tz = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT+1";
    const match = tz.match(/GMT([+-]\d{1,2})(?::(\d{2}))?/i);
    if (!match) return 60;
    const h = Number(match[1]);
    const min = Number(match[2] || 0);
    return h * 60 + (h >= 0 ? min : -min);
  })();
  return utcCandidate - parisOffsetMinutes * 60 * 1000;
}

export default function App() {
  const [profilAuth, setProfilAuth] = useState<ProfilAuth | null>(null);
  const [profilDb, setProfilDb] = useState<ProfilSupabase | null>(null);
  const [profilsBureau, setProfilsBureau] = useState<ProfilSupabase[]>([]);
  const [joueursDecouverte, setJoueursDecouverte] = useState<JoueurDecouverteItem[]>([]);
  const [verificationSession, setVerificationSession] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<"connexion" | "inscription">("connexion");

  const [editionProfil, setEditionProfil] = useState(false);
  const [sauvegardeEnCours, setSauvegardeEnCours] = useState(false);
  const [formProfil, setFormProfil] = useState({
    prenom: "",
    nom: "",
    pseudo: "",
    telephone: "",
    age: "",
    sexe: "Homme" as Sexe,
  });

  const [sousBureauVue, setSousBureauVue] = useState<SousBureauVue>("membres");
  const [sousBureau, setSousBureau] = useState<SousBureau>("en_attente");
  const [rechercheMembre, setRechercheMembre] = useState("");
  const [membreSelectionneId, setMembreSelectionneId] = useState<string | null>(null);
  const [editionMembreBureau, setEditionMembreBureau] = useState(false);
  const [formMembreBureau, setFormMembreBureau] = useState<FormMembreBureau>({
    prenom: "",
    nom: "",
    pseudo: "",
    telephone: "",
    age: "",
    sexe: "Homme",
  });

  const [vues, setVues] = useState<VuesOnglets>(() =>
    lireStockage<VuesOnglets>("opc-vues-onglets-v1", {
      accueil: "",
      calendrier: "",
      classements: "",
      club: "",
      bureau: "",
    }),
  );

  const [alertesPersistantes, setAlertesPersistantes] = useState<AlertesPersistantes>(() =>
    lireStockage<AlertesPersistantes>("opc-alertes-non-lues-v1", {
      accueil: 0,
      calendrier: 0,
      club: 0,
      bureau: 0,
    }),
  );

  const lienInscriptionInitial = useMemo(
    () => new URLSearchParams(window.location.search).get("inscription") === "1",
    [],
  );

  const [modeSession, setModeSession] = useState<ModeSession>(
    lienInscriptionInitial ? "inscription" : "membre",
  );
  const [onglet, setOnglet] = useState<Onglet>("accueil");
  const ongletRef = useRef<Onglet>(onglet);
  ongletRef.current = onglet;

  const [sousTop, setSousTop] = useState<SousTop>("championnat");
  const [resultatsInterclub, setResultatsInterclub] = useState<ResultatInterclub[]>([]);
  const [stacksGachette, setStacksGachette] = useState<StackGachette[]>([]);
  const [cavesSessionGachette, setCavesSessionGachette] = useState<Record<string, number>>(() =>
    lireStockage<Record<string, number>>("opc-gachette-cave-session-v1", {}),
  );

  const [evenements, setEvenements] = useState<Evenement[]>(() =>
    lireStockage("opc-evenements-v2", EVENEMENTS_INIT),
  );
  const [inscriptionsAgendaDb, setInscriptionsAgendaDb] = useState<AgendaInscriptionDb[]>([]);
  const [tournoiCibleBureau, setTournoiCibleBureau] = useState<string>(
    () => EVENEMENTS_INIT[0]?.id ?? "",
  );

  const [messagesClub, setMessagesClub] = useState<MessageClub[]>([]);
  const [chargementDiscussions, setChargementDiscussions] = useState(false);
  const [publicationEnCours, setPublicationEnCours] = useState(false);
  const [nouveauMsgClub, setNouveauMsgClub] = useState({
    categorie: "discussion" as CategorieDiscussion,
    titre: "",
    contenu: "",
    dateLieu: "",
    lien: "",
  });

  const [lignesCommande, setLignesCommande] = useState<LigneCommandeBoutique[]>(() =>
    lireStockage<LigneCommandeBoutique[]>("opc-commande-boutique-v1", [
      { id: "cmd-1", produit: "Chemisette (Polo)", sexe: "Homme", taille: "L", quantite: 1 },
    ]),
  );
  const [brouillonCmd, setBrouillonCmd] = useState<{
    produit: string;
    sexe: SexeCommande;
    taille: TailleCommande;
    quantite: number;
  }>({
    produit: PRODUITS_BOUTIQUE[0],
    sexe: "Homme",
    taille: "L",
    quantite: 1,
  });

  const [filtre, setFiltre] = useState<FiltreAgenda>("tous");
  const [sousClub, setSousClub] = useState<SousClub>("discussions");
  const [message, setMessage] = useState<string | null>(null);
  const timerMessage = useRef<number | null>(null);

  const [joueursJeudiLive, setJoueursJeudiLive] = useState<JoueurJeudiLive[]>(() =>
    lireStockage("opc-jeudi-live-v1", []),
  );
  const [gachetteSortieOuverte, setGachetteSortieOuverte] = useState(false);
  const [stackSortieInput, setStackSortieInput] = useState("0");

  const [form, setForm] = useState({
    nom: "",
    prenom: "",
    pseudo: "",
    age: "30",
    sexe: "Homme" as Sexe,
    telephone: "",
    email: "",
    photoUrl: "",
    assoConnectOk: true,
  });

  useEffect(() => localStorage.setItem("opc-evenements-v2", JSON.stringify(evenements)), [evenements]);
  useEffect(
    () => localStorage.setItem("opc-jeudi-live-v1", JSON.stringify(joueursJeudiLive)),
    [joueursJeudiLive],
  );
  useEffect(() => localStorage.setItem("opc-vues-onglets-v1", JSON.stringify(vues)), [vues]);
  useEffect(
    () => localStorage.setItem("opc-alertes-non-lues-v1", JSON.stringify(alertesPersistantes)),
    [alertesPersistantes],
  );
  useEffect(
    () => localStorage.setItem("opc-commande-boutique-v1", JSON.stringify(lignesCommande)),
    [lignesCommande],
  );
  useEffect(
    () => localStorage.setItem("opc-gachette-cave-session-v1", JSON.stringify(cavesSessionGachette)),
    [cavesSessionGachette],
  );

  const notifier = useCallback((texte: string) => {
    setMessage(texte);
    if (timerMessage.current !== null) window.clearTimeout(timerMessage.current);
    timerMessage.current = window.setTimeout(() => setMessage(null), 3600);
  }, []);

  useEffect(
    () => () => {
      if (timerMessage.current !== null) window.clearTimeout(timerMessage.current);
    },
    [],
  );

  const dateJeudiActif = prochainJeudiIsoParis();

  const chargerDecouverte = useCallback(async (dateIso: string) => {
    const { data, error } = await supabase
      .from("joueurs_decouverte")
      .select("id, pseudo, prenom, nom, type_epreuve, notes")
      .eq("date_evenement", dateIso)
      .order("created_at", { ascending: true });
    if (!error && Array.isArray(data)) {
      setJoueursDecouverte(
        data.map((r) => ({
          id: r.id,
          pseudo: r.pseudo,
          prenom: r.prenom ?? null,
          nom: r.nom ?? null,
          type_epreuve: r.type_epreuve === "gachette" ? "gachette" : "regulier",
          notes: r.notes ?? null,
        })),
      );
    }
  }, []);

  const chargerListeBureau = useCallback(async () => {
    const { data, error } = await supabase
      .from("profils")
      .select(PROFIL_SELECT)
      .order("pseudo", { ascending: true });

    if (!error && Array.isArray(data)) {
      const liste: ProfilSupabase[] = data.map((row) => ({
        id: row.id,
        email: row.email ?? null,
        role: normaliserRole(row.role),
        statut: ((row.statut as StatutEtenduBureau) || "en_attente") as StatutEtenduBureau,
        sanction: (row.sanction as NiveauSanction) || "aucun",
        asso_connect_ok: Boolean(row.asso_connect_ok),
        photo_url: row.photo_url ?? null,
        prenom: row.prenom ?? null,
        nom: row.nom ?? null,
        pseudo: row.pseudo ?? null,
        telephone: row.telephone ?? null,
        age: typeof row.age === "number" ? row.age : null,
        sexe: row.sexe ?? null,
        motif_radiation: row.motif_radiation ?? null,
        archive_classement: Boolean(row.archive_classement),
      }));
      setProfilsBureau(liste);
      const nbAttente = liste.filter((p) => p.statut === "en_attente" && !p.archive_classement).length;
      setAlertesPersistantes((prev) => ({
        ...prev,
        bureau: ongletRef.current === "bureau" ? 0 : Math.max(prev.bureau, nbAttente),
      }));
    }
    await chargerDecouverte(dateJeudiActif);
  }, [chargerDecouverte, dateJeudiActif]);

  useEffect(() => {
    let actif = true;

    const chargerProfil = async (userId: string, email: string | null) => {
      const { data, error } = await supabase
        .from("profils")
        .select(PROFIL_SELECT)
        .eq("id", userId)
        .maybeSingle();

      if (!actif) return;

      const roleFinal: RoleCompte = normaliserRole(data?.role);
      const statutFinal: StatutEtenduBureau =
        roleFinal === "admin" || roleFinal === "bureau"
          ? "actif"
          : ((data?.statut as StatutEtenduBureau) || "en_attente");

      setProfilAuth({ id: userId, email: data?.email ?? email, role: roleFinal });

      const p: ProfilSupabase = {
        id: userId,
        email: data?.email ?? email,
        role: roleFinal,
        statut: statutFinal,
        sanction: (data?.sanction as NiveauSanction) || "aucun",
        asso_connect_ok: Boolean(data?.asso_connect_ok),
        photo_url: data?.photo_url ?? null,
        prenom: data?.prenom ?? null,
        nom: data?.nom ?? null,
        pseudo: data?.pseudo ?? (!error ? null : email?.split("@")[0] ?? null),
        telephone: data?.telephone ?? null,
        age: typeof data?.age === "number" ? data.age : null,
        sexe: data?.sexe ?? null,
        motif_radiation: data?.motif_radiation ?? null,
        archive_classement: Boolean(data?.archive_classement),
      };

      setProfilDb(p);
      setFormProfil({
        prenom: p.prenom ?? "",
        nom: p.nom ?? "",
        pseudo: p.pseudo ?? email?.split("@")[0] ?? "",
        telephone: p.telephone ?? "",
        age: p.age ? String(p.age) : "",
        sexe: (p.sexe as Sexe) || "Homme",
      });

      if (roleFinal === "admin" || roleFinal === "bureau") {
        await chargerListeBureau();
      }
      setVerificationSession(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) chargerProfil(user.id, user.email ?? null);
      else if (actif) setVerificationSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      if (!user) {
        setProfilAuth(null);
        setProfilDb(null);
        setProfilsBureau([]);
        setJoueursDecouverte([]);
        setInscriptionsAgendaDb([]);
        setResultatsInterclub([]);
        setStacksGachette([]);
        setEditionProfil(false);
        setVerificationSession(false);
        return;
      }
      chargerProfil(user.id, user.email ?? null);
    });

    return () => {
      actif = false;
      listener.subscription.unsubscribe();
    };
  }, [chargerListeBureau]);

  const estConnecte = Boolean(profilAuth);
  const estAdmin = profilAuth?.role === "admin";
  const estBureau = profilAuth?.role === "bureau" || estAdmin;
  const statutReel: StatutEtenduBureau = profilDb?.statut ?? "en_attente";
  const estRadieCompte =
    !estBureau &&
    (statutReel === "radie" ||
      Boolean(profilDb?.archive_classement) ||
      profilDb?.sanction === "exclusion_definitive");
  const estValideParBureau =
    !estRadieCompte &&
    (estBureau ||
      statutReel === "actif" ||
      (statutReel as StatutAdherent) === "membre_honneur");
  const aAccesClub = estConnecte && estValideParBureau && modeSession !== "inscription";

  const debutDecompteJeudiTs = useMemo(() => heureJeudiParisMs(dateJeudiActif, 12, 0), [dateJeudiActif]);
  const clotureJeudiTs = useMemo(() => heureJeudiParisMs(dateJeudiActif, 19, 30), [dateJeudiActif]);

  const [maintenantTs, setMaintenantTs] = useState(() => Date.now());
  const afficherDecompte = maintenantTs >= debutDecompteJeudiTs && maintenantTs < clotureJeudiTs;

  useEffect(() => {
    const delaiMs = afficherDecompte ? 1000 : 30_000;
    const id = window.setInterval(() => setMaintenantTs(Date.now()), delaiMs);
    return () => window.clearInterval(id);
  }, [afficherDecompte]);

  const msRestants = Math.max(0, clotureJeudiTs - maintenantTs);
  const inscriptionsOuvertes = msRestants > 0;
  const estDernieresHeures = afficherDecompte && msRestants <= 2 * 60 * 60 * 1000;
  const heuresR = Math.floor(msRestants / (1000 * 60 * 60));
  const minutesR = Math.floor((msRestants / (1000 * 60)) % 60);
  const secondesR = Math.floor((msRestants / 1000) % 60);

  useEffect(() => {
    if (!estConnecte || !estValideParBureau) return;
    let actif = true;

    const rafraichirJeudi = async (incrementerBadge: boolean) => {
      const liste = await chargerJoueursJeudiDb(dateJeudiActif);
      if (!actif) return;
      setJoueursJeudiLive(liste);
      if (incrementerBadge && ongletRef.current !== "accueil") {
        setAlertesPersistantes((prev) => ({ ...prev, accueil: prev.accueil + 1 }));
      }
    };

    void rafraichirJeudi(false);

    const canal = supabase
      .channel(`jeudi-live-${dateJeudiActif}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "jeudi_live_joueurs",
          filter: `date_jeudi=eq.${dateJeudiActif}`,
        },
        () => void rafraichirJeudi(true),
      )
      .subscribe();

    return () => {
      actif = false;
      void supabase.removeChannel(canal);
    };
  }, [estConnecte, estValideParBureau, dateJeudiActif]);

  const chargerAgendaDb = useCallback(async () => {
    const rows = await chargerInscriptionsAgendaDb();
    setInscriptionsAgendaDb(rows);
  }, []);

  useEffect(() => {
    if (!estConnecte || !estValideParBureau) return;
    let actif = true;

    const rafraichirAgenda = async (incrementerBadge: boolean) => {
      const rows = await chargerInscriptionsAgendaDb();
      if (!actif) return;
      setInscriptionsAgendaDb(rows);
      if (incrementerBadge && ongletRef.current !== "calendrier") {
        setAlertesPersistantes((prev) => ({ ...prev, calendrier: prev.calendrier + 1 }));
      }
    };

    void rafraichirAgenda(false);

    const canal = supabase
      .channel("agenda-inscriptions-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agenda_inscriptions" },
        () => void rafraichirAgenda(true),
      )
      .subscribe();

    return () => {
      actif = false;
      void supabase.removeChannel(canal);
    };
  }, [estConnecte, estValideParBureau]);

  useEffect(() => {
    if (!estConnecte || !estValideParBureau) return;
    let actif = true;

    const chargerDonneesClassements = async () => {
      const [resIc, resGach] = await Promise.all([
        chargerResultatsInterclubDb(),
        chargerStacksGachetteDb(),
      ]);
      if (!actif) return;
      setResultatsInterclub(resIc);
      setStacksGachette(resGach);
    };

    void chargerDonneesClassements();

    const canalIc = supabase
      .channel("interclub-resultats-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "interclub_resultats" },
        async () => {
          const rows = await chargerResultatsInterclubDb();
          if (actif) setResultatsInterclub(rows);
        },
      )
      .subscribe();

    const canalGach = supabase
      .channel("gachette-stacks-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "gachette_stacks" },
        async () => {
          const rows = await chargerStacksGachetteDb();
          if (actif) setStacksGachette(rows);
        },
      )
      .subscribe();

    return () => {
      actif = false;
      void supabase.removeChannel(canalIc);
      void supabase.removeChannel(canalGach);
    };
  }, [estConnecte, estValideParBureau]);

  const chargerDiscussionsClub = useCallback(async () => {
    setChargementDiscussions(true);
    const { data, error } = await supabase
      .from("club_discussions")
      .select(
        "id, auteur_id, auteur_pseudo, categorie, titre, contenu, date_lieu, lien, likes, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    setChargementDiscussions(false);

    if (!error && Array.isArray(data)) {
      setMessagesClub(
        data.map((row) => mapperMessageClubRow(row as Record<string, unknown>)),
      );
    }
  }, []);

  useEffect(() => {
    if (!estConnecte || !estValideParBureau) return;
    let actif = true;
    void chargerDiscussionsClub();

    const canal = supabase
      .channel("club-discussions-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "club_discussions" },
        (payload) => {
          if (!actif) return;
          const nouveau = mapperMessageClubRow(payload.new as Record<string, unknown>);
          setMessagesClub((prev) => {
            if (prev.some((m) => m.id === nouveau.id)) return prev;
            return [nouveau, ...prev];
          });
          if (ongletRef.current !== "club") {
            setAlertesPersistantes((prev) => ({ ...prev, club: prev.club + 1 }));
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "club_discussions" },
        (payload) => {
          if (!actif) return;
          const maj = mapperMessageClubRow(payload.new as Record<string, unknown>);
          setMessagesClub((prev) => prev.map((m) => (m.id === maj.id ? maj : m)));
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "club_discussions" },
        (payload) => {
          if (!actif) return;
          const ancienId = String((payload.old as Record<string, unknown>)?.id ?? "");
          if (!ancienId) return;
          setMessagesClub((prev) => prev.filter((m) => m.id !== ancienId));
        },
      )
      .subscribe();

    return () => {
      actif = false;
      void supabase.removeChannel(canal);
    };
  }, [estConnecte, estValideParBureau, chargerDiscussionsClub]);

  const pseudoAffiche = (profilDb?.pseudo || profilAuth?.email?.split("@")[0] || "Membre").trim();
  const acteurId = profilAuth?.id ?? "";

  const stackGachetteActuel = useMemo(() => {
    const trouve = stacksGachette.find(
      (s) =>
        s.joueurId === acteurId ||
        s.pseudo.trim().toLowerCase() === pseudoAffiche.toLowerCase(),
    );
    return trouve ? trouve.jetonsRestants : CAPITAL_SAISON_GACHETTE;
  }, [stacksGachette, acteurId, pseudoAffiche]);

  const caveAutoriseeGachette = useMemo(
    () => calculerCaveAutoriseeGachette(stackGachetteActuel),
    [stackGachetteActuel],
  );

  const joueursClubOptions = useMemo<JoueurClubOption[]>(() => {
    if (profilsBureau.length > 0) {
      return profilsBureau
        .filter((p) => !p.archive_classement)
        .map((p) => ({
          id: p.id,
          pseudo: (p.pseudo || p.prenom || p.email?.split("@")[0] || "Membre").trim(),
          identite: [p.prenom, p.nom].filter(Boolean).join(" ") || undefined,
        }));
    }
    return acteurId ? [{ id: acteurId, pseudo: pseudoAffiche }] : [];
  }, [profilsBureau, acteurId, pseudoAffiche]);

  const ouvrirAuth = (mode: "connexion" | "inscription") => {
    setAuthInitialMode(mode);
    setShowAuthModal(true);
  };

  const changerOnglet = (cible: Onglet) => {
    if (estRadieCompte) return;
    if (modeSession === "inscription") setModeSession("membre");
    setOnglet(cible);
    const maintenant = new Date().toISOString();
    if (cible === "accueil" || cible === "calendrier" || cible === "club" || cible === "bureau") {
      setAlertesPersistantes((prev) => ({ ...prev, [cible]: 0 }));
    }
    if (cible !== "profil") setVues((prev) => ({ ...prev, [cible]: maintenant }));
  };

  const touchStartRef = useRef<{ x: number; y: number; bloque: boolean } | null>(null);

  const ongletsDispo = useMemo<Onglet[]>(
    () =>
      estBureau
        ? ["accueil", "calendrier", "classements", "club", "profil", "bureau"]
        : ["accueil", "calendrier", "classements", "club", "profil"],
    [estBureau],
  );

  const gererTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (!aAccesClub || e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const cible = e.target as HTMLElement | null;
    const dansScrollHorizontal = Boolean(
      cible?.closest(".overflow-x-auto, input, textarea, select, iframe"),
    );
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      bloque: dansScrollHorizontal,
    };
  };

  const gererTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.bloque || e.changedTouches.length !== 1) return;

    const deltaX = e.changedTouches[0].clientX - start.x;
    const deltaY = e.changedTouches[0].clientY - start.y;

    if (Math.abs(deltaX) < 65 || Math.abs(deltaX) < Math.abs(deltaY) * 1.35) return;

    const indexActuel = ongletsDispo.indexOf(onglet);
    if (indexActuel === -1) return;

    if (deltaX < 0 && indexActuel < ongletsDispo.length - 1) {
      changerOnglet(ongletsDispo[indexActuel + 1]);
    } else if (deltaX > 0 && indexActuel > 0) {
      changerOnglet(ongletsDispo[indexActuel - 1]);
    }
  };

  const totalAlertes =
    alertesPersistantes.accueil +
    alertesPersistantes.calendrier +
    alertesPersistantes.club +
    (estBureau ? alertesPersistantes.bureau : 0);

  useEffect(() => {
    document.title =
      totalAlertes > 0 ? `(${totalAlertes}) OPC 19 • Team Gollum` : "OPC 19 • Team Gollum";
    const nav = navigator as Navigator & {
      setAppBadge?: (n?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    if (totalAlertes > 0 && typeof nav.setAppBadge === "function") {
      nav.setAppBadge(totalAlertes).catch(() => {});
    } else if (totalAlertes === 0 && typeof nav.clearAppBadge === "function") {
      nav.clearAppBadge().catch(() => {});
    }
  }, [totalAlertes]);

  const badgesOnglets: Partial<Record<Onglet, number>> = {
    accueil: alertesPersistantes.accueil,
    calendrier: alertesPersistantes.calendrier,
    club: alertesPersistantes.club,
    bureau: estBureau ? alertesPersistantes.bureau : 0,
  };

  const handleEnregistrerInterclub = async (row: ResultatInterclub): Promise<boolean> => {
    if (!estBureau) return false;
    const res = await enregistrerResultatInterclubDb(row);
    if (!res.ok) {
      notifier(`Erreur Interclub : ${res.message || "impossible d'enregistrer"}`);
      return false;
    }

    setResultatsInterclub((prev) => {
      const idx = prev.findIndex(
        (r) => r.dateEpreuve === row.dateEpreuve && r.joueurId === row.joueurId,
      );
      if (idx >= 0) {
        return prev.map((r, i) => (i === idx ? row : r));
      }
      return [row, ...prev];
    });

    notifier(`${row.pseudo} enregistré (${row.points} pts).`);
    return true;
  };

  const handleSupprimerInterclub = async (dateEpreuve: string, joueurId: string) => {
    if (!estBureau) return;
    const res = await supprimerResultatInterclubDb(dateEpreuve, joueurId);
    if (!res.ok) {
      notifier(`Suppression impossible : ${res.message || "erreur"}`);
      return;
    }

    setResultatsInterclub((prev) =>
      prev.filter((r) => !(r.dateEpreuve === dateEpreuve && r.joueurId === joueurId)),
    );
    notifier("Saisie Interclub supprimée.");
  };

  const ajouterLigneBoutique = () => {
    if (estRadieCompte) return;
    const qte = Math.max(1, Number(brouillonCmd.quantite) || 1);
    setLignesCommande((prev) => [
      ...prev,
      {
        id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        produit: brouillonCmd.produit,
        sexe: brouillonCmd.sexe,
        taille: brouillonCmd.taille,
        quantite: qte,
      },
    ]);
    notifier("Article ajouté au bon de commande.");
  };

  const supprimerLigneBoutique = (id: string) => {
    if (estRadieCompte) return;
    setLignesCommande((prev) => prev.filter((l) => l.id !== id));
  };

  const copierCommandeBoutique = async () => {
    if (lignesCommande.length === 0) return notifier("Ta commande est vide.");
    const texte = [
      `Commande Boutique OPC 19 — ${pseudoAffiche}`,
      ...lignesCommande.map(
        (l) => `• ${l.quantite}x ${l.produit} (${l.sexe}, Taille ${l.taille})`,
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(texte);
      notifier("Bon de commande copié !");
    } catch {
      notifier("Copie impossible sur ce navigateur.");
    }
  };

  const publierMessageClub = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (publicationEnCours) return;
    if (!aAccesClub || !profilAuth) return notifier("Accès refusé pour publier dans le salon.");
    if (!nouveauMsgClub.contenu.trim()) return notifier("Écris un petit message avant de publier.");

    setPublicationEnCours(true);
    const lienPropre = nouveauMsgClub.lien.trim();
    const { data, error } = await supabase
      .from("club_discussions")
      .insert({
        auteur_id: profilAuth.id,
        auteur_pseudo: pseudoAffiche,
        categorie: nouveauMsgClub.categorie,
        titre: nouveauMsgClub.titre.trim() || null,
        contenu: nouveauMsgClub.contenu.trim(),
        date_lieu: nouveauMsgClub.dateLieu.trim() || null,
        lien: lienPropre
          ? lienPropre.startsWith("http")
            ? lienPropre
            : `https://${lienPropre}`
          : null,
        likes: 0,
      })
      .select(
        "id, auteur_id, auteur_pseudo, categorie, titre, contenu, date_lieu, lien, likes, created_at",
      )
      .single();
    setPublicationEnCours(false);

    if (error || !data) {
      return notifier(`Erreur publication : ${error?.message ?? "réponse vide"}`);
    }

    const messageConfirme = mapperMessageClubRow(data as Record<string, unknown>);
    setMessagesClub((prev) => {
      if (prev.some((m) => m.id === messageConfirme.id)) return prev;
      return [messageConfirme, ...prev];
    });
    setNouveauMsgClub({ categorie: "discussion", titre: "", contenu: "", dateLieu: "", lien: "" });
    notifier("Message publié dans le salon !");
  };

  const likerMessageClub = async (msg: MessageClub) => {
    if (!aAccesClub) return;
    const nouveauxLikes = msg.likes + 1;
    const anciensLikes = msg.likes;
    setMessagesClub((prev) =>
      prev.map((x) => (x.id === msg.id ? { ...x, likes: nouveauxLikes } : x)),
    );
    const { error } = await supabase
      .from("club_discussions")
      .update({ likes: nouveauxLikes })
      .eq("id", msg.id);
    if (error) {
      setMessagesClub((prev) =>
        prev.map((x) => (x.id === msg.id ? { ...x, likes: anciensLikes } : x)),
      );
      notifier(`Erreur like : ${error.message}`);
    }
  };

  const supprimerMessageClub = async (id: string) => {
    if (!aAccesClub) return;
    const { error } = await supabase.from("club_discussions").delete().eq("id", id);
    if (error) return notifier(`Erreur suppression : ${error.message}`);
    setMessagesClub((prev) => prev.filter((x) => x.id !== id));
    notifier("Message supprimé.");
  };

  const enregistrerProfilSupabase = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profilAuth || estRadieCompte) return notifier("Action impossible.");
    setSauvegardeEnCours(true);
    const ageNum = formProfil.age.trim() ? Number(formProfil.age) : null;
    const payload = {
      prenom: formProfil.prenom.trim() || null,
      nom: formProfil.nom.trim() || null,
      pseudo: formProfil.pseudo.trim() || null,
      telephone: formProfil.telephone.trim() || null,
      age: ageNum && Number.isFinite(ageNum) ? ageNum : null,
      sexe: formProfil.sexe,
    };
    const { error } = await supabase.from("profils").update(payload).eq("id", profilAuth.id);
    setSauvegardeEnCours(false);
    if (error) return notifier(`Erreur sauvegarde : ${error.message}`);
    setProfilDb((prev) => (prev ? { ...prev, ...payload } : null));
    setEditionProfil(false);
    notifier("Profil enregistré !");
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) return notifier("Photo trop lourde (max 1,5 Mo).");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const soumettreInscription = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (estRadieCompte) return notifier("Compte radié : inscription bloquée.");
    const ageNum = Number(form.age);
    if (!form.nom.trim() || !form.prenom.trim() || !form.pseudo.trim() || !form.email.trim()) {
      return notifier("Merci de remplir nom, prénom, pseudo et e-mail.");
    }
    if (!profilAuth) {
      notifier("Crée ou connecte ton compte e-mail pour soumettre ton dossier au Bureau.");
      ouvrirAuth("inscription");
      return;
    }
    setSauvegardeEnCours(true);
    const payload = {
      prenom: form.prenom.trim(),
      nom: form.nom.trim(),
      pseudo: form.pseudo.trim(),
      age: Number.isFinite(ageNum) && ageNum > 0 ? ageNum : 18,
      sexe: form.sexe,
      telephone: form.telephone.trim() || null,
      email: form.email.trim(),
      photo_url: form.photoUrl || null,
      asso_connect_ok: form.assoConnectOk,
      statut: "en_attente" as StatutEtenduBureau,
      archive_classement: false,
    };
    const { error } = await supabase.from("profils").update(payload).eq("id", profilAuth.id);
    setSauvegardeEnCours(false);
    if (error) return notifier(`Erreur envoi dossier : ${error.message}`);
    setProfilDb((prev) => (prev ? { ...prev, ...payload } : null));
    setModeSession("membre");
    notifier("Demande envoyée au Bureau. Accès activé après validation.");
  };

  const changerRoleSupabase = async (id: string, role: RoleCompte) => {
    if (!estAdmin) return;
    const { error } = await supabase.from("profils").update({ role }).eq("id", id);
    if (error) return notifier(`Erreur rôle : ${error.message}`);
    setProfilsBureau((prev) => prev.map((p) => (p.id === id ? { ...p, role } : p)));
    if (profilDb?.id === id) setProfilDb((prev) => (prev ? { ...prev, role } : null));
    notifier(`Rôle mis à jour : ${role}`);
  };

  const changerStatutSupabase = async (id: string, statut: StatutEtenduBureau) => {
    if (!estBureau) return;
    const { error } = await supabase.from("profils").update({ statut }).eq("id", id);
    if (error) return notifier(`Erreur statut : ${error.message}`);
    setProfilsBureau((prev) => prev.map((p) => (p.id === id ? { ...p, statut } : p)));
    if (profilDb?.id === id) setProfilDb((prev) => (prev ? { ...prev, statut } : null));
    notifier(statut === "actif" ? "Membre validé (2026-2027)." : `Statut : ${statut}`);
  };

  const ouvrirFicheMembreBureau = (p: ProfilBureauItem) => {
    if (membreSelectionneId === p.id) {
      setMembreSelectionneId(null);
      setEditionMembreBureau(false);
      return;
    }
    setMembreSelectionneId(p.id);
    setEditionMembreBureau(false);
    setFormMembreBureau({
      prenom: p.prenom ?? "",
      nom: p.nom ?? "",
      pseudo: p.pseudo ?? "",
      telephone: p.telephone ?? "",
      age: p.age ? String(p.age) : "",
      sexe: (p.sexe as Sexe) || "Homme",
    });
  };

  const enregistrerMembreBureau = async (e: SyntheticEvent<HTMLFormElement>, id: string) => {
    e.preventDefault();
    if (!estBureau) return;
    const ageNum = formMembreBureau.age.trim() ? Number(formMembreBureau.age) : null;
    const payload = {
      prenom: formMembreBureau.prenom.trim() || null,
      nom: formMembreBureau.nom.trim() || null,
      pseudo: formMembreBureau.pseudo.trim() || null,
      telephone: formMembreBureau.telephone.trim() || null,
      age: ageNum && Number.isFinite(ageNum) ? ageNum : null,
      sexe: formMembreBureau.sexe,
    };
    const { error } = await supabase.from("profils").update(payload).eq("id", id);
    if (error) return notifier(`Erreur mise à jour fiche : ${error.message}`);
    setProfilsBureau((prev) => prev.map((p) => (p.id === id ? { ...p, ...payload } : p)));
    setEditionMembreBureau(false);
    notifier("Fiche adhérent mise à jour !");
  };

  const supprimerMembreBureau = async (p: ProfilBureauItem) => {
    if (!estBureau) return;
    const nomAffiche = p.pseudo || p.email || p.id;
    const { error } = await supabase.from("profils").delete().eq("id", p.id);
    if (error) return notifier(`Erreur suppression : ${error.message}`);
    setProfilsBureau((prev) => prev.filter((x) => x.id !== p.id));
    if (membreSelectionneId === p.id) setMembreSelectionneId(null);
    notifier(`Fiche de ${nomAffiche} supprimée.`);
  };

  const supprimerCompteGarderClassement = async (p: ProfilBureauItem) => {
    if (!estBureau) return;
    const nomAffiche = p.pseudo || p.email || p.id;
    const { error } = await supabase
      .from("profils")
      .update({
        role: "membre",
        statut: "radie",
        archive_classement: true,
      })
      .eq("id", p.id);
    if (error) return notifier(`Erreur retrait compte : ${error.message}`);
    await supabase.functions.invoke("admin-purge-auth-user", { body: { userId: p.id } }).catch(() => {});
    setProfilsBureau((prev) =>
      prev.map((x) =>
        x.id === p.id ? { ...x, role: "membre", statut: "radie", archive_classement: true } : x,
      ),
    );
    if (membreSelectionneId === p.id) setMembreSelectionneId(null);
    notifier(`Compte de ${nomAffiche} retiré ; conservé dans les classements.`);
  };

  const supprimerJoueurIntegralement = async (p: ProfilBureauItem) => {
    if (!estBureau) return;
    const nomAffiche = p.pseudo || p.email || p.id;
    await Promise.all([
      supabase.from("jeudi_live_joueurs").delete().eq("user_id", p.id),
      supabase.from("agenda_inscriptions").delete().eq("user_id", p.id),
      supabase.from("gachette_stacks").delete().eq("joueur_id", p.id),
      supabase.from("interclub_resultats").delete().eq("joueur_id", p.id),
    ]);
    const { error } = await supabase.from("profils").delete().eq("id", p.id);
    if (error) return notifier(`Erreur suppression intégrale : ${error.message}`);
    await supabase.functions.invoke("admin-purge-auth-user", { body: { userId: p.id } }).catch(() => {});
    setProfilsBureau((prev) => prev.filter((x) => x.id !== p.id));
    if (membreSelectionneId === p.id) setMembreSelectionneId(null);
    notifier(`${nomAffiche} supprimé intégralement.`);
  };

  const reinitialiserSaison = async (inclureBureau: boolean) => {
    if (!estAdmin) return;
    await Promise.all([
      supabase.from("jeudi_live_joueurs").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      supabase.from("agenda_inscriptions").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
      supabase.from("gachette_stacks").delete().neq("joueur_id", ""),
      supabase.from("interclub_resultats").delete().neq("joueur_id", ""),
      supabase.from("joueurs_decouverte").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
    ]);

    let req = supabase.from("profils").delete().neq("role", "admin");
    if (!inclureBureau) {
      req = req.neq("role", "bureau");
    }
    const { error } = await req;
    if (error) return notifier(`Erreur remise à zéro : ${error.message}`);

    await supabase.functions
      .invoke("admin-reset-saison-auth", {
        body: { inclureBureau, keepRole: "admin" },
      })
      .catch(() => {});

    setJoueursJeudiLive([]);
    setInscriptionsAgendaDb([]);
    setResultatsInterclub([]);
    setStacksGachette([]);
    setJoueursDecouverte([]);
    await chargerListeBureau();
    notifier(
      inclureBureau
        ? "Saison réinitialisée (membres + Bureau supprimés, Admins conservés)."
        : "Saison réinitialisée (membres supprimés, Bureau et Admins conservés).",
    );
  };

  const ajouterDecouverte = async (payload: {
    pseudo: string;
    prenom?: string;
    nom?: string;
    type_epreuve: "regulier" | "gachette";
    notes?: string;
  }) => {
    if (!estBureau) return;
    const { error } = await supabase.from("joueurs_decouverte").insert({
      date_evenement: dateJeudiActif,
      type_epreuve: payload.type_epreuve,
      pseudo: payload.pseudo,
      prenom: payload.prenom ?? null,
      nom: payload.nom ?? null,
      notes: payload.notes ?? null,
      statut: "actif",
    });
    if (error) return notifier(`Erreur découverte : ${error.message}`);
    await chargerDecouverte(dateJeudiActif);
    notifier(`${payload.pseudo} ajouté en journée découverte.`);
  };

  const supprimerDecouverte = async (id: string) => {
    if (!estBureau) return;
    const { error } = await supabase.from("joueurs_decouverte").delete().eq("id", id);
    if (error) return notifier(`Erreur retrait : ${error.message}`);
    setJoueursDecouverte((prev) => prev.filter((x) => x.id !== id));
    notifier("Joueur découverte retiré.");
  };

  const inscritsParEvenement = useMemo(() => {
    const map = new Map<string, string[]>();
    evenements.forEach((ev) => {
      map.set(ev.id, [...ev.inscrits]);
    });
    inscriptionsAgendaDb.forEach((row) => {
      const current = map.get(row.evenement_id) ?? [];
      if (row.statut === "sorti") {
        map.set(
          row.evenement_id,
          current.filter((id) => id !== row.user_id),
        );
      } else if (!current.includes(row.user_id)) {
        map.set(row.evenement_id, [...current, row.user_id]);
      }
    });
    return map;
  }, [evenements, inscriptionsAgendaDb]);

  const validerPreinscriptionBureau = async (
    evId: string,
    userId: string,
    pseudo: string,
    valider: boolean,
  ) => {
    if (!estBureau) return;
    const nextStatut = valider ? "inscrit" : "sorti";
    setInscriptionsAgendaDb((prev) =>
      prev.map((r) =>
        r.evenement_id === evId && r.user_id === userId ? { ...r, statut: nextStatut } : r,
      ),
    );
    const res = await upsertInscriptionAgendaDb({
      evenementId: evId,
      userId,
      pseudo,
      statut: nextStatut,
    });
    if (!res.ok && res.message) {
      notifier(`Validation impossible : ${res.message}`);
    } else {
      notifier(valider ? `${pseudo} validé.` : `Pré-inscription de ${pseudo} retirée.`);
    }
    await chargerAgendaDb();
  };

  const integrerMembreTournoi = async (p: ProfilBureauItem) => {
    if (!estBureau || !tournoiCibleBureau) return;
    const ev = evenements.find((e) => e.id === tournoiCibleBureau);
    if (!ev) return;
    const pseudoMembre = (p.pseudo || p.prenom || p.email?.split("@")[0] || "Membre").trim();
    const statutDb =
      ev.type === "interclub" || ev.type === "main_event" ? "preinscrit" : "inscrit";

    setEvenements((prev) =>
      prev.map((item) =>
        item.id !== ev.id || item.inscrits.includes(p.id)
          ? item
          : { ...item, inscrits: [...item.inscrits, p.id] },
      ),
    );
    setInscriptionsAgendaDb((prev) => {
      const sans = prev.filter((r) => !(r.evenement_id === ev.id && r.user_id === p.id));
      return [
        ...sans,
        {
          id: `local-${ev.id}-${p.id}`,
          evenement_id: ev.id,
          user_id: p.id,
          pseudo: pseudoMembre,
          statut: statutDb,
          stack_sortie: null,
          updated_at: new Date().toISOString(),
        },
      ];
    });

    const resAgenda = await upsertInscriptionAgendaDb({
      evenementId: ev.id,
      userId: p.id,
      pseudo: pseudoMembre,
      statut: statutDb,
    });
    if (!resAgenda.ok && resAgenda.message) {
      notifier(`Synchro agenda impossible : ${resAgenda.message}`);
    }

    if (ev.type === "regulier") {
      setJoueursJeudiLive((prev) =>
        prev.some((j) => j.id === p.id)
          ? prev
          : [...prev, { id: p.id, pseudo: pseudoMembre, statut: "actif" }],
      );
      await inscrireJoueurJeudiDb(dateJeudiActif, p.id, pseudoMembre);
    }
    await chargerAgendaDb();
    notifier(`${pseudoMembre} intégré à « ${ev.titre} ».`);
  };

  const toggleAssoConnectSupabase = async (id: string, actuel: boolean) => {
    if (!estBureau) return;
    const next = !actuel;
    const { error } = await supabase.from("profils").update({ asso_connect_ok: next }).eq("id", id);
    if (error) return notifier(`Erreur AssoConnect : ${error.message}`);
    setProfilsBureau((prev) => prev.map((p) => (p.id === id ? { ...p, asso_connect_ok: next } : p)));
  };

  const sanctionProgressiveSupabase = async (item: ProfilBureauItem) => {
    if (!estBureau) return;
    const ordre: Record<
      NiveauSanction,
      { next: NiveauSanction; statut: StatutEtenduBureau; label: string }
    > = {
      aucun: { next: "avertissement_1", statut: item.statut, label: "1er avertissement (oral)" },
      avertissement_1: { next: "avertissement_2", statut: "exclu_temp", label: "2e avertissement" },
      avertissement_2: { next: "exclusion_definitive", statut: "radie", label: "Radiation" },
      exclusion_definitive: { next: "exclusion_definitive", statut: "radie", label: "Déjà radié" },
    };
    const res = ordre[item.sanction];
    const { error } = await supabase
      .from("profils")
      .update({ sanction: res.next, statut: res.statut })
      .eq("id", item.id);
    if (error) return notifier(`Erreur sanction : ${error.message}`);
    setProfilsBureau((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, sanction: res.next, statut: res.statut } : p)),
    );
    notifier(res.label);
  };

  const toggleInscriptionTournoi = async (evId: string, estPreinscription = false) => {
    if (!aAccesClub || !profilAuth) return;
    const ev = evenements.find((e) => e.id === evId);
    if (!ev) return;

    const inscritsActuels = inscritsParEvenement.get(evId) ?? ev.inscrits;
    const deja = inscritsActuels.includes(acteurId);

    if (!deja && estEvenementGachette(ev) && caveAutoriseeGachette === 0) {
      return notifier("Inscription impossible : tu n'as plus de jetons sur La Gachette (0 jeton).");
    }

    if (!deja && ev.placesMax && inscritsActuels.length >= ev.placesMax) {
      return notifier("Complet !");
    }

    if (deja) {
      setEvenements((prev) =>
        prev.map((item) =>
          item.id === evId
            ? { ...item, inscrits: item.inscrits.filter((x) => x !== acteurId) }
            : item,
        ),
      );
      setInscriptionsAgendaDb((prev) =>
        prev.filter((r) => !(r.evenement_id === evId && r.user_id === acteurId)),
      );
      const res = await supprimerInscriptionAgendaDb(evId, acteurId);
      if (!res.ok && res.message) {
        notifier(`Synchro agenda impossible : ${res.message}`);
      } else {
        notifier(estPreinscription ? "Pré-inscription annulée." : "Inscription annulée.");
      }
      await chargerAgendaDb();
      return;
    }

    const statutDb = estPreinscription ? "preinscrit" : "inscrit";
    setEvenements((prev) =>
      prev.map((item) =>
        item.id === evId ? { ...item, inscrits: [...item.inscrits, acteurId] } : item,
      ),
    );
    setInscriptionsAgendaDb((prev) => {
      const sans = prev.filter((r) => !(r.evenement_id === evId && r.user_id === acteurId));
      return [
        ...sans,
        {
          id: `local-${evId}-${acteurId}`,
          evenement_id: evId,
          user_id: acteurId,
          pseudo: pseudoAffiche,
          statut: statutDb,
          stack_sortie: null,
          updated_at: new Date().toISOString(),
        },
      ];
    });
    const res = await upsertInscriptionAgendaDb({
      evenementId: evId,
      userId: acteurId,
      pseudo: pseudoAffiche,
      statut: statutDb,
    });
    if (!res.ok && res.message) {
      notifier(`Synchro agenda impossible : ${res.message}`);
    } else if (estEvenementGachette(ev)) {
      const caveEngagee = caveAutoriseeGachette;
      const stackApresCave = Math.max(0, stackGachetteActuel - caveEngagee);
      const cleSession = `${ev.id}:${profilAuth.id}`;

      setCavesSessionGachette((prev) => ({ ...prev, [cleSession]: caveEngagee }));
      setStacksGachette((prev) => {
        const existe = prev.some(
          (s) =>
            s.joueurId === profilAuth.id ||
            s.pseudo.trim().toLowerCase() === pseudoAffiche.toLowerCase(),
        );
        if (existe) {
          return prev.map((s) =>
            s.joueurId === profilAuth.id ||
            s.pseudo.trim().toLowerCase() === pseudoAffiche.toLowerCase()
              ? { ...s, jetonsRestants: stackApresCave }
              : s,
          );
        }
        return [
          ...prev,
          {
            joueurId: profilAuth.id,
            pseudo: pseudoAffiche,
            jetonsRestants: stackApresCave,
          },
        ];
      });

      const resStack = await enregistrerStackGachetteDb(
        profilAuth.id,
        pseudoAffiche,
        stackApresCave,
      );
      if (!resStack.ok && resStack.message) {
        notifier(`Déduction cave non sauvegardée : ${resStack.message}`);
      } else {
        const stacks = await chargerStacksGachetteDb();
        setStacksGachette(stacks);
        notifier(
          `Inscrit à La Gachette (-${caveEngagee.toLocaleString("fr-FR")} jetons). Stack restant : ${stackApresCave.toLocaleString("fr-FR")}.`,
        );
      }
    } else {
      notifier(estPreinscription ? "Pré-inscription enregistrée." : "Inscription enregistrée.");
    }
    await chargerAgendaDb();
  };

  const copierLienInscription = async () => {
    const url = `${window.location.origin}${window.location.pathname}?inscription=1`;
    try {
      await navigator.clipboard.writeText(url);
      notifier("Lien d'inscription copié !");
    } catch {
      notifier(url);
    }
  };

  const inscrireMoiJeudi = async () => {
    if (!aAccesClub || !profilAuth || !inscriptionsOuvertes) return;
    setJoueursJeudiLive((prev) =>
      prev.some((j) => j.id === profilAuth.id)
        ? prev
        : [...prev, { id: profilAuth.id, pseudo: pseudoAffiche, statut: "actif" }],
    );
    const evRegulier = evenements.find((e) => e.type === "regulier");
    if (evRegulier && !evRegulier.inscrits.includes(profilAuth.id)) {
      setEvenements((prev) =>
        prev.map((ev) =>
          ev.id === evRegulier.id ? { ...ev, inscrits: [...ev.inscrits, profilAuth.id] } : ev,
        ),
      );
    }
    const res = await inscrireJoueurJeudiDb(dateJeudiActif, profilAuth.id, pseudoAffiche);
    if (!res.ok && res.message) return notifier(`Synchro impossible : ${res.message}`);
    notifier("Inscrit au tournoi du jeudi !");
  };

  const desinscrireMoiJeudi = async () => {
    if (!aAccesClub || !profilAuth || !inscriptionsOuvertes) return;
    setJoueursJeudiLive((prev) => prev.filter((j) => j.id !== profilAuth.id));
    const evRegulier = evenements.find((e) => e.type === "regulier");
    if (evRegulier) {
      setEvenements((prev) =>
        prev.map((ev) =>
          ev.id === evRegulier.id
            ? { ...ev, inscrits: ev.inscrits.filter((x) => x !== profilAuth.id) }
            : ev,
        ),
      );
    }
    const res = await desinscrireJoueurJeudiDb(dateJeudiActif, profilAuth.id);
    if (!res.ok && res.message) return notifier(`Désinscription impossible : ${res.message}`);
    notifier("Désinscription enregistrée pour le tournoi du jeudi.");
  };

  const enregistrerSortieGachette = async (evId: string) => {
    if (!aAccesClub || !profilAuth) return;
    const stackVal = Math.max(0, Number(stackSortieInput) || 0);
    const cleSession = `${evId}:${profilAuth.id}`;
    const caveEngagee = cavesSessionGachette[cleSession] ?? CAVE_JEUDI_GACHETTE;
    const deltaJetons = stackVal - caveEngagee;
    const nouveauStackTotal = Math.max(0, stackGachetteActuel + stackVal);

    setEvenements((prev) =>
      prev.map((ev) =>
        ev.id === evId ? { ...ev, inscrits: ev.inscrits.filter((x) => x !== profilAuth.id) } : ev,
      ),
    );
    setInscriptionsAgendaDb((prev) => {
      const sans = prev.filter((r) => !(r.evenement_id === evId && r.user_id === profilAuth.id));
      return [
        ...sans,
        {
          id: `local-${evId}-${profilAuth.id}`,
          evenement_id: evId,
          user_id: profilAuth.id,
          pseudo: pseudoAffiche,
          statut: "sorti",
          stack_sortie: stackVal,
          updated_at: new Date().toISOString(),
        },
      ];
    });
    setCavesSessionGachette((prev) => {
      const copie = { ...prev };
      delete copie[cleSession];
      return copie;
    });
    setGachetteSortieOuverte(false);

    const [resAgenda, resStack] = await Promise.all([
      upsertInscriptionAgendaDb({
        evenementId: evId,
        userId: profilAuth.id,
        pseudo: pseudoAffiche,
        statut: "sorti",
        stackSortie: stackVal,
      }),
      enregistrerStackGachetteDb(profilAuth.id, pseudoAffiche, nouveauStackTotal),
    ]);

    if (!resAgenda.ok && resAgenda.message) {
      return notifier(`Synchro sortie impossible : ${resAgenda.message}`);
    }
    if (!resStack.ok && resStack.message) {
      notifier(`Stack non sauvegardé : ${resStack.message}`);
    } else {
      const stacks = await chargerStacksGachetteDb();
      setStacksGachette(stacks);
    }

    await chargerAgendaDb();
    notifier(
      `Sortie enregistrée : +${stackVal.toLocaleString("fr-FR")} ajoutés (${formaterDeltaJetons(deltaJetons)} vs cave). Nouveau total : ${nouveauStackTotal.toLocaleString("fr-FR")}.`,
    );
  };

  const eliminerJoueurJeudi = async (id: string) => {
    if (!estBureau) return;
    const ordreElimination = joueursJeudiLive.filter((j) => j.statut === "elimine").length + 1;
    setJoueursJeudiLive((prev) =>
      prev.map((j) => (j.id === id ? { ...j, statut: "elimine", ordreElimination } : j)),
    );
    const res = await majStatutJoueurJeudiDb(dateJeudiActif, id, "elimine", ordreElimination);
    if (!res.ok && res.message) return notifier(`Synchro impossible : ${res.message}`);
    notifier("Joueur éliminé.");
  };

  const reintegrerJoueurJeudi = async (id: string) => {
    if (!estBureau) return;
    setJoueursJeudiLive((prev) =>
      prev.map((j) => (j.id === id ? { ...j, statut: "actif", ordreElimination: undefined } : j)),
    );
    const res = await majStatutJoueurJeudiDb(dateJeudiActif, id, "actif", null);
    if (!res.ok && res.message) return notifier(`Synchro impossible : ${res.message}`);
    notifier("Joueur réintégré.");
  };

  const demandesEnAttente = profilsBureau.filter(
    (p) => p.statut === "en_attente" && !p.archive_classement,
  );
  const membresSaison2026 = profilsBureau.filter((p) => {
    if (p.statut === "en_attente" || p.archive_classement) return false;
    const q = rechercheMembre.trim().toLowerCase();
    if (!q) return true;
    return [p.pseudo, p.prenom, p.nom, p.email].some((v) => (v ?? "").toLowerCase().includes(q));
  });

  const prochaine = useMemo(
    () => [...evenements].sort((a, b) => a.dateIso.localeCompare(b.dateIso))[0],
    [evenements],
  );
  const evenementsFiltres = useMemo(
    () =>
      filtre === "tous"
        ? evenements
        : filtre === "gachette"
        ? evenements.filter(estEvenementGachette)
        : evenements.filter((e) => e.type === filtre),
    [evenements, filtre],
  );

  const classementJour = trierClassementJour(joueursJeudiLive);
  const nbActifsJour = joueursJeudiLive.filter((j) => j.statut === "actif").length;
  const estDejaInscritJeudi = joueursJeudiLive.some((j) => j.id === acteurId);

  const gainsParId = calculerPointsSoiree(joueursJeudiLive);
  const pointsSoireeJeudi = Object.fromEntries(
    joueursJeudiLive.map((j) => [j.pseudo, gainsParId[j.id] ?? 0]),
  );
  const moisSoireeJeudi = moisJeudiDepuisIso(dateJeudiActif);

  const recapJoueur = useMemo(() => {
    const indexJour = classementJour.findIndex((j) => j.id === acteurId);
    const rangJeudi = indexJour >= 0 ? indexJour + 1 : null;
    const pointsJeudi = gainsParId[acteurId] ?? 0;

    const deltaCumuleGachette = stackGachetteActuel - CAPITAL_SAISON_GACHETTE;

    const epreuves = evenements.map((ev) => {
      const ligneDb = inscriptionsAgendaDb.find(
        (r) => r.evenement_id === ev.id && r.user_id === acteurId,
      );
      const estInscrit = (inscritsParEvenement.get(ev.id) ?? ev.inscrits).includes(acteurId);
      let etat = "Non inscrit";
      if (ev.type === "regulier" && estDejaInscritJeudi) {
        etat = rangJeudi ? `En lice / #${rangJeudi}` : "Inscrit (Jeudi)";
      } else if (ligneDb?.statut === "sorti") {
        etat = `Sorti (${(ligneDb.stack_sortie ?? 0).toLocaleString("fr-FR")} jetons)`;
      } else if (estInscrit) {
        etat = ev.type === "interclub" || ev.type === "main_event" ? "Pré-inscrit" : "Inscrit";
      }
      return { id: ev.id, titre: ev.titre, type: ev.type, etat };
    });

    const nbEpreuvesEngagees = epreuves.filter((e) => e.etat !== "Non inscrit").length;

    return {
      rangJeudi,
      pointsJeudi,
      nbEpreuvesEngagees,
      deltaCumuleGachette,
      capitalEstimeGachette: stackGachetteActuel,
      epreuves,
    };
  }, [
    acteurId,
    classementJour,
    gainsParId,
    evenements,
    inscriptionsAgendaDb,
    inscritsParEvenement,
    estDejaInscritJeudi,
    stackGachetteActuel,
  ]);

  const fondActuel =
    modeSession === "inscription" ? FOND_PAR_ONGLET.profil : FOND_PAR_ONGLET[onglet];

  if (!verificationSession && !estConnecte && !lienInscriptionInitial) {
    return (
      <>
        {message && (
          <div
            role="status"
            className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-sky-200 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg"
          >
            {message}
          </div>
        )}
        <EcranConnexionDirect
          onNotifier={notifier}
          onOuvrirInscriptionModal={() => ouvrirAuth("inscription")}
        />
        {showAuthModal && (
          <AuthModal
            initialMode={authInitialMode}
            onClose={() => setShowAuthModal(false)}
            onSuccess={(msg) => notifier(msg)}
          />
        )}
      </>
    );
  }

  return (
    <SanctionsGate
      estRadie={estRadieCompte}
      pseudo={pseudoAffiche}
      motifRadiation={profilDb?.motif_radiation}
    >
      <div
        className="min-h-screen bg-cover bg-center bg-fixed pb-24 text-slate-100 transition-[background-image] duration-500"
        style={{ backgroundImage: fondActuel }}
      >
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sky-300/30 bg-[#0C3469]/92 px-4 py-3 shadow-[0_10px_28px_rgba(3,16,38,0.55)] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src="/opc-badge.png"
                alt="Logo OPC 19"
                className="h-10 w-10 rounded-full border border-sky-200/60 object-cover shadow-md"
              />
              {totalAlertes > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#0C3469] bg-amber-400 px-1 text-[10px] font-black text-slate-950 shadow">
                  {totalAlertes > 99 ? "99+" : totalAlertes}
                </span>
              )}
            </div>
            <div>
              <p className="text-sm font-black tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
                OPC 19 • TEAM GOLLUM
              </p>
              <div className="flex items-center text-[11px] text-sky-200">
                <span>
                  {pseudoAffiche} ({statutReel})
                </span>
                <BadgeRadie estRadie={estRadieCompte} />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {profilAuth ? (
              <>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold shadow-inner ${
                    estAdmin
                      ? "border-rose-300/70 bg-gradient-to-b from-rose-400/35 to-rose-700/30 text-rose-100"
                      : estBureau
                      ? "border-amber-300/60 bg-gradient-to-b from-amber-300/30 to-amber-500/20 text-amber-100"
                      : "border-sky-200/40 bg-sky-400/20 text-sky-100"
                  }`}
                >
                  {estAdmin ? "Admin" : estBureau ? "Bureau" : "Membre"}
                </span>
                <button
                  type="button"
                  onClick={() => void supabase.auth.signOut()}
                  className="rounded-lg border border-sky-200/35 bg-gradient-to-b from-[#1E5EB3] to-[#134280] px-3 py-1.5 text-xs font-medium text-white shadow-[0_6px_14px_-4px_rgba(2,12,30,0.65)] ring-1 ring-inset ring-white/20 transition hover:brightness-110"
                >
                  Sortir
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => ouvrirAuth("connexion")}
                className="rounded-lg bg-amber-300 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-200"
              >
                Connexion
              </button>
            )}
          </div>
        </header>

        {message && (
          <div
            role="status"
            className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-sky-200 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg"
          >
            {message}
          </div>
        )}

        <main
          onTouchStart={gererTouchStart}
          onTouchEnd={gererTouchEnd}
          style={{ touchAction: "pan-y" }}
          className={`mx-auto max-w-xl space-y-4 px-4 ${
            aAccesClub && onglet === "accueil"
              ? "flex min-h-[calc(100vh-9.5rem)] flex-col justify-center py-6"
              : "pt-4"
          }`}
        >
          {modeSession === "inscription" && (
            <div className="space-y-3">
              <BandeauOfficielPokerClub />
              <form
                onSubmit={soumettreInscription}
                className="space-y-3 rounded-2xl border border-sky-300/35 bg-[#0F3970]/90 p-4 shadow-[0_16px_36px_rgba(3,16,38,0.5)] ring-1 ring-inset ring-white/10 backdrop-blur-md"
              >
                <h1 className="text-lg font-extrabold text-sky-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                  Fiche d’inscription — OPC 19
                </h1>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Nom *"
                    value={form.nom}
                    onChange={(e) => setForm({ ...form, nom: e.target.value })}
                    className="rounded-xl border border-sky-300/25 bg-[#09244A] px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Prénom *"
                    value={form.prenom}
                    onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                    className="rounded-xl border border-sky-300/25 bg-[#09244A] px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Pseudo *"
                    value={form.pseudo}
                    onChange={(e) => setForm({ ...form, pseudo: e.target.value })}
                    className="rounded-xl border border-sky-300/25 bg-[#09244A] px-3 py-2 text-sm"
                  />
                  <input
                    required
                    type="number"
                    min={16}
                    max={110}
                    placeholder="Âge *"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="rounded-xl border border-sky-300/25 bg-[#09244A] px-3 py-2 text-sm"
                  />
                  <select
                    value={form.sexe}
                    onChange={(e) => setForm({ ...form, sexe: e.target.value as Sexe })}
                    className="rounded-xl border border-sky-300/25 bg-[#09244A] px-3 py-2 text-sm"
                  >
                    <option value="Homme">Homme</option>
                    <option value="Femme">Femme</option>
                    <option value="Autre / Non précisé">Autre / Non précisé</option>
                  </select>
                  <input
                    type="tel"
                    placeholder="Téléphone"
                    value={form.telephone}
                    onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                    className="rounded-xl border border-sky-300/25 bg-[#09244A] px-3 py-2 text-sm"
                  />
                </div>
                <input
                  required
                  type="email"
                  placeholder="Adresse e-mail *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-sky-300/25 bg-[#09244A] px-3 py-2 text-sm"
                />
                <label className="block text-xs text-sky-100">
                  Photo (optionnelle)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="mt-1 block w-full text-xs text-sky-200"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs text-sky-100">
                  <input
                    type="checkbox"
                    checked={form.assoConnectOk}
                    onChange={(e) => setForm({ ...form, assoConnectOk: e.target.checked })}
                  />
                  J’ai effectué ma démarche sur AssoConnect
                </label>
                <button
                  type="submit"
                  disabled={sauvegardeEnCours}
                  className="w-full rounded-xl bg-amber-300 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-60"
                >
                  {sauvegardeEnCours ? "Envoi..." : "Envoyer ma demande au Bureau"}
                </button>
              </form>
            </div>
          )}

          {modeSession !== "inscription" && !aAccesClub && (
            <section className="space-y-3 rounded-2xl border border-amber-300/40 bg-[#0F3970]/90 p-4 shadow-[0_16px_36px_rgba(3,16,38,0.5)] backdrop-blur-md">
              <h1 className="text-base font-extrabold text-amber-200">
                Accès en attente de validation
              </h1>
              <p className="text-xs text-sky-100">
                Statut actuel : <strong>{statutReel}</strong>. Validation du Bureau requise.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModeSession("inscription")}
                  className="rounded-xl border border-sky-200/40 bg-sky-400/20 px-3 py-2 text-xs font-bold text-white"
                >
                  Compléter ma fiche
                </button>
                <button
                  type="button"
                  onClick={() => setOnglet("profil")}
                  className="rounded-xl bg-[#184D92] px-3 py-2 text-xs font-bold text-white"
                >
                  Voir mon profil
                </button>
              </div>
            </section>
          )}

          {aAccesClub && onglet === "accueil" && prochaine && (
            <section className="space-y-4 rounded-3xl border border-sky-200/55 bg-gradient-to-b from-[#0E366D]/95 via-[#0A2854]/96 to-[#071D3E]/96 p-5 shadow-[0_28px_70px_-10px_rgba(1,8,22,0.92),0_0_45px_-10px_rgba(56,189,248,0.3)] ring-1 ring-inset ring-white/20 backdrop-blur-xl">
              <div className="flex flex-col items-center text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-200">
                  ♠️ Prochaine épreuve — {dateProchainJeudiFormatee()}
                </p>
                <h1 className="mt-1 text-xl font-extrabold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
                  {prochaine.titre}
                </h1>
                <p className="text-xs text-sky-100">{prochaine.lieu}</p>
                <div className="mt-2.5">
                  <HorlogeAccueilCompacte />
                </div>
              </div>

              {!inscriptionsOuvertes ? (
                <div className="rounded-2xl border border-rose-400/45 bg-rose-950/55 px-3.5 py-2.5 text-center text-xs font-bold text-rose-200 shadow-inner">
                  Inscriptions clôturées pour ce jeudi (19h30 dépassé)
                </div>
              ) : afficherDecompte ? (
                <div
                  className={`rounded-2xl border p-3.5 text-center shadow-inner ${
                    estDernieresHeures
                      ? "border-amber-300/60 bg-amber-950/40"
                      : "border-sky-300/40 bg-[#082042]/85"
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
                    ⏳ Dernière ligne droite — Clôture à 19h30
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[
                      [heuresR, "H"],
                      [minutesR, "MIN"],
                      [secondesR, "SEC"],
                    ].map(([val, label]) => (
                      <div
                        key={String(label)}
                        className={`rounded-xl border py-2 shadow-md ${
                          estDernieresHeures
                            ? "border-amber-300/50 bg-amber-300/20 text-amber-200"
                            : "border-sky-300/35 bg-[#0F3A73] text-sky-100"
                        }`}
                      >
                        <p className="text-lg font-black leading-none tabular-nums">
                          {String(val).padStart(2, "0")}
                        </p>
                        <p className="mt-1 text-[9px] font-bold tracking-widest text-sky-300">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-2xl border border-sky-300/35 bg-[#082042]/85 px-3.5 py-2.5 text-xs text-sky-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                  <span>🟢 Inscriptions ouvertes</span>
                  <span className="font-semibold text-sky-200">Clôture jeudi à 19h30</span>
                </div>
              )}

              {!inscriptionsOuvertes ? (
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/20 py-3 text-center text-xs font-extrabold text-rose-100">
                  Les inscriptions et désinscriptions sont fermées pour ce jeudi.
                </div>
              ) : !estDejaInscritJeudi ? (
                <button
                  type="button"
                  onClick={() => void inscrireMoiJeudi()}
                  className="w-full rounded-xl border border-amber-100/70 bg-gradient-to-b from-[#FDE073] via-[#F5BD2C] to-[#C8890D] py-3.5 text-sm font-black text-slate-950 shadow-[0_12px_26px_-6px_rgba(245,158,11,0.65)] ring-1 ring-inset ring-white/45 transition hover:brightness-105 active:translate-y-0.5"
                >
                  S&apos;inscrire au tournoi du jeudi
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-center rounded-xl border border-emerald-300/50 bg-gradient-to-b from-emerald-500/35 to-emerald-700/35 py-3 text-xs font-extrabold text-emerald-100 shadow-inner">
                    ✓ Inscrit pour ce jeudi
                  </div>
                  <button
                    type="button"
                    onClick={() => void desinscrireMoiJeudi()}
                    className="rounded-xl border border-rose-300/55 bg-gradient-to-b from-rose-500/40 to-rose-700/45 py-3 text-xs font-extrabold text-rose-100 shadow-md transition hover:brightness-110"
                  >
                    Se désinscrire
                  </button>
                </div>
              )}

              <div className="space-y-2 border-t border-sky-300/25 pt-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase text-amber-200">
                    🏆 Classement du jour ({classementJour.length})
                  </p>
                  <span className="text-[11px] text-sky-200">{nbActifsJour} en jeu</span>
                </div>
                {classementJour.length === 0 ? (
                  <p className="text-xs text-sky-200/80">Aucun joueur inscrit pour le moment.</p>
                ) : (
                  classementJour.map((j, idx) => {
                    const estVainqueur = j.statut === "actif" && nbActifsJour === 1;
                    return (
                      <div
                        key={j.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs shadow-[0_6px_16px_-6px_rgba(2,12,30,0.75)] ${
                          estVainqueur
                            ? "border-amber-200/80 bg-gradient-to-r from-[#8A5A00]/90 via-[#D49B1A]/85 to-[#6E4400]/90 text-white"
                            : j.statut === "elimine"
                            ? "border-sky-900/60 bg-[#082040]/75 text-sky-300/70"
                            : "border-sky-300/30 bg-[#09264E]/90 ring-1 ring-inset ring-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 font-bold text-amber-200">#{idx + 1}</span>
                          <span className="font-semibold">{j.pseudo}</span>
                          {estVainqueur && (
                            <span className="rounded bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                              Vainqueur
                            </span>
                          )}
                        </div>
                        {estBureau && (
                          <button
                            type="button"
                            onClick={() =>
                              void (j.statut === "actif"
                                ? eliminerJoueurJeudi(j.id)
                                : reintegrerJoueurJeudi(j.id))
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold shadow ${
                              j.statut === "actif"
                                ? "bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                                : "bg-gradient-to-b from-[#2563EB] to-[#1A4B9C] text-white"
                            }`}
                          >
                            {j.statut === "actif" ? "Éliminer" : "Réintégrer"}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {aAccesClub && onglet === "calendrier" && (
            <section className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {[
                  ["tous", "Tous"],
                  ["regulier", "Jeudi"],
                  ["gachette", "La Gachette"],
                  ["interclub", "Interclub"],
                  ["main_event", "Main Event"],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setFiltre(k as FiltreAgenda);
                      setGachetteSortieOuverte(false);
                    }}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                      filtre === k
                        ? "border border-amber-100/65 bg-gradient-to-b from-[#FDE073] to-[#D49B1A] text-slate-950 shadow-[0_8px_18px_-6px_rgba(245,158,11,0.65)] ring-1 ring-inset ring-white/40"
                        : "border border-sky-300/35 bg-gradient-to-b from-[#154586]/90 to-[#0B2A57]/90 text-sky-100 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.75)] ring-1 ring-inset ring-white/15 backdrop-blur-md hover:brightness-110"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              {filtre !== "tous" && (
                <div className="space-y-1.5 rounded-2xl border border-sky-200/45 bg-gradient-to-b from-[#14478B]/94 to-[#0B2C5C]/94 p-4 text-xs text-sky-100 shadow-[0_18px_36px_-10px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/15 backdrop-blur-md">
                  <p className="font-extrabold text-amber-200">{TEXTES_EPREUVES[filtre].titre}</p>
                  <p className="leading-relaxed">{TEXTES_EPREUVES[filtre].texte}</p>
                </div>
              )}

              {evenementsFiltres.map((ev) => {
                const inscritsEv = inscritsParEvenement.get(ev.id) ?? ev.inscrits;
                const estInscrit = inscritsEv.includes(acteurId);
                const estJeudiLie = ev.type === "regulier" && estDejaInscritJeudi;
                const estGachette = estEvenementGachette(ev);
                const estSousDossierValidation =
                  ev.type === "interclub" || ev.type === "main_event";
                const stackApercu = Math.max(0, Number(stackSortieInput) || 0);
                const caveSessionEv =
                  cavesSessionGachette[`${ev.id}:${acteurId}`] ?? CAVE_JEUDI_GACHETTE;
                const deltaApercu = stackApercu - caveSessionEv;

                const preinscritsEv = inscriptionsAgendaDb.filter(
                  (r) => r.evenement_id === ev.id && r.statut === "preinscrit",
                );
                const validesEv = inscriptionsAgendaDb.filter(
                  (r) => r.evenement_id === ev.id && r.statut === "inscrit",
                );

                return (
                  <div
                    key={ev.id}
                    className={`space-y-2.5 rounded-2xl border border-sky-200/40 bg-gradient-to-b from-[#134485]/93 to-[#0B2954]/93 p-4 shadow-[0_18px_38px_-12px_rgba(2,12,30,0.85)] ring-1 ring-inset ring-white/15 backdrop-blur-md ${liseresEpreuve(ev.type)}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                          {ev.titre}
                        </p>
                        <p className="text-xs text-sky-100">
                          {ev.dateIso.replace("T", " • ")} — {ev.lieu}
                        </p>
                        <p className="mt-1 text-[11px] text-amber-200">
                          {inscritsEv.length} participant(s) / pré-inscrit(s)
                          {ev.placesMax ? ` • max ${ev.placesMax}` : ""}
                          {estGachette
                            ? ` • Ton stack restant : ${stackGachetteActuel.toLocaleString("fr-FR")} jetons`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        {ev.type === "regulier" && (
                          <button
                            type="button"
                            onClick={() => void inscrireMoiJeudi()}
                            disabled={!inscriptionsOuvertes}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold shadow-md transition active:scale-[0.98] disabled:opacity-50 ${
                              estJeudiLie
                                ? "border border-emerald-300/50 bg-emerald-500/30 text-emerald-100"
                                : "border border-sky-100/50 bg-gradient-to-b from-sky-300 to-sky-500 text-slate-950"
                            }`}
                          >
                            {!inscriptionsOuvertes
                              ? "Clôturé"
                              : estJeudiLie
                              ? "Inscrit (Jeudi)"
                              : "S'inscrire"}
                          </button>
                        )}

                        {ev.type !== "regulier" && estGachette && (
                          <div className="flex gap-1.5">
                            {!estInscrit ? (
                              <button
                                type="button"
                                disabled={caveAutoriseeGachette === 0}
                                onClick={() => void toggleInscriptionTournoi(ev.id)}
                                className={`rounded-xl px-3 py-1.5 text-xs font-bold shadow-md transition active:scale-[0.98] ${
                                  caveAutoriseeGachette === 0
                                    ? "cursor-not-allowed bg-rose-900/60 text-rose-200"
                                    : "border border-rose-100/45 bg-gradient-to-b from-rose-400 to-rose-600 text-white"
                                }`}
                              >
                                {caveAutoriseeGachette === 0
                                  ? "Éliminé (0)"
                                  : `S'inscrire (cave ${caveAutoriseeGachette.toLocaleString("fr-FR")})`}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setStackSortieInput("0");
                                  setGachetteSortieOuverte((v) => !v);
                                }}
                                className="rounded-xl border border-amber-100/60 bg-gradient-to-b from-[#FDE073] to-[#D49B1A] px-3 py-1.5 text-xs font-bold text-slate-950 shadow-md transition active:scale-[0.98]"
                              >
                                Sortir
                              </button>
                            )}
                          </div>
                        )}

                        {ev.type !== "regulier" && !estGachette && estSousDossierValidation && (
                          <button
                            type="button"
                            onClick={() => void toggleInscriptionTournoi(ev.id, true)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold shadow-md transition active:scale-[0.98] ${
                              estInscrit
                                ? "border border-amber-300/55 bg-amber-300/25 text-amber-100"
                                : "border border-sky-100/50 bg-gradient-to-b from-sky-300 to-sky-500 text-slate-950"
                            }`}
                          >
                            {estInscrit ? "Pré-inscrit" : "Pré-inscription"}
                          </button>
                        )}

                        {ev.type !== "regulier" && !estGachette && !estSousDossierValidation && (
                          <button
                            type="button"
                            onClick={() => void toggleInscriptionTournoi(ev.id)}
                            className="rounded-xl border border-sky-100/50 bg-gradient-to-b from-sky-300 to-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-md transition active:scale-[0.98]"
                          >
                            {estInscrit ? "Inscrit" : "S'inscrire"}
                          </button>
                        )}
                      </div>
                    </div>

                    {estSousDossierValidation && (
                      <div className="space-y-2 rounded-xl border border-amber-300/40 bg-[#082144]/92 p-3 text-xs shadow-inner">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-amber-200">
                            📁 Pré-inscriptions en attente de validation Bureau ({preinscritsEv.length})
                          </span>
                          {validesEv.length > 0 && (
                            <span className="text-[11px] font-bold text-emerald-300">
                              {validesEv.length} validé(s)
                            </span>
                          )}
                        </div>

                        {preinscritsEv.length === 0 ? (
                          <p className="text-[11px] text-sky-200/80">
                            Aucune pré-inscription en attente pour cette épreuve.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {preinscritsEv.map((p) => (
                              <div
                                key={`${p.evenement_id}-${p.user_id}`}
                                className="flex items-center justify-between gap-2 rounded-lg border border-sky-300/25 bg-[#0F3A73]/85 px-2.5 py-1.5"
                              >
                                <span className="font-semibold text-white">
                                  ⏳ {p.pseudo || p.user_id}
                                </span>
                                {estBureau ? (
                                  <div className="flex gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void validerPreinscriptionBureau(
                                          ev.id,
                                          p.user_id,
                                          p.pseudo || "Membre",
                                          true,
                                        )
                                      }
                                      className="rounded bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-slate-950 hover:bg-emerald-300"
                                    >
                                      Valider
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void validerPreinscriptionBureau(
                                          ev.id,
                                          p.user_id,
                                          p.pseudo || "Membre",
                                          false,
                                        )
                                      }
                                      className="rounded bg-rose-500/85 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-500"
                                    >
                                      Refuser
                                    </button>
                                  </div>
                                ) : (
                                  <span className="rounded bg-amber-300/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                                    En attente
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {validesEv.length > 0 && (
                          <p className="text-[11px] text-emerald-200">
                            ✓ Validés : {validesEv.map((v) => v.pseudo || v.user_id).join(", ")}
                          </p>
                        )}
                      </div>
                    )}

                    {estGachette && gachetteSortieOuverte && estInscrit && (
                      <div className="space-y-2 rounded-xl border border-amber-300/45 bg-[#082144]/95 p-3 text-xs shadow-inner">
                        <p className="font-bold text-amber-200">
                          Sortie La Gachette — Cave déjà déduite :{" "}
                          {caveSessionEv.toLocaleString("fr-FR")} jetons
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={stackSortieInput}
                            onChange={(e) => setStackSortieInput(e.target.value)}
                            className="flex-1 rounded-lg border border-sky-300/30 bg-[#0F3A73] px-3 py-2 text-sm text-white"
                            placeholder="0"
                          />
                          <button
                            type="button"
                            onClick={() => void enregistrerSortieGachette(ev.id)}
                            className="rounded-lg bg-gradient-to-b from-emerald-300 to-emerald-500 px-3 py-2 font-bold text-slate-950 shadow transition active:scale-[0.98]"
                          >
                            Valider
                          </button>
                        </div>
                        <p className="text-[11px] text-sky-200">
                          Ajout au stack restant :{" "}
                          <strong className="text-white">
                            +{stackApercu.toLocaleString("fr-FR")} jetons
                          </strong>{" "}
                          (bilan soirée :{" "}
                          <strong className={deltaApercu < 0 ? "text-rose-300" : "text-emerald-300"}>
                            {formaterDeltaJetons(deltaApercu)}
                          </strong>
                          )
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {aAccesClub && onglet === "classements" && (
            <section className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSousTop("championnat")}
                  className={`rounded-2xl border py-3 text-xs font-extrabold transition active:translate-y-0.5 ${
                    sousTop === "championnat"
                      ? "border-amber-100/75 bg-gradient-to-b from-[#FDE073] via-[#F5BD2C] to-[#C8890D] text-slate-950 shadow-[0_12px_24px_-6px_rgba(245,158,11,0.7)] ring-1 ring-inset ring-white/50"
                      : "border-amber-300/40 bg-gradient-to-b from-[#7A5410]/85 to-[#4A3208]/90 text-amber-100 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/15 hover:brightness-110"
                  }`}
                >
                  🏆 Jeudi
                </button>
                <button
                  type="button"
                  onClick={() => setSousTop("gachette")}
                  className={`rounded-2xl border py-3 text-xs font-extrabold transition active:translate-y-0.5 ${
                    sousTop === "gachette"
                      ? "border-rose-200/80 bg-gradient-to-b from-[#FB7185] via-[#E11D48] to-[#9F1239] text-white shadow-[0_12px_24px_-6px_rgba(225,29,72,0.7)] ring-1 ring-inset ring-white/40"
                      : "border-rose-300/40 bg-gradient-to-b from-[#781632]/85 to-[#4A0D1E]/90 text-rose-100 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/15 hover:brightness-110"
                  }`}
                >
                  🎯 La Gachette
                </button>
                <button
                  type="button"
                  onClick={() => setSousTop("interclub")}
                  className={`rounded-2xl border py-3 text-xs font-extrabold transition active:translate-y-0.5 ${
                    sousTop === "interclub"
                      ? "border-orange-200/80 bg-gradient-to-b from-[#FB923C] via-[#EA580C] to-[#9A3412] text-white shadow-[0_12px_24px_-6px_rgba(234,88,12,0.7)] ring-1 ring-inset ring-white/40"
                      : "border-orange-300/40 bg-gradient-to-b from-[#7C2D12]/85 to-[#431407]/90 text-orange-100 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/15 hover:brightness-110"
                  }`}
                >
                  🤝 Interclub
                </button>
              </div>

              {sousTop === "championnat" && (
                <TopTab
                  isBureau={estBureau}
                  pointsSoireeJeudi={pointsSoireeJeudi}
                  moisSoireeJeudi={moisSoireeJeudi}
                  modeVue="championnat"
                />
              )}

              {sousTop === "gachette" && (
                <TopTab
                  isBureau={estBureau}
                  pointsSoireeJeudi={pointsSoireeJeudi}
                  moisSoireeJeudi={moisSoireeJeudi}
                  modeVue="gachette"
                />
              )}

              {sousTop === "interclub" && (
                <TopInterclubTab
                  isBureau={estBureau}
                  joueursClub={joueursClubOptions}
                  resultats={resultatsInterclub}
                  onEnregistrer={handleEnregistrerInterclub}
                  onSupprimer={handleSupprimerInterclub}
                />
              )}
            </section>
          )}

          {aAccesClub && onglet === "club" && (
            <section className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    [
                      "discussions",
                      "Salon",
                      "from-emerald-400 via-emerald-500 to-teal-700 border-emerald-200/75 shadow-[0_12px_24px_-8px_rgba(16,185,129,0.65)]",
                    ],
                    [
                      "programme",
                      "Programme",
                      "from-sky-400 via-blue-500 to-blue-700 border-sky-200/75 shadow-[0_12px_24px_-8px_rgba(59,130,246,0.65)]",
                    ],
                    [
                      "esprit",
                      "Esprit club",
                      "from-cyan-400 via-teal-500 to-cyan-700 border-cyan-200/75 shadow-[0_12px_24px_-8px_rgba(6,182,212,0.65)]",
                    ],
                    [
                      "reglement",
                      "Règlement",
                      "from-indigo-400 via-blue-600 to-slate-800 border-indigo-200/70 shadow-[0_12px_24px_-8px_rgba(99,102,241,0.6)]",
                    ],
                    [
                      "boutique",
                      "Boutique O.P.C",
                      "from-amber-400 via-amber-500 to-yellow-700 border-amber-200/75 shadow-[0_12px_24px_-8px_rgba(245,158,11,0.65)]",
                    ],
                    [
                      "medias",
                      "Médias",
                      "from-fuchsia-400 via-purple-500 to-violet-700 border-fuchsia-200/75 shadow-[0_12px_24px_-8px_rgba(168,85,247,0.65)]",
                    ],
                  ] as const
                ).map(([k, label, grad]) => {
                  const actif = sousClub === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSousClub(k)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border bg-gradient-to-b px-2 py-3 text-xs font-extrabold text-white ring-1 ring-inset ring-white/30 transition active:translate-y-0.5 ${grad} ${
                        actif
                          ? "ring-2 ring-amber-200 brightness-110"
                          : "opacity-92 hover:brightness-110"
                      }`}
                    >
                      <IconeClubModerne cle={k} />
                      <span className="text-[11px] tracking-wide drop-shadow">{label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSousClub("partenaires")}
                  className={`col-span-3 flex items-center justify-center gap-2 rounded-2xl border border-orange-200/75 bg-gradient-to-r from-[#B45309] via-[#EA580C] to-[#9A3412] py-2.5 text-xs font-extrabold text-white shadow-[0_12px_26px_-8px_rgba(234,88,12,0.65)] ring-1 ring-inset ring-white/30 transition active:translate-y-0.5 ${
                    sousClub === "partenaires"
                      ? "ring-2 ring-amber-200 brightness-110"
                      : "hover:brightness-110"
                  }`}
                >
                  <IconeClubModerne cle="partenaires" />
                  <span className="drop-shadow">Partenaires officiels</span>
                </button>
              </div>

              {sousClub === "discussions" && (
                <div className="space-y-3">
                  <form
                    onSubmit={publierMessageClub}
                    className="space-y-2.5 rounded-2xl border border-sky-200/45 bg-gradient-to-b from-[#134485]/94 to-[#0B2954]/94 p-4 shadow-[0_20px_42px_-12px_rgba(2,12,30,0.85)] ring-1 ring-inset ring-white/15 backdrop-blur-md"
                  >
                    <div className="flex flex-wrap gap-1.5">
                      {(["discussion", "tournoi_voisin", "bon_plan"] as CategorieDiscussion[]).map(
                        (cat) => {
                          const meta = META_CATEGORIE[cat];
                          const actif = nouveauMsgClub.categorie === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setNouveauMsgClub((p) => ({ ...p, categorie: cat }))}
                              className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                                actif
                                  ? meta.actifClass
                                  : "border-sky-300/30 bg-[#0A264E]/80 text-sky-200 hover:text-white"
                              }`}
                            >
                              {meta.emoji} {meta.label}
                            </button>
                          );
                        },
                      )}
                    </div>

                    <input
                      placeholder="Titre (optionnel) — ex : Covoit pour jeudi"
                      value={nouveauMsgClub.titre}
                      onChange={(e) => setNouveauMsgClub((p) => ({ ...p, titre: e.target.value }))}
                      className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E]/90 px-3 py-2 text-xs text-white placeholder:text-sky-300/60"
                    />

                    <textarea
                      rows={3}
                      placeholder="Partage une info, une main sympa ou une idée de sortie..."
                      value={nouveauMsgClub.contenu}
                      onChange={(e) => setNouveauMsgClub((p) => ({ ...p, contenu: e.target.value }))}
                      className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E]/90 px-3 py-2 text-xs text-white placeholder:text-sky-300/60"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <input
                        placeholder="Lieu / date (optionnel)"
                        value={nouveauMsgClub.dateLieu}
                        onChange={(e) =>
                          setNouveauMsgClub((p) => ({ ...p, dateLieu: e.target.value }))
                        }
                        className="flex-1 rounded-xl border border-sky-300/30 bg-[#0A264E]/90 px-3 py-1.5 text-[11px] text-white placeholder:text-sky-300/60"
                      />
                      <button
                        type="submit"
                        disabled={publicationEnCours}
                        className="rounded-xl border border-amber-100/65 bg-gradient-to-b from-[#FDE073] to-[#D49B1A] px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[0_8px_18px_-6px_rgba(245,158,11,0.65)] ring-1 ring-inset ring-white/40 transition hover:brightness-105 active:translate-y-0.5 disabled:opacity-50"
                      >
                        {publicationEnCours ? "Envoi..." : "Publier"}
                      </button>
                    </div>
                  </form>

                  {chargementDiscussions && messagesClub.length === 0 ? (
                    <p className="py-4 text-center text-xs text-sky-100">Chargement du salon...</p>
                  ) : messagesClub.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-sky-200/40 bg-[#103D78]/70 p-6 text-center text-xs text-sky-100">
                      Le salon est tout calme — lance la première discussion !
                    </div>
                  ) : (
                    messagesClub.map((m) => {
                      const meta = META_CATEGORIE[m.categorie] ?? META_CATEGORIE.discussion;
                      return (
                        <article
                          key={m.id}
                          className="space-y-2 rounded-2xl border border-sky-200/35 bg-gradient-to-b from-[#12417F]/92 to-[#0B2954]/92 p-4 text-xs shadow-[0_14px_30px_-10px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/15 backdrop-blur-md"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-white">{m.auteur}</span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                              >
                                {meta.emoji} {meta.label}
                              </span>
                            </div>
                            <span className="text-[11px] text-sky-200">{m.creeLe}</span>
                          </div>

                          {m.titre && <p className="text-sm font-bold text-amber-200">{m.titre}</p>}

                          <p className="whitespace-pre-wrap leading-relaxed text-sky-50">
                            {m.contenu}
                          </p>

                          {(m.dateLieu || m.lien) && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-sky-100">
                              {m.dateLieu && (
                                <span className="rounded-lg bg-[#0A264E]/90 px-2 py-0.5">
                                  📍 {m.dateLieu}
                                </span>
                              )}
                              {m.lien && (
                                <a
                                  href={m.lien}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg bg-sky-400/25 px-2 py-0.5 font-semibold text-white hover:underline"
                                >
                                  Voir le lien →
                                </a>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-2 pt-1">
                            {(estBureau || m.auteurId === acteurId) && (
                              <button
                                type="button"
                                onClick={() => void supprimerMessageClub(m.id)}
                                className="rounded-lg border border-rose-300/40 bg-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500/40"
                              >
                                Suppr.
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void likerMessageClub(m)}
                              className="rounded-lg border border-amber-300/45 bg-amber-300/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-300/30 active:scale-[0.96]"
                            >
                              ♥ {m.likes}
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              )}

              {sousClub === "programme" && (
                <div className="space-y-3 rounded-2xl border border-sky-200/40 bg-gradient-to-b from-[#134485]/94 to-[#0B2954]/94 p-4 text-xs text-sky-50 shadow-xl ring-1 ring-inset ring-white/15 backdrop-blur-md">
                  <div className="overflow-hidden rounded-2xl border border-sky-300/35 bg-[#0A264E]">
                    <ImageClub
                      src={LIENS_CLUB.programmeImg}
                      alt="Programme sportif de l'association OPC — Saison 2026/2027"
                      label="Programme"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-sm font-extrabold text-amber-200">
                      Dates clés — Saison 2026/2027
                    </p>
                    <div className="divide-y divide-sky-300/20 rounded-xl border border-sky-300/30 bg-[#0A264E]/85">
                      {PROGRAMME_SPORTIF_26_27.map((item) => (
                        <div
                          key={item.titre}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                        >
                          <span className="font-semibold text-white">{item.titre}</span>
                          <span className="text-sky-200">{item.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 p-3">
                    <p className="font-extrabold text-amber-200">Primes & surprises</p>
                    <p>• 50 € de gains au gagnant de chaque fin de mois (minimum 3 jeudis / mois).</p>
                    <p>• Un jeudi surprise par mois selon les événements.</p>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-sky-300/35 bg-sky-400/15 p-3">
                    <p className="font-extrabold text-sky-100">Championnat Inter-Club (4 manches)</p>
                    <p className="text-sky-200">Meyssac, Les Lotois, Brive et OPC :</p>
                    <ul className="space-y-0.5 text-white">
                      {INTERCLUB_MANCHES.map((m) => (
                        <li key={m}>• {m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {sousClub === "esprit" && (
                <div className="overflow-hidden rounded-3xl border-2 border-sky-200/50 bg-[#11448A]/95 shadow-2xl">
                  <ImageClub
                    src={LIENS_CLUB.espritImg}
                    alt="L'esprit Team Gollum — Officiel Poker Club"
                    label="Esprit club"
                  />
                </div>
              )}

              {sousClub === "reglement" && (
                <div className="space-y-3 rounded-2xl border border-sky-200/40 bg-gradient-to-b from-[#134485]/94 to-[#0B2954]/94 p-4 text-xs text-sky-50 shadow-xl ring-1 ring-inset ring-white/15 backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-amber-200">
                        Règlement intérieur — OPC Larche La Feuillade
                      </p>
                      <p className="text-[11px] text-sky-200">
                        Consultation directe du PDF officiel
                      </p>
                    </div>
                    <a
                      href={LIENS_CLUB.reglementPdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-amber-300 px-3 py-2 font-extrabold text-slate-950 hover:bg-amber-200"
                    >
                      Ouvrir le PDF →
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300/40 bg-emerald-500/15 p-3">
                    <div>
                      <p className="text-sm font-extrabold text-emerald-200">
                        Guide pratique de l’application (Membres)
                      </p>
                      <p className="text-[11px] text-sky-100">
                        Notice simple et ludique pour utiliser toutes les fonctions d’OPC 19.
                      </p>
                    </div>
                    <a
                      href={LIENS_CLUB.guideMembresPdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-emerald-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-300"
                    >
                      Ouvrir le guide →
                    </a>
                  </div>

                  <div className="space-y-2 rounded-xl border border-sky-300/40 bg-[#0A264E]/90 p-3 text-xs text-sky-100">
                    <p className="text-sm font-extrabold text-amber-200">
                      🧠 Mini-Solver Poker OPC (dans l&apos;onglet Profil)
                    </p>
                    <p className="leading-relaxed">
                      Outil pédagogique intégré pour réviser tes spots hors des tables :
                    </p>
                    <ul className="space-y-1 text-sky-100">
                      <li>
                        • <strong className="text-white">Préflop :</strong> choisis tes 2 cartes,
                        ta position et ton tapis (en BB) pour obtenir une recommandation rapide
                        (Raise, Call, All-in ou Fold) avec la grille 13×13.
                      </li>
                      <li>
                        • <strong className="text-white">Cote du pot :</strong> indique le pot, la
                        mise à payer et tes outs (règle x4 au flop / x2 au turn) pour vérifier si
                        un call est rentable (EV+ ou EV-).
                      </li>
                    </ul>
                    <p className="rounded-lg border border-rose-400/60 bg-rose-950/75 px-3 py-1.5 text-center text-[11px] font-semibold text-rose-200">
                      Attention :{" "}
                      <strong className="font-black text-rose-100">Interdiction absolue</strong>{" "}
                      d&apos;utiliser le solver à une table de poker live
                    </p>
                  </div>
                  {estBureau && (
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={LIENS_CLUB.statutsPdf}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-sky-300/35 bg-[#0A264E] px-3 py-1.5 text-[11px] font-bold text-sky-100 hover:brightness-110"
                      >
                        Statuts de l’association →
                      </a>
                      <a
                        href={LIENS_CLUB.annexeBureauPdf}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:brightness-110"
                      >
                        Annexe Bureau →
                      </a>
                    </div>
                  )}

                  <iframe
                    src={LIENS_CLUB.reglementPdf}
                    title="Règlement intérieur OPC 19"
                    className="h-[420px] w-full rounded-xl border border-sky-300/35 bg-white"
                  />
                  <div className="space-y-1.5 rounded-xl border border-sky-300/30 bg-[#0A264E]/85 p-3 leading-relaxed text-sky-100">
                    <p className="font-bold text-amber-200">Points clés à retenir</p>
                    <p>
                      • Adhésion : majeurs non interdits de maison de jeu, validée par le Bureau
                      (journée découverte possible jusqu’à la trêve de Noël).
                    </p>
                    <p>• Dons AssoConnect : montant libre, définitivement acquis.</p>
                    <p>
                      • Règles de police : interdiction de fumer, aucune mise en argent, pas de verres
                      sur les tables, fair-play et respect du jeu.
                    </p>
                    <p>
                      • Championnat CIM : jeudis à partir de 20h (annulé sans membre du Bureau),
                      points selon formule FFPP.
                    </p>
                  </div>
                </div>
              )}

              {sousClub === "boutique" && (
                <div className="space-y-4 rounded-2xl border border-sky-200/40 bg-gradient-to-b from-[#134485]/94 to-[#0B2954]/94 p-4 text-xs text-sky-50 shadow-xl ring-1 ring-inset ring-white/15 backdrop-blur-md">
                  <div className="overflow-hidden rounded-2xl border border-sky-300/35 bg-[#0A264E]">
                    <ImageClub
                      src={LIENS_CLUB.boutiqueImg}
                      alt="Boutique O.P.C — Collection Officielle Team Gollum"
                      label="Boutique O.P.C"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-extrabold text-amber-200">
                        Bon de commande Boutique O.P.C
                      </p>
                      <button
                        type="button"
                        onClick={() => void copierCommandeBoutique()}
                        className="rounded-lg border border-sky-200/45 bg-sky-400/20 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-400/30"
                      >
                        Copier le récap
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <select
                        value={brouillonCmd.produit}
                        onChange={(e) =>
                          setBrouillonCmd((p) => ({ ...p, produit: e.target.value }))
                        }
                        className="col-span-2 rounded-xl border border-sky-300/30 bg-[#0A264E] px-2.5 py-2 text-xs text-white"
                      >
                        {PRODUITS_BOUTIQUE.map((prod) => (
                          <option key={prod} value={prod}>
                            {prod}
                          </option>
                        ))}
                      </select>
                      <select
                        value={brouillonCmd.sexe}
                        onChange={(e) =>
                          setBrouillonCmd((p) => ({ ...p, sexe: e.target.value as SexeCommande }))
                        }
                        className="rounded-xl border border-sky-300/30 bg-[#0A264E] px-2.5 py-2 text-xs text-white"
                      >
                        <option value="Homme">Homme</option>
                        <option value="Femme">Femme</option>
                        <option value="Unisexe">Unisexe</option>
                      </select>
                      <select
                        value={brouillonCmd.taille}
                        onChange={(e) =>
                          setBrouillonCmd((p) => ({
                            ...p,
                            taille: e.target.value as TailleCommande,
                          }))
                        }
                        className="rounded-xl border border-sky-300/30 bg-[#0A264E] px-2.5 py-2 text-xs text-white"
                      >
                        {["XS", "S", "M", "L", "XL", "XXL", "Taille unique"].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={brouillonCmd.quantite}
                        onChange={(e) =>
                          setBrouillonCmd((p) => ({
                            ...p,
                            quantite: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="w-24 rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-xs text-white"
                        placeholder="Qté"
                      />
                      <button
                        type="button"
                        onClick={ajouterLigneBoutique}
                        className="flex-1 rounded-xl bg-amber-300 py-2 font-extrabold text-slate-950 hover:bg-amber-200"
                      >
                        + Ajouter à la commande
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-sky-300/30">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#0A264E] text-sky-200">
                          <tr>
                            <th className="px-3 py-2">Produit</th>
                            <th className="px-2 py-2">Sexe</th>
                            <th className="px-2 py-2">Taille</th>
                            <th className="px-2 py-2 text-center">Qté</th>
                            <th className="px-2 py-2 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-300/15 bg-[#0D3366]/85">
                          {lignesCommande.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-3 py-4 text-center text-sky-200">
                                Aucun article sélectionné.
                              </td>
                            </tr>
                          ) : (
                            lignesCommande.map((l) => (
                              <tr key={l.id}>
                                <td className="px-3 py-2 font-semibold text-white">{l.produit}</td>
                                <td className="px-2 py-2 text-sky-100">{l.sexe}</td>
                                <td className="px-2 py-2 text-amber-200">{l.taille}</td>
                                <td className="px-2 py-2 text-center font-bold text-white">
                                  {l.quantite}
                                </td>
                                <td className="px-2 py-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => supprimerLigneBoutique(l.id)}
                                    className="rounded bg-rose-500/30 px-2 py-1 text-[11px] font-bold text-rose-100 hover:bg-rose-500/40"
                                  >
                                    Retirer
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {sousClub === "medias" && (
                <div className="space-y-3 text-xs">
                  {[
                    {
                      cle: "facebook" as CleMarque,
                      nom: "Facebook",
                      sousTitre: "Officiel Poker Club (since 2009)",
                      desc: "Actualités, photos des tournois du jeudi, annonces de manches et souvenirs de la Team Gollum.",
                      url: LIENS_CLUB.facebook,
                      cta: "Ouvrir le fil",
                    },
                    {
                      cle: "instagram" as CleMarque,
                      nom: "Instagram",
                      sousTitre: "@opcteamgollum",
                      desc: "Formats courts, ambiances de table, sorties casino et coulisses du club.",
                      url: LIENS_CLUB.instagram,
                      cta: "Voir les posts",
                    },
                    {
                      cle: "assoconnect" as CleMarque,
                      nom: "AssoConnect",
                      sousTitre: "Adhésion saison 2026-2027",
                      desc: "Formulaire officiel d'adhésion et suivi administratif du club OPC 19.",
                      url: LIENS_CLUB.assoconnect,
                      cta: "Accéder à l'adhésion",
                    },
                  ].map((item) => (
                    <a
                      key={item.nom}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-3.5 rounded-2xl border border-sky-200/40 bg-gradient-to-b from-[#134485]/93 to-[#0B2954]/93 p-4 shadow-[0_14px_30px_-10px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/15 backdrop-blur-md transition hover:border-amber-300/60 hover:brightness-105"
                    >
                      <LogoMarque cle={item.cle} nom={item.nom} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-black text-white">{item.nom}</p>
                          <span className="rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                            {item.cta} →
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-sky-200">{item.sousTitre}</p>
                        <p className="leading-relaxed text-sky-50">{item.desc}</p>
                      </div>
                    </a>
                  ))}

                  <div className="space-y-1.5 rounded-2xl border border-sky-200/35 bg-[#103D78]/88 p-4 shadow-md backdrop-blur-md">
                    <p className="text-sm font-extrabold text-amber-200">
                      Articles & revues de presse
                    </p>
                    <p className="text-sky-100">
                      Les liens d’articles locaux (presse régionale, interclubs, reportages) pourront
                      être ajoutés ici au fil de la saison.
                    </p>
                  </div>
                </div>
              )}

              {sousClub === "partenaires" &&
                PARTENAIRES_CLUB.map((p) => (
                  <a
                    key={p.nom}
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-3.5 rounded-2xl border border-sky-200/40 bg-gradient-to-b from-[#134485]/93 to-[#0B2954]/93 p-4 text-xs shadow-[0_14px_30px_-10px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/15 backdrop-blur-md transition hover:border-amber-300/60 hover:brightness-105"
                  >
                    <LogoMarque cle={p.cle} nom={p.nom} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-black text-white">{p.nom}</h2>
                        <span className="rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                          {p.role}
                        </span>
                      </div>
                      <p className="leading-relaxed text-sky-50">{p.description}</p>
                      <span className="inline-block pt-0.5 font-extrabold text-amber-200">
                        {p.cta} →
                      </span>
                    </div>
                  </a>
                ))}
            </section>
          )}

          {modeSession !== "inscription" && onglet === "profil" && profilAuth && (
            <div className="space-y-3.5">
              <section className="space-y-3 rounded-2xl border border-sky-200/45 bg-gradient-to-b from-[#14478B]/94 to-[#0B2B58]/94 p-4 text-xs text-sky-50 shadow-[0_20px_42px_-12px_rgba(2,12,30,0.85)] ring-1 ring-inset ring-white/20 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <h1 className="flex items-center text-base font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                    Mon profil
                    <BadgeRadie estRadie={estRadieCompte} />
                  </h1>
                  {!editionProfil && (
                    <button
                      type="button"
                      onClick={() => setEditionProfil(true)}
                      className="rounded-xl border border-amber-100/65 bg-gradient-to-b from-[#FDE073] to-[#D49B1A] px-3.5 py-1.5 font-black text-slate-950 shadow-[0_8px_18px_-6px_rgba(245,158,11,0.6)] ring-1 ring-inset ring-white/40 transition hover:brightness-105"
                    >
                      Modifier
                    </button>
                  )}
                </div>
                {editionProfil ? (
                  <form onSubmit={enregistrerProfilSupabase} className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="Prénom"
                        value={formProfil.prenom}
                        onChange={(e) => setFormProfil({ ...formProfil, prenom: e.target.value })}
                        className="rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-sm text-white"
                      />
                      <input
                        placeholder="Nom"
                        value={formProfil.nom}
                        onChange={(e) => setFormProfil({ ...formProfil, nom: e.target.value })}
                        className="rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-sm text-white"
                      />
                      <input
                        placeholder="Pseudo"
                        value={formProfil.pseudo}
                        onChange={(e) => setFormProfil({ ...formProfil, pseudo: e.target.value })}
                        className="rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-sm text-white"
                      />
                      <input
                        placeholder="Téléphone"
                        value={formProfil.telephone}
                        onChange={(e) => setFormProfil({ ...formProfil, telephone: e.target.value })}
                        className="rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={sauvegardeEnCours}
                        className="flex-1 rounded-xl bg-amber-300 py-2.5 text-sm font-extrabold text-slate-950"
                      >
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditionProfil(false)}
                        className="rounded-xl bg-[#194E94] px-4 py-2.5 text-sm font-bold text-white"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-1">
                    <p>
                      Identité :{" "}
                      <strong>
                        {`${profilDb?.prenom ?? ""} ${profilDb?.nom ?? ""}`.trim() || "—"}
                      </strong>{" "}
                      ({pseudoAffiche})
                    </p>
                    <p>E-mail : {profilDb?.email ?? profilAuth.email ?? "—"}</p>
                    <p>
                      Rôle : <strong className="text-amber-200">{profilAuth.role}</strong> • Statut :{" "}
                      <strong>{statutReel}</strong>
                    </p>
                  </div>
                )}
              </section>

              <section className="space-y-3 rounded-2xl border border-sky-200/45 bg-gradient-to-b from-[#134485]/94 to-[#0A264E]/94 p-4 text-xs text-sky-50 shadow-[0_20px_42px_-12px_rgba(2,12,30,0.85)] ring-1 ring-inset ring-white/20 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-amber-200 drop-shadow">
                    📊 Récapitulatif des performances
                  </h2>
                  <span className="text-[11px] text-sky-200">
                    {recapJoueur.nbEpreuvesEngagees} épreuve(s) active(s)
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-2xl border border-emerald-200/65 bg-gradient-to-b from-emerald-500/90 to-emerald-700/95 p-3 shadow-[0_12px_22px_-8px_rgba(16,185,129,0.6)] ring-1 ring-inset ring-white/30">
                    <p className="text-[10px] font-bold text-emerald-50">Rang Jeudi</p>
                    <p className="mt-0.5 text-base font-black text-white drop-shadow">
                      {recapJoueur.rangJeudi ? `#${recapJoueur.rangJeudi}` : "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-100/70 bg-gradient-to-b from-[#F5BD2C] to-[#C27803] p-3 shadow-[0_12px_22px_-8px_rgba(245,158,11,0.6)] ring-1 ring-inset ring-white/35">
                    <p className="text-[10px] font-bold text-amber-950">Pts soirée</p>
                    <p className="mt-0.5 text-base font-black text-white drop-shadow">
                      {recapJoueur.pointsJeudi}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-rose-200/65 bg-gradient-to-b from-rose-500/90 to-rose-800/95 p-3 shadow-[0_12px_22px_-8px_rgba(244,63,94,0.6)] ring-1 ring-inset ring-white/30">
                    <p className="text-[10px] font-bold text-rose-50">Solde Gachette</p>
                    <p className="mt-0.5 text-base font-black text-white drop-shadow">
                      {formaterDeltaJetons(recapJoueur.deltaCumuleGachette)}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-sky-200">
                  Stack La Gachette restant :{" "}
                  <strong className="text-white">
                    {recapJoueur.capitalEstimeGachette.toLocaleString("fr-FR")}
                  </strong>{" "}
                  / {CAPITAL_SAISON_GACHETTE.toLocaleString("fr-FR")} jetons
                </p>

                <div className="space-y-2">
                  {recapJoueur.epreuves.map((ep) => (
                    <div
                      key={ep.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border border-sky-300/30 bg-gradient-to-r from-[#0F3970]/95 to-[#09244A]/95 px-3 py-2.5 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/10 ${liseresEpreuve(ep.type)}`}
                    >
                      <span className="font-semibold text-white">{ep.titre}</span>
                      <span className="shrink-0 rounded-full border border-sky-200/30 bg-[#194E94]/90 px-2.5 py-0.5 text-[11px] font-semibold text-sky-100 shadow-inner">
                        {ep.etat}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
              
 <p className="rounded-xl border border-rose-400/60 bg-rose-950/75 px-3.5 py-2 text-center text-xs font-semibold text-rose-200 shadow-sm">
                Attention : <strong className="font-black text-rose-100">Interdiction absolue</strong> d&apos;utiliser le solver à une table de poker live
              </p>
              <PokerSolverWidget />
             
            </div>
          )}

          {onglet === "bureau" && estBureau && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSousBureauVue("membres")}
                  className={`rounded-2xl border py-2.5 text-xs font-extrabold transition active:translate-y-0.5 ${
                    sousBureauVue === "membres"
                      ? "border-amber-100/75 bg-gradient-to-b from-[#FDE073] via-[#F5BD2C] to-[#C8890D] text-slate-950 shadow-[0_12px_24px_-6px_rgba(245,158,11,0.65)] ring-1 ring-inset ring-white/45"
                      : "border-sky-300/35 bg-gradient-to-b from-[#154586]/90 to-[#0B2A57]/90 text-sky-100 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.75)] ring-1 ring-inset ring-white/15"
                  }`}
                >
                  🛡️ Membres & Bureau
                </button>
                <button
                  type="button"
                  onClick={() => setSousBureauVue("sanctions")}
                  className={`rounded-2xl border py-2.5 text-xs font-extrabold transition active:translate-y-0.5 ${
                    sousBureauVue === "sanctions"
                      ? "border-rose-200/80 bg-gradient-to-b from-[#FB7185] via-[#E11D48] to-[#9F1239] text-white shadow-[0_12px_24px_-6px_rgba(225,29,72,0.65)] ring-1 ring-inset ring-white/35"
                      : "border-rose-400/45 bg-gradient-to-b from-[#3B101D]/90 to-[#1F0810]/95 text-rose-200 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.75)] ring-1 ring-inset ring-white/10 hover:brightness-110"
                  }`}
                >
                  🚫 Sanctions (Rouge / Noire)
                </button>
              </div>

              {sousBureauVue === "sanctions" ? (
                <BureauSanctionsTab acteurPseudo={pseudoAffiche} />
              ) : (
                <BureauTab
                  estAdmin={estAdmin}
                  onChangerRole={changerRoleSupabase}
                  demandesEnAttente={demandesEnAttente}
                  membresSaison2026={membresSaison2026}
                  sousBureau={sousBureau}
                  onChangeSousBureau={setSousBureau}
                  rechercheMembre={rechercheMembre}
                  onChangeRechercheMembre={setRechercheMembre}
                  evenements={evenements}
                  tournoiCibleBureau={tournoiCibleBureau}
                  onChangeTournoiCible={setTournoiCibleBureau}
                  membreSelectionneId={membreSelectionneId}
                  onToggleFicheMembre={ouvrirFicheMembreBureau}
                  editionMembreBureau={editionMembreBureau}
                  onSetEditionMembreBureau={setEditionMembreBureau}
                  formMembreBureau={formMembreBureau}
                  onChangeFormMembreBureau={setFormMembreBureau}
                  onEnregistrerMembre={enregistrerMembreBureau}
                  onSupprimerMembre={supprimerMembreBureau}
                  onSupprimerCompteGarderClassement={supprimerCompteGarderClassement}
                  onSupprimerJoueurIntegralement={supprimerJoueurIntegralement}
                  onReinitialiserSaison={reinitialiserSaison}
                  joueursDecouverte={joueursDecouverte}
                  onAjouterDecouverte={ajouterDecouverte}
                  onSupprimerDecouverte={supprimerDecouverte}
                  onChangerStatut={changerStatutSupabase}
                  onToggleAssoConnect={toggleAssoConnectSupabase}
                  onSanctionProgressive={sanctionProgressiveSupabase}
                  onIntegrerTournoi={integrerMembreTournoi}
                  onActualiser={chargerListeBureau}
                  onCopierLien={copierLienInscription}
                />
              )}
            </div>
          )}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-sky-300/25 bg-[#0C3469]/95 shadow-[0_-8px_24px_rgba(3,16,38,0.5)] backdrop-blur-md">
          <div
            className={`mx-auto grid max-w-xl text-[10px] font-semibold ${
              estBureau ? "grid-cols-6" : "grid-cols-5"
            }`}
          >
            {[
              ["accueil", "Accueil", "♠️"],
              ["calendrier", "Agenda", "📅"],
              ["classements", "Top", "🏆"],
              ["club", "Club", "☕"],
              ["profil", "Profil", "👤"],
              ...(estBureau ? [["bureau", "Bureau", "🛡️"]] : []),
            ].map(([k, label, icone]) => {
              const count = badgesOnglets[k as Onglet] ?? 0;
              const actif = onglet === k && modeSession !== "inscription";
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => changerOnglet(k as Onglet)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 transition ${
                    actif ? "text-amber-300" : "text-sky-200/80 hover:text-white"
                  }`}
                >
                  <span className="text-sm leading-none">{icone}</span>
                  <span>{label}</span>
                  {count > 0 && (
                    <span
                      className={`absolute right-2 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-black text-white ${
                        k === "bureau" ? "bg-rose-500" : "bg-amber-400 text-slate-950"
                      }`}
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {showAuthModal && (
          <AuthModal
            initialMode={authInitialMode}
            onClose={() => setShowAuthModal(false)}
            onSuccess={(msg) => notifier(msg)}
          />
        )}
      </div>
    </SanctionsGate>
  );
}
