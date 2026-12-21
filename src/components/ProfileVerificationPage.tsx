import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  User,
  GraduationCap,
  Landmark,
  FileSignature,
  CheckCircle2,
  AlertCircle,
  Save,
  Send,
  Camera,
  ShieldCheck,
  Clock,
  Upload,
  FileText,
  X,
  Download,
  BadgeCheck,
  Info,
  Trash2,
  Pencil,
  Check,
} from 'lucide-react';
import {
  FirebaseUser,
  TherapistRecord,
  onboardTherapist,
  saveTherapistBasicProfile,
  subscribeToTherapists,
  deleteTherapist,
  approveTherapist,
  updateTherapistByAdmin,
  isAdminEmail,
} from '../lib/firebase';
import { soundEngine } from '../utils/audio';

interface ProfileVerificationPageProps {
  user: FirebaseUser | null;
  onBackToHome: () => void;
}

type TabId = 'basic' | 'credentials' | 'kyc' | 'legal';

interface UploadedDocMeta {
  name: string;
  size: number;
  type: string;
}

interface DaySchedule {
  enabled: boolean;
  start: string;
  end: string;
}

interface ProfileFormState {
  // Tab 1: Basic Profile & Availability
  avatarUrl: string;
  name: string;
  email: string;
  phone: string;
  yearsExperience: number;
  specialties: string[];
  sessionMinutes: number;
  rate: number;
  bio: string;
  weeklySchedule: Record<string, DaySchedule>;

  // Tab 2: Credentials & Qualifications
  highestDegree: string;
  studyMode: 'Regular / Full-Time' | 'Distance / Online';
  universityName: string;
  graduationYear: string;
  degreeCertificate: UploadedDocMeta | null;
  regulatoryType: string;
  regulatoryUid: string;
  registrationCertificate: UploadedDocMeta | null;
  internshipProof: UploadedDocMeta | null;

  // Tab 3: Identity, Bank & Tax KYC
  panNumber: string;
  panCardDoc: UploadedDocMeta | null;
  aadhaarMasked: string;
  aadhaarCardDoc: UploadedDocMeta | null;
  accountHolderName: string;
  bankAccountNumber: string;
  confirmAccountNumber: string;
  ifscCode: string;
  cancelledChequeDoc: UploadedDocMeta | null;
  gstRegistered: boolean;
  gstinNumber: string;
  gstCertificateDoc: UploadedDocMeta | null;

  // Tab 4: Scope of Practice & Legal Agreement
  agreeIndependent: boolean;
  agreeNonMedicalScope: boolean;
  agreeCrisisProtocol: boolean;
  signedCopyDoc: UploadedDocMeta | null;
  signedAt: string | null;
}

const FOCUS_AREAS = [
  'Anxiety & Stress',
  'Trauma & PTSD',
  'Depression & Mood',
  'Burnout & Overwhelm',
  'Sleep & Insomnia',
  'Relationships',
  'Mindfulness & Somatic Care',
];

const DEGREE_OPTIONS = [
  'MA / MSc in Counselling Psychology',
  'MA in Psychology / Applied Psychology',
  'MSc in Psychology / Applied Psychology',
  'MA / MSc in Clinical Psychology',
  'Postgraduate Diploma in Guidance & Counselling (PGDGC)',
  'MPhil / PsyD / PhD in Psychology',
];

const REGULATORY_OPTIONS = [
  'NCAHP UID (Regular Registration)',
  'NCAHP Provisional Receipt (Form PR-1)',
  'RCI CRR Number (Clinical / Rehabilitation Psychologist)',
  'Voluntary Association ID (e.g., CCI / IACP)',
  'Applied / Not Yet Registered',
];

const NOT_REGISTERED_OPTION = 'Applied / Not Yet Registered';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const DEFAULT_WEEKLY_SCHEDULE: Record<string, DaySchedule> = {
  Mon: { enabled: true, start: '10:00', end: '18:00' },
  Tue: { enabled: true, start: '10:00', end: '18:00' },
  Wed: { enabled: true, start: '10:00', end: '18:00' },
  Thu: { enabled: true, start: '10:00', end: '18:00' },
  Fri: { enabled: true, start: '10:00', end: '18:00' },
  Sat: { enabled: false, start: '10:00', end: '14:00' },
  Sun: { enabled: false, start: '10:00', end: '14:00' },
};

