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

      <div className="mt-4 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">Legend</span>
        <span className="text-slate-500">
          {answered} answered . {questions.length - answered} left
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-green-400 bg-green-50" />
          Answered
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-amber-300 bg-amber-50" />
          Flagged
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-slate-300 bg-white" />
          Not answered
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1">
          <span className="h-2.5 w-2.5 rounded-[3px] border-2 border-primary bg-white" />
          Current
        </span>
      </div>
    </div>
  );
}
