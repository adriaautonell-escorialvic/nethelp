const OPCIONS = {
  "1": {
    nom: "Diagnòstic entre dos punts",
    inici: "Has triat l'**opció 1: diagnòstic entre dos punts**.\n\nQuin és l'**origen** (equip i sistema operatiu) i quin és el **destí** al qual no pots arribar (IP o nom)?"
  },
  "2": {
    nom: "Diagnòstic d'una infraestructura",
    inici: "Has triat l'**opció 2: diagnòstic d'una infraestructura**.\n\nQuin **problema** observeu i a quants equips afecta? Quants routers, switches i servidors teniu?"
  },
  "3": {
    nom: "Assessorament de disseny de xarxes",
    inici: "Has triat l'**opció 3: assessorament de disseny de xarxes**.\n\nÉs una **xarxa nova** o la millora d'una d'existent? Quants **usuaris** i **dispositius** tindrà aproximadament?"
  }
};

let opcio = null;     // opció triada: "1", "2" o "3"
let historial = [];   // missatges de la conversa actual

const missatges = document.getElementById("missatges");
const formulari = document.getElementById("formulari");
const entrada = document.getElementById("entrada");
const botoEnviar = document.getElementById("enviar");
const botoCanviar = document.getElementById("canviar");
const titol = document.getElementById("titol");

// Colors dels diagrames iguals que els de la pàgina (style.css)
mermaid.initialize({
  startOnLoad: false,
  theme: "base",
  themeVariables: {
    background: "#f6f1e7",
    primaryColor: "#ede6d8",
    primaryBorderColor: "#67615a",
    primaryTextColor: "#1f1d1a",
    lineColor: "#46423c",
    fontFamily: "IBM Plex Sans, sans-serif"
  }
});

// Afegeix un missatge al xat. Les respostes del bot es mostren amb format Markdown.
function afegirMissatge(text, classe) {
  const div = document.createElement("div");
  div.className = "missatge " + classe;
  if (classe.includes("bot")) {
    div.innerHTML = DOMPurify.sanitize(marked.parse(text));  // DOMPurify evita codi maliciós (XSS)
    mermaid.run({ nodes: div.querySelectorAll(".language-mermaid") }).catch(() => {});
  } else {
    div.textContent = text;
  }
  missatges.appendChild(div);
  missatges.scrollTop = missatges.scrollHeight;
  return div;
}

// Pantalla inicial: missatge de benvinguda i els tres botons d'opció.
function mostrarInici() {
  opcio = null;
  historial = [];
  missatges.innerHTML = "";
  titol.textContent = "Cap opció seleccionada";
  botoCanviar.hidden = true;
  afegirMissatge("**Benvingut a NETHELP.**\n\nQuè vols fer avui? Clica una opció o escriu **1**, **2** o **3**.", "bot");
  const plantilla = document.getElementById("plantilla-opcions");
  missatges.appendChild(plantilla.content.cloneNode(true));
}

function triarOpcio(numero) {
  opcio = numero;
  titol.textContent = "Opció " + numero + " — " + OPCIONS[numero].nom;
  botoCanviar.hidden = false;
  document.querySelector(".opcions").remove();
  afegirMissatge(OPCIONS[numero].inici, "bot");
  historial.push({ role: "assistant", content: OPCIONS[numero].inici });
}

async function enviar() {
  const text = entrada.value.trim();
  if (text === "") return;
  entrada.value = "";
  afegirMissatge(text, "usuari");

  // Si encara no hi ha opció, el missatge ha de ser 1, 2 o 3 (o "opció 2").
  if (opcio === null) {
    const numero = text.match(/^(opci[oó] ?)?([123])$/i);
    if (numero) {
      triarOpcio(numero[2]);
    } else {
      afegirMissatge("Primer has de triar una opció: escriu **1**, **2** o **3**.", "bot");
    }
    return;
  }

  const espera = afegirMissatge("NETHELP està pensant... (pot trigar uns minuts)", "bot");
  botoEnviar.disabled = true;
  botoCanviar.disabled = true;

  try {
    const resposta = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opcio: opcio, historial: historial, missatge: text })
    });
    const dades = await resposta.json();
    if (!resposta.ok) {
      throw new Error(typeof dades.detail === "string" ? dades.detail : "Missatge no vàlid");
    }
    afegirMissatge(dades.resposta, "bot");
    historial.push({ role: "user", content: text });
    historial.push({ role: "assistant", content: dades.resposta });
  } catch (error) {
    afegirMissatge("Error: " + error.message, "bot error");
  }

  espera.remove();
  botoEnviar.disabled = false;
  botoCanviar.disabled = false;
}

// Mostra si l'API de Google i el model estan disponibles.
async function comprovarEstat() {
  try {
    const resposta = await fetch("/api/estat");
    const dades = await resposta.json();
    document.getElementById("estat").textContent = dades.estat;
    document.getElementById("estat").className = dades.estat.startsWith("Connectat") ? "ok" : "avis";
  } catch (error) {
    document.getElementById("estat").textContent = "No es pot connectar amb el servidor de NETHELP.";
  }
}

// --- Esdeveniments ---

formulari.addEventListener("submit", (event) => {
  event.preventDefault();
  enviar();
});

// Enter envia el missatge; Maj+Enter fa un salt de línia.
entrada.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    enviar();
  }
});

// Clic sobre un dels botons d'opció.
missatges.addEventListener("click", (event) => {
  const boto = event.target.closest(".opcio");
  if (boto) triarOpcio(boto.dataset.opcio);
});

botoCanviar.addEventListener("click", () => {
  if (confirm("Vols canviar d'opció? Es perdrà la conversa actual.")) {
    mostrarInici();
  }
});

mostrarInici();
comprovarEstat();
