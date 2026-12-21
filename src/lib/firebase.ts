// Firebase Configuration & Initialization for instilll
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";
import {
  getFirestore,
  collection,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
  Firestore,
  DocumentData,
  QuerySnapshot
} from "firebase/firestore";
import { getAuth, Auth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, User } from "firebase/auth";

export type FirebaseUser = User;


// Web app's Firebase configuration
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAsfVqh6wsuJ7AaLksj4-HtwmQBH9U7FbQ",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "still-wellness-cd4d4.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "still-wellness-cd4d4",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "still-wellness-cd4d4.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1044318322389",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1044318322389:web:5a5c31a7321d851c6f2c5c",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-7KECK0FC13"
};

// Initialize Primary Firebase App (singleton pattern)
export const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Cloud Firestore
export const db: Firestore = getFirestore(app);

// Initialize Firebase Auth (Primary App)
export const auth: Auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Initialize Analytics (Safe for SSR / Non-browser environments)
export let analytics: Analytics | null = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch(() => {
    // Analytics unsupported in this environment (e.g. adblocker, headless)
  });
}

// ----------------------------------------------------
// Authentication Helpers
// ----------------------------------------------------

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName && displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }
  return credential.user;
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

// ----------------------------------------------------
// Therapist Onboarding Types & Helper Functions
// ----------------------------------------------------

export interface TherapistApplication {
  name: string;
  title: string;
  credentials?: string;
  licenseNumber?: string;
  licenseState?: string;
  specialties: string[];
  bio: string;
  rate: number;
  hourlyRate?: number;
  sessionMinutes?: number;
  currency?: 'INR' | 'USD';
  email: string;
  phone?: string;
  sessionFormats: ('video' | 'audio' | 'chat')[];
  status?: 'pending_verification' | 'active' | 'archived';
  avatarBg?: string;
  rating?: string;
  reviewsCount?: number;
  yearsExperience?: number;
  timezone?: string;
  availableSlots?: string[];
  languages?: string[];
}

export interface TherapistRecord {
  id: string;
  name: string;
  title?: string;
  credentials?: string;
  licenseNumber?: string;
  licenseState?: string;
  specialties?: string[];
  specialty?: string;
  bio: string;
  rate?: number;
  hourlyRate?: number;
  sessionMinutes?: number;
  sessionDurationMinutes?: number;
  durationMinutes?: number;
  currency?: 'INR' | 'USD';
  email?: string;
  phone?: string;
  sessionFormats?: ('video' | 'audio' | 'chat')[];
  status?: 'pending_verification' | 'active' | 'archived';
  verified?: boolean;
  isVerified?: boolean;
  online?: boolean;
  isOnline?: boolean;
  avatarBg?: string;
  rating?: string;
  reviewsCount?: number;
  yearsExperience?: number;
  timezone?: string;
  availableSlots?: string[];
  languages?: string[];
  createdAt?: any;
}

/**
 * Onboards a therapist by adding their profile to the 'therapists' collection.
 * Tries the serverless Vercel API endpoint first (for server-side validation/admin notification),
 * with seamless client-side Firestore fallback.
 */
