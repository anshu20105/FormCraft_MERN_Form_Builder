import Form from '../models/Form.js';
import Response from '../models/Response.js';
import { validateAnswers } from '../utils/validateAnswers.js';

export async function getPublicForm(req, res, next) {
  try {
    const form = await Form.findOne({
      publicId: req.params.publicId,
      status: 'published'
    }).select('publicId title description questions themeColor submitText confirmationMessage');

    if (!form) {
      return res.status(404).json({ message: 'Form not found or no longer accepting responses.' });
    }

    res.json(form);
  } catch (err) {
    next(err);
  }
}

export async function submitResponse(req, res, next) {
  try {
    const form = await Form.findOne({
      publicId: req.params.publicId,
      status: 'published'
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found or no longer accepting responses.' });
    }

    const { valid, errors, sanitizedAnswers } = validateAnswers(form.questions, req.body.answers);
    if (!valid) {
      return res.status(400).json({ message: errors[0], errors });
    }

    await Response.create({
      form: form._id,
      answers: sanitizedAnswers
    });

    res.status(201).json({
      message: 'Response submitted',
      confirmationMessage: form.confirmationMessage
    });
  } catch (err) {
    next(err);
  }
}
