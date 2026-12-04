// Fiche d'un document : où est l'original, ses informations, et son PDF si la personne peut le lire.
import type { DocumentDetail } from '@ged/commun';
import { FileText, Lock } from 'lucide-react';
import { useCallback, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { adresseDuPdf, lireDocument } from '@/api/documents';
import { Bandeau } from '@/composants/Bandeau';
import { LienRetour } from '@/composants/LienRetour';
import { PastilleConfidentiel } from '@/composants/PastilleConfidentiel';
import { variantesBouton } from '@/composants/ui/button';
import { useChargement } from '@/hooks/useChargement';
import { useTitre } from '@/hooks/useTitre';
import { dateEnLettres, LIBELLES_TYPES_DOCUMENT } from '@/libelles';

export function Document() {
  const id = Number(useParams().id);
  const charger = useCallback(() => lireDocument(id), [id]);
  const { etat, donnees } = useChargement(charger);
  useTitre(donnees?.titre ?? 'Document');

  return (
    <div className="flex max-w-[1100px] flex-col gap-lg">
      <LienRetour vers="/recherche">Retour à la recherche</LienRetour>
      {/* 404 aussi pour un document hors des droits : l'écran ne distingue pas les deux. */}
      {etat === 'erreur' && <Bandeau ton="erreur">Ce document est introuvable.</Bandeau>}
      {donnees !== undefined && <FicheDocument document={donnees} />}
    </div>
  );
}

function FicheDocument({ document }: { document: DocumentDetail }) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-wrap items-center gap-sm">
          <h1 className="text-headline-lg text-navy">{document.titre}</h1>
          {document.confidentiel && <PastilleConfidentiel />}
        </div>
        {document.pdfLisible && (
          // Un lien, pas un appel : le navigateur ouvre et affiche lui-même le PDF.
          <a
            href={adresseDuPdf(document.id)}
            target="_blank"
            rel="noopener noreferrer"
            className={variantesBouton()}
          >
            <FileText size={18} aria-hidden="true" />
            Ouvrir le PDF
          </a>
        )}
      </header>
      {!document.pdfLisible && (
        <Bandeau ton="info">
          <span className="inline-flex items-center gap-xs">
            <Lock size={16} aria-hidden="true" />
            Ce document est confidentiel : son PDF est réservé à l&apos;archiviste et au
            responsable.
          </span>
        </Bandeau>
      )}
      <div className="grid gap-lg md:grid-cols-2">
        <Carte titre="Emplacement de l'original">
          <Information libelle="Emplacement">
            <span className="tabular-nums">{document.emplacement?.code ?? 'À ranger'}</span>
          </Information>
          <Information libelle="Boîte">
            <span className="tabular-nums">{document.boite.code}</span>
          </Information>
        </Carte>
        <Carte titre="Informations clés">
          <Information libelle="Type">{LIBELLES_TYPES_DOCUMENT[document.type]}</Information>
          <Information libelle="Date du document">
            {dateEnLettres(document.dateDocument)}
          </Information>
          <Information libelle="Client">
            <Link
              to={`/recherche?${new URLSearchParams({ client: document.client }).toString()}`}
              className="text-primary hover:underline"
            >
              {document.client}
            </Link>
          </Information>
        </Carte>
      </div>
    </>
  );
}

function Carte({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-md rounded-lg border border-outline-subtle bg-surface p-lg shadow-sm">
      <h2 className="text-headline-md text-navy">{titre}</h2>
      <dl className="flex flex-col gap-sm">{children}</dl>
    </section>
  );
}

function Information({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-xs">
      <dt className="text-label-md text-on-surface-variant">{libelle}</dt>
      <dd className="text-body-lg text-on-surface">{children}</dd>
    </div>
  );
}
