const fs = require('fs');

let assetIdCounter = 1;
const genAssetId = () => {
  const numStr = String(assetIdCounter++).padStart(12, '0');
  return `"c30000000000${numStr}"`;
};

let depIdCounter = 1;
const genDepId = () => {
  const numStr = String(depIdCounter++).padStart(12, '0');
  return `"d40000000000${numStr}"`;
};

const locations = {
  lCseLab: [
    { n: 'WiFi Access Point', t: 'NETWORK' },
    { n: 'Network Switch', t: 'NETWORK' },
    { n: 'Computer Systems', t: 'LABORATORY' },
    { n: 'Projector', t: 'AUDIO_VISUAL' },
    { n: 'Printer', t: 'NETWORK' },
    { n: 'UPS', t: 'ELECTRICAL' }
  ],
  lEceLab: [
    { n: 'WiFi Access Point', t: 'NETWORK' },
    { n: 'Network Switch', t: 'NETWORK' },
    { n: 'Router', t: 'NETWORK' },
    { n: 'UPS', t: 'ELECTRICAL' },
    { n: 'Distribution Board', t: 'ELECTRICAL' },
    { n: 'Projector', t: 'AUDIO_VISUAL' },
    { n: 'Lab Equipment', t: 'LABORATORY' }
  ],
  lMechLab: [
    { n: 'WiFi Access Point', t: 'NETWORK' },
    { n: 'Switch', t: 'NETWORK' },
    { n: 'Distribution Board', t: 'ELECTRICAL' },
    { n: 'Lab Equipment', t: 'LABORATORY' },
    { n: 'Projector', t: 'AUDIO_VISUAL' }
  ],
  lAcadA: [
    { n: 'Biometric Device', t: 'SECURITY' },
    { n: 'CCTV Camera', t: 'SECURITY' },
    { n: 'WiFi AP', t: 'NETWORK' },
    { n: 'Router', t: 'NETWORK' },
    { n: 'Distribution Board', t: 'ELECTRICAL' },
    { n: 'Water Purifier', t: 'WATER_SUPPLY' },
    { n: 'Water Cooler', t: 'WATER_SUPPLY' }
  ],
  lAcadB: [
    { n: 'Biometric Device', t: 'SECURITY' },
    { n: 'CCTV Camera', t: 'SECURITY' },
    { n: 'WiFi AP', t: 'NETWORK' },
    { n: 'Router', t: 'NETWORK' },
    { n: 'Distribution Board', t: 'ELECTRICAL' },
    { n: 'Water Purifier', t: 'WATER_SUPPLY' },
    { n: 'Water Cooler', t: 'WATER_SUPPLY' }
  ],
  lAcadC: [
    { n: 'Biometric Device', t: 'SECURITY' },
    { n: 'CCTV Camera', t: 'SECURITY' },
    { n: 'WiFi AP', t: 'NETWORK' },
    { n: 'Router', t: 'NETWORK' },
    { n: 'Distribution Board', t: 'ELECTRICAL' },
    { n: 'Water Purifier', t: 'WATER_SUPPLY' },
    { n: 'Water Cooler', t: 'WATER_SUPPLY' }
  ],
  lLibrary: [
    { n: 'WiFi AP', t: 'NETWORK' },
    { n: 'Router', t: 'NETWORK' },
    { n: 'CCTV', t: 'SECURITY' },
    { n: 'Printer', t: 'NETWORK' },
    { n: 'Projector', t: 'AUDIO_VISUAL' }
  ],
  lHostel: [
    { n: 'WiFi AP', t: 'NETWORK' },
    { n: 'Router', t: 'NETWORK' },
    { n: 'CCTV', t: 'SECURITY' },
    { n: 'Water Pump', t: 'WATER_SUPPLY' },
    { n: 'Water Tank', t: 'WATER_SUPPLY' }
  ],
  lAdmin: [
    { n: 'Main Switch', t: 'NETWORK' },
    { n: 'Core Router', t: 'NETWORK' },
    { n: 'Firewall', t: 'NETWORK' },
    { n: 'Server', t: 'NETWORK' },
    { n: 'CCTV', t: 'SECURITY' },
    { n: 'Biometric Device', t: 'SECURITY' }
  ],
  lWashroomA: [
    { n: 'Water Valve', t: 'PLUMBING' },
    { n: 'Main Pipeline', t: 'PLUMBING' },
    { n: 'Water Supply Line', t: 'PLUMBING' },
    { n: 'Flush Tank', t: 'PLUMBING' },
    { n: 'Wash Basin', t: 'PLUMBING' }
  ],
  lSecurity: [
    { n: 'CCTV Controller', t: 'SECURITY' },
    { n: 'Access Controller', t: 'SECURITY' },
    { n: 'Biometric Device', t: 'SECURITY' }
  ],
  lParking: [
    { n: 'CCTV Camera', t: 'SECURITY' },
    { n: 'Security Camera', t: 'SECURITY' },
    { n: 'Lighting Panel', t: 'ELECTRICAL' }
  ],
  lGate: [
    { n: 'Biometric Device', t: 'SECURITY' },
    { n: 'CCTV', t: 'SECURITY' },
    { n: 'Access Controller', t: 'SECURITY' }
  ],
  lSports: [
    { n: 'Flood Lights', t: 'ELECTRICAL' },
    { n: 'CCTV', t: 'SECURITY' },
    { n: 'Water Supply', t: 'WATER_SUPPLY' }
  ],
  lCanteen: [
    { n: 'Water Purifier', t: 'WATER_SUPPLY' },
    { n: 'Water Cooler', t: 'WATER_SUPPLY' },
    { n: 'Electrical Panel', t: 'ELECTRICAL' },
    { n: 'CCTV', t: 'SECURITY' }
  ]
};

