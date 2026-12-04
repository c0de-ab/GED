// Fenêtre « Ajouter un document » : la fiche et le PDF d'un document rangé dans cette boîte.
import type { Boite, TypeDocument } from '@ged/commun';
import { estUnPdf, TAILLE_MAXIMALE_PDF, TYPES_DOCUMENT } from '@ged/commun/regles';
import { useCallback, useState, type SubmitEvent } from 'react';
import { enregistrerDocument, proposerClients } from '@/api/documents';
import { BoutonPrincipal } from '@/composants/BoutonPrincipal';
import { Champ } from '@/composants/Champ';
import { ChampListe } from '@/composants/ChampListe';
import { ErreursGenerales } from '@/composants/ErreursGenerales';
import { Button } from '@/composants/ui/button';
import { Checkbox } from '@/composants/ui/checkbox';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogOuvert,
  DialogTitle,
} from '@/composants/ui/dialog';
import { Label } from '@/composants/ui/label';
import { useChargement } from '@/hooks/useChargement';
import { useEnvoi } from '@/hooks/useEnvoi';
import { LIBELLES_TYPES_DOCUMENT } from '@/libelles';

// La limite vient du domaine : l'écran l'annonce avec la même valeur que celle que l'API applique.
const LIMITE = `PDF uniquement, ${String(TAILLE_MAXIMALE_PDF / (1024 * 1024))} Mo au plus.`;

export function FenetreAjouterDocument({
  boite,
  fermer,
  reussir,
}: {
  boite: Boite;
  fermer: () => void;
  reussir: (message: string) => void;
}) {
  const [titre, setTitre] = useState('');
  const [type, setType] = useState<TypeDocument | ''>('');
  const [dateDocument, setDateDocument] = useState('');
  const [client, setClient] = useState('');
  const [confidentiel, setConfidentiel] = useState(false);
  const [pdf, setPdf] = useState<File | null>(null);
  const envoi = useEnvoi();
  const suggestions = useSuggestionsDeClients(client);

  async function enregistrer(evenement: SubmitEvent) {
    evenement.preventDefault();
    if (pdf === null) {
      envoi.signaler('pdf', 'Choisissez le PDF du document.');
      return;
    }
    const probleme = await problemeDuPdf(pdf);
    if (probleme !== null) {
      envoi.signaler('pdf', probleme);
      return;
    }
    const formulaire = new FormData();
    formulaire.set('titre', titre);
    formulaire.set('type', type);
    formulaire.set('dateDocument', dateDocument);
    formulaire.set('client', client);
    formulaire.set('confidentiel', String(confidentiel));
    formulaire.set('boiteId', String(boite.id));
    formulaire.set('pdf', pdf);
    const resultat = await envoi.envoyer(() => enregistrerDocument(formulaire));
    if (resultat.reussi)
      reussir(`Document « ${titre.trim()} » enregistré dans la boîte ${boite.code}.`);
  }

  return (
    <DialogOuvert fermer={fermer}>
      <DialogContent>
        <DialogTitle>Ajouter un document</DialogTitle>
        <DialogDescription>
          Boîte {boite.code}
          {boite.emplacement === null ? ', à ranger' : `, en ${boite.emplacement.code}`}.
        </DialogDescription>
        <ErreursGenerales erreurs={envoi.erreursGenerales} />
        {envoi.erreurDuChamp('boiteId') !== undefined && (
          <p className="text-label-md text-error">{envoi.erreurDuChamp('boiteId')}</p>
        )}
        <form
          onSubmit={(evenement) => void enregistrer(evenement)}
          noValidate
          className="flex flex-col gap-md"
        >
          <Champ
            nom="titre"
            libelle="Titre du document"
            type="text"
            autoComplete="off"
            placeholder="Ex. Contrat de prestation – Refonte ERP"
            valeur={titre}
            onChange={setTitre}
            erreur={envoi.erreurDuChamp('titre')}
          />
          <ChampListe
            nom="type"
            libelle="Type"
            valeur={type}
            onChange={(valeur) => {
              setType(TYPES_DOCUMENT.find((connu) => connu === valeur) ?? '');
            }}
            erreur={envoi.erreurDuChamp('type')}
            options={[
              { valeur: '', libelle: 'Choisissez un type', desactivee: true },
              ...TYPES_DOCUMENT.map((connu) => ({
                valeur: connu,
                libelle: LIBELLES_TYPES_DOCUMENT[connu],
              })),
            ]}
          />
          <Champ
            nom="dateDocument"
            libelle="Date du document"
            type="date"
            autoComplete="off"
            valeur={dateDocument}
            onChange={setDateDocument}
            erreur={envoi.erreurDuChamp('dateDocument')}
          />
          <Champ
            nom="client"
            libelle="Client"
            type="text"
            autoComplete="off"
            placeholder="Ex. Société Atlas Logistique"
            valeur={client}
            onChange={setClient}
            suggestions={suggestions}
            erreur={envoi.erreurDuChamp('client')}
          />
          <div className="flex items-start gap-sm">
            <Checkbox
              id="confidentiel"
              checked={confidentiel}
              onCheckedChange={(coche) => {
                setConfidentiel(coche === true);
              }}
              aria-describedby="confidentiel-aide"
            />
            <div className="flex flex-col gap-xs">
              <Label htmlFor="confidentiel">Document confidentiel</Label>
              <p id="confidentiel-aide" className="text-label-md text-on-surface-variant">
                Son PDF ne sera lisible que par l&apos;archiviste et le responsable.
              </p>
            </div>
          </div>
          <ChampFichier choisir={setPdf} erreur={envoi.erreurDuChamp('pdf')} />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="contour">Annuler</Button>
            </DialogClose>
            <BoutonPrincipal
              libelle="Enregistrer le document"
              libelleEnCours="Enregistrement…"
              enCours={envoi.enCours}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </DialogOuvert>
  );
}

