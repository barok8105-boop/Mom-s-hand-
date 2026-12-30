import React, { useState } from 'react';
import { Bell, CheckCircle2, ThumbsUp } from 'lucide-react';
import {
  FeedbackEntry,
  ModerationReport,
  MonthlyRelease,
  NotificationItem,
  NotificationPrefs,
  PersonalRecipe,
  RoadmapItem,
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
  onSubmitFeedback: (entry: Omit<FeedbackEntry, 'id' | 'createdAt' | 'status'>) => void;
  onVoteRoadmap: (id: string) => void;
}> = ({ feedbackList, roadmap, onSubmitFeedback, onVoteRoadmap }) => {
  const [type, setType] = useState<FeedbackEntry['type']>('recipe');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-12 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Help shape Mom’s Hand worldwide</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Feedback & Support</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Suggest missing foods and countries, request a new language, report a bug, propose features, or contact support. Submissions save locally in this browser (cloud ticket email delivery requires external backend setup).
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!subject.trim() || !details.trim()) return;
            onSubmitFeedback({
              type,
              subject: subject.trim(),
              details: details.trim(),
              contactEmail: contactEmail.trim() || undefined,
            });
            setSubject('');
            setDetails('');
            setContactEmail('');
            setSaved(true);
          }}
          className="h-fit space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <h2 className="font-serif text-2xl font-medium">Send a request</h2>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as FeedbackEntry['type'])}
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          >
            <option value="recipe">Suggest a recipe</option>
            <option value="country">Request a country</option>
            <option value="language">Request a language</option>
            <option value="feature">Suggest a feature</option>
            <option value="bug">Report a bug</option>
            <option value="support">Contact support</option>
          </select>
          <input
            required
            type="text"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setSaved(false);
            }}
            placeholder="Short title (e.g., Add Somali Canjeero)"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <textarea
            required
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={4}
            placeholder="Share details, cultural context, or steps to reproduce a bug..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Optional email (stored locally only)"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Submit feedback
          </button>
          {saved && (
            <p className="inline-flex items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300">
              <CheckCircle2 className="h-4 w-4" />
              Saved! Your submission appears below and in the Admin view.
            </p>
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
                      {item.category} · <span className="font-medium text-neutral-800 dark:text-neutral-200">{item.stage}</span>
                    </p>
                    <h3 className="mt-1 font-serif text-lg font-medium">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">{item.description}</p>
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
                Your submitted requests ({feedbackList.length})
              </h3>
              <div className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-800">
                {feedbackList.map((f) => (
                  <div key={f.id} className="py-3 text-xs">
                    <p className="text-neutral-500 uppercase tracking-wider font-mono">
                      {f.type} · {f.status} · {f.createdAt}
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

/* 4. Admin Dashboard (Content Management & Moderation) */
export const AdminDashboardView: React.FC<{
  releases: MonthlyRelease[];
  pendingRecipes: PersonalRecipe[];
  reports: ModerationReport[];
  feedbackList: FeedbackEntry[];
  onCreateRelease: (r: Omit<MonthlyRelease, 'id'>) => void;
  onApproveRecipe: (id: string) => void;
  onResolveReport: (id: string) => void;
}> = ({
  releases,
  pendingRecipes,
  reports,
  feedbackList,
  onCreateRelease,
  onApproveRecipe,
  onResolveReport,
}) => {
  const [month, setMonth] = useState('February 2027');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [newRecipes, setNewRecipes] = useState('');
  const [newCountries, setNewCountries] = useState('');
  const [challengeTitle, setChallengeTitle] = useState('');
  const [status, setStatus] = useState<'draft' | 'scheduled' | 'published'>('scheduled');

  return (
    <div className="space-y-12 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Content scheduling · Review queue · Community moderation</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Admin Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Manage monthly editions, review public recipe submissions before publication, and resolve flagged reports. (Local browser workspace—multi-user admin RBAC requires connecting a cloud backend.)
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-4">
        {[
          ['Monthly releases', releases.length],
          ['Pending recipes', pendingRecipes.filter((r) => r.status === 'pending').length],
          ['Open reports', reports.filter((r) => !r.resolved).length],
          ['Feedback items', feedbackList.length],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
            <p className="text-xs text-neutral-500">{label}</p>
            <p className="mt-1 font-mono text-3xl font-medium tabular-nums">{val}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Schedule New Monthly Release */}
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

        {/* Moderation & Pending Queue */}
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
                        Approve & Publish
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
    </div>
  );
};
