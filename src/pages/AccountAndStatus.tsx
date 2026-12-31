import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { AllergenType, DietaryTag, LocalUserProfile, ServiceStatus } from '../types';
import { generateSalt, hashPassword } from '../lib/storage';
import { evaluatePasswordStrength, getDeviceLabel } from '../lib/authSecurity';

const DIET_OPTIONS: DietaryTag[] = [
  'Vegetarian',
  'Vegan',
  'Halal',
  'Gluten-Free',
  'Dairy-Free',
  'Beginner-Friendly',
  'Budget-Friendly',
];

const ALLERGEN_OPTIONS: AllergenType[] = [
  'Gluten',
  'Dairy',
  'Eggs',
  'Peanuts',
  'Tree Nuts',
  'Soy',
  'Fish',
  'Shellfish',
  'Sesame',
];

export const AccountView: React.FC<{
  currentUser: LocalUserProfile | null;
  users: LocalUserProfile[];
  sessions: import('../types').SessionDevice[];
  securityEvents: import('../types').SecurityEvent[];
  serviceStatus: ServiceStatus | null;
  onLogin: (user: LocalUserProfile) => void;
  onRegister: (user: LocalUserProfile) => void;
  onUpdateProfile: (user: LocalUserProfile) => void;
  onLogout: () => void;
  onLogoutAll: () => void;
  onRevokeSession: (sessionId: string) => void;
  onRecordSecurityEvent: (ev: Omit<import('../types').SecurityEvent, 'id' | 'createdAt'>) => void;
  onDeleteAccount: (id: string) => void;
  onOpenStatus: () => void;
}> = ({
  currentUser,
  users,
  sessions,
  securityEvents,
  serviceStatus,
  onLogin,
  onRegister,
  onUpdateProfile,
  onLogout,
  onLogoutAll,
  onRevokeSession,
  onRecordSecurityEvent,
  onDeleteAccount,
  onOpenStatus,
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength = React.useMemo(() => evaluatePasswordStrength(password), [password]);

  const enabledProviders = serviceStatus?.enabledOAuthProviders ?? [];
  const supabaseReady = Boolean(serviceStatus?.supabaseConfigured);

  const PROVIDER_LABELS: Record<import('../types').AuthProviderId, string> = {
    google: 'Continue with Google',
    apple: 'Continue with Apple',
    azure: 'Continue with Microsoft',
    github: 'Continue with GitHub',
    yahoo: 'Continue with Yahoo',
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    const deviceLabel = getDeviceLabel();

    if (mode === 'forgot') {
      setBusy(true);
      try {
        const res = await fetch('/api/auth/supabase/recover', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail }),
        });
        const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
        onRecordSecurityEvent({
          email: cleanEmail,
          eventType: 'password_reset_requested',
          severity: 'info',
          deviceLabel,
          details: supabaseReady
            ? 'Password recovery OTP/link requested via Supabase Auth.'
            : 'Attempted recovery while Supabase Auth is unconfigured.',
        });
        if (res.ok) {
          setMsg(data.message || 'Recovery request submitted.');
        } else {
          setMsg(
            data.message ||
              data.error ||
              'One-time email recovery codes and password reset emails require Supabase Auth + SMTP configured on the server.'
          );
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (!name.trim() || !cleanEmail) {
        setErr('Enter your full name and a valid email address.');
        return;
      }
      if (!strength.valid) {
        setErr(`Strong password required: missing ${strength.issues.join(', ')}.`);
        return;
      }
      if (supabaseReady) {
        setBusy(true);
        try {
          const res = await fetch('/api/auth/supabase/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name.trim(), email: cleanEmail, password }),
          });
          const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
          if (!res.ok) {
            setErr(data.error || 'Cloud signup failed.');
            return;
          }
          setMsg(data.message || 'Check your inbox to verify your email address.');
          setPassword('');
        } finally {
          setBusy(false);
        }
        return;
      }

      if (users.some((u) => u.email === cleanEmail)) {
        setErr('A local profile with that email already exists on this browser.');
        return;
      }
      const salt = generateSalt();
      const passwordHash = await hashPassword(password, salt);
      const user: LocalUserProfile = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: cleanEmail,
        passwordHash,
        salt,
        bio: '',
        homeCountry: 'Ethiopia',
        dietaryPreferences: [],
        allergens: [],
        privacyPassportPublic: false,
        privacyRecipesPublic: false,
        isAdmin: users.length === 0,
        role: users.length === 0 ? 'admin' : 'member',
        mfaEnabled: false,
        createdAt: new Date().toISOString().slice(0, 10),
        emailVerified: false,
        authMode: 'local_device',
      };
      onRegister(user);
      setPassword('');
      return;
    }

    // Login: check sliding-window rate limit on server first
    setBusy(true);
    try {
      const rlRes = await fetch('/api/auth/rate-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, recordFailure: false }),
      });
      const rl = (await rlRes.json().catch(() => ({ allowed: true, retryAfterSeconds: 0 }))) as {
        allowed: boolean;
        retryAfterSeconds: number;
      };
      if (!rl.allowed) {
        onRecordSecurityEvent({
          email: cleanEmail,
          eventType: 'rate_limited',
          severity: 'high',
          deviceLabel,
          details: `Blocked login after too many failed attempts. Retry in ${rl.retryAfterSeconds}s.`,
        });
        setErr(`Too many failed attempts. Try again in ${rl.retryAfterSeconds} seconds.`);
        return;
      }

      if (supabaseReady) {
        const res = await fetch('/api/auth/supabase/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          user?: { id: string; email: string; name: string; emailVerified: boolean; isAdmin: boolean; role: 'admin' | 'member' };
        };
        if (!res.ok || !data.user) {
          onRecordSecurityEvent({
            email: cleanEmail,
            eventType: 'login_failed',
            severity: 'warning',
            deviceLabel,
            details: data.error || 'Failed cloud sign-in attempt.',
          });
          setErr(data.error || 'Invalid email or password.');
          return;
        }
        onLogin({
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          passwordHash: '',
          salt: '',
          bio: '',
          homeCountry: 'Ethiopia',
          dietaryPreferences: [],
          allergens: [],
          privacyPassportPublic: false,
          privacyRecipesPublic: false,
          isAdmin: data.user.isAdmin,
          role: data.user.role,
          createdAt: new Date().toISOString().slice(0, 10),
          emailVerified: data.user.emailVerified,
          authMode: 'supabase',
        });
        setPassword('');
        return;
      }

      const found = users.find((u) => u.email === cleanEmail);
      if (!found) {
        await fetch('/api/auth/rate-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, recordFailure: true }),
        });
        onRecordSecurityEvent({
          email: cleanEmail,
          eventType: 'login_failed',
          severity: 'warning',
          deviceLabel,
          details: 'Login attempt for non-existent local profile.',
        });
        setErr('No profile found for that email. Create an account first.');
        return;
      }

      const candidateHash = await hashPassword(password, found.salt);
      if (candidateHash !== found.passwordHash) {
        await fetch('/api/auth/rate-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, recordFailure: true }),
        });
        onRecordSecurityEvent({
          userId: found.id,
          email: cleanEmail,
          eventType: 'login_failed',
          severity: 'warning',
          deviceLabel,
          details: 'Incorrect password attempt.',
        });
        setErr('Incorrect password. Rate limiting locks sign-in after 5 failed attempts.');
        return;
      }

      await fetch('/api/auth/rate-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, reset: true }),
      });

      const knownDevice = sessions.some((s) => s.userId === found.id && s.deviceLabel === deviceLabel);
      if (!knownDevice && sessions.some((s) => s.userId === found.id)) {
        onRecordSecurityEvent({
          userId: found.id,
          email: cleanEmail,
          eventType: 'suspicious_login',
          severity: 'warning',
          deviceLabel,
          details: `New unrecognized device signed in: ${deviceLabel}`,
        });
      }
      onLogin(found);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-20">
        <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
          <p className="text-xs text-neutral-500">
            {supabaseReady ? 'Supabase Cloud Auth connected' : 'Local Preview Mode · Apply Supabase Auth for cloud security'}
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Account & Security</h1>
        </header>

        <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-300">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">
              {supabaseReady ? 'Production Authentication Active' : 'External authentication setup required for cloud features'}
            </p>
            <p>
              {supabaseReady
                ? 'Email verification, password reset codes, rate limiting, and configured OAuth providers are connected via Supabase Auth.'
                : 'Email verification links, one-time OTP recovery codes, 2FA/MFA, cross-device sessions, and OAuth providers (Google, Apple, Microsoft, GitHub, Yahoo) require connecting Supabase Auth. Local profiles store salted SHA-256 hashes strictly in this browser with active login rate limiting.'}
            </p>
            <button type="button" onClick={onOpenStatus} className="underline underline-offset-4">
              View Supabase & OAuth setup checklist
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          {(['login', 'signup', 'forgot'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setErr(null);
                setMsg(null);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-medium capitalize ${
                mode === m
                  ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                  : 'border border-neutral-300 dark:border-neutral-700'
              }`}
            >
              {m === 'signup' ? 'Create account' : m === 'login' ? 'Sign in' : 'Recover password'}
            </button>
          ))}
        </div>

        <form onSubmit={handleAuth} className="space-y-4 rounded-2xl border border-neutral-200 p-6 dark:border-neutral-800">
          {mode === 'signup' && (
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name or kitchen nickname"
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            />
          )}
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          {mode !== 'forgot' && (
            <div className="space-y-2">
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Strong password (12+ chars, A-z, 0-9, symbol)' : 'Password'}
                className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm dark:border-neutral-700 dark:bg-neutral-950"
              />
              {mode === 'signup' && password.length > 0 && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i <= strength.score
                            ? strength.score >= 4
                              ? 'bg-emerald-600'
                              : strength.score >= 3
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                            : 'bg-neutral-200 dark:bg-neutral-800'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Strength: <strong>{strength.label}</strong>
                    {strength.issues.length > 0 ? ` · Need: ${strength.issues.join(', ')}` : ' · Meets all requirements'}
                  </p>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
          >
            {busy
              ? 'Verifying...'
              : mode === 'signup'
              ? supabaseReady
                ? 'Create cloud account & verify email'
                : 'Create strong local profile'
              : mode === 'login'
              ? supabaseReady
                ? 'Sign in securely'
                : 'Sign in locally'
              : 'Send recovery code / reset link'}
          </button>

          {/* Show ONLY actually configured OAuth providers */}
          {enabledProviders.length > 0 ? (
            <div className="space-y-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <p className="text-center text-[11px] text-neutral-500">Or continue with configured provider</p>
              {enabledProviders.map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() =>
                    setMsg(
                      `Redirecting to ${PROVIDER_LABELS[prov]} requires completing the Supabase Auth browser redirect callback in production (${window.location.origin}/auth/callback).`
                    )
                  }
                  className="h-10 w-full rounded-xl border border-neutral-300 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                >
                  {PROVIDER_LABELS[prov]}
                </button>
              ))}
            </div>
          ) : (
            <p className="border-t border-neutral-200 pt-3 text-[11px] text-neutral-500 dark:border-neutral-800">
              OAuth buttons (Google, Apple, Microsoft, GitHub, Yahoo) are hidden because none are configured in <code className="font-mono">SUPABASE_ENABLED_PROVIDERS</code> yet. We never show non-working login buttons.
            </p>
          )}

          {err && <p className="text-xs text-red-600 dark:text-red-400">{err}</p>}
          {msg && <p className="text-xs text-neutral-600 dark:text-neutral-400">{msg}</p>}
        </form>
      </div>
    );
  }

  const userSessions = sessions.filter((s) => s.userId === currentUser.id && !s.revokedAt);
  const userEvents = securityEvents.filter(
    (ev) => ev.userId === currentUser.id || ev.email === currentUser.email
  );

  return (
    <div className="max-w-3xl space-y-10 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">
            {currentUser.authMode === 'supabase' ? 'Supabase Cloud Auth' : 'Local Device Profile'} ·{' '}
            Role: <span className="font-mono uppercase">{currentUser.role || (currentUser.isAdmin ? 'admin' : 'member')}</span> ·{' '}
            {currentUser.emailVerified ? 'Email Verified' : 'Email Unverified (requires cloud SMTP)'}
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium">{currentUser.name}</h1>
          <p className="mt-1 text-xs text-neutral-500">{currentUser.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-3.5 text-xs font-medium dark:border-neutral-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out device
          </button>
          <button
            type="button"
            onClick={onLogoutAll}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-neutral-950 px-3.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Log out all devices
          </button>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-medium">Profile details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={currentUser.name}
            onChange={(e) => onUpdateProfile({ ...currentUser, name: e.target.value })}
            placeholder="Display name"
            className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <input
            type="text"
            value={currentUser.homeCountry}
            onChange={(e) => onUpdateProfile({ ...currentUser, homeCountry: e.target.value })}
            placeholder="Home country"
            className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
        </div>
        <textarea
          value={currentUser.bio}
          onChange={(e) => onUpdateProfile({ ...currentUser, bio: e.target.value })}
          rows={2}
          placeholder="Short cooking story or bio..."
          className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
        />
      </section>

      {/* Two-Factor Auth & Session/Device Management */}
      <section className="space-y-4 border-t border-neutral-200 pt-8 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">Security, 2FA & Active Devices</h2>
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs space-y-1 dark:border-neutral-800 dark:bg-neutral-900/50">
          <p className="font-medium">Two-Factor Authentication (TOTP / Authenticator App)</p>
          <p className="text-neutral-600 dark:text-neutral-400">
            {supabaseReady
              ? 'Available via Supabase MFA enrollment in production.'
              : 'Requires Supabase Auth connected to generate and verify real TOTP secrets. We do not simulate fake 2FA codes.'}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
            Active sessions ({userSessions.length})
          </p>
          {userSessions.length === 0 ? (
            <p className="text-xs text-neutral-500">Current browser session active (24-hour expiration).</p>
          ) : (
            <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {userSessions.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                  <div>
                    <p className="font-medium">
                      {s.deviceLabel} {s.current && <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300">· Current</span>}
                    </p>
                    <p className="text-neutral-500">
                      Started {s.createdAt} · Expires {s.expiresAt}
                    </p>
                  </div>
                  {!s.current && (
                    <button
                      type="button"
                      onClick={() => onRevokeSession(s.id)}
                      className="rounded-md border border-neutral-300 px-2.5 py-1 hover:bg-neutral-100 dark:border-neutral-700"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {userEvents.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300">Recent security events</p>
            <div className="max-h-48 overflow-y-auto divide-y divide-neutral-200 rounded-xl border border-neutral-200 text-xs dark:divide-neutral-800 dark:border-neutral-800">
              {userEvents.slice(0, 12).map((ev) => (
                <div key={ev.id} className="flex items-start justify-between gap-3 p-2.5">
                  <div>
                    <p className="font-medium">{ev.details}</p>
                    <p className="text-[11px] text-neutral-500">{ev.deviceLabel} · {ev.createdAt}</p>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-neutral-500">{ev.eventType.replace(/_/g, ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4 border-t border-neutral-200 pt-8 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">Dietary preferences & allergens</h2>
        <div className="flex flex-wrap gap-2">
          {DIET_OPTIONS.map((tag) => {
            const active = currentUser.dietaryPreferences.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    ...currentUser,
                    dietaryPreferences: active
                      ? currentUser.dietaryPreferences.filter((x) => x !== tag)
                      : [...currentUser.dietaryPreferences, tag],
                  })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  active
                    ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                    : 'border border-neutral-300 dark:border-neutral-700'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
        <div className="pt-2">
          <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Allergens to watch:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ALLERGEN_OPTIONS.map((alg) => {
              const active = currentUser.allergens.includes(alg);
              return (
                <button
                  key={alg}
                  type="button"
                  onClick={() =>
                    onUpdateProfile({
                      ...currentUser,
                      allergens: active
                        ? currentUser.allergens.filter((x) => x !== alg)
                        : [...currentUser.allergens, alg],
                    })
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs ${
                    active
                      ? 'bg-amber-900 text-white dark:bg-amber-200 dark:text-amber-950'
                      : 'border border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {alg}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-3 border-t border-neutral-200 pt-8 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">Privacy & account deletion</h2>
        <label className="flex cursor-pointer items-center justify-between text-sm">
          <span>Allow sharing Digital World Food Passport achievements</span>
          <input
            type="checkbox"
            checked={currentUser.privacyPassportPublic}
            onChange={(e) => onUpdateProfile({ ...currentUser, privacyPassportPublic: e.target.checked })}
            className="h-4 w-4 accent-neutral-950"
          />
        </label>
        <div className="pt-3">
          <button
            type="button"
            onClick={() => onDeleteAccount(currentUser.id)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-300 px-4 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete account & private data
          </button>
        </div>
      </section>
    </div>
  );
};

/* Service Status & Publishing Requirements */
export const ServiceStatusView: React.FC<{
  serviceStatus: ServiceStatus | null;
}> = ({ serviceStatus }) => (
  <div className="max-w-3xl space-y-10 pb-20">
    <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
      <p className="text-xs text-neutral-500">Transparent integration & deployment checklist</p>
      <h1 className="mt-1 font-serif text-4xl font-medium">Connected Services & Setup</h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Mom’s Hand never simulates unconfigured cloud backends, emails, or AI replies. Review what is connected right now and what requires external credentials before publishing broadly.
      </p>
    </header>

    <div className="space-y-4">
      {(serviceStatus?.externalRequirements ?? []).map((req) => (
        <div key={req.name} className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-medium">{req.name}</h2>
              <p className="mt-0.5 font-mono text-xs text-neutral-500">{req.envVar}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              {req.configured ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Connected
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-neutral-500" /> Setup required
                </>
              )}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            {req.note}
          </p>
        </div>
      ))}
    </div>

    <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/50">
      <h2 className="flex items-center gap-2 font-serif text-xl font-medium">
        <ShieldCheck className="h-5 w-5" />
        Free Deployment Checklist
      </h2>
      <ol className="mt-4 list-decimal space-y-2 ps-5 text-sm text-neutral-700 dark:text-neutral-300">
        <li>Build the production bundle with <code className="font-mono text-xs">npm run build</code> and start with <code className="font-mono text-xs">node server.ts</code> (or <code className="font-mono text-xs">npx tsx server.ts</code>).</li>
        <li>Set <code className="font-mono text-xs">GEMINI_API_KEY</code> in your host’s server environment secrets to power Mom’s Helper, Snap & Cook, live recipe translation, substitutions, and budget advice.</li>
        <li>Connect Supabase or Firebase later if you want cross-device database sync, real email verification, password reset emails, Google OAuth, and background monthly schedulers.</li>
        <li>Installable PWA icons (<code className="font-mono text-xs">192×192</code>, <code className="font-mono text-xs">512×512</code>, maskable <code className="font-mono text-xs">512×512</code>, iOS <code className="font-mono text-xs">apple-touch-icon.png</code>) and offline service worker caching are already bundled.</li>
      </ol>
    </section>
  </div>
);
