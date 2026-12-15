import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, Search, ShieldAlert, ThumbsUp, Flag, ExternalLink, Users, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useCompanion } from "@/store/CompanionContext";
import {
  COMMUNITY_SPACES,
  GOAL_OPTIONS,
  LEARNING_LIBRARY,
  MYTH_CHECKS,
  REPUTABLE_RESOURCES,
  URGENT_SUPPORT_BY_REGION,
  type UserGoalId,
} from "@/lib/companionData";

export const Route = createFileRoute("/learn")({
  head: () => ({ meta: [{ title: "Learn — PCOSense / PMOS" }] }),
  component: LearnPage,
});

function LearnPage() {
  const { state, updateState } = useCompanion();
  const [query, setQuery] = useState("");
  const [goalFilter, setGoalFilter] = useState<UserGoalId | "all">("all");
  const [activeTab, setActiveTab] = useState<"library" | "myths" | "community" | "urgent">("library");
  const [selectedRegion, setSelectedRegion] = useState(state.region || "United States / Global");

  const filteredArticles = LEARNING_LIBRARY.filter((a) => {
    const matchesGoal = goalFilter === "all" || a.goals.includes(goalFilter);
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.topic.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q);
    return matchesGoal && matchesQuery;
  });

  const giveFeedback = (id: string, kind: "helpful" | "needs_review") => {
    updateState((prev) => ({
      ...prev,
      articleFeedback: { ...prev.articleFeedback, [id]: kind },
    }));
    toast.success(kind === "helpful" ? "Thanks for the helpfulness feedback!" : "Flagged for clinical review team.");
  };

  const regionHelp = URGENT_SUPPORT_BY_REGION[selectedRegion] || URGENT_SUPPORT_BY_REGION["United States / Global"];

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 space-y-8">
      <div className="border-b border-border/30 pb-5 space-y-2">
        <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Evidence-Informed Education &amp; Support</p>
        <h1 className="font-display text-4xl font-medium">Learn (PCOS &amp; PMOS)</h1>
        <p className="text-sm text-muted-foreground max-w-3xl">
          Reviewed educational resources covering PCOS and the 2026 alias <strong>PMOS (polyendocrine metabolic ovarian syndrome)</strong>. Educational content supports clinical conversations—never self-diagnosis or personalized medication advice.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "library", label: "Learning Library" },
          { id: "myths", label: "Myth Checks & Evidence Sources" },
          { id: "community", label: "Peer Community & Organizations" },
          { id: "urgent", label: "Urgent Symptoms & Crisis Help" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as typeof activeTab)}
            className={`rounded-pill px-4 py-2 text-xs font-semibold border cursor-pointer ${activeTab === t.id ? "bg-primary text-primary-foreground border-primary" : "bg-glass border-glass-border text-muted-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "library" && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 flex items-center gap-2 rounded-pill bg-glass border border-glass-border px-4 py-2.5">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search PCOS, PMOS, ultrasound, fertility, sleep, adolescent..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
            <select
              value={goalFilter}
              onChange={(e) => setGoalFilter(e.target.value as UserGoalId | "all")}
              className="rounded-pill bg-glass border border-glass-border px-4 py-2.5 text-xs"
            >
              <option value="all">All user goals</option>
              {GOAL_OPTIONS.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredArticles.map((art) => (
              <article key={art.id} className="glass shadow-card rounded-2xl p-6 border border-glass-border flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary/15 text-primary px-2.5 py-0.5 rounded-pill">
                      {art.topic}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{art.readingLevel}</span>
                  </div>
                  <h2 className="font-display text-xl font-medium">{art.title}</h2>
                  <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
                    {state.accessibility.plainLanguage ? art.plainSummary : art.summary}
                  </p>
                </div>

                <div className="border-t border-border/20 pt-3 space-y-2 text-[11px] text-muted-foreground">
                  <p><strong>Author:</strong> {art.author}</p>
                  <p><strong>Clinical &amp; Lived-Experience Review:</strong> {art.reviewer}</p>
                  <p><strong>Evidence Date:</strong> {art.evidenceDate} · <strong>Next Review:</strong> {art.nextReviewDate}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => giveFeedback(art.id, "helpful")}
                        className={`rounded-pill px-3 py-1 border text-[11px] cursor-pointer ${state.articleFeedback[art.id] === "helpful" ? "bg-mint/20 border-mint text-mint" : "border-glass-border hover:bg-glass"}`}
                      >
                        <ThumbsUp className="inline h-3 w-3 mr-1" /> Helpful
                      </button>
                      <button
                        type="button"
                        onClick={() => giveFeedback(art.id, "needs_review")}
                        className={`rounded-pill px-3 py-1 border text-[11px] cursor-pointer ${state.articleFeedback[art.id] === "needs_review" ? "bg-amber/20 border-amber text-amber" : "border-glass-border hover:bg-glass"}`}
                      >
                        <Flag className="inline h-3 w-3 mr-1" /> Report Correction
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === "myths" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MYTH_CHECKS.map((m) => (
              <div key={m.myth} className="glass shadow-card rounded-2xl p-5 border border-glass-border space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-coral">Myth</p>
                <p className="font-medium text-sm">{m.myth}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-mint pt-1">Evidence Fact</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{m.fact}</p>
                <p className="text-[10px] text-muted-foreground pt-1">Source: {m.source}</p>
              </div>
            ))}
          </div>

          <section className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-3">
            <h2 className="font-display text-2xl font-medium">Evidence Base &amp; Guideline Sources</h2>
            {REPUTABLE_RESOURCES.map((res) => (
              <a key={res.url} href={res.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-glass/40 border border-glass-border p-4 hover:bg-glass/70 transition">
                <div>
                  <p className="text-sm font-semibold text-primary">{res.name}</p>
                  <p className="text-xs text-muted-foreground">{res.desc}</p>
                </div>
                <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
              </a>
            ))}
          </section>
        </div>
      )}

      {activeTab === "community" && (
        <div className="space-y-6">
          <div className="rounded-xl bg-primary/10 border border-primary/25 p-4 text-xs">
            <p className="font-semibold text-primary">Peer Community Safety &amp; Governance</p>
            <p className="text-muted-foreground mt-1">
              Peer posts are clearly separated from clinician-reviewed articles and labeled as individual experiences—not medical advice. Participation is optional with zero pressure to disclose diagnosis or fertility goals.
            </p>
          </div>

          {!state.privacy.consents.communitySharing ? (
            <div className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-3">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <h2 className="font-display text-xl font-medium">Opt-In to View Optional Peer Community Spaces</h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Community features require explicit opt-in consent (no prechecked boxes). You can disable this anytime in Settings &amp; Privacy.
              </p>
              <button
                type="button"
                onClick={() => updateState((prev) => ({ ...prev, privacy: { ...prev.privacy, consents: { ...prev.privacy.consents, communitySharing: true } } }))}
                className="rounded-pill px-5 py-2 text-xs font-semibold text-primary-foreground cursor-pointer"
                style={{ background: "var(--gradient-rose-gold)" }}
              >
                <CheckCircle className="inline h-3.5 w-3.5 mr-1" /> Opt In to Community Spaces
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {COMMUNITY_SPACES.map((space) => (
                <div key={space.id} className="glass shadow-card rounded-2xl p-6 border border-glass-border space-y-4">
                  <div>
                    <h3 className="font-display text-xl font-medium">{space.name}</h3>
                    <p className="text-xs text-muted-foreground">{space.topic} · Conduct rules: {space.guidelines}</p>
                  </div>
                  <div className="space-y-3">
                    {space.samplePosts
                      .filter((p) => !state.blockedAuthors.includes(p.author) && !state.reportedPostIds.includes(p.id))
                      .map((p) => (
                        <div key={p.id} className="rounded-xl bg-glass/40 border border-glass-border p-4 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold">{p.author}</span>
                            <span className="rounded-pill bg-secondary px-2.5 py-0.5 text-[10px]">{p.roleLabel}</span>
                          </div>
                          <p className="text-xs text-foreground/90">{p.text}</p>
                          <div className="flex gap-3 text-[11px] text-muted-foreground pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                updateState((prev) => ({ ...prev, reportedPostIds: [...prev.reportedPostIds, p.id] }));
                                toast.success("Post reported to moderation queue and hidden.");
                              }}
                              className="hover:text-amber cursor-pointer"
                            >
                              Report Misinformation
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateState((prev) => ({ ...prev, blockedAuthors: [...prev.blockedAuthors, p.author] }));
                                toast.success(`Blocked ${p.author}`);
                              }}
                              className="hover:text-destructive cursor-pointer"
                            >
                              Block User
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "urgent" && (
        <section className="glass shadow-card rounded-2xl p-6 border border-destructive/30 space-y-4">
          <div className="flex items-center gap-2 text-destructive">
            <ShieldAlert className="h-6 w-6" />
            <h2 className="font-display text-2xl font-medium">Urgent Symptoms &amp; Crisis Support</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            PCOSense does <strong>not</strong> monitor emergencies or replace urgent medical evaluation. Select your region for local emergency and crisis contacts:
          </p>
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="rounded-xl border border-glass-border bg-glass px-4 py-2 text-sm"
          >
            {Object.keys(URGENT_SUPPORT_BY_REGION).map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <div className="rounded-xl bg-glass/40 border border-glass-border p-4 space-y-2 text-sm">
            <p><strong>Emergency Care:</strong> {regionHelp.emergency}</p>
            <p><strong>Mental Health / Crisis Support:</strong> {regionHelp.crisisLine}</p>
            <p className="text-xs text-muted-foreground">{regionHelp.guidance}</p>
          </div>
        </section>
      )}
    </main>
  );
}
