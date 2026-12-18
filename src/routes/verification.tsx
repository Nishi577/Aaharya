import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileUp,
  HeartHandshake,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
} from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";

import { RequireRole } from "@/components/require-role";
import { btnAmber, btnPrimary, btnSecondary, Card, Chip, WarmShiftLogo } from "@/components/warmshift";
import { GIG_PLATFORMS, WORKER_CATEGORIES, destinationFor } from "@/lib/access";
import { cn } from "@/lib/utils";
import { useWarmShift } from "@/store";
import type { GigPlatformName, VerificationPathway } from "@/types/warmshift";

export const Route = createFileRoute("/verification")({
  head: () => ({
    meta: [{ title: "Verification & Status — Aaharya" }],
  }),
  component: () => (
    <RequireRole
      allowed={["WORKER", "SPONSOR", "RESTAURANT", "COMMUNITY_PARTNER"]}
      options={{ requireVerifiedOrApproved: false }}
    >
      <VerificationPage />
    </RequireRole>
  ),
});

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm text-foreground focus-visible:border-primary";

async function readFileAsDataUrl(file: File): Promise<{ fileName: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        dataUrl: String(reader.result ?? ""),
      });
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

function VerificationPage() {
  const { session, signOut } = useWarmShift();
  const navigate = useNavigate();

  if (!session) return null;

  const handleSignOut = async () => {
    await signOut();
    await navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <WarmShiftLogo />
            <span className="label-mono border-l border-border pl-4 text-muted-foreground">
              ShiftProof Verification
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to={destinationFor(session)} className={btnSecondary}>
              Open Dashboard
            </Link>
            <button type="button" onClick={handleSignOut} className={btnSecondary}>
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1040px] px-6 py-10">
        {session.role === "WORKER" ? <WorkerShiftProofView /> : <PartnerApprovalView />}
      </main>
    </div>
  );
}

