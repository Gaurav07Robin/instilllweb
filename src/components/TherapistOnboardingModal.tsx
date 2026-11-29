import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, ShieldCheck, Stethoscope, Award, DollarSign, FileText, AlertCircle, ArrowRight, UserCheck } from 'lucide-react';
import { onboardTherapist, TherapistApplication } from '../lib/firebase';
import { soundEngine } from '../utils/audio';

interface TherapistOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const AVAILABLE_SPECIALTIES = [
  'Trauma & PTSD (EMDR)',
  'Anxiety & Panic (Vagal Tone)',
  'Chronic Burnout & High Stress',
  'Insomnia & Circadian Sleep',
  'Depression & Behavioral Momentum',
  'Sensory Overload & Grounding',
  'Polyvagal Autonomic Regulation',
  'Somatic Experiencing',
  'Mindfulness-Based Cognitive Therapy',
];

export const TherapistOnboardingModal: React.FC<TherapistOnboardingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  // Form State
  const [formData, setFormData] = useState<TherapistApplication>({
    name: '',
    email: '',
    phone: '',
    title: 'Licensed Somatic Therapist (LMFT)',
    licenseNumber: '',
    licenseState: '',
    yearsExperience: 5,
    rate: 150,
    specialties: ['Trauma & PTSD (EMDR)', 'Anxiety & Panic (Vagal Tone)'],
    sessionFormats: ['video', 'audio'],
    bio: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
  });

  const [hipaaConsent, setHipaaConsent] = useState(false);

  const toggleSpecialty = (item: string) => {
    soundEngine.playScrubTick();
    setFormData((prev) => {
      const exists = prev.specialties.includes(item);
      const updated = exists
        ? prev.specialties.filter((s) => s !== item)
        : [...prev.specialties, item];
      return { ...prev, specialties: updated.length > 0 ? updated : [item] };
    });
  };

  const toggleSessionFormat = (format: 'video' | 'audio' | 'chat') => {
    soundEngine.playScrubTick();
    setFormData((prev) => {
      const exists = prev.sessionFormats.includes(format);
      const updated = exists
        ? prev.sessionFormats.filter((f) => f !== format)
        : [...prev.sessionFormats, format];
      return { ...prev, sessionFormats: updated.length > 0 ? updated : [format] };
    });
  };

  const handleNextStep = () => {
    setErrorMessage(null);
    if (step === 1) {
      if (!formData.name.trim()) {
        setErrorMessage('Please enter your full legal or professional name.');
        return;
      }
      if (!formData.email.trim() || !formData.email.includes('@')) {
        setErrorMessage('Please enter a valid clinical contact email.');
        return;
      }
      if (!formData.licenseNumber.trim()) {
        setErrorMessage('Please provide your active clinical license number.');
        return;
      }
      if (!formData.licenseState.trim()) {
        setErrorMessage('Please provide your licensing jurisdiction / state.');
        return;
      }
      soundEngine.playStepClick();
      setStep(2);
    } else if (step === 2) {
      if (formData.specialties.length === 0) {
        setErrorMessage('Please select at least one primary clinical focus area.');
        return;
      }
      soundEngine.playStepClick();
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.bio.trim() || formData.bio.trim().length < 20) {
      setErrorMessage('Please write a brief clinical bio (minimum 20 characters).');
      return;
    }
    if (!hipaaConsent) {
      setErrorMessage('Please acknowledge the HIPAA & ethical licensing confirmation.');
      return;
    }

    setIsSubmitting(true);
    soundEngine.playScrubTick();

    try {
      const result = await onboardTherapist(formData);
      if (result.success) {
        soundEngine.playBreatheBell();
        setApplicationId(result.id);
        setIsCompleted(true);
        if (onSuccess) onSuccess();
      } else {
        setErrorMessage('Failed to submit application. Please check your network and try again.');
      }
    } catch (err: any) {
      console.error('Onboarding submission error:', err);
      setErrorMessage(err?.message || 'Error saving application to clinical database.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setStep(1);
    setIsCompleted(false);
    setApplicationId(null);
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
          className="relative w-full max-w-2xl bg-white rounded-3xl border-2 border-slate-900/15 shadow-cartoon overflow-hidden z-10 my-8 text-slate-900"
        >
          {/* Top Header Bar */}
          <div className="bg-pop-cream px-6 sm:px-8 py-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-pop-lime text-pop-forest border-2 border-pop-forest flex items-center justify-center shadow-sm">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-sans">
                  Join instilll Clinical Telehealth
                </h3>
                <p className="text-xs text-slate-600 font-mono">
                  Licensed Practitioner Onboarding Portal • Secure Firestore Vault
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
          <div className="p-6 sm:p-8 max-h-[75vh] overflow-y-auto">
            {isCompleted ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 border-2 border-emerald-500 mx-auto flex items-center justify-center mb-4 shadow-cartoon-sm">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h4 className="text-2xl font-extrabold text-slate-900 mb-2 font-sans">
                  Onboarding Application Received!
                </h4>
                <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
                  Thank you, <strong>{formData.name}</strong>. Your clinical credentials have been recorded in the Firestore vault under ID:
                  <span className="block font-mono font-bold text-xs bg-slate-100 text-slate-800 p-2 rounded-xl mt-2 select-all border border-slate-200">
                    {applicationId}
                  </span>
                </p>
                <div className="p-4 rounded-2xl bg-pop-lime/30 border border-pop-forest/20 text-xs text-pop-forest font-medium max-w-md mx-auto mb-6 text-left">
                  <div className="flex items-center gap-2 font-bold mb-1">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Next Steps for Live Directory Placement</span>
                  </div>
                  Our credential verification specialist will review your license ({formData.licenseNumber}, {formData.licenseState}). Once verified, your booking calendar and Agora RTC room will appear live in the practitioner directory.
                </div>
                <button
                  onClick={handleResetAndClose}
                  className="px-6 py-3 rounded-full bg-slate-950 text-white font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition-all shadow-cartoon-sm"
                >
                  Return to Telehealth Directory
                </button>
              </div>
            ) : (
              <div>
                {/* Stepper Progress */}
                <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
                  {[
                    { num: 1, label: 'Identity & License' },
                    { num: 2, label: 'Specialties' },
                    { num: 3, label: 'Rates & Bio' },
                  ].map((s) => (
                    <div key={s.num} className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-mono transition-colors ${
                          step === s.num
                            ? 'bg-pop-lime text-pop-forest border-2 border-pop-forest shadow-sm'
                            : step > s.num
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {step > s.num ? '✓' : s.num}
                      </div>
                      <span
                        className={`text-xs font-bold hidden sm:inline ${
                          step === s.num ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                  ))}
                </div>

                {errorMessage && (
                  <div className="mb-6 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Step 1: Personal & License */}
                {step === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          Full Legal / Professional Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Dr. Maya Vance, PsyD"
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          Clinical Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="e.g. maya@somaticcare.org"
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          Professional Title / Designation *
                        </label>
                        <select
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors bg-white"
                        >
                          <option value="Licensed Somatic Therapist (LMFT)">Licensed Somatic Therapist (LMFT)</option>
                          <option value="Clinical Neuro-Psychologist (PsyD)">Clinical Neuro-Psychologist (PsyD)</option>
                          <option value="Licensed Clinical Social Worker (LCSW)">Licensed Clinical Social Worker (LCSW)</option>
                          <option value="Licensed Professional Counselor (LPC)">Licensed Professional Counselor (LPC)</option>
                          <option value="Somatic Experiencing Practitioner (SEP)">Somatic Experiencing Practitioner (SEP)</option>
                          <option value="Integrative Psychiatrist (MD/DO)">Integrative Psychiatrist (MD/DO)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          Years in Clinical Practice
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={formData.yearsExperience}
                          onChange={(e) => setFormData({ ...formData, yearsExperience: parseInt(e.target.value) || 1 })}
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          Active License Number *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.licenseNumber}
                          onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                          placeholder="e.g. PSY-994182"
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          Licensing State / Jurisdiction *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.licenseState}
                          onChange={(e) => setFormData({ ...formData, licenseState: e.target.value })}
                          placeholder="e.g. California / Board of Psychology"
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={handleNextStep}
                        className="px-6 py-3 rounded-full bg-slate-950 text-white font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition-all flex items-center gap-2 shadow-cartoon-sm"
                      >
                        <span>Continue to Specialties</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2: Specialties & Formats */}
                {step === 2 && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
                        Select Clinical Specialties & Modalities
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {AVAILABLE_SPECIALTIES.map((spec) => {
                          const isSelected = formData.specialties.includes(spec);
                          return (
                            <button
                              key={spec}
                              type="button"
                              onClick={() => toggleSpecialty(spec)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                                isSelected
                                  ? 'bg-pop-lime text-pop-forest border-pop-forest shadow-sm'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {isSelected ? '✓ ' : '+ '}
                              {spec}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
                        Supported Session Formats
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { id: 'video' as const, label: 'HD Video (Agora)' },
                          { id: 'audio' as const, label: 'Bilateral Audio' },
                          { id: 'chat' as const, label: 'Encrypted Chat' },
                        ].map((fmt) => {
                          const active = formData.sessionFormats.includes(fmt.id);
                          return (
                            <button
                              key={fmt.id}
                              type="button"
                              onClick={() => toggleSessionFormat(fmt.id)}
                              className={`p-3 rounded-2xl border text-center text-xs font-bold transition-all ${
                                active
                                  ? 'bg-pop-yellow text-slate-900 border-amber-400 shadow-sm'
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}
                            >
                              {active ? '● ' : '○ '}
                              {fmt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="px-5 py-2.5 rounded-full border border-slate-300 text-slate-600 font-bold text-xs uppercase hover:bg-slate-50 transition-colors"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleNextStep}
                        className="px-6 py-3 rounded-full bg-slate-950 text-white font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition-all flex items-center gap-2 shadow-cartoon-sm"
                      >
                        <span>Continue to Rates & Bio</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 3: Rates & Bio */}
                {step === 3 && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          50-Min Session Consultation Rate (USD) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">$</span>
                          <input
                            type="number"
                            required
                            min="30"
                            max="1000"
                            value={formData.rate}
                            onChange={(e) => setFormData({ ...formData, rate: parseInt(e.target.value) || 120 })}
                            className="w-full pl-8 pr-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                          Practitioner Timezone
                        </label>
                        <input
                          type="text"
                          value={formData.timezone}
                          onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
                        Clinical Bio & Therapeutic Philosophy *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        placeholder="Describe your somatic approach, clinical background, and how you help clients regulate their autonomic nervous system..."
                        className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-pop-forest focus:outline-none text-sm transition-colors resize-none"
                      />
                    </div>

                    {/* HIPAA & Ethics Acknowledgment */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 leading-relaxed">
                        <input
                          type="checkbox"
                          checked={hipaaConsent}
                          onChange={(e) => setHipaaConsent(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-pop-forest focus:ring-pop-forest"
                        />
                        <span>
                          I confirm that I am a licensed healthcare provider in good standing. I agree to instilll's Telehealth Service Terms, uphold HIPAA compliance, and maintain client confidentiality.
                        </span>
                      </label>
                    </div>

                    <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="px-5 py-2.5 rounded-full border border-slate-300 text-slate-600 font-bold text-xs uppercase hover:bg-slate-50 transition-colors"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-7 py-3 rounded-full bg-pop-lime text-pop-forest border-2 border-pop-forest font-bold text-xs uppercase tracking-wider hover:bg-lime-300 transition-all flex items-center gap-2 shadow-cartoon-sm disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-pop-forest border-t-transparent rounded-full animate-spin" />
                            <span>Submitting to Vault...</span>
                          </>
                        ) : (
                          <>
                            <Award className="w-4 h-4" />
                            <span>Complete Onboarding</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
