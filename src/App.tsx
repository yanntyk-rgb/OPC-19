import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type SyntheticEvent,
} from "react";
import {
  EVENEMENTS_INIT,
  INFOS_STATUTS,
  type Evenement,
  type NiveauSanction,
  type Sexe,
  type StatutAdherent,
} from "./data/clubData";
import { supabase, type ProfilAuth } from "./lib/supabase";
import { AuthModal } from "./components/AuthModal";
import { TopTab } from "./components/TopTab";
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

type Onglet = "accueil" | "calendrier" | "classements" | "club" | "profil" | "bureau";
type ModeSession = "bureau" | "membre" | "inscription";
type SousClub = "discussions" | "partenaires" | "reglement";
type SousBureau = "en_attente" | "membres_2026_2027";
type FiltreAgenda = "tous" | "regulier" | "gachette" | "interclub" | "main_event";
type CategorieDiscussion = "discussion" | "tournoi_voisin" | "bon_plan";
type StatutEtendu = StatutAdherent | "sommeil";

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

interface ProfilSupabase {
  id: string;
  email: string | null;
  role: "bureau" | "membre";
  statut: StatutEtendu;
  sanction: NiveauSanction;
  asso_connect_ok: boolean;
  photo_url: string | null;
  prenom: string | null;
  nom: string | null;
  pseudo: string | null;
  telephone: string | null;
  age: number | null;
  sexe: string | null;
}

const PARTENAIRES_CLUB: PartenaireClub[] = [
  {
    nom: "Kill Tilt",
    role: "Formation & communauté poker",
    description:
      "La référence francophone pour progresser au poker : vidéos stratégiques gratuites, guides complets, masterclass et communauté active pour affûter son jeu.",
    url: "https://www.kill-tilt.fr/",
    cta: "Découvrir Kill Tilt",
  },
  {
    nom: "Texapoker",
    role: "Circuits & tournois live",
    description:
      "L'un des principaux organisateurs de tournois de poker live en France et en Europe : calendriers des festivals, étapes régionales et structures officielles.",
    url: "https://www.texapoker.net/fr/",
    cta: "Voir le calendrier Texapoker",
  },
  {
    nom: "Arena Poker Camp",
    role: "Stages & coaching immersif",
    description:
      "Des stages poker tout compris animés par des coachs reconnus pour vivre une expérience conviviale, revoir sa stratégie et franchir un cap aux tables.",
    url: "https://arenapokercamp.com/",
    cta: "Visiter Arena Poker Camp",
  },
  {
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
      "Tournoi hebdomadaire du club comptant pour le classement général mensuel et annuel. L'inscription est synchronisée avec la page d'Accueil.",
  },
  gachette: {
    titre: "Déroulement — La Gachette (Cash Game / Stack cumulé)",
    texte:
      "Format libre sur la saison : stack total initial de 20 000 jetons avec une cave de 5 000 jetons maximum par manche.",
  },
  interclub: {
    titre: "Déroulement — Interclub (Pré-inscription)",
    texte:
      "Rencontres entre clubs partenaires. La pré-inscription aide le Bureau à préparer la sélection finale.",
  },
  main_event: {
    titre: "Déroulement — Main Event OPC (Pré-inscription)",
    texte:
      "Grand tournoi de la saison. Dépose ta pré-inscription depuis l'onglet « Tous ».",
  },
};

const PROFIL_SELECT =
  "id, email, role, statut, sanction, asso_connect_ok, photo_url, prenom, nom, pseudo, telephone, age, sexe";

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

