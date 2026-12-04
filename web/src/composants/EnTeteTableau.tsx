// En-tête d'un tableau de liste : le titre des colonnes et, au bout, celle des actions.
export function EnTeteTableau({
  colonnes,
  avecActions = false,
}: {
  colonnes: readonly string[];
  avecActions?: boolean;
}) {
  return (
    <thead className="border-b border-outline-subtle bg-surface-subtle">
      <tr>
        {colonnes.map((titre) => (
          <th key={titre} scope="col" className="px-lg py-md text-label-md text-on-surface-variant">
            {titre}
          </th>
        ))}
        {avecActions && (
          <th scope="col" className="px-lg py-md text-right text-label-md text-on-surface-variant">
            Actions
          </th>
        )}
      </tr>
    </thead>
  );
}