const AGREEMENT_TEXT = `INDEPENDENT PRACTITIONER & SCOPE-OF-PRACTICE AGREEMENT

1. Independent Contractor Status: The Practitioner joins the Platform as an independent professional and not as an employee, partner, or agent of the Company.

2. Counselling-Only Scope: The Practitioner agrees to provide solely non-medical counselling, behavioural guidance, and emotional well-being support. Even if holding an RCI license or clinical degree, the Practitioner shall NOT conduct formal clinical diagnostic testing, issue psychiatric diagnoses, or prescribe/recommend medication through the Platform.

3. Credential Accuracy: The Practitioner warrants that all uploaded degrees, NCAHP/RCI registrations, and KYC documents are genuine.

4. Crisis & Emergency Protocol: If a user exhibits signs of acute suicidal ideation, self-harm, or severe psychiatric crisis, the Practitioner shall immediately follow crisis escalation protocols and refer the user to emergency medical services or India's 24/7 Tele-MANAS helpline (14416).

5. Data Privacy (DPDP Act Compliance): The Practitioner agrees to maintain strict client confidentiality and comply with India's Digital Personal Data Protection (DPDP) Act.

6. Indemnity: The Practitioner agrees to indemnify and hold the Company harmless against any claims, damages, or liabilities arising out of professional negligence, breach of scope, or misrepresentation of credentials.`;

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/** Builds a valid single-page PDF blob for the practitioner agreement without external dependencies. */
function buildAgreementPdfBlob(practitionerName: string, signedAt: string | null): Blob {
  const lines = [
    'instilll - INDEPENDENT PRACTITIONER & SCOPE-OF-PRACTICE AGREEMENT',
    `Practitioner: ${practitionerName || 'Counselling Psychologist'}`,
    `Status: ${signedAt ? `Digitally Signed on ${new Date(signedAt).toLocaleString()}` : 'Unsigned Copy'}`,
    '',
    '1. Independent Contractor Status: The Practitioner joins the Platform as an',
    'independent professional and not as an employee, partner, or agent of the Company.',
    '',
    '2. Counselling-Only Scope: The Practitioner agrees to provide solely non-medical',
    'counselling, behavioural guidance, and emotional well-being support. Even if',
    'holding an RCI license or clinical degree, the Practitioner shall NOT conduct',
    'formal clinical diagnostic testing, issue psychiatric diagnoses, or prescribe or',
    'recommend medication through the Platform.',
    '',
    '3. Credential Accuracy: The Practitioner warrants that all uploaded degrees,',
    'NCAHP/RCI registrations, and KYC documents are genuine.',
    '',
    '4. Crisis & Emergency Protocol: If a user exhibits signs of acute suicidal ideation,',
    'self-harm, or severe psychiatric crisis, the Practitioner shall immediately follow',
    "crisis escalation protocols and refer the user to emergency medical services or",
    "India's 24/7 Tele-MANAS helpline (14416).",
    '',
    '5. Data Privacy (DPDP Act Compliance): The Practitioner agrees to maintain strict',
    "client confidentiality and comply with India's Digital Personal Data Protection",
    '(DPDP) Act.',
    '',
    '6. Indemnity: The Practitioner agrees to indemnify and hold the Company harmless',
    'against any claims, damages, or liabilities arising out of professional',
    'negligence, breach of scope, or misrepresentation of credentials.',
  ];

  const escapePdfText = (txt: string) =>
    txt.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  const textOps = lines
    .map((line, i) => `1 0 0 1 48 ${750 - i * 20} Tm (${escapePdfText(line)}) Tj`)
    .join('\n');

  const streamContent = `BT\n/F1 10 Tf\n${textOps}\nET`;
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

interface FileUploadBoxProps {
  label: string;
  helperText?: string;
  optional?: boolean;
  disabled?: boolean;
  value: UploadedDocMeta | null;
  onChange: (file: UploadedDocMeta | null) => void;
}

const FileUploadBox: React.FC<FileUploadBoxProps> = ({
  label,
  helperText,
  optional = false,
  disabled = false,
  value,
  onChange,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file?: File) => {
    if (!file || disabled) return;
    soundEngine.playStepClick();
    onChange({ name: file.name, size: file.size, type: file.type });
  };

  return (
    <div>
      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
        {label}{' '}
        {optional ? (
          <span className="text-slate-400 font-normal">(Optional)</span>
        ) : (
          <span>*</span>
        )}
      </label>

      {value ? (
        <div className="p-3.5 rounded-2xl bg-pop-lime/25 border-2 border-pop-forest/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white border border-pop-forest/30 flex items-center justify-center flex-shrink-0 text-pop-forest">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{value.name}</p>
              <p className="text-[11px] font-mono text-slate-500">
                {Math.max(1, Math.round(value.size / 1024))} KB
              </p>
            </div>
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playStepClick();
                onChange(null);
              }}
              aria-label={`Remove ${label}`}
              className="p-1.5 rounded-full hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`p-4 rounded-2xl border-2 border-dashed text-center transition-all ${
            disabled
              ? 'bg-slate-100/70 border-slate-200 text-slate-400 cursor-not-allowed'
              : isDragging
              ? 'bg-pop-lime/25 border-pop-forest text-pop-forest cursor-pointer'
              : 'bg-slate-50/70 border-slate-300 hover:border-pop-forest hover:bg-pop-cream/70 text-slate-600 cursor-pointer'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            disabled={disabled}
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="hidden"
          />
          <div className="flex flex-col items-center gap-1">
            <Upload className="w-4 h-4 text-pop-forest" />
            <span className="text-xs font-semibold">
              {disabled
                ? 'Not required while registration is pending'
                : 'Drag & drop or click to upload'}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              PDF, JPG, or PNG
            </span>
          </div>
        </div>
      )}

      {helperText && (
        <p className="text-[11px] text-slate-500 mt-1.5">{helperText}</p>
      )}
    </div>
  );
};

