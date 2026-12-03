import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { loadDemoSandbox, resetDemoSandbox, saveDemoSandbox, type DemoSandboxState } from '../lib/demoStore';
import { evaluateOverdueComplaints } from '../lib/escalation';
import {
  OperationType,
  ensureFirebaseClient,
  firebaseConfigured,
  handleFirestoreError,
  testFirestoreConnection,
} from '../lib/firebase';
import { JABALPUR_DEPARTMENTS, DEFAULT_ROUTING_RULES } from '../lib/jabalpur';
import { generalizeCoordinates, toPublicIssue } from '../lib/redaction';
import { assessUrgencySuggestion, suggestDepartmentRouting } from '../lib/routing';
import { validateStateTransition } from '../lib/stateMachine';
import type {
  ActorRole,
  AuditLogEntry,
  Complaint,
  ComplaintEvent,
  ComplaintStatus,
  EscalationRecord,
  LanguageCode,
  NotificationItem,
  OperationalMode,
  PublicIssue,
  RoutingRule,
  StaffMember,
  UrgencyLevel,
  UserProfile,
} from '../types/civic';

export type DemoPersona = 'citizen' | 'officer' | 'district_admin';

interface CreateComplaintPayload {
  idempotencyKey: string;
  categorySlug: string;
  subcategory?: string;
  subject: string;
  description: string;
  urgency?: UrgencyLevel;
  immediateHazard: boolean;
  city: string;
  locality: string;
  ward?: string;
  road?: string;
  landmark?: string;
  locationInstructions?: string;
  locationMethod: 'manual' | 'gps' | 'map';
  lat?: number;
  lng?: number;
  beforePhotoUrl?: string;
}

interface TransitionPayload {
  complaintId: string;
  toStatus: ComplaintStatus;
  note: string;
  assignedDepartmentId?: string;
  assignedOfficerUid?: string;
  resolutionSummary?: string;
  afterPhotoUrl?: string;
}

interface CivicUiContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  mode: OperationalMode;
  setMode: (mode: OperationalMode) => void;
  demoPersona: DemoPersona;
  setDemoPersona: (persona: DemoPersona) => void;
  demoOfficerDeptId: string;
  setDemoOfficerDeptId: (deptId: string) => void;
  firebaseUser: User | null;
  isStaff: boolean;
  isDistrictAdmin: boolean;
  unreadCount: number;
  resetDemo: () => void;
  warmFirebaseClient: () => void;
}

