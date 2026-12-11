// reads spreadsheet rows into questions

export type ImportedQuestion = {
  type: string;
  questionText: string;
  marks: number;
  options: { optionText: string; isCorrect: boolean }[];
  acceptedAnswers: string[];
  explanation: string | null;
};

export type ParsedRow = {
  rowNumber: number;
  raw: Record<string, unknown>;
  question: ImportedQuestion | null;
  errors: string[];
};

const validTypes = ['single_choice', 'multiple_choice', 'true_false', 'short_answer', 'theory'];

// reads one cell as trimmed text
function cell(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

// parses one row and collects errors
export function parseImportRow(raw: Record<string, unknown>, rowNumber: number): ParsedRow {
  const errors: string[] = [];
  const type = cell(raw, 'type').toLowerCase();
  const questionText = cell(raw, 'question');
  const marksText = cell(raw, 'marks');
  const marks = marksText ? Number(marksText) : 1;

  if (!validTypes.includes(type)) errors.push('Unknown question type');
  if (!questionText) errors.push('Question text is required');
  if (Number.isNaN(marks) || marks <= 0) errors.push('Marks must be more than 0');

  const options = ['a', 'b', 'c', 'd', 'e']
    .map((letter) => ({ optionText: cell(raw, `option_${letter}`), isCorrect: false }))
    .filter((option) => option.optionText);

  if (type === 'true_false' && options.length === 0) {
    options.push({ optionText: 'True', isCorrect: false }, { optionText: 'False', isCorrect: false });
  }

  const correct = cell(raw, 'correct').toUpperCase().replace(/\s/g, '');

  if (type === 'true_false') {
    if (correct === 'TRUE' || correct === 'T' || correct === 'A') options[0].isCorrect = true;
    else if (correct === 'FALSE' || correct === 'F' || correct === 'B') options[1].isCorrect = true;
    else errors.push('Correct must be TRUE or FALSE');
  } else if (type !== 'theory' && type !== 'short_answer') {
    if (!correct) {
      errors.push('Correct answer is required');
    } else {
      for (const letter of correct.split(',').filter(Boolean)) {
        const index = letter.charCodeAt(0) - 65;
        if (index < 0 || index >= options.length) {
          errors.push(`Option ${letter} does not exist`);
        } else {
          options[index].isCorrect = true;
        }
      }
      const correctCount = options.filter((option) => option.isCorrect).length;
      if (type === 'multiple_choice' && correctCount === 0) {
        errors.push('Mark at least one correct option');
      }
      if (type !== 'multiple_choice' && correctCount !== 1) {
        errors.push('Mark exactly one correct option');
      }
    }
  }

  if (type !== 'theory' && type !== 'short_answer' && options.length < 2) {
    errors.push('Add at least 2 options');
  }

  const acceptedAnswers =
    type === 'short_answer'
      ? cell(raw, 'accepted_answers')
          .split(/[;|]/)
          .map((value) => value.trim())
          .filter(Boolean)
      : [];
  if (type === 'short_answer' && acceptedAnswers.length === 0) {
    errors.push('Add accepted answers separated by ;');
  }

  return {
    rowNumber,
    raw,
    errors,
    question:
      errors.length === 0
        ? {
            type,
            questionText,
            marks,
            options: type === 'theory' || type === 'short_answer' ? [] : options,
            acceptedAnswers,
            explanation: cell(raw, 'explanation') || null,
          }
        : null,
  };
}
