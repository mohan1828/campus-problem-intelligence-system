import { PrismaClient } from '@prisma/client';

export interface HealthMethodology {
  baseScore: number;
  scopeAssetsCount: number;
  openComplaintsCount: number;
  resolvedComplaintsCount: number;
  severityPenalty: number;
  durationMultiplierAvg: number;
  recurrencePenalty: number;
  assetConditionPenalty: number;
  scopeScaleFactor: number;
  rawPenalty: number;
  dampenedPenalty: number;
  finalScore: number;
  formulaSummary: string;
}

const PRIORITY_WEIGHTS: Record<string, number> = {
  LOW: 2.5,
  MEDIUM: 5.5,
  HIGH: 10.0,
  CRITICAL: 18.0,
};

export function calculateHealthWithBreakdown(
  assetList: any[],
  relevantComplaints: any[]
): { score: number; status: 'HEALTHY' | 'WARNING' | 'CRITICAL'; methodology: HealthMethodology } {
  const uniqueOpenMap = new Map<string, any>();
  let resolvedCount = 0;

  for (const c of relevantComplaints) {
    if (!c) continue;
    if (c.status === 'RESOLVED') {
      resolvedCount++;
    } else if (c.status === 'OPEN' || c.status === 'IN_PROGRESS') {
      if (!uniqueOpenMap.has(c.id)) {
        uniqueOpenMap.set(c.id, c);
      }
    }
  }

  const openComps = Array.from(uniqueOpenMap.values());
  const scopeAssetsCount = assetList.length;
  // Normalize impact so a single minor issue on a 100+ asset campus doesn't tank campus-wide score,
  // while single-location or single-category scopes stay appropriately sensitive.
  const scopeScaleFactor = Number(
    (1 / Math.sqrt(Math.max(1, scopeAssetsCount / 8))).toFixed(3)
  );

  const now = Date.now();
  let severityPenalty = 0;
  let durationMultiplierSum = 0;
  const assetComplaintCounts = new Map<string, number>();

  for (const c of openComps) {
    const baseWeight = PRIORITY_WEIGHTS[c.priority] ?? PRIORITY_WEIGHTS.MEDIUM;
    const ageHours = c.createdAt ? Math.max(0, (now - new Date(c.createdAt).getTime()) / (1000 * 60 * 60)) : 0;
    const durationMult = ageHours > 72 ? 1.35 : ageHours > 24 ? 1.15 : 1.0;

    severityPenalty += baseWeight * durationMult;
    durationMultiplierSum += durationMult;

    if (c.assetId) {
      assetComplaintCounts.set(c.assetId, (assetComplaintCounts.get(c.assetId) || 0) + 1);
    }
  }

  // Recurrence penalty: only count repeat failures beyond the first active complaint
  let recurrencePenalty = 0;
  const assetsWithActiveComplaints = new Set(assetComplaintCounts.keys());
  for (const [assetId, count] of assetComplaintCounts.entries()) {
    const asset = assetList.find((a) => a.id === assetId);
    const historicalRepeats = asset && asset.failureCount > 1 ? Math.min(3, asset.failureCount - 1) : 0;
    const activeRepeats = Math.max(0, count - 1);
    recurrencePenalty += Math.min(3.0, (activeRepeats * 1.2) + (historicalRepeats * 0.4));
  }

  // Baseline asset condition penalty ONLY for assets without active complaints (prevents double counting)
  let assetConditionPenalty = 0;
  for (const a of assetList) {
    if (assetsWithActiveComplaints.has(a.id)) continue;
    if (typeof a.reliabilityScore === 'number' && a.reliabilityScore < 80) {
      assetConditionPenalty += ((80 - a.reliabilityScore) / 80) * 2.5;
    } else if (a.status === 'CRITICAL') {
      assetConditionPenalty += 4.0;
    } else if (a.status === 'WARNING') {
      assetConditionPenalty += 1.5;
    }
  }

  const scaledComplaintPenalty = (severityPenalty + recurrencePenalty) * scopeScaleFactor;
  const scaledAssetPenalty = assetConditionPenalty * scopeScaleFactor;
  const rawPenalty = scaledComplaintPenalty + scaledAssetPenalty;

  // Asymptotic dampening above 25 points so extreme spikes degrade smoothly
  const dampenedPenalty = rawPenalty > 25 ? 25 + (rawPenalty - 25) * 0.45 : rawPenalty;
  const score = Math.max(0, Math.min(100, Math.round(100 - dampenedPenalty)));

  let status: 'HEALTHY' | 'WARNING' | 'CRITICAL' = 'HEALTHY';
  if (score < 75 || openComps.some((c) => c.priority === 'CRITICAL')) {
    status = 'CRITICAL';
  } else if (score < 92 || openComps.length > 0 || assetList.some((a) => a.status !== 'HEALTHY')) {
    status = 'WARNING';
  }

  return {
    score,
    status,
    methodology: {
      baseScore: 100,
      scopeAssetsCount,
      openComplaintsCount: openComps.length,
      resolvedComplaintsCount: resolvedCount,
      severityPenalty: Number(severityPenalty.toFixed(2)),
      durationMultiplierAvg: openComps.length > 0 ? Number((durationMultiplierSum / openComps.length).toFixed(2)) : 1,
      recurrencePenalty: Number(recurrencePenalty.toFixed(2)),
      assetConditionPenalty: Number(assetConditionPenalty.toFixed(2)),
      scopeScaleFactor,
      rawPenalty: Number(rawPenalty.toFixed(2)),
      dampenedPenalty: Number(dampenedPenalty.toFixed(2)),
      finalScore: score,
      formulaSummary:
        'Score = 100 - Dampened((ActiveComplaintSeverity * UnresolvedAgeFactor + Recurrence + IdleAssetDegradation) * ScopeScaleFactor). Resolved complaints are excluded from active penalties.',
    },
  };
}

