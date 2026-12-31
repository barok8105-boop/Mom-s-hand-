import React, { useState } from 'react';
import { AlertCircle, Bell, CheckCircle2, Mail, Send, ThumbsUp } from 'lucide-react';
import {
  FeedbackEntry,
  ModerationReport,
  MonthlyRelease,
  NotificationItem,
  NotificationPrefs,
  PersonalRecipe,
  RoadmapItem,
  ServiceStatus,
} from '../types';

/* 1. Fresh From Mom's Kitchen (Monthly Updates) */
export const MonthlyUpdatesView: React.FC<{
  releases: MonthlyRelease[];
}> = ({ releases }) => (
  <div className="max-w-4xl space-y-10 pb-20">
    <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
      <p className="text-xs text-neutral-500">Monthly release notes & scheduled expansions</p>
      <h1 className="mt-1 font-serif text-4xl font-medium">Fresh From Mom’s Kitchen</h1>
      <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
        Every month we highlight new traditional dishes, featured countries, and community cooking challenges. Note: automated background monthly publishing requires a connected backend scheduler & database.
      </p>
    </header>

    <div className="space-y-6">
      {releases.map((rel) => (
        <article key={rel.id} className="rounded-2xl border border-neutral-200 p-6 dark:border-neutral-800">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
            <span>{rel.month} · Release date {rel.publishDate}</span>
            <span className="font-mono uppercase tracking-wider">{rel.status}</span>
          </div>
          <h2 className="mt-2 font-serif text-2xl font-medium">{rel.title}</h2>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{rel.summary}</p>
          <dl className="mt-5 grid gap-4 border-t border-neutral-200 pt-4 text-xs sm:grid-cols-3 dark:border-neutral-800">
            <div>
              <dt className="font-medium text-neutral-900 dark:text-neutral-100">Featured recipes</dt>
              <dd className="mt-1 text-neutral-600 dark:text-neutral-400">{rel.newRecipes.join(' · ')}</dd>
            </div>
            <div>
              <dt className="font-medium text-neutral-900 dark:text-neutral-100">Countries</dt>
              <dd className="mt-1 text-neutral-600 dark:text-neutral-400">{rel.newCountries.join(' · ')}</dd>
            </div>
            <div>
              <dt className="font-medium text-neutral-900 dark:text-neutral-100">Monthly challenge</dt>
              <dd className="mt-1 text-neutral-600 dark:text-neutral-400">{rel.challengeTitle}</dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  </div>
);

/* 2. Feedback, Support & Public Roadmap */
export const FeedbackAndRoadmapView: React.FC<{
  feedbackList: FeedbackEntry[];
  roadmap: RoadmapItem[];
  serviceStatus?: ServiceStatus | null;
  onSubmitFeedback: (entry: Omit<FeedbackEntry, 'id' | 'createdAt' | 'status'>) => void;
  onVoteRoadmap: (id: string) => void;
}> = ({ feedbackList, roadmap, serviceStatus, onSubmitFeedback, onVoteRoadmap }) => {
  const recipient = serviceStatus?.feedbackRecipient || 'barok8105@gmail.com';
  const emailConfigured = Boolean(serviceStatus?.emailServiceConfigured);

  const [name, setName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [type, setType] = useState<FeedbackEntry['type']>('feedback');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    kind: 'delivered' | 'not_configured' | 'error';
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactEmail.trim() || !details.trim()) return;

    const finalSubject = subject.trim() || `${type.charAt(0).toUpperCase() + type.slice(1)} from ${name.trim()}`;
    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch('/api/feedback/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: contactEmail.trim(),
          category: type,
          subject: finalSubject,
          message: details.trim(),
        }),
      });
      const data = (await res.json()) as {
        delivered?: boolean;
        configured?: boolean;
        message?: string;
        error?: string;
      };

      if (res.ok && data.delivered) {
        onSubmitFeedback({
          type,
          name: name.trim(),
          subject: finalSubject,
          details: details.trim(),
          contactEmail: contactEmail.trim(),
          deliveryStatus: 'delivered',
        });
        setResult({
          kind: 'delivered',
          message: data.message || `Thank you! Your message has been sent to ${recipient}.`,
        });
        setName('');
        setContactEmail('');
        setSubject('');
        setDetails('');
      } else if (res.status === 503 || data.configured === false) {
        onSubmitFeedback({
          type,
          name: name.trim(),
          subject: finalSubject,
          details: details.trim(),
          contactEmail: contactEmail.trim(),
          deliveryStatus: 'not_configured',
        });
        setResult({
          kind: 'not_configured',
          message:
            data.message ||
            `Your message was NOT emailed because EmailJS or FormSubmit is not configured yet on the server. A copy was saved locally below. You can also send it directly to ${recipient}.`,
        });
      } else {
        onSubmitFeedback({
          type,
          name: name.trim(),
          subject: finalSubject,
          details: details.trim(),
          contactEmail: contactEmail.trim(),
          deliveryStatus: 'failed',
        });
        setResult({
          kind: 'error',
          message:
            data.error ||
            data.message ||
            `Email delivery failed. Your message was saved locally and you can try emailing ${recipient} directly.`,
        });
      }
    } catch {
      onSubmitFeedback({
        type,
        name: name.trim(),
        subject: finalSubject,
        details: details.trim(),
        contactEmail: contactEmail.trim(),
        deliveryStatus: 'failed',
      });
      setResult({
        kind: 'error',
        message: `Could not reach the server to send email. Your copy was saved locally below.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoHref = `mailto:${recipient}?subject=${encodeURIComponent(
    subject.trim() || `Mom’s Hand ${type}`
  )}&body=${encodeURIComponent(
    `Name: ${name}\nEmail: ${contactEmail}\nCategory: ${type}\n\n${details}`
  )}`;

  return (
    <div className="space-y-12 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">
          Direct contact: {recipient} · Help shape Mom’s Hand worldwide
        </p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Feedback & Contact</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Send feedback, suggestions, bug reports, complaints, or recipe requests to{' '}
          <a href={`mailto:${recipient}`} className="font-medium underline underline-offset-4">
            {recipient}
          </a>
          . We never pretend a message was emailed when delivery is not configured.
        </p>

        {!emailConfigured && (
          <div className="mt-4 flex max-w-3xl items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1 leading-relaxed">
              <p className="font-semibold">
                External email delivery setup required for automatic sending
              </p>
              <p>
                Configure either <strong>EmailJS</strong> (<code>EMAILJS_SERVICE_ID</code>,{' '}
                <code>EMAILJS_TEMPLATE_ID</code>, <code>EMAILJS_PUBLIC_KEY</code>) or{' '}
                <strong>FormSubmit</strong> (<code>FORMSUBMIT_ENABLED=true</code>, then confirm
                the one-time activation email sent to <strong>{recipient}</strong>). Until then,
                submissions are recorded locally only and not emailed automatically.
              </p>
            </div>
          </div>
        )}
      </header>

      <div className="grid gap-10 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <h2 className="font-serif text-2xl font-medium">Send a message</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-neutral-600 dark:text-neutral-400">
                Your name *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setResult(null);
                }}
                placeholder="e.g., Selamawit"
                className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-600 dark:text-neutral-400">
                Your email *
              </label>
              <input
                required
                type="email"
                value={contactEmail}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  setResult(null);
                }}
                placeholder="you@example.com"
                className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-neutral-600 dark:text-neutral-400">
              Category *
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as FeedbackEntry['type'])}
              className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            >
              <option value="feedback">General Feedback</option>
              <option value="suggestion">Suggestion</option>
              <option value="bug">Bug Report</option>
              <option value="complaint">Complaint</option>
              <option value="recipe">Suggest a recipe</option>
              <option value="country">Request a country</option>
              <option value="language">Request a language</option>
              <option value="feature">Suggest a feature</option>
              <option value="support">Contact support</option>
            </select>
          </div>

          <input
            type="text"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setResult(null);
            }}
            placeholder="Optional subject (e.g., Add Somali Canjeero)"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />

          <textarea
            required
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              setResult(null);
            }}
            rows={4}
            placeholder="Write your feedback, suggestion, bug report, or complaint..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />

          <div className="flex flex-col gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Sending...' : 'Submit feedback'}
            </button>

            <a
              href={mailtoHref}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900"
            >
              <Mail className="h-3.5 w-3.5" />
              Open in email app ({recipient})
            </a>
          </div>

          {result && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                result.kind === 'delivered'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200'
                  : result.kind === 'not_configured'
                  ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200'
                  : 'border-red-300 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/35 dark:text-red-200'
              }`}
            >
              {result.kind === 'delivered' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{result.message}</span>
            </div>
          )}
        </form>

        {/* Public Roadmap: You Asked, We're Cooking */}
        <div className="space-y-8 lg:col-span-7">
          <section>
            <h2 className="font-serif text-2xl font-medium">You Asked, We’re Cooking</h2>
            <p className="mt-1 text-xs text-neutral-500">
              Community roadmap showing selected requests, planned features, and upcoming updates.
            </p>
            <div className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-800">
              {roadmap.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="text-xs text-neutral-500">
                      {item.category} ·{' '}
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {item.stage}
                      </span>
                    </p>
                    <h3 className="mt-1 font-serif text-lg font-medium">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onVoteRoadmap(item.id)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-xs font-mono tabular-nums hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {item.votes}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {feedbackList.length > 0 && (
            <section className="border-t border-neutral-200 pt-6 dark:border-neutral-800">
              <h3 className="font-serif text-xl font-medium">
                Saved submissions ({feedbackList.length})
              </h3>
              <div className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-800">
                {feedbackList.map((f) => (
                  <div key={f.id} className="py-3 text-xs">
                    <p className="font-mono uppercase tracking-wider text-neutral-500">
                      {f.type} ·{' '}
                      {f.deliveryStatus === 'delivered'
                        ? `Sent to ${recipient}`
                        : f.deliveryStatus === 'not_configured'
                        ? 'Local only (email not configured)'
                        : f.deliveryStatus === 'failed'
                        ? 'Email delivery failed (saved locally)'
                        : f.status}{' '}
                      · {f.createdAt}
                    </p>
                    <p className="mt-1 text-sm font-medium">{f.subject}</p>
                    <p className="mt-0.5 text-neutral-600 dark:text-neutral-400">{f.details}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. Notifications & Preferences */
export const NotificationsView: React.FC<{
  notifications: NotificationItem[];
  prefs: NotificationPrefs;
  onUpdatePrefs: (next: NotificationPrefs) => void;
  onMarkAllRead: () => void;
}> = ({ notifications, prefs, onUpdatePrefs, onMarkAllRead }) => {
  const [pushNote, setPushNote] = useState<string | null>(null);

  const requestBrowserPermission = async () => {
    if (typeof Notification === 'undefined') {
      setPushNote('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    onUpdatePrefs({ ...prefs, browserPushRequested: perm === 'granted' });
    setPushNote(
      perm === 'granted'
        ? 'Browser permission granted for local alerts.'
        : 'Permission declined. In-app alerts remain active.'
    );
  };

  return (
    <div className="max-w-3xl space-y-10 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">Manage alerts & release preferences</p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Notifications</h1>
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          className="h-9 rounded-lg border border-neutral-300 px-3 text-xs font-medium dark:border-neutral-700"
        >
          Mark all read
        </button>
      </header>

      <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-900/50">
        <h2 className="font-medium">Notification preferences</h2>
        <div className="mt-4 space-y-3 text-sm">
          {(
            [
              ['newRecipes', 'Newly published recipes'],
              ['monthlyUpdates', 'Monthly Fresh From Mom’s Kitchen updates'],
              ['newCountries', 'New featured countries'],
              ['newLanguages', 'New interface & recipe languages'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between gap-3">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => onUpdatePrefs({ ...prefs, [key]: e.target.checked })}
                className="h-4 w-4 accent-neutral-950 dark:accent-neutral-100"
              />
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={requestBrowserPermission}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950"
          >
            <Bell className="h-3.5 w-3.5" />
            Enable browser alerts
          </button>
          <span className="text-xs text-neutral-500">
            {pushNote ?? 'Background push delivery requires external push keys (VAPID/FCM).'}
          </span>
        </div>
      </section>

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {notifications.map((n) => (
          <div key={n.id} className={`py-4 ${n.read ? 'opacity-65' : ''}`}>
            <p className="font-mono text-xs text-neutral-500 uppercase tracking-wider">
              {n.category} · {n.createdAt} {!n.read && '· New'}
            </p>
            <h3 className="mt-1 font-medium">{n.title}</h3>
            <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">{n.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 4. Admin Dashboard (RBAC-Gated Global Management Console) */
export const AdminDashboardView: React.FC<{
  currentUser: import('../types').LocalUserProfile | null;
  users: import('../types').LocalUserProfile[];
  allRecipes: import('../types').Recipe[];
  customRecipes: import('../types').Recipe[];
  photoSubmissions: import('../types').PhotoSubmission[];
  rewardClaims: import('../types').RewardClaim[];
  securityEvents: import('../types').SecurityEvent[];
  releases: MonthlyRelease[];
  pendingRecipes: PersonalRecipe[];
  reports: ModerationReport[];
  feedbackList: FeedbackEntry[];
  onCreateRelease: (r: Omit<MonthlyRelease, 'id'>) => void;
  onApproveRecipe: (id: string) => void;
  onResolveReport: (id: string) => void;
  onReviewPhoto: (id: string, decision: 'approved' | 'rejected', adminNote: string) => void;
  onReviewReward: (id: string, status: 'approved' | 'rejected' | 'paid', paymentReference?: string, adminNote?: string) => void;
  onAddCatalogRecipe: (recipe: import('../types').Recipe) => void;
  onDeleteCatalogRecipe: (id: string) => void;
  onToggleUserAdmin: (userId: string) => void;
  onOpenAccount: () => void;
}> = ({
  currentUser,
  users,
  allRecipes,
  customRecipes,
  photoSubmissions,
  rewardClaims,
  securityEvents,
  releases,
  pendingRecipes,
  reports,
  feedbackList,
  onCreateRelease,
  onApproveRecipe,
  onResolveReport,
  onReviewPhoto,
  onReviewReward,
  onAddCatalogRecipe,
  onDeleteCatalogRecipe,
  onToggleUserAdmin,
  onOpenAccount,
}) => {
  const [tab, setTab] = useState<
    'photos' | 'fraud' | 'rewards' | 'catalog' | 'recipes' | 'users' | 'security' | 'feedback' | 'releases'
  >('photos');

  const [month, setMonth] = useState('February 2027');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [newRecipes, setNewRecipes] = useState('');
  const [newCountries, setNewCountries] = useState('');
  const [challengeTitle, setChallengeTitle] = useState('');
  const [status, setStatus] = useState<'draft' | 'scheduled' | 'published'>('scheduled');

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [payoutRefs, setPayoutRefs] = useState<Record<string, string>>({});
  const [payoutErrors, setPayoutErrors] = useState<Record<string, string>>({});

  // New verified catalog dish form
  const [dishTitle, setDishTitle] = useState('');
  const [dishCountry, setDishCountry] = useState('ET');
  const [dishCountryName, setDishCountryName] = useState('Ethiopia');
  const [dishContinent, setDishContinent] = useState<import('../types').Continent>('Africa');
  const [dishSummary, setDishSummary] = useState('');
  const [dishHistory, setDishHistory] = useState('');
  const [dishIngredients, setDishIngredients] = useState('');
  const [dishSteps, setDishSteps] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);

  if (!currentUser || !(currentUser.isAdmin || currentUser.role === 'admin')) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-16 text-center">
        <div className="rounded-3xl border border-neutral-200 bg-neutral-50 p-10 dark:border-neutral-800 dark:bg-neutral-900/50">
          <AlertCircle className="mx-auto h-10 w-10 text-neutral-500" />
          <h1 className="mt-4 font-serif text-3xl font-medium">Admin Access Restricted</h1>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            This dashboard requires role-based <strong>admin</strong> permissions. In production, roles are enforced server-side via Supabase Auth &amp; Row Level Security (<code className="font-mono text-xs">/supabase/schema.sql</code>).
          </p>
          <p className="mt-2 text-xs text-neutral-500">
            In local preview mode, the first profile created in Account &amp; Security is assigned the workspace admin role.
          </p>
          <button
            type="button"
            onClick={onOpenAccount}
            className="mt-6 h-11 rounded-xl bg-neutral-950 px-6 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Go to Account &amp; Sign In
          </button>
        </div>
      </div>
    );
  }

  const pendingPhotos = photoSubmissions.filter((s) => s.status === 'pending_review');
  const flaggedPhotos = photoSubmissions.filter(
    (s) => s.verification.duplicateDetected || s.verification.suspiciousFlags.length > 0
  );
  const countriesCovered = new Set(allRecipes.map((r) => r.countryCode)).size;

  const handleExportCatalog = () => {
    const blob = new Blob([JSON.stringify(customRecipes, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moms-hand-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCatalog = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setImportMsg('Import file must be a JSON array of Recipe objects.');
          return;
        }
        let added = 0;
        for (const item of parsed) {
          if (item && typeof item.title === 'string' && typeof item.countryCode === 'string') {
            onAddCatalogRecipe({
              ...item,
              id: item.id || `cat-${Date.now()}-${added}`,
              slug: item.slug || `cat-${Date.now()}-${added}`,
              plateTheme: item.plateTheme || {
                bgFrom: '#1c1917',
                bgTo: '#3b332c',
                accent: '#f5efe6',
                monogram: String(item.countryCode).slice(0, 2).toUpperCase(),
                motif: 'pot',
              },
              dietaryTags: Array.isArray(item.dietaryTags) ? item.dietaryTags : [],
              allergens: Array.isArray(item.allergens) ? item.allergens : [],
              ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
              instructions: Array.isArray(item.instructions) ? item.instructions : [],
              substitutions: Array.isArray(item.substitutions) ? item.substitutions : [],
              tips: Array.isArray(item.tips) ? item.tips : [],
              commonMistakes: Array.isArray(item.commonMistakes) ? item.commonMistakes : [],
              foodSafety: item.foodSafety || 'Cook all meats and eggs to safe internal temperatures.',
            });
            added++;
          }
        }
        setImportMsg(`Imported ${added} catalog recipe(s).`);
      } catch {
        setImportMsg('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">
          RBAC Verified: {currentUser.name} ({currentUser.role || 'admin'}) · {currentUser.authMode === 'supabase' ? 'Supabase Auth' : 'Local Admin Workspace'}
        </p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Admin Dashboard</h1>
        <p className="mt-2 max-w-3xl text-sm text-neutral-600 dark:text-neutral-400">
          Review food photo proofs, monitor duplicate/fraud flags, manage World Food Explorer 500 ETB reward claims manually, curate the 975-dish global catalog, manage users &amp; security events, and review feedback.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['Pending photo proofs', pendingPhotos.length],
          ['Fraud / duplicate flags', flaggedPhotos.length],
          ['Reward claims', rewardClaims.length],
          ['Verified catalog', `${allRecipes.length} / 975`],
          ['Security events', securityEvents.length],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
            <p className="text-[11px] text-neutral-500">{label}</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums">{val}</p>
          </div>
        ))}
      </div>

      {/* 9 RBAC Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-neutral-200 pb-3 dark:border-neutral-800">
        {(
          [
            ['photos', `Photo Review (${pendingPhotos.length})`],
            ['fraud', `Fraud Monitor (${flaggedPhotos.length})`],
            ['rewards', `Rewards (${rewardClaims.length})`],
            ['catalog', 'Food DB (975 Goal)'],
            ['recipes', 'Add Dish & Countries'],
            ['users', `Users (${users.length})`],
            ['security', `Security (${securityEvents.length})`],
            ['feedback', `Feedback (${feedbackList.length})`],
            ['releases', 'Releases & Reports'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              tab === id
                ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                : 'border border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. Photo Review & Challenge Verification */}
      {tab === 'photos' && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">Photo Submission Review &amp; Challenge Verification</h2>
          {photoSubmissions.length === 0 ? (
            <p className="text-sm text-neutral-500">No photo proof submissions queued yet.</p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {photoSubmissions.map((s) => (
                <div key={s.id} className="rounded-2xl border border-neutral-200 p-4 space-y-3 text-xs dark:border-neutral-800">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono uppercase text-[10px] text-neutral-500">
                        {s.userName} · {s.countryName} ({s.countryCode}) · {s.submittedAt}
                      </p>
                      <h3 className="font-serif text-xl font-medium">{s.recipeTitle}</h3>
                    </div>
                    <span className="font-mono uppercase rounded px-2 py-0.5 text-[10px] border border-neutral-300 dark:border-neutral-700">
                      {s.status.replace('_', ' ')}
                    </span>
                  </div>
                  <img src={s.photoDataUrl} alt={s.recipeTitle} className="h-44 w-full rounded-xl object-cover" />
                  <p>
                    <strong>AI Check:</strong>{' '}
                    {s.verification.aiAvailable
                      ? `${s.verification.matchScore}/100 (${s.verification.confidence}) — ${s.verification.observedFood}`
                      : 'Unavailable (manual check required)'}
                  </p>
                  {s.verification.duplicateDetected && (
                    <p className="font-semibold text-red-700 dark:text-red-300">DUPLICATE SHA-256 HASH DETECTED</p>
                  )}
                  {s.verification.suspiciousFlags.length > 0 && (
                    <p className="text-amber-800 dark:text-amber-300">Flags: {s.verification.suspiciousFlags.join(' · ')}</p>
                  )}
                  <input
                    type="text"
                    value={reviewNotes[s.id] ?? ''}
                    onChange={(e) => setReviewNotes((p) => ({ ...p, [s.id]: e.target.value }))}
                    placeholder="Optional admin feedback note..."
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 dark:border-neutral-700 dark:bg-neutral-950"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onReviewPhoto(s.id, 'approved', reviewNotes[s.id] || 'Verified by admin')}
                      className="h-9 flex-1 rounded-lg bg-emerald-700 font-medium text-white hover:opacity-90"
                    >
                      Approve Stamp
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewPhoto(s.id, 'rejected', reviewNotes[s.id] || 'Photo could not be verified')}
                      className="h-9 flex-1 rounded-lg border border-red-400 font-medium text-red-700 dark:text-red-300"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2. Fraud Monitoring */}
      {tab === 'fraud' && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">Duplicate-Image &amp; Fraud Monitoring</h2>
          {flaggedPhotos.length === 0 ? (
            <p className="text-sm text-neutral-500">Zero suspicious or duplicate image submissions flagged.</p>
          ) : (
            <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {flaggedPhotos.map((s) => (
                <div key={s.id} className="p-4 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      {s.recipeTitle} ({s.countryName}) — submitted by {s.userName}
                    </p>
                    <span className="font-mono text-[10px] uppercase text-red-700 dark:text-red-300">
                      {s.verification.duplicateDetected ? 'Duplicate Hash' : 'Suspicious Flag'}
                    </span>
                  </div>
                  <p className="text-neutral-600 dark:text-neutral-400">{s.verification.suspiciousFlags.join(' · ')}</p>
                  <p className="font-mono text-[10px] text-neutral-400 truncate">SHA-256: {s.sha256Hash}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Rewards Management (One-Time 500 ETB Manual Workflow) */}
      {tab === 'rewards' && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">World Food Explorer Rewards (One-Time 500 ETB)</h2>
          <p className="text-xs text-neutral-500">
            Official rule: one single 500 ETB reward per eligible account after &gt;100 admin-approved unique countries (101+). Not paid per country and not repeated every 100 countries. Payments are NEVER sent automatically — enter a genuine external payout receipt reference before marking Paid. Once marked Paid, the claim is permanently locked.
          </p>
          {rewardClaims.length === 0 ? (
            <p className="text-sm text-neutral-500">No 500 ETB reward applications submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {rewardClaims.map((c) => {
                const isPaid = c.status === 'paid';
                const currentRef = (payoutRefs[c.id] ?? c.paymentReference ?? '').trim();
                return (
                  <div key={c.id} className="rounded-2xl border border-neutral-200 p-4 text-xs space-y-2.5 dark:border-neutral-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-sm">{c.userName} ({c.userEmail})</p>
                        <p className="text-neutral-500">
                          {c.verifiedCount} approved unique countries · {c.rewardAmountEtb} ETB (one-time) · Contact: {c.contactNote}
                        </p>
                      </div>
                      <span
                        className={`font-mono uppercase rounded border px-2 py-0.5 text-[10px] ${
                          isPaid
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                            : c.status === 'rejected'
                            ? 'border-red-400 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                            : ''
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    {isPaid ? (
                      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200">
                        Paid on {c.paidAt || c.updatedAt} · Verified Ref: <span className="font-mono">{c.paymentReference}</span> — Account permanently locked from further claims.
                      </div>
                    ) : (
                      <>
                        <input
                          type="text"
                          value={payoutRefs[c.id] ?? c.paymentReference ?? ''}
                          onChange={(e) => {
                            setPayoutRefs((p) => ({ ...p, [c.id]: e.target.value }));
                            setPayoutErrors((p) => ({ ...p, [c.id]: '' }));
                          }}
                          placeholder="Verified external payout reference ID (required to mark Paid)"
                          className="h-9 w-full max-w-md rounded-lg border border-neutral-300 bg-white px-3 dark:border-neutral-700 dark:bg-neutral-950"
                        />
                        {payoutErrors[c.id] && (
                          <p className="text-red-700 dark:text-red-300 font-medium">{payoutErrors[c.id]}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onReviewReward(
                                c.id,
                                'approved',
                                currentRef || undefined,
                                'Passport verified and approved by administrator'
                              )
                            }
                            className="rounded-lg bg-neutral-950 px-3 py-1.5 text-white dark:bg-neutral-100 dark:text-neutral-950"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentRef) {
                                setPayoutErrors((p) => ({
                                  ...p,
                                  [c.id]:
                                    'Enter a genuine external payout receipt reference before marking Paid. Blank confirmations are blocked.',
                                }));
                                return;
                              }
                              onReviewReward(
                                c.id,
                                'paid',
                                currentRef,
                                'External 500 ETB payout verified and recorded manually — one-time reward closed'
                              );
                            }}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-white"
                          >
                            Mark Paid Manually
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onReviewReward(
                                c.id,
                                'rejected',
                                undefined,
                                'Verification requirements not met'
                              )
                            }
                            className="rounded-lg border border-red-400 px-3 py-1.5 text-red-700 dark:text-red-300"
                          >
                            Reject
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 4. Global Food Database Coverage & JSON Import/Export */}
      {tab === 'catalog' && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">Global Food Database Coverage</h2>
          <div className="grid gap-4 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <p className="text-neutral-500">Published authentic dishes</p>
              <p className="mt-1 font-mono text-3xl font-medium">{allRecipes.length} <span className="text-sm text-neutral-400">/ 975</span></p>
            </div>
            <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <p className="text-neutral-500">Countries with 1+ verified dish</p>
              <p className="mt-1 font-mono text-3xl font-medium">{countriesCovered} <span className="text-sm text-neutral-400">/ 195</span></p>
            </div>
            <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <p className="text-neutral-500">Admin-added custom dishes</p>
              <p className="mt-1 font-mono text-3xl font-medium">{customRecipes.length}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportCatalog}
              className="h-10 rounded-lg border border-neutral-300 px-4 text-xs font-medium dark:border-neutral-700"
            >
              Export Admin Catalog JSON
            </button>
            <label className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-neutral-950 px-4 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950">
              Import Verified Dishes JSON
              <input type="file" accept="application/json" onChange={(e) => handleImportCatalog(e.target.files?.[0])} className="hidden" />
            </label>
            {importMsg && <span className="text-xs text-neutral-600 dark:text-neutral-400">{importMsg}</span>}
          </div>

          {customRecipes.length > 0 && (
            <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 text-xs dark:divide-neutral-800 dark:border-neutral-800">
              {customRecipes.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 p-3">
                  <span><strong>{r.title}</strong> ({r.countryName})</span>
                  <button
                    type="button"
                    onClick={() => onDeleteCatalogRecipe(r.id)}
                    className="text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. Country & Recipe Management */}
      {tab === 'recipes' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!dishTitle.trim()) return;
            onAddCatalogRecipe({
              id: `cat-${Date.now()}`,
              slug: `cat-${dishTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
              title: dishTitle.trim(),
              countryCode: dishCountry.trim().toUpperCase().slice(0, 2),
              countryName: dishCountryName.trim(),
              continent: dishContinent,
              category: 'Dinner',
              difficulty: 'Intermediate',
              prepMinutes: 20,
              cookMinutes: 40,
              servings: 4,
              summary: dishSummary.trim() || `Traditional dish from ${dishCountryName.trim()}.`,
              culturalHistory: dishHistory.trim() || `Authentic regional specialty from ${dishCountryName.trim()}.`,
              season: 'All Year',
              plateTheme: {
                bgFrom: '#1c1917',
                bgTo: '#3d342b',
                accent: '#f5efe6',
                monogram: dishCountry.slice(0, 2).toUpperCase(),
                motif: 'pot',
              },
              dietaryTags: [],
              allergens: [],
              estimatedBudgetTier: 'Moderate',
              ingredients: dishIngredients
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l) => ({ name: l, amount: 1, unit: 'portion' })),
              instructions: dishSteps
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l) => ({ instruction: l })),
              substitutions: [],
              tips: [],
              commonMistakes: [],
              foodSafety: 'Follow safe kitchen hygiene and cook all proteins thoroughly.',
              sourceLabel: 'Admin Curated Entry',
              status: 'published',
            });
            setDishTitle('');
            setDishSummary('');
            setDishHistory('');
            setDishIngredients('');
            setDishSteps('');
          }}
          className="max-w-2xl space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <h2 className="font-serif text-xl font-medium">Add Authentic Traditional Dish</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input required value={dishTitle} onChange={(e) => setDishTitle(e.target.value)} placeholder="Dish title" className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm sm:col-span-2 dark:border-neutral-700 dark:bg-neutral-950" />
            <input required value={dishCountry} onChange={(e) => setDishCountry(e.target.value)} placeholder="Code (e.g. KE)" maxLength={2} className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm uppercase dark:border-neutral-700 dark:bg-neutral-950" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required value={dishCountryName} onChange={(e) => setDishCountryName(e.target.value)} placeholder="Country name" className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
            <select value={dishContinent} onChange={(e) => setDishContinent(e.target.value as import('../types').Continent)} className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950">
              {(['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'] as const).map((ct) => (
                <option key={ct} value={ct}>{ct}</option>
              ))}
            </select>
          </div>
          <input value={dishSummary} onChange={(e) => setDishSummary(e.target.value)} placeholder="Short authentic summary" className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
          <textarea value={dishHistory} onChange={(e) => setDishHistory(e.target.value)} rows={2} placeholder="Verified cultural & historical background..." className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
          <textarea value={dishIngredients} onChange={(e) => setDishIngredients(e.target.value)} rows={3} placeholder="Ingredients (one per line)" className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
          <textarea value={dishSteps} onChange={(e) => setDishSteps(e.target.value)} rows={3} placeholder="Step-by-step instructions (one step per line)" className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
          <button type="submit" className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950">
            Publish Verified Dish to Catalog
          </button>
        </form>
      )}

      {/* 6. User Management */}
      {tab === 'users' && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">User Management ({users.length})</h2>
          <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 text-xs dark:divide-neutral-800 dark:border-neutral-800">
            {users.map((u) => {
              const verifiedForUser = new Set(
                photoSubmissions.filter((s) => s.userId === u.id && s.status === 'approved').map((s) => s.countryCode)
              ).size;
              return (
                <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-sm">{u.name} <span className="text-neutral-500">({u.email})</span></p>
                    <p className="text-neutral-500">
                      Role: <span className="font-mono uppercase">{u.role || (u.isAdmin ? 'admin' : 'member')}</span> · {verifiedForUser} verified countries · Joined {u.createdAt}
                    </p>
                  </div>
                  {u.id !== currentUser.id && (
                    <button
                      type="button"
                      onClick={() => onToggleUserAdmin(u.id)}
                      className="rounded-lg border border-neutral-300 px-3 py-1.5 dark:border-neutral-700"
                    >
                      {u.isAdmin ? 'Revoke Admin' : 'Make Admin'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. Account Security Monitoring */}
      {tab === 'security' && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">Account Security Monitoring</h2>
          {securityEvents.length === 0 ? (
            <p className="text-sm text-neutral-500">No security events logged yet.</p>
          ) : (
            <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 text-xs dark:divide-neutral-800 dark:border-neutral-800">
              {securityEvents.slice(0, 40).map((ev) => (
                <div key={ev.id} className="flex flex-wrap items-start justify-between gap-3 p-3">
                  <div>
                    <p className="font-medium">{ev.details}</p>
                    <p className="text-neutral-500">
                      {ev.email || 'Unknown user'} · {ev.deviceLabel} · {ev.createdAt}
                    </p>
                  </div>
                  <span
                    className={`font-mono uppercase rounded px-2 py-0.5 text-[10px] ${
                      ev.severity === 'high'
                        ? 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
                        : ev.severity === 'warning'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                        : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    {ev.eventType.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 8. Feedback Management */}
      {tab === 'feedback' && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">Feedback Management (barok8105@gmail.com)</h2>
          {feedbackList.length === 0 ? (
            <p className="text-sm text-neutral-500">No feedback tickets yet.</p>
          ) : (
            <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 text-xs dark:divide-neutral-800 dark:border-neutral-800">
              {feedbackList.map((f) => (
                <div key={f.id} className="p-4 space-y-1">
                  <p className="font-mono uppercase text-[10px] text-neutral-500">
                    {f.type} · {f.deliveryStatus || f.status} · {f.createdAt}
                  </p>
                  <p className="font-medium text-sm">{f.subject}</p>
                  <p className="text-neutral-600 dark:text-neutral-400">{f.details}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 9. Monthly Releases & Moderation Reports */}
      {tab === 'releases' && (
        <div className="grid gap-10 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) return;
              onCreateRelease({
                month: month.trim(),
                title: title.trim(),
                summary: summary.trim(),
                newRecipes: newRecipes.split(',').map((s) => s.trim()).filter(Boolean),
                newCountries: newCountries.split(',').map((s) => s.trim()).filter(Boolean),
                challengeTitle: challengeTitle.trim() || 'Monthly Community Challenge',
                status,
                publishDate: new Date().toISOString().slice(0, 10),
              });
              setTitle('');
              setSummary('');
              setNewRecipes('');
              setNewCountries('');
              setChallengeTitle('');
            }}
            className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/50"
          >
            <h2 className="font-serif text-xl font-medium">Schedule monthly update</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input type="text" value={month} onChange={(e) => setMonth(e.target.value)} placeholder="Month label" className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
              <select value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'scheduled' | 'published')} className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950">
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published (notify users)</option>
              </select>
            </div>
            <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Release title" className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} placeholder="Release notes summary..." className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
            <input type="text" value={newRecipes} onChange={(e) => setNewRecipes(e.target.value)} placeholder="New recipes (comma separated)" className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
            <input type="text" value={newCountries} onChange={(e) => setNewCountries(e.target.value)} placeholder="New countries (comma separated)" className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
            <input type="text" value={challengeTitle} onChange={(e) => setChallengeTitle(e.target.value)} placeholder="Monthly cooking challenge title" className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
            <button type="submit" className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950">
              Save monthly edition
            </button>
          </form>

          <div className="space-y-6">
            <section className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
              <h2 className="font-serif text-xl font-medium">Pending public recipes</h2>
              <div className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-800">
                {pendingRecipes.filter((r) => r.status === 'pending').length === 0 ? (
                  <p className="py-2 text-xs text-neutral-500">All community recipe submissions have been reviewed.</p>
                ) : (
                  pendingRecipes
                    .filter((r) => r.status === 'pending')
                    .map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                        <div>
                          <p className="font-medium">{r.title}</p>
                          <p className="text-neutral-500">{r.countryName} · By {r.authorName}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onApproveRecipe(r.id)}
                          className="rounded-lg bg-neutral-950 px-3 py-1.5 font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
                        >
                          Approve &amp; Publish
                        </button>
                      </div>
                    ))
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
              <h2 className="font-serif text-xl font-medium">Moderation reports</h2>
              <div className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-800">
                {reports.length === 0 ? (
                  <p className="py-2 text-xs text-neutral-500">No flagged items reported.</p>
                ) : (
                  reports.map((rep) => (
                    <div key={rep.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                      <div>
                        <p className="font-medium">{rep.targetLabel}</p>
                        <p className="text-neutral-500">{rep.targetType} · {rep.reason}</p>
                      </div>
                      {rep.resolved ? (
                        <span className="text-neutral-400">Resolved</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onResolveReport(rep.id)}
                          className="rounded-lg border border-neutral-300 px-3 py-1.5 dark:border-neutral-700"
                        >
                          Mark resolved
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