function WorkerShiftProofView() {
  const {
    session,
    users,
    workerProfiles,
    workerVerifications,
    verificationEvidence,
    organisations,
    communityPartners,
    submitVerification,
    addGigPlatform,
    appealVerification,
  } = useWarmShift();

  const currentUser = users.find((u) => u.id === session?.id);
  const profile = workerProfiles.find((p) => p.userId === session?.id);
  const myVerifications = workerVerifications.filter((v) => v.workerId === session?.id);
  const latestVer = myVerifications[0];

  const registeredOrgs = organisations.filter((o) => o.approvalStatus === "APPROVED");
  const approvedPartners = communityPartners.filter((cp) => cp.approvalStatus === "APPROVED");

  const [pathway, setPathway] = useState<VerificationPathway>(profile?.preferredMethod ?? "EMPLOYER");
  const [workCategory, setWorkCategory] = useState<string>(profile?.workCategory ?? WORKER_CATEGORIES[0]);
  const [orgSearch, setOrgSearch] = useState("");
  const [selectedOrgId, setSelectedOrgId] = useState<string>(registeredOrgs[0]?.id ?? "OTHER");
  const [customOrgName, setCustomOrgName] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [designation, setDesignation] = useState("");
  const [requestedShift, setRequestedShift] = useState("10:00 PM – 6:00 AM");
  const [contactMobile, setContactMobile] = useState(currentUser?.mobile ?? "");
  const [staffingAgencyName, setStaffingAgencyName] = useState("");
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(approvedPartners[0]?.id ?? "");
  const [platform, setPlatform] = useState<GigPlatformName>("Swiggy");
  const [platformWorkerId, setPlatformWorkerId] = useState("");
  const [registeredMobile, setRegisteredMobile] = useState(currentUser?.mobile ?? "");
  const [summaryNote, setSummaryNote] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<{
    fileName: string;
    mimeType: string;
    dataUrl: string;
  } | null>(null);
  const [appealNote, setAppealNote] = useState("");
  const [extraPlatform, setExtraPlatform] = useState<GigPlatformName>("Zomato");
  const [extraPlatformId, setExtraPlatformId] = useState("");
  const [extraPlatformMobile, setExtraPlatformMobile] = useState("");

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  if (!session) return null;

  const filteredOrgs = registeredOrgs.filter((org) => {
    const q = orgSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      org.name.toLowerCase().includes(q) ||
      org.location.toLowerCase().includes(q) ||
      org.category.toLowerCase().includes(q)
    );
  });

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setEvidenceFile(null);
      return;
    }
    const parsed = await readFileAsDataUrl(file);
    setEvidenceFile(parsed);
  };

  const handleSubmitVerification = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      if (pathway === "GIG_PLATFORM" && !evidenceFile) {
        setError("Upload a redacted delivery-partner profile or recent activity screenshot as supporting evidence.");
        return;
      }

      const res = await submitVerification({
        pathway,
        workCategory,
        designation: designation || workCategory,
        requestedShift,
        targetOrganisationId: pathway === "EMPLOYER" && selectedOrgId !== "OTHER" ? selectedOrgId : undefined,
        targetOrganisationName:
          pathway === "EMPLOYER"
            ? selectedOrgId === "OTHER"
              ? customOrgName
              : registeredOrgs.find((o) => o.id === selectedOrgId)?.name
            : undefined,
        employeeId: employeeId || undefined,
        staffingAgencyName: staffingAgencyName || undefined,
        post: designation || workCategory,
        targetPartnerId: pathway === "COMMUNITY" ? selectedPartnerId : undefined,
        platform: pathway === "GIG_PLATFORM" ? platform : undefined,
        platformWorkerId: pathway === "GIG_PLATFORM" ? platformWorkerId : undefined,
        registeredMobile: pathway === "GIG_PLATFORM" ? registeredMobile || contactMobile : contactMobile,
        summaryNote: summaryNote || `${designation || workCategory} · ${requestedShift}`,
        evidence: evidenceFile
          ? {
              label:
                pathway === "GIG_PLATFORM"
                  ? `${platform} Delivery Partner Evidence (Prototype)`
                  : pathway === "EMPLOYER"
                    ? "Employment / Society Proof"
                    : "Community Work Evidence",
              fileName: evidenceFile.fileName,
              mimeType: evidenceFile.mimeType,
              dataUrl: evidenceFile.dataUrl,
              note: summaryNote,
            }
          : undefined,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSuccessMsg(
        pathway === "GIG_PLATFORM"
          ? "Prototype gig verification completed from your submitted evidence. Your Worker Pass is now active."
          : pathway === "EMPLOYER"
            ? "Organisation join request submitted. Your society/employer administrator can now approve your request."
            : "Community verification request submitted.",
      );
      setEvidenceFile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAppeal = async (e: FormEvent) => {
    e.preventDefault();
    if (!latestVer) return;
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const res = await appealVerification(
        latestVer.id,
        appealNote,
        evidenceFile
          ? {
              label: "Appeal Supporting Evidence",
              fileName: evidenceFile.fileName,
              mimeType: evidenceFile.mimeType,
              dataUrl: evidenceFile.dataUrl,
              note: appealNote,
            }
          : undefined,
      );
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSuccessMsg("Appeal and additional evidence submitted for review.");
      setAppealNote("");
      setEvidenceFile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlatform = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!extraPlatformId.trim()) {
      setError("Enter your platform ID for the additional platform.");
      return;
    }
    const res = await addGigPlatform({
      platform: extraPlatform,
      platformWorkerId: extraPlatformId,
      registeredMobile: extraPlatformMobile,
      evidence: evidenceFile
        ? {
            label: `${extraPlatform} Secondary Platform Evidence`,
            fileName: evidenceFile.fileName,
            mimeType: evidenceFile.mimeType,
            dataUrl: evidenceFile.dataUrl,
            note: `Additional platform link for ${extraPlatform}`,
          }
        : undefined,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setExtraPlatformId("");
    setExtraPlatformMobile("");
    setEvidenceFile(null);
    setSuccessMsg(`Linked ${extraPlatform} to your Aaharya worker account.`);
  };

  const vStatus = profile?.verificationStatus ?? "NOT_SUBMITTED";

  return (
    <div className="space-y-8">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="label-mono text-accent">ShiftProof Verification Centre</p>
            <h1 className="mt-1 text-3xl font-semibold text-primary">
              {vStatus === "VERIFIED" ? "You are ShiftProof Verified" : "Link your workplace or verify your shift"}
            </h1>
            <p className="mt-2 max-w-[660px] text-sm text-muted-foreground">
              Search for your society, hospital, or employer to submit a join request—or use Gig Platform or Community Partner verification. You can open your Worker Dashboard at any time.
            </p>
          </div>
          <Link to="/worker/dashboard" className={btnAmber}>
            Open Worker Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="label-mono text-muted-foreground">Account Status</p>
            <div className="mt-2"><Chip status={session.accountStatus} /></div>
          </div>
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="label-mono text-muted-foreground">ShiftProof Status</p>
            <div className="mt-2"><Chip status={vStatus} /></div>
          </div>
        </div>
      </Card>

      {successMsg ? (
        <div role="status" className="rounded-xl border border-success/40 bg-success/10 p-4 text-sm font-medium text-success">
          {successMsg}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm font-medium text-destructive">
          {error}
        </div>
      ) : null}

      {latestVer ? (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="label-mono text-muted-foreground">Latest Application · {latestVer.id}</p>
              <h2 className="mt-1 text-xl font-semibold text-primary">
                {latestVer.pathway.replace(/_/g, " ")} — {latestVer.workCategory}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Submitted {new Date(latestVer.submittedAt).toLocaleString("en-IN")}
                {latestVer.targetOrganisationName ? ` · Organisation: ${latestVer.targetOrganisationName}` : ""}
                {latestVer.unlinkedOrganisation ? " (Unlinked — awaiting organisation registration)" : ""}
                {latestVer.targetPartnerName ? ` · Partner: ${latestVer.targetPartnerName}` : ""}
              </p>
            </div>
            <Chip status={latestVer.status} />
          </div>

          {latestVer.status === "PENDING_EMPLOYER_APPROVAL" ? (
            <p className="mt-4 rounded-lg border border-accent/40 bg-accent/10 p-4 text-sm text-foreground">
              <Clock className="mr-2 inline h-4 w-4 text-accent" />
              {latestVer.unlinkedOrganisation
                ? `Your request for "${latestVer.targetOrganisationName}" is saved as an unlinked organisation request until that organisation registers and claims it.`
                : `Your join request is visible to ${latestVer.targetOrganisationName}. Once approved by their administrator, your Worker Pass and sponsored meal eligibility will activate.`}
            </p>
          ) : null}

          {latestVer.status === "PENDING_PARTNER_APPROVAL" ? (
            <p className="mt-4 rounded-lg border border-accent/40 bg-accent/10 p-4 text-sm text-foreground">
              <Clock className="mr-2 inline h-4 w-4 text-accent" />
              Next step: <strong>{latestVer.targetPartnerName}</strong> will confirm your community association.
            </p>
          ) : null}

          {latestVer.status === "REJECTED" ? (
            <div className="mt-4 space-y-4 rounded-lg border border-destructive/40 bg-destructive/10 p-5">
              <div>
                <p className="font-semibold text-destructive">Application Rejected / Needs Additional Evidence</p>
                <p className="mt-1 text-sm text-foreground">
                  Reason: {latestVer.rejectionReason || "Supporting evidence was insufficient."}
                </p>
              </div>
              <form onSubmit={handleAppeal} className="space-y-3 border-t border-destructive/20 pt-4">
                <p className="text-sm font-semibold text-primary">Submit Additional Evidence &amp; Appeal</p>
                <textarea
                  className={inputCls}
                  rows={2}
                  value={appealNote}
                  onChange={(e) => setAppealNote(e.target.value)}
                  placeholder="Provide updated ID details, shift roster info, or explanation for appeal"
                  required
                />
                <input type="file" className={inputCls} onChange={handleFileChange} accept="image/*,.pdf" />
                <button type="submit" disabled={loading} className={btnPrimary}>
                  <RefreshCw className="h-4 w-4" /> Submit Appeal for Review
                </button>
              </form>
            </div>
          ) : null}

          {verificationEvidence.filter((ev) => ev.verificationId === latestVer.id).length > 0 ? (
            <div className="mt-4 border-t border-border pt-4">
              <p className="label-mono text-muted-foreground">Attached Supporting Evidence</p>
              <div className="mt-2 flex flex-wrap gap-3">
                {verificationEvidence
                  .filter((ev) => ev.verificationId === latestVer.id)
                  .map((ev) => (
                    <div key={ev.id} className="rounded-lg border border-border bg-background p-3 text-xs">
                      <p className="font-medium text-primary">{ev.label}</p>
                      <p className="text-muted-foreground">{ev.fileName}</p>
                    </div>
                  ))}
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      {vStatus === "NOT_SUBMITTED" || vStatus === "EXPIRED" ? (
        <Card className="p-6 sm:p-8">
          <h2 className="text-2xl font-semibold text-primary">Select a ShiftProof Pathway</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                { id: "EMPLOYER", title: "Employer / Society Verification", sub: "Search your society, hospital, or agency", icon: Building2 },
                { id: "GIG_PLATFORM", title: "Gig Platform (Prototype)", sub: "Swiggy, Zomato, Blinkit, Zepto", icon: Smartphone },
                { id: "COMMUNITY", title: "Community Verification", sub: "Informal / independent night workers", icon: HeartHandshake },
              ] as const
            ).map(({ id, title, sub, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPathway(id)}
                className={cn(
                  "cursor-pointer rounded-xl border p-4 text-left transition-all",
                  pathway === id ? "border-2 border-primary bg-secondary/40" : "border-border bg-card hover:border-primary/40",
                )}
              >
                <Icon className="h-5 w-5 text-accent" />
                <p className="mt-3 font-semibold text-primary">{title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmitVerification} className="mt-6 space-y-5 border-t border-border pt-6">
            {pathway === "EMPLOYER" ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium">
                    Search Registered Societies, Hospitals &amp; Employers
                    <div className="relative mt-1.5">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <input
                        className="w-full rounded-lg border border-border bg-card py-2.5 pr-3.5 pl-9 text-sm focus-visible:border-primary"
                        value={orgSearch}
                        onChange={(e) => setOrgSearch(e.target.value)}
                        placeholder="Search by society or employer name (e.g., Lotus Heights, Green Valley, St. Mary's)"
                      />
                    </div>
                  </label>

                  <div className="mt-3 grid max-h-[220px] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                    {filteredOrgs.map((org) => {
                      const active = selectedOrgId === org.id;
                      return (
                        <button
                          key={org.id}
                          type="button"
                          onClick={() => setSelectedOrgId(org.id)}
                          className={cn(
                            "cursor-pointer rounded-lg border p-3 text-left text-sm transition-colors",
                            active ? "border-2 border-primary bg-primary/5" : "border-border bg-background hover:border-primary/40",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-primary">{org.name}</span>
                            {active ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : null}
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {org.category} · {org.location}
                          </p>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setSelectedOrgId("OTHER")}
                      className={cn(
                        "cursor-pointer rounded-lg border border-dashed p-3 text-left text-sm transition-colors",
                        selectedOrgId === "OTHER"
                          ? "border-2 border-primary bg-primary/5"
                          : "border-border bg-background hover:border-primary/40",
                      )}
                    >
                      <span className="font-semibold text-primary">My society / employer is not listed</span>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Submit an unlinked request for them to claim when they join.
                      </p>
                    </button>
                  </div>
                </div>

                {selectedOrgId === "OTHER" ? (
                  <label className="block text-sm font-medium">
                    Unregistered Society / Employer Name
                    <input
                      className={inputCls}
                      value={customOrgName}
                      onChange={(e) => setCustomOrgName(e.target.value)}
                      placeholder="e.g., Green Valley Society"
                      required
                    />
                  </label>
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Work Category
                    <select className={inputCls} value={workCategory} onChange={(e) => setWorkCategory(e.target.value)}>
                      {WORKER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Designation
                    <input
                      className={inputCls}
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g., Night Gate Guard, Ward Assistant"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Employee / Badge ID (optional if unavailable)
                    <input
                      className={inputCls}
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      placeholder="e.g., GV-SEC-14"
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Shift Timing
                    <input
                      className={inputCls}
                      value={requestedShift}
                      onChange={(e) => setRequestedShift(e.target.value)}
                      placeholder="10:00 PM – 6:00 AM"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Contact Mobile Number
                    <input
                      className={inputCls}
                      value={contactMobile}
                      onChange={(e) => setContactMobile(e.target.value)}
                      placeholder="10-digit mobile number"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Contract Staffing Agency (optional)
                    <input
                      className={inputCls}
                      value={staffingAgencyName}
                      onChange={(e) => setStaffingAgencyName(e.target.value)}
                      placeholder="If deployed through an agency"
                    />
                  </label>
                </div>
              </div>
            ) : null}

            {pathway === "GIG_PLATFORM" ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-accent/50 bg-accent/10 p-3.5 text-xs text-foreground">
                  <strong>Prototype Evidence Verification:</strong> Aaharya does not connect to official Swiggy, Zomato, Blinkit, or Zepto APIs in this phase. Upload a redacted profile or recent shift screenshot to complete prototype verification.
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Work Category
                    <select className={inputCls} value={workCategory} onChange={(e) => setWorkCategory(e.target.value)}>
                      {WORKER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Delivery / Gig Platform
                    <select className={inputCls} value={platform} onChange={(e) => setPlatform(e.target.value as GigPlatformName)}>
                      {GIG_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Registered Platform Partner ID
                    <input
                      className={inputCls}
                      value={platformWorkerId}
                      onChange={(e) => setPlatformWorkerId(e.target.value)}
                      placeholder="e.g., SWG-884120"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Platform Registered Mobile Number
                    <input
                      className={inputCls}
                      value={registeredMobile}
                      onChange={(e) => setRegisteredMobile(e.target.value)}
                      placeholder="10-digit mobile linked to platform"
                      required
                    />
                  </label>
                </div>
              </div>
            ) : null}

            {pathway === "COMMUNITY" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  Work Category
                  <select className={inputCls} value={workCategory} onChange={(e) => setWorkCategory(e.target.value)}>
                    {WORKER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Approved Community Partner / Association
                  <select
                    className={inputCls}
                    value={selectedPartnerId}
                    onChange={(e) => setSelectedPartnerId(e.target.value)}
                    required
                  >
                    {approvedPartners.map((cp) => (
                      <option key={cp.id} value={cp.id}>
                        {cp.name} ({cp.operatingRegion})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}

            <label className="block text-sm font-medium">
              Work Details &amp; Supporting Context
              <textarea
                className={inputCls}
                rows={2}
                value={summaryNote}
                onChange={(e) => setSummaryNote(e.target.value)}
                placeholder="Describe your regular night-shift location, duties, or shift timings"
                required
              />
            </label>

            <label className="block text-sm font-medium">
              Supporting Evidence {pathway === "GIG_PLATFORM" ? "(Required: redacted profile or activity screenshot)" : "(Optional ID / letter)"}
              <div className="mt-1.5 flex items-center gap-3 rounded-lg border border-dashed border-border bg-background p-4">
                <FileUp className="h-5 w-5 text-accent" />
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="text-sm"
                />
              </div>
              {evidenceFile ? (
                <p className="mt-1.5 text-xs text-success">Attached: {evidenceFile.fileName}</p>
              ) : null}
            </label>

            <div className="flex justify-end">
              <button type="submit" disabled={loading} className={btnAmber}>
                {loading ? "Submitting…" : pathway === "EMPLOYER" ? "Send Join Request to Organisation" : "Submit ShiftProof Application"}
              </button>
            </div>
          </form>
        </Card>
      ) : null}

      {vStatus === "VERIFIED" || profile?.preferredMethod === "GIG_PLATFORM" ? (
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-primary">Linked Gig Platforms ({profile?.linkedPlatforms.length ?? 0})</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Associate multiple delivery platforms (Swiggy, Zomato, Blinkit, Zepto) with your Aaharya account.
          </p>
          {profile && profile.linkedPlatforms.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-3">
              {profile.linkedPlatforms.map((lp) => (
                <div key={lp.id} className="flex items-center gap-3 rounded-lg border border-border bg-background px-4 py-2.5 text-sm">
                  <span className="font-semibold text-primary">{lp.platform}</span>
                  <span className="font-mono text-xs text-muted-foreground">{lp.platformWorkerId}</span>
                  <Chip status={lp.status} />
                </div>
              ))}
            </div>
          ) : null}
          <form onSubmit={handleAddPlatform} className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-5 sm:grid-cols-4">
            <select
              className={inputCls}
              value={extraPlatform}
              onChange={(e) => setExtraPlatform(e.target.value as GigPlatformName)}
            >
              {GIG_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input
              className={inputCls}
              value={extraPlatformId}
              onChange={(e) => setExtraPlatformId(e.target.value)}
              placeholder="Platform Partner ID"
            />
            <input
              className={inputCls}
              value={extraPlatformMobile}
              onChange={(e) => setExtraPlatformMobile(e.target.value)}
              placeholder="Registered mobile"
            />
            <div className="flex items-end">
              <button type="submit" className={`${btnSecondary} w-full`}>
                <Plus className="h-4 w-4" /> Link Platform
              </button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}

function PartnerApprovalView() {
  const { session } = useWarmShift();
  if (!session) return null;

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">{session.role.replace(/_/g, " ")} Status</p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">{session.orgName}</h1>
        </div>
        <Chip status={session.approvalStatus} />
      </div>
      <div className="mt-6 space-y-4">
        <p className="text-sm text-muted-foreground">
          {session.approvalStatus === "APPROVED"
            ? "Your organisation/partner account is active and ready."
            : "Your account is currently awaiting review."}
        </p>
        <Link to={destinationFor(session)} className={btnAmber}>
          Open Dashboard <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Card>
  );
}
