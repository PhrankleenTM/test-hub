// marks one question (pure function, no database)
export type MarkType =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'
  | 'theory';

export type MarkInput = {
  type: MarkType;
  marks: number;
  correctOptionIds: string[];
  selectedOptionIds: string[];
  acceptedAnswers?: string[];
  textAnswer?: string | null;
  negativeMarkingEnabled?: boolean;
  negativeMarkFraction?: number;
  partialCreditMultiple?: boolean;
};

// lowercases and collapses spaces
export function normaliseAnswer(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

// penalty for a wrong answer
function negativePenalty(input: MarkInput): number {
  if (!input.negativeMarkingEnabled || !input.negativeMarkFraction) {
    return 0;
  }
  return input.marks * input.negativeMarkFraction;
}

// returns the marks awarded for one answer
export function markQuestion(input: MarkInput): number {
  if (input.type === 'theory') {
    return 0;
  }

  if (input.type === 'short_answer') {
    const answer = normaliseAnswer(input.textAnswer ?? '');
    if (!answer) {
      return 0;
    }
    const accepted = (input.acceptedAnswers ?? []).map(normaliseAnswer);
    return accepted.includes(answer) ? input.marks : -negativePenalty(input);
  }

  if (input.type === 'multiple_choice') {
    const correct = new Set(input.correctOptionIds);
    const selected = new Set(input.selectedOptionIds);
    if (selected.size === 0) {
      return 0;
    }

    // partial credit: (right picked - wrong picked) / total correct
    if (input.partialCreditMultiple && correct.size > 0) {
      let correctSelected = 0;
      let wrongSelected = 0;
      for (const id of selected) {
        if (correct.has(id)) correctSelected += 1;
        else wrongSelected += 1;
      }
      const score = (input.marks * (correctSelected - wrongSelected)) / correct.size;
      return Math.max(0, score);
    }

    const exact =
      selected.size === correct.size && [...selected].every((id) => correct.has(id));
    return exact ? input.marks : -negativePenalty(input);
  }

  // single choice and true or false
  if (input.selectedOptionIds.length !== 1) {
    return 0;
  }
  const right = input.correctOptionIds.includes(input.selectedOptionIds[0]);
  return right ? input.marks : -negativePenalty(input);
}