function clotureJeudiParisMs(dateIso: string): number {
  const [y, m, d] = dateIso.split("-").map(Number);
  const utcCandidate = Date.UTC(y, (m || 1) - 1, d || 1, 19, 30, 0);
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

  const [sousBureau, setSousBureau] = useState<SousBureau>("en_attente");
  const [rechercheMembre, setRechercheMembre] = useState("");
  const [membreSelectionneId, setMembreSelectionneId] = useState<string | null>(null);
  const [editionMembreBureau, setEditionMembreBureau] = useState(false);
  const [formMembreBureau, setFormMembreBureau] = useState({
    prenom: "",
    nom: "",
    pseudo: "",
    telephone: "",
    age: "",
    sexe: "Homme" as Sexe,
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
  const [majJeudiCount, setMajJeudiCount] = useState(0);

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

  const [evenements, setEvenements] = useState<Evenement[]>(() =>
    lireStockage("opc-evenements-v2", EVENEMENTS_INIT),
  );
  const [tournoiCibleBureau, setTournoiCibleBureau] = useState<string>(
    () => EVENEMENTS_INIT[0]?.id ?? "",
  );

  const [messagesClub, setMessagesClub] = useState<MessageClub[]>([]);
  const [chargementDiscussions, setChargementDiscussions] = useState(false);
  const [nouveauMsgClub, setNouveauMsgClub] = useState({
    categorie: "discussion" as CategorieDiscussion,
    titre: "",
    contenu: "",
    dateLieu: "",
    lien: "",
  });

  const [filtre, setFiltre] = useState<FiltreAgenda>("tous");
  const [sousClub, setSousClub] = useState<SousClub>("discussions");
  const [message, setMessage] = useState<string | null>(null);
  const timerMessage = useRef<number | null>(null);

  const [joueursJeudiLive, setJoueursJeudiLive] = useState<JoueurJeudiLive[]>(() =>
    lireStockage("opc-jeudi-live-v1", []),
  );
  const [gachetteSortieOuverte, setGachetteSortieOuverte] = useState(false);
  const [stackSortieInput, setStackSortieInput] = useState("20000");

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

  const notifier = useCallback((texte: string) => {
    setMessage(texte);
    if (timerMessage.current !== null) window.clearTimeout(timerMessage.current);
    timerMessage.current = window.setTimeout(() => setMessage(null), 3200);
  }, []);

  useEffect(
    () => () => {
      if (timerMessage.current !== null) window.clearTimeout(timerMessage.current);
    },
    [],
  );

  const chargerListeBureau = useCallback(async () => {
    const { data, error } = await supabase
      .from("profils")
      .select(PROFIL_SELECT)
      .order("pseudo", { ascending: true });

    if (!error && Array.isArray(data)) {
      setProfilsBureau(
        data.map((row) => ({
          id: row.id,
          email: row.email ?? null,
          role: row.role === "bureau" ? "bureau" : "membre",
          statut: (row.statut as StatutEtendu) || "en_attente",
          sanction: (row.sanction as NiveauSanction) || "aucun",
          asso_connect_ok: Boolean(row.asso_connect_ok),
          photo_url: row.photo_url ?? null,
          prenom: row.prenom ?? null,
          nom: row.nom ?? null,
          pseudo: row.pseudo ?? null,
          telephone: row.telephone ?? null,
          age: typeof row.age === "number" ? row.age : null,
          sexe: row.sexe ?? null,
        })),
      );
    }
  }, []);

  useEffect(() => {
    let actif = true;

    const chargerProfil = async (userId: string, email: string | null) => {
      const { data, error } = await supabase
        .from("profils")
        .select(PROFIL_SELECT)
        .eq("id", userId)
        .maybeSingle();

      if (!actif) return;

      const roleFinal: "bureau" | "membre" = data?.role === "bureau" ? "bureau" : "membre";
      const statutFinal: StatutEtendu =
        roleFinal === "bureau" ? "actif" : (data?.statut as StatutEtendu) || "en_attente";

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

      if (roleFinal === "bureau") await chargerListeBureau();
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

  const dateJeudiActif = prochainJeudiIsoParis();
  const estConnecte = Boolean(profilAuth);
  const estBureau = profilAuth?.role === "bureau";
  const statutReel: StatutEtendu = profilDb?.statut ?? "en_attente";
  const estValideParBureau =
    estBureau || statutReel === "actif" || statutReel === "membre_honneur";
  const aAccesClub = estConnecte && estValideParBureau && modeSession !== "inscription";

  const [maintenantTs, setMaintenantTs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setMaintenantTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const clotureJeudiTs = useMemo(() => clotureJeudiParisMs(dateJeudiActif), [dateJeudiActif]);
  const msRestants = Math.max(0, clotureJeudiTs - maintenantTs);
  const inscriptionsOuvertes = msRestants > 0;
  const estDernieresHeures = inscriptionsOuvertes && msRestants <= 2 * 60 * 60 * 1000;
  const joursR = Math.floor(msRestants / (1000 * 60 * 60 * 24));
  const heuresR = Math.floor((msRestants / (1000 * 60 * 60)) % 24);
  const minutesR = Math.floor((msRestants / (1000 * 60)) % 60);
  const secondesR = Math.floor((msRestants / 1000) % 60);

  useEffect(() => {
    if (!estConnecte || !estValideParBureau) return;
    let actif = true;

    const rafraichirJeudi = async (incrementerBadge: boolean) => {
      const liste = await chargerJoueursJeudiDb(dateJeudiActif);
      if (!actif) return;
      setJoueursJeudiLive(liste);
      if (incrementerBadge) {
        setMajJeudiCount((prev) => (ongletRef.current === "accueil" ? 0 : prev + 1));
      }
    };

    rafraichirJeudi(false);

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
        () => rafraichirJeudi(true),
      )
      .subscribe();

    return () => {
      actif = false;
      supabase.removeChannel(canal);
    };
  }, [estConnecte, estValideParBureau, dateJeudiActif]);

  const chargerDiscussionsClub = useCallback(async () => {
    setChargementDiscussions(true);
    const { data, error } = await supabase
      .from("club_discussions")
      .select("id, auteur_id, auteur_pseudo, categorie, titre, contenu, date_lieu, lien, likes, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    setChargementDiscussions(false);

    if (!error && Array.isArray(data)) {
      setMessagesClub(
        data.map((row) => ({
          id: row.id,
          auteurId: row.auteur_id ?? null,
          auteur: row.auteur_pseudo || "Membre",
          categorie: (row.categorie as CategorieDiscussion) || "discussion",
          titre: row.titre ?? undefined,
          contenu: row.contenu,
          dateLieu: row.date_lieu ?? undefined,
          lien: row.lien ?? undefined,
          likes: typeof row.likes === "number" ? row.likes : 0,
          createdAtIso: row.created_at || "",
          creeLe: row.created_at
            ? new Date(row.created_at).toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
        })),
      );
    }
  }, []);

  useEffect(() => {
    if (!estConnecte || !estValideParBureau) return;
    chargerDiscussionsClub();
    const canal = supabase
      .channel("club-discussions-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "club_discussions" }, () => {
        chargerDiscussionsClub();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [estConnecte, estValideParBureau, chargerDiscussionsClub]);

  const pseudoAffiche = (profilDb?.pseudo || profilAuth?.email?.split("@")[0] || "Membre").trim();

  const ouvrirAuth = (mode: "connexion" | "inscription") => {
    setAuthInitialMode(mode);
    setShowAuthModal(true);
  };

  const changerOnglet = (cible: Onglet) => {
    if (modeSession === "inscription") setModeSession("membre");
    setOnglet(cible);
    const maintenant = new Date().toISOString();
    if (cible === "accueil") setMajJeudiCount(0);
    if (cible !== "profil") setVues((prev) => ({ ...prev, [cible]: maintenant }));
  };

  const publierMessageClub = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profilAuth) return notifier("Connecte-toi pour publier dans le salon.");
    if (!nouveauMsgClub.contenu.trim()) return notifier("Écris un petit message avant de publier.");
    const lienPropre = nouveauMsgClub.lien.trim();
    const { error } = await supabase.from("club_discussions").insert({
      auteur_id: profilAuth.id,
      auteur_pseudo: pseudoAffiche,
      categorie: nouveauMsgClub.categorie,
      titre: nouveauMsgClub.titre.trim() || null,
      contenu: nouveauMsgClub.contenu.trim(),
      date_lieu: nouveauMsgClub.dateLieu.trim() || null,
      lien: lienPropre ? (lienPropre.startsWith("http") ? lienPropre : `https://${lienPropre}`) : null,
      likes: 0,
    });
    if (error) return notifier(`Erreur publication : ${error.message}`);
    setNouveauMsgClub({ categorie: "discussion", titre: "", contenu: "", dateLieu: "", lien: "" });
    notifier("Message publié dans le salon du club !");
    await chargerDiscussionsClub();
  };

  const likerMessageClub = async (msg: MessageClub) => {
    const nouveauxLikes = msg.likes + 1;
    setMessagesClub((prev) => prev.map((x) => (x.id === msg.id ? { ...x, likes: nouveauxLikes } : x)));
    const { error } = await supabase
      .from("club_discussions")
      .update({ likes: nouveauxLikes })
      .eq("id", msg.id);
    if (error) {
      notifier(`Erreur like : ${error.message}`);
      chargerDiscussionsClub();
    }
  };

  const supprimerMessageClub = async (id: string) => {
    const { error } = await supabase.from("club_discussions").delete().eq("id", id);
    if (error) return notifier(`Erreur suppression : ${error.message}`);
    setMessagesClub((prev) => prev.filter((x) => x.id !== id));
    notifier("Message supprimé.");
  };

  const enregistrerProfilSupabase = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profilAuth) return notifier("Connecte-toi d'abord avec ton compte Supabase.");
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
    notifier("Profil enregistré dans Supabase !");
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) return notifier("Photo trop lourde (max 1,5 Mo).");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const soumettreInscription = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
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
      statut: "en_attente" as StatutEtendu,
    };
    const { error } = await supabase.from("profils").update(payload).eq("id", profilAuth.id);
    setSauvegardeEnCours(false);
    if (error) return notifier(`Erreur envoi dossier : ${error.message}`);
    setProfilDb((prev) => (prev ? { ...prev, ...payload } : null));
    setModeSession("membre");
    notifier("Demande envoyée au Bureau. Accès activé après validation.");
  };

  const changerStatutSupabase = async (id: string, statut: StatutEtendu) => {
    if (!estBureau) return;
    const { error } = await supabase.from("profils").update({ statut }).eq("id", id);
    if (error) return notifier(`Erreur statut : ${error.message}`);
    setProfilsBureau((prev) => prev.map((p) => (p.id === id ? { ...p, statut } : p)));
    if (profilDb?.id === id) setProfilDb((prev) => (prev ? { ...prev, statut } : null));
    notifier(statut === "actif" ? "Membre validé (2026-2027)." : `Statut : ${statut}`);
  };

  const ouvrirFicheMembreBureau = (p: ProfilSupabase) => {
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

  const supprimerMembreBureau = async (p: ProfilSupabase) => {
    if (!estBureau) return;
    const nomAffiche = p.pseudo || p.email || p.id;
    if (!window.confirm(`Supprimer définitivement la fiche de ${nomAffiche} ?`)) return;
    const { error } = await supabase.from("profils").delete().eq("id", p.id);
    if (error) return notifier(`Erreur suppression : ${error.message}`);
    setProfilsBureau((prev) => prev.filter((x) => x.id !== p.id));
    if (membreSelectionneId === p.id) setMembreSelectionneId(null);
    notifier(`Fiche de ${nomAffiche} supprimée.`);
  };

  const integrerMembreTournoi = async (p: ProfilSupabase) => {
    if (!estBureau || !tournoiCibleBureau) return;
    const ev = evenements.find((e) => e.id === tournoiCibleBureau);
    if (!ev) return;
    setEvenements((prev) =>
      prev.map((item) =>
        item.id !== ev.id || item.inscrits.includes(p.id)
          ? item
          : { ...item, inscrits: [...item.inscrits, p.id] },
      ),
    );
    if (ev.type === "regulier") {
      const pseudoMembre = (p.pseudo || p.prenom || p.email?.split("@")[0] || "Membre").trim();
      setJoueursJeudiLive((prev) =>
        prev.some((j) => j.id === p.id)
          ? prev
          : [...prev, { id: p.id, pseudo: pseudoMembre, statut: "actif" }],
      );
      await inscrireJoueurJeudiDb(dateJeudiActif, p.id, pseudoMembre);
    }
    notifier(`${p.pseudo || "Joueur"} intégré à « ${ev.titre} ».`);
  };

  const toggleAssoConnectSupabase = async (id: string, actuel: boolean) => {
    if (!estBureau) return;
    const next = !actuel;
    const { error } = await supabase.from("profils").update({ asso_connect_ok: next }).eq("id", id);
    if (error) return notifier(`Erreur AssoConnect : ${error.message}`);
    setProfilsBureau((prev) => prev.map((p) => (p.id === id ? { ...p, asso_connect_ok: next } : p)));
  };

  const sanctionProgressiveSupabase = async (item: ProfilSupabase) => {
    if (!estBureau) return;
    const ordre: Record<NiveauSanction, { next: NiveauSanction; statut: StatutEtendu; label: string }> = {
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

  const toggleInscriptionTournoi = (evId: string, estPreinscription = false) => {
    if (!aAccesClub || !profilAuth) return;
    const acteurId = profilAuth.id;
    let actionLabel = estPreinscription ? "Pré-inscription enregistrée." : "Inscription mise à jour.";
    setEvenements((prev) =>
      prev.map((ev) => {
        if (ev.id !== evId) return ev;
        const deja = ev.inscrits.includes(acteurId);
        if (!deja && ev.placesMax && ev.inscrits.length >= ev.placesMax) {
          actionLabel = "Complet !";
          return ev;
        }
        if (deja && estPreinscription) actionLabel = "Pré-inscription annulée.";
        return {
          ...ev,
          inscrits: deja ? ev.inscrits.filter((x) => x !== acteurId) : [...ev.inscrits, acteurId],
        };
      }),
    );
    notifier(actionLabel);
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

  const enregistrerSortieGachette = (evId: string) => {
    if (!profilAuth) return;
    const stackVal = Math.max(0, Number(stackSortieInput) || 0);
    setEvenements((prev) =>
      prev.map((ev) =>
        ev.id === evId ? { ...ev, inscrits: ev.inscrits.filter((x) => x !== profilAuth.id) } : ev,
      ),
    );
    setGachetteSortieOuverte(false);
    notifier(`Sortie enregistrée : ${stackVal.toLocaleString("fr-FR")} jetons.`);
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

  const demandesEnAttente = profilsBureau.filter((p) => p.statut === "en_attente");
  const membresSaison2026 = profilsBureau.filter((p) => {
    if (p.statut === "en_attente") return false;
    const q = rechercheMembre.trim().toLowerCase();
    if (!q) return true;
    return [p.pseudo, p.prenom, p.nom, p.email].some((v) => (v ?? "").toLowerCase().includes(q));
  });

  const derniereVueClubMs = vues.club ? Date.parse(vues.club) : 0;
  const alertesClub =
    onglet === "club"
      ? 0
      : messagesClub.filter((m) => {
          if (profilAuth && m.auteurId === profilAuth.id) return false;
          const msgMs = m.createdAtIso ? Date.parse(m.createdAtIso) : Date.now();
          return !derniereVueClubMs || msgMs > derniereVueClubMs;
        }).length;
  const alertesBureau = estBureau ? demandesEnAttente.length : 0;
  const alertesAccueil = onglet === "accueil" ? 0 : majJeudiCount;
  const totalAlertes = alertesClub + alertesBureau + alertesAccueil;

  const badgesOnglets: Partial<Record<Onglet, number>> = {
    accueil: alertesAccueil,
    club: alertesClub,
    bureau: alertesBureau,
  };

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

  const acteurId = profilAuth?.id ?? "";
  const classementJour = trierClassementJour(joueursJeudiLive);
  const nbActifsJour = joueursJeudiLive.filter((j) => j.statut === "actif").length;
  const estDejaInscritJeudi = joueursJeudiLive.some((j) => j.id === acteurId);

  const gainsParId = calculerPointsSoiree(joueursJeudiLive);
  const pointsSoireeJeudi = Object.fromEntries(
    joueursJeudiLive.map((j) => [j.pseudo, gainsParId[j.id] ?? 0]),
  );
  const moisSoireeJeudi = moisJeudiDepuisIso(dateJeudiActif);

  const fondStyle = {
    backgroundImage:
      "linear-gradient(rgba(7,13,20,0.8), rgba(7,13,20,0.93)), url('/fond-opc.jpg')",
  };

  if (!verificationSession && !estConnecte && !lienInscriptionInitial) {
    return (
      <div
        className="flex min-h-screen flex-col justify-between bg-cover bg-center bg-fixed text-slate-100"
        style={fondStyle}
      >
        <header className="flex items-center justify-between border-b border-cyan-500/20 bg-[#070D14]/90 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <img
              src="/opc-badge.png"
              alt="Logo OPC 19"
              className="h-10 w-10 rounded-full border border-cyan-400/60 object-cover"
            />
            <div>
              <p className="text-sm font-black tracking-wide">OPC 19 • TEAM GOLLUM</p>
              <p className="text-[11px] text-cyan-300">Espace réservé aux membres</p>
            </div>
          </div>
        </header>

        {message && (
          <div
            role="status"
            className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950"
          >
            {message}
          </div>
        )}

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-10 text-center">
          <div className="w-full space-y-5 rounded-3xl border border-cyan-500/25 bg-[#0A1622]/85 p-6 shadow-2xl backdrop-blur-md">
            <img
              src="/opc-badge.png"
              alt="Badge OPC 19"
              className="mx-auto h-28 w-28 rounded-full border-2 border-cyan-400/70 object-cover shadow-xl"
            />
            <div className="space-y-1">
              <h1 className="text-xl font-black tracking-wide text-white">OPC 19 • TEAM GOLLUM</h1>
              <p className="text-xs text-slate-300">
                Connecte-toi ou crée ton compte pour accéder au club.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => ouvrirAuth("connexion")}
                className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => ouvrirAuth("inscription")}
                className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-3 text-sm font-bold text-cyan-200 hover:bg-cyan-500/25"
              >
                Créer un compte
              </button>
            </div>
          </div>
        </main>

        <footer className="py-3 text-center text-[11px] text-slate-400">
          Association Officiel Poker Club • Corrèze (19)
        </footer>

        {showAuthModal && (
          <AuthModal
            initialMode={authInitialMode}
            onClose={() => setShowAuthModal(false)}
            onSuccess={(msg) => notifier(msg)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-fixed pb-24 text-slate-100" style={fondStyle}>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cyan-500/20 bg-[#070D14]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img
              src="/opc-badge.png"
              alt="Logo OPC 19"
              className="h-10 w-10 rounded-full border border-cyan-400/60 object-cover"
            />
            {totalAlertes > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#070D14] bg-violet-500 px-1 text-[10px] font-black text-white">
                {totalAlertes > 99 ? "99+" : totalAlertes}
              </span>
            )}
          </div>
          <div>
            <p className="text-sm font-black">OPC 19 • TEAM GOLLUM</p>
            <p className="text-[11px] text-cyan-300">
              {pseudoAffiche} ({statutReel})
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {profilAuth ? (
            <>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  estBureau
                    ? "border-amber-400/40 bg-amber-400/20 text-amber-300"
                    : "border-cyan-400/40 bg-cyan-400/20 text-cyan-300"
                }`}
              >
                {estBureau ? "Bureau" : "Membre"}
              </span>
              <button
                type="button"
                onClick={() => supabase.auth.signOut()}
                className="rounded-lg border border-slate-600 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => ouvrirAuth("connexion")}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
            >
              Connexion
            </button>
          )}
        </div>
      </header>

      {message && (
        <div
          role="status"
          className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg"
        >
          {message}
        </div>
      )}

      <main className="mx-auto max-w-xl space-y-4 px-4 pt-4">
        {modeSession === "inscription" && (
          <form
            onSubmit={soumettreInscription}
            className="space-y-3 rounded-2xl border border-cyan-400/30 bg-[#0B121A]/85 p-4 backdrop-blur-md"
          >
            <h1 className="text-lg font-extrabold text-cyan-300">Fiche d’inscription — OPC 19</h1>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Nom *"
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Prénom *"
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Pseudo *"
                value={form.pseudo}
                onChange={(e) => setForm({ ...form, pseudo: e.target.value })}
                className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                min={16}
                max={110}
                placeholder="Âge *"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm"
              />
              <select
                value={form.sexe}
                onChange={(e) => setForm({ ...form, sexe: e.target.value as Sexe })}
                className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm"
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
                className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm"
              />
            </div>
            <input
              required
              type="email"
              placeholder="Adresse e-mail *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm"
            />
            <label className="block text-xs text-slate-300">
              Photo (optionnelle)
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="mt-1 block w-full text-xs text-slate-400" />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300">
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
              className="w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-60"
            >
              {sauvegardeEnCours ? "Envoi..." : "Envoyer ma demande au Bureau"}
            </button>
          </form>
        )}

        {modeSession !== "inscription" && !aAccesClub && (
          <section className="space-y-3 rounded-2xl border border-amber-400/40 bg-[#0B121A]/85 p-4 backdrop-blur-md">
            <h1 className="text-base font-extrabold text-amber-300">Accès en attente de validation</h1>
            <p className="text-xs text-slate-300">
              Statut actuel : <strong>{statutReel}</strong>. Validation du Bureau requise.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModeSession("inscription")}
                className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200"
              >
                Compléter ma fiche
              </button>
              <button
                type="button"
                onClick={() => setOnglet("profil")}
                className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200"
              >
                Voir mon profil
              </button>
            </div>
          </section>
        )}

        {aAccesClub && onglet === "accueil" && prochaine && (
          <section className="space-y-4 rounded-2xl border border-cyan-400/35 bg-[#0B121A]/80 p-4 backdrop-blur-md">
            <div>
              <p className="text-xs font-bold uppercase text-cyan-300">
                Prochaine épreuve — {dateProchainJeudiFormatee()}
              </p>
              <h1 className="text-lg font-extrabold text-white">{prochaine.titre}</h1>
              <p className="text-xs text-slate-300">{prochaine.lieu}</p>
            </div>

            <div
              className={`rounded-2xl border p-3.5 text-center ${
                !inscriptionsOuvertes
                  ? "border-rose-500/40 bg-rose-950/35"
                  : estDernieresHeures
                  ? "border-amber-400/60 bg-amber-950/25"
                  : "border-cyan-500/30 bg-[#070D14]/85"
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                {inscriptionsOuvertes
                  ? estDernieresHeures
                    ? "Dernière ligne droite — Clôture à 19h30"
                    : "Fin des inscriptions — Jeudi 19h30"
                  : "Inscriptions clôturées (19h30 dépassé)"}
              </p>
              {inscriptionsOuvertes && (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[
                    [joursR, "J"],
                    [heuresR, "H"],
                    [minutesR, "MIN"],
                    [secondesR, "SEC"],
                  ].map(([val, label]) => (
                    <div
                      key={String(label)}
                      className={`rounded-xl border py-2 ${
                        estDernieresHeures
                          ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                          : "border-cyan-500/25 bg-[#0B121A] text-cyan-300"
                      }`}
                    >
                      <p className="text-lg font-black leading-none tabular-nums">
                        {String(val).padStart(2, "0")}
                      </p>
                      <p className="mt-1 text-[9px] font-bold tracking-widest text-slate-400">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!inscriptionsOuvertes ? (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 py-3 text-center text-xs font-extrabold text-rose-200">
                Les inscriptions et désinscriptions sont fermées pour ce jeudi.
              </div>
            ) : !estDejaInscritJeudi ? (
              <button
                type="button"
                onClick={inscrireMoiJeudi}
                className="w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                S'inscrire au tournoi du jeudi
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-3 text-xs font-extrabold text-emerald-300">
                  Inscrit pour ce jeudi
                </div>
                <button
                  type="button"
                  onClick={desinscrireMoiJeudi}
                  className="rounded-xl border border-rose-500/50 bg-rose-500/15 py-3 text-xs font-extrabold text-rose-200 hover:bg-rose-500/25"
                >
                  Se désinscrire
                </button>
              </div>
            )}

            <div className="space-y-2 border-t border-slate-700/60 pt-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-amber-300">
                  Classement du jour ({classementJour.length})
                </p>
                <span className="text-[11px] text-slate-300">{nbActifsJour} en jeu</span>
              </div>
              {classementJour.length === 0 ? (
                <p className="text-xs text-slate-400">Aucun joueur inscrit pour le moment.</p>
              ) : (
                classementJour.map((j, idx) => {
                  const estVainqueur = j.statut === "actif" && nbActifsJour === 1;
                  return (
                    <div
                      key={j.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                        estVainqueur
                          ? "border-amber-400 bg-amber-400/15"
                          : j.statut === "elimine"
                          ? "border-slate-800 bg-[#070D14]/70 text-slate-400"
                          : "border-cyan-500/25 bg-[#070D14]/85"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 font-bold text-amber-300">#{idx + 1}</span>
                        <span className="font-semibold">{j.pseudo}</span>
                        {estVainqueur && (
                          <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                            Vainqueur
                          </span>
                        )}
                      </div>
                      {estBureau && (
                        <button
                          type="button"
                          onClick={() =>
                            j.statut === "actif" ? eliminerJoueurJeudi(j.id) : reintegrerJoueurJeudi(j.id)
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            j.statut === "actif" ? "bg-rose-600 text-white" : "bg-slate-800 text-slate-200"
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
                  className={`rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                    filtre === k ? "bg-cyan-400 text-slate-950" : "bg-[#0B121A]/80 text-slate-300"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            {filtre !== "tous" && (
              <div className="rounded-2xl border border-cyan-400/30 bg-[#0B121A]/85 p-4 text-xs text-slate-300">
                <p className="font-extrabold text-cyan-300">{TEXTES_EPREUVES[filtre].titre}</p>
                <p className="mt-1">{TEXTES_EPREUVES[filtre].texte}</p>
              </div>
            )}
            {evenementsFiltres.map((ev) => {
              const estInscrit = ev.inscrits.includes(acteurId);
              const estGachette = estEvenementGachette(ev);
              return (
                <div
                  key={ev.id}
                  className="space-y-2 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4 backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-white">{ev.titre}</p>
                      <p className="text-xs text-slate-400">
                        {ev.dateIso.replace("T", " • ")} — {ev.lieu}
                      </p>
                      <p className="mt-1 text-[11px] text-cyan-300">{ev.inscrits.length} inscrit(s)</p>
                    </div>
                    {filtre === "tous" && (
                      ev.type === "regulier" ? (
                        <button
                          type="button"
                          onClick={inscrireMoiJeudi}
                          disabled={!inscriptionsOuvertes}
                          className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-50"
                        >
                          {!inscriptionsOuvertes ? "Clôturé" : estDejaInscritJeudi ? "Inscrit" : "S'inscrire"}
                        </button>
                      ) : estGachette && estInscrit ? (
                        <button
                          type="button"
                          onClick={() => setGachetteSortieOuverte((v) => !v)}
                          className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                        >
                          Sortir
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            toggleInscriptionTournoi(
                              ev.id,
                              ev.type === "interclub" || ev.type === "main_event",
                            )
                          }
                          className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                        >
                          {estInscrit ? "Inscrit" : "S'inscrire"}
                        </button>
                      )
                    )}
                  </div>
                  {filtre === "tous" && estGachette && gachetteSortieOuverte && estInscrit && (
                    <div className="flex gap-2 rounded-xl border border-amber-400/40 bg-[#070D14] p-2.5">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={stackSortieInput}
                        onChange={(e) => setStackSortieInput(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-700 bg-[#0B121A] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => enregistrerSortieGachette(ev.id)}
                        className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                      >
                        Valider
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {aAccesClub && onglet === "classements" && (
          <TopTab
            isBureau={estBureau}
            pointsSoireeJeudi={pointsSoireeJeudi}
            moisSoireeJeudi={moisSoireeJeudi}
          />
        )}

        {aAccesClub && onglet === "club" && (
          <section className="space-y-4">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                ["discussions", "Discussions"],
                ["partenaires", "Partenaires"],
                ["reglement", "Règlement"],
              ].map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSousClub(k as SousClub)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    sousClub === k ? "bg-cyan-400 text-slate-950" : "bg-[#0B121A]/80 text-slate-300"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            {sousClub === "discussions" && (
              <div className="space-y-3">
                <form
                  onSubmit={publierMessageClub}
                  className="space-y-2 rounded-2xl border border-cyan-500/25 bg-[#0B121A]/85 p-4"
                >
                  <select
                    value={nouveauMsgClub.categorie}
                    onChange={(e) =>
                      setNouveauMsgClub((p) => ({ ...p, categorie: e.target.value as CategorieDiscussion }))
                    }
                    className="rounded-lg border border-slate-700 bg-[#070D14] px-2.5 py-1 text-xs"
                  >
                    <option value="discussion">Discussion</option>
                    <option value="tournoi_voisin">Tournoi club voisin</option>
                    <option value="bon_plan">Bon plan / Covoit</option>
                  </select>
                  <textarea
                    rows={3}
                    placeholder="Partage une info..."
                    value={nouveauMsgClub.contenu}
                    onChange={(e) => setNouveauMsgClub((p) => ({ ...p, contenu: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
                  >
                    Publier
                  </button>
                </form>

                {chargementDiscussions && messagesClub.length === 0 ? (
                  <p className="text-center text-xs text-slate-400">Chargement...</p>
                ) : (
                  messagesClub.map((m) => (
                    <article
                      key={m.id}
                      className="space-y-2 rounded-2xl border border-slate-700/60 bg-[#0B121A]/85 p-4 text-xs"
                    >
                      <div className="flex justify-between">
                        <span className="font-bold text-white">{m.auteur}</span>
                        <span className="text-slate-400">{m.creeLe}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-slate-200">{m.contenu}</p>
                      <div className="flex justify-end gap-2">
                        {(estBureau || m.auteurId === acteurId) && (
                          <button
                            type="button"
                            onClick={() => supprimerMessageClub(m.id)}
                            className="rounded bg-rose-500/20 px-2 py-1 text-rose-300"
                          >
                            Suppr.
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => likerMessageClub(m)}
                          className="rounded bg-slate-800 px-2.5 py-1 text-slate-200"
                        >
                          ♥ {m.likes}
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {sousClub === "partenaires" &&
              PARTENAIRES_CLUB.map((p) => (
                <div
                  key={p.nom}
                  className="space-y-2 rounded-2xl border border-slate-700/60 bg-[#0B121A]/85 p-4 text-xs"
                >
                  <div className="flex justify-between">
                    <h2 className="font-extrabold text-white">{p.nom}</h2>
                    <span className="text-amber-300">{p.role}</span>
                  </div>
                  <p className="text-slate-300">{p.description}</p>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 font-bold text-cyan-200"
                  >
                    {p.cta} →
                  </a>
                </div>
              ))}

            {sousClub === "reglement" && (
              <div className="rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4 text-xs text-slate-300">
                Règlement intérieur OPC : fair-play, ponctualité le jeudi soir, respect des décisions de table.
              </div>
            )}
          </section>
        )}

        {modeSession !== "inscription" && onglet === "profil" && profilAuth && (
          <section className="space-y-3 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4 text-xs text-slate-300">
            <div className="flex items-center justify-between">
              <h1 className="text-base font-extrabold text-white">Mon profil</h1>
              {!editionProfil && (
                <button
                  type="button"
                  onClick={() => setEditionProfil(true)}
                  className="rounded-lg bg-cyan-400 px-3 py-1.5 font-bold text-slate-950"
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
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm text-white"
                  />
                  <input
                    placeholder="Nom"
                    value={formProfil.nom}
                    onChange={(e) => setFormProfil({ ...formProfil, nom: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm text-white"
                  />
                  <input
                    placeholder="Pseudo"
                    value={formProfil.pseudo}
                    onChange={(e) => setFormProfil({ ...formProfil, pseudo: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm text-white"
                  />
                  <input
                    placeholder="Téléphone"
                    value={formProfil.telephone}
                    onChange={(e) => setFormProfil({ ...formProfil, telephone: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={sauvegardeEnCours}
                    className="flex-1 rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-slate-950"
                  >
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditionProfil(false)}
                    className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-1">
                <p>
                  Identité : <strong>{`${profilDb?.prenom ?? ""} ${profilDb?.nom ?? ""}`.trim() || "—"}</strong> ({pseudoAffiche})
                </p>
                <p>E-mail : {profilDb?.email ?? profilAuth.email ?? "—"}</p>
                <p>
                  Rôle : <strong className="text-amber-300">{profilAuth.role}</strong> • Statut : <strong>{statutReel}</strong>
                </p>
              </div>
            )}
          </section>
        )}

        {onglet === "bureau" && estBureau && (
          <section className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-amber-400/40 bg-[#0B121A]/80 p-4">
              <div>
                <h1 className="text-sm font-extrabold text-amber-300">Bureau OPC 19</h1>
                <p className="text-xs text-slate-400">{demandesEnAttente.length} demande(s) en attente</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={chargerListeBureau}
                  className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold"
                >
                  Actualiser
                </button>
                <button
                  type="button"
                  onClick={copierLienInscription}
                  className="rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950"
                >
                  Copier lien
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSousBureau("en_attente")}
                className={`flex-1 rounded-xl py-2.5 text-xs font-extrabold ${
                  sousBureau === "en_attente" ? "bg-rose-500 text-white" : "bg-[#0B121A]/80 text-slate-300"
                }`}
              >
                En attente ({demandesEnAttente.length})
              </button>
              <button
                type="button"
                onClick={() => setSousBureau("membres_2026_2027")}
                className={`flex-1 rounded-xl py-2.5 text-xs font-extrabold ${
                  sousBureau === "membres_2026_2027"
                    ? "bg-cyan-400 text-slate-950"
                    : "bg-[#0B121A]/80 text-slate-300"
                }`}
              >
                Membres 2026-2027
              </button>
            </div>

            {sousBureau === "en_attente" && (
              <div className="space-y-2 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4">
                {demandesEnAttente.length === 0 ? (
                  <p className="text-xs text-slate-400">Aucune demande en attente.</p>
                ) : (
                  demandesEnAttente.map((p) => (
                    <div key={p.id} className="space-y-2 rounded-xl border border-rose-500/35 bg-[#070D14] p-3">
                      <p className="text-sm font-bold text-white">{p.pseudo || p.email || p.id}</p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => changerStatutSupabase(p.id, "actif")}
                          className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Valider
                        </button>
                        <button
                          type="button"
                          onClick={() => changerStatutSupabase(p.id, "refuse")}
                          className="rounded bg-slate-700 px-2.5 py-1.5 text-xs font-bold"
                        >
                          Refuser
                        </button>
                        <button
                          type="button"
                          onClick={() => supprimerMembreBureau(p)}
                          className="rounded bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {sousBureau === "membres_2026_2027" && (
              <div className="space-y-3 rounded-2xl border border-cyan-500/30 bg-[#0B121A]/85 p-4">
                <input
                  type="search"
                  value={rechercheMembre}
                  onChange={(e) => setRechercheMembre(e.target.value)}
                  placeholder="Rechercher un joueur..."
                  className="w-full rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-xs text-white"
                />
                {membresSaison2026.map((p) => {
                  const ouvert = membreSelectionneId === p.id;
                  const estSommeil = p.statut === "sommeil";
                  return (
                    <div key={p.id} className="space-y-2 rounded-xl border border-slate-800 bg-[#070D14] p-3">
                      <div className="flex items-center justify-between">
                        <button type="button" onClick={() => ouvrirFicheMembreBureau(p)} className="text-left">
                          <p className="text-sm font-bold text-white">{p.pseudo || p.email || p.id}</p>
                          <p className="text-[11px] text-slate-400">
                            {p.statut} • {p.sanction}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => ouvrirFicheMembreBureau(p)}
                          className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-bold text-cyan-200"
                        >
                          {ouvert ? "Fermer" : "Ouvrir"}
                        </button>
                      </div>

                      {ouvert && (
                        <div className="space-y-2 border-t border-slate-800 pt-2 text-xs">
                          {editionMembreBureau ? (
                            <form onSubmit={(e) => enregistrerMembreBureau(e, p.id)} className="space-y-2">
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  placeholder="Prénom"
                                  value={formMembreBureau.prenom}
                                  onChange={(e) =>
                                    setFormMembreBureau({ ...formMembreBureau, prenom: e.target.value })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5"
                                />
                                <input
                                  placeholder="Nom"
                                  value={formMembreBureau.nom}
                                  onChange={(e) =>
                                    setFormMembreBureau({ ...formMembreBureau, nom: e.target.value })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5"
                                />
                                <input
                                  placeholder="Pseudo"
                                  value={formMembreBureau.pseudo}
                                  onChange={(e) =>
                                    setFormMembreBureau({ ...formMembreBureau, pseudo: e.target.value })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5"
                                />
                                <input
                                  placeholder="Téléphone"
                                  value={formMembreBureau.telephone}
                                  onChange={(e) =>
                                    setFormMembreBureau({ ...formMembreBureau, telephone: e.target.value })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5"
                                />
                              </div>
                              <div className="flex gap-2">
                                <button type="submit" className="rounded bg-emerald-600 px-3 py-1.5 font-bold text-white">
                                  Enregistrer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditionMembreBureau(false)}
                                  className="rounded bg-slate-700 px-3 py-1.5 font-bold"
                                >
                                  Annuler
                                </button>
                              </div>
                            </form>
                          ) : (
                            <p className="text-slate-300">
                              {p.email || "—"} • {p.telephone || "—"}
                            </p>
                          )}
                          <div className="flex gap-2">
                            <select
                              value={tournoiCibleBureau}
                              onChange={(e) => setTournoiCibleBureau(e.target.value)}
                              className="flex-1 rounded-lg border border-slate-700 bg-[#0B121A] px-2 py-1.5 text-[11px]"
                            >
                              {evenements.map((ev) => (
                                <option key={ev.id} value={ev.id}>
                                  {ev.titre}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => integrerMembreTournoi(p)}
                              className="rounded-lg bg-cyan-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950"
                            >
                              Intégrer
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditionMembreBureau(true)}
                              className="rounded bg-slate-700 px-2.5 py-1.5 font-bold"
                            >
                              Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleAssoConnectSupabase(p.id, p.asso_connect_ok)}
                              className="rounded bg-emerald-500/20 px-2.5 py-1.5 font-bold text-emerald-300"
                            >
                              AssoConnect {p.asso_connect_ok ? "OK" : "Non"}
                            </button>
                            <button
                              type="button"
                              onClick={() => sanctionProgressiveSupabase(p)}
                              className="rounded bg-amber-400 px-2.5 py-1.5 font-bold text-slate-950"
                            >
                              Sanction
                            </button>
                            <button
                              type="button"
                              onClick={() => changerStatutSupabase(p.id, estSommeil ? "actif" : "sommeil")}
                              className="rounded bg-indigo-500/80 px-2.5 py-1.5 font-bold text-white"
                            >
                              {estSommeil ? "Réactiver" : "Sommeil"}
                            </button>
                            <button
                              type="button"
                              onClick={() => supprimerMembreBureau(p)}
                              className="rounded bg-rose-600 px-2.5 py-1.5 font-bold text-white"
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4 text-xs text-slate-300">
              <p className="font-bold text-white">{INFOS_STATUTS.titre}</p>
              <p>
                {INFOS_STATUTS.siege} • MAJ {INFOS_STATUTS.maj} • {INFOS_STATUTS.inscription}
              </p>
            </div>
          </section>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-[#070D14]/95 backdrop-blur-md">
        <div className={`mx-auto grid max-w-xl text-[11px] font-semibold ${estBureau ? "grid-cols-6" : "grid-cols-5"}`}>
          {[
            ["accueil", "Accueil"],
            ["calendrier", "Agenda"],
            ["classements", "Top"],
            ["club", "Club"],
            ["profil", "Mon profil"],
            ...(estBureau ? [["bureau", "Bureau"]] : []),
          ].map(([k, label]) => {
            const count = badgesOnglets[k as Onglet] ?? 0;
            return (
              <button
                key={k}
                type="button"
                onClick={() => changerOnglet(k as Onglet)}
                className={`relative flex items-center justify-center gap-1 py-3 ${
                  onglet === k && modeSession !== "inscription" ? "text-cyan-300" : "text-slate-400"
                }`}
              >
                <span>{label}</span>
                {count > 0 && (
                  <span
                    className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-black text-white ${
                      k === "bureau" ? "bg-rose-500" : "bg-violet-500"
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
  );
}
