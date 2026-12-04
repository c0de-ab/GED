// Accueil : la personne connectée et ses rôles, puis la tâche qui attend chaque rôle.
import { lireComptes } from '@/api/utilisateurs';
import { lireBoites, lireRacks } from '@/api/salle';
import { CarteTache } from '@/composants/CarteTache';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';
import { listeDesRoles } from '@/libelles';
import { useUtilisateurConnecte } from '@/session/Session';

export function Accueil() {
  const { nom, roles } = useUtilisateurConnecte();
  useTitre('Accueil');
  return (
    <div className="flex max-w-[960px] flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-headline-lg text-navy">Bonjour, {nom}</h1>
        <p className="text-body-lg text-on-surface-variant">Vos rôles : {listeDesRoles(roles)}.</p>
      </div>
      {roles.includes('ADMIN') && <ComptesEnAttente />}
      {roles.includes('ARCHIVISTE') && <TacheArchiviste />}
    </div>
  );
}

// Seuls les totaux comptent : une ligne suffit à les connaître.
const lireComptesEnAttente = () => lireComptes(1, { statut: 'EN_ATTENTE', limite: 1 });

function pluriel(nombre: number, mot: string): string {
  return `${String(nombre)} ${mot}${nombre > 1 ? 's' : ''}`;
}

function ComptesEnAttente() {
  const { donnees } = useChargement(lireComptesEnAttente);
  if (donnees === undefined) return null;
  const { total } = donnees;
  return total === 0 ? (
    <CarteTache
      texte="Aucun compte en attente d’activation."
      lien={{ vers: '/comptes', libelle: 'Gérer les comptes' }}
      urgente={false}
    />
  ) : (
    <CarteTache
      texte={`${pluriel(total, 'compte')} en attente d’activation.`}
      lien={{ vers: '/comptes', libelle: 'Voir les comptes à activer' }}
      urgente
    />
  );
}

const lireTacheArchiviste = async () => {
  const [racks, boites] = await Promise.all([
    lireRacks(1, { limite: 1 }),
    lireBoites(1, { aRanger: true, limite: 1 }),
  ]);
  return { nbRacks: racks.total, aRanger: boites.total };
};

// La salle d'abord : sans rack, aucune boîte ne peut être rangée.
function TacheArchiviste() {
  const { donnees } = useChargement(lireTacheArchiviste);
  if (donnees === undefined) return null;
  if (donnees.nbRacks === 0) {
    return (
      <CarteTache
        texte="Aucun rack pour l’instant."
        lien={{ vers: '/salle', libelle: 'Décrire la salle' }}
        urgente
      />
    );
  }
  return donnees.aRanger === 0 ? (
    <CarteTache
      texte="Toutes les boîtes sont rangées."
      lien={{ vers: '/boites', libelle: 'Voir les boîtes' }}
      urgente={false}
    />
  ) : (
    <CarteTache
      texte={`${pluriel(donnees.aRanger, 'boîte')} à ranger.`}
      lien={{ vers: '/boites', libelle: 'Voir les boîtes à ranger' }}
      urgente
    />
  );
}
