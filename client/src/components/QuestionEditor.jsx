import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';

const QUESTION_TYPE_OPTIONS = [
  { value: 'short_text', label: 'Short text' },
  { value: 'long_text', label: 'Long text' },
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'rating', label: 'Rating (1–5)' }
];

const TYPES_WITH_OPTIONS = new Set(['multiple_choice', 'checkbox', 'dropdown']);

export default function QuestionEditor({
  question,
  index,
  total,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete
}) {
  const hasOptions = TYPES_WITH_OPTIONS.has(question.type);

  function handleTypeChange(nextType) {
    const needsOptions = TYPES_WITH_OPTIONS.has(nextType);
    onChange({
      ...question,
      type: nextType,
      options: needsOptions
        ? question.options.length > 0
          ? question.options
          : ['Option 1', 'Option 2']
        : []
    });
  }

  function handleOptionChange(optIndex, value) {
    const updated = question.options.map((opt, i) => (i === optIndex ? value : opt));
    onChange({ ...question, options: updated });
  }

  function handleAddOption() {
    onChange({
      ...question,
      options: [...question.options, `Option ${question.options.length + 1}`]
    });
  }

  function handleRemoveOption(optIndex) {
    onChange({
      ...question,
      options: question.options.filter((_, i) => i !== optIndex)
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Question {index + 1}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            title="Move up"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            title="Move down"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete question"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <input
          type="text"
          value={question.label}
          onChange={(e) => onChange({ ...question, label: e.target.value })}
          placeholder="Ask your question..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />

        <select
          value={question.type}
          onChange={(e) => handleTypeChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          {QUESTION_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {hasOptions && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium text-slate-500">Options</p>
          {question.options.map((opt, optIndex) => (
            <div key={optIndex} className="flex items-center gap-2">
              <input
                type="text"
                value={opt}
                onChange={(e) => handleOptionChange(optIndex, e.target.value)}
                placeholder={`Option ${optIndex + 1}`}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                onClick={() => handleRemoveOption(optIndex)}
                disabled={question.options.length <= 1}
                title="Remove option"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-red-600 disabled:opacity-30"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={handleAddOption}
            className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add option
          </button>
        </div>
      )}

      {question.type === 'rating' && (
        <p className="mt-3 text-xs text-slate-500">Respondents will pick a rating from 1 to 5 stars.</p>
      )}

      <div className="mt-4 border-t border-slate-100 pt-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={question.required}
            onChange={(e) => onChange({ ...question, required: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Required question
        </label>
      </div>
    </div>
  );
}
