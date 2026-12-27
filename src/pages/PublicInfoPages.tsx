import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { Button, Card, Input, Label, Select, Textarea } from '../components/ui/primitives';

export function HowItWorksPage() {
  const stages = [
    { step: '01', title: 'Check eligibility without saving data', text: 'Use our declarative NFST/NOS rule checker to inspect met, unmet, and pending evidence clauses before creating an application.' },
    { step: '02', title: 'Draft pinned to immutable rules', text: 'Every draft records its exact scheme version (for example NOS-2026-27 v1.3 Demo). Future policy edits never retroactively alter an in-flight submission.' },
    { step: '03', title: 'Institution enrolment confirmation', text: 'NFST drafts pass to the assigned institution nodal officer. Overdue reviews trigger reminders and escalations — never automatic student rejection.' },
    { step: '04', title: 'Side-by-side document verification', text: 'Officers review declared values next to a zoomable, rotatable document viewer. If a corner is cropped, only that document is reopened for correction.' },
    { step: '05', title: 'Deterministic screening & award ledger', text: 'Committees score applicants with traceable mathematical rules, conflict-of-interest recusal, and two-person overrides before simulated instalment scheduling.' },
  ];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight">How VanSetu works</h1>
        <p className="mt-2 text-sm sm:text-base text-[#4B5D6B] dark:text-[#B0C2BE]">
          Transparent workflow transitions, strict record ownership, and human-accountable review at every step.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stages.map((s) => (
          <Card key={s.step} className="p-6">
            <p className="font-num text-sm font-bold text-[#0B5D46] dark:text-[#5EEAD4]">{s.step}</p>
            <h2 className="mt-2 text-lg font-semibold">{s.title}</h2>
            <p className="mt-2 text-sm text-[#4B5D6B] dark:text-[#B0C2BE] leading-relaxed">{s.text}</p>
          </Card>
        ))}
        <Card className="p-6 bg-[#E6F2EE] dark:bg-[#14362D] border-[#0B5D46]/30 flex flex-col justify-between">
          <div>
            <ShieldCheck className="w-6 h-6 text-[#0B5D46] dark:text-[#5EEAD4]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold">Walk through Priya’s story</h2>
            <p className="mt-2 text-sm text-[#334E68] dark:text-[#D5E6E1]">
              Sign in as Priya Kumari to fix VS-1024’s cropped income certificate, then switch to Verification Officer Suresh Kulkarni to compare v1 vs v2.
            </p>
          </div>
          <Link
            to="/login"
            className="mt-5 inline-flex items-center justify-center h-10 px-4 rounded-[10px] bg-[#0B5D46] text-white text-sm font-medium hover:bg-[#084937]"
          >
            Start walkthrough
          </Link>
        </Card>
      </div>
    </div>
  );
}

export function ResourcesPage() {
  const portals = [
    { name: 'Ministry of Tribal Affairs — Scholarships', url: 'https://tribal.nic.in/ScholarshiP.aspx', desc: 'Official umbrella guidelines, announcements, and policy updates.' },
    { name: 'DBT Tribal Portal', url: 'https://dbttribal.gov.in/AllScheme.aspx', desc: 'Official directory of Scheduled Tribe scholarship and fellowship schemes.' },
    { name: 'National Fellowship for ST Students (NFST)', url: 'https://fellowship.tribal.gov.in/', desc: 'Official portal for M.Phil./Ph.D. doctoral fellowship notices and applications.' },
    { name: 'National Overseas Scholarship (NOS)', url: 'https://overseas.tribal.gov.in/', desc: 'Official portal for overseas Master’s and Ph.D. scholarship circulars.' },
  ];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight">Official resources & demo documents</h1>
        <p className="mt-2 text-sm sm:text-base text-[#4B5D6B] dark:text-[#B0C2BE]">
          Always verify live academic-year thresholds, deadlines, and eligibility clauses directly on the official portals listed below.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {portals.map((p) => (
          <Card key={p.url} className="p-6 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">{p.name}</h2>
              <p className="mt-1.5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">{p.desc}</p>
            </div>
            <a
              href={p.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B5D46] dark:text-[#5EEAD4] hover:underline"
            >
              Visit {new URL(p.url).hostname}
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function HelpPage() {
  const { user, notify } = useApp();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('document_issue');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleTicket(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!user) {
      setError('Please sign in first to submit a tracked support ticket.');
      return;
    }
    try {
      const res = await apiRequest<{ ticket: { ticketNumber: string } }>('/tickets', {
        method: 'POST',
        body: JSON.stringify({ subject, category, description }),
      });
      setSubmitted(res.ticket.ticketNumber);
      setSubject('');
      setDescription('');
      notify(`Support ticket ${res.ticket.ticketNumber} created`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit ticket.');
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 space-y-4">
        <h1 className="font-display text-3xl font-bold tracking-tight">Help & grievance support</h1>
        <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE] leading-relaxed">
          Students can raise tracked grievances or eligibility appeals anytime. Overdue institution checks are escalated rather than auto-rejected.
        </p>
        <Card className="p-5 space-y-2 text-sm">
          <p className="font-semibold">Quick options</p>
          <p>
            <Link to="/vanmitra" className="text-[#0B5D46] dark:text-[#5EEAD4] font-medium hover:underline">
              Ask VanMitra assistant
            </Link>{' '}
            in English, Hindi, or Marathi.
          </p>
          <p>
            <Link to="/eligibility" className="text-[#0B5D46] dark:text-[#5EEAD4] font-medium hover:underline">
              Check rule-by-rule eligibility
            </Link>
          </p>
        </Card>
      </div>

      <Card className="lg:col-span-7 p-6">
        <h2 className="font-display text-xl font-bold mb-4">Submit a support ticket</h2>
        {submitted ? (
          <div className="rounded-[12px] border border-[#10B981] bg-[#ECFDF5] dark:bg-[#102F26] p-4 text-sm">
            <p className="font-semibold text-[#066F4D] dark:text-[#5EEAD4]">
              Ticket {submitted} recorded
            </p>
            <p className="mt-1">A Grievance Officer will respond within 5 working days (demo SLA).</p>
          </div>
        ) : (
          <form onSubmit={handleTicket} className="space-y-4">
            <div>
              <Label htmlFor="help-cat">Category</Label>
              <Select id="help-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="document_issue">Document upload / scan issue</option>
                <option value="delay_escalation">Institution delay escalation</option>
                <option value="eligibility_appeal">Eligibility appeal</option>
                <option value="payment_query">Payment ledger query</option>
                <option value="accessibility">Accessibility support</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="help-subject">Subject</Label>
              <Input id="help-subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="help-desc">Description</Label>
              <Textarea id="help-desc" value={description} onChange={(e) => setDescription(e.target.value)} required />
            </div>
            {error && (
              <p role="alert" className="text-sm text-[#A61D1D] dark:text-[#FCA5A5]">
                {error}
              </p>
            )}
            <Button type="submit">Submit ticket</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
