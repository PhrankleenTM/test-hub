// radio or checkbox options
import type { AttemptQuestion } from '../../types';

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
    <div className="space-y-2">
      {question.options.map((option) => {
        const checked = selectedIds.includes(option.id);
        return (
          <label
            key={option.id}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 ${
              checked ? 'border-primary bg-blue-50' : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={`question-${question.id}`}
              checked={checked}
              onChange={() => toggle(option.id)}
            />
            <span>{option.optionText}</span>
          </label>
        );
      })}
    </div>
  );
}
