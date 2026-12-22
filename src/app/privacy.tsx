// Politique de confidentialité (URL demandée par l'App Store : /privacy).
import { LegalPage } from '../components/LegalPage';
import { SUPPORT_EMAIL } from '../lib/legal';

export default function Privacy() {
  return (
    <LegalPage
      title="Confidentialité"
      intro="Politique de confidentialité de Relio — dernière mise à jour : 21 décembre 2026."
      sections={[
        { title: 'Données collectées', body: "Relio enregistre uniquement ce qui est nécessaire au service : votre e-mail et votre mot de passe (chiffré), vos nom, prénom et photo de profil, ainsi que les contenus que vous créez dans l'espace de votre entreprise (messages, vocaux, photos, documents, fiches, tâches, consignes). Un identifiant de notification est enregistré si vous acceptez les notifications." },
        { title: 'Utilisation', body: "Ces données servent exclusivement à faire fonctionner l'application : afficher votre espace professionnel, synchroniser les contenus entre les membres de votre entreprise et envoyer les notifications. Aucune publicité, aucun suivi publicitaire, aucune revente de données." },
        { title: 'Isolation et partage', body: "Chaque entreprise dispose d'un espace privé : ses données ne sont visibles que par ses membres, selon les autorisations fixées par le dirigeant. Les données ne sont partagées avec aucun tiers, hors prestataires techniques nécessaires." },
        { title: 'Hébergement', body: "Les données sont hébergées par Supabase dans l'Union européenne (Paris). Les fichiers sont privés et accessibles uniquement via des liens temporaires. Les notifications transitent par Expo et Apple." },
        { title: 'Scan photo du stock', body: "Quand un responsable utilise « Scanner une livraison », la photo et la liste des noms de produits du stock sont envoyées à Anthropic (service d'analyse d'image Claude) pour repérer les produits et les quantités. La photo n'est pas conservée par Relio ; rien n'est ajouté au stock sans validation." },
        { title: 'Connecteur Claude (optionnel)', body: "Si vous connectez Relio à Claude, Claude accède, avec votre autorisation explicite, uniquement aux entreprises dont vous êtes membre. Vous pouvez retirer cet accès à tout moment depuis Claude." },
        { title: 'Règles d\'utilisation', body: "Aucun contenu offensant, haineux, harcelant, illégal ou à caractère sexuel n'est toléré dans Relio. Chaque membre peut signaler un message (appui long › Signaler) et bloquer un autre membre. Le dirigeant et les responsables reçoivent les signalements, suppriment les contenus concernés et peuvent retirer un membre de l'entreprise. Les signalements sont traités sous 24 heures ; un compte auteur d'abus répétés peut être supprimé." },
        { title: 'Conservation et suppression', body: "Vos données sont conservées tant que votre compte existe. Vous pouvez supprimer votre compte à tout moment dans l'application : Profil › Supprimer mon compte. Les entreprises dont vous êtes propriétaire sont alors supprimées avec toutes leurs données." },
        { title: 'Vos droits', body: `Conformément au RGPD, vous pouvez accéder à vos données, les rectifier ou les supprimer${SUPPORT_EMAIL ? ` en écrivant à ${SUPPORT_EMAIL}` : " depuis l'application"}.` },
      ]}
    />
  );
}