const LOCATION_STUDENT_WEIGHT: Record<string, number> = {
  BLOCK: 120,
  LAB: 60,
  SERVER_ROOM: 180,
  ROOM: 45,
  GATE: 80,
};

export async function analyzeAssetDependencyImpact(
  prisma: PrismaClient,
  startAssetId: string,
  priority: string,
  category: string
) {
  // Walk upstream to find true root cause asset (cycle-safe)
  let currentAssetId = startAssetId;
  let rootAssetId = startAssetId;
  let upstreamDepth = 0;
  const visitedUp = new Set<string>();

  while (currentAssetId && !visitedUp.has(currentAssetId)) {
    visitedUp.add(currentAssetId);
    const asset = await prisma.asset.findUnique({
      where: { id: currentAssetId },
      include: { dependentOn: true },
    });
    if (asset && asset.dependentOn.length > 0) {
      const nextId = asset.dependentOn[0].dependentOnId;
      if (visitedUp.has(nextId)) break;
      currentAssetId = nextId;
      rootAssetId = currentAssetId;
      upstreamDepth++;
    } else {
      break;
    }
  }

  // Walk downstream from rootAssetId to map all potentially impacted assets & locations
  const visitedDown = new Set<string>();
  const downstreamAssets: any[] = [];
  const queue: string[] = [rootAssetId];

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visitedDown.has(id)) continue;
    visitedDown.add(id);

    const nodeAsset = await prisma.asset.findUnique({
      where: { id },
      include: { location: true, dependencies: true },
    });
    if (!nodeAsset) continue;
    downstreamAssets.push(nodeAsset);

    for (const dep of nodeAsset.dependencies) {
      if (!visitedDown.has(dep.assetId)) {
        queue.push(dep.assetId);
      }
    }
  }

  const uniqueLocations = new Map<string, { id: string; name: string; type: string }>();
  const uniqueServices = new Set<string>();

  for (const a of downstreamAssets) {
    if (a.location) {
      uniqueLocations.set(a.location.id, { id: a.location.id, name: a.location.name, type: a.location.type });
    }
    if (a.type) uniqueServices.add(a.type);
  }

  const affectedLocationsCount = Math.max(1, uniqueLocations.size);
  const affectedServicesCount = Math.max(1, uniqueServices.size);

  let affectedStudentsCount = 0;
  for (const loc of uniqueLocations.values()) {
    affectedStudentsCount += LOCATION_STUDENT_WEIGHT[loc.type] ?? 50;
  }
  const priorityScale = priority === 'CRITICAL' ? 1.0 : priority === 'HIGH' ? 0.8 : priority === 'MEDIUM' ? 0.5 : 0.25;
  affectedStudentsCount = Math.max(15, Math.round(affectedStudentsCount * priorityScale));

  let impactSeverityScore =
    priority === 'CRITICAL' ? 8.5 : priority === 'HIGH' ? 7.0 : priority === 'MEDIUM' ? 4.8 : 2.8;
  if (affectedLocationsCount > 1) {
    impactSeverityScore = Math.min(10, Number((impactSeverityScore + (affectedLocationsCount - 1) * 0.45).toFixed(1)));
  }

  const estimatedDisruptionLevel =
    impactSeverityScore >= 8.5 ? 'CRITICAL' : impactSeverityScore >= 6.8 ? 'HIGH' : impactSeverityScore >= 4.5 ? 'MEDIUM' : 'LOW';

  const rootAsset = downstreamAssets.find((a) => a.id === rootAssetId) || downstreamAssets[0];
  const existingFailureFactor = rootAsset ? Math.min(10, (rootAsset.failureCount || 0) * 2) : 0;
  const depthFactor = Math.min(18, upstreamDepth * 7);
  const crossLocationFactor = Math.min(12, Math.max(0, affectedLocationsCount - 1) * 4);
  const confidence = Math.min(97, Math.round(58 + depthFactor + crossLocationFactor + existingFailureFactor));

  return {
    rootAssetId,
    rootAsset,
    upstreamDepth,
    downstreamAssets,
    affectedLocations: Array.from(uniqueLocations.values()),
    affectedServices: Array.from(uniqueServices),
    affectedStudentsCount,
    affectedLocationsCount,
    affectedServicesCount,
    impactSeverityScore,
    estimatedDisruptionLevel,
    confidence,
    category,
  };
}