export async function onboardTherapist(
  data: TherapistApplication
): Promise<{ success: boolean; id: string; source: 'api' | 'firestore' }> {
  const numericRate = Number(data.rate || data.hourlyRate || 1000);
  const numericMinutes = Math.min(240, Math.max(10, Math.round(Number(data.sessionMinutes || 50))));
  const displayTitle = (data.title || data.credentials || 'Counselling Psychologist').trim();

  const payload = {
    ...data,
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    bio: data.bio.trim(),
    yearsExperience: Math.max(0, Math.round(Number(data.yearsExperience) || 0)),
    title: displayTitle,
    credentials: displayTitle,
    licenseNumber: data.licenseNumber?.trim() || '',
    licenseState: data.licenseState?.trim() || '',
    rate: numericRate,
    hourlyRate: numericRate,
    sessionMinutes: numericMinutes,
    sessionDurationMinutes: numericMinutes,
    durationMinutes: numericMinutes,
    currency: data.currency || 'INR',
    availableSlots: data.availableSlots || [
      'Today 3:00 PM',
      'Tomorrow 10:00 AM',
      'Thursday 2:00 PM',
    ],
    languages: data.languages || ['English'],
    specialty: data.specialties && data.specialties.length > 0 ? data.specialties[0] : 'Counselling & Emotional Well-Being',
    specialties: data.specialties && data.specialties.length > 0 ? data.specialties : ['Somatic Care', 'Integrative Wellness'],
    online: false,
    isOnline: false,
    verified: false,
    isVerified: false,
    status: data.status || 'pending_verification',
    rating: 5.0,
    reviewCount: data.reviewsCount || 0,
    reviewsCount: data.reviewsCount || 0,
    avatarBg: data.avatarBg || 'bg-pop-lime text-pop-forest border-pop-forest',
  };

  // Attempt 1: Call Vercel API endpoint if available
  try {
    const res = await fetch('/api/onboard-therapist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const json = await res.json();
      return { success: true, id: json.id || 'api-ok', source: 'api' };
    }
  } catch (err) {
    // Fall back to direct Firestore write below
    console.warn('Vercel API endpoint unavailable, falling back to direct Firestore write.', err);
  }

  // Attempt 2: Direct write to Firestore
  if (!auth.currentUser) {
    throw new Error('You must be signed in as an admin to onboard a therapist.');
  }

  const therapistsCol = collection(db, 'therapists');
  const docRef = doc(therapistsCol);
  try {
    await setDoc(docRef, {
      ...payload,
      id: docRef.id,
      createdAt: serverTimestamp(),
    });
  } catch (err: any) {
    console.error('Firestore onboard write failed:', {
      signedInEmail: auth.currentUser.email,
      uid: auth.currentUser.uid,
      payloadKeys: Object.keys(payload),
      err,
    });
    if (err?.code === 'permission-denied') {
      throw new Error(
        `Permission denied for "${auth.currentUser.email || auth.currentUser.uid}". Make sure you are signed in with an admin account and the updated Firestore rules are published.`
      );
    }
    throw err;
  }

  return { success: true, id: docRef.id, source: 'firestore' };
}

export interface BasicProfilePayload {
  uid?: string;
  name: string;
  email: string;
  phone: string;
  yearsExperience: number;
  specialties: string[];
  sessionMinutes: number;
  rate: number;
  bio: string;
  availableSlots: string[];
  photoUrl?: string;
}

/**
 * Saves or updates a therapist's Basic Profile & Availability directly in Firestore.
 * Uses the user's UID as the document ID when signed in so repeated saves update the same record.
 */