interface CivicContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  mode: OperationalMode;
  setMode: (mode: OperationalMode) => void;
  demoPersona: DemoPersona;
  setDemoPersona: (persona: DemoPersona) => void;
  demoOfficerDeptId: string;
  setDemoOfficerDeptId: (deptId: string) => void;
  firebaseUser: User | null;
  authLoading: boolean;
  firestoreConnected: boolean;
  activeActorUid: string;
  activeActorRole: ActorRole;
  isStaff: boolean;
  isDistrictAdmin: boolean;
  staffProfile: StaffMember | null;
  userProfile: UserProfile | null;
  complaints: Complaint[];
  eventsByComplaint: Record<string, ComplaintEvent[]>;
  publicIssues: PublicIssue[];
  confirmedIssueIds: string[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  escalations: EscalationRecord[];
  routingRules: RoutingRule[];
  staffRegistry: StaffMember[];
  loadingData: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshLiveData: () => Promise<void>;
  loadComplaintDetails: (complaintId: string) => Promise<{ complaint: Complaint | null; events: ComplaintEvent[] }>;
  createComplaint: (payload: CreateComplaintPayload) => Promise<Complaint>;
  transitionComplaint: (payload: TransitionPayload) => Promise<Complaint>;
  toggleConfirmation: (issueId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  runEscalationCheck: () => Promise<number>;
  upsertRoutingRule: (rule: RoutingRule) => Promise<void>;
  upsertStaffMember: (member: StaffMember) => Promise<void>;
  updateModerationState: (issueId: string, state: 'approved' | 'pending' | 'hidden') => Promise<void>;
  updateProfileSettings: (updates: Partial<Pick<UserProfile, 'displayName' | 'city' | 'ward' | 'inAppNotifications'>>) => Promise<void>;
  resetDemo: () => void;
}

const CivicUiContext = createContext<CivicUiContextValue | null>(null);
const CivicContext = createContext<CivicContextValue | null>(null);

const BOOTSTRAPPED_ADMIN_EMAIL = 'akshatsingore@gmail.com';
const AUTH_HINT_KEY = 'nagarfix_auth_hint';

function sanitizePlainText(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}

function timestampToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export const CivicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('nagarfix_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const [mode, setModeState] = useState<OperationalMode>(() => {
    const saved = localStorage.getItem('nagarfix_mode');
    return saved === 'live' && firebaseConfigured ? 'live' : 'demo';
  });

  const [demoPersona, setDemoPersona] = useState<DemoPersona>('citizen');
  const [demoOfficerDeptId, setDemoOfficerDeptId] = useState<string>('jmc-roads');

  const [sandbox, setSandbox] = useState<DemoSandboxState>(() => loadDemoSandbox());

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(
    () => firebaseConfigured && (mode === 'live' || localStorage.getItem(AUTH_HINT_KEY) === '1')
  );
  const [firestoreConnected, setFirestoreConnected] = useState<boolean>(false);

  const [liveUserProfile, setLiveUserProfile] = useState<UserProfile | null>(null);
  const [liveStaffProfile, setLiveStaffProfile] = useState<StaffMember | null>(null);
  const [liveComplaints, setLiveComplaints] = useState<Complaint[]>([]);
  const [liveEvents, setLiveEvents] = useState<Record<string, ComplaintEvent[]>>({});
  const [livePublicIssues, setLivePublicIssues] = useState<PublicIssue[]>([]);
  const [liveConfirmedIds, setLiveConfirmedIds] = useState<string[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [liveAuditLogs, setLiveAuditLogs] = useState<AuditLogEntry[]>([]);
  const [liveEscalations, setLiveEscalations] = useState<EscalationRecord[]>([]);
  const [liveRoutingRules, setLiveRoutingRules] = useState<RoutingRule[]>(DEFAULT_ROUTING_RULES);
  const [liveStaffRegistry, setLiveStaffRegistry] = useState<StaffMember[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);

  const authUnsubRef = useRef<(() => void) | null>(null);
  const authInitStartedRef = useRef<boolean>(false);

  const initFirebaseSession = useCallback(async () => {
    if (!firebaseConfigured || authInitStartedRef.current) return;
    authInitStartedRef.current = true;
    try {
      const [bundle, { onAuthStateChanged }] = await Promise.all([
        ensureFirebaseClient(),
        import('firebase/auth'),
      ]);
      if (!bundle) {
        setAuthLoading(false);
        return;
      }
      testFirestoreConnection().then((res) => setFirestoreConnected(res.connected));

      authUnsubRef.current = onAuthStateChanged(bundle.auth, (user) => {
        setFirebaseUser(user);
        setAuthLoading(false);
        if (user) {
          localStorage.setItem(AUTH_HINT_KEY, '1');
          setModeState('live');
          localStorage.setItem('nagarfix_mode', 'live');
        } else {
          localStorage.removeItem(AUTH_HINT_KEY);
        }
      });
    } catch {
      authInitStartedRef.current = false;
      setAuthLoading(false);
    }
  }, []);

  const warmFirebaseClient = useCallback(() => {
    if (firebaseConfigured) {
      void initFirebaseSession();
    }
  }, [initFirebaseSession]);

  // Attach Firebase listener immediately ONLY if live mode or returning signed-in session;
  // otherwise initialize lazily on demand to keep initial entry bundle minimal.
  useEffect(() => {
    if (!firebaseConfigured) return;
    const hasAuthHint = localStorage.getItem(AUTH_HINT_KEY) === '1';
    if (mode === 'live' || hasAuthHint) {
      void initFirebaseSession();
    }
    return () => {
      authUnsubRef.current?.();
      authUnsubRef.current = null;
      authInitStartedRef.current = false;
    };
  }, [initFirebaseSession, mode]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('nagarfix_lang', lang);
  }, []);

  const setMode = useCallback(
    (nextMode: OperationalMode) => {
      if (nextMode === 'live' && !firebaseConfigured) return;
      if (nextMode === 'live') {
        void initFirebaseSession();
      }
      setModeState(nextMode);
      localStorage.setItem('nagarfix_mode', nextMode);
    },
    [initFirebaseSession]
  );

  const isBootstrappedAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

  const isLiveAdmin =
    isBootstrappedAdmin ||
    (Boolean(liveStaffProfile?.active) && liveStaffProfile?.role === 'district_admin');

  const isLiveStaff = isLiveAdmin || Boolean(liveStaffProfile?.active);

  const refreshLiveData = useCallback(async () => {
    if (!firebaseConfigured || mode !== 'live') return;
    setLoadingData(true);

    try {
      const [bundle, fs] = await Promise.all([
        ensureFirebaseClient(),
        import('firebase/firestore'),
      ]);
      if (!bundle) {
        setLoadingData(false);
        return;
      }
      const { db } = bundle;
      const {
        collection,
        doc,
        getDoc,
        getDocs,
        limit,
        orderBy,
        query,
        serverTimestamp,
        setDoc,
        where,
      } = fs;

      // 1. Always load public approved issues (safe redacted projection)
      const pubQuery = query(
        collection(db, 'publicIssues'),
        where('moderationState', '==', 'approved'),
        orderBy('createdAt', 'desc'),
        limit(40)
      );
      const pubSnap = await getDocs(pubQuery);
      const pubRows = pubSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as PublicIssue),
          id: d.id,
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      setLivePublicIssues(pubRows);

      if (!firebaseUser) {
        setLiveComplaints([]);
        setLiveNotifications([]);
        setLiveStaffProfile(null);
        setLiveUserProfile(null);
        setLoadingData(false);
        return;
      }

      // 2. Ensure UserProfile exists for signed-in user
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'Citizen User',
          email: firebaseUser.email || undefined,
          preferredLanguage: language,
          city: 'Jabalpur',
          inAppNotifications: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const firestoreUserDoc: Record<string, unknown> = {
          uid: newProfile.uid,
          displayName: newProfile.displayName,
          preferredLanguage: newProfile.preferredLanguage,
          city: newProfile.city,
          inAppNotifications: newProfile.inAppNotifications,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (newProfile.email) firestoreUserDoc.email = newProfile.email;
        await setDoc(userRef, firestoreUserDoc);
        setLiveUserProfile(newProfile);
      } else {
        const u = userSnap.data();
        setLiveUserProfile({
          ...(u as UserProfile),
          createdAt: timestampToIso(u.createdAt),
          updatedAt: timestampToIso(u.updatedAt),
        });
      }

      // 3. Check staff membership
      let currentStaff: StaffMember | null = null;
      try {
        const staffSnap = await getDoc(doc(db, 'staff', firebaseUser.uid));
        if (staffSnap.exists()) {
          const s = staffSnap.data();
          currentStaff = {
            ...(s as StaffMember),
            createdAt: timestampToIso(s.createdAt),
            updatedAt: timestampToIso(s.updatedAt),
          };
        }
      } catch {
        currentStaff = null;
      }
      setLiveStaffProfile(currentStaff);

      const adminCheck =
        (firebaseUser.emailVerified && firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) ||
        (Boolean(currentStaff?.active) && currentStaff?.role === 'district_admin');

      // 4. Load complaints scoped strictly to user's permission boundary
      let cmpQuery;
      if (adminCheck) {
        cmpQuery = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'), limit(60));
      } else if (currentStaff?.active) {
        cmpQuery = query(
          collection(db, 'complaints'),
          where('assignedDepartmentId', '==', currentStaff.departmentId),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
      } else {
        cmpQuery = query(
          collection(db, 'complaints'),
          where('citizenUid', '==', firebaseUser.uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
      }

      const cmpSnap = await getDocs(cmpQuery);
      setLiveComplaints(
        cmpSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as Complaint),
            id: d.id,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        })
      );

      // 5. Load user's notifications & confirmations
      const notifSnap = await getDocs(
        query(
          collection(db, 'notifications'),
          where('recipientUid', '==', firebaseUser.uid),
          orderBy('createdAt', 'desc'),
          limit(30)
        )
      );
      setLiveNotifications(
        notifSnap.docs.map((d) => ({
          ...(d.data() as NotificationItem),
          id: d.id,
          createdAt: timestampToIso(d.data().createdAt),
        }))
      );

      const confSnap = await getDocs(
        query(collection(db, 'confirmations'), where('userId', '==', firebaseUser.uid), limit(100))
      );
      setLiveConfirmedIds(confSnap.docs.map((d) => String(d.data().issueId)));

      // 6. Load admin collections if district admin
      if (adminCheck) {
        const [rulesSnap, staffListSnap, auditSnap, escSnap] = await Promise.all([
          getDocs(collection(db, 'routingRules')),
          getDocs(collection(db, 'staff')),
          getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(40))),
          getDocs(query(collection(db, 'escalations'), orderBy('createdAt', 'desc'), limit(40))),
        ]);

        if (!rulesSnap.empty) {
          setLiveRoutingRules(
            rulesSnap.docs.map((d) => ({
              ...(d.data() as RoutingRule),
              id: d.id,
              updatedAt: timestampToIso(d.data().updatedAt),
            }))
          );
        }
        setLiveStaffRegistry(
          staffListSnap.docs.map((d) => ({
            ...(d.data() as StaffMember),
            uid: d.id,
            createdAt: timestampToIso(d.data().createdAt),
            updatedAt: timestampToIso(d.data().updatedAt),
          }))
        );
        setLiveAuditLogs(
          auditSnap.docs.map((d) => ({
            ...(d.data() as AuditLogEntry),
            id: d.id,
            createdAt: timestampToIso(d.data().createdAt),
          }))
        );
        setLiveEscalations(
          escSnap.docs.map((d) => ({
            ...(d.data() as EscalationRecord),
            id: d.id,
            createdAt: timestampToIso(d.data().createdAt),
          }))
        );
      }
    } catch (err) {
      console.error('Error loading live Firestore data:', err);
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, language, mode]);

  useEffect(() => {
    if (mode === 'live') {
      void refreshLiveData();
    }
  }, [mode, refreshLiveData]);

  const signInWithGoogle = useCallback(async () => {
    await initFirebaseSession();
    const [bundle, { signInWithPopup }] = await Promise.all([
      ensureFirebaseClient(),
      import('firebase/auth'),
    ]);
    if (!bundle) throw new Error('Firebase Auth is not configured.');
    await signInWithPopup(bundle.auth, bundle.googleProvider);
  }, [initFirebaseSession]);

  const signOutUser = useCallback(async () => {
    const bundle = await ensureFirebaseClient();
    if (bundle && firebaseUser) {
      const { signOut } = await import('firebase/auth');
      await signOut(bundle.auth);
    }
    localStorage.removeItem(AUTH_HINT_KEY);
    setModeState('demo');
    localStorage.setItem('nagarfix_mode', 'demo');
  }, [firebaseUser]);

  const activeActorUid =
    mode === 'live'
      ? firebaseUser?.uid || 'anonymous'
      : demoPersona === 'district_admin'
        ? 'demo-admin-jbp'
        : demoPersona === 'officer'
          ? `demo-officer-${demoOfficerDeptId}`
          : 'demo-citizen-local';

  const activeActorRole: ActorRole =
    mode === 'live'
      ? isLiveAdmin
        ? 'district_admin'
        : liveStaffProfile?.active
          ? liveStaffProfile.role
          : 'citizen'
      : demoPersona === 'district_admin'
        ? 'district_admin'
        : demoPersona === 'officer'
          ? 'officer'
          : 'citizen';

  const isStaff = mode === 'live' ? isLiveStaff : demoPersona === 'officer' || demoPersona === 'district_admin';
  const isDistrictAdmin = mode === 'live' ? isLiveAdmin : demoPersona === 'district_admin';

  const updateSandbox = useCallback((updater: (prev: DemoSandboxState) => DemoSandboxState) => {
    setSandbox((prev) => {
      const next = updater(prev);
      saveDemoSandbox(next);
      return next;
    });
  }, []);

  const loadComplaintDetails = useCallback(
    async (complaintId: string): Promise<{ complaint: Complaint | null; events: ComplaintEvent[] }> => {
      if (mode === 'demo') {
        const complaint = sandbox.complaints.find((c) => c.id === complaintId || c.referenceCode === complaintId) ?? null;
        const events = complaint ? sandbox.events[complaint.id] ?? [] : [];
        return { complaint, events };
      }

      if (!firebaseConfigured || !firebaseUser) return { complaint: null, events: [] };

      try {
        const [bundle, { collection, doc, getDoc, getDocs, orderBy, query }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) return { complaint: null, events: [] };
        const { db } = bundle;

        const cmpSnap = await getDoc(doc(db, 'complaints', complaintId));
        if (!cmpSnap.exists()) return { complaint: null, events: [] };
        const data = cmpSnap.data();
        const complaint: Complaint = {
          ...(data as Complaint),
          id: cmpSnap.id,
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };

        const evSnap = await getDocs(
          query(collection(db, 'complaints', complaintId, 'events'), orderBy('createdAt', 'asc'))
        );
        const events: ComplaintEvent[] = evSnap.docs.map((d) => ({
          ...(d.data() as ComplaintEvent),
          id: d.id,
          createdAt: timestampToIso(d.data().createdAt),
        }));
        setLiveEvents((prev) => ({ ...prev, [complaintId]: events }));
        return { complaint, events };
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `complaints/${complaintId}`);
      }
    },
    [firebaseUser, mode, sandbox.complaints, sandbox.events]
  );

  const createComplaint = useCallback(
    async (payload: CreateComplaintPayload): Promise<Complaint> => {
      const { CreateComplaintInputSchema } = await import('../schemas/complaint');
      const validated = CreateComplaintInputSchema.parse({
        ...payload,
        subject: sanitizePlainText(payload.subject),
        description: sanitizePlainText(payload.description),
        locality: sanitizePlainText(payload.locality),
        ward: payload.ward ? sanitizePlainText(payload.ward) : undefined,
        road: payload.road ? sanitizePlainText(payload.road) : undefined,
        landmark: payload.landmark ? sanitizePlainText(payload.landmark) : undefined,
        locationInstructions: payload.locationInstructions
          ? sanitizePlainText(payload.locationInstructions)
          : undefined,
        hasAttachment: Boolean(payload.beforePhotoUrl),
      });

      const rules = mode === 'live' ? liveRoutingRules : sandbox.routingRules;
      const routing = suggestDepartmentRouting(
        {
          categorySlug: validated.categorySlug,
          locality: validated.locality,
          ward: validated.ward,
          road: validated.road,
        },
        rules
      );

      const urgencyAssessment = assessUrgencySuggestion({
        categorySlug: validated.categorySlug,
        immediateHazard: validated.immediateHazard,
        description: validated.description,
      });

      const finalUrgency = payload.urgency ?? urgencyAssessment.suggestedUrgency;
      const nowIso = new Date().toISOString();
      const id = `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const referenceCode = `NF-JBP-${Math.floor(100000 + Math.random() * 899999)}`;

      const newComplaint: Complaint = {
        id,
        referenceCode,
        citizenUid: activeActorUid,
        categorySlug: validated.categorySlug,
        subcategory: validated.subcategory,
        subject: validated.subject,
        description: validated.description,
        status: 'submitted',
        urgency: finalUrgency,
        immediateHazard: validated.immediateHazard,
        city: validated.city,
        locality: validated.locality,
        ward: validated.ward,
        road: validated.road,
        landmark: validated.landmark,
        locationInstructions: validated.locationInstructions,
        locationMethod: validated.locationMethod,
        lat: validated.lat,
        lng: validated.lng,
        suggestedDepartmentId: routing.suggestedDepartmentId,
        assignedDepartmentId: routing.suggestedDepartmentId,
        routingExplanation: language === 'hi' ? routing.explanationHi : routing.explanationEn,
        integrationMode: 'internal',
        beforePhotoUrl: payload.beforePhotoUrl,
        hasAttachment: Boolean(payload.beforePhotoUrl),
        revision: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
        isSimulated: mode === 'demo',
      };

      if (mode === 'demo') {
        const existingIdemp = sandbox.complaints.find((c) => c.id === payload.idempotencyKey);
        if (existingIdemp) return existingIdemp;

        const initialEvent: ComplaintEvent = {
          id: `ev_${Date.now()}`,
          complaintId: newComplaint.id,
          actorUid: activeActorUid,
          actorRole: 'citizen',
          fromStatus: 'none',
          toStatus: 'submitted',
          note: 'Registered in NagarFix Demo Sandbox.',
          createdAt: nowIso,
        };
        const pubIssue = toPublicIssue(newComplaint, 0);
        const notif: NotificationItem = {
          id: `notif_${Date.now()}`,
          recipientUid: activeActorUid,
          complaintId: newComplaint.id,
          referenceCode: newComplaint.referenceCode,
          type: 'registered',
          title: `Complaint registered (${newComplaint.referenceCode})`,
          body: `Suggested routing: ${routing.departmentNameEn}.`,
          read: false,
          deepLink: `/complaints/${newComplaint.id}`,
          createdAt: nowIso,
        };

        updateSandbox((prev) => ({
          ...prev,
          complaints: [newComplaint, ...prev.complaints],
          events: { ...prev.events, [newComplaint.id]: [initialEvent] },
          publicIssues: [pubIssue, ...prev.publicIssues],
          notifications: [notif, ...prev.notifications],
        }));

        return newComplaint;
      }

      if (!firebaseConfigured || !firebaseUser) {
        throw new Error('Please sign in with Google to submit a live complaint.');
      }

      try {
        const [bundle, { doc, getDoc, serverTimestamp, writeBatch }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) throw new Error('Firebase configuration missing.');
        const { db } = bundle;

        const idempSnap = await getDoc(doc(db, 'idempotencyKeys', validated.idempotencyKey));
        if (idempSnap.exists()) {
          const existingId = String(idempSnap.data().complaintId);
          const { complaint } = await loadComplaintDetails(existingId);
          if (complaint) return complaint;
        }

        const batch = writeBatch(db);
        const cmpRef = doc(db, 'complaints', id);
        const evRef = doc(db, 'complaints', id, 'events', `ev_${Date.now()}`);
        const pubRef = doc(db, 'publicIssues', id);
        const idempRef = doc(db, 'idempotencyKeys', validated.idempotencyKey);
        const notifRef = doc(db, 'notifications', `notif_${Date.now()}`);
        const auditRef = doc(db, 'auditLogs', `aud_${Date.now()}`);

        const generalized = generalizeCoordinates(validated.lat, validated.lng);

        const firestoreComplaint: Record<string, unknown> = {
          id,
          referenceCode,
          citizenUid: firebaseUser.uid,
          categorySlug: validated.categorySlug,
          subject: validated.subject,
          description: validated.description,
          status: 'submitted',
          urgency: finalUrgency,
          immediateHazard: validated.immediateHazard,
          city: validated.city,
          locality: validated.locality,
          locationMethod: validated.locationMethod,
          suggestedDepartmentId: routing.suggestedDepartmentId,
          assignedDepartmentId: routing.suggestedDepartmentId,
          routingExplanation: routing.explanationEn.slice(0, 400),
          integrationMode: 'internal',
          hasAttachment: Boolean(payload.beforePhotoUrl),
          revision: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (validated.subcategory) firestoreComplaint.subcategory = validated.subcategory;
        if (validated.ward) firestoreComplaint.ward = validated.ward;
        if (validated.road) firestoreComplaint.road = validated.road;
        if (validated.landmark) firestoreComplaint.landmark = validated.landmark;
        if (validated.locationInstructions) firestoreComplaint.locationInstructions = validated.locationInstructions;
        if (typeof validated.lat === 'number') firestoreComplaint.lat = validated.lat;
        if (typeof validated.lng === 'number') firestoreComplaint.lng = validated.lng;

        const firestorePublic: Record<string, unknown> = {
          id,
          referenceCode,
          citizenUid: firebaseUser.uid,
          categorySlug: validated.categorySlug,
          subject: validated.subject,
          locality: validated.locality,
          status: 'submitted',
          urgency: finalUrgency,
          departmentId: routing.suggestedDepartmentId,
          confirmationCount: 0,
          moderationState: 'approved',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (validated.ward) firestorePublic.ward = validated.ward;
        if (typeof generalized.lat === 'number') firestorePublic.generalizedLat = generalized.lat;
        if (typeof generalized.lng === 'number') firestorePublic.generalizedLng = generalized.lng;

        batch.set(cmpRef, firestoreComplaint);
        batch.set(evRef, {
          id: evRef.id,
          complaintId: id,
          actorUid: firebaseUser.uid,
          actorRole: 'citizen',
          fromStatus: 'none',
          toStatus: 'submitted',
          note: 'Complaint registered via NagarFix Citizen Portal.',
          createdAt: serverTimestamp(),
        });
        batch.set(pubRef, firestorePublic);
        batch.set(idempRef, {
          id: validated.idempotencyKey,
          userId: firebaseUser.uid,
          complaintId: id,
          createdAt: serverTimestamp(),
        });
        batch.set(notifRef, {
          id: notifRef.id,
          recipientUid: firebaseUser.uid,
          complaintId: id,
          referenceCode,
          type: 'registered',
          title: `Complaint registered (${referenceCode})`,
          body: `Suggested department: ${routing.departmentNameEn}`,
          read: false,
          deepLink: `/complaints/${id}`,
          createdAt: serverTimestamp(),
        });
        batch.set(auditRef, {
          id: auditRef.id,
          actorUid: firebaseUser.uid,
          actorRole: 'citizen',
          action: 'CREATE_COMPLAINT',
          targetType: 'complaint',
          targetId: id,
          summary: `Citizen registered complaint ${referenceCode} in ${validated.locality}.`,
          createdAt: serverTimestamp(),
        });

        await batch.commit();
        await refreshLiveData();
        return newComplaint;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `complaints/${id}`);
      }
    },
    [
      activeActorUid,
      firebaseUser,
      language,
      liveRoutingRules,
      loadComplaintDetails,
      mode,
      refreshLiveData,
      sandbox.complaints,
      sandbox.routingRules,
      updateSandbox,
    ]
  );

  const transitionComplaint = useCallback(
    async (payload: TransitionPayload): Promise<Complaint> => {
      const targetList = mode === 'demo' ? sandbox.complaints : liveComplaints;
      const existing = targetList.find((c) => c.id === payload.complaintId);
      if (!existing) throw new Error('Complaint not found.');

      const check = validateStateTransition({
        fromStatus: existing.status,
        toStatus: payload.toStatus,
        role: activeActorRole,
        note: payload.note,
        resolutionSummary: payload.resolutionSummary ?? existing.resolutionSummary,
        externalForwardingEnabled: false,
        hasVerifiedExternalAck: false,
      });

      if (!check.valid) {
        throw new Error(check.reason);
      }

      const nowIso = new Date().toISOString();
      const updated: Complaint = {
        ...existing,
        status: payload.toStatus,
        assignedDepartmentId: payload.assignedDepartmentId ?? existing.assignedDepartmentId,
        assignedOfficerUid: payload.assignedOfficerUid ?? existing.assignedOfficerUid,
        resolutionSummary: payload.resolutionSummary ?? existing.resolutionSummary,
        afterPhotoUrl: payload.afterPhotoUrl ?? existing.afterPhotoUrl,
        revision: existing.revision + 1,
        updatedAt: nowIso,
      };

      const event: ComplaintEvent = {
        id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        complaintId: existing.id,
        actorUid: activeActorUid,
        actorRole: activeActorRole,
        fromStatus: existing.status,
        toStatus: payload.toStatus,
        note: sanitizePlainText(payload.note),
        createdAt: nowIso,
      };

      const auditEntry: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        actorUid: activeActorUid,
        actorRole: activeActorRole,
        action: `TRANSITION_${payload.toStatus.toUpperCase()}`,
        targetType: 'complaint',
        targetId: existing.id,
        summary: `${existing.referenceCode}: ${existing.status} -> ${payload.toStatus}. ${sanitizePlainText(payload.note)}`,
        createdAt: nowIso,
      };

      const notifType: NotificationItem['type'] =
        payload.toStatus === 'needs_clarification'
          ? 'clarification'
          : payload.toStatus === 'assigned'
            ? 'assigned'
            : payload.toStatus === 'resolution_submitted' || payload.toStatus === 'awaiting_citizen_confirmation'
              ? 'resolution'
              : payload.toStatus === 'reopened'
                ? 'reopened'
                : 'status_change';

      const notification: NotificationItem = {
        id: `notif_${Date.now()}`,
        recipientUid: existing.citizenUid,
        complaintId: existing.id,
        referenceCode: existing.referenceCode,
        type: notifType,
        title: `${existing.referenceCode} updated: ${payload.toStatus.replace(/_/g, ' ')}`,
        body: sanitizePlainText(payload.note),
        read: false,
        deepLink: `/complaints/${existing.id}`,
        createdAt: nowIso,
      };

      if (mode === 'demo') {
        updateSandbox((prev) => ({
          ...prev,
          complaints: prev.complaints.map((c) => (c.id === existing.id ? updated : c)),
          events: {
            ...prev.events,
            [existing.id]: [...(prev.events[existing.id] ?? []), event],
          },
          publicIssues: prev.publicIssues.map((p) =>
            p.id === existing.id
              ? {
                  ...p,
                  status: updated.status,
                  departmentId: updated.assignedDepartmentId,
                  afterPhotoUrl: updated.afterPhotoUrl,
                  updatedAt: nowIso,
                }
              : p
          ),
          notifications: [notification, ...prev.notifications],
          auditLogs: [auditEntry, ...prev.auditLogs],
        }));
        return updated;
      }

      if (!firebaseConfigured || !firebaseUser) throw new Error('Authentication required.');

      try {
        const [bundle, { doc, serverTimestamp, writeBatch }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) throw new Error('Firebase configuration missing.');
        const { db } = bundle;

        const batch = writeBatch(db);
        const cmpRef = doc(db, 'complaints', existing.id);
        const cmpUpdate: Record<string, unknown> = {
          status: payload.toStatus,
          revision: existing.revision + 1,
          updatedAt: serverTimestamp(),
        };
        if (payload.assignedDepartmentId) cmpUpdate.assignedDepartmentId = payload.assignedDepartmentId;
        if (payload.assignedOfficerUid) cmpUpdate.assignedOfficerUid = payload.assignedOfficerUid;
        if (payload.resolutionSummary) cmpUpdate.resolutionSummary = sanitizePlainText(payload.resolutionSummary);

        batch.update(cmpRef, cmpUpdate);
        batch.set(doc(db, 'complaints', existing.id, 'events', event.id), {
          ...event,
          createdAt: serverTimestamp(),
        });
        const pubUpdate: Record<string, unknown> = {
          status: payload.toStatus,
          updatedAt: serverTimestamp(),
        };
        if (payload.assignedDepartmentId) {
          pubUpdate.departmentId = updated.assignedDepartmentId;
        }
        batch.update(doc(db, 'publicIssues', existing.id), pubUpdate);
        batch.set(doc(db, 'notifications', notification.id), {
          ...notification,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'auditLogs', auditEntry.id), {
          ...auditEntry,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        await refreshLiveData();
        return updated;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `complaints/${existing.id}`);
      }
    },
    [
      activeActorRole,
      activeActorUid,
      firebaseUser,
      liveComplaints,
      mode,
      refreshLiveData,
      sandbox.complaints,
      updateSandbox,
    ]
  );

  const toggleConfirmation = useCallback(
    async (issueId: string) => {
      if (mode === 'demo') {
        updateSandbox((prev) => {
          const already = prev.confirmedIssueIds.includes(issueId);
          return {
            ...prev,
            confirmedIssueIds: already
              ? prev.confirmedIssueIds.filter((id) => id !== issueId)
              : [...prev.confirmedIssueIds, issueId],
            publicIssues: prev.publicIssues.map((p) =>
              p.id === issueId
                ? {
                    ...p,
                    confirmationCount: Math.max(0, p.confirmationCount + (already ? -1 : 1)),
                  }
                : p
            ),
          };
        });
        return;
      }

      if (!firebaseConfigured || !firebaseUser) {
        throw new Error('Sign in with Google to confirm civic issues.');
      }

      const confId = `${issueId}_${firebaseUser.uid}`;
      const already = liveConfirmedIds.includes(issueId);

      try {
        const [bundle, { doc, increment, serverTimestamp, writeBatch }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) throw new Error('Firebase configuration missing.');
        const { db } = bundle;

        const confRef = doc(db, 'confirmations', confId);
        const pubRef = doc(db, 'publicIssues', issueId);
        const batch = writeBatch(db);
        if (already) {
          batch.delete(confRef);
          batch.update(pubRef, {
            confirmationCount: increment(-1),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(confRef, {
            id: confId,
            issueId,
            userId: firebaseUser.uid,
            createdAt: serverTimestamp(),
          });
          batch.update(pubRef, {
            confirmationCount: increment(1),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        await refreshLiveData();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `confirmations/${confId}`);
      }
    },
    [firebaseUser, liveConfirmedIds, mode, refreshLiveData, updateSandbox]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        updateSandbox((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        }));
        return;
      }
      if (!firebaseConfigured || !firebaseUser) return;
      try {
        const [bundle, { doc, writeBatch }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) return;
        const batch = writeBatch(bundle.db);
        batch.update(doc(bundle.db, 'notifications', id), { read: true });
        await batch.commit();
        await refreshLiveData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
      }
    },
    [firebaseUser, mode, refreshLiveData, updateSandbox]
  );

  const runEscalationCheck = useCallback(async (): Promise<number> => {
    const list = mode === 'demo' ? sandbox.complaints : liveComplaints;
    const existingEsc = mode === 'demo' ? sandbox.escalations : liveEscalations;
    const overdue = evaluateOverdueComplaints(list, existingEsc);

    if (overdue.length === 0) return 0;

    const nowIso = new Date().toISOString();
    const newEscalations: EscalationRecord[] = overdue.map((o, i) => ({
      id: `esc_${Date.now()}_${i}`,
      complaintId: o.complaintId,
      referenceCode: o.referenceCode,
      level: o.recommendedLevel,
      reason: o.reason,
      triggeredByUid: activeActorUid,
      createdAt: nowIso,
    }));

    const newAudits: AuditLogEntry[] = newEscalations.map((e, i) => ({
      id: `aud_esc_${Date.now()}_${i}`,
      actorUid: activeActorUid,
      actorRole: activeActorRole,
      action: 'TRIGGER_ESCALATION',
      targetType: 'escalation',
      targetId: e.complaintId,
      summary: `${e.referenceCode} escalated to ${e.level}: ${e.reason}`,
      createdAt: nowIso,
    }));

    if (mode === 'demo') {
      updateSandbox((prev) => ({
        ...prev,
        escalations: [...newEscalations, ...prev.escalations],
        auditLogs: [...newAudits, ...prev.auditLogs],
      }));
      return newEscalations.length;
    }

    if (!firebaseConfigured || !firebaseUser) return 0;
    try {
      const [bundle, { doc, serverTimestamp, writeBatch }] = await Promise.all([
        ensureFirebaseClient(),
        import('firebase/firestore'),
      ]);
      if (!bundle) return 0;
      const batch = writeBatch(bundle.db);
      for (const e of newEscalations) {
        batch.set(doc(bundle.db, 'escalations', e.id), {
          id: e.id,
          complaintId: e.complaintId,
          level: e.level,
          reason: e.reason,
          triggeredByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      for (const a of newAudits) {
        batch.set(doc(bundle.db, 'auditLogs', a.id), {
          ...a,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await refreshLiveData();
      return newEscalations.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'escalations');
    }
  }, [
    activeActorRole,
    activeActorUid,
    firebaseUser,
    liveComplaints,
    liveEscalations,
    mode,
    refreshLiveData,
    sandbox.complaints,
    sandbox.escalations,
    updateSandbox,
  ]);

  const upsertRoutingRule = useCallback(
    async (rule: RoutingRule) => {
      if (mode === 'demo') {
        updateSandbox((prev) => ({
          ...prev,
          routingRules: prev.routingRules.some((r) => r.id === rule.id)
            ? prev.routingRules.map((r) => (r.id === rule.id ? rule : r))
            : [rule, ...prev.routingRules],
          auditLogs: [
            {
              id: `aud_${Date.now()}`,
              actorUid: activeActorUid,
              actorRole: activeActorRole,
              action: 'UPDATE_ROUTING_RULE',
              targetType: 'routing_rule',
              targetId: rule.id,
              summary: `Routing rule for ${rule.categorySlug} -> ${rule.departmentId}`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        }));
        return;
      }

      if (!firebaseConfigured || !firebaseUser) throw new Error('Admin sign-in required.');
      try {
        const [bundle, { doc, serverTimestamp, setDoc }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) throw new Error('Firebase configuration missing.');
        const ruleDoc: Record<string, unknown> = {
          id: rule.id,
          categorySlug: rule.categorySlug,
          departmentId: rule.departmentId,
          priority: rule.priority,
          active: rule.active,
          updatedAt: serverTimestamp(),
        };
        if (rule.wardPattern) ruleDoc.wardPattern = rule.wardPattern;
        await setDoc(doc(bundle.db, 'routingRules', rule.id), ruleDoc);
        await refreshLiveData();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `routingRules/${rule.id}`);
      }
    },
    [activeActorRole, activeActorUid, firebaseUser, mode, refreshLiveData, updateSandbox]
  );

  const upsertStaffMember = useCallback(
    async (member: StaffMember) => {
      if (mode === 'demo') {
        updateSandbox((prev) => ({
          ...prev,
          staff: prev.staff.some((s) => s.uid === member.uid)
            ? prev.staff.map((s) => (s.uid === member.uid ? member : s))
            : [member, ...prev.staff],
        }));
        return;
      }
      if (!firebaseConfigured || !firebaseUser) throw new Error('Admin sign-in required.');
      try {
        const [bundle, { doc, getDoc, serverTimestamp, setDoc, updateDoc }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) throw new Error('Firebase configuration missing.');
        const staffRef = doc(bundle.db, 'staff', member.uid);
        const existingStaff = await getDoc(staffRef);
        if (existingStaff.exists()) {
          await updateDoc(staffRef, {
            displayName: member.displayName,
            role: member.role,
            departmentId: member.departmentId,
            jurisdictions: member.jurisdictions,
            active: member.active,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(staffRef, {
            uid: member.uid,
            displayName: member.displayName,
            email: member.email,
            role: member.role,
            departmentId: member.departmentId,
            jurisdictions: member.jurisdictions,
            active: member.active,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshLiveData();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `staff/${member.uid}`);
      }
    },
    [firebaseUser, mode, refreshLiveData, updateSandbox]
  );

  const updateModerationState = useCallback(
    async (issueId: string, state: 'approved' | 'pending' | 'hidden') => {
      if (mode === 'demo') {
        updateSandbox((prev) => ({
          ...prev,
          publicIssues: prev.publicIssues.map((p) =>
            p.id === issueId ? { ...p, moderationState: state } : p
          ),
        }));
        return;
      }
      if (!firebaseConfigured || !firebaseUser) throw new Error('Admin sign-in required.');
      try {
        const [bundle, { doc, serverTimestamp, writeBatch }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) throw new Error('Firebase configuration missing.');
        const batch = writeBatch(bundle.db);
        batch.update(doc(bundle.db, 'publicIssues', issueId), {
          moderationState: state,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        await refreshLiveData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `publicIssues/${issueId}`);
      }
    },
    [firebaseUser, mode, refreshLiveData, updateSandbox]
  );

  const updateProfileSettings = useCallback(
    async (updates: Partial<Pick<UserProfile, 'displayName' | 'city' | 'ward' | 'inAppNotifications'>>) => {
      if (mode === 'demo') return;
      if (!firebaseConfigured || !firebaseUser || !liveUserProfile) return;
      try {
        const [bundle, { doc, serverTimestamp, writeBatch }] = await Promise.all([
          ensureFirebaseClient(),
          import('firebase/firestore'),
        ]);
        if (!bundle) return;
        const batch = writeBatch(bundle.db);
        batch.update(doc(bundle.db, 'users', firebaseUser.uid), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        await refreshLiveData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser, liveUserProfile, mode, refreshLiveData]
  );

  const resetDemo = useCallback(() => {
    setSandbox(resetDemoSandbox());
  }, []);

  const notifications = mode === 'demo' ? sandbox.notifications : liveNotifications;
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const uiValue = useMemo<CivicUiContextValue>(
    () => ({
      language,
      setLanguage,
      mode,
      setMode,
      demoPersona,
      setDemoPersona,
      demoOfficerDeptId,
      setDemoOfficerDeptId,
      firebaseUser,
      isStaff,
      isDistrictAdmin,
      unreadCount,
      resetDemo,
      warmFirebaseClient,
    }),
    [
      demoOfficerDeptId,
      demoPersona,
      firebaseUser,
      isDistrictAdmin,
      isStaff,
      language,
      mode,
      resetDemo,
      setLanguage,
      setMode,
      unreadCount,
      warmFirebaseClient,
    ]
  );

  const value = useMemo<CivicContextValue>(
    () => ({
      language,
      setLanguage,
      mode,
      setMode,
      demoPersona,
      setDemoPersona,
      demoOfficerDeptId,
      setDemoOfficerDeptId,
      firebaseUser,
      authLoading,
      firestoreConnected,
      activeActorUid,
      activeActorRole,
      isStaff,
      isDistrictAdmin,
      staffProfile:
        mode === 'live'
          ? liveStaffProfile
          : demoPersona === 'officer'
            ? {
                uid: activeActorUid,
                displayName: `Officer (${JABALPUR_DEPARTMENTS.find((d) => d.id === demoOfficerDeptId)?.shortCode ?? 'JMC'})`,
                email: 'officer-demo@example.invalid',
                role: 'officer',
                departmentId: demoOfficerDeptId,
                jurisdictions: ['All Jabalpur Wards'],
                active: true,
                createdAt: '',
                updatedAt: '',
              }
            : demoPersona === 'district_admin'
              ? sandbox.staff.find((s) => s.role === 'district_admin') ?? null
              : null,
      userProfile:
        mode === 'live'
          ? liveUserProfile
          : {
              uid: activeActorUid,
              displayName:
                demoPersona === 'district_admin'
                  ? 'District Oversight (Demo)'
                  : demoPersona === 'officer'
                    ? 'Department Officer (Demo)'
                    : 'Jabalpur Citizen (Demo)',
              preferredLanguage: language,
              city: 'Jabalpur',
              ward: 'Ward 21',
              inAppNotifications: true,
              createdAt: '',
              updatedAt: '',
            },
      complaints: mode === 'demo' ? sandbox.complaints : liveComplaints,
      eventsByComplaint: mode === 'demo' ? sandbox.events : liveEvents,
      publicIssues: mode === 'demo' ? sandbox.publicIssues : livePublicIssues,
      confirmedIssueIds: mode === 'demo' ? sandbox.confirmedIssueIds : liveConfirmedIds,
      notifications,
      auditLogs: mode === 'demo' ? sandbox.auditLogs : liveAuditLogs,
      escalations: mode === 'demo' ? sandbox.escalations : liveEscalations,
      routingRules: mode === 'demo' ? sandbox.routingRules : liveRoutingRules,
      staffRegistry: mode === 'demo' ? sandbox.staff : liveStaffRegistry,
      loadingData,
      signInWithGoogle,
      signOutUser,
      refreshLiveData,
      loadComplaintDetails,
      createComplaint,
      transitionComplaint,
      toggleConfirmation,
      markNotificationRead,
      runEscalationCheck,
      upsertRoutingRule,
      upsertStaffMember,
      updateModerationState,
      updateProfileSettings,
      resetDemo,
    }),
    [
      activeActorRole,
      activeActorUid,
      authLoading,
      createComplaint,
      demoOfficerDeptId,
      demoPersona,
      firebaseUser,
      firestoreConnected,
      isDistrictAdmin,
      isStaff,
      language,
      liveAuditLogs,
      liveComplaints,
      liveConfirmedIds,
      liveEscalations,
      liveEvents,
      livePublicIssues,
      liveRoutingRules,
      liveStaffProfile,
      liveStaffRegistry,
      liveUserProfile,
      loadComplaintDetails,
      loadingData,
      markNotificationRead,
      mode,
      notifications,
      refreshLiveData,
      resetDemo,
      runEscalationCheck,
      sandbox.auditLogs,
      sandbox.complaints,
      sandbox.confirmedIssueIds,
      sandbox.escalations,
      sandbox.events,
      sandbox.publicIssues,
      sandbox.routingRules,
      sandbox.staff,
      setLanguage,
      setMode,
      signInWithGoogle,
      signOutUser,
      toggleConfirmation,
      transitionComplaint,
      updateModerationState,
      updateProfileSettings,
      upsertRoutingRule,
      upsertStaffMember,
    ]
  );

  return (
    <CivicUiContext.Provider value={uiValue}>
      <CivicContext.Provider value={value}>{children}</CivicContext.Provider>
    </CivicUiContext.Provider>
  );
};

export function useCivicUi() {
  const ctx = useContext(CivicUiContext);
  if (!ctx) throw new Error('useCivicUi must be used within CivicProvider');
  return ctx;
}

export function useCivic() {
  const ctx = useContext(CivicContext);
  if (!ctx) throw new Error('useCivic must be used within CivicProvider');
  return ctx;
}