export function discoverHiddenProblems(assets: any[], complaints: any[], locations: any[]) {
  const findings: Array<{
    id: string;
    type: 'RECURRING_PATTERN' | 'DEGRADATION_HOTSPOT' | 'CROSS_LOCATION_CORRELATION';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    title: string;
    observedEvidence: string;
    aiInference: string;
    confidence: number;
    affectedLocations: string[];
    category: string;
  }> = [];

  // 1. Recurring category across multiple locations
  const byCatLocations = new Map<string, { count: number; openCount: number; locs: Set<string> }>();
  for (const c of complaints) {
    const locName = c.asset?.location?.name || c.location?.name;
    const entry = byCatLocations.get(c.category) || { count: 0, openCount: 0, locs: new Set<string>() };
    entry.count++;
    if (c.status !== 'RESOLVED') entry.openCount++;
    if (locName) entry.locs.add(locName);
    byCatLocations.set(c.category, entry);
  }

  for (const [category, info] of byCatLocations.entries()) {
    if (info.locs.size >= 2 || info.count >= 3) {
      findings.push({
        id: `hidden-cat-${category}`,
        type: info.locs.size >= 2 ? 'CROSS_LOCATION_CORRELATION' : 'RECURRING_PATTERN',
        severity: info.openCount >= 2 ? 'HIGH' : 'MEDIUM',
        title: `Recurring ${category.replace('_', ' ')} Incidents Across Campus`,
        observedEvidence: `${info.count} total complaint(s) (${info.openCount} active) reported across ${info.locs.size || 1} location(s).`,
        aiInference: `Shared upstream ${category.toLowerCase().replace('_', ' ')} distribution or preventive maintenance gap likely causing repeat failures.`,
        confidence: Math.min(94, 55 + info.count * 8 + info.locs.size * 7),
        affectedLocations: Array.from(info.locs),
        category,
      });
    }
  }

  // 2. Asset degradation hotspots (high failure count or low reliability without being replaced)
  const degradedAssets = assets
    .filter((a) => a.failureCount >= 3 || a.reliabilityScore < 75 || a.replacementRecommendation)
    .sort((a, b) => a.reliabilityScore - b.reliabilityScore)
    .slice(0, 5);

  for (const a of degradedAssets) {
    const loc = locations.find((l) => l.id === a.locationId);
    const relatedOpen = complaints.filter((c) => c.assetId === a.id && c.status !== 'RESOLVED').length;
    findings.push({
      id: `hidden-asset-${a.id}`,
      type: 'DEGRADATION_HOTSPOT',
      severity: a.reliabilityScore < 65 || a.failureCount >= 5 ? 'CRITICAL' : 'MEDIUM',
      title: `Degradation Risk: ${a.name}`,
      observedEvidence: `Observed ${a.failureCount} historical failure(s), reliability score ${a.reliabilityScore}%, ${relatedOpen} active ticket(s).`,
      aiInference: `Elevated probability of imminent hardware fault at ${loc?.name || 'assigned building'}. Preventive inspection recommended.`,
      confidence: Math.min(95, 50 + a.failureCount * 7 + (100 - a.reliabilityScore) * 0.4),
      affectedLocations: loc ? [loc.name] : [],
      category: a.type,
    });
  }

  return findings;
}
