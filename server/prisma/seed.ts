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

  const assetsData = [
{ id: "c30000000000000000000001", name: 'WiFi Access Point', type: 'NETWORK', locationId: lCseLab, status: 'HEALTHY', reliabilityScore: 96, failureCount: 0, maintenanceCostEstimate: 266 },
    { id: "c30000000000000000000002", name: 'Network Switch', type: 'NETWORK', locationId: lCseLab, status: 'HEALTHY', reliabilityScore: 97, failureCount: 3, maintenanceCostEstimate: 59 },
    { id: "c30000000000000000000003", name: 'Computer Systems', type: 'LABORATORY', locationId: lCseLab, status: 'HEALTHY', reliabilityScore: 83, failureCount: 3, maintenanceCostEstimate: 367 },
    { id: "c30000000000000000000004", name: 'Projector', type: 'AUDIO_VISUAL', locationId: lCseLab, status: 'HEALTHY', reliabilityScore: 97, failureCount: 2, maintenanceCostEstimate: 361 },
    { id: "c30000000000000000000005", name: 'Printer', type: 'NETWORK', locationId: lCseLab, status: 'HEALTHY', reliabilityScore: 84, failureCount: 3, maintenanceCostEstimate: 268 },
    { id: "c30000000000000000000006", name: 'UPS', type: 'ELECTRICAL', locationId: lCseLab, status: 'HEALTHY', reliabilityScore: 81, failureCount: 0, maintenanceCostEstimate: 301 },
    { id: "c30000000000000000000007", name: 'WiFi Access Point', type: 'NETWORK', locationId: lEceLab, status: 'HEALTHY', reliabilityScore: 93, failureCount: 3, maintenanceCostEstimate: 423 },
    { id: "c30000000000000000000008", name: 'Network Switch', type: 'NETWORK', locationId: lEceLab, status: 'HEALTHY', reliabilityScore: 88, failureCount: 1, maintenanceCostEstimate: 230 },
    { id: "c30000000000000000000009", name: 'Router', type: 'NETWORK', locationId: lEceLab, status: 'HEALTHY', reliabilityScore: 98, failureCount: 2, maintenanceCostEstimate: 193 },
    { id: "c30000000000000000000010", name: 'UPS', type: 'ELECTRICAL', locationId: lEceLab, status: 'HEALTHY', reliabilityScore: 85, failureCount: 1, maintenanceCostEstimate: 211 },
    { id: "c30000000000000000000011", name: 'Distribution Board', type: 'ELECTRICAL', locationId: lEceLab, status: 'HEALTHY', reliabilityScore: 90, failureCount: 2, maintenanceCostEstimate: 203 },
    { id: "c30000000000000000000012", name: 'Projector', type: 'AUDIO_VISUAL', locationId: lEceLab, status: 'HEALTHY', reliabilityScore: 84, failureCount: 4, maintenanceCostEstimate: 466 },
    { id: "c30000000000000000000013", name: 'Lab Equipment', type: 'LABORATORY', locationId: lEceLab, status: 'HEALTHY', reliabilityScore: 80, failureCount: 3, maintenanceCostEstimate: 474 },
    { id: "c30000000000000000000014", name: 'WiFi Access Point', type: 'NETWORK', locationId: lMechLab, status: 'HEALTHY', reliabilityScore: 96, failureCount: 3, maintenanceCostEstimate: 108 },
    { id: "c30000000000000000000015", name: 'Switch', type: 'NETWORK', locationId: lMechLab, status: 'HEALTHY', reliabilityScore: 87, failureCount: 1, maintenanceCostEstimate: 79 },
    { id: "c30000000000000000000016", name: 'Distribution Board', type: 'ELECTRICAL', locationId: lMechLab, status: 'HEALTHY', reliabilityScore: 81, failureCount: 0, maintenanceCostEstimate: 530 },
    { id: "c30000000000000000000017", name: 'Lab Equipment', type: 'LABORATORY', locationId: lMechLab, status: 'HEALTHY', reliabilityScore: 96, failureCount: 0, maintenanceCostEstimate: 192 },
    { id: "c30000000000000000000018", name: 'Projector', type: 'AUDIO_VISUAL', locationId: lMechLab, status: 'HEALTHY', reliabilityScore: 88, failureCount: 3, maintenanceCostEstimate: 490 },
    { id: "c30000000000000000000019", name: 'Biometric Device', type: 'SECURITY', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 82, failureCount: 0, maintenanceCostEstimate: 193 },
    { id: "c30000000000000000000020", name: 'CCTV Camera', type: 'SECURITY', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 96, failureCount: 3, maintenanceCostEstimate: 269 },
    { id: "c30000000000000000000021", name: 'WiFi AP', type: 'NETWORK', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 95, failureCount: 2, maintenanceCostEstimate: 133 },
    { id: "c30000000000000000000022", name: 'Router', type: 'NETWORK', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 94, failureCount: 2, maintenanceCostEstimate: 278 },
    { id: "c30000000000000000000023", name: 'Distribution Board', type: 'ELECTRICAL', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 99, failureCount: 1, maintenanceCostEstimate: 330 },
    { id: "c30000000000000000000024", name: 'Water Purifier', type: 'WATER_SUPPLY', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 91, failureCount: 4, maintenanceCostEstimate: 263 },
    { id: "c30000000000000000000025", name: 'Water Cooler', type: 'WATER_SUPPLY', locationId: lAcadA, status: 'HEALTHY', reliabilityScore: 90, failureCount: 4, maintenanceCostEstimate: 51 },
    { id: "c30000000000000000000026", name: 'Biometric Device', type: 'SECURITY', locationId: lAcadB, status: 'HEALTHY', reliabilityScore: 96, failureCount: 0, maintenanceCostEstimate: 419 },
    { id: "c30000000000000000000027", name: 'CCTV Camera', type: 'SECURITY', locationId: lAcadB, status: 'HEALTHY', reliabilityScore: 95, failureCount: 2, maintenanceCostEstimate: 178 },
    { id: "c30000000000000000000028", name: 'WiFi AP', type: 'NETWORK', locationId: lAcadB, status: 'HEALTHY', reliabilityScore: 99, failureCount: 3, maintenanceCostEstimate: 503 },
    { id: "c30000000000000000000029", name: 'Router', type: 'NETWORK', locationId: lAcadB, status: 'HEALTHY', reliabilityScore: 94, failureCount: 0, maintenanceCostEstimate: 540 },
    { id: "c30000000000000000000030", name: 'Distribution Board', type: 'ELECTRICAL', locationId: lAcadB, status: 'HEALTHY', reliabilityScore: 81, failureCount: 2, maintenanceCostEstimate: 312 },
    { id: "c30000000000000000000031", name: 'Water Purifier', type: 'WATER_SUPPLY', locationId: lAcadB, status: 'HEALTHY', reliabilityScore: 93, failureCount: 3, maintenanceCostEstimate: 425 },
    { id: "c30000000000000000000032", name: 'Water Cooler', type: 'WATER_SUPPLY', locationId: lAcadB, status: 'HEALTHY', reliabilityScore: 93, failureCount: 2, maintenanceCostEstimate: 411 },
    { id: "c30000000000000000000033", name: 'Biometric Device', type: 'SECURITY', locationId: lAcadC, status: 'HEALTHY', reliabilityScore: 86, failureCount: 3, maintenanceCostEstimate: 267 },
    { id: "c30000000000000000000034", name: 'CCTV Camera', type: 'SECURITY', locationId: lAcadC, status: 'HEALTHY', reliabilityScore: 81, failureCount: 4, maintenanceCostEstimate: 53 },
    { id: "c30000000000000000000035", name: 'WiFi AP', type: 'NETWORK', locationId: lAcadC, status: 'HEALTHY', reliabilityScore: 88, failureCount: 1, maintenanceCostEstimate: 264 },
    { id: "c30000000000000000000036", name: 'Router', type: 'NETWORK', locationId: lAcadC, status: 'HEALTHY', reliabilityScore: 85, failureCount: 2, maintenanceCostEstimate: 376 },
    { id: "c30000000000000000000037", name: 'Distribution Board', type: 'ELECTRICAL', locationId: lAcadC, status: 'HEALTHY', reliabilityScore: 98, failureCount: 4, maintenanceCostEstimate: 179 },
    { id: "c30000000000000000000038", name: 'Water Purifier', type: 'WATER_SUPPLY', locationId: lAcadC, status: 'HEALTHY', reliabilityScore: 97, failureCount: 1, maintenanceCostEstimate: 516 },
    { id: "c30000000000000000000039", name: 'Water Cooler', type: 'WATER_SUPPLY', locationId: lAcadC, status: 'HEALTHY', reliabilityScore: 94, failureCount: 1, maintenanceCostEstimate: 65 },
    { id: "c30000000000000000000040", name: 'WiFi AP', type: 'NETWORK', locationId: lLibrary, status: 'HEALTHY', reliabilityScore: 90, failureCount: 1, maintenanceCostEstimate: 271 },
    { id: "c30000000000000000000041", name: 'Router', type: 'NETWORK', locationId: lLibrary, status: 'HEALTHY', reliabilityScore: 94, failureCount: 4, maintenanceCostEstimate: 357 },
    { id: "c30000000000000000000042", name: 'CCTV', type: 'SECURITY', locationId: lLibrary, status: 'HEALTHY', reliabilityScore: 82, failureCount: 3, maintenanceCostEstimate: 511 },
    { id: "c30000000000000000000043", name: 'Printer', type: 'NETWORK', locationId: lLibrary, status: 'HEALTHY', reliabilityScore: 95, failureCount: 3, maintenanceCostEstimate: 481 },
    { id: "c30000000000000000000044", name: 'Projector', type: 'AUDIO_VISUAL', locationId: lLibrary, status: 'HEALTHY', reliabilityScore: 85, failureCount: 2, maintenanceCostEstimate: 460 },
    { id: "c30000000000000000000045", name: 'WiFi AP', type: 'NETWORK', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 86, failureCount: 0, maintenanceCostEstimate: 124 },
    { id: "c30000000000000000000046", name: 'Router', type: 'NETWORK', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 89, failureCount: 3, maintenanceCostEstimate: 329 },
    { id: "c30000000000000000000047", name: 'CCTV', type: 'SECURITY', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 95, failureCount: 1, maintenanceCostEstimate: 368 },
    { id: "c30000000000000000000048", name: 'Water Pump', type: 'WATER_SUPPLY', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 85, failureCount: 0, maintenanceCostEstimate: 446 },
    { id: "c30000000000000000000049", name: 'Water Tank', type: 'WATER_SUPPLY', locationId: lHostel, status: 'HEALTHY', reliabilityScore: 84, failureCount: 1, maintenanceCostEstimate: 179 },
    { id: "c30000000000000000000050", name: 'Main Switch', type: 'NETWORK', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 81, failureCount: 3, maintenanceCostEstimate: 168 },
    { id: "c30000000000000000000051", name: 'Core Router', type: 'NETWORK', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 94, failureCount: 2, maintenanceCostEstimate: 290 },
    { id: "c30000000000000000000052", name: 'Firewall', type: 'NETWORK', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 99, failureCount: 2, maintenanceCostEstimate: 450 },
    { id: "c30000000000000000000053", name: 'Server', type: 'NETWORK', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 86, failureCount: 3, maintenanceCostEstimate: 162 },
    { id: "c30000000000000000000054", name: 'CCTV', type: 'SECURITY', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 89, failureCount: 1, maintenanceCostEstimate: 340 },
    { id: "c30000000000000000000055", name: 'Biometric Device', type: 'SECURITY', locationId: lAdmin, status: 'HEALTHY', reliabilityScore: 91, failureCount: 0, maintenanceCostEstimate: 384 },
    { id: "c30000000000000000000056", name: 'Water Valve', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 94, failureCount: 1, maintenanceCostEstimate: 73 },
    { id: "c30000000000000000000057", name: 'Main Pipeline', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 92, failureCount: 3, maintenanceCostEstimate: 205 },
    { id: "c30000000000000000000058", name: 'Water Supply Line', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 92, failureCount: 0, maintenanceCostEstimate: 94 },
    { id: "c30000000000000000000059", name: 'Flush Tank', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 86, failureCount: 3, maintenanceCostEstimate: 148 },
    { id: "c30000000000000000000060", name: 'Wash Basin', type: 'PLUMBING', locationId: lWashroomA, status: 'HEALTHY', reliabilityScore: 88, failureCount: 0, maintenanceCostEstimate: 349 },
    { id: "c30000000000000000000061", name: 'CCTV Controller', type: 'SECURITY', locationId: lSecurity, status: 'HEALTHY', reliabilityScore: 83, failureCount: 4, maintenanceCostEstimate: 434 },
    { id: "c30000000000000000000062", name: 'Access Controller', type: 'SECURITY', locationId: lSecurity, status: 'HEALTHY', reliabilityScore: 93, failureCount: 3, maintenanceCostEstimate: 399 },
    { id: "c30000000000000000000063", name: 'Biometric Device', type: 'SECURITY', locationId: lSecurity, status: 'HEALTHY', reliabilityScore: 85, failureCount: 3, maintenanceCostEstimate: 53 },
    { id: "c30000000000000000000064", name: 'CCTV Camera', type: 'SECURITY', locationId: lParking, status: 'HEALTHY', reliabilityScore: 90, failureCount: 3, maintenanceCostEstimate: 186 },
    { id: "c30000000000000000000065", name: 'Security Camera', type: 'SECURITY', locationId: lParking, status: 'HEALTHY', reliabilityScore: 93, failureCount: 2, maintenanceCostEstimate: 275 },
    { id: "c30000000000000000000066", name: 'Lighting Panel', type: 'ELECTRICAL', locationId: lParking, status: 'HEALTHY', reliabilityScore: 86, failureCount: 0, maintenanceCostEstimate: 440 },
    { id: "c30000000000000000000067", name: 'Biometric Device', type: 'SECURITY', locationId: lGate, status: 'HEALTHY', reliabilityScore: 87, failureCount: 4, maintenanceCostEstimate: 355 },
    { id: "c30000000000000000000068", name: 'CCTV', type: 'SECURITY', locationId: lGate, status: 'HEALTHY', reliabilityScore: 91, failureCount: 1, maintenanceCostEstimate: 392 },
    { id: "c30000000000000000000069", name: 'Access Controller', type: 'SECURITY', locationId: lGate, status: 'HEALTHY', reliabilityScore: 96, failureCount: 4, maintenanceCostEstimate: 155 },
    { id: "c30000000000000000000070", name: 'Flood Lights', type: 'ELECTRICAL', locationId: lSports, status: 'HEALTHY', reliabilityScore: 89, failureCount: 3, maintenanceCostEstimate: 312 },
    { id: "c30000000000000000000071", name: 'CCTV', type: 'SECURITY', locationId: lSports, status: 'HEALTHY', reliabilityScore: 84, failureCount: 4, maintenanceCostEstimate: 240 },
    { id: "c30000000000000000000072", name: 'Water Supply', type: 'WATER_SUPPLY', locationId: lSports, status: 'HEALTHY', reliabilityScore: 99, failureCount: 2, maintenanceCostEstimate: 376 },
    { id: "c30000000000000000000073", name: 'Water Purifier', type: 'WATER_SUPPLY', locationId: lCanteen, status: 'HEALTHY', reliabilityScore: 89, failureCount: 1, maintenanceCostEstimate: 70 },
    { id: "c30000000000000000000074", name: 'Water Cooler', type: 'WATER_SUPPLY', locationId: lCanteen, status: 'HEALTHY', reliabilityScore: 85, failureCount: 4, maintenanceCostEstimate: 87 },
    { id: "c30000000000000000000075", name: 'Electrical Panel', type: 'ELECTRICAL', locationId: lCanteen, status: 'HEALTHY', reliabilityScore: 93, failureCount: 1, maintenanceCostEstimate: 322 },
    { id: "c30000000000000000000076", name: 'CCTV', type: 'SECURITY', locationId: lCanteen, status: 'HEALTHY', reliabilityScore: 97, failureCount: 1, maintenanceCostEstimate: 523 },
    { id: "c30000000000000000000077", name: 'WiFi AP', type: 'NETWORK', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 80, failureCount: 3, maintenanceCostEstimate: 155 },
    { id: "c30000000000000000000078", name: 'Lab Computer 01', type: 'LABORATORY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 82, failureCount: 0, maintenanceCostEstimate: 245 },
    { id: "c30000000000000000000079", name: 'Projector', type: 'AUDIO_VISUAL', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 94, failureCount: 1, maintenanceCostEstimate: 346 },
    { id: "c30000000000000000000080", name: 'Lab A Printer', type: 'LABORATORY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 82, failureCount: 1, maintenanceCostEstimate: 292 },
    { id: "c30000000000000000000081", name: 'Lab Testing Equipment', type: 'LABORATORY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 85, failureCount: 1, maintenanceCostEstimate: 277 },
    { id: "c30000000000000000000082", name: 'Lab A UPS', type: 'ELECTRICAL', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 84, failureCount: 3, maintenanceCostEstimate: 300 },
    { id: "c30000000000000000000083", name: 'Distribution Board', type: 'ELECTRICAL', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 90, failureCount: 1, maintenanceCostEstimate: 483 },
    { id: "c30000000000000000000084", name: 'Biometric Device', type: 'SECURITY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 81, failureCount: 2, maintenanceCostEstimate: 397 },
    { id: "c30000000000000000000085", name: 'CCTV Camera', type: 'SECURITY', locationId: lLabA, status: 'HEALTHY', reliabilityScore: 89, failureCount: 4, maintenanceCostEstimate: 195 },
  ];

  await prisma.asset.createMany({ data: assetsData });

  console.log('Seeding Asset Dependencies...');
  
  const dep = async (assetId: string, dependentOnId: string, id: string) => {
    await prisma.assetDependency.create({ data: { id, assetId, dependentOnId } });
  };

await dep("c30000000000000000000001", "c30000000000000000000002", "d40000000000000000000001");
  await dep("c30000000000000000000005", "c30000000000000000000002", "d40000000000000000000002");
  await dep("c30000000000000000000003", "c30000000000000000000006", "d40000000000000000000003");
  await dep("c30000000000000000000002", "c30000000000000000000006", "d40000000000000000000004");
  await dep("c30000000000000000000008", "c30000000000000000000009", "d40000000000000000000005");
  await dep("c30000000000000000000007", "c30000000000000000000008", "d40000000000000000000006");
  await dep("c30000000000000000000010", "c30000000000000000000011", "d40000000000000000000007");
  await dep("c30000000000000000000008", "c30000000000000000000010", "d40000000000000000000008");
  await dep("c30000000000000000000009", "c30000000000000000000011", "d40000000000000000000009");
  await dep("c30000000000000000000014", "c30000000000000000000015", "d40000000000000000000010");
  await dep("c30000000000000000000021", "c30000000000000000000022", "d40000000000000000000011");
  await dep("c30000000000000000000022", "c30000000000000000000023", "d40000000000000000000012");
  await dep("c30000000000000000000028", "c30000000000000000000029", "d40000000000000000000013");
  await dep("c30000000000000000000029", "c30000000000000000000030", "d40000000000000000000014");
  await dep("c30000000000000000000035", "c30000000000000000000036", "d40000000000000000000015");
  await dep("c30000000000000000000036", "c30000000000000000000037", "d40000000000000000000016");
  await dep("c30000000000000000000040", "c30000000000000000000041", "d40000000000000000000017");
  await dep("c30000000000000000000045", "c30000000000000000000046", "d40000000000000000000018");
  await dep("c30000000000000000000052", "c30000000000000000000051", "d40000000000000000000019");
  await dep("c30000000000000000000050", "c30000000000000000000052", "d40000000000000000000020");
  await dep("c30000000000000000000053", "c30000000000000000000050", "d40000000000000000000021");
  await dep("c30000000000000000000061", "c30000000000000000000061", "d40000000000000000000022");
  await dep("c30000000000000000000063", "c30000000000000000000061", "d40000000000000000000023");
  await dep("c30000000000000000000068", "c30000000000000000000069", "d40000000000000000000024");
  await dep("c30000000000000000000067", "c30000000000000000000069", "d40000000000000000000025");
  await dep("c30000000000000000000082", "c30000000000000000000083", "d40000000000000000000026");
  await dep("c30000000000000000000078", "c30000000000000000000082", "d40000000000000000000027");

  console.log('Seed completed successfully!');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
