// grid of question numbers
import type { AttemptQuestion } from '../../types';

type Props = {
  questions: AttemptQuestion[];
  currentIndex: number;
  answeredIds: Set<string>;
  flaggedIds: Set<string>;
  onJump: (index: number) => void;
};

export function QuestionNavigator({
  questions,
  currentIndex,
  answeredIds,
  flaggedIds,
  onJump,
}: Props) {
  function colour(question: AttemptQuestion) {
    if (flaggedIds.has(question.id)) return 'border-orange-400 bg-orange-50 text-orange-700';
    if (answeredIds.has(question.id)) return 'border-green-500 bg-green-50 text-green-700';
    return 'border-slate-300 bg-white text-slate-600';
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-slate-700">Questions</p>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-5">
        {questions.map((question, index) => (
          <button
            key={question.id}
            type="button"
            className={`rounded-lg border px-2 py-1.5 text-sm ${colour(question)} ${
              index === currentIndex ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => onJump(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-1 text-xs text-slate-500">
        <p>
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-green-500" />
          Answered
        </p>
        <p>
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-400" />
          Flagged
        </p>
        <p>
          <span className="mr-1 inline-block h-2 w-2 rounded-full border border-slate-300" />
          Not answered
        </p>
      </div>
    </div>
  );
}
