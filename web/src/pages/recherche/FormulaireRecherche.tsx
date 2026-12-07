// Les critères que l'on saisit : mot-clé, type, année, confidentialité. Rechercher les écrit
// dans l'adresse de la page, qui relance la lecture.
import { TYPES_DOCUMENT } from '@ged/commun/regles';
import { Search } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { Champ } from '@/composants/Champ';
import { ChampListe } from '@/composants/ChampListe';
import { Button } from '@/composants/ui/button';
import { LIBELLES_TYPES_DOCUMENT } from '@/libelles';

const SAISIES = ['recherche', 'type', 'annee', 'confidentiel'] as const;
type Saisie = (typeof SAISIES)[number];

export function FormulaireRecherche({
  criteres,
  chercher,
}: {
  criteres: URLSearchParams;
  chercher: (criteres: URLSearchParams) => void;
}) {
  const [valeurs, setValeurs] = useState<Record<Saisie, string>>({
    recherche: criteres.get('recherche') ?? '',
    type: criteres.get('type') ?? '',
    annee: criteres.get('annee') ?? '',
    confidentiel: criteres.get('confidentiel') ?? '',
  });

  function changer(saisie: Saisie) {
    return (valeur: string) => {
      setValeurs({ ...valeurs, [saisie]: valeur });
    };
  }

  // Les filtres venus d'un lien (client, boîte) restent ; une nouvelle recherche repart page 1.
  function rechercher(evenement: SubmitEvent) {
    evenement.preventDefault();
    const nouveaux = new URLSearchParams(criteres);
    nouveaux.delete('page');
    for (const saisie of SAISIES) {
      const valeur = valeurs[saisie].trim();
      if (valeur === '') nouveaux.delete(saisie);
      else nouveaux.set(saisie, valeur);
    }
    chercher(nouveaux);
  }

  return (
    <form
      role="search"
      onSubmit={rechercher}
      className="grid gap-md rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end"
    >
      <Champ
        nom="recherche"
        libelle="Mot-clé"
        type="text"
        autoComplete="off"
        icone={Search}
        placeholder="Titre ou client"
        valeur={valeurs.recherche}
        onChange={changer('recherche')}
      />
      <ChampListe
        nom="type"
        libelle="Type de document"
        valeur={valeurs.type}
        onChange={changer('type')}
        options={[
          { valeur: '', libelle: 'Tous les types' },
          ...TYPES_DOCUMENT.map((type) => ({
            valeur: type,
            libelle: LIBELLES_TYPES_DOCUMENT[type],
          })),
        ]}
      />
      <Champ
        nom="annee"
        libelle="Année"
        type="number"
        autoComplete="off"
        placeholder="Ex. 2026"
        valeur={valeurs.annee}
        onChange={changer('annee')}
      />
      <ChampListe
        nom="confidentiel"
        libelle="Confidentialité"
        valeur={valeurs.confidentiel}
        onChange={changer('confidentiel')}
        options={[
          { valeur: '', libelle: 'Tous' },
          { valeur: 'false', libelle: 'Standard' },
          { valeur: 'true', libelle: 'Confidentiels uniquement' },
        ]}
      />
      <Button type="submit">
        <Search size={18} aria-hidden="true" />
        Rechercher
      </Button>
    </form>
  );
}
