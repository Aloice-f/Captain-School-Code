const JUDGE0 = 'https://ce.judge0.com';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const token = String(req.query.token || '');
      if (!token) return res.status(400).json({ error: 'A submission token is required.' });
      const upstream = await fetch(`${JUDGE0}/submissions/${encodeURIComponent(token)}?base64_encoded=false&fields=stdout,stderr,compile_output,message,status`);
      const body = await upstream.json();
      return res.status(upstream.status).json(body);
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
    const { language_id, source_code, stdin = '', cpu_time_limit = 2, wall_time_limit = 5, memory_limit = 128000 } = req.body || {};
    if (!Number.isInteger(language_id) || typeof source_code !== 'string' || !source_code.trim()) {
      return res.status(400).json({ error: 'Provide a valid language_id and non-empty source_code.' });
    }
    if (source_code.length > 50000 || String(stdin).length > 10000) {
      return res.status(413).json({ error: 'Code or input is too large.' });
    }
    const upstream = await fetch(`${JUDGE0}/submissions?base64_encoded=false&wait=false`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language_id, source_code, stdin, cpu_time_limit, wall_time_limit, memory_limit })
    });
    const body = await upstream.json();
    return res.status(upstream.status).json(body);
  } catch (error) {
    return res.status(502).json({ error: 'The code runner service could not be reached. Please try again.' });
  }
};