export const ProfileVerificationPage: React.FC<ProfileVerificationPageProps> = ({
  user,
  onBackToHome,
}) => {
  const storageKey = `instilll_counsellor_profile_v2_${user?.uid || 'guest'}`;

  const [activeTab, setActiveTab] = useState<TabId>('basic');
  const [verificationStatus, setVerificationStatus] = useState<'pending' | 'submitted'>('pending');
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingBasic, setIsSavingBasic] = useState(false);
  const [therapistsList, setTherapistsList] = useState<TherapistRecord[]>([]);
  const [adminFilter, setAdminFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTab, setEditTab] = useState<'profile' | 'credentials' | 'availability' | 'verification'>('profile');
  const [savingEditId, setSavingEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    name: '',
    title: '',
    specialty: '',
    yearsExperience: 0,
    rate: 1000,
    sessionDurationMinutes: 50,
    bio: '',
    phone: '',
    credentials: '',
    licenseNumber: '',
    licenseState: '',
    availableSlotsText: '',
    sessionFormats: ['video', 'audio'] as ('video' | 'audio' | 'chat')[],
    timezone: 'Asia/Kolkata',
    status: 'pending_verification' as 'pending_verification' | 'active' | 'archived',
    online: true,
    verified: false,
  });

  const isAdmin = isAdminEmail(user?.email);

  const isApprovedRecord = (rec: TherapistRecord) =>
    rec.status === 'active' || (rec.status !== 'pending_verification' && (rec.verified === true || rec.isVerified === true));

  const approvedCount = therapistsList.filter(isApprovedRecord).length;
  const pendingCount = therapistsList.length - approvedCount;
  const filteredTherapists = therapistsList.filter((rec) => {
    if (adminFilter === 'pending') return !isApprovedRecord(rec);
    if (adminFilter === 'approved') return isApprovedRecord(rec);
    return true;
  });

  useEffect(() => {
    if (!isAdmin) {
      setTherapistsList([]);
      return;
    }
    const unsubscribe = subscribeToTherapists((records) => {
      setTherapistsList(records);
    });
    return () => unsubscribe();
  }, [isAdmin]);

  const handleApproveTherapist = async (rec: TherapistRecord) => {
    setSaveFeedback(null);
    setApprovingId(rec.id);
    soundEngine.playBreatheBell();
    try {
      await approveTherapist(rec.id);
      setSaveFeedback({
        type: 'success',
        text: `Approved "${rec.name}" — profile is now verified & live.`,
      });
    } catch (err: any) {
      setSaveFeedback({
        type: 'error',
        text: err?.message || 'Could not approve therapist.',
      });
    } finally {
      setApprovingId(null);
    }
  };

  const startEditingTherapist = (rec: TherapistRecord) => {
    soundEngine.playStepClick();
    setConfirmDeleteId(null);
    setEditingId(rec.id);
    setEditTab('profile');
    setEditDraft({
      name: rec.name || '',
      title: rec.title || rec.credentials || 'Counselling Psychologist',
      specialty: rec.specialty || (rec.specialties && rec.specialties[0]) || 'Counselling & Emotional Well-Being',
      yearsExperience: rec.yearsExperience ?? 0,
      rate: rec.rate || rec.hourlyRate || 1000,
      sessionDurationMinutes: rec.sessionDurationMinutes || rec.durationMinutes || rec.sessionMinutes || 50,
      bio: rec.bio || '',
      phone: rec.phone || '',
      credentials: rec.credentials || rec.title || '',
      licenseNumber: rec.licenseNumber || '',
      licenseState: rec.licenseState || '',
      availableSlotsText: (rec.availableSlots || ['Today 3:00 PM', 'Tomorrow 10:00 AM']).join(', '),
      sessionFormats: rec.sessionFormats && rec.sessionFormats.length > 0 ? rec.sessionFormats : ['video', 'audio'],
      timezone: rec.timezone || 'Asia/Kolkata',
      status: rec.status || 'pending_verification',
      online: rec.online ?? rec.isOnline ?? true,
      verified: rec.verified ?? rec.isVerified ?? (rec.status === 'active'),
    });
  };

  const handleSaveAdminEdit = async (rec: TherapistRecord) => {
    if (!editDraft.name.trim()) {
      setSaveFeedback({ type: 'error', text: 'Therapist name cannot be empty.' });
      return;
    }
    setSaveFeedback(null);
    setSavingEditId(rec.id);
    soundEngine.playStepClick();
    const parsedSlots = editDraft.availableSlotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await updateTherapistByAdmin(rec.id, {
        name: editDraft.name,
        title: editDraft.title,
        credentials: editDraft.credentials,
        specialty: editDraft.specialty,
        yearsExperience: editDraft.yearsExperience,
        rate: editDraft.rate,
        sessionDurationMinutes: editDraft.sessionDurationMinutes,
        bio: editDraft.bio,
        phone: editDraft.phone,
        licenseNumber: editDraft.licenseNumber,
        licenseState: editDraft.licenseState,
        availableSlots: parsedSlots.length > 0 ? parsedSlots : ['Today 3:00 PM'],
        sessionFormats: editDraft.sessionFormats,
        timezone: editDraft.timezone,
        status: editDraft.status,
        online: editDraft.online,
        verified: editDraft.verified,
      });
      setEditingId(null);
      setSaveFeedback({
        type: 'success',
        text: `Updated all sections for "${editDraft.name.trim()}".`,
      });
    } catch (err: any) {
      setSaveFeedback({
        type: 'error',
        text: err?.message || 'Could not update therapist profile.',
      });
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDeleteTherapist = async (rec: TherapistRecord) => {
    setSaveFeedback(null);
    setDeletingId(rec.id);
    soundEngine.playStepClick();
    try {
      await deleteTherapist(rec.id);
      setConfirmDeleteId(null);
      if (editingId === rec.id) setEditingId(null);
      setSaveFeedback({
        type: 'success',
        text: `Deleted therapist "${rec.name}" (${rec.id}).`,
      });
    } catch (err: any) {
      setSaveFeedback({
        type: 'error',
        text: err?.message || 'Could not delete therapist. Ensure admin Firestore rules are published.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const [form, setForm] = useState<ProfileFormState>(() => {
    const defaults: ProfileFormState = {
      avatarUrl: user?.photoURL || '',
      name: user?.displayName || '',
      email: user?.email || 'practitioner@instilll.in',
      phone: '',
      yearsExperience: 2,
      specialties: ['Anxiety & Stress', 'Mindfulness & Somatic Care'],
      sessionMinutes: 50,
      rate: 1000,
      bio: '',
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,

      highestDegree: DEGREE_OPTIONS[0],
      studyMode: 'Regular / Full-Time',
      universityName: '',
      graduationYear: '',
      degreeCertificate: null,
      regulatoryType: REGULATORY_OPTIONS[0],
      regulatoryUid: '',
      registrationCertificate: null,
      internshipProof: null,

      panNumber: '',
      panCardDoc: null,
      aadhaarMasked: '',
      aadhaarCardDoc: null,
      accountHolderName: user?.displayName || '',
      bankAccountNumber: '',
      confirmAccountNumber: '',
      ifscCode: '',
      cancelledChequeDoc: null,
      gstRegistered: false,
      gstinNumber: '',
      gstCertificateDoc: null,

      agreeIndependent: false,
      agreeNonMedicalScope: false,
      agreeCrisisProtocol: false,
      signedCopyDoc: null,
      signedAt: null,
    };

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...defaults,
          ...parsed.form,
          weeklySchedule: { ...DEFAULT_WEEKLY_SCHEDULE, ...(parsed.form?.weeklySchedule || {}) },
        };
      }
    } catch {
      // Ignore storage parse issues
    }
    return defaults;
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.status === 'submitted') {
          setVerificationStatus('submitted');
        }
        if (parsed.form) {
          setForm((prev) => ({
            ...prev,
            ...parsed.form,
            weeklySchedule: { ...DEFAULT_WEEKLY_SCHEDULE, ...(parsed.form.weeklySchedule || {}) },
          }));
        }
      } else if (user) {
        setForm((prev) => ({
          ...prev,
          name: prev.name || user.displayName || '',
          email: user.email || prev.email,
          avatarUrl: prev.avatarUrl || user.photoURL || '',
          accountHolderName: prev.accountHolderName || user.displayName || '',
        }));
      }
    } catch {
      // Ignore storage read issues
    }
  }, [storageKey, user]);

  const isRegulatoryPending = form.regulatoryType === NOT_REGISTERED_OPTION;

  // Per-tab mandatory validation checks
  const tabStatus = useMemo(() => {
    const activeDaysCount = WEEKDAYS.filter((d) => form.weeklySchedule[d]?.enabled).length;
    const basicComplete =
      form.name.trim().length >= 2 &&
      form.phone.replace(/\D/g, '').length >= 10 &&
      form.sessionMinutes >= 15 &&
      form.rate >= 1 &&
      form.bio.trim().length >= 15 &&
      form.specialties.length > 0 &&
      activeDaysCount > 0;

    const gradYearNum = Number(form.graduationYear);
    const gradYearValid =
      form.graduationYear.trim().length === 4 &&
      gradYearNum >= 1970 &&
      gradYearNum <= new Date().getFullYear() + 1;
    const regUidValid = isRegulatoryPending || form.regulatoryUid.trim().length >= 3;
    const regCertValid = isRegulatoryPending || Boolean(form.registrationCertificate);

    const credentialsComplete =
      Boolean(form.highestDegree) &&
      form.universityName.trim().length >= 2 &&
      gradYearValid &&
      Boolean(form.degreeCertificate) &&
      Boolean(form.regulatoryType) &&
      regUidValid &&
      regCertValid;

    const panValid = PAN_REGEX.test(form.panNumber.trim());
    const bankMatch =
      form.bankAccountNumber.trim().length >= 6 &&
      form.bankAccountNumber.trim() === form.confirmAccountNumber.trim();
    const ifscValid = IFSC_REGEX.test(form.ifscCode.trim());
    const gstValid =
      !form.gstRegistered ||
      (form.gstinNumber.trim().length >= 15 && Boolean(form.gstCertificateDoc));

    const kycComplete =
      panValid &&
      Boolean(form.panCardDoc) &&
      form.accountHolderName.trim().length >= 2 &&
      bankMatch &&
      ifscValid &&
      Boolean(form.cancelledChequeDoc) &&
      gstValid;

    const legalComplete =
      form.agreeIndependent &&
      form.agreeNonMedicalScope &&
      form.agreeCrisisProtocol &&
      (Boolean(form.signedAt) || Boolean(form.signedCopyDoc));

    return {
      basic: basicComplete,
      credentials: credentialsComplete,
      kyc: kycComplete,
      legal: legalComplete,
    };
  }, [form, isRegulatoryPending]);

  const completedTabCount = [
    tabStatus.basic,
    tabStatus.credentials,
    tabStatus.kyc,
    tabStatus.legal,
  ].filter(Boolean).length;

  const progressPercent = Math.round((completedTabCount / 4) * 100);
  const allMandatoryComplete =
    tabStatus.basic && tabStatus.credentials && tabStatus.kyc && tabStatus.legal;

  const handleToggleFocusArea = (area: string) => {
    soundEngine.playScrubTick();
    setForm((prev) => {
      const exists = prev.specialties.includes(area);
      const next = exists
        ? prev.specialties.filter((s) => s !== area)
        : [...prev.specialties, area];
      return { ...prev, specialties: next.length > 0 ? next : [area] };
    });
  };

  const handleToggleDay = (day: string) => {
    soundEngine.playScrubTick();
    setForm((prev) => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: {
          ...prev.weeklySchedule[day],
          enabled: !prev.weeklySchedule[day].enabled,
        },
      },
    }));
  };

  const handleDayTimeChange = (day: string, field: 'start' | 'end', value: string) => {
    setForm((prev) => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: {
          ...prev.weeklySchedule[day],
          [field]: value,
        },
      },
    }));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatarUrl: reader.result as string }));
        soundEngine.playStepClick();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadAgreementPdf = () => {
    soundEngine.playStepClick();
    const blob = buildAgreementPdfBlob(form.name, form.signedAt);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'instilll-practitioner-scope-agreement.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDigitallySign = () => {
    soundEngine.playBreatheBell();
    setForm((prev) => ({ ...prev, signedAt: new Date().toISOString() }));
  };

  const handleSaveBasicProfile = async () => {
    setSaveFeedback(null);

    if (form.name.trim().length < 2) {
      setSaveFeedback({ type: 'error', text: 'Please enter your full name.' });
      return;
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      setSaveFeedback({ type: 'error', text: 'Please enter a valid 10-digit phone number.' });
      return;
    }
    if (form.bio.trim().length < 15) {
      setSaveFeedback({ type: 'error', text: 'Please write a short bio (at least 15 characters).' });
      return;
    }

    setIsSavingBasic(true);
    soundEngine.playScrubTick();

    const activeSlots = WEEKDAYS.filter((d) => form.weeklySchedule[d]?.enabled).map(
      (d) => `${d} ${form.weeklySchedule[d].start}–${form.weeklySchedule[d].end}`
    );

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          status: verificationStatus,
          updatedAt: new Date().toISOString(),
          form,
        })
      );

      await saveTherapistBasicProfile({
        uid: user?.uid,
        name: form.name,
        email: form.email,
        phone: form.phone,
        yearsExperience: form.yearsExperience,
        specialties: form.specialties,
        sessionMinutes: form.sessionMinutes,
        rate: form.rate,
        bio: form.bio,
        availableSlots: activeSlots,
        photoUrl: form.avatarUrl,
      });

      soundEngine.playBreatheBell();
      setSaveFeedback({
        type: 'success',
        text: 'Basic profile & availability saved to Firebase!',
      });
    } catch (err: any) {
      setSaveFeedback({
        type: 'error',
        text: err?.message || 'Could not save basic profile to Firebase.',
      });
    } finally {
      setIsSavingBasic(false);
    }
  };

  const handleSaveDraft = () => {
    setSaveFeedback(null);
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          status: verificationStatus,
          updatedAt: new Date().toISOString(),
          form,
        })
      );
      soundEngine.playStepClick();
      setSaveFeedback({
        type: 'success',
        text: 'Draft saved locally on this device.',
      });
    } catch {
      setSaveFeedback({
        type: 'error',
        text: 'Could not save draft in browser storage.',
      });
    }
  };

  const handleSubmitForVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allMandatoryComplete) return;

    setSaveFeedback(null);
    setIsSaving(true);
    soundEngine.playScrubTick();

    const activeSlots = WEEKDAYS.filter((d) => form.weeklySchedule[d]?.enabled).map(
      (d) => `${d} ${form.weeklySchedule[d].start}–${form.weeklySchedule[d].end}`
    );

    try {
      await onboardTherapist({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        title: 'Counselling Psychologist',
        credentials: `${form.highestDegree} (${form.studyMode}) • ${form.universityName.trim()}`,
        licenseNumber: isRegulatoryPending
          ? 'Applied / Not Yet Registered'
          : form.regulatoryUid.trim(),
        licenseState: `${form.highestDegree}, ${form.graduationYear}`,
        specialties: form.specialties,
        bio: form.bio.trim(),
        rate: form.rate,
        sessionMinutes: form.sessionMinutes,
        currency: 'INR',
        yearsExperience: form.yearsExperience,
        sessionFormats: ['video', 'audio'],
        availableSlots: activeSlots,
      });

      setVerificationStatus('submitted');
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          status: 'submitted',
          updatedAt: new Date().toISOString(),
          form,
        })
      );
      soundEngine.playBreatheBell();
      setSaveFeedback({
        type: 'success',
        text: 'Profile saved and submitted for verification!',
      });
    } catch (err: any) {
      setSaveFeedback({
        type: 'error',
        text: err?.message || 'Submission failed. Please check your connection and try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const tabs: {
    id: TabId;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    complete: boolean;
    badge?: string;
  }[] = [
    {
      id: 'basic',
      label: 'Basic Profile & Availability',
      shortLabel: 'Basic Profile',
      icon: <User className="w-4 h-4" />,
      complete: tabStatus.basic,
    },
    {
      id: 'credentials',
      label: 'Credentials & Qualifications',
      shortLabel: 'Credentials',
      icon: <GraduationCap className="w-4 h-4" />,
      complete: tabStatus.credentials,
      badge: 'Mandatory',
    },
    {
      id: 'kyc',
      label: 'Identity, Bank & Tax KYC',
      shortLabel: 'Identity & KYC',
      icon: <Landmark className="w-4 h-4" />,
      complete: tabStatus.kyc,
      badge: 'Mandatory',
    },
    {
      id: 'legal',
      label: 'Scope of Practice & Legal Agreement',
      shortLabel: 'Scope & Legal',
      icon: <FileSignature className="w-4 h-4" />,
      complete: tabStatus.legal,
      badge: 'Mandatory',
    },
  ];

  const initials = (form.name || user?.displayName || form.email || 'C').charAt(0).toUpperCase();
  const panMismatchError = form.panNumber.length > 0 && !PAN_REGEX.test(form.panNumber);
  const ifscMismatchError = form.ifscCode.length > 0 && !IFSC_REGEX.test(form.ifscCode);
  const accountMismatchError =
    form.confirmAccountNumber.length > 0 && form.bankAccountNumber !== form.confirmAccountNumber;

  return (
    <section className="min-h-screen bg-pop-cream pt-24 pb-32 px-3 sm:px-6 lg:px-8 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playStepClick();
              onBackToHome();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-pop-forest text-xs font-mono font-bold text-slate-700 shadow-sm transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pop-lime text-pop-forest border border-pop-forest/25 text-[11px] font-mono font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Non-Medical Counselling & Well-Being</span>
          </span>
        </div>

        {/* Page Title + Verification Status Banner */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-cartoon-sm p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-sans tracking-tight text-slate-900">
                Edit Profile & Verification
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Complete your practitioner profile, credentials, KYC, and scope-of-practice agreement.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest text-xs font-mono font-bold self-start lg:self-auto">
              <Clock className="w-3.5 h-3.5 flex-shrink-0" />
              <span>
                {verificationStatus === 'submitted'
                  ? 'Verification Status: Submitted for Review — Your profile is under review.'
                  : 'Verification Status: Pending Review — Complete all mandatory tabs to activate your profile for counselling sessions.'}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
              <span>Verification Progress</span>
              <span className="text-pop-forest">
                {progressPercent}% ({completedTabCount}/4 Tabs Complete)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200/80">
              <div
                className="h-full bg-pop-lime border-r-2 border-pop-forest transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Admin Verification Console */}
        {isAdmin && (
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-cartoon-sm p-5 sm:p-7 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                    Admin Verification Console
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-pop-lime text-pop-forest border border-pop-forest/30 text-[10px] font-mono font-bold uppercase tracking-wider">
                    Admin Only
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review, edit, approve, or delete onboarded therapist candidates.
                </p>
              </div>

              {/* Pending / Completed Counters */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    Total
                  </div>
                  <div className="text-lg font-extrabold text-slate-900">{therapistsList.length}</div>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-700">
                    Pending
                  </div>
                  <div className="text-lg font-extrabold text-amber-800">{pendingCount}</div>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-pop-lime/40 border border-pop-forest/30 text-center">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-pop-forest">
                    Approved
                  </div>
                  <div className="text-lg font-extrabold text-pop-forest">{approvedCount}</div>
                </div>
              </div>
            </div>

            {saveFeedback && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2.5 ${
                  saveFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {saveFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{saveFeedback.text}</span>
              </div>
            )}

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {([
                { id: 'all', label: `All (${therapistsList.length})` },
                { id: 'pending', label: `Pending (${pendingCount})` },
                { id: 'approved', label: `Completed / Approved (${approvedCount})` },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playStepClick();
                    setAdminFilter(f.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-bold border transition-all ${
                    adminFilter === f.id
                      ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Candidates List */}
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {filteredTherapists.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No therapist candidates in this filter.
                </p>
              ) : (
                filteredTherapists.map((rec) => {
                  const approved = isApprovedRecord(rec);
                  const isEditing = editingId === rec.id;
                  const duration =
                    rec.sessionDurationMinutes || rec.durationMinutes || rec.sessionMinutes || 50;
                  const fee = rec.rate || rec.hourlyRate || 1000;

                  return (
                    <div
                      key={rec.id}
                      className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-slate-900 truncate">
                              {rec.name}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                                approved
                                  ? 'bg-pop-lime text-pop-forest border border-pop-forest/30'
                                  : 'bg-amber-100 text-amber-800 border border-amber-300'
                              }`}
                            >
                              {approved ? 'Approved' : 'Pending Review'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5 truncate">
                            {rec.title || rec.credentials || 'Counselling Psychologist'} • ₹{fee} / {duration} min
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate">
                            {rec.email || rec.id}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                          {!approved && (
                            <button
                              type="button"
                              disabled={approvingId === rec.id}
                              onClick={() => handleApproveTherapist(rec)}
                              className="px-3 py-1.5 rounded-full bg-pop-lime hover:bg-lime-300 text-pop-forest border border-pop-forest text-[11px] font-mono font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                            >
                              <Check className="w-3 h-3" />
                              <span>{approvingId === rec.id ? 'Approving...' : 'Approve'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              isEditing ? setEditingId(null) : startEditingTherapist(rec)
                            }
                            className="px-3 py-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-mono font-bold inline-flex items-center gap-1 transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{isEditing ? 'Close' : 'Edit'}</span>
                          </button>

                          {confirmDeleteId === rec.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === rec.id}
                                onClick={() => handleDeleteTherapist(rec)}
                                className="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-mono font-bold"
                              >
                                {deletingId === rec.id ? '...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-mono font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playStepClick();
                                setConfirmDeleteId(rec.id);
                              }}
                              className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-mono font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Inline 4-Section Edit Panel */}
                      {isEditing && (
                        <div className="pt-3 border-t border-slate-200/80 space-y-3.5 bg-white p-4 rounded-2xl">
                          {/* 4 Section Tabs */}
                          <div className="flex flex-wrap gap-1.5 pb-2 border-b border-slate-100">
                            {([
                              { id: 'profile', label: '1. Profile' },
                              { id: 'credentials', label: '2. Credentials' },
                              { id: 'availability', label: '3. Availability' },
                              { id: 'verification', label: '4. Verification & Status' },
                            ] as const).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setEditTab(t.id)}
                                className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold border transition-all ${
                                  editTab === t.id
                                    ? 'bg-pop-lime text-pop-forest border-pop-forest'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>

                          {/* Section 1: Profile */}
                          {editTab === 'profile' && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Name *
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.name}
                                    onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Title / Role
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.title}
                                    onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Specialty
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.specialty}
                                    onChange={(e) => setEditDraft({ ...editDraft, specialty: e.target.value })}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Experience (Yrs)
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={editDraft.yearsExperience}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        yearsExperience: Math.max(0, parseInt(e.target.value) || 0),
                                      })
                                    }
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Fee (₹ INR)
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={editDraft.rate}
                                    onChange={(e) =>
                                      setEditDraft({ ...editDraft, rate: parseInt(e.target.value) || 0 })
                                    }
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Duration (Min)
                                  </label>
                                  <input
                                    type="number"
                                    min="10"
                                    max="240"
                                    value={editDraft.sessionDurationMinutes}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        sessionDurationMinutes: parseInt(e.target.value) || 50,
                                      })
                                    }
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                  Phone
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.phone}
                                  onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })}
                                  placeholder="+91 ..."
                                  className="w-full sm:w-1/2 px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                  Bio
                                </label>
                                <textarea
                                  rows={2}
                                  value={editDraft.bio}
                                  onChange={(e) => setEditDraft({ ...editDraft, bio: e.target.value })}
                                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs resize-none"
                                />
                              </div>
                            </div>
                          )}

                          {/* Section 2: Credentials */}
                          {editTab === 'credentials' && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                  Credentials / Degree Summary
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.credentials}
                                  onChange={(e) => setEditDraft({ ...editDraft, credentials: e.target.value })}
                                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                  Degree / Jurisdiction
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.licenseState}
                                  onChange={(e) => setEditDraft({ ...editDraft, licenseState: e.target.value })}
                                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                  Reg. / License No.
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.licenseNumber}
                                  onChange={(e) => setEditDraft({ ...editDraft, licenseNumber: e.target.value })}
                                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                />
                              </div>
                            </div>
                          )}

                          {/* Section 3: Availability */}
                          {editTab === 'availability' && (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                  Available Slots (comma separated)
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.availableSlotsText}
                                  onChange={(e) =>
                                    setEditDraft({ ...editDraft, availableSlotsText: e.target.value })
                                  }
                                  placeholder="Today 3:00 PM, Tomorrow 10:00 AM"
                                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Session Formats
                                  </label>
                                  <div className="flex gap-1.5">
                                    {(['video', 'audio', 'chat'] as const).map((fmt) => {
                                      const active = editDraft.sessionFormats.includes(fmt);
                                      return (
                                        <button
                                          key={fmt}
                                          type="button"
                                          onClick={() => {
                                            const next = active
                                              ? editDraft.sessionFormats.filter((f) => f !== fmt)
                                              : [...editDraft.sessionFormats, fmt];
                                            setEditDraft({
                                              ...editDraft,
                                              sessionFormats: next.length > 0 ? next : [fmt],
                                            });
                                          }}
                                          className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold border uppercase ${
                                            active
                                              ? 'bg-pop-lime text-pop-forest border-pop-forest'
                                              : 'bg-slate-50 text-slate-500 border-slate-200'
                                          }`}
                                        >
                                          {fmt}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                    Timezone
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.timezone}
                                    onChange={(e) => setEditDraft({ ...editDraft, timezone: e.target.value })}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Section 4: Verification & Status */}
                          {editTab === 'verification' && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1 font-mono">
                                  Verification Status
                                </label>
                                <select
                                  value={editDraft.status}
                                  onChange={(e) =>
                                    setEditDraft({
                                      ...editDraft,
                                      status: e.target.value as 'pending_verification' | 'active' | 'archived',
                                    })
                                  }
                                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:border-pop-forest focus:outline-none text-xs bg-white"
                                >
                                  <option value="pending_verification">Pending Verification</option>
                                  <option value="active">Active (Approved)</option>
                                  <option value="archived">Archived</option>
                                </select>
                              </div>

                              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editDraft.online}
                                  onChange={(e) => setEditDraft({ ...editDraft, online: e.target.checked })}
                                  className="rounded border-slate-300 text-pop-forest focus:ring-pop-forest"
                                />
                                <span>Online for Booking</span>
                              </label>

                              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editDraft.verified}
                                  onChange={(e) => setEditDraft({ ...editDraft, verified: e.target.checked })}
                                  className="rounded border-slate-300 text-pop-forest focus:ring-pop-forest"
                                />
                                <span>Verified Badge</span>
                              </label>
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-4 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={savingEditId === rec.id}
                              onClick={() => handleSaveAdminEdit(rec)}
                              className="px-4 py-1.5 rounded-full bg-pop-lime text-pop-forest border border-pop-forest text-xs font-bold hover:bg-lime-300 disabled:opacity-50"
                            >
                              {savingEditId === rec.id ? 'Saving...' : 'Save Changes'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Mobile / Tablet Horizontal Pill Tabs */}
        <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playStepClick();
                  setActiveTab(tab.id);
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border-2 flex-shrink-0 ${
                  active
                    ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-cartoon-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {tab.icon}
                <span>{tab.shortLabel}</span>
                {tab.complete && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              </button>
            );
          })}
        </div>

        {/* Main Desktop Layout: Sidebar Tabs + Content Card */}
        <form onSubmit={handleSubmitForVerification} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Left Sidebar Navigation */}
          <aside className="hidden lg:flex lg:col-span-4 flex-col gap-2.5 bg-white rounded-3xl border border-slate-200/90 shadow-cartoon-sm p-4 sticky top-24">
            <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider font-mono text-slate-400">
              Verification Steps
            </div>
            {tabs.map((tab, idx) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playStepClick();
                    setActiveTab(tab.id);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-cartoon-sm'
                      : 'bg-slate-50/70 text-slate-700 border-transparent hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        active ? 'bg-white text-pop-forest' : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {tab.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {idx + 1}. {tab.label}
                      </div>
                      {tab.badge && (
                        <span className="text-[10px] font-mono uppercase tracking-wider opacity-75">
                          {tab.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  {tab.complete ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                  )}
                </button>
              );
            })}
          </aside>

          {/* Active Tab Form Card */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-cartoon-sm p-5 sm:p-7 space-y-6">
            {saveFeedback && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2.5 ${
                  saveFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {saveFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{saveFeedback.text}</span>
              </div>
            )}

            {/* TAB 1: BASIC PROFILE & AVAILABILITY */}
            {activeTab === 'basic' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Basic Profile & Availability
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Public profile details, session pricing, and weekly counselling hours.
                  </p>
                </div>

                {/* Circular Profile Photo Upload */}
                <div className="p-4 rounded-2xl bg-pop-cream/70 border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4">
                  {form.avatarUrl ? (
                    <img
                      src={form.avatarUrl}
                      alt={form.name || 'Profile'}
                      className="w-16 h-16 rounded-full border-2 border-pop-forest object-cover flex-shrink-0 shadow-sm"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest flex items-center justify-center font-extrabold text-2xl flex-shrink-0 shadow-sm">
                      {initials}
                    </div>
                  )}

                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-mono">
                      Profile Photo
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border-2 border-slate-200 hover:border-pop-forest text-xs font-bold text-slate-800 cursor-pointer transition-colors">
                        <Camera className="w-3.5 h-3.5 text-pop-forest" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                      </label>
                      {form.avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, avatarUrl: '' }))}
                          className="px-3 py-1.5 rounded-full text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Full Name, Verified Email, Phone, Experience */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider font-mono">
                        Email
                      </label>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pop-lime text-pop-forest border border-pop-forest/30 text-[10px] font-mono font-bold uppercase">
                        <BadgeCheck className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    </div>
                    <input
                      type="email"
                      readOnly
                      value={form.email}
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 bg-slate-50 text-slate-600 text-sm cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.yearsExperience}
                      onChange={(e) =>
                        setForm({ ...form, yearsExperience: Math.max(0, parseInt(e.target.value) || 0) })
                      }
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>
                </div>

                {/* Focus Areas */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
                    Focus Areas
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {FOCUS_AREAS.map((area) => {
                      const active = form.specialties.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => handleToggleFocusArea(area)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                            active
                              ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-sm'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {area}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Session Duration & Session Fee */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Session Duration (Minutes) *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="15"
                        max="180"
                        value={form.sessionMinutes}
                        onChange={(e) =>
                          setForm({ ...form, sessionMinutes: parseInt(e.target.value) || 0 })
                        }
                        className="w-full pl-4 pr-12 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-400">
                        min
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Session Fee (INR ₹) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="1"
                        value={form.rate}
                        onChange={(e) => setForm({ ...form, rate: parseInt(e.target.value) || 0 })}
                        className="w-full pl-8 pr-12 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-400">
                        INR
                      </span>
                    </div>
                  </div>
                </div>

                {/* Short Bio with Character Counter & Helper */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider font-mono">
                      Short Bio *
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">
                      {form.bio.length} / 500 chars
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="Share your counselling approach and areas of emotional well-being support..."
                    className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors resize-none"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Describe your counselling approach. Do not list psychiatric diagnostic or medical prescription services.
                  </p>
                </div>

                {/* Weekly Availability Schedule */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-mono">
                    Weekly Availability Schedule
                  </div>
                  <div className="space-y-2.5">
                    {WEEKDAYS.map((day) => {
                      const sched = form.weeklySchedule[day] || { enabled: false, start: '10:00', end: '18:00' };
                      return (
                        <div
                          key={day}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-white border border-slate-200/80"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleDay(day)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all self-start sm:self-auto min-w-[74px] ${
                              sched.enabled
                                ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-sm'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {sched.enabled ? `✓ ${day}` : day}
                          </button>

                          {sched.enabled ? (
                            <div className="flex items-center gap-2 text-xs">
                              <input
                                type="time"
                                aria-label={`${day} start time`}
                                value={sched.start}
                                onChange={(e) => handleDayTimeChange(day, 'start', e.target.value)}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 focus:border-pop-forest focus:outline-none font-mono text-xs"
                              />
                              <span className="text-slate-400 font-mono">to</span>
                              <input
                                type="time"
                                aria-label={`${day} end time`}
                                value={sched.end}
                                onChange={(e) => handleDayTimeChange(day, 'end', e.target.value)}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 focus:border-pop-forest focus:outline-none font-mono text-xs"
                              />
                            </div>
                          ) : (
                            <span className="text-[11px] font-mono text-slate-400 px-2">
                              Unavailable
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Save Basic Profile to Firebase */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveBasicProfile}
                    disabled={isSavingBasic}
                    className="px-6 py-2.5 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest font-bold text-xs uppercase tracking-wider hover:bg-lime-300 transition-all flex items-center gap-2 shadow-cartoon-sm disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingBasic ? 'Saving to Firebase...' : 'Save Basic Profile'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: CREDENTIALS & QUALIFICATIONS */}
            {activeTab === 'credentials' && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Credentials & Qualifications
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-pop-lime text-pop-forest border border-pop-forest/30 text-[10px] font-mono font-bold uppercase tracking-wider">
                      Mandatory
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Provide your psychology degree details and regulatory registration status.
                  </p>
                </div>

                {/* Highest Psychology Degree & Study Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Highest Psychology Degree *
                    </label>
                    <select
                      value={form.highestDegree}
                      onChange={(e) => setForm({ ...form, highestDegree: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors bg-white"
                    >
                      {DEGREE_OPTIONS.map((deg) => (
                        <option key={deg} value={deg}>
                          {deg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Study Mode *
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200">
                      {(['Regular / Full-Time', 'Distance / Online'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            soundEngine.playStepClick();
                            setForm({ ...form, studyMode: mode });
                          }}
                          className={`py-2 px-2 rounded-xl text-xs font-bold transition-all ${
                            form.studyMode === mode
                              ? 'bg-pop-lime text-pop-forest border border-pop-forest shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      Regular full-time degrees are required for NCAHP registration.
                    </p>
                  </div>
                </div>

                {/* University & Year of Graduation */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      University / Institution Name *
                    </label>
                    <input
                      type="text"
                      value={form.universityName}
                      onChange={(e) => setForm({ ...form, universityName: e.target.value })}
                      placeholder="e.g. University of Delhi / TISS Mumbai"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Year of Graduation *
                    </label>
                    <input
                      type="number"
                      min="1970"
                      max={new Date().getFullYear() + 1}
                      value={form.graduationYear}
                      onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                      placeholder="e.g. 2022"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>
                </div>

                {/* Upload Degree / Provisional Certificate */}
                <FileUploadBox
                  label="Upload Degree / Provisional Certificate"
                  value={form.degreeCertificate}
                  onChange={(file) => setForm({ ...form, degreeCertificate: file })}
                />

                {/* Regulatory Registration Section */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                        Regulatory Registration Type *
                      </label>
                      <select
                        value={form.regulatoryType}
                        onChange={(e) => setForm({ ...form, regulatoryType: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors bg-white"
                      >
                        {REGULATORY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                        Registration / UID / CRR Number{' '}
                        {isRegulatoryPending ? (
                          <span className="text-slate-400 font-normal">(Optional)</span>
                        ) : (
                          <span>*</span>
                        )}
                      </label>
                      <input
                        type="text"
                        disabled={isRegulatoryPending}
                        value={isRegulatoryPending ? '' : form.regulatoryUid}
                        onChange={(e) => setForm({ ...form, regulatoryUid: e.target.value })}
                        placeholder={
                          isRegulatoryPending
                            ? 'Disabled while Applied / Not Yet Registered'
                            : 'Enter UID / PR-1 / CRR / Association ID'
                        }
                        className={`w-full px-4 py-2.5 rounded-2xl border-2 text-sm transition-colors ${
                          isRegulatoryPending
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                            : 'bg-white border-slate-200 focus:border-pop-forest focus:outline-none'
                        }`}
                      />
                    </div>
                  </div>

                  <FileUploadBox
                    label="Upload Registration Certificate / Provisional Receipt"
                    optional={isRegulatoryPending}
                    disabled={isRegulatoryPending}
                    value={isRegulatoryPending ? null : form.registrationCertificate}
                    onChange={(file) => setForm({ ...form, registrationCertificate: file })}
                  />
                </div>

                {/* Optional Supervised Internship / Experience Proof */}
                <FileUploadBox
                  label="Supervised Internship / Experience Proof"
                  optional
                  value={form.internshipProof}
                  onChange={(file) => setForm({ ...form, internshipProof: file })}
                />
              </div>
            )}

            {/* TAB 3: IDENTITY, BANK & TAX KYC */}
            {activeTab === 'kyc' && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Identity, Bank & Tax KYC
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-pop-lime text-pop-forest border border-pop-forest/30 text-[10px] font-mono font-bold uppercase tracking-wider">
                      Mandatory for Payouts
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Required for practitioner payouts and Indian tax compliance.
                  </p>
                </div>

                {/* PAN Card + Upload */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      PAN Card Number *
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={form.panNumber}
                      onChange={(e) =>
                        setForm({ ...form, panNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })
                      }
                      placeholder="ABCDE1234F"
                      className={`w-full px-4 py-2.5 rounded-2xl border-2 focus:outline-none text-sm font-mono uppercase transition-colors ${
                        panMismatchError
                          ? 'border-rose-300 focus:border-rose-500'
                          : 'border-slate-200 focus:border-pop-forest'
                      }`}
                    />
                    {panMismatchError && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        Enter a valid 10-character PAN (e.g. ABCDE1234F).
                      </p>
                    )}
                  </div>

                  <FileUploadBox
                    label="Upload PAN Card"
                    value={form.panCardDoc}
                    onChange={(file) => setForm({ ...form, panCardDoc: file })}
                  />
                </div>

                {/* Aadhaar Number + Masked Aadhaar Upload */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                      Aadhaar Number <span className="text-slate-400 font-normal">(Optional / Masked)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={14}
                      value={form.aadhaarMasked}
                      onChange={(e) => setForm({ ...form, aadhaarMasked: e.target.value })}
                      placeholder="XXXX-XXXX-1234"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm font-mono transition-colors"
                    />
                  </div>

                  <FileUploadBox
                    label="Upload Masked Aadhaar Card"
                    optional
                    helperText="Please upload a Masked Aadhaar with the first 8 digits hidden for privacy."
                    value={form.aadhaarCardDoc}
                    onChange={(file) => setForm({ ...form, aadhaarCardDoc: file })}
                  />
                </div>

                {/* Bank Account Details */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-mono">
                    Bank Account Details
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                        Account Holder Name *
                      </label>
                      <input
                        type="text"
                        value={form.accountHolderName}
                        onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
                        placeholder="As per bank records"
                        className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                        IFSC Code *
                      </label>
                      <input
                        type="text"
                        maxLength={11}
                        value={form.ifscCode}
                        onChange={(e) =>
                          setForm({ ...form, ifscCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })
                        }
                        placeholder="HDFC0001234"
                        className={`w-full px-4 py-2.5 rounded-2xl border-2 focus:outline-none text-sm font-mono uppercase transition-colors bg-white ${
                          ifscMismatchError
                            ? 'border-rose-300 focus:border-rose-500'
                            : 'border-slate-200 focus:border-pop-forest'
                        }`}
                      />
                      {ifscMismatchError && (
                        <p className="text-[11px] text-rose-600 mt-1">
                          Enter a valid 11-character IFSC code.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                        Bank Account Number *
                      </label>
                      <input
                        type="password"
                        value={form.bankAccountNumber}
                        onChange={(e) =>
                          setForm({ ...form, bankAccountNumber: e.target.value.replace(/[^0-9]/g, '') })
                        }
                        placeholder="Enter account number"
                        className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm font-mono transition-colors bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                        Confirm Account Number *
                      </label>
                      <input
                        type="text"
                        value={form.confirmAccountNumber}
                        onChange={(e) =>
                          setForm({ ...form, confirmAccountNumber: e.target.value.replace(/[^0-9]/g, '') })
                        }
                        placeholder="Re-enter account number"
                        className={`w-full px-4 py-2.5 rounded-2xl border-2 focus:outline-none text-sm font-mono transition-colors bg-white ${
                          accountMismatchError
                            ? 'border-rose-300 focus:border-rose-500'
                            : 'border-slate-200 focus:border-pop-forest'
                        }`}
                      />
                      {accountMismatchError && (
                        <p className="text-[11px] text-rose-600 mt-1">
                          Account numbers do not match.
                        </p>
                      )}
                    </div>
                  </div>

                  <FileUploadBox
                    label="Upload Cancelled Cheque or Bank Passbook Header"
                    value={form.cancelledChequeDoc}
                    onChange={(file) => setForm({ ...form, cancelledChequeDoc: file })}
                  />
                </div>

                {/* GST Details */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        Are you registered under GST?
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Enable only if your practice holds an active GSTIN.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.gstRegistered}
                      onClick={() => {
                        soundEngine.playStepClick();
                        setForm({ ...form, gstRegistered: !form.gstRegistered });
                      }}
                      className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                        form.gstRegistered ? 'bg-pop-forest justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                    </button>
                  </div>

                  {form.gstRegistered && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          GSTIN Number *
                        </label>
                        <input
                          type="text"
                          maxLength={15}
                          value={form.gstinNumber}
                          onChange={(e) =>
                            setForm({ ...form, gstinNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })
                          }
                          placeholder="27ABCDE1234F1Z5"
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm font-mono uppercase transition-colors bg-white"
                        />
                      </div>

                      <FileUploadBox
                        label="Upload GST Certificate"
                        value={form.gstCertificateDoc}
                        onChange={(file) => setForm({ ...form, gstCertificateDoc: file })}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: SCOPE OF PRACTICE & LEGAL AGREEMENT */}
            {activeTab === 'legal' && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Scope of Practice & Legal Agreement
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-pop-lime text-pop-forest border border-pop-forest/30 text-[10px] font-mono font-bold uppercase tracking-wider">
                      Mandatory before Going Live
                    </span>
                  </div>
                </div>

                {/* Platform Scope Rule Info Banner */}
                <div className="p-4 rounded-2xl bg-pop-lime/35 border-2 border-pop-forest/30 flex items-start gap-3 text-xs text-pop-forest font-medium leading-relaxed">
                  <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    Platform Scope Rule: Regardless of clinical or academic title, all practitioners on this platform operate strictly within a Non-Medical Counselling &amp; Well-Being Scope.
                  </span>
                </div>

                {/* Scrollable Legal Document Viewer */}
                <div className="rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-4 sm:p-5 max-h-64 overflow-y-auto text-xs text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                  {AGREEMENT_TEXT}
                </div>

                {/* 3 Mandatory Compliance Checkboxes */}
                <div className="space-y-2.5">
                  {[
                    {
                      checked: form.agreeIndependent,
                      onChange: (val: boolean) => setForm({ ...form, agreeIndependent: val }),
                      text: 'I confirm that I am an independent practitioner and not an employee of the platform.',
                    },
                    {
                      checked: form.agreeNonMedicalScope,
                      onChange: (val: boolean) => setForm({ ...form, agreeNonMedicalScope: val }),
                      text: 'I understand that this platform is strictly for counselling & well-being, and I will not diagnose psychiatric disorders or prescribe medication.',
                    },
                    {
                      checked: form.agreeCrisisProtocol,
                      onChange: (val: boolean) => setForm({ ...form, agreeCrisisProtocol: val }),
                      text: 'I agree to follow platform crisis protocols and refer emergency cases to Tele-MANAS (14416).',
                    },
                  ].map((item, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer text-xs text-slate-800 leading-relaxed hover:border-pop-forest/50 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => {
                          soundEngine.playStepClick();
                          item.onChange(e.target.checked);
                        }}
                        className="mt-0.5 rounded border-slate-300 text-pop-forest focus:ring-pop-forest"
                      />
                      <span>{item.text}</span>
                    </label>
                  ))}
                </div>

                {/* Bottom Action Section */}
                <div className="p-4 rounded-2xl bg-pop-cream border border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleDownloadAgreementPdf}
                      className="px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-900/20 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Agreement PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDigitallySign}
                      className={`px-5 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all border-2 ${
                        form.signedAt
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-500'
                          : 'bg-pop-lime text-pop-forest border-pop-forest hover:bg-lime-300 shadow-cartoon-sm'
                      }`}
                    >
                      <FileSignature className="w-3.5 h-3.5" />
                      <span>
                        {form.signedAt ? 'Agreement Signed' : 'Accept & Digitally Sign'}
                      </span>
                    </button>
                  </div>

                  {form.signedAt && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-mono flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>
                        Signed digitally on {new Date(form.signedAt).toLocaleString()}
                      </span>
                    </div>
                  )}

                  <FileUploadBox
                    label="Upload Signed Copy"
                    optional
                    value={form.signedCopyDoc}
                    onChange={(file) => setForm({ ...form, signedCopyDoc: file })}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 px-4 sm:px-8 py-3.5 shadow-lg">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="hidden sm:block text-xs text-slate-600 font-medium">
                {allMandatoryComplete
                  ? 'All mandatory tabs are complete and ready to submit.'
                  : 'Complete all 4 mandatory sections to activate your profile for counselling sessions.'}
              </div>

              <div className="flex items-center gap-3 justify-end">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="flex-1 sm:flex-initial px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-900/20 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>

                <button
                  type="submit"
                  disabled={!allMandatoryComplete || isSaving}
                  className="flex-1 sm:flex-initial px-6 py-2.5 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest font-bold text-xs uppercase tracking-wider hover:bg-lime-300 transition-all flex items-center justify-center gap-2 shadow-cartoon-sm disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSaving ? 'Submitting...' : 'Save & Submit for Verification'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};
