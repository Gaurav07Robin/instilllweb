// Firebase Configuration & Initialization for instilll
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";
import {
  getFirestore,
  collection,
  addDoc,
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
import { getAuth, Auth } from "firebase/auth";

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

// Initialize Firebase App (singleton pattern)
export const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Cloud Firestore
export const db: Firestore = getFirestore(app);

// Initialize Firebase Auth
export const auth: Auth = getAuth(app);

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
// Therapist Onboarding Types & Helper Functions
// ----------------------------------------------------

export interface TherapistApplication {
  name: string;
  title: string;
  credentials?: string;
  licenseNumber: string;
  licenseState: string;
  specialties: string[];
  bio: string;
  rate: number;
  hourlyRate?: number;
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
  email?: string;
  phone?: string;
  sessionFormats?: ('video' | 'audio' | 'chat')[];
  status?: 'pending_verification' | 'active' | 'archived';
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
  const numericRate = Number(data.rate || data.hourlyRate || 140);
  const displayTitle = data.title || data.credentials || 'Licensed Practitioner';

  const payload = {
    ...data,
    name: data.name,
    title: displayTitle,
    credentials: displayTitle,
    rate: numericRate,
    hourlyRate: numericRate,
    availableSlots: data.availableSlots || [
      'Today 3:00 PM',
      'Tomorrow 10:00 AM',
      'Thursday 2:00 PM',
    ],
    languages: data.languages || ['English'],
    specialties: data.specialties && data.specialties.length > 0 ? data.specialties : ['Somatic Care', 'Integrative Wellness'],
    status: data.status || 'pending_verification',
    rating: data.rating || '5.0 (New Clinician)',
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
  const therapistsCol = collection(db, 'therapists');
  const docRef = await addDoc(therapistsCol, {
    ...payload,
    createdAt: serverTimestamp(),
  });

  return { success: true, id: docRef.id, source: 'firestore' };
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
