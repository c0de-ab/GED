// Les fichiers PDF sur le disque : rangés sous un nom généré, dans un dossier jamais servi tel quel.
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Le seul nom accepté : celui que ce fichier a généré. Aucun chemin ne vient de l'utilisateur.
const FORME_NOM = /^[0-9a-f-]{36}\.pdf$/;

export async function enregistrerFichier(dossier: string, octets: Uint8Array): Promise<string> {
  await mkdir(dossier, { recursive: true });
  const nom = `${randomUUID()}.pdf`;
  // « wx » : échoue plutôt que d'écraser un fichier qui porterait déjà ce nom.
  await writeFile(join(dossier, nom), octets, { flag: 'wx' });
  return nom;
}

export async function supprimerFichier(dossier: string, nom: string): Promise<void> {
  if (!FORME_NOM.test(nom)) throw new Error(`Nom de fichier inattendu : ${nom}`);
  await unlink(join(dossier, nom)).catch((erreur: unknown) => {
    // Déjà absent : c'est le résultat voulu.
    if (!(erreur instanceof Error && 'code' in erreur && erreur.code === 'ENOENT')) throw erreur;
  });
}

export function estNomDeFichier(nom: string): boolean {
  return FORME_NOM.test(nom);
}
