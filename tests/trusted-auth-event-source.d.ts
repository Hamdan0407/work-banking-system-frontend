/** Server-to-server boundary. The target is the affected account, never the caller. */
export interface TrustedAuthEventSource {
  subscribe(record: (event: PreAuthObservation) => Promise<void>): void;
}

export interface PreAuthObservation {
  readonly type: 'FAILED_SIGN_IN' | 'PASSWORD_RESET_REQUEST' | 'EMAIL_VERIFICATION_REQUEST';
  readonly outcome: 'REQUESTED' | 'REJECTED';
  readonly digest: Buffer | null;
}
