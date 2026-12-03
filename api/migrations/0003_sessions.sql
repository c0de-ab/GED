-- Sessions de connexion, au format imposé par connect-pg-simple.
CREATE TABLE sessions (
  sid varchar PRIMARY KEY,
  sess json NOT NULL,
  expire timestamp(6) NOT NULL
);

-- Le nettoyage périodique supprime les sessions expirées : il cherche par date d'expiration.
CREATE INDEX ix_sessions_expire ON sessions (expire);
