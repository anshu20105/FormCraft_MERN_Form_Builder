import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import api from '../api/axios.js';
import QuestionInput from '../components/QuestionInput.jsx';

export default function PublicFormPage() {
  const { publicId } = useParams();
  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/public/${publicId}`)
      .then((res) => setForm(res.data))
      .catch((err) =>
        setError(err.response?.data?.message || 'This form is unavailable or not published.')
      )
      .finally(() => setLoading(false));
  }, [publicId]);

  function handleAnswerChange(questionId, value) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Basic client-side required check before hitting the API
    for (const q of form.questions) {
      if (!q.required) continue;
      const val = answers[q.id];
      const empty =
        val === undefined ||
        val === null ||
        val === '' ||
        (Array.isArray(val) && val.length === 0);
      if (empty) {
        setError(`Please answer "${q.label}".`);
        return;
      }
    }

    const payload = form.questions
      .filter((q) => answers[q.id] !== undefined && answers[q.id] !== '')
      .map((q) => ({ questionId: q.id, value: answers[q.id] }));

    setSubmitting(true);
    try {
      const res = await api.post(`/public/${publicId}/responses`, { answers: payload });
      setSubmittedMessage(
        res.data.confirmationMessage || 'Thank you! Your response has been recorded.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit your response. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmitAnother() {
    setAnswers({});
    setSubmittedMessage('');
    setError('');
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-slate-500">Loading form...</p>
      </main>
    );
  }

  if (!form) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">Form unavailable</h1>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
        </div>
      </main>
    );
  }

  const themeColor = form.themeColor || '#4f46e5';

  if (submittedMessage) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2" style={{ backgroundColor: themeColor }} />
          <div className="p-8 text-center">
            <CheckCircle2
              className="mx-auto mb-4 h-12 w-12"
              style={{ color: themeColor }}
            />
            <h1 className="text-2xl font-bold text-slate-900">{form.title}</h1>
            <p className="mt-3 text-sm text-slate-600">{submittedMessage}</p>
            <button
              type="button"
              onClick={handleSubmitAnother}
              className="mt-6 text-sm font-medium hover:underline"
              style={{ color: themeColor }}
            >
              Submit another response
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2.5" style={{ backgroundColor: themeColor }} />
          <div className="p-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{form.title}</h1>
            {form.description && (
              <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{form.description}</p>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {form.questions.map((question) => (
            <QuestionInput
              key={question.id}
              question={question}
              value={answers[question.id]}
              onChange={(val) => handleAnswerChange(question.id, val)}
              themeColor={themeColor}
            />
          ))}

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: themeColor }}
            >
              {submitting ? 'Submitting...' : form.submitText || 'Submit'}
            </button>
            <span className="text-xs text-slate-400">Powered by FormCraft</span>
          </div>
        </form>
      </div>
    </main>
  );
}
