# NETHELP - comunicació amb l'API de Google Gemini.
# La versió anterior feia servir Ollama (IA local): es pot veure a la branca "ollama" del repositori.

import os
import time

import requests

API_URL = "https://generativelanguage.googleapis.com/v1beta/models/"
API_KEY = os.getenv("GEMINI_API_KEY", "")
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
# Model que es fa servir si el principal està saturat (503) o s'ha acabat la quota gratuïta (429).
MODEL_RESERVA = os.getenv("GEMINI_MODEL_RESERVA", "gemini-3.5-flash-lite")


def capcaleres():
    return {"x-goog-api-key": API_KEY, "Content-Type": "application/json"}


def comprovar_estat():
    """Retorna un text que diu si la clau de l'API funciona i si el model existeix."""
    if not API_KEY:
        return "Falta la clau de l'API. Posa GEMINI_API_KEY al fitxer .env."
    try:
        resposta = requests.get(API_URL + MODEL, headers=capcaleres(), timeout=5)
    except requests.RequestException:
        return "No es pot connectar amb l'API de Google. Revisa la connexió a Internet."

    if resposta.status_code in (400, 401, 403):
        return "La clau de l'API no és vàlida. Revisa GEMINI_API_KEY al fitxer .env."
    if resposta.status_code == 404:
        return f"El model {MODEL} no existeix. Canvia GEMINI_MODEL al fitxer .env."
    if resposta.status_code != 200:
        return f"L'API de Google ha respost amb l'error {resposta.status_code}."
    return f"Connectat a Google Gemini · model {MODEL}"


def preguntar(missatges):
    """Envia la conversa a Gemini i retorna el text de la resposta i el model que l'ha generat.

    Rep els missatges amb el mateix format que feia servir Ollama
    (role: system / user / assistant) i els passa al format de Gemini.
    """
    sistema = ""
    contingut = []
    for missatge in missatges:
        if missatge["role"] == "system":
            sistema = missatge["content"]
        else:
            rol = "model" if missatge["role"] == "assistant" else "user"
            contingut.append({"role": rol, "parts": [{"text": missatge["content"]}]})

    peticio = {
        "system_instruction": {"parts": [{"text": sistema}]},
        "contents": contingut,
        "generationConfig": {"temperature": 0.3},
    }

    # Primer es prova el model principal (2 intents). Si està saturat (503) o s'ha acabat
    # la quota del dia (429), es passa al model de reserva.
    for model in (MODEL, MODEL_RESERVA):
        for intent in range(2):
            resposta = requests.post(API_URL + model + ":generateContent", headers=capcaleres(), json=peticio, timeout=120)
            if resposta.status_code != 503:
                break
            time.sleep(3)
        if resposta.status_code not in (429, 503) or not MODEL_RESERVA:
            break

    dades = resposta.json()
    if resposta.status_code == 429:
        raise Exception("S'ha acabat la quota gratuïta de l'API de Google. Torna-ho a provar més tard.")
    if resposta.status_code != 200:
        raise Exception(dades.get("error", {}).get("message", f"error {resposta.status_code}"))

    try:
        parts = dades["candidates"][0]["content"]["parts"]
    except (KeyError, IndexError):
        raise Exception("Google no ha retornat cap resposta (pot ser que l'hagi bloquejat el filtre de seguretat).")
    return "".join(part.get("text", "") for part in parts), model
