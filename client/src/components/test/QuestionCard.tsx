// one question in the test
import type { AttemptQuestion } from '../../types';
import { OptionList } from './OptionList';

type Props = {
  question: AttemptQuestion;
  index: number;
  total: number;
  selectedIds: string[];
  textAnswer: string;
  onOptionsChange: (ids: string[]) => void;
  onTextChange: (text: string) => void;
};

export function QuestionCard({
  question,
  index,
  total,
  selectedIds,
  textAnswer,
  onOptionsChange,
  onTextChange,
}: Props) {
  const wordCount = textAnswer.trim() ? textAnswer.trim().split(/\s+/).length : 0;

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          Question {index + 1} of {total}
        </span>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-primary">
          {question.marks} mark{question.marks === 1 ? '' : 's'}
        </span>
      </div>

      <h2 className="mt-5 whitespace-pre-wrap text-xl font-semibold leading-relaxed text-slate-900 sm:text-2xl">
        {question.questionText}
      </h2>

      {question.imageUrl && (
        <img
          src={question.imageUrl}
          alt="Question illustration"
          className="mt-4 max-h-64 rounded-xl border border-slate-200 object-contain"
        />
      )}

      <div className="mt-6">
        {question.type === 'theory' ? (
          <>
            <textarea
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-slate-800 outline-none transition hover:border-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10"
              rows={9}
              value={textAnswer}
              placeholder="Write your answer here..."
              onChange={(event) => onTextChange(event.target.value)}
            />
            <p className="mt-1 text-right text-xs text-slate-500">
              {wordCount} word{wordCount === 1 ? '' : 's'}
            </p>
          </>
        ) : (
          <OptionList question={question} selectedIds={selectedIds} onChange={onOptionsChange} />
        )}
      </div>
    </div>
  );
}
