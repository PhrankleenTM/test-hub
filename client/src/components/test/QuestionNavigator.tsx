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
    if (flaggedIds.has(question.id)) return 'border-amber-300 bg-amber-50 text-amber-700';
    if (answeredIds.has(question.id)) return 'border-green-400 bg-green-50 text-green-700';
    return 'border-slate-200 bg-white text-slate-500 hover:border-slate-300';
  }

  const answered = questions.filter((question) => answeredIds.has(question.id)).length;

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-800">Questions</p>
        <p className="text-xs text-slate-500">
          {answered}/{questions.length} answered
        </p>
      </div>

      <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-5">
        {questions.map((question, index) => (
          <button
            key={question.id}
            type="button"
            aria-label={`Question ${index + 1}`}
            aria-current={index === currentIndex ? 'step' : undefined}
            className={`flex h-9 items-center justify-center rounded-lg border text-sm font-medium transition ${colour(
              question
            )} ${index === currentIndex ? 'ring-2 ring-primary ring-offset-1' : ''}`}
            onClick={() => onJump(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-1.5 text-xs text-slate-500">
        <p className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-green-400" /> Answered
        </p>
        <p className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Flagged
        </p>
        <p className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-slate-300" /> Not answered
        </p>
        <p className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Current
        </p>
      </div>
    </div>
  );
}
