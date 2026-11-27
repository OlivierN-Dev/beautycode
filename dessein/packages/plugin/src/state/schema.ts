// Types de dessein/state.json — miroir de templates/state.schema.json
export type Mode = 'persuade' | 'operate' | 'read' | 'experience';
export type Step = 'spec' | 'build' | 'render' | 'review' | 'done';
export type Verdict = 'PASS' | 'REVISE' | 'ESCALATE' | 'UNVERIFIED' | 'SELF-PASS';

export interface ScreenState {
  id: string;
  mode: Mode;
  step: Step;
  round: number;
  verdict: Verdict | null;
  score?: number | null;
  degraded?: string[];
  open_issues?: string[];
  accepted_by_user?: boolean;
}

export interface DesseinState {
  version: 1;
  gates: { direction: 'pending' | 'approved'; pilot: 'pending' | 'approved' };
  screens: ScreenState[];
}
