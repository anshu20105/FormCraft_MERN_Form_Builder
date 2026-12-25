import crypto from 'crypto';
import Form, { QUESTION_TYPES } from '../models/Form.js';
import Response from '../models/Response.js';

const TYPES_WITH_OPTIONS = new Set(['multiple_choice', 'checkbox', 'dropdown']);

/**
 * Loads a form and ensures the requesting user owns it.
 * Returns { form } on success or { status, message } on failure.
 */
export async function findOwnedForm(formId, userId) {
  const form = await Form.findById(formId);
  if (!form) {
    return { status: 404, message: 'Form not found.' };
  }
  if (!form.owner.equals(userId)) {
    return { status: 403, message: 'You do not have access to this form.' };
  }
  return { form };
}

function normalizeQuestions(rawQuestions) {
  if (!Array.isArray(rawQuestions)) {
    return { error: 'Questions must be an array.' };
  }

  const seenIds = new Set();
  const questions = [];

  for (const item of rawQuestions) {
    const type = item?.type;
    if (!QUESTION_TYPES.includes(type)) {
      return { error: `Invalid question type: ${type}` };
    }

    const label = typeof item.label === 'string' ? item.label.trim() : '';
    if (!label) {
      return { error: 'Every question must have a label.' };
    }

    // Preserve existing stable IDs so saved responses stay linked
    let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : crypto.randomUUID();
    if (seenIds.has(id)) {
      id = crypto.randomUUID();
    }
    seenIds.add(id);

    let options = [];
    if (TYPES_WITH_OPTIONS.has(type)) {
      options = Array.isArray(item.options)
        ? [...new Set(item.options.map((o) => String(o).trim()).filter(Boolean))]
        : [];
      if (options.length === 0) {
        return { error: `Question "${label}" needs at least one option.` };
      }
    }

    questions.push({
      id,
      type,
      label,
      required: Boolean(item.required),
      options
    });
  }

  return { questions };
}

export async function getForms(req, res, next) {
  try {
    const forms = await Form.find({ owner: req.user._id }).sort({ updatedAt: -1 }).lean();

    const formIds = forms.map((f) => f._id);
    const counts = await Response.aggregate([
      { $match: { form: { $in: formIds } } },
      { $group: { _id: '$form', count: { $sum: 1 } } }
    ]);

    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
    const result = forms.map((form) => ({
      ...form,
      responseCount: countMap.get(form._id.toString()) || 0
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createForm(req, res, next) {
  try {
    const {
      title = 'Untitled Form',
      description = '',
      questions = [],
      themeColor = '#4f46e5',
      submitText = 'Submit',
      confirmationMessage = 'Thank you! Your response has been recorded.'
    } = req.body;

    const { questions: normalized, error } = normalizeQuestions(questions);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const publicId = crypto.randomBytes(6).toString('base64url');
    const form = await Form.create({
      owner: req.user._id,
      title: String(title).trim() || 'Untitled Form',
      description: String(description).trim(),
      questions: normalized,
      themeColor,
      submitText: String(submitText).trim() || 'Submit',
      confirmationMessage:
        String(confirmationMessage).trim() || 'Thank you! Your response has been recorded.',
      status: 'draft',
      publicId
    });

    res.status(201).json(form);
  } catch (err) {
    next(err);
  }
}

export async function getFormById(req, res, next) {
  try {
    const { form, status, message } = await findOwnedForm(req.params.id, req.user._id);
    if (!form) {
      return res.status(status).json({ message });
    }
    res.json(form);
  } catch (err) {
    next(err);
  }
}

export async function updateForm(req, res, next) {
  try {
    const { form, status, message } = await findOwnedForm(req.params.id, req.user._id);
    if (!form) {
      return res.status(status).json({ message });
    }

    const { title, description, questions, themeColor, submitText, confirmationMessage } = req.body;

    if (title !== undefined) {
      const trimmed = String(title).trim();
      if (!trimmed) {
        return res.status(400).json({ message: 'Form title cannot be empty.' });
      }
      form.title = trimmed;
    }

    if (description !== undefined) form.description = String(description).trim();
    if (themeColor !== undefined) form.themeColor = String(themeColor);
    if (submitText !== undefined) form.submitText = String(submitText).trim() || 'Submit';
    if (confirmationMessage !== undefined) {
      form.confirmationMessage =
        String(confirmationMessage).trim() || 'Thank you! Your response has been recorded.';
    }

    if (questions !== undefined) {
      const { questions: normalized, error } = normalizeQuestions(questions);
      if (error) {
        return res.status(400).json({ message: error });
      }
      form.questions = normalized;
    }

    await form.save();
    res.json(form);
  } catch (err) {
    next(err);
  }
}

export async function updateFormStatus(req, res, next) {
  try {
    const { form, status: errStatus, message } = await findOwnedForm(req.params.id, req.user._id);
    if (!form) {
      return res.status(errStatus).json({ message });
    }

    const nextStatus = req.body.status;
    if (!['draft', 'published'].includes(nextStatus)) {
      return res.status(400).json({ message: 'Status must be "draft" or "published".' });
    }

    if (nextStatus === 'published' && form.questions.length === 0) {
      return res.status(400).json({ message: 'Add at least one question before publishing.' });
    }

    form.status = nextStatus;
    await form.save();
    res.json(form);
  } catch (err) {
    next(err);
  }
}

export async function deleteForm(req, res, next) {
  try {
    const { form, status, message } = await findOwnedForm(req.params.id, req.user._id);
    if (!form) {
      return res.status(status).json({ message });
    }

    await Response.deleteMany({ form: form._id });
    await form.deleteOne();
    res.json({ message: 'Form deleted' });
  } catch (err) {
    next(err);
  }
}