// Les clients déjà saisis qui commencent comme la saisie : une même orthographe d'un document à
// l'autre, pour que la recherche les retrouve tous.
function useSuggestionsDeClients(saisie: string): string[] {
  const debut = saisie.trim();
  const charger = useCallback(
    () => (debut === '' ? Promise.resolve([]) : proposerClients(debut)),
    [debut],
  );
  return useChargement(charger).donnees ?? [];
}

// L'écran prévient tout de suite d'un fichier refusé ; l'API vérifie de nouveau à la réception.
async function problemeDuPdf(pdf: File): Promise<string | null> {
  if (pdf.size > TAILLE_MAXIMALE_PDF) return LIMITE;
  const premiersOctets = new Uint8Array(await pdf.slice(0, 8).arrayBuffer());
  if (!estUnPdf(premiersOctets)) return "Ce fichier n'est pas un PDF.";
  return null;
}

function ChampFichier({
  choisir,
  erreur,
}: {
  choisir: (fichier: File | null) => void;
  erreur: string | undefined;
}) {
  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor="pdf">Fichier scanné</Label>
      <input
        id="pdf"
        name="pdf"
        type="file"
        accept="application/pdf,.pdf"
        aria-invalid={erreur !== undefined}
        aria-describedby={erreur === undefined ? 'pdf-aide' : 'pdf-aide pdf-erreur'}
        onChange={(evenement) => {
          choisir(evenement.target.files?.[0] ?? null);
        }}
        className="rounded-md border border-dashed border-outline bg-surface-subtle p-md text-body-md text-on-surface file:mr-md file:rounded-md file:border-0 file:bg-primary-container file:px-md file:py-sm file:text-label-lg file:text-on-primary-container focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none aria-invalid:border-error"
      />
      <p id="pdf-aide" className="text-label-md text-on-surface-variant">
        {LIMITE}
      </p>
      {erreur !== undefined && (
        <p id="pdf-erreur" className="text-label-md text-error">
          {erreur}
        </p>
      )}
    </div>
  );
}
