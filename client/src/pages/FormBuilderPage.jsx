import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Globe,
  MessageSquareText,
  Plus,
  Save
} from 'lucide-react';
import api from '../api/axios.js';
import Navbar from '../components/Navbar.jsx';
import QuestionEditor from '../components/QuestionEditor.jsx';

const THEME_SWATCHES = ['#4f46e5', '#0284c7', '#059669', '#d97706', '#e11d48', '#475569'];

export default function FormBuilderPage() {
  const { id } = useParams();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/forms/${id}`)
      .then((res) => setForm(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load form.'))
      .finally(() => setLoading(false));
  }, [id]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleAddQuestion() {
    const newQuestion = {
      id: crypto.randomUUID(),
      type: 'short_text',
      label: '',
      required: false,
      options: []
    };
    setForm((prev) => ({ ...prev, questions: [...prev.questions, newQuestion] }));
  }

  function handleQuestionChange(index, updated) {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === index ? updated : q))
    }));
  }

  function handleMoveQuestion(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= form.questions.length) return;
    setForm((prev) => {
      const next = [...prev.questions];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, questions: next };
    });
  }

  function handleDeleteQuestion(index) {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index)
    }));
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    setSavedNotice(false);
    try {
      const res = await api.put(`/forms/${id}`, {
        title: form.title,
        description: form.description,
        themeColor: form.themeColor,
        submitText: form.submitText,
        confirmationMessage: form.confirmationMessage,
        questions: form.questions
      });
      setForm(res.data);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save changes.');
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish() {
    setError('');
    const nextStatus = form.status === 'published' ? 'draft' : 'published';

    // Save current edits first so published view stays in sync
    if (nextStatus === 'published') {
      const saved = await handleSave();
      if (!saved) return;
    }

    try {
      const res = await api.patch(`/forms/${id}/publish`, { status: nextStatus });
      setForm(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update publish status.');
    }
  }

  async function handleCopyLink() {
    const url = `${window.location.origin}/f/${form.publicId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this public form link:', url);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <p className="p-12 text-center text-sm text-slate-500">Loading form builder...</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-2xl px-4 py-12 text-center">
          <p className="text-sm text-red-600">{error || 'Form not found.'}</p>
          <Link to="/dashboard" className="mt-4 inline-block text-sm font-medium text-indigo-600">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />

      {/* Action toolbar */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Link>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                form.status === 'published'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {form.status === 'published' ? 'Published' : 'Draft'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/forms/${form._id}/responses`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Responses
            </Link>
            <Link
              to={`/forms/${form._id}/analytics`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Analytics
            </Link>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving...' : 'Save'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleTogglePublish}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Globe className="h-3.5 w-3.5" />
              {form.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-3xl space-y-5 px-4 pt-8 sm:px-6">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {form.status === 'published' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <span className="truncate">
              Public link: <strong>/f/{form.publicId}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 shadow-sm hover:bg-emerald-100"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={`/f/${form.publicId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 shadow-sm hover:bg-emerald-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open
              </a>
            </div>
          </div>
        )}

        {/* Form header settings */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2" style={{ backgroundColor: form.themeColor || '#4f46e5' }} />
          <div className="space-y-4 p-6">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Form title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Form title"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xl font-semibold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Explain what this form is for (optional)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Submit button label
                </label>
                <input
                  type="text"
                  value={form.submitText}
                  onChange={(e) => updateField('submitText', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Theme color</label>
                <div className="flex items-center gap-2 pt-1">
                  {THEME_SWATCHES.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => updateField('themeColor', color)}
                      aria-label={`Select color ${color}`}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        form.themeColor === color
                          ? 'scale-110 border-slate-900'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <input
                    type="color"
                    value={form.themeColor || '#4f46e5'}
                    onChange={(e) => updateField('themeColor', e.target.value)}
                    className="h-7 w-7 cursor-pointer rounded border border-slate-200 p-0.5"
                    title="Custom color"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Confirmation message (shown after submission)
              </label>
              <input
                type="text"
                value={form.confirmationMessage}
                onChange={(e) => updateField('confirmationMessage', e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>
        </section>

        {/* Questions list */}
        <section className="space-y-4">
          {form.questions.map((question, index) => (
            <QuestionEditor
              key={question.id}
              question={question}
              index={index}
              total={form.questions.length}
              onChange={(updated) => handleQuestionChange(index, updated)}
              onMoveUp={() => handleMoveQuestion(index, -1)}
              onMoveDown={() => handleMoveQuestion(index, 1)}
              onDelete={() => handleDeleteQuestion(index)}
            />
          ))}

          <button
            type="button"
            onClick={handleAddQuestion}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white px-4 py-4 text-sm font-medium text-slate-600 transition hover:border-indigo-400 hover:text-indigo-600"
          >
            <Plus className="h-4 w-4" />
            Add Question
          </button>
        </section>
      </main>
    </div>
  );
}
