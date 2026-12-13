// result after submitting
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getResult } from '../../api/attempts.api';
import { downloadCertificate } from '../../api/certificates.api';
import type { AttemptResult, ReviewItem } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

// shows an answer that may be a list or text
function AnswerText({ answer }: { answer: ReviewItem['myAnswer'] }) {
  if (answer === null) return <span className="text-slate-400">No answer</span>;
  if (Array.isArray(answer)) {
    return answer.length > 0 ? <>{answer.join(', ')}</> : <span className="text-slate-400">No answer</span>;
  }
  return <>{answer}</>;
}

export function ResultPage() {
  const { attemptId = '' } = useParams();
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    getResult(attemptId)
      .then(setResult)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the result'))
      .finally(() => setLoading(false));
  }, [attemptId]);

  async function handleDownload() {
    setDownloading(true);
    setDownloadError('');
    try {
      await downloadCertificate(attemptId);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Could not download the certificate');
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return <Spinner label="Loading result..." />;
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Result not found'} />
        <Link className="mt-6 inline-block text-primary" to="/taker">
          Back to my tests
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">{result.testTitle}</h1>

      {!result.released ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Your submission has been received</h2>
          <p className="mt-2 text-slate-600">
            Your results will be shown here once they are released by the test setter.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Your score</p>
                <p className="mt-1 text-4xl font-semibold tracking-tight">{result.percentage}%</p>
                <p className="mt-1 text-slate-600">
                  {result.totalScore} of {result.totalMarks} marks
                </p>
              </div>
              <div className="text-right">
                <Badge tone={result.passed ? 'green' : 'red'}>
                  {result.passed ? 'Passed' : 'Failed'}
                </Badge>
                <p className="mt-2 text-sm text-slate-500">Pass mark: {result.passMarkPercent}%</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-slate-500">Objective</p>
                <p className="text-lg font-semibold">{result.objectiveScore}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-slate-500">Theory</p>
                <p className="text-lg font-semibold">{result.theoryScore}</p>
              </div>
            </div>

            {result.theoryPending && (
              <p className="mt-4 rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-700">
                Theory answers are still waiting to be graded, so your total may change.
              </p>
            )}

            {result.certificateNumber && (
              <div className="mt-4">
                {downloadError && <ErrorMessage message={downloadError} />}
                <button
                  className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                  onClick={handleDownload}
                  disabled={downloading}
                >
                  {downloading ? 'Preparing...' : 'Download certificate'}
                </button>
              </div>
            )}
          </div>

          {result.review && result.review.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">Question review</h2>
              <div className="mt-3 space-y-4">
                {result.review.map((item, index) => (
                  <div key={item.questionId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Question {index + 1}
                      </p>
                      <Badge tone={(item.awardedMarks ?? 0) >= item.marks ? 'green' : 'slate'}>
                        {item.awardedMarks ?? 0} / {item.marks} marks
                      </Badge>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap font-medium text-slate-900">{item.questionText}</p>

                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt="Question illustration"
                        className="mt-3 max-h-48 rounded-xl border border-slate-200 object-contain"
                      />
                    )}

                    <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Your answer</p>
                        <p className="mt-1 text-slate-700"><AnswerText answer={item.myAnswer} /></p>
                      </div>
                      {item.correctAnswer.length > 0 && (
                        <div className="rounded-xl bg-green-50 p-3">
                          <p className="text-xs font-medium uppercase tracking-wide text-green-700">Correct answer</p>
                          <p className="mt-1 text-green-800">{item.correctAnswer.join(', ')}</p>
                        </div>
                      )}
                    </div>

                    {item.explanation && (
                      <p className="mt-3 text-sm text-slate-600">
                        <span className="font-medium">Explanation: </span>
                        {item.explanation}
                      </p>
                    )}
                    {item.feedback && (
                      <p className="mt-2 text-sm text-slate-600">
                        <span className="font-medium">Feedback: </span>
                        {item.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <Link className="mt-8 inline-block text-primary" to="/taker">
        Back to my tests
      </Link>
    </div>
  );
}
