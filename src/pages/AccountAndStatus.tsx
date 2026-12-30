import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { AllergenType, DietaryTag, LocalUserProfile, ServiceStatus } from '../types';
import { generateSalt, hashPassword } from '../lib/storage';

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
  serviceStatus: ServiceStatus | null;
  onLogin: (user: LocalUserProfile) => void;
  onRegister: (user: LocalUserProfile) => void;
  onUpdateProfile: (user: LocalUserProfile) => void;
  onLogout: () => void;
  onDeleteAccount: (id: string) => void;
  onOpenStatus: () => void;
}> = ({
  currentUser,
  users,
  serviceStatus,
  onLogin,
  onRegister,
  onUpdateProfile,
  onLogout,
  onDeleteAccount,
  onOpenStatus,
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const cleanEmail = email.trim().toLowerCase();

    if (mode === 'forgot') {
      setMsg(
        'Cloud password reset emails require an external authentication provider (such as Firebase Auth or Supabase Auth + SMTP). This preview uses local browser storage only.'
      );
      return;
    }

    if (mode === 'signup') {
      if (!name.trim() || !cleanEmail || password.length < 6) {
        setErr('Enter your name, email, and a password of at least 6 characters.');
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
        createdAt: new Date().toISOString().slice(0, 10),
        emailVerified: false,
      };
      onRegister(user);
      setPassword('');
      return;
    }

    const found = users.find((u) => u.email === cleanEmail);
    if (!found) {
      setErr('No local profile found for that email. Create a local profile first.');
      return;
    }
    const candidateHash = await hashPassword(password, found.salt);
    if (candidateHash !== found.passwordHash) {
      setErr('Incorrect password for this local profile.');
      return;
    }
    onLogin(found);
    setPassword('');
  };

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-20">
        <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
          <p className="text-xs text-neutral-500">Local device profile · External cloud auth not connected</p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Account & Preferences</h1>
        </header>

        <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-300">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Cloud authentication setup note</p>
            <p className="mt-0.5">
              Firebase / Supabase cloud auth, email verification links, password reset emails, and Google Sign-In are not connected in this deployment. Local device profiles store your salted password hash and preferences strictly inside this browser.
            </p>
            <button type="button" onClick={onOpenStatus} className="mt-1 underline underline-offset-4">
              View external configuration requirements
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
              {m === 'signup' ? 'Create account' : m === 'login' ? 'Sign in' : 'Forgot password'}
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
              placeholder="Full name or nickname"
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
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 characters)"
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            />
          )}
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            {mode === 'signup'
              ? 'Create local profile'
              : mode === 'login'
              ? 'Sign in locally'
              : 'Request reset info'}
          </button>

          {!serviceStatus?.cloudAuthConfigured && (
            <button
              type="button"
              disabled
              className="h-11 w-full cursor-not-allowed rounded-xl border border-neutral-200 text-xs text-neutral-400 dark:border-neutral-800"
            >
              Google Sign-In (requires external OAuth / Firebase Auth setup)
            </button>
          )}

          {err && <p className="text-xs text-red-600 dark:text-red-400">{err}</p>}
          {msg && <p className="text-xs text-neutral-600 dark:text-neutral-400">{msg}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-10 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">
            Local profile · Email verification requires cloud auth
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium">{currentUser.name}</h1>
          <p className="mt-1 text-xs text-neutral-500">{currentUser.email}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-4 text-xs font-medium dark:border-neutral-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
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

      <section className="space-y-4 border-t border-neutral-200 pt-8 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">Dietary preferences & allergens</h2>
        <p className="text-xs text-neutral-500">Used to tailor personalized recommendations on your homepage.</p>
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
          <span>Allow sharing Kitchen Passport achievements</span>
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
            Delete local account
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
