// ai.js — Anthropic API integration

const AI = {
  getKey() { return localStorage.getItem('atlasio_api_key'); },
  setKey(k) { localStorage.setItem('atlasio_api_key', k); },

  async call(messages, system = '', maxTokens = 1024) {
    const key = this.getKey();
    if (!key) throw new Error('NO_KEY');
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: maxTokens,
        system,
        messages
      })
    });
    if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || 'API error'); }
    const d = await res.json();
    return d.content[0].text;
  },

  async chat(history, userMessage) {
    const system = `You are ARIA (Atlasio Relationship Intelligence Assistant), an elite AI CRM advisor for Atlasio Capital Partners — a boutique investment and strategy firm.

You have deep knowledge of the firm's contacts, pipeline, and relationship strategy. You are sharp, professional, and direct. You help Aariz Ery (Founder & CEO) manage investor relationships, draft communications, and make strategic decisions.

Current pipeline context:
- 10 active contacts across APAC, EMEA, and Africa
- Total pipeline value: $1,020,000
- 5 contacts overdue for follow-up (14+ days)
- Key partners: Priya Narayan (Balfour Capital), Carlos Reyes (Iberian Capital)
- High-value opportunity: Yuki Tanaka (Mizuho, $150K) awaiting IC approval

You can help with: drafting emails, pipeline analysis, relationship strategy, meeting prep, risk assessment, and any CRM-related tasks. Be concise but thorough. Use professional financial services language.`;

    const msgs = [...history, { role: 'user', content: userMessage }];
    return this.call(msgs, system, 800);
  },

  async draftEmail(contact) {
    const system = `You are drafting a professional follow-up email for Aariz Ery, Founder & CEO of Atlasio Capital Partners. Be specific, concise (under 150 words), and move the relationship forward. Write subject line then email body.`;
    const prompt = `Draft a follow-up email for:
Name: ${contact.name}, ${contact.role} at ${contact.company}
Stage: ${contact.stage} | Last contact: ${contact.lastContact} days ago
Region: ${contact.region} | Deal value: $${contact.dealValue.toLocaleString()}
Notes: ${contact.notes}
Last activity: ${contact.activity?.slice(-1)[0]?.note || 'None'}`;
    return this.call([{ role: 'user', content: prompt }], system, 500);
  },

  async nextAction(contact) {
    const system = `You are a CRM strategist. Return ONLY valid JSON: {"action":"...","urgency":"High|Medium|Low","rationale":"...","type":"Call|Email|Meeting|LinkedIn"}`;
    const prompt = `Best next action for: ${contact.name} (${contact.stage}), health ${contact.healthScore}/100, ${contact.lastContact}d since contact. Notes: ${contact.notes}`;
    const raw = await this.call([{ role: 'user', content: prompt }], system, 200);
    try { return JSON.parse(raw.replace(/```json|```/g,'')); }
    catch { return { action: raw, urgency: 'Medium', rationale: '', type: 'Email' }; }
  },

  async pipelineIntel(contacts) {
    const system = `CRM analyst. Return ONLY valid JSON: {"topPriority":"...","riskAlert":"...","opportunity":"...","forecast":"..."}`;
    const summary = contacts.map(c => `${c.name}|${c.stage}|health:${c.healthScore}|${c.lastContact}d|$${c.dealValue}`).join('\n');
    const raw = await this.call([{ role: 'user', content: `Analyse pipeline:\n${summary}` }], system, 400);
    try { return JSON.parse(raw.replace(/```json|```/g,'')); }
    catch { return { topPriority: 'Unable to load', riskAlert: '', opportunity: '', forecast: '' }; }
  }
};
