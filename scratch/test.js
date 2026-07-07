const calculateHealth = (assetList, relevantComplaints) => {
      const openComps = relevantComplaints.filter(c => c.status === 'OPEN' || c.status === 'IN_PROGRESS');
      const criticalAssets = assetList.filter(a => a.status === 'CRITICAL');
      const poorRelAssets = assetList.filter(a => a.reliabilityScore < 60);

      if (openComps.length === 0 && criticalAssets.length === 0 && poorRelAssets.length === 0) {
        return 100;
      }

      let penalty = 0;

      openComps.forEach(c => {
        if (c.priority === 'CRITICAL') penalty += 7.5;
        else if (c.priority === 'HIGH') penalty += 3.5;
        else if (c.priority === 'MEDIUM') penalty += 1.5;
        else penalty += 0.5; // LOW

        if (c.cluster && c.cluster.impactSeverityScore) {
          penalty += (c.cluster.impactSeverityScore * 0.2);
        }
      });

      penalty += (criticalAssets.length * 2.0);
      penalty += (poorRelAssets.length * 1.0);

      let finalPenalty = penalty;
      if (penalty > 20) {
        finalPenalty = 20 + (penalty - 20) * 0.5;
      }

      let score = 100 - finalPenalty;
      return Math.max(0, Math.min(100, Math.round(score)));
};

const assets = [
  { status: 'HEALTHY', reliabilityScore: 90 },
  { status: 'HEALTHY', reliabilityScore: 95 }
];

console.log("0 complaints:", calculateHealth(assets, []));

console.log("1 medium complaint:", calculateHealth(assets, [
  { status: 'OPEN', priority: 'MEDIUM' }
]));

console.log("1 high complaint:", calculateHealth(assets, [
  { status: 'OPEN', priority: 'HIGH' }
]));

console.log("1 critical complaint (no ripple):", calculateHealth(assets, [
  { status: 'OPEN', priority: 'CRITICAL' }
]));

console.log("1 critical complaint (with ripple):", calculateHealth(assets, [
  { status: 'OPEN', priority: 'CRITICAL', cluster: { impactSeverityScore: 8 } }
]));

console.log("Multiple complaints:", calculateHealth(assets, [
  { status: 'OPEN', priority: 'MEDIUM' },
  { status: 'OPEN', priority: 'HIGH' },
  { status: 'IN_PROGRESS', priority: 'CRITICAL', cluster: { impactSeverityScore: 5 } }
]));
