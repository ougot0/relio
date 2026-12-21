// Page d'assistance (URL demandée par l'App Store : /support).
import { LegalPage } from '../components/LegalPage';
import { SUPPORT_EMAIL } from '../lib/legal';

export default function Support() {
  return (
    <LegalPage
      title="Assistance"
      intro={SUPPORT_EMAIL ? `Une question, un problème ? Écrivez-nous : ${SUPPORT_EMAIL}` : 'Une question, un problème ? Contactez le dirigeant de votre entreprise ou l\'éditeur via la fiche App Store.'}
      sections={[
        { title: 'Rejoindre une entreprise', body: "Demandez un code d'invitation au dirigeant, puis choisissez « Je suis un employé » et saisissez le code." },
        { title: 'Créer une entreprise', body: "Choisissez « Je suis une entreprise », renseignez le nom, le logo et vos métiers, puis partagez un code d'invitation depuis Profil › Codes d'invitation." },
        { title: 'Notifications', body: "Si vous ne recevez rien, vérifiez Réglages › Notifications › Relio sur votre iPhone." },
        { title: 'Supprimer mon compte', body: 'Profil › Supprimer mon compte. La suppression est définitive.' },
        { title: 'Confidentialité', body: 'Voir la page Confidentialité : relio.expo.app/privacy' },
      ]}
    />
  );
}
