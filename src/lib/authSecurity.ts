export interface PasswordCheckResult {
  valid: boolean;
  score: number; // 0 to 4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  issues: string[];
}

const COMMON_PASSWORDS = new Set([
  'password',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'letmein123',
  'welcome123',
  'admin1234',
  'momshand123',
]);

export function evaluatePasswordStrength(password: string): PasswordCheckResult {
  const issues: string[] = [];
  let score = 0;

  if (password.length >= 12) {
    score += 1;
  } else {
    issues.push('At least 12 characters');
  }

  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) {
    score += 1;
  } else {
    issues.push('Mix of uppercase and lowercase letters');
  }

  if (/\d/.test(password)) {
    score += 1;
  } else {
    issues.push('At least one number');
  }

  if (/[^A-Za-z0-9]/.test(password)) {
    score += 1;
  } else {
    issues.push('At least one symbol (!@#$%...)');
  }

  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    issues.push('Avoid common easily guessed passwords');
    score = Math.min(score, 1);
  }

  const labels: PasswordCheckResult['label'][] = [
    'Too weak',
    'Weak',
    'Fair',
    'Strong',
    'Very strong',
  ];

  return {
    valid: issues.length === 0,
    score,
    label: labels[Math.min(4, Math.max(0, score))],
    issues,
  };
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Unknown device';
  const ua = navigator.userAgent;
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Edge';
  else if (ua.includes('Chrome/')) browser = 'Chrome';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';

  let os = 'Device';
  if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Linux')) os = 'Linux';

  return `${browser} on ${os}`;
}

export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours
export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export async function sha256HexFromDataUrl(dataUrl: string): Promise<string> {
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const OFFICIAL_REWARD_AMOUNT_ETB = 500;
export const OFFICIAL_REWARD_MIN_COUNTRIES = 101; // More than 100 unique approved countries

export const OFFICIAL_REWARD_RULE_POINTS = [
  'All cooking challenges are virtual — participate from anywhere in the world with no physical travel required.',
  'Prepare a traditional dish from the selected country and submit an original photograph of your finished dish.',
  'Before counting a country, Mom’s Hand checks the photo, screens for duplicates, verifies the dish matches the selected recipe, and requires administrator approval when needed. Only approved unique country challenges count.',
  'One single reward of 500 Ethiopian Birr (ETB) is offered per eligible account after completing more than 100 different approved country cooking challenges (101+ countries).',
  'This reward is strictly one-time per eligible account — it is NOT paid for every country and NOT paid repeatedly after every additional 100 countries.',
  'Eligibility does not trigger an automatic transfer. Payment happens only after verification, administrator approval, and genuine external payout recorded with a verified reference ID.',
] as const;

export const REWARD_TIERS = [
  { threshold: 10, title: 'Explorer', description: '10 approved unique countries cooked with photo proof.' },
  { threshold: 25, title: 'Food Adventurer', description: '25 approved unique countries across multiple continents.' },
  { threshold: 50, title: 'World Food Master', description: '50 approved traditional dishes completed virtually.' },
  { threshold: 100, title: 'Grand World Explorer', description: '100 approved nations stamped in your digital passport.' },
  {
    threshold: 101,
    title: '500 ETB One-Time Reward',
    description:
      'More than 100 approved unique countries (101+) — unlocks one single 500 Ethiopian Birr reward application per eligible account. Not per country and not repeated every 100 countries.',
  },
] as const;

export const OAUTH_PROVIDER_META: Record<
  'google' | 'apple' | 'azure' | 'github' | 'yahoo',
  { label: string; description: string }
> = {
  google: { label: 'Continue with Google', description: 'Google OAuth via Supabase Auth' },
  apple: { label: 'Continue with Apple', description: 'Sign in with Apple via Supabase Auth' },
  azure: { label: 'Continue with Microsoft', description: 'Microsoft Azure OAuth via Supabase Auth' },
  github: { label: 'Continue with GitHub', description: 'GitHub OAuth via Supabase Auth' },
  yahoo: { label: 'Continue with Yahoo', description: 'Yahoo OAuth via Supabase Auth' },
};
