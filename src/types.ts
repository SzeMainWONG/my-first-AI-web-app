export interface Criterion {
  id: string;
  name: string;
  weight: number; // 1 to 5
  scoreA: number; // 1 to 5
  scoreB: number; // 1 to 5
}

export interface DecisionState {
  decision: string;
  optionA: string;
  optionB: string;
  criteria: Criterion[];
  firstStepText: string;
  firstStepDone: boolean;
}
