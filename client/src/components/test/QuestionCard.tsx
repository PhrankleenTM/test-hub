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
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>
          Question {index + 1} of {total}
        </span>
        <span>
          {question.marks} mark{question.marks === 1 ? '' : 's'}
        </span>
      </div>

      <h2 className="mt-3 whitespace-pre-wrap text-lg font-medium text-slate-900">
        {question.questionText}
      </h2>

      {question.imageUrl && (
        <img
          src={question.imageUrl}
          alt="Question illustration"
          className="mt-3 max-h-64 rounded-xl border border-slate-200 object-contain"
        />
      )}

      <div className="mt-5">
        {question.type === 'theory' ? (
          <>
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-primary focus:outline-none"
              rows={8}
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
