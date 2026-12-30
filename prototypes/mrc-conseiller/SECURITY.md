# V0.2 — sécurité et configuration serveur (prototype local exclusivement)

Ce code **n'est pas prêt pour la production** et n'a aucun accès réel à Square, OpenAI ou aux données clients. Aucun achat, aucun appel réseau sortant. Le serveur refuse tout mode autre que mock et refuse de démarrer si une des variables de secret futur est non vide. Le mode mock standard renvoie zéro disponibilité; `MRC_MOCK_FIXTURES=1` active des créneaux explicitement fictifs datés de 2030. Ne jamais présenter ces créneaux comme réels.

## Exécution locale (Node 20+ recommandé)
```sh
cd prototypes/mrc-conseiller
node server.mjs
# Ouvrir http://127.0.0.1:8787
node --test advisor.test.mjs secure-core.test.mjs server.integration.test.mjs
```
Exemple de configuration sans secret : `.env.example`. Node récent permet `node --env-file=/chemin/prive/mrc-mock.env server.mjs`; sinon injecter variables d'environnement par le gestionnaire de processus. Ce prototype ne charge jamais automatiquement un fichier .env. En production future, créer un répertoire de configuration **hors document root**, détenu uniquement par le compte d'exécution (répertoire 0700/fichier 0600 sur Linux si applicable), jamais dans public_html, repo, navigateur, historique de commande ni ZIP. Le serveur actuel ne sert que deux noms de fichiers autorisés, jamais le répertoire ni `.env`. Le hook cPanel du site existant ne doit jamais publier cette branche.

## Mesures présentes
- Loopback 127.0.0.1 uniquement, validation de Host et Origin exact (aucun CORS permissif), requêtes POST JSON seulement, taille max 4 KiB, délais d'opérations et requêtes, limite connexions, quotas et sessions limitées.
- Entrées structurées avec champs fermés, enums, longueur, âge, variante et staff valides; moteur métier seul habilité à construire prix/durée/liens. L'interpréteur actuel lexical ne lance aucun outil arbitraire. Texte libre borné; rejet de courriels/téléphones/cartes évidents. Aucun texte ni donnée personnelle retenu/loggé. Le détecteur PII est **heuristique**, n'élimine pas noms/adresses/allergies ou PII francophone complexe; aucune transmission externe dans ce prototype. 
- Cookie session opaque HttpOnly/SameSite Strict, nonce confirmation lié à session, TTL et plafond mémoire. En local HTTP cookie Secure ne peut pas être activé; futur HTTPS obligatoire avec Secure. Session-cookie jamais retourné JSON.
- Confirmation explicite, nonce opaque, préparations idempotentes, contrôles et nouvelle lecture disponibilité, dédoublonnage simultané. Aucun retry automatique après une écriture incertaine; résultat mock invalide/timeout = ne pas réessayer sans rapprochement.
- En-têtes CSP, anti-framing, nosniff, no-store et no-referrer. Aucun texte d'erreur interne ni log du corps. 
- Séparation logique entre module conseil, booking mock et serveur. L'entrypoint n'injecte que l'adaptateur mock inclus. Les adaptateurs de test peuvent être injectés uniquement dans le moteur pour simuler erreurs, pas dans le serveur public.

## Avant tout déploiement : non encore implémenté ni validé
1. Vérifier accès HTTPS et isolation WHC, secrets via variables process/config hors document root, rotation/révocation, droits de lecture minimaux, backup chiffré, scan secret avant commits et sécurité CI.
2. OAuth Square à privilège minimal, phases read-only puis write approuvée séparément; pin version API, validation réponse, disponibilité réelle via SearchAvailability seulement, revalider prix/staff/version/slot. Idempotence Square durable, verrou distribué et journal transactionnel par session / écriture, rapprochement statut incertain (pas de création bis); aucune promesse d'atomicité multicanal. Authentifier client avant annulation/modification.
3. Webhooks Square: valider HMAC-SHA256 sur URL exacte + corps brut avec comparaison constante, avant JSON; clés distinctes par environnement, dédupliquer event_id durable, ACK rapide, processus audit/rapprochement; tester réordonnancement, répétition et faux événements. Notifications API seller-level non garanties : vérifier SMS/mail cliente et personnel; pas de notification Felipe sauf demande.
4. OpenAI: adaptateur strict tool schema, validation/enums côté serveur et autorisation actions indépendamment du modèle; minimisation/redaction de haute fiabilité avant envoi, budget quotidien/limites par session, temps max, arrêt si quota, aucun secret ni données client dans prompt, logs expurgés. Pas de collecte carte. Utiliser un modèle approuvé ultérieurement, agir seulement après consentement de confirmation. 
5. CSRF défense en profondeur : Origin exact + cookie Secure/Strict + jeton CSRF serveur session-bound sur mutations, tests via reverse proxy; limiter le trafic IP par proxy de confiance uniquement, jamais X-Forwarded-For arbitraire. Rate limiter distribué et authentification appropriée; sessions durables et protection contre fixation/rejeu. 
6. ÉFVP Loi 25, notice avant collecte de RP, droits, minimisation et rétention, contrats sous-traitants, lieux de traitement, responsable et procédure incident. Audit minimal pseudonymisé : ID événement/opération, statut, timestamp, aucune transcription, nom, téléphone, adresse ou secret, durée de conservation validée. 
7. Tests HTTP natifs, mobile/lecteur écran, pénétration, charge, tests de concurrence across Square/iPad, politique Square/email/SMS; revue Jennifer et validation humaine explicite avant déploiement ou coûts.

Références : https://developer.squareup.com/docs/webhooks/step3validate ; https://developer.squareup.com/docs/bookings-api/use-the-api ; https://developers.openai.com/api/docs/guides/function-calling ; https://www.cai.gouv.qc.ca/protection-renseignements-personnels/sujets-et-domaines-dinteret/principaux-changements-loi-25 .
