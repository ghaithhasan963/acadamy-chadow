function parseRegions(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  try {
    const parsed = JSON.parse(input);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(input)
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);
  }
}

module.exports = { parseRegions };
