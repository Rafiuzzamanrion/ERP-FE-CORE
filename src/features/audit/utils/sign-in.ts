/** All sign-in events start with this, and the API takes it as a filter. */
export const SIGN_IN_PREFIX = "auth.";

export const isSignInEvent = (action: string) =>
  action.startsWith(SIGN_IN_PREFIX);
