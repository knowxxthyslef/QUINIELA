export type NextStep = 'TOP3' | 'GROUPS' | 'KNOCKOUT' | 'DASHBOARD';

export type PhaseCode = 'GROUP_STAGE' | 'QUARTERS' | 'SEMIS' | 'FINAL';
export type PhaseStatus = 'DRAFT' | 'OPEN' | 'CLOSED' | 'RESOLVED';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'USER' | 'ADMIN';
}

export interface CheckEmailRequest {
  email: string;
}

export interface CheckEmailResponse {
  exists: boolean;
  email: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  fullName: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  nextStep: NextStep;
  currentPhase: PhaseCode | null;
  phaseClosesAt: string | null;
  phaseStatus: PhaseStatus | null;
}

export interface MeResponse {
  user: AuthUser;
  nextStep: NextStep;
  currentPhase: PhaseCode | null;
  phaseClosesAt: string | null;
  phaseStatus: PhaseStatus | null;
}