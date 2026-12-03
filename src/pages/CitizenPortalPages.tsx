import React, { useEffect, useState } from 'react';
import { Bell, Check, FileEdit, LogIn, LogOut, Trash2 } from 'lucide-react';
import { SlidingTabs } from '../components/SlidingTabs';
import { StatusLabel } from '../components/StatusLabel';
import { TransitionLink, useTransitionNavigate } from '../components/TransitionLink';
import { useCivic, useCivicUi } from '../context/CivicContext';
import { getCopy } from '../i18n/translations';
import { deleteOfflineDraft, listOfflineDrafts } from '../lib/draftStore';
import { firebaseConfigured } from '../lib/firebase';
import { getDepartmentById } from '../lib/jabalpur';
import type { OfflineDraft } from '../types/civic';

export const DashboardPage: React.FC = () => {
  const { language, complaints, notifications, activeActorUid, mode } = useCivic();
  const [filter, setFilter] = useState<'all' | 'active' | 'clarification' | 'confirm' | 'resolved'>('all');

  const myComplaints =
    mode === 'demo' ? complaints.filter((c) => c.citizenUid === activeActorUid) : complaints;

  const filtered = myComplaints.filter((c) => {
    if (filter === 'active') return !['resolved', 'rejected', 'duplicate', 'archived'].includes(c.status);
    if (filter === 'clarification') return c.status === 'needs_clarification';
    if (filter === 'confirm') return ['resolution_submitted', 'awaiting_citizen_confirmation'].includes(c.status);
    if (filter === 'resolved') return c.status === 'resolved';
    return true;
  });

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14283F]">
            {language === 'hi' ? 'मेरा नागरिक डैशबोर्ड' : 'Citizen Accountability Dashboard'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {mode === 'demo' ? 'Simulated Demo Sandbox Account' : 'Live Authenticated Account'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TransitionLink
            to="/drafts"
            className="nf-tactile px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#14283F] hover:bg-slate-50"
          >
            Offline Drafts
          </TransitionLink>
          <TransitionLink
            to="/notifications"
            className="nf-tactile px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#14283F] hover:bg-slate-50"
          >
            Notifications ({unreadNotifs})
          </TransitionLink>
          <TransitionLink
            to="/report"
            className="nf-tactile px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold hover:bg-[#066974]"
          >
            {language === 'hi' ? 'नई शिकायत दर्ज करें' : 'New Report'}
          </TransitionLink>
        </div>
      </div>

      {/* Sliding Filter Tabs */}
      <SlidingTabs
        ariaLabel="Filter Citizen Complaints"
        value={filter}
        onChange={setFilter}
        options={[
          { id: 'all', label: 'All' },
          { id: 'active', label: 'Active' },
          { id: 'clarification', label: 'Needs Clarification' },
          { id: 'confirm', label: 'Awaiting Confirmation' },
          { id: 'resolved', label: 'Resolved' },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="nf-enter bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">No complaints found in this view.</p>
          <TransitionLink to="/report" className="nf-tactile inline-flex px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold">
            Report an Issue
          </TransitionLink>
        </div>
      ) : (
        <div className="nf-enter bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filtered.map((c) => {
            const dept = getDepartmentById(c.assignedDepartmentId);
            return (
              <div key={c.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-mono font-semibold text-[#087F8C]">{c.referenceCode}</span>
                    <StatusLabel status={c.status} language={language} />
                  </div>
                  <h2 className="text-base font-bold text-[#14283F]">
                    <TransitionLink
                      to={`/complaints/${c.id}`}
                      sharedKey={`cmp-${c.id}`}
                      className="hover:text-[#087F8C]"
                    >
                      {c.subject}
                    </TransitionLink>
                  </h2>
                  <p className="text-xs text-slate-500">
                    {c.locality}{c.ward ? ` (${c.ward})` : ''} · {dept.shortCode} · Updated{' '}
                    <span className="tabular-nums">{new Date(c.updatedAt).toLocaleDateString()}</span>
                  </p>
                </div>
                <TransitionLink
                  to={`/complaints/${c.id}`}
                  sharedKey={`cmp-${c.id}`}
                  className="nf-tactile px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14283F] hover:bg-slate-50 shrink-0 self-start sm:self-center"
                >
                  View Timeline
                </TransitionLink>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const DraftsPage: React.FC = () => {
  const [drafts, setDrafts] = useState<OfflineDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const transitionNavigate = useTransitionNavigate();

  const refresh = async () => {
    setLoading(true);
    setDrafts(await listOfflineDrafts());
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleDelete = async (id: string) => {
    await deleteOfflineDraft(id);
    await refresh();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14283F]">Offline Drafts (IndexedDB)</h1>
          <p className="text-xs text-slate-600 mt-1">
            Saved locally on this device only—drafts have NOT reached the server until you review and submit online.
          </p>
        </div>
        <TransitionLink to="/report" className="nf-tactile px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold">
          New Report
        </TransitionLink>
      </div>

      {loading ? (
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : drafts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
          No offline drafts saved on this browser.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {drafts.map((d) => (
            <div key={d.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-amber-800">
                  {d.draftStatus === 'ready_to_submit' ? 'Ready to Submit (Local)' : 'Saved Locally'}
                </p>
                <h2 className="text-base font-bold text-[#14283F]">
                  {d.subject || 'Untitled Civic Draft'}
                </h2>
                <p className="text-xs text-slate-500">
                  {d.locality || 'Location pending'} · Updated {new Date(d.updatedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => transitionNavigate(`/report?draftId=${d.id}`)}
                  className="nf-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14283F] text-white text-xs font-semibold cursor-pointer"
                >
                  <FileEdit className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(d.id)}
                  aria-label={`Delete draft ${d.subject || d.id}`}
                  className="nf-tactile inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead } = useCivic();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-2">
        <Bell className="w-5 h-5 text-[#087F8C]" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-[#14283F]">In-App Notifications</h1>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
          You have no notifications yet.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {notifications.map((n) => (
            <div key={n.id} className={`p-5 flex items-start justify-between gap-4 transition-colors ${n.read ? 'bg-white' : 'bg-[#E5F3F4]/40'}`}>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#14283F]">{n.title}</p>
                <p className="text-xs text-slate-600">{n.body}</p>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                  <span className="tabular-nums">{new Date(n.createdAt).toLocaleString()}</span>
                  <TransitionLink to={n.deepLink} className="font-semibold text-[#087F8C] hover:underline">
                    Open Complaint
                  </TransitionLink>
                </div>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className="nf-tactile inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#14283F] hover:bg-slate-50 shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark read</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProfileSettingsPage: React.FC = () => {
  const {
    language,
    setLanguage,
    mode,
    firebaseUser,
    userProfile,
    isStaff,
    isDistrictAdmin,
    signInWithGoogle,
    signOutUser,
    updateProfileSettings,
  } = useCivic();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [ward, setWard] = useState(userProfile?.ward || '');
  const [inAppNotifications, setInAppNotifications] = useState(userProfile?.inAppNotifications ?? true);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName);
      setWard(userProfile.ward || '');
      setInAppNotifications(userProfile.inAppNotifications);
    }
  }, [userProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings({ displayName, ward, inAppNotifications });
    setSavedMsg('Preferences updated.');
    setTimeout(() => setSavedMsg(null), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-[#14283F]">Profile & Account Settings</h1>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#087F8C]">
              {mode === 'demo' ? 'Simulated Demo Account' : 'Firebase Authenticated Account'}
            </p>
            <p className="text-base font-bold text-[#14283F] mt-0.5">
              {firebaseUser ? firebaseUser.displayName || firebaseUser.email : userProfile?.displayName}
            </p>
            {firebaseUser?.email && <p className="text-xs text-slate-500">{firebaseUser.email}</p>}
          </div>

          {firebaseUser ? (
            <button
              type="button"
              onClick={signOutUser}
              className="nf-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14283F] hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          ) : (
            firebaseConfigured && (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="nf-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold hover:bg-[#066974] cursor-pointer"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            )
          )}
        </div>

        {(isStaff || isDistrictAdmin) && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-3">
            {isStaff && (
              <TransitionLink to="/officer" className="nf-tactile px-4 py-2 rounded-lg bg-[#14283F] text-white text-xs font-semibold">
                Open Officer Portal
              </TransitionLink>
            )}
            {isDistrictAdmin && (
              <TransitionLink to="/admin" className="nf-tactile px-4 py-2 rounded-lg bg-[#F4A340] text-[#14283F] text-xs font-semibold">
                Open District Admin Portal
              </TransitionLink>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#14283F]">Preferences & Language</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#14283F] mb-1">
              Display Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={mode === 'demo'}
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="prof-ward" className="block text-xs font-semibold text-[#14283F] mb-1">
              Preferred Jabalpur Ward
            </label>
            <input
              id="prof-ward"
              type="text"
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              disabled={mode === 'demo'}
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-[#14283F]">Language:</span>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`nf-tactile px-3 py-1.5 rounded border cursor-pointer ${language === 'en' ? 'bg-[#14283F] text-white border-[#14283F]' : 'bg-white border-slate-300'}`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`nf-tactile px-3 py-1.5 rounded border cursor-pointer ${language === 'hi' ? 'bg-[#14283F] text-white border-[#14283F]' : 'bg-white border-slate-300'}`}
            >
              हिन्दी
            </button>
          </div>

          {mode === 'live' && firebaseUser && (
            <button
              type="submit"
              className="nf-tactile px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold cursor-pointer"
            >
              Save Profile
            </button>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inAppNotifications}
            onChange={(e) => setInAppNotifications(e.target.checked)}
            disabled={mode === 'demo'}
          />
          <span>Receive in-app status & resolution evidence notifications</span>
        </label>

        {savedMsg && <p className="nf-status-enter text-xs text-emerald-700 font-medium">{savedMsg}</p>}
      </form>
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { language, firebaseUser, signInWithGoogle, setMode } = useCivic();
  const { warmFirebaseClient } = useCivicUi();
  const copy = getCopy(language);
  const transitionNavigate = useTransitionNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    warmFirebaseClient();
  }, [warmFirebaseClient]);

  useEffect(() => {
    if (firebaseUser) transitionNavigate('/dashboard');
  }, [firebaseUser, transitionNavigate]);

  const handleLogin = async () => {
    setError(null);
    try {
      await signInWithGoogle();
      transitionNavigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-[#14283F]">Sign in to NagarFix</h1>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            Live citizen complaints, notifications, and authorized municipal portals use verified Google Sign-In backed by Cloud Firestore security rules. No Aadhaar or identity documents are required.
          </p>
        </div>

        {error && (
          <p role="alert" className="nf-status-enter text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={!firebaseConfigured}
          onClick={handleLogin}
          className="nf-tactile w-full py-2.5 px-4 rounded-lg bg-[#087F8C] hover:bg-[#066974] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
        >
          {copy.cta.signInGoogle}
        </button>

        <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-2">
          <p>Want to evaluate all citizen, officer, and district oversight journeys without signing in?</p>
          <button
            type="button"
            onClick={() => {
              setMode('demo');
              transitionNavigate('/');
            }}
            className="nf-tactile-subtle font-semibold text-[#087F8C] underline cursor-pointer"
          >
            Continue in Isolated Demo Sandbox
          </button>
        </div>
      </div>
    </div>
  );
};
