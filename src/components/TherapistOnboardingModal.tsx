import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, Stethoscope, Award, AlertCircle } from 'lucide-react';
import { onboardTherapist, TherapistApplication } from '../lib/firebase';
import { soundEngine } from '../utils/audio';

interface TherapistOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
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

export const TherapistOnboardingModal: React.FC<TherapistOnboardingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  const [formData, setFormData] = useState<TherapistApplication>({
    name: '',
    email: '',
    title: 'Counselling Psychologist',
    licenseNumber: '',
    licenseState: '',
    yearsExperience: 2,
    rate: 1000,
    sessionMinutes: 50,
    currency: 'INR',
    specialties: ['Anxiety & Stress', 'Mindfulness & Somatic Care'],
    sessionFormats: ['video', 'audio'],
    bio: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
  });

  const [ethicsConsent, setEthicsConsent] = useState(false);

  const toggleFocusArea = (item: string) => {
    soundEngine.playScrubTick();
    setFormData((prev) => {
      const exists = prev.specialties.includes(item);
      const updated = exists
        ? prev.specialties.filter((s) => s !== item)
        : [...prev.specialties, item];
      return { ...prev, specialties: updated.length > 0 ? updated : [item] };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!formData.sessionMinutes || formData.sessionMinutes < 15) {
      setErrorMessage('Please enter a session duration of at least 15 minutes.');
      return;
    }
    if (!formData.rate || formData.rate < 1) {
      setErrorMessage('Please enter a valid session fee in Rupees.');
      return;
    }
    if (!formData.bio.trim() || formData.bio.trim().length < 15) {
      setErrorMessage('Please share a brief bio (at least 15 characters).');
      return;
    }
    if (!ethicsConsent) {
      setErrorMessage('Please confirm your qualifications and confidentiality agreement.');
      return;
    }

    setIsSubmitting(true);
    soundEngine.playScrubTick();

    try {
      const result = await onboardTherapist(formData);
      if (result.success) {
        soundEngine.playBreatheBell();
        setIsCompleted(true);
        if (onSuccess) onSuccess();
      } else {
        setErrorMessage('Unable to submit your application right now. Please try again.');
      }
    } catch (err: any) {
      console.error('Onboarding submission error:', err);
      setErrorMessage(err?.message || 'Could not submit your application. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setIsCompleted(false);
    setErrorMessage(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleResetAndClose}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.25 }}
          className="relative w-full max-w-xl bg-white rounded-3xl border-2 border-slate-900/15 shadow-cartoon overflow-hidden z-10 my-4 text-slate-900"
        >
          {/* Top Header Bar */}
          <div className="bg-pop-cream px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-pop-lime text-pop-forest border-2 border-pop-forest flex items-center justify-center shadow-sm">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-sans">
                  Join as a Counselling Psychologist
                </h3>
                <p className="text-xs text-slate-600">
                  Simple practitioner application • Takes under a minute
                </p>
              </div>
            </div>

            <button
              onClick={handleResetAndClose}
              aria-label="Close modal"
              className="p-2 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-6 max-h-[84vh] overflow-y-auto">
            {isCompleted ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 border-2 border-emerald-500 mx-auto flex items-center justify-center mb-4 shadow-cartoon-sm">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h4 className="text-2xl font-extrabold text-slate-900 mb-2 font-sans">
                  Application Submitted!
                </h4>
                <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
                  Thank you, <strong>{formData.name}</strong>. Our team will review your profile and reach out at{' '}
                  <span className="font-medium text-slate-800">{formData.email}</span> before listing you in the directory.
                </p>
                <button
                  onClick={handleResetAndClose}
                  className="px-6 py-3 rounded-full bg-slate-950 text-white font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition-all shadow-cartoon-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {errorMessage && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Name & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full px-3.5 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. ananya@practice.in"
                      className="w-full px-3.5 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>
                </div>

                {/* Experience & Optional Credentials */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono whitespace-nowrap">
                      Experience (Yrs)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={formData.yearsExperience}
                      onChange={(e) =>
                        setFormData({ ...formData, yearsExperience: Math.max(0, parseInt(e.target.value) || 0) })
                      }
                      className="w-full px-3.5 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono whitespace-nowrap">
                      Degree <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.licenseState}
                      onChange={(e) => setFormData({ ...formData, licenseState: e.target.value })}
                      placeholder="M.Sc. Counselling"
                      className="w-full px-3.5 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono whitespace-nowrap">
                      Reg. No. <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.licenseNumber}
                      onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                      placeholder="NCAHP / Cert ID"
                      className="w-full px-3.5 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                    />
                  </div>
                </div>

                {/* Focus Areas */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                    Focus Areas
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {FOCUS_AREAS.map((area) => {
                      const isSelected = formData.specialties.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => toggleFocusArea(area)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                            isSelected
                              ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-sm'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}
                          {area}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Time (Minutes) & Money (Rupees) Side by Side */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono">
                      Session Time (Minutes) *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        required
                        min="15"
                        max="180"
                        value={formData.sessionMinutes ?? 50}
                        onChange={(e) =>
                          setFormData({ ...formData, sessionMinutes: parseInt(e.target.value) || 0 })
                        }
                        placeholder="50"
                        className="w-full pl-3.5 pr-12 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-400">
                        min
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono">
                      Session Fee (Rupees) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                        ₹
                      </span>
                      <input
                        type="number"
                        required
                        min="1"
                        value={formData.rate}
                        onChange={(e) => setFormData({ ...formData, rate: parseInt(e.target.value) || 0 })}
                        placeholder="1000"
                        className="w-full pl-8 pr-12 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-400">
                        INR
                      </span>
                    </div>
                  </div>
                </div>

                {/* Short Bio Below */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-mono">
                    Short Bio *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    placeholder="Briefly describe your qualifications and counselling approach..."
                    className="w-full px-3.5 py-2 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors resize-none"
                  />
                </div>

                {/* Confirmation Checkbox */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 leading-relaxed">
                    <input
                      type="checkbox"
                      checked={ethicsConsent}
                      onChange={(e) => setEthicsConsent(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-pop-forest focus:ring-pop-forest"
                    />
                    <span>
                      I confirm that the qualifications I shared are accurate and I agree to instilll's Telehealth Terms and client confidentiality standards.
                    </span>
                  </label>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto px-7 py-3 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest font-bold text-xs uppercase tracking-wider hover:bg-lime-300 transition-all flex items-center justify-center gap-2 shadow-cartoon-sm disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-pop-forest border-t-transparent rounded-full animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Award className="w-4 h-4" />
                        <span>Submit Application</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
