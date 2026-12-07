// Menu latéral : les pages permises par les rôles de la personne ; tiroir sur mobile.
import type { Role } from '@ged/commun';
import { ROLES_LECTEURS_DOCUMENTS } from '@ged/commun/regles';
import { House, Package, Search, UsersRound, Warehouse, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';

// Les pages du menu, et les rôles qui les voient (aucun : tout le monde). Chaque étape y ajoute les siennes.
const PAGES: { vers: string; libelle: string; icone: LucideIcon; roles?: readonly Role[] }[] = [
  { vers: '/', libelle: 'Accueil', icone: House },
  { vers: '/recherche', libelle: 'Recherche', icone: Search, roles: ROLES_LECTEURS_DOCUMENTS },
  { vers: '/salle', libelle: 'Salle', icone: Warehouse, roles: ['ARCHIVISTE'] },
  { vers: '/boites', libelle: 'Boîtes', icone: Package, roles: ['ARCHIVISTE'] },
  { vers: '/comptes', libelle: 'Comptes', icone: UsersRound, roles: ['ADMIN'] },
];

export function MenuLateral({
  roles,
  tiroirOuvert,
  fermerTiroir,
}: {
  roles: readonly Role[];
  tiroirOuvert: boolean;
  fermerTiroir: () => void;
}) {
  return (
    <aside
      id="menu-lateral"
      className={`${tiroirOuvert ? 'fixed inset-y-0 top-[56px] left-0 z-20 flex' : 'hidden'} w-[240px] shrink-0 flex-col gap-xs border-r border-outline-subtle bg-surface p-md lg:static lg:flex`}
    >
      <nav aria-label="Navigation principale" className="flex flex-col gap-xs">
        {PAGES.filter(
          (page) => page.roles === undefined || page.roles.some((role) => roles.includes(role)),
        ).map(({ vers, libelle, icone: Icone }) => (
          <NavLink
            key={vers}
            to={vers}
            // « / » est le début de toutes les adresses : sans end, Accueil serait actif partout.
            end={vers === '/'}
            onClick={fermerTiroir}
            className="flex items-center gap-sm rounded-md px-md py-sm text-label-lg text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface aria-[current=page]:bg-primary-container aria-[current=page]:text-on-primary-container"
          >
            <Icone size={20} aria-hidden="true" />
            {libelle}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
