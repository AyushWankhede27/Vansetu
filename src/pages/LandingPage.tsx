import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Search,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useApp } from '../context/AppContext';
import { DOCUMENT_LABELS, formatIstDate, STATUS_LABELS } from '../shared/rules';
import type { Scheme, SchemeVersion } from '../shared/types';
import { Button, Card, Input, Skeleton, StatusText, statusToTone } from '../components/ui/primitives';
import { daysRemainingLabel } from '../lib/utils';

interface PublicOverviewResponse {
  schemes: (Scheme & { activeVersion: SchemeVersion | null })[];
  heroDemoCards: {
    referenceCode: string;
    schemeCode: string;
    label: string;
    detail: string;
    status: string;
    deadlineAt?: string;
  }[];
  announcements: { id: string; date: string; title: string; body: string }[];
}

const JOURNEY_STEPS = [
  { num: '01', title: 'Discover & check rules', body: 'Compare NFST and NOS criteria with plain explanations before starting.' },
  { num: '02', title: 'Apply & save drafts', body: 'Complete a guided wizard with autosave, consent-based reuse, and readiness checks.' },
  { num: '03', title: 'Institute & verification', body: 'Nodal confirmation and clear document checks — never silent rejection for scan flaws.' },
  { num: '04', title: 'Targeted resubmission', body: 'Replace only the flagged document version while prior versions remain preserved.' },
  { num: '05', title: 'Committee & fellowship', body: 'Traceable scoring, award sanction records, simulated instalments, and progress reports.' },
];

const FAQS = [
  {
    q: 'Is VanSetu an official Government of India portal?',
    a: 'No. VanSetu is an independent demonstration created to illustrate transparent scholarship workflows for NFST and NOS. Always verify current eligibility rules and apply officially via tribal.nic.in.',
  },
  {
    q: 'Are the people, certificates, and payments real?',
    a: 'All student profiles, officer names, watermarked sample certificates, DigiLocker lookups, and payment instalments are fictional demo records. No real money is transferred.',
  },
  {
    q: 'What happens if a single document scan is cropped or blurry?',
    a: 'Reviewers issue a targeted correction notice naming the document, reason, responsible officer, and deadline. Students resubmit only that document while earlier versions stay preserved for audit.',
  },
  {
    q: 'Can AI approve, reject, or rank applicants?',
    a: 'No. Local OCR checks only flag image quality and extract text for human confirmation. VanMitra answers questions from approved demo circulars and cannot estimate selection probability.',
  },
];

