// Checks and messages shared by the sign up, log in and password screens.

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const emailProblem = (value: string) =>
  isEmail(value) ? '' : value ? 'That email looks incomplete.' : 'Enter your email.';

export const passwordProblem = (value: string, isNew: boolean) =>
  !value ? 'Enter your password.' : isNew && value.length < 6 ? 'Use at least 6 characters.' : '';

/** How far the photo has developed: it follows what has been filled in. */
export const developed = (email: string, password: string) =>
  0.46 * (isEmail(email) ? 1 : Math.min(0.5, email.length * 0.05)) + 0.46 * Math.min(1, password.length / 6);

export function explain(error: { code?: string; message?: string; name?: string; status?: number }): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'That email and password don’t match.';
    case 'user_already_exists':
    case 'email_exists':
      return 'There’s already an account with that email. Log in instead.';
    case 'email_not_confirmed':
      return 'Tap the link in your email first.';
    case 'same_password':
      return 'That’s your current password. Choose a new one.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many tries. Wait a minute, then try again.';
    case 'email_address_invalid':
      return 'We can’t send to that email. Check it and try again.';
  }
  if (error.name === 'AuthRetryableFetchError' || /network|fetch/i.test(error.message ?? '')) {
    return 'We can’t reach Get Staked. Check your connection and try again.';
  }
  return error.message || 'Something went wrong. Try again.';
}
