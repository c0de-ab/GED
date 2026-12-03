// Mise en page des écrans connectés : en-tête bleu marine avec le menu de l'utilisateur,
// menu latéral, puis le contenu de la page.
import { ChevronDown, House, KeyRound, LogOut } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { seDeconnecter } from '../api/auth';
import { useSession } from '../session/Session';
import { Logo } from './Logo';

const ENTREE_MENU =
  'flex w-full items-center gap-sm px-md py-sm text-body-md text-on-surface hover:bg-surface-subtle';

export function MiseEnPage({ nom, children }: { nom: string; children: ReactNode }) {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const { relire } = useSession();
  const naviguer = useNavigate();

  async function deconnecter() {
    // Même si l'appel échoue, la session relue dit où l'on en est vraiment.
    await seDeconnecter().catch(() => undefined);
    relire();
    void naviguer('/connexion');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 flex h-[56px] shrink-0 items-center justify-between bg-navy px-lg text-on-navy">
        <Link to="/">
          <Logo />
        </Link>
        <div className="relative">
          <button
            type="button"
            aria-expanded={menuOuvert}
            aria-controls="menu-utilisateur"
            onClick={() => {
              setMenuOuvert(!menuOuvert);
            }}
            className="inline-flex items-center gap-xs rounded-md px-sm py-xs text-label-lg hover:bg-navy-muted focus-visible:ring-2 focus-visible:ring-on-navy focus-visible:outline-none"
          >
            {nom}
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          {menuOuvert && (
            <div
              id="menu-utilisateur"
              className="absolute right-0 z-40 mt-xs w-[240px] rounded-lg border border-outline-subtle bg-surface py-xs shadow-sm"
            >
              <Link
                to="/mot-de-passe"
                className={ENTREE_MENU}
                onClick={() => {
                  setMenuOuvert(false);
                }}
              >
                <KeyRound size={18} aria-hidden="true" />
                Changer mon mot de passe
              </Link>
              <button type="button" className={ENTREE_MENU} onClick={() => void deconnecter()}>
                <LogOut size={18} aria-hidden="true" />
                Se déconnecter
              </button>
            </div>
          )}
        </div>
      </header>
      <div className="flex flex-1">
        {/* Le menu ne contient que les pages qui existent ; chaque étape y ajoutera les siennes. */}
        <aside className="hidden w-[240px] shrink-0 flex-col gap-xs border-r border-outline-subtle bg-surface p-md lg:flex">
          <nav aria-label="Navigation principale" className="flex flex-col gap-xs">
            <NavLink
              to="/"
              className="flex items-center gap-sm rounded-md px-md py-sm text-label-lg text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface aria-[current=page]:bg-primary-container aria-[current=page]:text-on-primary-container"
            >
              <House size={20} aria-hidden="true" />
              Accueil
            </NavLink>
          </nav>
        </aside>
        <main className="flex-1 p-md lg:p-xl">{children}</main>
      </div>
    </div>
  );
}
