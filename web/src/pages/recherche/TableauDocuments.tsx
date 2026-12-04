// Les documents trouvés : le titre mène à la fiche ; l'emplacement dit où chercher l'original.
import type { DocumentResume } from '@ged/commun';
import { Link } from 'react-router';
import { EnTeteTableau } from '@/composants/EnTeteTableau';
import { PastilleConfidentiel } from '@/composants/PastilleConfidentiel';
import { dateEnLettres, LIBELLES_TYPES_DOCUMENT } from '@/libelles';

const COLONNES = ['Document', 'Client', 'Date', 'Emplacement'];

export function TableauDocuments({ documents }: { documents: DocumentResume[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Documents trouvés</caption>
        <EnTeteTableau colonnes={COLONNES} />
        <tbody>
          {documents.map((document) => (
            <tr
              key={document.id}
              className="border-b border-outline-subtle last:border-b-0 hover:bg-surface-subtle"
            >
              <td className="px-lg py-md">
                <Link
                  to={`/documents/${String(document.id)}`}
                  className="text-body-md font-medium text-primary hover:underline"
                >
                  {document.titre}
                </Link>
                <span className="mt-xs flex flex-wrap items-center gap-sm text-label-md text-on-surface-variant">
                  {LIBELLES_TYPES_DOCUMENT[document.type]}
                  {document.confidentiel && <PastilleConfidentiel />}
                </span>
              </td>
              <td className="px-lg py-md text-body-md text-on-surface-variant">
                {document.client}
              </td>
              <td className="px-lg py-md text-body-md whitespace-nowrap text-on-surface-variant">
                {dateEnLettres(document.dateDocument)}
              </td>
              <td className="px-lg py-md text-body-md whitespace-nowrap tabular-nums">
                {document.emplacement === null
                  ? `${document.boite.code} · à ranger`
                  : `${document.emplacement.code} · ${document.boite.code}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
