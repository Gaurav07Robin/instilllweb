// Vercel Serverless Function: /api/onboard-therapist
// Handles secure clinical practitioner onboarding for instilll Telehealth

export default async function handler(req: any, res: any) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method Not Allowed',
      message: 'Only POST requests are supported for therapist onboarding.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const {
      name,
      email,
      title,
      licenseNumber,
      licenseState,
      specialties,
      bio,
      rate,
      sessionMinutes,
      currency,
      phone,
      sessionFormats,
      yearsExperience,
      timezone,
    } = body || {};

    // 1. Validation
    if (!name || typeof name !== 'string' || name.trim().length < 3) {
      return res.status(400).json({ error: 'Valid practitioner name is required (minimum 3 characters).' });
    }

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'A valid email address is required for clinical verification.' });
    }

    const safeLicenseNumber = typeof licenseNumber === 'string' ? licenseNumber.trim() : '';
    const safeLicenseState = typeof licenseState === 'string' ? licenseState.trim() : '';

    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Professional title/credentials are required (e.g. PsyD, LMFT, LCSW).' });
    }

    const numericRate = Number(rate);
    if (isNaN(numericRate) || numericRate < 1 || numericRate > 100000) {
      return res.status(400).json({ error: 'Session fee must be a valid positive amount.' });
    }
    const numericMinutes = Math.min(180, Math.max(15, Number(sessionMinutes) || 50));

    const sanitizedRecord = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      title: title.trim(),
      licenseNumber: safeLicenseNumber || 'Not Provided',
      licenseState: safeLicenseState || 'Not Specified',
      specialties: Array.isArray(specialties) && specialties.length > 0
        ? specialties.map((s: string) => String(s).trim())
        : ['Somatic Regulation', 'Integrative Wellness'],
      bio: (bio || 'Licensed clinician dedicated to somatic and autonomic health.').trim(),
      rate: numericRate,
      sessionMinutes: numericMinutes,
      currency: currency === 'USD' ? 'USD' : 'INR',
      phone: phone ? String(phone).trim() : null,
      sessionFormats: Array.isArray(sessionFormats) && sessionFormats.length > 0 ? sessionFormats : ['video'],
      yearsExperience: Number(yearsExperience) || 1,
      timezone: timezone || 'UTC',
      status: 'pending_verification',
      rating: '5.0 (New Clinician)',
      reviewsCount: 0,
      avatarBg: 'bg-pop-lime text-pop-forest border-pop-forest',
      submittedAt: new Date().toISOString(),
    };

    // 2. Persist to Cloud Firestore via REST API
    // Works serverlessly in Vercel Node runtime without needing large service account packages
    const projectId = process.env.FIREBASE_PROJECT_ID || 'still-wellness-cd4d4';
    const apiKey = process.env.FIREBASE_API_KEY || 'AIzaSyAsfVqh6wsuJ7AaLksj4-HtwmQBH9U7FbQ';
    
    // Cloud Firestore REST API endpoint
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/therapists?key=${apiKey}`;

    const fieldsPayload: Record<string, any> = {
      name: { stringValue: sanitizedRecord.name },
      email: { stringValue: sanitizedRecord.email },
      title: { stringValue: sanitizedRecord.title },
      credentials: { stringValue: sanitizedRecord.title },
      licenseNumber: { stringValue: sanitizedRecord.licenseNumber },
      licenseState: { stringValue: sanitizedRecord.licenseState },
      bio: { stringValue: sanitizedRecord.bio },
      rate: { integerValue: String(sanitizedRecord.rate) },
      hourlyRate: { integerValue: String(sanitizedRecord.rate) },
      sessionMinutes: { integerValue: String(sanitizedRecord.sessionMinutes) },
      sessionDurationMinutes: { integerValue: String(sanitizedRecord.sessionMinutes) },
      durationMinutes: { integerValue: String(sanitizedRecord.sessionMinutes) },
      currency: { stringValue: sanitizedRecord.currency },
      specialty: { stringValue: sanitizedRecord.specialties[0] || 'Counselling & Emotional Well-Being' },
      online: { booleanValue: true },
      isOnline: { booleanValue: true },
      verified: { booleanValue: true },
      isVerified: { booleanValue: true },
      availableSlots: {
        arrayValue: {
          values: [
            { stringValue: 'Today 3:00 PM' },
            { stringValue: 'Tomorrow 10:00 AM' },
            { stringValue: 'Thursday 2:00 PM' }
          ]
        }
      },
      languages: {
        arrayValue: {
          values: [{ stringValue: 'English' }]
        }
      },
      status: { stringValue: sanitizedRecord.status },
      rating: { stringValue: sanitizedRecord.rating },
      reviewsCount: { integerValue: String(sanitizedRecord.reviewsCount) },
      avatarBg: { stringValue: sanitizedRecord.avatarBg },
      submittedAt: { timestampValue: sanitizedRecord.submittedAt },
      timezone: { stringValue: sanitizedRecord.timezone },
      yearsExperience: { integerValue: String(sanitizedRecord.yearsExperience) },
      specialties: {
        arrayValue: {
          values: sanitizedRecord.specialties.map((s: string) => ({ stringValue: s }))
        }
      },
      sessionFormats: {
        arrayValue: {
          values: sanitizedRecord.sessionFormats.map((f: string) => ({ stringValue: f }))
        }
      }
    };

    if (sanitizedRecord.phone) {
      fieldsPayload.phone = { stringValue: sanitizedRecord.phone };
    }

    let docId = `therapist_${Date.now()}`;
    const authHeader = req.headers?.authorization;
    const firestoreHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authHeader) {
      firestoreHeaders.Authorization = authHeader;
    }

    const firestoreRes = await fetch(firestoreUrl, {
      method: 'POST',
      headers: firestoreHeaders,
      body: JSON.stringify({ fields: fieldsPayload }),
    });

    if (!firestoreRes.ok) {
      const errText = await firestoreRes.text();
      console.warn('Firestore REST API response not 200:', errText);
      return res.status(firestoreRes.status).json({
        error: 'Firestore Write Failed',
        message: errText,
      });
    }

    const firestoreJson = await firestoreRes.json();
    const rawName = firestoreJson.name || '';
    docId = rawName.split('/').pop() || docId;

    // 3. Optional Admin Webhook Notification (Slack/Discord/Email)
    const adminWebhook = process.env.ADMIN_WEBHOOK_URL;
    if (adminWebhook) {
      try {
        await fetch(adminWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `🩺 New Therapist Application: ${sanitizedRecord.name} (${sanitizedRecord.title}) - License: ${sanitizedRecord.licenseNumber} (${sanitizedRecord.licenseState}). Rate: $${sanitizedRecord.rate}/hr. Status: Pending Verification. ID: ${docId}`,
          }),
        });
      } catch (webhookErr) {
        console.warn('Admin webhook notification error:', webhookErr);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Therapist onboarding application received and submitted for clinical credential verification.',
      id: docId,
      status: 'pending_verification',
      practitioner: {
        name: sanitizedRecord.name,
        title: sanitizedRecord.title,
        specialties: sanitizedRecord.specialties,
        rate: sanitizedRecord.rate,
      },
    });
  } catch (error: any) {
    console.error('Server error in /api/onboard-therapist:', error);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: error?.message || 'Failed to process therapist onboarding application.',
    });
  }
}
