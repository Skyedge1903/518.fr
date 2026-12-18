#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

HOST="127.0.0.1"
PORT="${PORT:-5180}"
URL="http://${HOST}:${PORT}/"
PYTHON="${PYTHON:-python3}"

if ! command -v "$PYTHON" >/dev/null 2>&1; then
  echo "Python 3 est requis. Installe Python 3 puis relance ce script."
  exit 1
fi

if [[ ! -x ".venv/bin/python" ]]; then
  echo "[518] Création de l'environnement Python local…"
  "$PYTHON" -m venv .venv
fi

if ! .venv/bin/python -c "import flask" >/dev/null 2>&1; then
  echo "[518] Installation des dépendances…"
  .venv/bin/python -m pip install -r requirements.txt
fi

echo "[518] Démarrage du laboratoire sur ${URL}"
HOST="$HOST" PORT="$PORT" .venv/bin/python main.py &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

ready=0
for ((attempt=0; attempt<40; attempt++)); do
  if command -v curl >/dev/null 2>&1 && curl --silent --fail "$URL" >/dev/null; then
    ready=1
    break
  fi
  sleep 0.5
done

if [[ "$ready" -eq 1 ]]; then
  if command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 || true
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  else
    echo "Ouvre cette adresse dans ton navigateur : ${URL}"
  fi
else
  echo "Le serveur ne répond pas encore. Vérifie les messages ci-dessus."
  echo "Adresse locale : ${URL}"
fi

echo "Le site tourne. Ferme ce terminal pour arrêter le serveur."
wait "$SERVER_PID"
