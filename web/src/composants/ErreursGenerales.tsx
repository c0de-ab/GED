// Les erreurs d'un envoi qui ne portent sur aucun champ, chacune dans un bandeau.
import type { ErreurApi } from '@ged/commun';
import type { TonAlerte } from '@/composants/ui/alert';
import { Bandeau } from './Bandeau';

export function ErreursGenerales({
  erreurs,
  ton = 'erreur',
}: {
  erreurs: ErreurApi[];
  ton?: TonAlerte;
}) {
  return erreurs.map((erreur) => (
    <Bandeau key={erreur.message} ton={ton}>
      {erreur.message}
    </Bandeau>
  ));
}
