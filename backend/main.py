import os
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

load_dotenv()  # llegeix la configuració del fitxer .env

import gemini_client
from prompts import PROMPT_GENERAL, PROMPTS_OPCIONS, recordatori_idioma

CARPETA_WEB = Path(__file__).parent.parent / "frontend"


class Missatge(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=20000)


class Peticio(BaseModel):
    opcio: Literal["1", "2", "3"]
    historial: list[Missatge] = Field(max_length=100)
    missatge: str = Field(min_length=1, max_length=2000)


app = FastAPI()


@app.get("/api/estat")
def estat():
    return {"estat": gemini_client.comprovar_estat()}


@app.post("/api/chat")
def chat(peticio: Peticio):
    missatges = [{"role": "system", "content": PROMPT_GENERAL + "\n\n" + PROMPTS_OPCIONS[peticio.opcio]}]
    for missatge in peticio.historial:
        missatges.append({"role": missatge.role, "content": missatge.content})
    missatges.append({"role": "user", "content": peticio.missatge + recordatori_idioma(peticio.missatge)})

    try:
        resposta, model = gemini_client.preguntar(missatges)
        return {"resposta": resposta, "model": model}
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"No s'ha pogut obtenir resposta de Google Gemini: {error}")


# Servei web
app.mount("/", StaticFiles(directory=CARPETA_WEB, html=True), name="web")


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8000"))
    print(f"NETHELP funcionant a http://{host}:{port}")
    uvicorn.run(app, host=host, port=port)
