// marks one question (pure function, no database)
export type MarkInput = {
  type: 'single_choice' | 'multiple_choice' | 'true_false' | 'theory';
  marks: number;
  correctOptionIds: string[];
  selectedOptionIds: string[];
};

// returns the marks awarded for one answer
export function markQuestion(input: MarkInput): number {
  if (input.type === 'theory') {
    return 0;
  }

  if (input.type === 'multiple_choice') {
    const correct = new Set(input.correctOptionIds);
    const selected = new Set(input.selectedOptionIds);
    if (selected.size !== correct.size) {
      return 0;
    }
    for (const id of selected) {
      if (!correct.has(id)) {
        return 0;
      }
    }
    return input.marks;
  }

  // single choice and true or false need exactly one option
  if (input.selectedOptionIds.length !== 1) {
    return 0;
  }

  return input.correctOptionIds.includes(input.selectedOptionIds[0]) ? input.marks : 0;
}