// Also keep some of the original assets that were in other locations or had specific names if needed, but the user says "Replace" or "Every campus location must have at least one asset for every applicable category. Example mappings: ..."
// Wait, the user didn't list lLabA. I'll add lLabA back.
locations.lLabA = [
  { n: 'WiFi AP', t: 'NETWORK' },
  { n: 'Lab Computer 01', t: 'LABORATORY' },
  { n: 'Projector', t: 'AUDIO_VISUAL' },
  { n: 'Lab A Printer', t: 'LABORATORY' },
  { n: 'Lab Testing Equipment', t: 'LABORATORY' },
  { n: 'Lab A UPS', t: 'ELECTRICAL' },
  { n: 'Distribution Board', t: 'ELECTRICAL' },
  { n: 'Biometric Device', t: 'SECURITY' },
  { n: 'CCTV Camera', t: 'SECURITY' }
];

let assetsDataStr = `  const assetsData = [\n`;
let depsDataStr = ``;

for (const [locKey, items] of Object.entries(locations)) {
  let locAssets = [];
  for (const item of items) {
    const id = genAssetId();
    locAssets.push({ id, ...item });
    const relScore = Math.floor(Math.random() * 20) + 80;
    const failCount = Math.floor(Math.random() * 5);
    const cost = Math.floor(Math.random() * 500) + 50;
    assetsDataStr += `    { id: ${id}, name: '${item.n}', type: '${item.t}', locationId: ${locKey}, status: 'HEALTHY', reliabilityScore: ${relScore}, failureCount: ${failCount}, maintenanceCostEstimate: ${cost} },\n`;
  }
  
  // Create some dependencies for this location
  // Network: Router -> Switch -> AP / Printer
  let router = locAssets.find(a => a.n.includes('Router'));
  let sw = locAssets.find(a => a.n.includes('Switch') || a.n === 'Main Switch');
  let ap = locAssets.find(a => a.n.includes('WiFi'));
  let printer = locAssets.find(a => a.n.includes('Printer'));
  let fw = locAssets.find(a => a.n.includes('Firewall'));
  let server = locAssets.find(a => a.n.includes('Server'));
  
  if (router && fw) depsDataStr += `  await dep(${fw.id}, ${router.id}, ${genDepId()});\n`;
  if (fw && sw) depsDataStr += `  await dep(${sw.id}, ${fw.id}, ${genDepId()});\n`;
  else if (router && sw) depsDataStr += `  await dep(${sw.id}, ${router.id}, ${genDepId()});\n`;
  
  if (sw && ap) depsDataStr += `  await dep(${ap.id}, ${sw.id}, ${genDepId()});\n`;
  else if (router && ap) depsDataStr += `  await dep(${ap.id}, ${router.id}, ${genDepId()});\n`;
  
  if (sw && printer) depsDataStr += `  await dep(${printer.id}, ${sw.id}, ${genDepId()});\n`;
  if (sw && server) depsDataStr += `  await dep(${server.id}, ${sw.id}, ${genDepId()});\n`;
  
  // Electrical: Panel -> Dist -> UPS -> Computers
  let panel = locAssets.find(a => a.n.includes('Panel'));
  let dist = locAssets.find(a => a.n.includes('Distribution'));
  let ups = locAssets.find(a => a.n.includes('UPS'));
  let comp = locAssets.find(a => a.n.includes('Computer'));
  
  if (panel && dist) depsDataStr += `  await dep(${dist.id}, ${panel.id}, ${genDepId()});\n`;
  if (dist && ups) depsDataStr += `  await dep(${ups.id}, ${dist.id}, ${genDepId()});\n`;
  if (ups && comp) depsDataStr += `  await dep(${comp.id}, ${ups.id}, ${genDepId()});\n`;
  else if (dist && comp) depsDataStr += `  await dep(${comp.id}, ${dist.id}, ${genDepId()});\n`;
  
  // Security: Controller -> Biometric/CCTV
  let ctrl = locAssets.find(a => a.n.includes('Controller'));
  let cctv = locAssets.find(a => a.n.includes('CCTV'));
  let bio = locAssets.find(a => a.n.includes('Biometric'));
  if (ctrl && cctv) depsDataStr += `  await dep(${cctv.id}, ${ctrl.id}, ${genDepId()});\n`;
  if (ctrl && bio) depsDataStr += `  await dep(${bio.id}, ${ctrl.id}, ${genDepId()});\n`;
  
  // Connect electrical/network cross dep
  if (ups && sw) depsDataStr += `  await dep(${sw.id}, ${ups.id}, ${genDepId()});\n`;
  if (dist && router) depsDataStr += `  await dep(${router.id}, ${dist.id}, ${genDepId()});\n`;
}

assetsDataStr += `  ];`;

fs.writeFileSync('scratch/seed_output.txt', assetsDataStr + '\n\n' + depsDataStr);
