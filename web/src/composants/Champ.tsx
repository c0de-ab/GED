// Champ de formulaire du système de design : libellé, icône, aide, suggestions, erreur sous le champ.
import { Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Input } from '@/composants/ui/input';
import { Label } from '@/composants/ui/label';

interface ProprietesChamp {
  nom: string;
  libelle: string;
  type: 'text' | 'email' | 'password' | 'number' | 'date';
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
  // Des valeurs déjà connues, proposées pendant la saisie ; la personne peut en taper une autre.
  suggestions?: readonly string[];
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
  suggestions,
}: ProprietesChamp) {
  const [visible, setVisible] = useState(false);
  const idAide = `${nom}-aide`;
  const idErreur = `${nom}-erreur`;
  const idSuggestions = `${nom}-suggestions`;
  const decrit = [aide === undefined ? null : idAide, erreur === undefined ? null : idErreur]
    .filter((id) => id !== null)
    .join(' ');

  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <Label htmlFor={nom}>{libelle}</Label>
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
        <Input
          id={nom}
          name={nom}
          type={type === 'password' && visible ? 'text' : type}
          value={valeur}
          onChange={(evenement) => {
            onChange(evenement.target.value);
          }}
          autoComplete={autoComplete}
          list={suggestions === undefined ? undefined : idSuggestions}
          placeholder={placeholder}
          aria-invalid={erreur !== undefined}
          aria-describedby={decrit === '' ? undefined : decrit}
          className={`${Icone ? 'pl-[44px]' : ''} ${affichable ? 'pr-[48px]' : ''}`}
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
            {/* L'icône montre l'état : œil barré tant que le mot de passe est caché. */}
            {visible ? (
              <Eye size={20} aria-hidden="true" />
            ) : (
              <EyeOff size={20} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {suggestions !== undefined && (
        <datalist id={idSuggestions}>
          {suggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      )}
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