export function LandingPage() {
  const { t, lowDataMode } = useApp();
  const navigate = useNavigate();
  const [schemeSearch, setSchemeSearch] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => apiRequest<PublicOverviewResponse>('/public/overview'),
  });

  const filteredSchemes = useMemo(() => {
    const list = data?.schemes || [];
    const q = schemeSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.programme.toLowerCase().includes(q) ||
        s.destination.toLowerCase().includes(q)
    );
  }, [data?.schemes, schemeSearch]);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white dark:bg-[#0F1D1A] border-b border-[#D9E2DF] dark:border-[#253D38]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-sm font-medium text-[#0B5D46] dark:text-[#5EEAD4]">
              NFST & NOS · Independent demonstration
            </p>
            <h1 className="font-display font-extrabold text-[clamp(2.2rem,4vw,3.35rem)] leading-[1.08] tracking-tight text-[#102A43] dark:text-[#F1F5F4] [text-wrap:balance]">
              {t.heroTitle}
            </h1>
            <p className="text-base sm:text-[17px] leading-relaxed text-[#4B5D6B] dark:text-[#C0D0CC] max-w-[54ch]">
              {t.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/eligibility')}>
                {t.checkEligibility}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <a
                href="#schemes"
                className="h-11 px-5 inline-flex items-center justify-center rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] bg-[#F7F9F8] dark:bg-[#12221F] text-sm font-medium text-[#102A43] dark:text-[#F1F5F4] hover:bg-[#E6F2EE] dark:hover:bg-[#182C28] transition-colors"
              >
                {t.exploreSchemes}
              </a>
            </div>
            <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
              Test the complete Priya Kumari correction flow by signing in via the demo account switcher on{' '}
              <Link to="/login" className="font-semibold text-[#0B5D46] dark:text-[#5EEAD4] underline underline-offset-4">
                Sign in
              </Link>
              .
            </p>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-[14px] overflow-hidden border border-[#D9E2DF] dark:border-[#253D38] bg-[#E6F2EE] dark:bg-[#14362D]">
              {!lowDataMode && !heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_student_bridge_1798225986567.jpg"
                  alt="Editorial illustration of a student overlooking a sunlit forest valley and bridge"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-auto aspect-[4/3] object-cover block"
                />
              ) : (
                <div className="aspect-[4/3] flex flex-col items-center justify-center p-8 text-center">
                  <p className="font-display font-bold text-lg text-[#0B5D46] dark:text-[#5EEAD4]">VanSetu</p>
                  <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE] mt-1">
                    {lowDataMode ? 'Illustration paused in low-data mode.' : t.tagline}
                  </p>
                </div>
              )}
            </div>

            {/* Two live demo-data-driven progress cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(data?.heroDemoCards || []).map((card) => (
                <Link
                  key={card.referenceCode}
                  to="/login"
                  className="rounded-[14px] border border-[#D9E2DF] dark:border-[#253D38] bg-[#F7F9F8] dark:bg-[#12221F] p-4 hover:border-[#0B5D46] dark:hover:border-[#34D399] transition-colors block"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                    <span className="font-num font-semibold text-[#102A43] dark:text-[#F1F5F4]">
                      {card.referenceCode} · {card.schemeCode}
                    </span>
                    {card.deadlineAt && <span className="font-num">{daysRemainingLabel(card.deadlineAt)}</span>}
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#102A43] dark:text-[#F1F5F4]">
                    {card.label}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">{card.detail}</p>
                  <div className="mt-2">
                    <StatusText
                      tone={statusToTone(card.status)}
                      label={STATUS_LABELS[card.status as keyof typeof STATUS_LABELS] || card.status}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Searchable NFST & NOS Scheme Cards */}
      <section id="schemes" className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {t.schemesHeading}
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
              Demo rule sets labelled transparently. Verify live cycle notices on official portals before applying.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#4B5D6B] absolute left-3 top-3" aria-hidden="true" />
            <Input
              aria-label="Search schemes"
              placeholder="Search NFST, NOS, Ph.D., overseas..."
              value={schemeSearch}
              onChange={(e) => setSchemeSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
        ) : filteredSchemes.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            No programmes match “{schemeSearch}”. Clear your search to view NFST and NOS.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredSchemes.map((scheme) => {
              const ver = scheme.activeVersion;
              return (
                <Card key={scheme.id} className="p-6 flex flex-col">
                  <div className="flex items-center justify-between gap-3 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                    <span className="font-num font-semibold text-[#0B5D46] dark:text-[#5EEAD4]">
                      {scheme.code} · {ver?.academicCycle || '2026–27'}
                    </span>
                    <span className="font-num">{ver ? `${ver.seatLimit} demo seats` : ''}</span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#102A43] dark:text-[#F1F5F4]">
                    {scheme.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#4B5D6B] dark:text-[#B0C2BE] leading-relaxed">
                    {scheme.shortDescription}
                  </p>

                  <dl className="mt-5 pt-4 border-t border-[#E6ECEA] dark:border-[#1E332E] grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4 text-sm">
                    <div>
                      <dt className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Programme</dt>
                      <dd className="font-medium mt-0.5">{scheme.programme}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Destination</dt>
                      <dd className="font-medium mt-0.5">{scheme.destination}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Demo dates (IST)</dt>
                      <dd className="font-num font-medium mt-0.5">
                        {formatIstDate(ver?.openDate)} – {formatIstDate(ver?.closeDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Rule version</dt>
                      <dd className="font-medium mt-0.5">{ver?.versionLabel || 'Demo'}</dd>
                    </div>
                  </dl>

                  <div className="mt-4">
                    <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mb-1">Required documents</p>
                    <p className="text-xs font-medium text-[#102A43] dark:text-[#E2ECE9]">
                      {(ver?.requiredDocuments || []).map((d) => DOCUMENT_LABELS[d]).join(' · ')}
                    </p>
                  </div>

                  <p className="mt-4 text-xs text-[#8A4B00] dark:text-[#FCD34D] flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{scheme.demoRuleNotice}</span>
                  </p>

                  <div className="mt-6 pt-4 border-t border-[#E6ECEA] dark:border-[#1E332E] flex flex-wrap items-center justify-between gap-3">
                    <Button size="sm" onClick={() => navigate(`/eligibility?scheme=${scheme.code}`)}>
                      Check eligibility
                    </Button>
                    <a
                      href={scheme.officialPortalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B5D46] dark:text-[#5EEAD4] hover:underline"
                    >
                      Official portal
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Five-step journey */}
      <section className="bg-white dark:bg-[#0F1D1A] border-y border-[#D9E2DF] dark:border-[#253D38] py-14">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {t.journeyHeading}
            </h2>
            <p className="mt-2 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
              Every stage names the responsible person, applicable rule version, and deadline.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {JOURNEY_STEPS.map((step) => (
              <div key={step.num} className="pt-4 border-t-2 border-[#0B5D46]/30 dark:border-[#34D399]/40">
                <p className="font-num text-sm font-bold text-[#0B5D46] dark:text-[#5EEAD4]">{step.num}</p>
                <h3 className="mt-2 text-base font-semibold text-[#102A43] dark:text-[#F1F5F4]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE] leading-relaxed">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Calm landscape editorial rest */}
      {!lowDataMode && (
        <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-14">
          <div className="rounded-[14px] overflow-hidden border border-[#D9E2DF] dark:border-[#253D38] bg-[#0B5D46] relative">
            <img
              src="/src/assets/images/forested_hills_sunrise_1798225988317.jpg"
              alt="Forested hills at sunrise with a bridge spanning a misty valley"
              referrerPolicy="no-referrer"
              className="w-full h-48 sm:h-60 object-cover block"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08241C]/85 via-[#08241C]/35 to-transparent flex items-end p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold text-white">
                    Have a question about documents or deadlines?
                  </p>
                  <p className="text-sm text-white/90 mt-1">
                    Ask VanMitra in English, Hindi, or Marathi with citations from versioned demo guides.
                  </p>
                </div>
                <Button
                  className="bg-white text-[#0B5D46] hover:bg-[#E6F2EE]"
                  onClick={() => navigate('/vanmitra')}
                >
                  Open VanMitra
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Announcements & FAQ */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <h2 className="font-display text-2xl font-bold tracking-tight mb-6">
            {t.announcementsHeading}
          </h2>
          <div className="divide-y divide-[#E0E8E5] dark:divide-[#203530] border-t border-b border-[#E0E8E5] dark:border-[#203530]">
            {(data?.announcements || []).map((ann) => (
              <article key={ann.id} className="py-4">
                <p className="text-xs font-num text-[#4B5D6B] dark:text-[#B0C2BE]">{formatIstDate(ann.date)}</p>
                <h3 className="mt-1 text-sm font-semibold text-[#102A43] dark:text-[#F1F5F4]">{ann.title}</h3>
                <p className="mt-1 text-sm text-[#4B5D6B] dark:text-[#B0C2BE] leading-relaxed">{ann.body}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-bold tracking-tight mb-6">{t.faqHeading}</h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} className="overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-medium text-sm sm:text-base hover:bg-[#F7F9F8] dark:hover:bg-[#182C28]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#4B5D6B] dark:text-[#B0C2BE] leading-relaxed border-t border-[#EDF2F0] dark:border-[#1E332E] pt-3">
                      {item.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
