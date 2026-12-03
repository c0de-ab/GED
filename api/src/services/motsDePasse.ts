// Hachage des mots de passe : seul le hash est gardé en base, jamais le mot de passe.
import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';

// argon2id est la variante recommandée par l'OWASP ; le sel est tiré et rangé dans le hash.
export function hacherMotDePasse(motDePasse: string): Promise<string> {
  return argon2.hash(motDePasse, { type: argon2.argon2id });
}

// 15 octets aléatoires donnent 20 caractères lisibles, sans caractère ambigu pour une URL.
export function genererMotDePasse(): string {
  return randomBytes(15).toString('base64url');
}

let hashFactice: Promise<string> | undefined;

// Sans compte (hash null), on vérifie quand même un hash factice : la réponse prend le même
// temps, et le chronomètre ne révèle pas quels e-mails ont un compte.
export async function verifierMotDePasse(
  hash: string | null,
  motDePasse: string,
): Promise<boolean> {
  if (hash !== null) return argon2.verify(hash, motDePasse);
  hashFactice ??= hacherMotDePasse(genererMotDePasse());
  await argon2.verify(await hashFactice, motDePasse);
  return false;
}
