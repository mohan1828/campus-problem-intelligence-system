import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const objId = (prefix: string, index: number) => {
  const numStr = String(index).padStart(20, '0');
  return `${prefix}${numStr}`;
};

export interface SeedOptions {
  reset?: boolean;
}

export async function runSeed(prisma: PrismaClient, options: SeedOptions = {}) {
  const { reset = false } = options;

  if (reset) {
    console.log('Cleaning existing data...');
    await prisma.maintenanceLog.deleteMany();
    await prisma.assetDependency.deleteMany();
    await prisma.complaint.deleteMany();
    await prisma.problemCluster.deleteMany();
    await prisma.asset.deleteMany();
    await prisma.location.deleteMany();
    await prisma.user.deleteMany();
  }

  console.log('Seeding Users...');
  const adminPass = await bcrypt.hash('admin123', 10);
  const staffPass = await bcrypt.hash('staff123', 10);
  const stuPass = await bcrypt.hash('password123', 10);

  const usersData = [
    {
      id: 'a10000000000000000000001',
      name: 'admin',
      email: 'admin@campus.com',
      registerNumber: 'ADMIN-01',
      password: adminPass,
      role: 'ADMIN',
      department: 'ADMINISTRATION',
    },
    {
      id: 'a10000000000000000000002',
      name: 'staff',
      email: 'staff@campus.com',
      registerNumber: 'STAFF-01',
      password: staffPass,
      role: 'STAFF',
      department: 'MAINTENANCE',
    },
    {
      id: 'a10000000000000000000004',
      name: 'Student User',
      email: 'student@campus.com',
      registerNumber: 'CS24B1012',
      password: stuPass,
      year: 2,
      role: 'STUDENT',
      department: 'CSE',
    },
    {
      id: 'a10000000000000000000005',
      name: 'Priya Nair',
      email: 'priya.ece@campus.com',
      registerNumber: 'EC23B1045',
      password: stuPass,
      year: 3,
      role: 'STUDENT',
      department: 'ECE',
    },
  ];

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        name: u.name,
        email: u.email,
        registerNumber: u.registerNumber,
        password: u.password,
        role: u.role,
        department: u.department,
        year: u.year ?? null,
      },
      create: u,
    });
  }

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

  const locationsData = [
    // Row 1 (North Campus)
    { id: lHostel, name: 'Main Hostel', type: 'BLOCK', x: 220, y: 140 },
    { id: lSports, name: 'Sports Area', type: 'BLOCK', x: 620, y: 140 },
    { id: lCanteen, name: 'Central Canteen', type: 'BLOCK', x: 1080, y: 140 },
    // Row 2 (Knowledge & Core IT Spine)
    { id: lLabA, name: 'Computer Laboratory A', type: 'LAB', x: 220, y: 330 },
    { id: lLibrary, name: 'Central Library', type: 'BLOCK', x: 620, y: 330 },
    { id: lServer, name: 'Main Server Room', type: 'SERVER_ROOM', x: 1080, y: 330 },
    // Row 3 (Engineering Labs)
    { id: lCseLab, name: 'CSE Lab Complex', type: 'LAB', x: 220, y: 520 },
    { id: lEceLab, name: 'ECE Lab Complex', type: 'LAB', x: 620, y: 520 },
    { id: lMechLab, name: 'Mechanical Lab', type: 'LAB', x: 1080, y: 520 },
    // Row 4 (Academic Blocks & Facilities)
    { id: lWashroomA, name: 'Washrooms Block A', type: 'ROOM', x: 160, y: 710 },
    { id: lAcadA, name: 'Academic Block A', type: 'BLOCK', x: 440, y: 710 },
    { id: lAcadB, name: 'Academic Block B', type: 'BLOCK', x: 760, y: 710 },
    { id: lAcadC, name: 'Academic Block C', type: 'BLOCK', x: 1080, y: 710 },
    // Row 5 (Administration, Entry & Parking)
    { id: lSecurity, name: 'Security Office', type: 'BLOCK', x: 220, y: 900 },
    { id: lGate, name: 'Main Gate', type: 'GATE', x: 540, y: 900 },
    { id: lAdmin, name: 'Administration Block', type: 'BLOCK', x: 860, y: 900 },
    { id: lParking, name: 'Student Parking', type: 'BLOCK', x: 1180, y: 900 },
    { id: lParkingArea, name: 'Parking Area', type: 'BLOCK', x: 1440, y: 900 },
  ];

  for (const loc of locationsData) {
    await prisma.location.upsert({
      where: { id: loc.id },
      update: { name: loc.name, type: loc.type, x: loc.x, y: loc.y },
      create: loc,
    });
  }

  console.log('Seeding Assets across all 18 locations...');
  let assetCounter = 1;
  const assetRegistry: Record<string, string> = {};
  const assetsData: Array<{
    id: string;
    name: string;
    type: string;
    locationId: string;
    status: string;
    reliabilityScore: number;
    failureCount: number;
    maintenanceCostEstimate: number;
    replacementRecommendation: boolean;
  }> = [];

  const addAsset = (
    key: string,
    name: string,
    type: string,
    locationId: string,
    reliabilityScore = 92,
    failureCount = 0,
    maintenanceCostEstimate = 200,
    status = 'HEALTHY'
  ) => {
    const id = objId('c300', assetCounter++);
    assetRegistry[key] = id;
    assetsData.push({
      id,
      name,
      type,
      locationId,
      status,
      reliabilityScore,
      failureCount,
      maintenanceCostEstimate,
      replacementRecommendation: reliabilityScore < 65 || failureCount >= 5,
    });
  };

  // 1. Main Server Room (Core Infrastructure)
  addAsset('srv_router', 'Campus Core Fiber Router', 'NETWORK', lServer, 98, 1, 850);
  addAsset('srv_fw', 'Next-Gen Campus Firewall', 'NETWORK', lServer, 97, 0, 620);
  addAsset('srv_switch', 'Core Aggregation Switch', 'NETWORK', lServer, 95, 1, 540);
  addAsset('srv_ups', 'Server Room Online UPS 40kVA', 'ELECTRICAL', lServer, 94, 1, 900);
  addAsset('srv_hvac', 'Precision Server Cooling HVAC', 'INFRASTRUCTURE', lServer, 91, 2, 750);
  addAsset('srv_bio', 'Server Room Biometric Lock', 'SECURITY', lServer, 96, 0, 180);
  addAsset('srv_cctv', 'Server Rack CCTV Monitor', 'SECURITY', lServer, 95, 0, 150);

  // 2. Administration Block
  addAsset('adm_gen', 'Main Campus Backup Generator', 'ELECTRICAL', lAdmin, 94, 1, 1200);
  addAsset('adm_dist', 'Admin Main Distribution Board', 'ELECTRICAL', lAdmin, 95, 1, 450);
  addAsset('adm_light', 'Admin LED Lighting & Fans', 'ELECTRICAL', lAdmin, 93, 0, 120);
  addAsset('adm_sw', 'Admin Core Switch', 'NETWORK', lAdmin, 91, 2, 320);
  addAsset('adm_wifi', 'Admin WiFi Access Point', 'NETWORK', lAdmin, 93, 1, 180);
  addAsset('adm_cctv', 'Admin Lobby CCTV', 'SECURITY', lAdmin, 94, 0, 160);
  addAsset('adm_bio', 'Admin Staff Biometric Terminal', 'SECURITY', lAdmin, 92, 1, 210);
  addAsset('adm_hvac', 'Admin Central AC & Doors', 'INFRASTRUCTURE', lAdmin, 90, 1, 380);
  addAsset('adm_water', 'Admin Drinking Water Purifier', 'WATER_SUPPLY', lAdmin, 93, 0, 140);
  addAsset('adm_plumb', 'Admin Restroom Pipeline', 'PLUMBING', lAdmin, 91, 1, 180);

  // 3. CSE Lab Complex
  addAsset('cse_wifi', 'CSE Lab WiFi Access Point', 'NETWORK', lCseLab, 90, 2, 240);
  addAsset('cse_sw', 'CSE Lab Managed Switch', 'NETWORK', lCseLab, 92, 1, 280);
  addAsset('cse_router', 'CSE Lab Gateway Router', 'NETWORK', lCseLab, 94, 1, 310);
  addAsset('cse_printer', 'CSE Network Printer', 'NETWORK', lCseLab, 88, 2, 220);
  addAsset('cse_ups', 'CSE Lab UPS Bank', 'ELECTRICAL', lCseLab, 89, 1, 420);
  addAsset('cse_fan', 'CSE Lab Ceiling Fans & Lights', 'ELECTRICAL', lCseLab, 91, 1, 140);
  addAsset('cse_pc', 'CSE Lab Workstations (60x)', 'LABORATORY', lCseLab, 90, 2, 480);
  addAsset('cse_proj', 'CSE Lab Smart Projector', 'AUDIO_VISUAL', lCseLab, 93, 1, 320);
  addAsset('cse_hvac', 'CSE Lab AC & Seating Infrastructure', 'INFRASTRUCTURE', lCseLab, 91, 1, 350);
  addAsset('cse_cctv', 'CSE Lab Security CCTV', 'SECURITY', lCseLab, 95, 0, 150);
  addAsset('cse_water', 'CSE Wing Water Cooler', 'WATER_SUPPLY', lCseLab, 92, 1, 160);
  addAsset('cse_plumb', 'CSE Wing Washroom Plumbing', 'PLUMBING', lCseLab, 90, 1, 170);

  // 4. ECE Lab Complex
  addAsset('ece_wifi', 'ECE Lab WiFi Access Point', 'NETWORK', lEceLab, 89, 2, 260);
  addAsset('ece_sw', 'ECE Lab Network Switch', 'NETWORK', lEceLab, 91, 1, 240);
  addAsset('ece_router', 'ECE Lab Subnet Router', 'NETWORK', lEceLab, 95, 1, 290);
  addAsset('ece_ups', 'ECE Lab UPS System', 'ELECTRICAL', lEceLab, 88, 1, 380);
  addAsset('ece_dist', 'ECE Lab Distribution Board', 'ELECTRICAL', lEceLab, 92, 1, 250);
  addAsset('ece_lights', 'ECE Lab Lights & Ceiling Fans', 'ELECTRICAL', lEceLab, 93, 0, 130);
  addAsset('ece_proj', 'ECE Lab Projector & Display', 'AUDIO_VISUAL', lEceLab, 87, 2, 410);
  addAsset('ece_eq', 'ECE Oscilloscope & Signal Bench', 'LABORATORY', lEceLab, 86, 2, 520);
  addAsset('ece_hvac', 'ECE Lab HVAC & Acoustic Panels', 'INFRASTRUCTURE', lEceLab, 91, 1, 300);
  addAsset('ece_cctv', 'ECE Lab CCTV & Biometric Access', 'SECURITY', lEceLab, 94, 0, 190);
  addAsset('ece_water', 'ECE Corridor Water Purifier', 'WATER_SUPPLY', lEceLab, 92, 1, 150);
  addAsset('ece_plumb', 'ECE Lab Sink & Drain Valve', 'PLUMBING', lEceLab, 93, 0, 140);

  // 5. Mechanical Lab
  addAsset('mech_wifi', 'Mechanical Lab WiFi AP', 'NETWORK', lMechLab, 93, 1, 210);
  addAsset('mech_sw', 'Mechanical Lab Ethernet Switch', 'NETWORK', lMechLab, 90, 1, 220);
  addAsset('mech_dist', 'Mechanical Heavy Power Board', 'ELECTRICAL', lMechLab, 88, 2, 530);
  addAsset('mech_lights', 'Workshop High-Bay Lights & Exhaust Fans', 'ELECTRICAL', lMechLab, 91, 1, 240);
  addAsset('mech_eq', 'CNC & Hydraulic Testing Rig', 'LABORATORY', lMechLab, 94, 1, 650);
  addAsset('mech_proj', 'Mechanical Seminar Projector', 'AUDIO_VISUAL', lMechLab, 90, 1, 340);
  addAsset('mech_infra', 'Workshop Overhead Crane & Flooring', 'INFRASTRUCTURE', lMechLab, 92, 0, 420);
  addAsset('mech_sec', 'Mechanical Bay CCTV Camera', 'SECURITY', lMechLab, 95, 0, 170);
  addAsset('mech_water', 'Mechanical Block Water Cooler', 'WATER_SUPPLY', lMechLab, 91, 1, 160);
  addAsset('mech_plumb', 'Mechanical Coolant & Drain Line', 'PLUMBING', lMechLab, 89, 1, 210);

  // 6. Computer Laboratory A
  addAsset('laba_wifi', 'Computer Lab A WiFi AP', 'NETWORK', lLabA, 91, 2, 190);
  addAsset('laba_sw', 'Computer Lab A Core Switch', 'NETWORK', lLabA, 93, 1, 230);
  addAsset('laba_pc', 'Lab A Desktop Systems', 'LABORATORY', lLabA, 89, 2, 410);
  addAsset('laba_eq', 'Lab A Hardware Testing Kit', 'LABORATORY', lLabA, 90, 1, 280);
  addAsset('laba_proj', 'Lab A Ceiling Projector', 'AUDIO_VISUAL', lLabA, 94, 1, 340);
  addAsset('laba_ups', 'Lab A UPS Backup Unit', 'ELECTRICAL', lLabA, 87, 2, 310);
  addAsset('laba_dist', 'Lab A Distribution Board & Fans', 'ELECTRICAL', lLabA, 91, 1, 260);
  addAsset('laba_bio', 'Lab A Biometric Attendance', 'SECURITY', lLabA, 92, 1, 210);
  addAsset('laba_cctv', 'Lab A CCTV Camera', 'SECURITY', lLabA, 94, 0, 180);
  addAsset('laba_infra', 'Lab A AC & Workbenches', 'INFRASTRUCTURE', lLabA, 90, 1, 250);

  // 7, 8, 9. Academic Blocks A, B, C
  const academicBlocks = [
    { prefix: 'aca', label: 'Academic Block A', id: lAcadA },
    { prefix: 'acb', label: 'Academic Block B', id: lAcadB },
    { prefix: 'acc', label: 'Academic Block C', id: lAcadC },
  ];
  for (const blk of academicBlocks) {
    addAsset(`${blk.prefix}_wifi`, `${blk.label} WiFi Access Point`, 'NETWORK', blk.id, 93, 1, 180);
    addAsset(`${blk.prefix}_router`, `${blk.label} Floor Router`, 'NETWORK', blk.id, 94, 1, 260);
    addAsset(`${blk.prefix}_dist`, `${blk.label} Distribution Board`, 'ELECTRICAL', blk.id, 92, 1, 310);
    addAsset(`${blk.prefix}_fans`, `${blk.label} Classroom Lights & Fans`, 'ELECTRICAL', blk.id, 91, 1, 160);
    addAsset(`${blk.prefix}_purifier`, `${blk.label} Water Purifier`, 'WATER_SUPPLY', blk.id, 93, 1, 220);
    addAsset(`${blk.prefix}_cooler`, `${blk.label} Water Cooler`, 'WATER_SUPPLY', blk.id, 92, 1, 210);
    addAsset(`${blk.prefix}_bio`, `${blk.label} Biometric Device`, 'SECURITY', blk.id, 90, 1, 240);
    addAsset(`${blk.prefix}_cctv`, `${blk.label} Corridor CCTV`, 'SECURITY', blk.id, 95, 0, 190);
    addAsset(`${blk.prefix}_proj`, `${blk.label} Smart Classroom Projector`, 'AUDIO_VISUAL', blk.id, 91, 1, 330);
    addAsset(`${blk.prefix}_infra`, `${blk.label} Desks, Doors & Ceiling`, 'INFRASTRUCTURE', blk.id, 93, 0, 290);
    addAsset(`${blk.prefix}_plumb`, `${blk.label} Restroom Supply Line`, 'PLUMBING', blk.id, 90, 1, 195);
  }

  // 10. Central Library
  addAsset('lib_wifi', 'Library Mesh WiFi AP', 'NETWORK', lLibrary, 92, 1, 250);
  addAsset('lib_router', 'Library Gigabit Router', 'NETWORK', lLibrary, 94, 1, 310);
  addAsset('lib_printer', 'Library Self-Service Printer', 'NETWORK', lLibrary, 90, 2, 280);
  addAsset('lib_lights', 'Library Reading Hall Lights & AC Power', 'ELECTRICAL', lLibrary, 94, 0, 220);
  addAsset('lib_proj', 'Library Seminar Hall Projector', 'AUDIO_VISUAL', lLibrary, 91, 1, 360);
  addAsset('lib_cctv', 'Library Security CCTV', 'SECURITY', lLibrary, 95, 0, 180);
  addAsset('lib_water', 'Library Drinking Water Station', 'WATER_SUPPLY', lLibrary, 94, 0, 140);
  addAsset('lib_infra', 'Library HVAC & Acoustic Study Pods', 'INFRASTRUCTURE', lLibrary, 93, 0, 320);
  addAsset('lib_plumb', 'Library Restroom Flush & Tap', 'PLUMBING', lLibrary, 92, 0, 150);

  // 11. Main Hostel
  addAsset('hst_pump', 'Hostel Main Borewell Water Pump', 'WATER_SUPPLY', lHostel, 88, 2, 460);
  addAsset('hst_tank', 'Hostel Overhead Water Tank', 'WATER_SUPPLY', lHostel, 90, 1, 320);
  addAsset('hst_cooler', 'Hostel Mess Water Cooler', 'WATER_SUPPLY', lHostel, 91, 1, 210);
  addAsset('hst_wifi', 'Hostel Wing WiFi Access Point', 'NETWORK', lHostel, 89, 2, 220);
  addAsset('hst_router', 'Hostel Floor Router', 'NETWORK', lHostel, 91, 1, 260);
  addAsset('hst_elec', 'Hostel Main Electrical Panel & Fans', 'ELECTRICAL', lHostel, 90, 1, 340);
  addAsset('hst_plumb', 'Hostel Bathroom Pipeline & Valves', 'PLUMBING', lHostel, 87, 2, 310);
  addAsset('hst_cctv', 'Hostel Perimeter CCTV', 'SECURITY', lHostel, 95, 0, 210);
  addAsset('hst_infra', 'Hostel Doors, Windows & Roofing', 'INFRASTRUCTURE', lHostel, 92, 1, 380);

  // 12. Central Canteen
  addAsset('cnt_purifier', 'Canteen RO Water Purifier', 'WATER_SUPPLY', lCanteen, 90, 1, 240);
  addAsset('cnt_cooler', 'Canteen Drinking Water Cooler', 'WATER_SUPPLY', lCanteen, 89, 1, 220);
  addAsset('cnt_elec', 'Canteen Kitchen Electrical Panel & Fans', 'ELECTRICAL', lCanteen, 92, 1, 320);
  addAsset('cnt_plumb', 'Canteen Sink & Drainage Trap', 'PLUMBING', lCanteen, 88, 2, 260);
  addAsset('cnt_wifi', 'Canteen Student WiFi Hotspot', 'NETWORK', lCanteen, 93, 0, 170);
  addAsset('cnt_cctv', 'Canteen Billing CCTV', 'SECURITY', lCanteen, 96, 0, 190);
  addAsset('cnt_infra', 'Canteen Seating & Ventilation', 'INFRASTRUCTURE', lCanteen, 91, 1, 290);

  // 13. Sports Area
  addAsset('spt_lights', 'Stadium Flood Lights & Pole Breakers', 'ELECTRICAL', lSports, 90, 2, 420);
  addAsset('spt_water', 'Sports Complex Hydration Station', 'WATER_SUPPLY', lSports, 95, 1, 240);
  addAsset('spt_plumb', 'Locker Room Shower & Valve', 'PLUMBING', lSports, 91, 1, 210);
  addAsset('spt_cctv', 'Sports Field CCTV', 'SECURITY', lSports, 93, 1, 200);
  addAsset('spt_av', 'Sports Ground PA Audio System', 'AUDIO_VISUAL', lSports, 92, 0, 280);
  addAsset('spt_wifi', 'Sports Pavilion WiFi AP', 'NETWORK', lSports, 91, 0, 160);
  addAsset('spt_infra', 'Turf Court & Pavilion Canopy', 'INFRASTRUCTURE', lSports, 94, 0, 390);

  // 14. Washrooms Block A
  addAsset('wsh_valve', 'Block A Main Water Control Valve', 'PLUMBING', lWashroomA, 91, 1, 150);
  addAsset('wsh_pipe', 'Block A Main Supply Pipeline', 'PLUMBING', lWashroomA, 89, 2, 260);
  addAsset('wsh_flush', 'Block A Automatic Flush Tanks', 'PLUMBING', lWashroomA, 87, 2, 190);
  addAsset('wsh_basin', 'Block A Wash Basins & Taps', 'PLUMBING', lWashroomA, 90, 1, 180);
  addAsset('wsh_water', 'Block A Overhead Feed Line', 'WATER_SUPPLY', lWashroomA, 92, 0, 170);
  addAsset('wsh_elec', 'Washroom Exhaust Fans & LED Lights', 'ELECTRICAL', lWashroomA, 93, 0, 110);
  addAsset('wsh_infra', 'Washroom Partitions & Tiling', 'INFRASTRUCTURE', lWashroomA, 91, 0, 200);

  // 15. Security Office
  addAsset('sec_ctrl', 'Central CCTV NVR Controller', 'SECURITY', lSecurity, 93, 1, 450);
  addAsset('sec_access', 'Campus Access Control Server', 'SECURITY', lSecurity, 94, 1, 390);
  addAsset('sec_bio', 'Security Desk Biometric Terminal', 'SECURITY', lSecurity, 92, 0, 180);
  addAsset('sec_wifi', 'Security Office Network Link', 'NETWORK', lSecurity, 95, 0, 160);
  addAsset('sec_elec', 'Security Cabin UPS & Lights', 'ELECTRICAL', lSecurity, 94, 0, 170);
  addAsset('sec_infra', 'Security Booth AC & Intercom', 'INFRASTRUCTURE', lSecurity, 92, 0, 190);

  // 16. Main Gate
  addAsset('gate_bio', 'Main Gate Boom Barrier & Biometric', 'SECURITY', lGate, 91, 2, 355);
  addAsset('gate_cctv', 'Main Gate ANPR CCTV Camera', 'SECURITY', lGate, 93, 1, 390);
  addAsset('gate_access', 'Main Gate RFID Access Controller', 'SECURITY', lGate, 94, 1, 260);
  addAsset('gate_elec', 'Main Gate Floodlights & Panel', 'ELECTRICAL', lGate, 92, 0, 210);
  addAsset('gate_net', 'Main Gate Fiber Uplink Switch', 'NETWORK', lGate, 93, 0, 190);
  addAsset('gate_infra', 'Main Gate Canopy & Entry Arch', 'INFRASTRUCTURE', lGate, 95, 0, 280);

  // 17. Student Parking
  addAsset('prk_cctv', 'Student Parking Dome CCTV', 'SECURITY', lParking, 91, 1, 210);
  addAsset('prk_sec', 'Student Parking Entry Scanner', 'SECURITY', lParking, 93, 1, 240);
  addAsset('prk_light', 'Student Parking Solar Lighting Panel', 'ELECTRICAL', lParking, 90, 1, 340);
  addAsset('prk_infra', 'Student Parking Shed & Markings', 'INFRASTRUCTURE', lParking, 94, 0, 290);
  addAsset('prk_net', 'Student Parking WiFi Repeater', 'NETWORK', lParking, 91, 0, 150);

  // 18. Parking Area
  addAsset('prka_light', 'Visitor Parking High-Mast Lights', 'ELECTRICAL', lParkingArea, 92, 0, 310);
  addAsset('prka_cctv', 'Visitor Parking Perimeter CCTV', 'SECURITY', lParkingArea, 94, 0, 220);
  addAsset('prka_gate', 'Visitor Parking Boom Gate Sensor', 'SECURITY', lParkingArea, 91, 1, 250);
  addAsset('prka_infra', 'Visitor Parking Pavement & Bollards', 'INFRASTRUCTURE', lParkingArea, 93, 0, 270);
  addAsset('prka_water', 'Parking Area Drainage & Rainwater Drain', 'PLUMBING', lParkingArea, 90, 0, 190);

  for (const asset of assetsData) {
    await prisma.asset.upsert({
      where: { id: asset.id },
      update: {
        name: asset.name,
        type: asset.type,
        locationId: asset.locationId,
      },
      create: asset,
    });
  }

  console.log('Seeding Asset Dependencies (no self-loops)...');
  let depCounter = 1;
  const deps: Array<{ id: string; assetId: string; dependentOnId: string }> = [];
  const addDep = (assetKey: string, dependsOnKey: string) => {
    const assetId = assetRegistry[assetKey];
    const dependentOnId = assetRegistry[dependsOnKey];
    if (!assetId || !dependentOnId || assetId === dependentOnId) return;
    deps.push({ id: objId('d400', depCounter++), assetId, dependentOnId });
  };

  // Core Network Hierarchy: Core Router -> Firewall -> Core Switch -> Building Switches/Routers -> WiFi APs / Printers
  addDep('srv_fw', 'srv_router');
  addDep('srv_switch', 'srv_fw');
  addDep('srv_switch', 'srv_ups');
  addDep('srv_router', 'srv_ups');

  addDep('adm_sw', 'srv_switch');
  addDep('adm_wifi', 'adm_sw');
  addDep('cse_router', 'srv_switch');
  addDep('cse_sw', 'cse_router');
  addDep('cse_wifi', 'cse_sw');
  addDep('cse_printer', 'cse_sw');
  addDep('ece_router', 'srv_switch');
  addDep('ece_sw', 'ece_router');
  addDep('ece_wifi', 'ece_sw');
  addDep('mech_sw', 'srv_switch');
  addDep('mech_wifi', 'mech_sw');
  addDep('laba_sw', 'srv_switch');
  addDep('laba_wifi', 'laba_sw');
  addDep('lib_router', 'srv_switch');
  addDep('lib_wifi', 'lib_router');
  addDep('lib_printer', 'lib_router');
  addDep('aca_router', 'srv_switch');
  addDep('aca_wifi', 'aca_router');
  addDep('acb_router', 'srv_switch');
  addDep('acb_wifi', 'acb_router');
  addDep('acc_router', 'srv_switch');
  addDep('acc_wifi', 'acc_router');
  addDep('hst_router', 'srv_switch');
  addDep('hst_wifi', 'hst_router');
  addDep('gate_net', 'srv_switch');
  addDep('sec_wifi', 'srv_switch');

  // Core Electrical Hierarchy: Generator -> Distribution Boards -> UPS -> Workstations / Switches
  addDep('adm_dist', 'adm_gen');
  addDep('srv_ups', 'adm_dist');
  addDep('cse_ups', 'adm_dist');
  addDep('cse_pc', 'cse_ups');
  addDep('cse_sw', 'cse_ups');
  addDep('ece_dist', 'adm_dist');
  addDep('ece_ups', 'ece_dist');
  addDep('ece_sw', 'ece_ups');
  addDep('ece_eq', 'ece_ups');
  addDep('mech_dist', 'adm_dist');
  addDep('mech_eq', 'mech_dist');
  addDep('laba_dist', 'adm_dist');
  addDep('laba_ups', 'laba_dist');
  addDep('laba_pc', 'laba_ups');
  addDep('aca_dist', 'adm_dist');
  addDep('acb_dist', 'adm_dist');
  addDep('acc_dist', 'adm_dist');

  // Security Hierarchy: Access Control Server / NVR -> Biometric / CCTV
  addDep('sec_access', 'sec_ctrl');
  addDep('gate_cctv', 'sec_ctrl');
  addDep('gate_bio', 'sec_access');
  addDep('gate_access', 'sec_access');
  addDep('prk_cctv', 'sec_ctrl');
  addDep('prka_cctv', 'sec_ctrl');
  addDep('aca_bio', 'sec_access');
  addDep('acb_bio', 'sec_access');
  addDep('acc_bio', 'sec_access');

  // Water & Plumbing Hierarchy: Borewell Pump -> Overhead Tank -> Building Lines -> Coolers/Purifiers/Washrooms
  addDep('hst_tank', 'hst_pump');
  addDep('hst_cooler', 'hst_tank');
  addDep('hst_plumb', 'hst_tank');
  addDep('cnt_purifier', 'hst_tank');
  addDep('cnt_cooler', 'hst_tank');
  addDep('wsh_water', 'hst_tank');
  addDep('wsh_pipe', 'wsh_water');
  addDep('wsh_valve', 'wsh_pipe');
  addDep('wsh_flush', 'wsh_valve');
  addDep('wsh_basin', 'wsh_valve');
  addDep('aca_purifier', 'wsh_water');
  addDep('aca_cooler', 'wsh_water');

  for (const d of deps) {
    await prisma.assetDependency.upsert({
      where: { id: d.id },
      update: { assetId: d.assetId, dependentOnId: d.dependentOnId },
      create: d,
    });
  }

  // Seed initial sample operational history only if database has no complaints yet
  const existingComplaintCount = await prisma.complaint.count();
  if (existingComplaintCount === 0) {
    console.log('Seeding baseline Maintenance Logs & sample Complaints...');
    const sampleClusterId = 'e50000000000000000000001';
    await prisma.problemCluster.upsert({
      where: { id: sampleClusterId },
      update: {},
      create: {
        id: sampleClusterId,
        rootCauseId: assetRegistry['ece_sw'],
        confidence: 78,
        status: 'ACTIVE',
        affectedStudentsCount: 65,
        affectedLocationsCount: 1,
        affectedServicesCount: 1,
        impactSeverityScore: 4.5,
        estimatedDisruptionLevel: 'MEDIUM',
      },
    });

    await prisma.complaint.createMany({
      data: [
        {
          id: 'f60000000000000000000001',
          title: 'Intermittent WiFi packet loss in ECE Lab Complex',
          description: 'Students experience periodic disconnects during afternoon lab sessions near bench row 3.',
          category: 'NETWORK',
          priority: 'MEDIUM',
          status: 'OPEN',
          userId: 'a10000000000000000000005',
          locationId: lEceLab,
          assetId: assetRegistry['ece_wifi'],
          clusterId: sampleClusterId,
          escalationLevel: 'NONE',
        },
        {
          id: 'f60000000000000000000002',
          title: 'Projector HDMI input flicker in Computer Laboratory A',
          description: 'Display flickers when switching HDMI inputs. Resolved after replacing shielded HDMI coupler.',
          category: 'AUDIO_VISUAL',
          priority: 'LOW',
          status: 'RESOLVED',
          userId: 'a10000000000000000000004',
          locationId: lLabA,
          assetId: assetRegistry['laba_proj'],
          resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
          resolutionNote: 'Replaced faulty HDMI wall coupler and verified 1080p signal stability.',
          sopNotes: 'Checked power cable, verified projector lamp hours, replaced HDMI coupler.',
          checklist: JSON.stringify([
            { id: 1, task: 'Verify power and lamp indicator status', done: true },
            { id: 2, task: 'Inspect HDMI/VGA input cables and wall plate', done: true },
            { id: 3, task: 'Test signal stability with diagnostic laptop', done: true },
          ]),
          escalationLevel: 'NONE',
        },
      ],
    });

    await prisma.asset.update({
      where: { id: assetRegistry['ece_wifi'] },
      data: { status: 'WARNING', lastFailureDate: new Date() },
    });

    await prisma.maintenanceLog.createMany({
      data: [
        {
          id: 'aa0000000000000000000001',
          assetId: assetRegistry['laba_proj'],
          action: 'REPAIRED',
          cost: 35,
          notes: 'Replaced HDMI wall coupler and cleaned intake air filter.',
          date: new Date(Date.now() - 1000 * 60 * 60 * 18),
        },
        {
          id: 'aa0000000000000000000002',
          assetId: assetRegistry['srv_ups'],
          action: 'INSPECTED',
          cost: 0,
          notes: 'Quarterly battery load test passed at 96% capacity.',
          date: new Date(Date.now() - 1000 * 60 * 60 * 72),
        },
      ],
    });
  }

  console.log(`Seed completed successfully! (${assetsData.length} assets across ${locationsData.length} locations, ${deps.length} dependencies)`);
}
