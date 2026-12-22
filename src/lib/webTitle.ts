import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

// Titre de l'onglet du navigateur selon la page (web uniquement).
const TITLES: [RegExp, string][] = [
  [/^\/$/, 'Accueil'], [/^\/welcome/, 'Bienvenue'], [/^\/auth/, 'Connexion'], [/^\/confirmed/, 'Adresse confirmée'],
  [/^\/onboarding\/company/, 'Créer mon entreprise'], [/^\/onboarding\/join/, 'Rejoindre une entreprise'], [/^\/onboarding/, 'Bienvenue'],
  [/^\/messages/, 'Messages'], [/^\/channel/, 'Conversation'], [/^\/library\/./, 'Bibliothèque'], [/^\/library/, 'Bibliothèque'],
  [/^\/item\/edit/, 'Modifier la fiche'], [/^\/item\/history/, 'Historique de la fiche'], [/^\/item/, 'Fiche'],
  [/^\/tasks/, 'Tâches'], [/^\/task\/new/, 'Nouvelle tâche'], [/^\/task/, 'Tâche'], [/^\/handovers/, 'Consignes'],
  [/^\/search/, 'Recherche'], [/^\/notifications/, 'Notifications'], [/^\/profile/, 'Profil'],
  [/^\/ops\/temperatures/, 'Températures'], [/^\/ops\/checklists/, 'Check-lists'], [/^\/ops\/dlc/, 'Traçabilité et DLC'],
  [/^\/ops\/planning/, 'Planning'], [/^\/ops/, 'Opérations'],
  [/^\/stock\/inventory/, 'Inventaire'], [/^\/stock\/scan/, 'Scanner le stock'], [/^\/stock\/orders/, 'Bons de commande'], [/^\/stock\/order/, 'Liste de commande'],
  [/^\/stock\/suppliers/, 'Fournisseurs'], [/^\/stock\/directory/, 'Annuaire des fournisseurs'], [/^\/stock\/item/, 'Produit'], [/^\/stock\/./, 'Produit'], [/^\/stock/, 'Stock'],
  [/^\/rh\/pointage/, 'Pointage'], [/^\/rh\/conges/, 'Congés et absences'], [/^\/rh\/heures-sup/, 'Heures sup'],
  [/^\/admin\/company/, 'Entreprise'], [/^\/admin\/members/, 'Membres'], [/^\/admin\/invitations/, "Codes d'invitation"],
  [/^\/admin\/subscription/, 'Abonnement'], [/^\/admin\/reports/, 'Messages signalés'], [/^\/blocked/, 'Membres bloqués'], [/^\/privacy/, 'Confidentialité'], [/^\/support/, 'Assistance'],
  [/^\/orders\/edit/, 'Commande client'], [/^\/orders\/./, 'Commande client'], [/^\/orders/, 'Commandes clients'],
  [/^\/program/, 'Programme'],
  [/^\/oauth/, 'Autoriser Claude'], [/^\/reset-password/, 'Nouveau mot de passe'], [/^\/auth-callback/, 'Connexion'],
];

export function titleFor(path: string) {
  return TITLES.find(([r]) => r.test(path))?.[1] ?? 'Page introuvable';
}

export function useWebTitle() {
  const path = usePathname();
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    // Après le rendu : la navigation peut réécrire le titre, on passe en dernier.
    const t = setTimeout(() => { document.title = `${titleFor(path)} · Relio`; }, 0);
    return () => clearTimeout(t);
  }, [path]);
}
