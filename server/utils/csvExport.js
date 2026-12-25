const FORMULA_PREFIXES = ['=', '+', '-', '@', '\t', '\r'];

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes spreadsheet formula injection.
 */
function escapeCsvCell(rawValue) {
  let text = '';
  if (Array.isArray(rawValue)) {
    text = rawValue.join('; ');
  } else if (rawValue !== null && rawValue !== undefined) {
    text = String(rawValue);
  }

  // Prevent Excel/Sheets from treating user input as a formula
  if (text.length > 0 && FORMULA_PREFIXES.includes(text[0])) {
    text = `'${text}`;
  }

  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsv(form, responses) {
  const headers = ['Submitted At', ...form.questions.map((q) => q.label)];
  const rows = [headers.map(escapeCsvCell).join(',')];

  for (const response of responses) {
    const answerMap = new Map(response.answers.map((a) => [a.questionId, a.value]));
    const submittedAt = new Date(response.submittedAt).toISOString();
    const cells = [
      submittedAt,
      ...form.questions.map((q) => answerMap.get(q.id) ?? '')
    ];
    rows.push(cells.map(escapeCsvCell).join(','));
  }

  // UTF-8 BOM helps spreadsheet apps preserve special characters
  return `\uFEFF${rows.join('\r\n')}`;
}

export function slugifyFilename(title) {
  const slug = String(title || 'form')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'form'}-responses.csv`;
}
