import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Download,
  Eye,
  FileEdit,
  Trash2,
  X
} from 'lucide-react';
import api from '../api/axios.js';
import Navbar from '../components/Navbar.jsx';

function formatValue(value) {
  if (value === undefined || value === null || value === '') return '—';
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—';
  return String(value);
}

export default function ResponsesPage() {
  const { id } = useParams();
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchResponses(page);
  }, [id, page]);

  async function fetchResponses(currentPage) {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/forms/${id}/responses?page=${currentPage}&limit=25`);
      setForm(res.data.form);
      setResponses(res.data.responses);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load responses.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(responseId) {
    if (!window.confirm('Delete this response permanently?')) return;
    setError('');
    try {
      await api.delete(`/forms/${id}/responses/${responseId}`);
      if (selected?._id === responseId) setSelected(null);
      setResponses((prev) => prev.filter((r) => r._id !== responseId));
      setTotal((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete response.');
    }
  }

  async function handleExportCsv() {
    setExporting(true);
    setError('');
    try {
      // Use Axios so the Authorization Bearer header is included
      const res = await api.get(`/forms/${id}/export`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      const disposition = res.headers['content-disposition'];
      const match = disposition?.match(/filename="([^"]+)"/);
      link.download = match ? match[1] : 'responses.csv';

      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  }

  function getAnswerValue(response, questionId) {
    const answer = response.answers.find((a) => a.questionId === questionId);
    return answer ? formatValue(answer.value) : '—';
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Link>
            {form && <span className="text-sm font-semibold text-slate-900">{form.title}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/forms/${id}/edit`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileEdit className="h-3.5 w-3.5" />
              Edit Form
            </Link>
            <Link
              to={`/forms/${id}/analytics`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Analytics
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting || total === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Responses{' '}
            <span className="text-base font-normal text-slate-500">({total})</span>
          </h1>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading responses...
          </div>
        ) : responses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-base font-semibold text-slate-900">No responses yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Publish your form and share its link to start collecting submissions.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="whitespace-nowrap px-3 py-3">Submitted</th>
                      {form?.questions.map((q) => (
                        <th key={q.id} className="max-w-[180px] truncate px-3 py-3">
                          {q.label}
                        </th>
                      ))}
                      <th className="whitespace-nowrap px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {responses.map((response) => (
                      <tr key={response._id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">
                          {new Date(response.submittedAt).toLocaleString()}
                        </td>
                        {form?.questions.map((q) => (
                          <td
                            key={q.id}
                            className="max-w-[180px] truncate px-3 py-3 text-slate-700"
                          >
                            {getAnswerValue(response, q.id)}
                          </td>
                        ))}
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelected(response)}
                              title="View full response"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(response._id)}
                              title="Delete response"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
                <span>
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Response detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Response details</h2>
                <p className="text-xs text-slate-500">
                  Submitted {new Date(selected.submittedAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="space-y-4">
              {form?.questions.map((q) => (
                <div key={q.id}>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    {q.label}
                  </dt>
                  <dd className="mt-1 whitespace-pre-line text-sm text-slate-800">
                    {getAnswerValue(selected, q.id)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
