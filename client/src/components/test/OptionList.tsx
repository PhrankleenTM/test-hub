// radio or checkbox options
import type { AttemptQuestion } from '../../types';
import { CheckIcon } from '../ui/icons';

type Props = {
  question: AttemptQuestion;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
};

export function OptionList({ question, selectedIds, onChange }: Props) {
  const multiple = question.type === 'multiple_choice';

  function toggle(optionId: string) {
    if (multiple) {
      onChange(
        selectedIds.includes(optionId)
          ? selectedIds.filter((id) => id !== optionId)
          : [...selectedIds, optionId]
      );
    } else {
      onChange([optionId]);
    }
  }

  return (
    <div className="space-y-2.5">
      {question.options.map((option, index) => {
        const checked = selectedIds.includes(option.id);
        const letter = String.fromCharCode(65 + index);

        return (
          <label
            key={option.id}
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3.5 transition focus-within:ring-2 focus-within:ring-primary/40 ${
              checked
                ? 'border-primary bg-blue-50/70'
                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={`question-${question.id}`}
              checked={checked}
              onChange={() => toggle(option.id)}
              className="sr-only"
            />
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                checked ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {letter}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-slate-800">{option.optionText}</span>
              {option.imageUrl && (
                <img
                  src={option.imageUrl}
                  alt=""
                  className="mt-2 max-h-32 rounded-lg border border-slate-200 object-contain"
                />
              )}
            </span>
            {checked && <CheckIcon className="mt-1 h-5 w-5 shrink-0 text-primary" />}
          </label>
        );
      })}
    </div>
  );
}
