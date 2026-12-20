import { CheckCircle2, MapPin, ShieldCheck, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BIGHA_STATES,
  convertLandArea,
  type BighaStateKey,
  type LandUnit,
  type SoilTypeKey,
  type WaterNeed,
} from '@mitti-mitra/agri-core';
import { db } from '../lib/db';
import { apiFetch } from '../lib/api';
import { LANGUAGE_OPTIONS } from '../lib/i18n';
import { DISTRICT_PRESETS, STATES } from '../lib/locations';
import { BaburaoAvatar } from '../components/BaburaoAvatar';

export function OnboardingPage({ onComplete }: { onComplete: () => void }) {
  const { t, i18n } = useTranslation();
  const [step, setStep] = useState<'lang' | 'account' | 'otp' | 'consent' | 'farm'>('lang');
  const [selectedLang, setSelectedLang] = useState(i18n.language || 'mr');
  const [mode, setMode] = useState<'guest' | 'otp'>('guest');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDevMode, setOtpDevMode] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [phoneMasked, setPhoneMasked] = useState<string | undefined>();

  // Farm state
  const [farmName, setFarmName] = useState('My Farm');
  const [stateName, setStateName] = useState('Maharashtra');
  const [district, setDistrict] = useState('Pune');
  const [village, setVillage] = useState('');
  const [fieldName, setFieldName] = useState('Main Field');
  const [landValue, setLandValue] = useState('2');
  const [landUnit, setLandUnit] = useState<LandUnit>('acre');
  const [bighaState, setBighaState] = useState<BighaStateKey>('uttar_pradesh_pucca');
  const [soilType, setSoilType] = useState<SoilTypeKey>('clay_loam');
  const [waterNeed, setWaterNeed] = useState<WaterNeed>('medium');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);
  const [farmError, setFarmError] = useState<string | null>(null);

  const pickLanguage = (code: string) => {
    setSelectedLang(code);
    i18n.changeLanguage(code);
    localStorage.setItem('mm_lang', code);
    setStep('account');
  };

  const requestOtp = async () => {
    setOtpError(null);
    const res = await apiFetch<{ status: string; devMode?: boolean; message: string }>(
      '/api/auth/otp/request',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      }
    );
    if (!res.ok) {
      setOtpError(res.error);
      return;
    }
    setOtpSent(true);
    setOtpDevMode(Boolean(res.data.devMode));
  };

  const verifyOtp = async () => {
    setOtpError(null);
    const res = await apiFetch<{ user: { phoneMasked: string } }>('/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code: otpCode }),
    });
    if (!res.ok) {
      setOtpError(res.error);
      return;
    }
    setMode('otp');
    setPhoneMasked(res.data.user.phoneMasked);
    setStep('consent');
  };

  const captureGps = () => {
    setGpsMsg(null);
    if (!navigator.geolocation) {
      setGpsMsg('GPS not supported on this device. Manual district selection is used.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setGpsMsg('Location captured (kept on device).');
      },
      () => {
        setGpsMsg('GPS permission declined. District center will be used.');
      },
      { timeout: 8000 }
    );
  };

  const convPreview = convertLandArea(
    Number(landValue),
    landUnit,
    landUnit === 'bigha' ? bighaState : undefined
  );

  const finishSetup = async () => {
    setFarmError(null);
    const conv = convertLandArea(
      Number(landValue),
      landUnit,
      landUnit === 'bigha' ? bighaState : undefined
    );
    if (!conv.ok) {
      setFarmError(conv.message);
      return;
    }
    const preset =
      DISTRICT_PRESETS.find((d) => d.state === stateName && d.district === district) ??
      DISTRICT_PRESETS.find((d) => d.state === stateName);
    const now = new Date().toISOString();
    const farmId = `farm_${Date.now()}`;

    await db.profile.put({
      id: 'current',
      language: selectedLang,
      mode,
      phoneMasked,
      consentAcceptedAt: now,
      onboardingComplete: true,
    });
    await db.farms.put({
      id: farmId,
      name: farmName.trim() || 'My Farm',
      state: stateName,
      district,
      village: village.trim(),
      latitude: gpsCoords?.lat ?? preset?.lat ?? null,
      longitude: gpsCoords?.lon ?? preset?.lon ?? null,
      updatedAt: now,
    });
    await db.fields.put({
      id: `field_${Date.now()}`,
      farmId,
      name: fieldName.trim() || 'Main Field',
      areaValue: Number(landValue),
      areaUnit: landUnit,
      bighaState: landUnit === 'bigha' ? bighaState : undefined,
      areaAcres: conv.acres,
      soilType,
      waterAvailability: waterNeed,
      updatedAt: now,
    });
    onComplete();
  };

  const stateDistricts = DISTRICT_PRESETS.filter((d) => d.state === stateName);

  return (
    <div className="min-h-screen bg-mm-bg px-4 py-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex items-center gap-3">
            <img
              src="/assets/mitti-mitra-logo.webp"
              alt="Mitti Mitra"
              width={64}
              height={64}
              className="h-16 w-16 object-contain"
            />
            <BaburaoAvatar size={76} />
          </div>
          <h1 className="mt-2 text-2xl font-bold text-mm-primary">{t('appName')}</h1>
          <p className="text-sm text-mm-soil">{t('tagline')} — {t('honestNotice')}</p>
        </div>

        {step === 'lang' && (
          <section className="rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-mm-ink">{t('onboarding.pickLang')}</h2>
            <p className="mt-1 text-sm text-mm-muted">{t('onboarding.langNote')}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {LANGUAGE_OPTIONS.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => pickLanguage(lang.code)}
                  className="tap-target flex flex-col items-center justify-center rounded-xl border-2 border-mm-border bg-mm-bg px-3 py-3 font-semibold text-mm-ink hover:border-mm-primary hover:bg-mm-leaf-soft"
                >
                  <span className="text-lg">{lang.native}</span>
                  <span className="text-xs text-mm-muted">
                    {lang.english}
                    {lang.scaffoldOnly ? ' *' : ''}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 'account' && (
          <section className="space-y-4 rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
            <button
              type="button"
              onClick={() => {
                setMode('guest');
                setStep('consent');
              }}
              className="tap-target flex w-full flex-col items-center rounded-xl bg-mm-primary px-5 py-4 text-center text-white hover:bg-mm-primary-hover"
            >
              <span className="text-lg font-bold">{t('onboarding.continueGuest')}</span>
              <span className="mt-0.5 text-xs text-green-100">{t('onboarding.guestNote')}</span>
            </button>

            <button
              type="button"
              onClick={() => setStep('otp')}
              className="tap-target flex w-full items-center justify-center gap-2 rounded-xl border-2 border-mm-primary bg-white px-5 py-3 font-semibold text-mm-primary hover:bg-mm-leaf-soft"
            >
              <Smartphone className="h-5 w-5" aria-hidden />
              <span>{t('onboarding.loginOtp')}</span>
            </button>

            <button
              type="button"
              onClick={() => setStep('lang')}
              className="tap-target w-full text-sm text-mm-muted underline"
            >
              Change language
            </button>
          </section>
        )}

        {step === 'otp' && (
          <section className="space-y-4 rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold">{t('onboarding.loginOtp')}</h2>
            <p className="text-sm text-mm-muted">
              No password needed. If SMS provider is not configured, dev mode prints OTP to the API console.
            </p>
            <div>
              <label htmlFor="otp-phone" className="block text-sm font-semibold">
                Mobile number (10 digits)
              </label>
              <input
                id="otp-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="9876543210"
                className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2 text-lg"
              />
            </div>

            {!otpSent ? (
              <button
                type="button"
                onClick={requestOtp}
                className="tap-target w-full rounded-xl bg-mm-primary px-4 py-3 font-bold text-white"
              >
                Send OTP
              </button>
            ) : (
              <div className="space-y-3">
                {otpDevMode && (
                  <div className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
                    <strong>Dev mode:</strong> OTP was logged to the API server console (no SMS sent).
                  </div>
                )}
                <div>
                  <label htmlFor="otp-code" className="block text-sm font-semibold">
                    Enter 6-digit OTP
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2 text-lg tracking-widest"
                  />
                </div>
                <button
                  type="button"
                  onClick={verifyOtp}
                  className="tap-target w-full rounded-xl bg-mm-primary px-4 py-3 font-bold text-white"
                >
                  Verify & Continue
                </button>
              </div>
            )}

            {otpError && <p className="text-sm font-medium text-red-700">{otpError}</p>}

            <button
              type="button"
              onClick={() => setStep('account')}
              className="tap-target w-full text-sm text-mm-muted underline"
            >
              Back (or continue without account)
            </button>
          </section>
        )}

        {step === 'consent' && (
          <section className="space-y-4 rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-mm-primary">
              <ShieldCheck className="h-6 w-6" aria-hidden />
              <h2 className="text-xl font-bold">{t('onboarding.consentTitle')}</h2>
            </div>
            <p className="text-base text-mm-ink">{t('onboarding.consentBody')}</p>
            <p className="text-xs text-mm-muted">
              Privacy note: Location is saved at district/village precision unless you explicitly tap GPS.
              Data practices follow DPDP Act 2023 principles (legal review pending before public launch).
            </p>
            <button
              type="button"
              onClick={() => setStep('farm')}
              className="tap-target flex w-full items-center justify-center gap-2 rounded-xl bg-mm-primary px-5 py-3.5 text-lg font-bold text-white"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden />
              <span>{t('onboarding.acceptContinue')}</span>
            </button>
          </section>
        )}

        {step === 'farm' && (
          <section className="space-y-4 rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-mm-primary">{t('onboarding.setupFarm')}</h2>

            <div>
              <label htmlFor="farm-name" className="block text-sm font-semibold">{t('onboarding.farmName')}</label>
              <input id="farm-name" value={farmName} onChange={(e) => setFarmName(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="farm-state" className="block text-sm font-semibold">{t('onboarding.state')}</label>
                <select
                  id="farm-state"
                  value={stateName}
                  onChange={(e) => {
                    const s = e.target.value;
                    setStateName(s);
                    const first = DISTRICT_PRESETS.find((d) => d.state === s);
                    if (first) setDistrict(first.district);
                  }}
                  className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2"
                >
                  {STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="farm-district" className="block text-sm font-semibold">{t('onboarding.district')}</label>
                <select
                  id="farm-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2"
                >
                  {stateDistricts.map((d) => (
                    <option key={d.district} value={d.district}>{d.district}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={captureGps}
                className="tap-target inline-flex items-center gap-2 rounded-lg border border-mm-border bg-mm-bg px-3 py-2 text-sm font-semibold text-mm-primary"
              >
                <MapPin className="h-4 w-4" aria-hidden />
                <span>Use optional GPS</span>
              </button>
              {gpsMsg && <span className="text-xs text-mm-muted">{gpsMsg}</span>}
            </div>

            <div>
              <label htmlFor="farm-village" className="block text-sm font-semibold">{t('onboarding.village')}</label>
              <input id="farm-village" value={village} onChange={(e) => setVillage(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
            </div>

            <hr className="border-mm-border" />

            <div>
              <label htmlFor="field-name" className="block text-sm font-semibold">{t('onboarding.fieldName')}</label>
              <input id="field-name" value={fieldName} onChange={(e) => setFieldName(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="land-val" className="block text-sm font-semibold">{t('onboarding.landSize')}</label>
                <input id="land-val" type="number" step="0.1" min="0.05" value={landValue} onChange={(e) => setLandValue(e.target.value)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
              </div>
              <div>
                <label htmlFor="land-unit" className="block text-sm font-semibold">{t('onboarding.unit')}</label>
                <select id="land-unit" value={landUnit} onChange={(e) => setLandUnit(e.target.value as LandUnit)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  <option value="acre">Acre</option>
                  <option value="guntha">Guntha (40 = 1 Acre)</option>
                  <option value="hectare">Hectare</option>
                  <option value="bigha">Bigha (state-specific)</option>
                </select>
              </div>
            </div>

            {landUnit === 'bigha' && (
              <div>
                <label htmlFor="bigha-state" className="block text-sm font-semibold">State for Bigha conversion</label>
                <select id="bigha-state" value={bighaState} onChange={(e) => setBighaState(e.target.value as BighaStateKey)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  {BIGHA_STATES.map((b) => (
                    <option key={b.key} value={b.key}>
                      {b.state} — {b.variant} {b.acresPerBigha ? `(${b.acresPerBigha} acre)` : '(not used)'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="rounded-lg bg-mm-leaf-soft px-3 py-2 text-sm">
              {convPreview.ok ? (
                <span>
                  = <strong>{convPreview.acres} acre</strong> ({convPreview.gunthas} guntha / {convPreview.hectares} ha)
                </span>
              ) : (
                <span className="text-red-700">{convPreview.message}</span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="soil-type" className="block text-sm font-semibold">{t('onboarding.soilType')}</label>
                <select id="soil-type" value={soilType} onChange={(e) => setSoilType(e.target.value as SoilTypeKey)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  <option value="clay">Clay (Black cotton)</option>
                  <option value="clay_loam">Clay loam (Medium black)</option>
                  <option value="loam">Loam</option>
                  <option value="silt_loam">Silt loam</option>
                  <option value="sandy_loam">Sandy loam</option>
                  <option value="sand">Sandy soil</option>
                </select>
              </div>
              <div>
                <label htmlFor="water-avail" className="block text-sm font-semibold">{t('onboarding.waterSource')}</label>
                <select id="water-avail" value={waterNeed} onChange={(e) => setWaterNeed(e.target.value as WaterNeed)} className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2">
                  <option value="low">Low (Rainfed)</option>
                  <option value="medium">Medium (Well / Seasonal)</option>
                  <option value="high">High (Canal / Assured)</option>
                </select>
              </div>
            </div>

            {farmError && <p className="text-sm font-medium text-red-700">{farmError}</p>}

            <button
              type="button"
              onClick={finishSetup}
              className="tap-target w-full rounded-xl bg-mm-primary px-5 py-3.5 text-lg font-bold text-white hover:bg-mm-primary-hover"
            >
              {t('onboarding.saveStart')}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
