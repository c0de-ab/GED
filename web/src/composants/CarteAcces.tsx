// Mise en page des écrans sans session : en-tête, puis une carte avec les onglets
// « Se connecter » et « Créer un compte ».
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { Logo } from './Logo';

const ONGLET =
  'py-md text-center text-label-lg transition-colors duration-120 ease-out aria-[current=page]:border-b-2 aria-[current=page]:border-primary aria-[current=page]:bg-surface aria-[current=page]:text-navy text-on-surface-variant hover:text-navy';

export function CarteAcces({
  children,
  question,
  lien,
}: {
  children: ReactNode;
  // Le pied de carte renvoie vers l'autre écran : « Déjà inscrit ? Se connecter ».
  question: string;
  lien: { vers: string; libelle: string };
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-[56px] items-center justify-between border-b border-navy-muted/40 bg-navy px-md text-on-navy sm:px-xl">
        <Logo />
        <span className="hidden text-label-md text-on-navy/80 sm:inline">Archives et contrats</span>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center p-md sm:p-xl">
        <main className="w-full max-w-[460px] overflow-hidden rounded-lg border border-outline-subtle bg-surface shadow-sm">
          <nav
            aria-label="Accès au compte"
            className="grid grid-cols-2 border-b border-outline-subtle bg-surface-subtle"
          >
            <NavLink to="/connexion" className={ONGLET}>
              Se connecter
            </NavLink>
            <NavLink to="/inscription" className={ONGLET}>
              Créer un compte
            </NavLink>
          </nav>
          <div className="flex flex-col gap-lg p-lg sm:p-xl">
            {children}
            <footer className="flex items-center justify-between gap-sm border-t border-outline-subtle pt-md">
              <span className="text-body-md text-on-surface-variant">{question}</span>
              <Link
                to={lien.vers}
                className="rounded-md text-label-lg text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                {lien.libelle}
              </Link>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
