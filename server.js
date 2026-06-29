const express = require('express');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/rewrite', async (req, res) => {
  const { text, tone, language } = req.body;

  const toneDesc = {
    clear: 'clear and direct, removing all fluff',
    formal: 'formal and professional',
    confident: 'confident and assertive',
    warm: 'warm, approachable, and friendly',
    concise: 'as concise as possible while keeping the full meaning',
  }[tone] || 'clear and direct';

  const prompt = `You are an expert writing coach. Rewrite the user's rough text into 3 distinct polished versions.

Tone goal: ${toneDesc}
Output language: ${language} — respond entirely in ${language}
Each version preserves the core meaning with a different angle or rhythm.

Respond ONLY with valid JSON (no markdown):
{"v1":"...","v2":"...","v3":"..."}

Text: ${text}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();
    const raw = data.content.map(b => b.text || '').join('');
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Articulate running on port ${PORT}`));
