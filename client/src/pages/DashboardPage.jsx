import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Check,
  Copy,
  FileEdit,
  Globe,
  MessageSquareText,
  Plus,
  Trash2
} from 'lucide-react';
import api from '../api/axios.js';
import Navbar from '../components/Navbar.jsx';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchForms();
  }, []);

  async function fetchForms() {
    setError('');
    try {
      const res = await api.get('/forms');
      setForms(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your forms.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateForm() {
    setCreating(true);
    setError('');
    try {
      const res = await api.post('/forms', {
        title: 'Untitled Form',
        description: '',
        questions: [
          {
            id: crypto.randomUUID(),
            type: 'rating',
            label: 'How satisfied are you overall?',
            required: true,
            options: []
          }
        ]
      });
      navigate(`/forms/${res.data._id}/edit`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create form.');
      setCreating(false);
    }
  }

  async function handleTogglePublish(form) {
    setError('');
    const nextStatus = form.status === 'published' ? 'draft' : 'published';
    try {
      const res = await api.patch(`/forms/${form._id}/publish`, { status: nextStatus });
      setForms((prev) =>
        prev.map((f) => (f._id === form._id ? { ...f, status: res.data.status } : f))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update form status.');
    }
  }

  async function handleDelete(form) {
    if (!window.confirm(`Delete "${form.title}" and all of its responses?`)) return;
    setError('');
    try {
      await api.delete(`/forms/${form._id}`);
      setForms((prev) => prev.filter((f) => f._id !== form._id));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete form.');
    }
  }

  async function handleCopyLink(form) {
    const url = `${window.location.origin}/f/${form.publicId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(form._id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt('Copy this public form link:', url);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your Forms</h1>
            <p className="mt-1 text-sm text-slate-500">
              Collect structured feedback, review responses, and view instant analytics.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateForm}
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {creating ? 'Creating...' : 'New Form'}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading forms...
          </div>
        ) : forms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No forms yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Create your first form to start gathering feedback without spreadsheets.
            </p>
            <button
              type="button"
              onClick={handleCreateForm}
              disabled={creating}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Create Form
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {forms.map((form) => (
              <div
                key={form._id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div
                  className="h-1.5 rounded-t-xl"
                  style={{ backgroundColor: form.themeColor || '#4f46e5' }}
                />

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="line-clamp-1 text-base font-semibold text-slate-900">
                      {form.title}
                    </h2>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        form.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {form.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                    {form.description || 'No description'}
                  </p>

                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                    <span>{form.questions.length} questions</span>
                    <span>{form.responseCount} responses</span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <Link
                      to={`/forms/${form._id}/edit`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <FileEdit className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <Link
                      to={`/forms/${form._id}/responses`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Responses
                    </Link>
                    <Link
                      to={`/forms/${form._id}/analytics`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Analytics
                    </Link>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(form)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        {form.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      {form.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => handleCopyLink(form)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                        >
                          {copiedId === form._id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy link
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(form)}
                      title="Delete form"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
