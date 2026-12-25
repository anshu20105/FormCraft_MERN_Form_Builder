import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileEdit, MessageSquareText, Star } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api from '../api/axios.js';
import Navbar from '../components/Navbar.jsx';

export default function AnalyticsPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/forms/${id}/analytics`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load analytics.'))
      .finally(() => setLoading(false));
  }, [id]);

  const accent = data?.form?.themeColor || '#4f46e5';

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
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
            {data?.form && (
              <span className="text-sm font-semibold text-slate-900">{data.form.title}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/forms/${id}/edit`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileEdit className="h-3.5 w-3.5" />
              Edit Form
            </Link>
            <Link
              to={`/forms/${id}/responses`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Responses
            </Link>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">Analytics</h1>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading analytics...
          </div>
        ) : !data ? null : (
          <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Total Responses
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{data.totalResponses}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Questions
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{data.questions.length}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Active Days
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{data.timeline.length}</p>
              </div>
            </div>

            {data.totalResponses === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <h2 className="text-base font-semibold text-slate-900">Waiting for responses</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Charts and question summaries will appear once people submit this form.
                </p>
              </div>
            ) : (
              <>
                {/* Responses over time */}
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="mb-4 text-base font-semibold text-slate-900">
                    Submissions Over Time
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.timeline}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#64748b" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="count"
                          name="Responses"
                          stroke={accent}
                          strokeWidth={2.5}
                          dot={{ r: 4, fill: accent }}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Per-question breakdowns */}
                <section className="grid gap-5 lg:grid-cols-2">
                  {data.questions.map((q) => (
                    <div
                      key={q.questionId}
                      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <h3 className="text-base font-semibold text-slate-900">{q.label}</h3>
                      <p className="mb-4 mt-0.5 text-xs text-slate-500">
                        {q.answeredCount} response{q.answeredCount === 1 ? '' : 's'}
                      </p>

                      {['multiple_choice', 'checkbox', 'dropdown'].includes(q.type) && (
                        <div className="space-y-4">
                          <div className="h-52 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={q.breakdown}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="option" tick={{ fontSize: 11 }} stroke="#64748b" />
                                <YAxis
                                  allowDecimals={false}
                                  tick={{ fontSize: 11 }}
                                  stroke="#64748b"
                                />
                                <Tooltip />
                                <Bar
                                  dataKey="count"
                                  name="Selections"
                                  fill={accent}
                                  radius={[4, 4, 0, 0]}
                                  isAnimationActive={false}
                                />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>

                          <div className="space-y-2">
                            {q.breakdown.map((item) => (
                              <div key={item.option} className="text-xs">
                                <div className="mb-1 flex justify-between text-slate-700">
                                  <span>{item.option}</span>
                                  <span className="font-medium">
                                    {item.count} ({item.percentage}%)
                                  </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${item.percentage}%`,
                                      backgroundColor: accent
                                    }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {q.type === 'rating' && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <Star
                              className="h-6 w-6"
                              style={{ color: accent, fill: accent }}
                            />
                            <span className="text-2xl font-bold text-slate-900">
                              {q.average}
                            </span>
                            <span className="text-sm text-slate-500">/ 5 average</span>
                          </div>

                          <div className="h-48 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={q.breakdown}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="rating" tick={{ fontSize: 12 }} stroke="#64748b" />
                                <YAxis
                                  allowDecimals={false}
                                  tick={{ fontSize: 12 }}
                                  stroke="#64748b"
                                />
                                <Tooltip />
                                <Bar
                                  dataKey="count"
                                  name="Responses"
                                  fill={accent}
                                  radius={[4, 4, 0, 0]}
                                  isAnimationActive={false}
                                />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      )}

                      {['short_text', 'long_text'].includes(q.type) && (
                        <div className="space-y-2">
                          {q.recentAnswers.length === 0 ? (
                            <p className="text-sm text-slate-400">No text responses yet.</p>
                          ) : (
                            q.recentAnswers.map((answer, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700"
                              >
                                {answer}
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </section>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
