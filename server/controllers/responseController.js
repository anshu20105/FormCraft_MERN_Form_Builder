import Response from '../models/Response.js';
import { findOwnedForm } from './formController.js';
import { buildCsv, slugifyFilename } from '../utils/csvExport.js';

const CHOICE_TYPES = new Set(['multiple_choice', 'checkbox', 'dropdown']);

export async function getResponses(req, res, next) {
  try {
    const { form, status, message } = await findOwnedForm(req.params.formId, req.user._id);
    if (!form) {
      return res.status(status).json({ message });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const [responses, total] = await Promise.all([
      Response.find({ form: form._id })
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Response.countDocuments({ form: form._id })
    ]);

    res.json({
      form,
      responses,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteResponse(req, res, next) {
  try {
    const { form, status, message } = await findOwnedForm(req.params.formId, req.user._id);
    if (!form) {
      return res.status(status).json({ message });
    }

    const deleted = await Response.findOneAndDelete({
      _id: req.params.responseId,
      form: form._id
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Response not found.' });
    }

    res.json({ message: 'Response deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportResponsesCsv(req, res, next) {
  try {
    const { form, status, message } = await findOwnedForm(req.params.formId, req.user._id);
    if (!form) {
      return res.status(status).json({ message });
    }

    const responses = await Response.find({ form: form._id }).sort({ submittedAt: -1 }).lean();
    const csv = buildCsv(form, responses);
    const filename = slugifyFilename(form.title);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function getAnalytics(req, res, next) {
  try {
    const { form, status, message } = await findOwnedForm(req.params.formId, req.user._id);
    if (!form) {
      return res.status(status).json({ message });
    }

    const responses = await Response.find({ form: form._id }).sort({ submittedAt: -1 }).lean();
    const totalResponses = responses.length;

    // Group submission counts by YYYY-MM-DD
    const timelineMap = new Map();
    for (const r of responses) {
      const date = new Date(r.submittedAt).toISOString().slice(0, 10);
      timelineMap.set(date, (timelineMap.get(date) || 0) + 1);
    }
    const timeline = [...timelineMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    // Build per-question summaries
    const questions = form.questions.map((q) => {
      const values = responses
        .map((r) => r.answers.find((a) => a.questionId === q.id)?.value)
        .filter(
          (v) =>
            v !== undefined &&
            v !== null &&
            v !== '' &&
            !(Array.isArray(v) && v.length === 0)
        );

      const answeredCount = values.length;

      if (CHOICE_TYPES.has(q.type)) {
        const optionCounts = new Map(q.options.map((opt) => [opt, 0]));
        for (const val of values) {
          const selected = Array.isArray(val) ? val : [val];
          for (const opt of selected) {
            optionCounts.set(opt, (optionCounts.get(opt) || 0) + 1);
          }
        }
        const breakdown = [...optionCounts.entries()].map(([option, count]) => ({
          option,
          count,
          percentage: answeredCount > 0 ? Math.round((count / answeredCount) * 100) : 0
        }));

        return { questionId: q.id, label: q.label, type: q.type, answeredCount, breakdown };
      }

      if (q.type === 'rating') {
        const ratingCounts = [1, 2, 3, 4, 5].map((rating) => ({ rating, count: 0 }));
        let sum = 0;
        let validCount = 0;
        for (const val of values) {
          const num = Number(val);
          if (Number.isInteger(num) && num >= 1 && num <= 5) {
            ratingCounts[num - 1].count += 1;
            sum += num;
            validCount += 1;
          }
        }
        const average = validCount > 0 ? Math.round((sum / validCount) * 10) / 10 : 0;

        return {
          questionId: q.id,
          label: q.label,
          type: q.type,
          answeredCount: validCount,
          average,
          breakdown: ratingCounts
        };
      }

      // short_text / long_text: return the 10 most recent answers
      const recentAnswers = values.slice(0, 10).map((v) => String(v));
      return { questionId: q.id, label: q.label, type: q.type, answeredCount, recentAnswers };
    });

    res.json({
      form: {
        _id: form._id,
        title: form.title,
        status: form.status,
        publicId: form.publicId,
        themeColor: form.themeColor
      },
      totalResponses,
      timeline,
      questions
    });
  } catch (err) {
    next(err);
  }
}
