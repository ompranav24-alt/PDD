import { useMemo, useState } from "react";
import { Activity, AlertTriangle, Dna, FlaskConical, Sliders, X } from "lucide-react";
import {
  runPathwayEngine,
  type MultiOmicsInput,
  type PathwayId,
  type PathwayNode,
} from "@/lib/pathwayEngine";

const PATHWAY_BADGE_COLORS: Record<string, string> = {
  Optimal: "bg-[#4DB6AC]/20 text-[#4DB6AC] border-[#4DB6AC]/40",
  Borderline: "bg-[#FFB74D]/20 text-[#FFB74D] border-[#FFB74D]/40",
  Dysregulated: "bg-[#F48FB1]/20 text-[#F48FB1] border-[#F48FB1]/40",
};

export function MetabolicPathwayExplorer({
  baseInput,
  usingSampleData = false,
}: {
  baseInput: MultiOmicsInput;
  usingSampleData?: boolean;
}) {
  const [selectedPathway, setSelectedPathway] = useState<PathwayId | "all">("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string>("cyp17a1");
  const [simEnabled, setSimEnabled] = useState(false);
  const [homaDeltaPct, setHomaDeltaPct] = useState(-25);
  const [insulinDeltaPct, setInsulinDeltaPct] = useState(-25);
  const [lhFshDeltaPct, setLhFshDeltaPct] = useState(-15);

  const baselineResult = useMemo(() => runPathwayEngine(baseInput), [baseInput]);

  const simulatedInput: MultiOmicsInput = useMemo(() => {
    if (!simEnabled) return baseInput;
    const baseHoma = baseInput.homaIr ?? (baseInput.fastingInsulin * baseInput.fastingGlucose) / 450;
    const simInsulin = Number(Math.max(2.5, baseInput.fastingInsulin * (1 + insulinDeltaPct / 100)).toFixed(1));
    const simHoma = Number(Math.max(0.6, baseHoma * (1 + homaDeltaPct / 100)).toFixed(2));
    const simLh = Number(Math.max(2.0, baseInput.lh * (1 + lhFshDeltaPct / 100)).toFixed(1));
    const shbgBoost = Math.max(0, -homaDeltaPct) * 0.28 + Math.max(0, -insulinDeltaPct) * 0.18;
    const simShbg = Number(Math.min(85, (baseInput.shbg ?? baselineResult.derived_metrics.shbg) + shbgBoost).toFixed(1));
    const simFreeT = Number(Math.max(18, baseInput.freeTestosterone * (1 + (insulinDeltaPct * 0.35 + lhFshDeltaPct * 0.3) / 100)).toFixed(1));
    return {
      ...baseInput,
      fastingInsulin: simInsulin,
      homaIr: simHoma,
      lh: simLh,
      shbg: simShbg,
      freeTestosterone: simFreeT,
    };
  }, [baseInput, simEnabled, homaDeltaPct, insulinDeltaPct, lhFshDeltaPct, baselineResult.derived_metrics.shbg]);

  const result = useMemo(() => runPathwayEngine(simulatedInput), [simulatedInput]);

  const visibleNodes = useMemo(
    () =>
      selectedPathway === "all"
        ? result.nodes
        : result.nodes.filter((n) => n.pathway === selectedPathway),
    [result.nodes, selectedPathway]
  );

  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const visibleEdges = useMemo(
    () =>
      result.edges.filter(
        (e) =>
          (selectedPathway === "all" || e.pathway === selectedPathway) &&
          visibleNodeIds.has(e.from) &&
          visibleNodeIds.has(e.to)
      ),
    [result.edges, selectedPathway, visibleNodeIds]
  );

  const activeNode: PathwayNode | null =
    result.nodes.find((n) => n.id === selectedNodeId) || visibleNodes[0] || null;

  const nodeById = useMemo(() => {
    const map = new Map<string, PathwayNode>();
    result.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [result.nodes]);

  const shbgDelta = Number((result.derived_metrics.shbg - baselineResult.derived_metrics.shbg).toFixed(1));
  const faiDelta = Number((result.derived_metrics.fai - baselineResult.derived_metrics.fai).toFixed(2));

  return (
    <div className="space-y-6">
      {/* Header & Genomic Overlay Banner */}
      <div className="rounded-2xl border border-[#362146] bg-[#23142E]/90 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#F48FB1]" />
            <h2 className="font-display text-2xl font-medium text-foreground">
              Metabolic &amp; Steroidogenic Pathway Analysis
            </h2>
            {usingSampleData && (
              <span className="rounded-pill bg-[#FFB74D]/20 text-[#FFB74D] border border-[#FFB74D]/40 px-2.5 py-0.5 text-[10px] font-semibold">
                Sample Multi-Omics
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            KEGG/Reactome-inspired mapping across Insulin/PI3K-AKT, Ovarian Theca–Granulosa, Hepatic SHBG/Lipids, and Adrenal HPA-Axis.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Dna className="h-4 w-4 text-[#FFB74D]" />
          {result.has_genomic_data ? (
            <span className="text-[#4DB6AC] font-medium">SNP Overlay Active (.vcf / markers)</span>
          ) : (
            <span className="text-[#FFB74D]">Genomic data not provided — upload .vcf to unlock SNP overlays</span>
          )}
        </div>
      </div>

      {/* 1. Pathway Perturbation Scorecards (Top Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {result.pathway_scores.map((pw) => {
          const isSelected = selectedPathway === pw.id;
          const barColor =
            pw.status === "Optimal" ? "#4DB6AC" : pw.status === "Borderline" ? "#FFB74D" : "#F48FB1";
          return (
            <button
              key={pw.id}
              type="button"
              onClick={() => setSelectedPathway(isSelected ? "all" : pw.id)}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer bg-[#23142E]/90 ${
                isSelected ? "border-[#F48FB1] shadow-glow" : "border-[#362146] hover:border-[#F48FB1]/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">{pw.shortName}</span>
                <span className={`rounded-pill border px-2 py-0.5 text-[10px] font-semibold ${PATHWAY_BADGE_COLORS[pw.status]}`}>
                  {pw.status}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-display text-3xl font-semibold" style={{ color: barColor }}>
                  {pw.score}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Dysregulation
                </span>
              </div>
              <div className="mt-2 h-2 w-full rounded-pill bg-[#120918] overflow-hidden">
                <div
                  className="h-full rounded-pill transition-all duration-300"
                  style={{ width: `${pw.score}%`, backgroundColor: barColor }}
                />
              </div>
              <p className="mt-2.5 text-[11px] text-muted-foreground line-clamp-2">{pw.summary}</p>
            </button>
          );
        })}
      </div>

      {/* 2. Interactive What-If Simulation Toggle */}
      <section className="rounded-2xl border border-[#362146] bg-[#23142E]/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#F48FB1]" />
            <h3 className="font-display text-lg font-medium">What-If Metabolic Simulation</h3>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={simEnabled}
              onChange={(e) => setSimEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#F48FB1]"
            />
            Enable What-If Simulation
          </label>
        </div>

        {simEnabled && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <label className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3 block">
                <div className="flex justify-between mb-1">
                  <span>Adjust HOMA-IR</span>
                  <span className="font-semibold text-[#F48FB1]">{homaDeltaPct > 0 ? `+${homaDeltaPct}%` : `${homaDeltaPct}%`}</span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="20"
                  step="5"
                  value={homaDeltaPct}
                  onChange={(e) => setHomaDeltaPct(Number(e.target.value))}
                  className="w-full accent-[#F48FB1]"
                />
              </label>

              <label className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3 block">
                <div className="flex justify-between mb-1">
                  <span>Adjust Fasting Insulin</span>
                  <span className="font-semibold text-[#F48FB1]">{insulinDeltaPct > 0 ? `+${insulinDeltaPct}%` : `${insulinDeltaPct}%`}</span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="20"
                  step="5"
                  value={insulinDeltaPct}
                  onChange={(e) => setInsulinDeltaPct(Number(e.target.value))}
                  className="w-full accent-[#F48FB1]"
                />
              </label>

              <label className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3 block">
                <div className="flex justify-between mb-1">
                  <span>Adjust LH:FSH Drive</span>
                  <span className="font-semibold text-[#F48FB1]">{lhFshDeltaPct > 0 ? `+${lhFshDeltaPct}%` : `${lhFshDeltaPct}%`}</span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="20"
                  step="5"
                  value={lhFshDeltaPct}
                  onChange={(e) => setLhFshDeltaPct(Number(e.target.value))}
                  className="w-full accent-[#F48FB1]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3">
                <p className="text-muted-foreground">Projected SHBG Recovery</p>
                <p className="font-display text-xl font-semibold text-[#4DB6AC] mt-0.5">
                  {result.derived_metrics.shbg} nmol/L{" "}
                  <span className="text-xs">({shbgDelta >= 0 ? `+${shbgDelta}` : shbgDelta})</span>
                </p>
              </div>
              <div className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3">
                <p className="text-muted-foreground">Projected Free Androgen Index (FAI)</p>
                <p className="font-display text-xl font-semibold text-[#F48FB1] mt-0.5">
                  {result.derived_metrics.fai}%{" "}
                  <span className="text-xs">({faiDelta >= 0 ? `+${faiDelta}` : faiDelta}%)</span>
                </p>
              </div>
              <div className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3">
                <p className="text-muted-foreground">Simulated HOMA-IR</p>
                <p className="font-display text-xl font-semibold text-[#FFB74D] mt-0.5">
                  {result.derived_metrics.homaIr}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Interactive Node-Edge Pathway Diagram + Side Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl border border-[#362146] bg-[#1A0E22] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "All Pathways"],
                  ["insulin_pi3k_akt", "Insulin / PI3K-AKT"],
                  ["ovarian_steroidogenesis", "Ovarian Steroidogenesis"],
                  ["hepatic_shbg_lipids", "Hepatic SHBG"],
                  ["adrenal_hpa_axis", "Adrenal HPA-Axis"],
                ] as [PathwayId | "all", string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedPathway(id)}
                  className={`rounded-pill px-3 py-1 text-[11px] font-semibold border cursor-pointer ${
                    selectedPathway === id
                      ? "bg-[#F48FB1] text-[#120918] border-[#F48FB1]"
                      : "bg-[#23142E] text-muted-foreground border-[#362146] hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#F48FB1]" /> Elevated</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#FFB74D]" /> Bottleneck / Variant</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#4DB6AC]" /> Homeostatic</span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 740 440"
              className="w-full min-w-[600px] h-auto rounded-xl bg-[#120918] border border-[#362146]"
              role="img"
              aria-label="Interactive Metabolic and Steroidogenic Pathway Graph"
            >
              <defs>
                <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F48FB1" />
                </marker>
                <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#5b3e73" />
                </marker>
              </defs>

              {/* Cluster Labels */}
              <text x="20" y="25" fill="#9e87b3" fontSize="11" fontWeight="600">1. INSULIN &amp; PI3K/AKT</text>
              <text x="395" y="25" fill="#9e87b3" fontSize="11" fontWeight="600">2. OVARIAN STEROIDOGENESIS</text>
              <text x="20" y="255" fill="#9e87b3" fontSize="11" fontWeight="600">3. HEPATIC SHBG &amp; LIPIDS</text>
              <text x="395" y="255" fill="#9e87b3" fontSize="11" fontWeight="600">4. ADRENAL HPA-AXIS</text>

              {/* Edges */}
              {visibleEdges.map((edge) => {
                const src = nodeById.get(edge.from);
                const dst = nodeById.get(edge.to);
                if (!src || !dst) return null;
                return (
                  <line
                    key={edge.id}
                    x1={src.x + 62}
                    y1={src.y + 22}
                    x2={dst.x + 62}
                    y2={dst.y + 22}
                    stroke={edge.activePerturbation ? "#F48FB1" : "#5b3e73"}
                    strokeWidth={edge.activePerturbation ? 2.4 : 1.5}
                    strokeDasharray={edge.relation === "inhibits" ? "5 4" : undefined}
                    markerEnd={edge.activePerturbation ? "url(#arrow-active)" : "url(#arrow-muted)"}
                    opacity={edge.activePerturbation ? 0.9 : 0.55}
                  />
                );
              })}

              {/* Nodes */}
              {visibleNodes.map((node) => {
                const selected = activeNode?.id === node.id;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    style={{ cursor: "pointer" }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.label}: ${node.measuredValue}`}
                  >
                    <rect
                      width="124"
                      height="44"
                      rx="10"
                      fill="#23142E"
                      stroke={selected ? "#ffffff" : node.color}
                      strokeWidth={selected ? 2.5 : 1.8}
                    />
                    <circle cx="12" cy="22" r="4.5" fill={node.color} />
                    <text x="22" y="19" fill="#f7eef9" fontSize="10.5" fontWeight="600">
                      {node.label.length > 17 ? `${node.label.slice(0, 16)}…` : node.label}
                    </text>
                    <text x="22" y="34" fill="#b9a5ca" fontSize="9">
                      {node.kind.toUpperCase()}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Node Detail Side-Drawer */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#362146] bg-[#23142E]/95 p-5 space-y-4">
          {activeNode ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[#362146] pb-3">
                <div>
                  <span
                    className="inline-block rounded-pill px-2.5 py-0.5 text-[10px] font-semibold uppercase"
                    style={{ backgroundColor: `${activeNode.color}25`, color: activeNode.color }}
                  >
                    {activeNode.kind} · {activeNode.state}
                  </span>
                  <h3 className="font-display text-xl font-medium mt-1">{activeNode.label}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId("")}
                  className="text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                  aria-label="Close node details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3">
                  <p className="text-muted-foreground">Measured Value vs. Reference Range</p>
                  <p className="font-semibold text-sm text-foreground mt-0.5">{activeNode.measuredValue}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Reference: {activeNode.referenceRange}</p>
                </div>

                <div className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3">
                  <p className="text-muted-foreground flex items-center gap-1.5">
                    <Dna className="h-3.5 w-3.5 text-[#FFB74D]" /> SNP Genotype Impact
                  </p>
                  <p className="text-foreground mt-1 leading-relaxed">{activeNode.snpImpact}</p>
                </div>

                <div className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3">
                  <p className="text-muted-foreground flex items-center gap-1.5">
                    <FlaskConical className="h-3.5 w-3.5 text-[#F48FB1]" /> Mechanistic Explanation
                  </p>
                  <p className="text-foreground/90 mt-1 leading-relaxed">{activeNode.explanation}</p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Click any node in the pathway diagram to inspect measured values, SNP overlay, and clinical mechanism.</p>
          )}
        </aside>
      </div>

      {/* 4. Bottlenecks & Clinical Narrative */}
      <div className="rounded-2xl border border-[#362146] bg-[#23142E]/90 p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display text-lg font-medium">Detected Pathway Bottlenecks &amp; Narrative</h3>
          <span className="rounded-pill bg-[#1A0E22] border border-[#362146] px-3 py-1 text-[11px] font-semibold text-[#F48FB1]">
            Pattern: {result.derived_metrics.adrenalVsOvarianDominance}
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{result.clinical_narrative}</p>
        {result.bottlenecks.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {result.bottlenecks.map((bn) => (
              <div key={bn.id} className="rounded-xl bg-[#1A0E22] border border-[#362146] p-3.5 flex items-start gap-2.5 text-xs">
                <AlertTriangle className="h-4 w-4 text-[#FFB74D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground">{bn.title} <span className="text-[10px] text-[#FFB74D]">({bn.severity})</span></p>
                  <p className="text-muted-foreground mt-0.5">{bn.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
