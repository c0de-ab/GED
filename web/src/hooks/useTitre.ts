// Le titre de l'onglet suit la page : on s'y retrouve entre plusieurs onglets, et un lecteur
// d'écran annonce la page ouverte.
import { useEffect } from 'react';

export function useTitre(titre: string): void {
  useEffect(() => {
    document.title = `${titre} – GED des archives`;
  }, [titre]);
}
