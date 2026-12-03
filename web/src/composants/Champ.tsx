// Champ de formulaire du système de design : libellé, icône, aide, erreur sous le champ.
import { Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface ProprietesChamp {
  nom: string;
  libelle: string;
  type: 'text' | 'email' | 'password';
  valeur: string;
  onChange: (valeur: string) => void;
  autoComplete: string;
  icone?: LucideIcon;
  placeholder?: string;
  aide?: ReactNode;
  erreur?: string | undefined;
  // Un bouton pour afficher le mot de passe en clair.
  affichable?: boolean;
  // Un lien ou un bouton placé à droite du libellé, comme « Mot de passe oublié ? ».
  aCoteDuLibelle?: ReactNode;
}

export function Champ({
  nom,
  libelle,
  type,
  valeur,
  onChange,
  autoComplete,
  icone: Icone,
  placeholder,
  aide,
  erreur,
  affichable = false,
  aCoteDuLibelle,
}: ProprietesChamp) {
  const [visible, setVisible] = useState(false);
  const idAide = `${nom}-aide`;
  const idErreur = `${nom}-erreur`;
  const decrit = [aide === undefined ? null : idAide, erreur === undefined ? null : idErreur]
    .filter((id) => id !== null)
    .join(' ');

  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <label htmlFor={nom} className="text-label-md text-on-surface">
          {libelle}
        </label>
        {aCoteDuLibelle}
      </div>
      <div className="relative flex items-center">
        {Icone && (
          <Icone
            size={20}
            aria-hidden="true"
            className="pointer-events-none absolute left-md text-on-surface-variant"
          />
        )}
        <input
          id={nom}
          name={nom}
          type={type === 'password' && visible ? 'text' : type}
          value={valeur}
          onChange={(evenement) => {
            onChange(evenement.target.value);
          }}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={erreur !== undefined}
          aria-describedby={decrit === '' ? undefined : decrit}
          className={`min-h-[44px] w-full rounded-md border bg-surface py-sm text-body-lg text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none lg:min-h-[40px] ${Icone ? 'pl-[44px]' : 'pl-md'} ${affichable ? 'pr-[48px]' : 'pr-md'} ${erreur === undefined ? 'border-outline' : 'border-error'}`}
        />
        {affichable && (
          <button
            type="button"
            onClick={() => {
              setVisible(!visible);
            }}
            aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            className="absolute right-xs inline-flex h-[40px] w-[40px] items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            {visible ? (
              <EyeOff size={20} aria-hidden="true" />
            ) : (
              <Eye size={20} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {aide !== undefined && (
        <div id={idAide} className="text-label-md text-on-surface-variant">
          {aide}
        </div>
      )}
      {erreur !== undefined && (
        <p id={idErreur} className="text-label-md text-error">
          {erreur}
        </p>
      )}
    </div>
  );
}
