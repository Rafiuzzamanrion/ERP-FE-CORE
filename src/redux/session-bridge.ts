/** What the API layer needs from the session, without knowing Auth.js. */
export interface SessionBridge {
  getAccessToken(): string | null;
  /** The new access token, or null when the session has ended. Throws when it cannot tell. */
  refresh(): Promise<string | null>;
  signOut(): Promise<void>;
}

export const signedOutBridge: SessionBridge = {
  getAccessToken: () => null,
  refresh: async () => null,
  signOut: async () => {},
};
