# VOC — Vulnerability Operations Center

Projet de fin d'études : une chaîne locale de gestion des vulnérabilités qui enchaîne
**scan → centralisation → priorisation par IA → remédiation → vérification**.

| Couche | Dossier | Rôle |
| --- | --- | --- |
| 1. Scan | `scanners/`, `openvas/`, `orchestrator/` | Nmap et OpenVAS (Greenbone Community Edition) sur des cibles de laboratoire (Vulhub : Redis, ActiveMQ) |
| 2. Centralisation | `scripts/` | Import des résultats dans DefectDojo (API v2), inventaire et nettoyage des tests |
| 3. IA | `ai-engine/service/` | Service FastAPI : score de risque (CVSS, exploitabilité, criticité, exposition), plan de remédiation par un LLM local (Ollama, `phi3:mini`), note `[VOC-AI]` écrite dans DefectDojo |
| 4. Tableau de bord | `dashboard/` | Angular (frontend), Node/Express (backend), `security-runner` (exécution des scans), tickets de remédiation |

Aucune API cloud n'est utilisée par le moteur IA actuel : le LLM tourne en local.
Les scripts `ai-engine/*.py` hors de `service/` sont l'ancien prototype (Gemini) gardé pour l'historique.

## Prérequis

- Docker et Docker Compose
- Une instance DefectDojo locale (`http://localhost:8080`)
- Greenbone Community Edition (OpenVAS) en conteneurs
- Environ 8 à 12 Go de RAM pour Ollama + `phi3:mini` sur CPU

## Configuration

Tous les secrets sont lus depuis des fichiers `.env` **qui ne sont jamais versionnés**.

```bash
cp .env.example .env                                     # DefectDojo, OpenVAS, clé du moteur IA
cp dashboard/backend/.env.example dashboard/backend/.env # token DefectDojo pour le backend
cp dashboard/frontend/.env.example dashboard/frontend/.env
```

Remplissez ensuite les valeurs `replace-with-...` avec vos propres identifiants.

## Démarrage

```bash
# 1. Moteur IA + Ollama
cd ai-engine
docker build --network=host -t ai-engine-ai-engine ./service
docker compose up -d
docker exec voc-ollama ollama pull phi3:mini

# 2. Tableau de bord (frontend, backend, security-runner)
cd ../dashboard
docker compose up -d --build
```

- Tableau de bord : http://localhost:4200
- API du moteur IA : http://127.0.0.1:8000/docs

Tous les ports sont liés à `127.0.0.1` : l'ensemble est prévu pour un laboratoire local, pas pour être exposé sur un réseau.

## Tests

```bash
cd ai-engine/service && python -m pytest -q
cd dashboard/backend && npm test
```

## Sécurité

- Ne commitez jamais de fichier `.env`, de token ou de mot de passe : le `.gitignore` les exclut.
- Les rapports et findings présents dans le dépôt (`openvas/*.xml`, `scanners/findings-*`) proviennent
  de cibles de laboratoire volontairement vulnérables (Vulhub) sur des adresses privées.
- Les logos officiels ne sont pas publiés (`dashboard/frontend/public/brand/` est ignoré).

Voir aussi `ai-engine/service/README.md` et `dashboard/security-runner/README.md`.
