// Liste de choix du système de design : libellé, options, erreur sous la liste.
import { Label } from '@/composants/ui/label';
import { Select } from '@/composants/ui/input';

export interface Option {
  valeur: string;
  libelle: string;
  desactivee?: boolean;
}

export function ChampListe({
  nom,
  libelle,
  valeur,
  onChange,
  options,
  erreur,
  desactive = false,
}: {
  nom: string;
  libelle: string;
  valeur: string;
  onChange: (valeur: string) => void;
  options: Option[];
  erreur?: string | undefined;
  desactive?: boolean;
}) {
  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor={nom}>{libelle}</Label>
      <Select
        id={nom}
        value={valeur}
        disabled={desactive}
        aria-invalid={erreur !== undefined}
        aria-describedby={erreur === undefined ? undefined : `${nom}-erreur`}
        onChange={(evenement) => {
          onChange(evenement.target.value);
        }}
      >
        {options.map((option) => (
          <option key={option.valeur} value={option.valeur} disabled={option.desactivee}>
            {option.libelle}
          </option>
        ))}
      </Select>
      {erreur !== undefined && (
        <p id={`${nom}-erreur`} className="text-label-md text-error">
          {erreur}
        </p>
      )}
    </div>
  );
}
