const CHOICE_TYPES = new Set(['multiple_choice', 'dropdown']);
const TEXT_TYPES = new Set(['short_text', 'long_text']);

/**
 * Validates and normalizes submitted answers against a form's questions.
 * Returns { valid, errors, sanitizedAnswers }.
 */
export function validateAnswers(questions, rawAnswers) {
  if (!Array.isArray(rawAnswers)) {
    return {
      valid: false,
      errors: ['Answers must be an array.'],
      sanitizedAnswers: []
    };
  }

  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const answerMap = new Map();
  const errors = [];

  for (const item of rawAnswers) {
    if (!item || typeof item.questionId !== 'string') {
      errors.push('Each answer must include a valid questionId.');
      continue;
    }

    if (!questionMap.has(item.questionId)) {
      errors.push(`Unknown question ID: ${item.questionId}`);
      continue;
    }

    if (answerMap.has(item.questionId)) {
      errors.push(`Duplicate answer for question ID: ${item.questionId}`);
      continue;
    }

    answerMap.set(item.questionId, item.value);
  }

  const sanitizedAnswers = [];

  for (const question of questions) {
    const rawValue = answerMap.get(question.id);
    const label = question.label || 'Untitled question';

    if (TEXT_TYPES.has(question.type)) {
      const value = typeof rawValue === 'string' ? rawValue.trim() : '';
      if (!value) {
        if (question.required) errors.push(`"${label}" is required.`);
        continue;
      }
      sanitizedAnswers.push({ questionId: question.id, value });
      continue;
    }

    if (CHOICE_TYPES.has(question.type)) {
      const value = typeof rawValue === 'string' ? rawValue.trim() : '';
      if (!value) {
        if (question.required) errors.push(`"${label}" is required.`);
        continue;
      }
      if (!question.options.includes(value)) {
        errors.push(`Invalid option selected for "${label}".`);
        continue;
      }
      sanitizedAnswers.push({ questionId: question.id, value });
      continue;
    }

    if (question.type === 'checkbox') {
      if (rawValue === undefined || rawValue === null) {
        if (question.required) errors.push(`"${label}" is required.`);
        continue;
      }
      if (!Array.isArray(rawValue)) {
        errors.push(`"${label}" must be a list of selected options.`);
        continue;
      }
      const uniqueSelected = [...new Set(rawValue.filter((v) => typeof v === 'string'))];
      if (uniqueSelected.length === 0) {
        if (question.required) errors.push(`"${label}" is required.`);
        continue;
      }
      const invalid = uniqueSelected.find((opt) => !question.options.includes(opt));
      if (invalid) {
        errors.push(`Invalid option selected for "${label}".`);
        continue;
      }
      sanitizedAnswers.push({ questionId: question.id, value: uniqueSelected });
      continue;
    }

    if (question.type === 'rating') {
      if (rawValue === undefined || rawValue === null || rawValue === '') {
        if (question.required) errors.push(`"${label}" is required.`);
        continue;
      }
      const num = Number(rawValue);
      if (!Number.isInteger(num) || num < 1 || num > 5) {
        errors.push(`"${label}" must be a rating from 1 to 5.`);
        continue;
      }
      sanitizedAnswers.push({ questionId: question.id, value: num });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitizedAnswers
  };
}
