import React, { useMemo, useState } from 'react';
import { Award, Flag, Globe, Lock, ShieldCheck, Upload } from 'lucide-react';
import {
  CommunityChallenge,
  Continent,
  PassportStamp,
  PersonalRecipe,
  Recipe,
} from '../types';
import { ACHIEVEMENT_BADGES } from '../data/seedContent';
import { COUNTRIES } from '../data/countries';
import { InteractiveWorldGlobe } from '../components/InteractiveWorldGlobe';
import { countryCodeToFlag } from '../lib/flags';
import {
  OFFICIAL_REWARD_AMOUNT_ETB,
  OFFICIAL_REWARD_MIN_COUNTRIES,
  OFFICIAL_REWARD_RULE_POINTS,
  REWARD_TIERS,
} from '../lib/authSecurity';

/* Community Kitchen */
export const CommunityKitchenView: React.FC<{
  challenges: CommunityChallenge[];
  publicRecipes: PersonalRecipe[];
  defaultAuthor: string;
  onAddChallengeEntry: (challengeId: string, author: string, dishName: string, note: string, photoDataUrl?: string) => void;
  onReportItem: (targetType: 'community_recipe' | 'challenge_entry', targetId: string, label: string) => void;
  onNavigateSecretBook: () => void;
}> = ({
  challenges,
  publicRecipes,
  defaultAuthor,
  onAddChallengeEntry,
  onReportItem,
  onNavigateSecretBook,
}) => {
  const [selectedChallengeId, setSelectedChallengeId] = useState(challenges[0]?.id ?? '');
  const [author, setAuthor] = useState(defaultAuthor || '');
  const [dishName, setDishName] = useState('');
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();

  const approvedPublic = publicRecipes.filter((r) => r.visibility === 'public' && r.status === 'published');

  const handlePhoto = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-12 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">Shared meals · Weekly challenges · Moderated space</p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Community Kitchen</h1>
          <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Celebrate dishes cooked in homes everywhere. Email addresses and private profile details are never displayed publicly.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateSecretBook}
          className="h-11 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
        >
          Publish a recipe
        </button>
      </header>

      {/* Guidelines */}
      <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-300">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          <strong>Community Guidelines & Safety:</strong> Respect every culinary tradition and origin story. Never post private addresses, phone numbers, or personal data of minors. Flag harmful, spam, or unsafe cooking advice using the Report button—our Admin dashboard tracks flagged entries for review.
        </p>
      </div>

      {/* Weekly Cooking Challenges */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-serif text-2xl font-medium">Weekly Cooking Challenges</h2>
          {challenges.map((ch) => (
            <div key={ch.id} className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-neutral-500">
                    {ch.countryFocus} · Deadline {ch.deadline} · {ch.participantsCount + ch.entries.length} cooked entries
                  </p>
                  <h3 className="mt-1 font-serif text-xl font-medium">{ch.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedChallengeId(ch.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    selectedChallengeId === ch.id
                      ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                      : 'border border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {selectedChallengeId === ch.id ? 'Selected' : 'Join'}
                </button>
              </div>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{ch.description}</p>

              {ch.entries.length > 0 && (
                <div className="mt-4 divide-y divide-neutral-200 border-t border-neutral-200 pt-2 dark:divide-neutral-800 dark:border-neutral-800">
                  {ch.entries.map((ent) => (
                    <div key={ent.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                      <div className="space-y-1">
                        <p className="font-medium text-neutral-900 dark:text-neutral-100">
                          {ent.dishName} <span className="font-normal text-neutral-500">by {ent.author} · {ent.createdAt}</span>
                        </p>
                        <p className="text-neutral-600 dark:text-neutral-400">{ent.note}</p>
                        {ent.photoDataUrl && (
                          <img src={ent.photoDataUrl} alt={ent.dishName} className="mt-2 h-28 w-40 rounded-lg object-cover" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onReportItem('challenge_entry', ent.id, `${ent.dishName} by ${ent.author}`)}
                        className="shrink-0 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                        aria-label="Report entry"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!dishName.trim() || !selectedChallengeId) return;
            onAddChallengeEntry(
              selectedChallengeId,
              author.trim() || 'Home Cook',
              dishName.trim(),
              note.trim(),
              photoDataUrl
            );
            setDishName('');
            setNote('');
            setPhotoDataUrl(undefined);
          }}
          className="h-fit space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <h3 className="font-serif text-xl font-medium">Share completed meal</h3>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="First name or kitchen nickname (public)"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <input
            required
            type="text"
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            placeholder="Dish you cooked"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Share a quick tip or family story..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950">
            <Upload className="h-3.5 w-3.5" />
            {photoDataUrl ? 'Meal photo attached' : 'Upload completed meal photo'}
            <input type="file" accept="image/*" onChange={(e) => handlePhoto(e.target.files?.[0])} className="hidden" />
          </label>
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Submit entry
          </button>
        </form>
      </section>

      {/* Approved Public User Recipes */}
      <section className="border-t border-neutral-200 pt-8 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">
          Published community recipes ({approvedPublic.length})
        </h2>
        {approvedPublic.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">
            Public submissions stay queued in the Admin Dashboard for moderation before appearing here.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approvedPublic.map((r) => (
              <div key={r.id} className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-neutral-500">
                    {r.countryName} · By {r.authorName}
                  </p>
                  <button
                    type="button"
                    onClick={() => onReportItem('community_recipe', r.id, r.title)}
                    className="text-neutral-400 hover:text-neutral-900"
                    aria-label="Report recipe"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h3 className="mt-1 font-serif text-lg font-medium">{r.title}</h3>
                {r.story && <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">{r.story}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* Digital World Food Passport */
export const KitchenPassportView: React.FC<{
  recipes: Recipe[];
  stamps: PassportStamp[];
  photoSubmissions: import('../types').PhotoSubmission[];
  rewardClaims: import('../types').RewardClaim[];
  currentUser: import('../types').LocalUserProfile | null;
  serviceStatus: import('../types').ServiceStatus | null;
  personalRecipeCount: number;
  passportPublic: boolean;
  onTogglePrivacy: () => void;
  onAddStamp: (recipe: Recipe, note?: string, photoDataUrl?: string) => void;
  onSubmitPhotoProof: (submission: import('../types').PhotoSubmission) => void;
  onSubmitRewardClaim: (contactNote: string) => void;
  onOpenRecipe: (id: string) => void;
  onOpenAccount: () => void;
  onOpenStatus: () => void;
}> = ({
  recipes,
  photoSubmissions,
  rewardClaims,
  currentUser,
  serviceStatus,
  personalRecipeCount,
  passportPublic,
  onTogglePrivacy,
  onSubmitPhotoProof,
  onSubmitRewardClaim,
  onOpenRecipe,
  onOpenAccount,
  onOpenStatus,
}) => {
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('ET');
  const [customDishName, setCustomDishName] = useState('');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();
  const [photoMime, setPhotoMime] = useState<string>('image/jpeg');
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    kind: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);

  const [destSearch, setDestSearch] = useState('');
  const [destFilter, setDestFilter] = useState<'all' | 'verified' | 'pending' | 'locked'>('all');
  const [contFilter, setContFilter] = useState<'All' | Continent>('All');
  const [rewardContactNote, setRewardContactNote] = useState('');
  const [rewardSubmitting, setRewardSubmitting] = useState(false);
  const [rewardMsg, setRewardMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [passportTab, setPassportTab] = useState<'map' | 'submit' | 'history' | 'rewards'>('map');

  const myUserId = currentUser?.id ?? 'guest-local';
  const mySubmissions = useMemo(
    () =>
      photoSubmissions.filter(
        (s) => s.userId === myUserId || (!currentUser && s.userId === 'guest-local')
      ),
    [photoSubmissions, myUserId, currentUser]
  );

  // Only ADMIN-APPROVED submissions count as verified countries for stamps & rewards
  const verifiedByCountry = useMemo(() => {
    const map = new Map<string, import('../types').PhotoSubmission>();
    for (const s of mySubmissions) {
      if (s.status === 'approved' && !map.has(s.countryCode)) {
        map.set(s.countryCode, s);
      }
    }
    return map;
  }, [mySubmissions]);

  const pendingCodes = useMemo(() => {
    const set = new Set<string>();
    for (const s of mySubmissions) {
      if (s.status === 'pending_review' && !verifiedByCountry.has(s.countryCode)) {
        set.add(s.countryCode);
      }
    }
    return set;
  }, [mySubmissions, verifiedByCountry]);

  const verifiedCodes = useMemo(() => new Set(verifiedByCountry.keys()), [verifiedByCountry]);
  const curatedCodes = useMemo(() => new Set(recipes.map((r) => r.countryCode)), [recipes]);
  const countryRecipes = useMemo(
    () => recipes.filter((r) => r.countryCode === selectedCountryCode),
    [recipes, selectedCountryCode]
  );
  const activeCountry = useMemo(
    () => COUNTRIES.find((c) => c.code === selectedCountryCode) ?? COUNTRIES[0],
    [selectedCountryCode]
  );

  const unlockedContinents = useMemo(() => {
    const set = new Set<Continent>();
    for (const code of verifiedCodes) {
      const c = COUNTRIES.find((x) => x.code === code);
      if (c) set.add(c.continent);
    }
    return set;
  }, [verifiedCodes]);

  const filteredCountries = useMemo(() => {
    const q = destSearch.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      if (contFilter !== 'All' && c.continent !== contFilter) return false;
      const isVer = verifiedCodes.has(c.code);
      const isPend = pendingCodes.has(c.code);
      if (destFilter === 'verified' && !isVer) return false;
      if (destFilter === 'pending' && !isPend) return false;
      if (destFilter === 'locked' && (isVer || isPend)) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.region.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [destSearch, destFilter, contFilter, verifiedCodes, pendingCodes]);

  const myRewardClaim = useMemo(
    () => rewardClaims.find((c) => c.userId === myUserId) ?? null,
    [rewardClaims, myUserId]
  );

  const verifiedCount = verifiedCodes.size;
  const progressToward101 = Math.min(verifiedCount, OFFICIAL_REWARD_MIN_COUNTRIES);
  const remainingCountries = Math.max(0, OFFICIAL_REWARD_MIN_COUNTRIES - verifiedCount);
  const rewardEligible = verifiedCount >= OFFICIAL_REWARD_MIN_COUNTRIES;
  const coveragePct = Math.min(100, Math.round((recipes.length / 975) * 1000) / 10);

  const eligibilityLabel =
    myRewardClaim?.status === 'paid'
      ? 'One-time reward already paid'
      : myRewardClaim
      ? 'Eligible — application recorded'
      : rewardEligible
      ? 'Eligible (101+ approved countries)'
      : `Not yet eligible (${remainingCountries} remaining)`;

  const applicationStatusLabel = !myRewardClaim
    ? rewardEligible
      ? 'Not submitted — ready to apply'
      : 'Not submitted (locked)'
    : myRewardClaim.status === 'pending'
    ? 'Submitted — under review'
    : myRewardClaim.status === 'approved'
    ? 'Approved'
    : myRewardClaim.status === 'rejected'
    ? 'Rejected'
    : 'Closed — Paid (one-time claimed)';

  const adminApprovalStatusLabel = !myRewardClaim
    ? rewardEligible
      ? 'Ready for administrator review once applied'
      : 'Awaiting 101 approved countries'
    : myRewardClaim.status === 'pending'
    ? 'Pending administrator approval'
    : myRewardClaim.status === 'approved' || myRewardClaim.status === 'paid'
    ? 'Approved by administrator'
    : 'Rejected by administrator';

  const paymentStatusLabel = !myRewardClaim
    ? 'Not applicable'
    : myRewardClaim.status === 'paid'
    ? `Paid${myRewardClaim.paymentReference ? ` (Ref: ${myRewardClaim.paymentReference})` : ''}`
    : myRewardClaim.status === 'approved'
    ? 'Not paid yet — awaiting genuine external payout'
    : myRewardClaim.status === 'rejected'
    ? 'Not eligible for payout'
    : 'Pending verification & approval (no payment sent)';

  const handleRewardApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || myRewardClaim || !rewardEligible) return;
    const contact = rewardContactNote.trim();
    if (!contact) {
      setRewardMsg({ kind: 'err', text: 'Please enter a non-sensitive contact preference (e.g., email address).' });
      return;
    }
    setRewardSubmitting(true);
    setRewardMsg(null);
    try {
      const res = await fetch('/api/rewards/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          verifiedCount,
          contactNote: contact,
          alreadyClaimed: Boolean(myRewardClaim),
        }),
      });
      const data = (await res.json()) as { allowed?: boolean; error?: string; message?: string };
      if (!res.ok || !data.allowed) {
        setRewardMsg({
          kind: 'err',
          text: data.error || 'Reward application could not be submitted. Please check your eligibility.',
        });
        return;
      }
      onSubmitRewardClaim(contact);
      setRewardContactNote('');
      setRewardMsg({
        kind: 'ok',
        text: data.message || 'Reward application submitted for administrator review. No payment has been sent automatically.',
      });
    } catch {
      setRewardMsg({
        kind: 'err',
        text: 'Could not reach the server to validate your reward claim. Please retry.',
      });
    } finally {
      setRewardSubmitting(false);
    }
  };

  const handlePhotoFile = (file?: File) => {
    setSubmitFeedback(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSubmitFeedback({ kind: 'err', text: 'Upload a JPEG, PNG, or WebP photograph only.' });
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setSubmitFeedback({ kind: 'err', text: 'Image must be 6 MB or smaller.' });
      return;
    }
    setPhotoMime(file.type);
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitFeedback(null);
    if (!photoDataUrl) {
      setSubmitFeedback({ kind: 'err', text: 'Please upload or take a photo of your finished dish first.' });
      return;
    }

    const chosenRecipe = countryRecipes.find((r) => r.id === selectedRecipeId);
    const dishTitle = chosenRecipe ? chosenRecipe.title : customDishName.trim();
    if (!dishTitle) {
      setSubmitFeedback({ kind: 'err', text: 'Select a traditional dish or enter the dish name you cooked.' });
      return;
    }

    setSubmitting(true);
    try {
      const knownHashes = photoSubmissions.map((s) => s.sha256Hash);
      const res = await fetch('/api/passport/verify-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: photoDataUrl,
          mimeType: photoMime,
          recipeTitle: dishTitle,
          countryCode: activeCountry.code,
          countryName: activeCountry.name,
          userId: myUserId,
          knownHashes,
        }),
      });
      const data = (await res.json()) as {
        sha256Hash?: string;
        verification?: import('../types').PhotoVerificationReport;
        error?: string;
      };
      if (!res.ok || !data.verification || !data.sha256Hash) {
        setSubmitFeedback({ kind: 'err', text: data.error || 'Could not screen photo right now.' });
        return;
      }

      const submission: import('../types').PhotoSubmission = {
        id: `proof-${Date.now()}`,
        userId: myUserId,
        userName: currentUser?.name || 'Local Cook',
        countryCode: activeCountry.code,
        countryName: activeCountry.name,
        recipeId: chosenRecipe?.id || `custom-${activeCountry.code.toLowerCase()}-${Date.now()}`,
        recipeTitle: dishTitle,
        photoDataUrl,
        sha256Hash: data.sha256Hash,
        note: note.trim() || undefined,
        verification: data.verification,
        status: 'pending_review',
        submittedAt: new Date().toISOString().slice(0, 10),
      };

      onSubmitPhotoProof(submission);
      setPhotoDataUrl(undefined);
      setNote('');
      setCustomDishName('');
      setSubmitFeedback({
        kind: data.verification.duplicateDetected || data.verification.suspiciousFlags.length > 0 ? 'warn' : 'ok',
        text: data.verification.duplicateDetected
          ? 'Submitted with DUPLICATE alert — flagged for Admin fraud review. Duplicate photos cannot unlock country stamps.'
          : 'Submitted for human Admin review! Your country stamp unlocks once an administrator approves the photo.',
      });
    } catch {
      setSubmitFeedback({ kind: 'err', text: 'Network error while screening photo proof. Please retry.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">
            {verifiedCount} verified · {pendingCodes.size} pending review · {COUNTRIES.length} destinations
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Digital World Food Passport</h1>
          <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Cook traditional dishes from every nation, upload photo proof for AI-assisted screening and human admin verification, unlock country stamps, and track World Food Explorer rewards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePrivacy}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-3.5 text-xs font-medium dark:border-neutral-700"
          >
            {passportPublic ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {passportPublic ? 'Passport visible' : 'Private Passport'}
          </button>
        </div>
      </header>

      {/* Honest Global Database & Private Storage Status Bar */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs dark:border-neutral-800 dark:bg-neutral-900/50">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              Global Food Catalog Progress
            </span>
            <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
              {recipes.length} / 975 verified target ({coveragePct}%)
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div className="h-full bg-neutral-950 dark:bg-neutral-100" style={{ width: `${Math.max(2, coveragePct)}%` }} />
          </div>
          <p className="mt-2 text-neutral-600 dark:text-neutral-400">
            {curatedCodes.size} countries currently have published human-authored recipes. Mom’s Hand never fabricates dishes or fake photos to inflate counts; admins can expand the archive via the Admin Catalog.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs dark:border-neutral-800 dark:bg-neutral-900/50">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              Photo Storage & Verification Mode
            </span>
            <button type="button" onClick={onOpenStatus} className="underline underline-offset-2 text-neutral-600 dark:text-neutral-400">
              Setup status
            </button>
          </div>
          <p className="mt-2 text-neutral-600 dark:text-neutral-400">
            {serviceStatus?.supabaseConfigured
              ? 'Connected to Supabase private bucket (`food-proof-photos`) with owner/admin signed access.'
              : 'Local preview mode: uploaded proof photos stay inside this browser and are screened by our server SHA-256 duplicate check + Gemini AI (if configured) before Admin review. Connect Supabase for encrypted cross-device storage.'}
          </p>
        </div>
      </div>

      {/* Clear Official Reward Conditions Notice Before Users Participate */}
      <div className="rounded-2xl border border-neutral-300 bg-white p-4 text-xs dark:border-neutral-700 dark:bg-neutral-950">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-neutral-950 dark:text-neutral-50">
            Virtual Challenges &amp; Official One-Time 500 ETB Reward Rule
          </p>
          <button
            type="button"
            onClick={() => setPassportTab('rewards')}
            className="font-medium underline underline-offset-2 text-neutral-700 dark:text-neutral-300"
          >
            View Reward Dashboard
          </button>
        </div>
        <p className="mt-1.5 leading-relaxed text-neutral-600 dark:text-neutral-400">
          Complete challenges <strong>virtually from anywhere</strong> — prepare a traditional dish and upload an original photo of your finished dish.{' '}
          <strong>One single reward of {OFFICIAL_REWARD_AMOUNT_ETB} Ethiopian Birr (ETB)</strong> is offered per eligible account after completing{' '}
          <strong>more than 100 approved unique countries (101+)</strong>. It is <strong>not paid per country</strong> and{' '}
          <strong>not repeated every 100 countries</strong>. Only admin-approved submissions count, and payouts require genuine administrator approval and external transfer verification.
        </p>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-3 dark:border-neutral-800">
        {(
          [
            ['map', `World Map & ${COUNTRIES.length} Countries`],
            ['submit', 'Submit Photo Proof'],
            ['history', `Submission History (${mySubmissions.length})`],
            ['rewards', 'Explorer Rewards & 500 ETB'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPassportTab(id)}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
              passportTab === id
                ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                : 'border border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Interactive World Globe + All 196 Country Destinations */}
      {passportTab === 'map' && (
        <div className="space-y-8">
          <div className="grid gap-8 rounded-3xl border border-neutral-200 bg-neutral-50 p-6 lg:grid-cols-12 dark:border-neutral-800 dark:bg-neutral-900/50">
            <div className="lg:col-span-5">
              <InteractiveWorldGlobe
                countries={COUNTRIES}
                curatedCodes={curatedCodes}
                completedCodes={verifiedCodes}
                pendingCodes={pendingCodes}
                selectedCountry={activeCountry}
                spinning={false}
                onSelectCountry={(c) => {
                  setSelectedCountryCode(c.code);
                  setSelectedRecipeId('');
                }}
              />
              <div className="mt-4 flex flex-wrap justify-center gap-4 text-[11px] text-neutral-600 dark:text-neutral-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400" /> Verified ({verifiedCount})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400" /> Pending ({pendingCodes.size})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-neutral-900 bg-white dark:border-neutral-200 dark:bg-neutral-950" /> Locked ({COUNTRIES.length - verifiedCount - pendingCodes.size})
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">
                  {activeCountry.continent} · {activeCountry.region}
                </p>
                <h2 className="mt-1 font-serif text-3xl font-medium">
                  {countryCodeToFlag(activeCountry.code)} {activeCountry.name}
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                  {activeCountry.description}
                </p>
                {verifiedByCountry.has(activeCountry.code) ? (
                  <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200">
                    <p className="font-semibold">Stamp Verified · {verifiedByCountry.get(activeCountry.code)!.reviewedAt || verifiedByCountry.get(activeCountry.code)!.submittedAt}</p>
                    <p className="mt-1">Dish: {verifiedByCountry.get(activeCountry.code)!.recipeTitle}</p>
                  </div>
                ) : pendingCodes.has(activeCountry.code) ? (
                  <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
                    Photo proof submitted and awaiting human Admin verification.
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-4 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                    Status: <strong>Locked</strong> — cook a traditional dish from {activeCountry.name} and upload photo proof to unlock this stamp.
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setPassportTab('submit')}
                  className="h-10 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
                >
                  Submit Photo Proof for {activeCountry.name}
                </button>
                {countryRecipes[0] && (
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(countryRecipes[0].id)}
                    className="h-10 rounded-xl border border-neutral-300 px-4 text-xs font-medium dark:border-neutral-700"
                  >
                    View {countryRecipes[0].title}
                  </button>
                )}
              </div>
              <p className="text-[11px] text-neutral-500">
                Continents unlocked (verified): {unlockedContinents.size} / 6
              </p>
            </div>
          </div>

          {/* Search & Filter All 196 Country Destinations */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={destSearch}
                onChange={(e) => setDestSearch(e.target.value)}
                placeholder="Search any of the 196 countries..."
                className="h-10 flex-1 min-w-[220px] rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
              />
              <select
                value={destFilter}
                onChange={(e) => setDestFilter(e.target.value as 'all' | 'verified' | 'pending' | 'locked')}
                className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-950"
              >
                <option value="all">All statuses</option>
                <option value="verified">Verified stamps</option>
                <option value="pending">Pending review</option>
                <option value="locked">Locked</option>
              </select>
              <select
                value={contFilter}
                onChange={(e) => setContFilter(e.target.value as 'All' | Continent)}
                className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-950"
              >
                {(['All', 'Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'] as const).map((ct) => (
                  <option key={ct} value={ct}>{ct === 'All' ? 'All continents' : ct}</option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredCountries.map((c) => {
                const approved = verifiedByCountry.get(c.code);
                const isPend = pendingCodes.has(c.code);
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setSelectedCountryCode(c.code);
                      setSelectedRecipeId('');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      approved
                        ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/25'
                        : isPend
                        ? 'border-amber-300 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/25'
                        : 'border-neutral-200 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-lg">{countryCodeToFlag(c.code)}</span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                        {approved ? 'Verified' : isPend ? 'Pending' : 'Locked'}
                      </span>
                    </div>
                    <p className="mt-1.5 font-medium text-sm">{c.name}</p>
                    <p className="text-[11px] text-neutral-500">{c.continent}</p>
                    {approved && (
                      <div className="mt-2 space-y-1">
                        <p className="truncate text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
                          {approved.recipeTitle}
                        </p>
                        <p className="text-[10px] text-neutral-500">{approved.reviewedAt || approved.submittedAt}</p>
                        {approved.photoDataUrl && (
                          <img src={approved.photoDataUrl} alt={approved.recipeTitle} className="mt-1 h-16 w-full rounded-lg object-cover" />
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Food Photo Proof Submission Flow */}
      {passportTab === 'submit' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleProofSubmit}
            className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 lg:col-span-7 dark:border-neutral-800 dark:bg-neutral-900/50"
          >
            <div>
              <h2 className="font-serif text-2xl font-medium">Submit Food Photo Proof</h2>
              <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                Steps: 1. Select country → 2. Select traditional dish → 3. Cook the dish → 4. Upload a clear photograph → 5. Automated screening + human Admin review.
              </p>
            </div>

            {!currentUser && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
                You are submitting in local guest mode.{' '}
                <button type="button" onClick={onOpenAccount} className="underline font-medium">
                  Sign in or create an account
                </button>{' '}
                to associate stamps with your profile and rewards tracker.
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium">1. Country</label>
              <select
                value={selectedCountryCode}
                onChange={(e) => {
                  setSelectedCountryCode(e.target.value);
                  setSelectedRecipeId('');
                }}
                className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {countryCodeToFlag(c.code)} {c.name} ({c.continent})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">2. Traditional dish</label>
              {countryRecipes.length > 0 ? (
                <select
                  value={selectedRecipeId || countryRecipes[0].id}
                  onChange={(e) => setSelectedRecipeId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
                >
                  {countryRecipes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.difficulty})
                    </option>
                  ))}
                  <option value="__custom__">Other traditional dish from {activeCountry.name}</option>
                </select>
              ) : (
                <input
                  required
                  type="text"
                  value={customDishName}
                  onChange={(e) => setCustomDishName(e.target.value)}
                  placeholder={`Enter authentic traditional dish from ${activeCountry.name}`}
                  className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
                />
              )}
              {countryRecipes.length > 0 && selectedRecipeId === '__custom__' && (
                <input
                  required
                  type="text"
                  value={customDishName}
                  onChange={(e) => setCustomDishName(e.target.value)}
                  placeholder={`Enter dish name from ${activeCountry.name}`}
                  className="mt-2 h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">3. Finished food photograph (JPEG/PNG/WebP, max 6 MB)</label>
              <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-400 bg-white p-4 text-xs dark:border-neutral-700 dark:bg-neutral-950">
                {photoDataUrl ? (
                  <img src={photoDataUrl} alt="Dish proof preview" className="max-h-48 rounded-lg object-cover" />
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-neutral-500" />
                    <span className="font-medium">Click to upload or take a photo</span>
                    <span className="text-neutral-500">Checked for SHA-256 duplicates before review</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={(e) => handlePhotoFile(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Optional cooking notes (ingredients used, tips, or family memory)..."
              className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            />

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
            >
              {submitting ? 'Running SHA-256 & AI screening...' : 'Submit photo for verification'}
            </button>

            {submitFeedback && (
              <div
                className={`rounded-xl border p-3 text-xs leading-relaxed ${
                  submitFeedback.kind === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200'
                    : submitFeedback.kind === 'warn'
                    ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200'
                    : 'border-red-300 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/35 dark:text-red-200'
                }`}
              >
                {submitFeedback.text}
              </div>
            )}
          </form>

          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-neutral-200 p-5 text-xs space-y-2.5 dark:border-neutral-800">
              <h3 className="font-serif text-xl font-medium">How verification works</h3>
              <p className="text-neutral-600 dark:text-neutral-400">
                1. <strong>Virtual Challenge:</strong> Cook from anywhere in the world — no travel required. Upload an original photograph of your finished traditional dish.
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                2. <strong>File &amp; Duplicate Check:</strong> Every photo is checked server-side for MIME type, size (&le; 6 MB), and SHA-256 hash so duplicate submissions cannot be reused.
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                3. <strong>Recipe Match Screening:</strong> When <code className="font-mono">GEMINI_API_KEY</code> is set, Gemini checks whether the photo plausibly matches the selected recipe. AI cannot prove who cooked the meal.
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                4. <strong>Administrator Approval:</strong> Only <span className="font-mono">approved</span> unique country challenges count toward your passport and reward progress.
              </p>
            </div>

            <div className="rounded-2xl border border-neutral-300 bg-neutral-50 p-5 text-xs space-y-2 dark:border-neutral-700 dark:bg-neutral-900/50">
              <h3 className="font-serif text-xl font-medium">Official Reward Conditions</h3>
              <ul className="list-disc pl-4 space-y-1.5 text-neutral-600 dark:text-neutral-400">
                {OFFICIAL_REWARD_RULE_POINTS.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {/* Tab 3: Submission History */}
      {passportTab === 'history' && (
        <div className="space-y-4">
          <h2 className="font-serif text-2xl font-medium">Photo proof history ({mySubmissions.length})</h2>
          {mySubmissions.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No photo proof submissions yet. Cook a traditional dish and upload a finished photo to start earning verified country stamps.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {mySubmissions.map((s) => (
                <div key={s.id} className="rounded-2xl border border-neutral-200 p-4 space-y-3 dark:border-neutral-800">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-500">
                        {countryCodeToFlag(s.countryCode)} {s.countryName} · {s.submittedAt}
                      </p>
                      <h3 className="mt-0.5 font-serif text-xl font-medium">{s.recipeTitle}</h3>
                    </div>
                    <span
                      className={`rounded-md px-2 py-1 text-[10px] font-mono uppercase ${
                        s.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                          : s.status === 'rejected'
                          ? 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                      }`}
                    >
                      {s.status.replace('_', ' ')}
                    </span>
                  </div>
                  <img src={s.photoDataUrl} alt={s.recipeTitle} className="h-44 w-full rounded-xl object-cover" />
                  <div className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400">
                    <p>
                      <strong>AI screening:</strong>{' '}
                      {s.verification.aiAvailable
                        ? `${s.verification.matchScore}/100 (${s.verification.confidence}) — ${s.verification.observedFood}`
                        : 'Pending manual review (AI unavailable)'}
                    </p>
                    <p>{s.verification.reasoning}</p>
                    {s.verification.duplicateDetected && (
                      <p className="font-medium text-red-700 dark:text-red-300">
                        Duplicate image hash detected — blocked from automatic stamp credit.
                      </p>
                    )}
                    {s.verification.suspiciousFlags.length > 0 && (
                      <p className="text-amber-800 dark:text-amber-300">
                        Flags: {s.verification.suspiciousFlags.join(' · ')}
                      </p>
                    )}
                    {s.adminNote && (
                      <p className="rounded-lg bg-neutral-100 p-2 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
                        <strong>Admin note:</strong> {s.adminNote}
                      </p>
                    )}
                    <p className="font-mono text-[10px] text-neutral-400 truncate">
                      SHA-256: {s.sha256Hash}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: World Food Explorer Rewards Dashboard & One-Time 500 ETB Application */}
      {passportTab === 'rewards' && (
        <div className="space-y-8">
          {/* Official Conditions Before Participation */}
          <div className="rounded-2xl border border-neutral-300 bg-white p-6 space-y-3 dark:border-neutral-700 dark:bg-neutral-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl font-medium">Official Reward Rules &amp; Virtual Challenge Conditions</h2>
              <span className="rounded-lg border border-neutral-300 px-3 py-1 text-[11px] font-medium dark:border-neutral-700">
                Program status: {serviceStatus?.rewardProgramActive ? 'Active (Admin Review Required)' : 'Preview (Activation Pending)'}
              </span>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {OFFICIAL_REWARD_RULE_POINTS.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>

          {/* 7-Metric Official Reward Dashboard */}
          <section className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/50">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">
                  Official Reward Dashboard
                </p>
                <h2 className="mt-1 font-serif text-3xl font-medium">
                  One-Time {OFFICIAL_REWARD_AMOUNT_ETB} ETB Reward Progress
                </h2>
              </div>
              <span className="font-mono text-sm font-medium tabular-nums">
                {Math.round((progressToward101 / OFFICIAL_REWARD_MIN_COUNTRIES) * 100)}%
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
              <div
                className="h-full bg-neutral-950 transition-all dark:bg-neutral-100"
                style={{ width: `${Math.min(100, (progressToward101 / OFFICIAL_REWARD_MIN_COUNTRIES) * 100)}%` }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Total approved countries</p>
                <p className="mt-1.5 font-serif text-3xl font-medium tabular-nums">{verifiedCount}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Progress toward 101 countries</p>
                <p className="mt-1.5 font-serif text-3xl font-medium tabular-nums">{progressToward101} / {OFFICIAL_REWARD_MIN_COUNTRIES}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Remaining countries</p>
                <p className="mt-1.5 font-serif text-3xl font-medium tabular-nums">{remainingCountries}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Reward eligibility</p>
                <p className="mt-1.5 text-sm font-medium">{eligibilityLabel}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Reward application status</p>
                <p className="mt-1.5 text-sm font-medium">{applicationStatusLabel}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Administrator approval status</p>
                <p className="mt-1.5 text-sm font-medium">{adminApprovalStatusLabel}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-4 sm:col-span-2 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Payment status</p>
                <p className="mt-1.5 text-sm font-medium">{paymentStatusLabel}</p>
              </div>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Pending ({pendingCodes.size}) and rejected submissions do not count toward the 101-country threshold. Mom’s Hand never generates fake payment confirmations and never collects bank passwords, card numbers, or financial secrets.
            </p>
          </section>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {REWARD_TIERS.map((tier) => {
              const unlocked = verifiedCount >= tier.threshold;
              return (
                <div
                  key={tier.title}
                  className={`rounded-2xl border p-5 text-xs ${
                    unlocked
                      ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono uppercase tracking-wider text-[10px]">
                      {tier.threshold === 101 ? '> 100 countries (one-time)' : `${tier.threshold} countries`}
                    </span>
                    <Award className="h-4 w-4" />
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-medium">{tier.title}</h3>
                  <p className="mt-1 opacity-80">{tier.description}</p>
                  <p className="mt-3 font-mono text-[10px] uppercase">
                    {unlocked ? 'Tier reached' : `${tier.threshold - verifiedCount} more approved`}
                  </p>
                </div>
              );
            })}
          </div>

          {/* One-Time 500 ETB Application Box */}
          <div className="rounded-2xl border border-neutral-200 p-6 space-y-4 dark:border-neutral-800">
            <h3 className="font-serif text-2xl font-medium">500 Ethiopian Birr (ETB) One-Time Reward Application</h3>
            {myRewardClaim ? (
              <div
                className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                  myRewardClaim.status === 'paid'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200'
                    : myRewardClaim.status === 'rejected'
                    ? 'border-red-300 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/35 dark:text-red-200'
                    : 'border-neutral-300 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900/50'
                }`}
              >
                {myRewardClaim.status === 'paid' && (
                  <p className="font-semibold text-sm">
                    One-time 500 ETB reward paid &amp; permanently closed
                  </p>
                )}
                <p><strong>Reward application status:</strong> <span className="font-mono uppercase">{myRewardClaim.status}</span></p>
                <p><strong>Approved countries recorded:</strong> {myRewardClaim.verifiedCount}</p>
                <p><strong>Submitted:</strong> {myRewardClaim.createdAt}</p>
                {myRewardClaim.paidAt && (
                  <p><strong>Paid date:</strong> {myRewardClaim.paidAt}</p>
                )}
                {myRewardClaim.paymentReference && (
                  <p><strong>Verified external payout reference:</strong> {myRewardClaim.paymentReference}</p>
                )}
                {myRewardClaim.adminNote && <p><strong>Admin note:</strong> {myRewardClaim.adminNote}</p>}
                <p className="pt-1 opacity-80">
                  {myRewardClaim.status === 'paid'
                    ? 'This account has received its single lifetime 500 ETB reward. No additional claims or payouts are allowed, including after completing 200+ countries.'
                    : 'This reward is strictly one-time per eligible account. Duplicate applications are blocked automatically.'}
                </p>
              </div>
            ) : !rewardEligible ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Locked: You currently have <strong>{verifiedCount}</strong> approved unique countries. Complete and receive administrator approval for more than 100 different countries (<strong>{remainingCountries}</strong> remaining) to unlock the <strong>Apply for Reward</strong> button.
              </p>
            ) : !currentUser ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                You have reached 101+ approved countries. Please{' '}
                <button type="button" onClick={onOpenAccount} className="underline font-medium">sign in</button>{' '}
                to apply for the one-time 500 ETB reward.
              </p>
            ) : (
              <form onSubmit={handleRewardApply} className="space-y-3 max-w-lg">
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Do NOT enter bank account numbers, passwords, or PINs here. Enter only a non-sensitive contact preference so an administrator can follow up privately after verifying your passport. Submitting does not trigger an automatic transfer.
                </p>
                <input
                  required
                  type="text"
                  value={rewardContactNote}
                  onChange={(e) => setRewardContactNote(e.target.value)}
                  placeholder="Preferred non-sensitive contact (e.g., email address)"
                  className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
                />
                <button
                  type="submit"
                  disabled={rewardSubmitting}
                  className="h-11 rounded-xl bg-neutral-950 px-6 text-xs font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
                >
                  {rewardSubmitting ? 'Validating eligibility...' : 'Apply for Reward'}
                </button>
              </form>
            )}
            {rewardMsg && (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  rewardMsg.kind === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200'
                    : 'border-red-300 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/35 dark:text-red-200'
                }`}
              >
                {rewardMsg.text}
              </div>
            )}
          </div>

          <section className="border-t border-neutral-200 pt-6 dark:border-neutral-800">
            <h3 className="font-serif text-xl font-medium">Bonus Milestones</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ACHIEVEMENT_BADGES.map((b) => {
                const earned =
                  (b.id === 'first-dish' && verifiedCount >= 1) ||
                  (b.id === 'three-countries' && verifiedCount >= 3) ||
                  (b.id === 'five-stamps' && verifiedCount >= 5) ||
                  (b.id === 'horn-of-africa' && verifiedCodes.has('ET')) ||
                  (b.id === 'recipe-keeper' && personalRecipeCount >= 1);
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-4 text-xs ${
                      earned
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                        : 'border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400'
                    }`}
                  >
                    <p className="font-medium text-sm">{b.title}</p>
                    <p className="mt-1 opacity-80">{b.description}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
