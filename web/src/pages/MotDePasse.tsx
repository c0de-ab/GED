// Écran « Changer mon mot de passe » : l'actuel, puis le nouveau, saisi deux fois.
import { LONGUEUR_MINIMALE_MOT_DE_PASSE } from '@ged/commun/regles';
import { ArrowLeft } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { Link } from 'react-router';
import { changerMotDePasse } from '../api/auth';
import { Bandeau } from '../composants/Bandeau';
import { BoutonPrincipal } from '../composants/BoutonPrincipal';
import { Champ } from '../composants/Champ';
import { useEnvoi } from '../hooks/useEnvoi';

export function MotDePasse() {
  const [actuel, setActuel] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [change, setChange] = useState(false);
  const envoi = useEnvoi();

  async function changer(evenement: SubmitEvent) {
    evenement.preventDefault();
    setChange(false);
    // Une faute de frappe se voit avant l'envoi : l'API ne connaît pas la confirmation.
    if (nouveau !== confirmation) {
      envoi.signaler('confirmation', 'Les deux mots de passe ne correspondent pas.');
      return;
    }
    if (await envoi.envoyer(() => changerMotDePasse(actuel, nouveau))) {
      setChange(true);
      setActuel('');
      setNouveau('');
      setConfirmation('');
    }
  }

  return (
    <div className="mx-auto flex max-w-[560px] flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <Link
          to="/"
          className="inline-flex items-center gap-xs self-start text-label-md text-primary hover:underline"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Retour à l&apos;accueil
        </Link>
        <h1 className="text-headline-lg text-navy">Changer mon mot de passe</h1>
      </div>

      {change && <Bandeau ton="succes">Mot de passe modifié.</Bandeau>}
      {envoi.erreursGenerales.map((erreur) => (
        <Bandeau key={erreur.message} ton="erreur">
          {erreur.message}
        </Bandeau>
      ))}

      <section className="rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm">
        <form
          onSubmit={(evenement) => void changer(evenement)}
          noValidate
          className="flex flex-col gap-md"
        >
          <Champ
            nom="motDePasseActuel"
            libelle="Mot de passe actuel"
            type="password"
            autoComplete="current-password"
            valeur={actuel}
            onChange={setActuel}
            erreur={envoi.erreurDuChamp('motDePasseActuel')}
          />
          <Champ
            nom="nouveauMotDePasse"
            libelle="Nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder={`${String(LONGUEUR_MINIMALE_MOT_DE_PASSE)} caractères au moins`}
            aide={`${String(LONGUEUR_MINIMALE_MOT_DE_PASSE)} caractères au moins.`}
            valeur={nouveau}
            onChange={setNouveau}
            erreur={envoi.erreurDuChamp('nouveauMotDePasse')}
          />
          <Champ
            nom="confirmation"
            libelle="Confirmer le nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder="Saisissez à nouveau le mot de passe"
            valeur={confirmation}
            onChange={setConfirmation}
            erreur={envoi.erreurDuChamp('confirmation')}
          />
          <div className="pt-sm">
            <BoutonPrincipal
              libelle="Enregistrer le mot de passe"
              libelleEnCours="Enregistrement…"
              enCours={envoi.enCours}
            />
          </div>
        </form>
      </section>
    </div>
  );
}