export async function saveTherapistBasicProfile(
  data: BasicProfilePayload
): Promise<{ success: boolean; id: string }> {
  const docId = data.uid || `therapist_${Date.now()}`;
  const therapistRef = doc(db, 'therapists', docId);

  await setDoc(
    therapistRef,
    {
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone.trim(),
      title: 'Counselling Psychologist',
      credentials: 'Counselling Psychologist',
      yearsExperience: Number(data.yearsExperience) || 0,
      specialties: data.specialties,
      sessionMinutes: Number(data.sessionMinutes) || 50,
      sessionDurationMinutes: Number(data.sessionMinutes) || 50,
      durationMinutes: Number(data.sessionMinutes) || 50,
      rate: Number(data.rate) || 1000,
      hourlyRate: Number(data.rate) || 1000,
      currency: 'INR',
      bio: data.bio.trim(),
      availableSlots: data.availableSlots,
      photoUrl: data.photoUrl && /^https?:\/\//i.test(data.photoUrl) ? data.photoUrl : '',
      id: docId,
      specialty: data.specialties[0] || 'Counselling & Emotional Well-Being',
      online: true,
      isOnline: true,
      verified: true,
      isVerified: true,
      status: 'pending_verification',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return { success: true, id: docId };
}

export const ADMIN_EMAILS = [
  'gauravrobin2000415@gmail.com',
  'royshilwant@gmail.com',
];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Deletes an onboarded therapist document from Firestore (admin-only per firestore.rules).
 */
export async function deleteTherapist(therapistId: string): Promise<void> {
  await deleteDoc(doc(db, 'therapists', therapistId));
}

/**
 * Approves a therapist candidate (sets id, status to 'active', verified/isVerified & online/isOnline to true).
 */
export async function approveTherapist(therapistId: string): Promise<void> {
  await updateDoc(doc(db, 'therapists', therapistId), {
    id: therapistId,
    status: 'active',
    verified: true,
    isVerified: true,
    online: true,
    isOnline: true,
    updatedAt: serverTimestamp(),
  });
}

export interface AdminTherapistUpdate {
  name: string;
  title: string;
  credentials?: string;
  specialty?: string;
  specialties?: string[];
  yearsExperience: number;
  rate: number;
  sessionDurationMinutes: number;
  bio: string;
  phone?: string;
  licenseNumber?: string;
  licenseState?: string;
  availableSlots?: string[];
  sessionFormats?: ('video' | 'audio' | 'chat')[];
  timezone?: string;
  status?: 'pending_verification' | 'active' | 'archived';
  online?: boolean;
  verified?: boolean;
}

/**
 * Updates a therapist candidate's profile fields from the Admin Console across all 4 sections.
 */
export async function updateTherapistByAdmin(
  therapistId: string,
  updates: AdminTherapistUpdate
): Promise<void> {
  const numericRate = Number(updates.rate) || 1000;
  const numericMinutes = Math.min(240, Math.max(10, Number(updates.sessionDurationMinutes) || 50));
  const isOnline = updates.online ?? true;
  const isVerified = updates.verified ?? (updates.status === 'active');

  await updateDoc(doc(db, 'therapists', therapistId), {
    id: therapistId,
    name: updates.name.trim(),
    title: updates.title.trim(),
    credentials: (updates.credentials ?? updates.title).trim(),
    specialty: (updates.specialty || 'Counselling & Emotional Well-Being').trim(),
    ...(updates.specialties ? { specialties: updates.specialties } : {}),
    yearsExperience: Math.max(0, Number(updates.yearsExperience) || 0),
    rate: numericRate,
    hourlyRate: numericRate,
    sessionMinutes: numericMinutes,
    sessionDurationMinutes: numericMinutes,
    durationMinutes: numericMinutes,
    bio: updates.bio.trim(),
    ...(updates.phone !== undefined ? { phone: updates.phone.trim() } : {}),
    ...(updates.licenseNumber !== undefined ? { licenseNumber: updates.licenseNumber.trim() } : {}),
    ...(updates.licenseState !== undefined ? { licenseState: updates.licenseState.trim() } : {}),
    ...(updates.availableSlots ? { availableSlots: updates.availableSlots } : {}),
    ...(updates.sessionFormats ? { sessionFormats: updates.sessionFormats } : {}),
    ...(updates.timezone ? { timezone: updates.timezone.trim() } : {}),
    ...(updates.status ? { status: updates.status } : {}),
    online: isOnline,
    isOnline: isOnline,
    verified: isVerified,
    isVerified: isVerified,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Fetches all verified/active therapists from Firestore.
 */
export async function fetchTherapists(): Promise<TherapistRecord[]> {
  try {
    const therapistsCol = collection(db, 'therapists');
    // Fetch active or pending for directory view
    const q = query(therapistsCol, orderBy('createdAt', 'desc'));
    const snapshot: QuerySnapshot<DocumentData> = await getDocs(q);
    
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as TherapistApplication),
    }));
  } catch (err) {
    console.error('Error fetching therapists from Firestore:', err);
    return [];
  }
}

/**
 * Real-time listener for the therapists collection.
 */
export function subscribeToTherapists(
  callback: (therapists: TherapistRecord[]) => void
): () => void {
  const therapistsCol = collection(db, 'therapists');
  return onSnapshot(
    therapistsCol,
    (snapshot) => {
      const records = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as TherapistApplication),
      }));
      callback(records);
    },
    (err) => {
      console.warn('Firestore real-time subscription error:', err);
    }
  );
}
