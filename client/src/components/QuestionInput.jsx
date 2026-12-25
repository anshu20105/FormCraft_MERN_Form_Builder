import { Star } from 'lucide-react';

export default function QuestionInput({ question, value, onChange, themeColor = '#4f46e5' }) {
  function handleCheckboxToggle(option) {
    const current = Array.isArray(value) ? value : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    onChange(next);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <label className="mb-3 block text-base font-medium text-slate-900">
        {question.label}
        {question.required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {question.type === 'short_text' && (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Your answer"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      )}

      {question.type === 'long_text' && (
        <textarea
          rows={4}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write your response..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      )}

      {question.type === 'multiple_choice' && (
        <div className="space-y-2.5">
          {question.options.map((opt) => (
            <label
              key={opt}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
            >
              <input
                type="radio"
                name={question.id}
                checked={value === opt}
                onChange={() => onChange(opt)}
                style={{ accentColor: themeColor }}
                className="h-4 w-4"
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      )}

      {question.type === 'checkbox' && (
        <div className="space-y-2.5">
          {question.options.map((opt) => {
            const checked = Array.isArray(value) && value.includes(opt);
            return (
              <label
                key={opt}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleCheckboxToggle(opt)}
                  style={{ accentColor: themeColor }}
                  className="h-4 w-4 rounded"
                />
                <span>{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {question.type === 'dropdown' && (
        <select
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          <option value="">Select an option...</option>
          {question.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {question.type === 'rating' && (
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = Number(value) >= star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                aria-label={`Rate ${star} out of 5`}
                className="rounded-lg p-1.5 transition hover:scale-110"
              >
                <Star
                  className="h-8 w-8 transition"
                  style={{
                    color: active ? themeColor : '#cbd5e1',
                    fill: active ? themeColor : 'transparent'
                  }}
                />
              </button>
            );
          })}
          {value ? (
            <span className="ml-2 text-sm font-medium text-slate-600">{value} / 5</span>
          ) : null}
        </div>
      )}
    </div>
  );
}
