import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Cleaning existing data...');
  await prisma.maintenanceLog.deleteMany();
  await prisma.assetDependency.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.problemCluster.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.location.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding Users...');
  const adminPass = await bcrypt.hash('admin123', 10);
  const staffPass = await bcrypt.hash('staff123', 10);
  const stuPass = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: { id: 'a10000000000000000000001', name: 'Admin User', email: 'admin@campus.com', registerNumber: 'ADMIN-01', password: adminPass, role: 'ADMIN', department: 'ADMINISTRATION' }
  });

  const staff = await prisma.user.create({
    data: { id: 'a10000000000000000000002', name: 'Maintenance Staff', email: 'staff@campus.com', registerNumber: 'STAFF-01', password: staffPass, role: 'STAFF', department: 'MAINTENANCE' }
  });

  const student = await prisma.user.create({
    data: { id: 'a10000000000000000000004', name: 'Student User', email: 'student@campus.com', registerNumber: 'CS24B1012', password: stuPass, year: 2, role: 'STUDENT', department: 'CSE' }
  });

  console.log('Seeding Locations...');
  const lAdmin = 'b20000000000000000000001';
  const lLibrary = 'b20000000000000000000002';
  const lHostel = 'b20000000000000000000003';
  const lCanteen = 'b20000000000000000000004';
  const lParking = 'b20000000000000000000005';
  const lSports = 'b20000000000000000000006';
  const lAcadA = 'b20000000000000000000007';
  const lLabA = 'b20000000000000000000008';
  const lWashroomA = 'b20000000000000000000009';
  const lGate = 'b20000000000000000000010';
  const lSecurity = 'b20000000000000000000011';
  const lCseLab = 'b20000000000000000000012';
  const lEceLab = 'b20000000000000000000013';
  const lMechLab = 'b20000000000000000000014';
  const lAcadB = 'b20000000000000000000015';
  const lAcadC = 'b20000000000000000000016';
  const lServer = 'b20000000000000000000017';
  const lParkingArea = 'b20000000000000000000018';

  await prisma.location.createMany({
    data: [
      { id: lHostel, name: 'Main Hostel', type: 'BLOCK', x: 150, y: 200 },
      { id: lSports, name: 'Sports Area', type: 'BLOCK', x: 400, y: 150 },
      { id: lCanteen, name: 'Central Canteen', type: 'BLOCK', x: 800, y: 250 },
      { id: lLibrary, name: 'Central Library', type: 'BLOCK', x: 500, y: 350 },
      { id: lLabA, name: 'Computer Laboratory A', type: 'LAB', x: 250, y: 380 },
      { id: lAcadA, name: 'Academic Block A', type: 'BLOCK', x: 300, y: 650 },
      { id: lWashroomA, name: 'Washrooms Block A', type: 'ROOM', x: 180, y: 650 },
      { id: lAdmin, name: 'Administration Block', type: 'BLOCK', x: 500, y: 780 },
      { id: lParking, name: 'Student Parking', type: 'BLOCK', x: 850, y: 800 },
      { id: lGate, name: 'Main Gate', type: 'GATE', x: 500, y: 920 },
      { id: lSecurity, name: 'Security Office', type: 'BLOCK', x: 350, y: 920 },
      { id: lCseLab, name: 'CSE Lab Complex', type: 'LAB', x: 250, y: 500 },
      { id: lEceLab, name: 'ECE Lab Complex', type: 'LAB', x: 500, y: 500 },
      { id: lMechLab, name: 'Mechanical Lab', type: 'LAB', x: 750, y: 500 },
      { id: lAcadB, name: 'Academic Block B', type: 'BLOCK', x: 500, y: 650 },
      { id: lAcadC, name: 'Academic Block C', type: 'BLOCK', x: 700, y: 650 },
      { id: lServer, name: 'Main Server Room', type: 'SERVER_ROOM', x: 650, y: 350 },
      { id: lParkingArea, name: 'Parking Area', type: 'BLOCK', x: 850, y: 920 },
    ]
  });

  console.log('Seeding Assets...');
  // Network
  const aRouter = 'c30000000000000000000001';
  const aSwitch = 'c30000000000000000000002';
  const aFirewall = 'c30000000000000000000003';
  const aWifi = 'c30000000000000000000004';
  const aServerRack = 'c30000000000000000000005';
  
  // Electrical
  const aGen = 'c30000000000000000000006';
  const aUPS = 'c30000000000000000000007';
  const aDist = 'c30000000000000000000008';
  const aPowerPanel = 'c30000000000000000000009';
  const aWiring = 'c30000000000000000000010';

  // Water Supply / Plumbing
  const aTank = 'c30000000000000000000011';
  const aPump = 'c30000000000000000000012';
  const aValve = 'c30000000000000000000013';
  const aPipeline = 'c30000000000000000000014';
  const aSupplyLine = 'c30000000000000000000015';
  const aCooler = 'c30000000000000000000016';
  const aPurifier = 'c30000000000000000000017';
  const aWashBasin = 'c30000000000000000000018';
  const aTap = 'c30000000000000000000019';
  const aFlushTank = 'c30000000000000000000020';

  // Security
  const aBiometric = 'c30000000000000000000021';
  const aCCTV = 'c30000000000000000000022';
  const aAccessCtrl = 'c30000000000000000000023';

  // Laboratory / AV
  const aProj = 'c30000000000000000000024';
  const aComputer = 'c30000000000000000000025';
  const aPrinter = 'c30000000000000000000026';
  const aLabEq = 'c30000000000000000000027';

  // Infrastructure
  const aRoof = 'c30000000000000000000028';

  const assetsData = [
    // Network
    { id: aRouter, name: 'Core Router', type: 'NETWORK', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 98, failureCount: 1, maintenanceCostEstimate: 500 },
    { id: aFirewall, name: 'Main Firewall', type: 'NETWORK', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 95, failureCount: 1, maintenanceCostEstimate: 300 },
    { id: aSwitch, name: 'Main Switch', type: 'NETWORK', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 90, failureCount: 2, maintenanceCostEstimate: 200 },
    { id: aServerRack, name: 'Server Rack 1', type: 'NETWORK', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 99, failureCount: 0, maintenanceCostEstimate: 100 },
    { id: aWifi, name: 'WiFi AP Lab A', type: 'NETWORK', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 85, failureCount: 5, maintenanceCostEstimate: 50 },

    // Electrical
    { id: aGen, name: 'Main Generator', type: 'ELECTRICAL', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 92, failureCount: 1, maintenanceCostEstimate: 1000 },
    { id: aUPS, name: 'Lab A UPS', type: 'ELECTRICAL', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 88, failureCount: 2, maintenanceCostEstimate: 150 },
    { id: aPowerPanel, name: 'Main Power Panel', type: 'ELECTRICAL', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 95, failureCount: 1, maintenanceCostEstimate: 400 },
    { id: aDist, name: 'Distribution Board Lab A', type: 'ELECTRICAL', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 90, failureCount: 2, maintenanceCostEstimate: 120 },
    { id: aWiring, name: 'Electrical Wiring Lab A', type: 'ELECTRICAL', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 99, failureCount: 0, maintenanceCostEstimate: 0 },

    // Water/Plumbing
    { id: aTank, name: 'Overhead Water Tank', type: 'WATER_SUPPLY', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 95, failureCount: 0, maintenanceCostEstimate: 300 },
    { id: aPump, name: 'Main Water Pump', type: 'WATER_SUPPLY', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 80, failureCount: 4, maintenanceCostEstimate: 250 },
    { id: aPipeline, name: 'Main Water Pipeline', type: 'PLUMBING', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 92, failureCount: 1, maintenanceCostEstimate: 500 },
    { id: aSupplyLine, name: 'Water Supply Line Acad A', type: 'PLUMBING', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 90, failureCount: 2, maintenanceCostEstimate: 100 },
    { id: aValve, name: 'Main Water Valve', type: 'PLUMBING', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 85, failureCount: 3, maintenanceCostEstimate: 50 },
    { id: aCooler, name: 'Drinking Water Cooler', type: 'WATER_SUPPLY', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 88, failureCount: 2, maintenanceCostEstimate: 70 },
    { id: aPurifier, name: 'Water Purifier', type: 'WATER_SUPPLY', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 80, failureCount: 5, maintenanceCostEstimate: 90 },
    { id: aWashBasin, name: 'Wash Basin 1', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 98, failureCount: 1, maintenanceCostEstimate: 20 },
    { id: aTap, name: 'Water Tap 1', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 90, failureCount: 3, maintenanceCostEstimate: 10 },
    { id: aFlushTank, name: 'Flush Tank 1', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 85, failureCount: 4, maintenanceCostEstimate: 30 },

    // Security
    { id: aBiometric, name: 'Biometric Device Lab A', type: 'SECURITY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 82, failureCount: 6, maintenanceCostEstimate: 100 },
    { id: aCCTV, name: 'CCTV Camera Lab A', type: 'SECURITY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 95, failureCount: 1, maintenanceCostEstimate: 80 },
    { id: aAccessCtrl, name: 'Access Controller', type: 'SECURITY', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 97, failureCount: 0, maintenanceCostEstimate: 200 },

    // Lab & AV
    { id: aProj, name: 'Projector Lab A', type: 'AUDIO_VISUAL', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 89, failureCount: 3, maintenanceCostEstimate: 150 },
    { id: aComputer, name: 'Lab Computer 01', type: 'LABORATORY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 96, failureCount: 1, maintenanceCostEstimate: 50 },
    { id: aPrinter, name: 'Lab A Printer', type: 'LABORATORY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 75, failureCount: 8, maintenanceCostEstimate: 60 },
    { id: aLabEq, name: 'Lab Testing Equipment', type: 'LABORATORY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 99, failureCount: 0, maintenanceCostEstimate: 500 },
    
    // Infrastructure
    { id: aRoof, name: 'Academic Block A Roof', type: 'INFRASTRUCTURE', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 98, failureCount: 1, maintenanceCostEstimate: 1000 },
  ];

  await prisma.asset.createMany({ data: assetsData });

  console.log('Seeding Asset Dependencies...');
  
  const dep = async (assetId: string, dependentOnId: string, id: string) => {
    await prisma.assetDependency.create({ data: { id, assetId, dependentOnId } });
  };

  // Network: Router -> Firewall -> Switch -> ServerRack -> WiFi
  // Wait, Router -> Firewall -> Switch -> Server Rack -> WiFi
  await dep(aFirewall, aRouter, 'd40000000000000000000001');
  await dep(aSwitch, aFirewall, 'd40000000000000000000002');
  await dep(aServerRack, aSwitch, 'd40000000000000000000003');
  await dep(aWifi, aSwitch, 'd40000000000000000000004');
  
  // Electrical: Gen -> PowerPanel -> DistBoard -> UPS -> Wiring
  await dep(aPowerPanel, aGen, 'd40000000000000000000005');
  await dep(aDist, aPowerPanel, 'd40000000000000000000006');
  await dep(aUPS, aDist, 'd40000000000000000000007');
  await dep(aWiring, aDist, 'd40000000000000000000008');

  // Water/Plumbing: Pump -> Tank -> Pipeline -> SupplyLine -> Valve -> Cooler, Purifier, WashBasin, Tap, FlushTank
  await dep(aTank, aPump, 'd40000000000000000000009');
  await dep(aPipeline, aTank, 'd40000000000000000000010');
  await dep(aSupplyLine, aPipeline, 'd40000000000000000000011');
  await dep(aValve, aSupplyLine, 'd40000000000000000000012');
  await dep(aCooler, aValve, 'd40000000000000000000013');
  await dep(aPurifier, aValve, 'd40000000000000000000014');
  await dep(aWashBasin, aValve, 'd40000000000000000000015');
  await dep(aTap, aValve, 'd40000000000000000000016');
  await dep(aFlushTank, aValve, 'd40000000000000000000017');

  // Security cross dependencies: Biometric relies on Switch & Wiring
  await dep(aBiometric, aSwitch, 'd40000000000000000000018');
  await dep(aBiometric, aWiring, 'd40000000000000000000019');
  
  await dep(aCCTV, aSwitch, 'd40000000000000000000020');
  await dep(aCCTV, aWiring, 'd40000000000000000000021');

  // Lab cross dependencies
  await dep(aComputer, aUPS, 'd40000000000000000000022');
  await dep(aComputer, aSwitch, 'd40000000000000000000023');
  await dep(aPrinter, aUPS, 'd40000000000000000000024');
  await dep(aPrinter, aSwitch, 'd40000000000000000000025');
  await dep(aProj, aUPS, 'd40000000000000000000026');

  console.log('Seed completed successfully!');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
