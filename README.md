# NETHELP — Assistent intel·ligent de xarxes

NETHELP és un xat web que actua com a enginyer de xarxes. Fa servir l'**API gratuïta de Google Gemini** (model `gemini-3.5-flash`). No té base de dades i no guarda cap conversa.

> La primera versió funcionava amb **Ollama** i el model local `qwen3:8b`. Les IA locals eren massa lentes i limitades en aquest ordinador, i per això es va canviar a Gemini. La versió amb Ollama es guarda a la branca `ollama` (i a l'etiqueta `v1-ollama`) del repositori git.

## Com funciona

En obrir la pàgina entres directament al xat. Per començar, clica una de les tres opcions o escriu el seu número:

| Opció | Què fa |
|---|---|
| **1 — Diagnòstic entre dos punts** | Troba per què un origen no arriba a un destí (IP, DNS, rutes, ports, firewall). |
| **2 — Diagnòstic d'una infraestructura** | Analitza una xarxa sencera i busca la causa comuna de les incidències. |
| **3 — Assessorament de disseny de xarxes** | Proposa una xarxa nova: VLAN, pla IP, Wi-Fi, equipament i esquema. |

- Cada opció té el seu propi prompt (`backend/prompts.py`).
- NETHELP respon en el mateix idioma que escrius.
- El botó **Canviar d'opció** esborra la conversa i torna a l'inici.
- Si recarregues la pàgina, la conversa es perd.

## Estructura

```
NETHELP/
├── frontend/              La pàgina web
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   ├── fotos/             Imatges (logo i icones de les opcions)
│   ├── fonts/             Tipografies: Newsreader (títols), IBM Plex Sans (text) i IBM Plex Mono (codi)
│   └── lib/               Llibreries: marked (Markdown), DOMPurify (seguretat) i mermaid (esquemes)
├── backend/               El servidor en Python
│   ├── main.py            Servidor web (FastAPI)
│   ├── gemini_client.py   Comunicació amb l'API de Google Gemini
│   ├── prompts.py         Prompts de les tres opcions
│   └── requirements.txt
├── .env.example           Configuració
└── README.md
```

## Instal·lació (macOS Intel)

1. **Python 3.10 o superior**: `python3 --version`. Si no el tens, `brew install python` o descarrega'l de python.org.
2. **Clau de l'API de Google**: crea-la gratis a <https://aistudio.google.com/apikey>.
3. **Dependències** (des de la carpeta `NETHELP`):
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r backend/requirements.txt
   cp .env.example .env
   ```
4. Obre `.env` i posa la teva clau a `GEMINI_API_KEY`. **No pugis mai el `.env` a git** (ja és al `.gitignore`).

## Ús

Iniciar:

```bash
source .venv/bin/activate
python backend/main.py
```

Obre <http://127.0.0.1:8000> al navegador.

Aturar: `Ctrl + C` al terminal.

## Configuració

Fitxer `.env`:

```ini
GEMINI_API_KEY=posa_aqui_la_teva_clau
GEMINI_MODEL=gemini-3.5-flash
GEMINI_MODEL_RESERVA=gemini-3.5-flash-lite
HOST=127.0.0.1
PORT=8000
```

Per canviar de model, canvia `GEMINI_MODEL` (per exemple `gemini-3.1-flash-lite`) i reinicia NETHELP.

## Rendiment

Com que el model funciona als servidors de Google, l'ordinador no fa cap càlcul pesat:

- Les respostes triguen uns pocs segons (amb Ollama i `qwen3:8b` en un MacBook Pro de 2012 trigaven 1-4 minuts).
- Cal connexió a Internet.
- La versió gratuïta té un límit de peticions: a les proves, `gemini-3.5-flash` només en permetia **20 al dia**.
- Si el model principal està saturat (error 503) o s'ha acabat la quota del dia (error 429), NETHELP fa servir automàticament el **model de reserva** (`GEMINI_MODEL_RESERVA`). Si també falla, mostra l'error al xat.

## Errors habituals

| Missatge | Solució |
|---|---|
| Falta la clau de l'API | Posa `GEMINI_API_KEY` al fitxer `.env`. |
| La clau de l'API no és vàlida | Revisa la clau o crea'n una de nova a AI Studio. |
| El model ... no existeix | Canvia `GEMINI_MODEL` al `.env`. |
| No es pot connectar amb l'API de Google | Revisa la connexió a Internet. |
| This model is currently experiencing high demand | Google està saturat i el model de reserva també: espera una mica. |
| S'ha acabat la quota gratuïta | S'han fet totes les peticions gratuïtes del dia: espera l'endemà o canvia de model. |
| `ModuleNotFoundError` | Activa l'entorn: `source .venv/bin/activate` |
| `address already in use` | Canvia `PORT` a `.env`. |
