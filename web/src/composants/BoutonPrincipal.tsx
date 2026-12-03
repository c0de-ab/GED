// Le bouton plein de l'action principale : un seul par écran.
export function BoutonPrincipal({
  libelle,
  libelleEnCours,
  enCours,
  pleineLargeur = false,
}: {
  libelle: string;
  libelleEnCours: string;
  enCours: boolean;
  pleineLargeur?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={enCours}
      className={`inline-flex min-h-[44px] items-center justify-center gap-sm rounded-md bg-primary px-md py-sm text-label-lg text-on-primary transition-colors duration-120 ease-out hover:bg-navy focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-70 lg:min-h-[40px] ${pleineLargeur ? 'w-full' : ''}`}
    >
      {enCours ? libelleEnCours : libelle}
    </button>
  );
}
