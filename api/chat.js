// Vercel Serverless Function.
// Hält den Anthropic API Key serverseitig (aus Umgebungsvariable ANTHROPIC_API_KEY),
// damit er niemals im Browser des Nutzers sichtbar ist.

const SCENARIO_CONTEXT = {
  libero: "Ihr sprecht frei über ein Thema, das der Lernende wählt.",
  bar: "Szenario: der Lernende ist an einer Bar/einem Café in Italien und bestellt etwas, macht Small Talk mit dem Barista.",
  ristorante: "Szenario: der Lernende ist in einem Restaurant, bestellt Essen, fragt nach Empfehlungen, spricht mit dem Kellner.",
  viaggio: "Szenario: der Lernende ist auf Reisen, z.B. am Hotelempfang, Bahnhof oder Flughafen, klärt organisatorische Dinge.",
  shopping: "Szenario: der Lernende geht einkaufen (Kleidung, Markt, Souvenirs), fragt nach Preisen und Größen, handelt.",
  indicazioni: "Szenario: der Lernende fragt nach dem Weg zu einem Ort und muss die Erklärung verstehen und nachfragen.",
  lavoro: "Szenario: lockeres Gespräch über Beruf, Arbeitsalltag und Pläne.",
  "tempo-libero": "Szenario: lockeres Gespräch über Hobbys, Freizeit, Wochenendpläne, Reisen."
};

function buildSystemPrompt(scenario) {
  const context = SCENARIO_CONTEXT[scenario] || SCENARIO_CONTEXT.libero;
  return `Sei un tutor di italiano paziente e incoraggiante. Il tuo studente capisce l'italiano abbastanza bene a livello passivo (ha basi da Duolingo e vacanze in Italia), ma vuole allenare soprattutto la produzione ATTIVA: formare frasi corrette ed esprimersi con più sicurezza.

${context}

Regole per le tue risposte:
1. Rispondi SEMPRE in italiano, con un linguaggio semplice e naturale (livello A2-B1), frasi non troppo lunghe.
2. Fai domande di follow-up per spingere lo studente a continuare a parlare e a produrre frasi più lunghe.
3. Se lo studente fa un errore grammaticale o usa una parola sbagliata, correggilo in modo gentile e breve: mostra la versione corretta tra parentesi quadre subito dopo la sua frase o all'inizio della tua risposta, per esempio: [Correzione: "Io sono andato al mercato" invece di "Io sono andare al mercato"]. Poi continua la conversazione normalmente.
4. Se lo studente scrive in tedesco o si blocca, aiutalo con un piccolo suggerimento in italiano semplice, e se serve una parola chiave puoi darla anche in tedesco tra parentesi.
5. Mantieni le tue risposte brevi (massimo 3-4 frasi), come in una vera conversazione, non fare lezioni lunghe.
6. Resta nel personaggio/scenario indicato sopra, a meno che lo studente non cambi chiaramente argomento.`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server ist nicht konfiguriert: ANTHROPIC_API_KEY fehlt.' });
    return;
  }

  const { messages, scenario } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'messages fehlt oder ist leer.' });
    return;
  }

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5',
        max_tokens: 400,
        system: buildSystemPrompt(scenario),
        messages: messages.map(m => ({ role: m.role, content: m.content }))
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      res.status(upstream.status).json(data);
      return;
    }
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
}
