// shared attempt actions
import { pool } from '../db';
import { config } from '../config';
import { markQuestion } from './grading';
import { sendEmail } from './email';
import { attemptToGradeTemplate } from '../emails/attemptToGrade';
import { AppError } from '../middleware/errorHandler';

type FinishResult = {
  status: string;
  objectiveScore: number;
  theoryScore: number;
  totalScore: number;
  totalMarks: number;
};

// marks objective answers and closes the attempt
export async function finishAttempt(attemptId: string): Promise<FinishResult> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const attemptResult = await client.query('SELECT * FROM attempts WHERE id = $1 FOR UPDATE', [
      attemptId,
    ]);
    const attempt = attemptResult.rows[0];
    if (!attempt) {
      throw new AppError(404, 'Attempt not found');
    }

    if (attempt.status !== 'in_progress') {
      await client.query('COMMIT');
      return {
        status: attempt.status,
        objectiveScore: Number(attempt.objective_score),
        theoryScore: Number(attempt.theory_score),
        totalScore: Number(attempt.total_score),
        totalMarks: Number(attempt.total_marks),
      };
    }

    const questionIds = attempt.question_order as string[];
    const testResult = await client.query(
      'SELECT negative_marking_enabled, negative_mark_fraction, partial_credit_multiple FROM tests WHERE id = $1',
      [attempt.test_id]
    );
    const settings = testResult.rows[0];

    const questionsResult = await client.query(
      `SELECT q.id, q.type, q.marks, q.accepted_answers,
         (SELECT array_agg(o.id) FROM options o WHERE o.question_id = q.id AND o.is_correct) AS correct_ids
       FROM questions q WHERE q.id = ANY($1::uuid[])`,
      [questionIds]
    );
    const answersResult = await client.query('SELECT * FROM answers WHERE attempt_id = $1', [
      attemptId,
    ]);
    const answerByQuestion = new Map(
      answersResult.rows.map((answer) => [answer.question_id, answer])
    );

    let objectiveScore = 0;
    let hasTheory = false;

    for (const question of questionsResult.rows) {
      if (question.type === 'theory') {
        hasTheory = true;
        continue;
      }

      const answer = answerByQuestion.get(question.id);
      const awarded = markQuestion({
        type: question.type,
        marks: Number(question.marks),
        correctOptionIds: (question.correct_ids as string[] | null) ?? [],
        selectedOptionIds: (answer?.selected_option_ids as string[] | undefined) ?? [],
        acceptedAnswers: question.accepted_answers ?? [],
        textAnswer: answer?.text_answer,
        negativeMarkingEnabled: settings.negative_marking_enabled,
        negativeMarkFraction: Number(settings.negative_mark_fraction),
        partialCreditMultiple: settings.partial_credit_multiple,
      });
      objectiveScore += awarded;

      if (answer) {
        await client.query('UPDATE answers SET awarded_marks = $1 WHERE id = $2', [
          awarded,
          answer.id,
        ]);
      }
    }

    const status = hasTheory ? 'submitted' : 'graded';
    await client.query(
      `UPDATE attempts SET status = $1, submitted_at = now(), objective_score = $2,
         total_score = GREATEST(0, $2 + theory_score)
       WHERE id = $3`,
      [status, objectiveScore, attemptId]
    );

    await client.query('COMMIT');

    if (status === 'submitted') {
      notifyGradeNeeded(attemptId).catch((error) => console.error('Grade email failed:', error));
    }

    return {
      status,
      objectiveScore,
      theoryScore: Number(attempt.theory_score),
      totalScore: Math.max(0, objectiveScore + Number(attempt.theory_score)),
      totalMarks: Number(attempt.total_marks),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// emails the test creator when theory needs marking
async function notifyGradeNeeded(attemptId: string) {
  const result = await pool.query(
    `SELECT t.title, taker.full_name AS taker_name, creator.email AS creator_email,
       creator.full_name AS creator_name
     FROM attempts a
     JOIN tests t ON t.id = a.test_id
     JOIN users taker ON taker.id = a.user_id
     JOIN users creator ON creator.id = t.created_by
     WHERE a.id = $1`,
    [attemptId]
  );
  const row = result.rows[0];
  if (!row) return;

  const email = attemptToGradeTemplate(
    row.creator_name,
    row.taker_name,
    row.title,
    `${config.appUrl}/admin/attempts/${attemptId}`
  );
  await sendEmail(row.creator_email, email.subject, email.html);
}
