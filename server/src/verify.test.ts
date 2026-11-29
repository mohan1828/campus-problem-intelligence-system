import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import { validateEnvironment } from './env';
import { signAuthToken, authenticateJWT, authorizeRoles } from './auth';
import { calculateHealthWithBreakdown, discoverHiddenProblems } from './intelligence';
import { runSeed } from './seedCore';
import { app, bootstrapDatabaseIfEmpty } from './index';

const HEX_24 = /^[a-fA-F0-9]{24}$/;

// In-memory mock PrismaClient for verifying seedCore & Express endpoints end-to-end
function createMockPrisma() {
  const store: Record<string, any[]> = {
    user: [],
    location: [],
    asset: [],
    assetDependency: [],
    problemCluster: [],
    complaint: [],
    maintenanceLog: [],
  };

  const makeModel = (table: string) => ({
    deleteMany: async () => {
      const count = store[table].length;
      store[table] = [];
      return { count };
    },
    count: async (args?: any) => {
      if (!args?.where) return store[table].length;
      return store[table].filter((r) => matchesWhere(r, args.where)).length;
    },
    findMany: async (args?: any) => {
      let rows = [...store[table]];
      if (args?.where) rows = rows.filter((r) => matchesWhere(r, args.where));
      if (args?.take) rows = rows.slice(0, args.take);
      return rows.map((r) => hydrateRow(table, r, args?.include, args?.select));
    },
    findFirst: async (args?: any) => {
      const found = store[table].find((r) => matchesWhere(r, args?.where));
      return found ? hydrateRow(table, found, args?.include, args?.select) : null;
    },
    findUnique: async (args?: any) => {
      const found = store[table].find((r) => matchesWhere(r, args?.where));
      return found ? hydrateRow(table, found, args?.include, args?.select) : null;
    },
    create: async ({ data }: any) => {
      const rec = {
        id: data.id || `${table.slice(0, 2).replace(/[^a-f0-9]/gi, 'a')}00${String(store[table].length + 1).padStart(20, '0')}`,
        createdAt: data.createdAt || new Date(),
        ...data,
      };
      store[table].push(rec);
      return rec;
    },
    createMany: async ({ data }: any) => {
      for (const d of data) {
        await makeModel(table).create({ data: d });
      }
      return { count: data.length };
    },
    upsert: async ({ where, update, create }: any) => {
      const idx = store[table].findIndex((r) => matchesWhere(r, where));
      if (idx >= 0) {
        store[table][idx] = { ...store[table][idx], ...update };
        return store[table][idx];
      }
      return makeModel(table).create({ data: create });
    },
    update: async ({ where, data, include }: any) => {
      const idx = store[table].findIndex((r) => matchesWhere(r, where));
      if (idx < 0) throw new Error(`${table} not found`);
      const next = { ...store[table][idx] };
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === 'object' && 'increment' in (v as any)) {
          next[k] = (next[k] || 0) + (v as any).increment;
        } else {
          next[k] = v;
        }
      }
      store[table][idx] = next;
      return hydrateRow(table, next, include);
    },
  });

  function matchesWhere(row: any, where?: any): boolean {
    if (!where) return true;
    if (where.OR) {
      return where.OR.some((sub: any) => matchesWhere(row, sub));
    }
    for (const [k, v] of Object.entries(where)) {
      if (v && typeof v === 'object' && 'not' in (v as any)) {
        if (row[k] === (v as any).not) return false;
      } else if (row[k] !== v) {
        return false;
      }
    }
    return true;
  }

  function hydrateRow(table: string, row: any, include?: any, select?: any): any {
    let out = { ...row };
    if (select) {
      const sel: any = {};
      for (const k of Object.keys(select)) {
        if (select[k]) sel[k] = out[k];
      }
      out = sel;
    }
    if (!include) return out;
    if (table === 'location' && include.assets) {
      out.assets = store.asset.filter((a) => a.locationId === row.id);
    }
    if (table === 'asset') {
      if (include.location) out.location = store.location.find((l) => l.id === row.locationId) || null;
      if (include.dependentOn) {
        out.dependentOn = store.assetDependency
          .filter((d) => d.assetId === row.id)
          .map((d) => ({
            ...d,
            dependentOnAsset: store.asset.find((a) => a.id === d.dependentOnId) || null,
          }));
      }
      if (include.dependencies) {
        out.dependencies = store.assetDependency
          .filter((d) => d.dependentOnId === row.id)
          .map((d) => ({
            ...d,
            asset: store.asset.find((a) => a.id === d.assetId) || null,
          }));
      }
    }
    if (table === 'complaint') {
      if (include.user) out.user = store.user.find((u) => u.id === row.userId) || null;
      if (include.location) out.location = store.location.find((l) => l.id === row.locationId) || null;
      if (include.asset) {
        const a = store.asset.find((x) => x.id === row.assetId) || null;
        out.asset = a ? hydrateRow('asset', a, include.asset.include) : null;
      }
      if (include.cluster) out.cluster = store.problemCluster.find((c) => c.id === row.clusterId) || null;
    }
    if (table === 'problemCluster' && include.complaints) {
      out.complaints = store.complaint
        .filter((c) => c.clusterId === row.id)
        .map((c) => hydrateRow('complaint', c, include.complaints.include));
    }
    return out;
  }

  return {
    store,
    user: makeModel('user'),
    location: makeModel('location'),
    asset: makeModel('asset'),
    assetDependency: makeModel('assetDependency'),
    problemCluster: makeModel('problemCluster'),
    complaint: makeModel('complaint'),
    maintenanceLog: makeModel('maintenanceLog'),
  };
}

async function runTests() {
  console.log('0. Testing validateEnvironment & bootstrapDatabaseIfEmpty...');
  const envCheck = validateEnvironment();
  assert.equal(typeof envCheck.databaseConfigured, 'boolean');

  const emptyDb = createMockPrisma();
  await bootstrapDatabaseIfEmpty(emptyDb as any);
  assert.equal(emptyDb.store.location.length, 18, 'bootstrapDatabaseIfEmpty seeds empty DB');
  assert.ok(emptyDb.store.user.length >= 3, 'bootstrapDatabaseIfEmpty seeds users');

  console.log('1. Testing idempotent seedCore & data integrity...');
  const mockDb = createMockPrisma();
  await runSeed(mockDb as any, { reset: true });
  // Run a second time without reset to confirm idempotency & zero duplicates
  const countBefore = {
    users: mockDb.store.user.length,
    locations: mockDb.store.location.length,
    assets: mockDb.store.asset.length,
    deps: mockDb.store.assetDependency.length,
  };
  await runSeed(mockDb as any, { reset: false });
  assert.equal(mockDb.store.user.length, countBefore.users, 'No duplicate users on re-seed');
  assert.equal(mockDb.store.location.length, 18, 'All 18 locations seeded');
  assert.equal(mockDb.store.asset.length, countBefore.assets, 'No duplicate assets on re-seed');
  assert.equal(mockDb.store.assetDependency.length, countBefore.deps, 'No duplicate dependencies on re-seed');
  assert.ok(mockDb.store.complaint.length >= 2, 'Complaints collection populated');
  assert.ok(mockDb.store.problemCluster.length >= 1, 'ProblemCluster collection populated');
  assert.ok(mockDb.store.maintenanceLog.length >= 2, 'MaintenanceLog collection populated');

  // Verify every ID is valid 24-hex ObjectId
  for (const col of Object.keys(mockDb.store)) {
    for (const doc of mockDb.store[col]) {
      assert.match(doc.id, HEX_24, `Valid 24-hex ObjectId in ${col}: ${doc.id}`);
    }
  }

  // Verify no plain-text passwords and credentials match
  const adminUser = mockDb.store.user.find((u) => u.name === 'admin');
  const staffUser = mockDb.store.user.find((u) => u.name === 'staff');
  const stuUser = mockDb.store.user.find((u) => u.registerNumber === 'CS24B1012');
  assert.ok(adminUser && staffUser && stuUser, 'All 3 demo roles exist');
  assert.ok(await bcrypt.compare('admin123', adminUser.password), 'Admin password hashed & valid');
  assert.ok(await bcrypt.compare('staff123', staffUser.password), 'Staff password hashed & valid');
  assert.ok(await bcrypt.compare('password123', stuUser.password), 'Student password hashed & valid');

  // Verify every single location has assets, and ECE Lab Complex has NETWORK assets
  for (const loc of mockDb.store.location) {
    const locAssets = mockDb.store.asset.filter((a) => a.locationId === loc.id);
    assert.ok(locAssets.length > 0, `Location ${loc.name} must have assets (found ${locAssets.length})`);
  }
  const eceLoc = mockDb.store.location.find((l) => l.name === 'ECE Lab Complex');
  const eceNetAssets = mockDb.store.asset.filter((a) => a.locationId === eceLoc.id && a.type === 'NETWORK');
  assert.ok(eceNetAssets.length >= 2, 'ECE Lab Complex has NETWORK assets');

  // Verify no self-dependencies
  for (const dep of mockDb.store.assetDependency) {
    assert.notEqual(dep.assetId, dep.dependentOnId, 'No self-dependency allowed');
  }

  // Verify Digital Twin coordinates have no overlaps
  for (let i = 0; i < mockDb.store.location.length; i++) {
    for (let j = i + 1; j < mockDb.store.location.length; j++) {
      const a = mockDb.store.location[i];
      const b = mockDb.store.location[j];
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      assert.ok(dx >= 240 || dy >= 170, `No map overlap between ${a.name} and ${b.name}`);
    }
  }

  console.log('2. Testing Campus Health Score algorithm...');
  const healthyAssets = Array.from({ length: 160 }, (_, idx) => ({
    id: `c3${String(idx).padStart(22, '0')}`,
    status: 'HEALTHY',
    reliabilityScore: 95,
    failureCount: 0,
  }));
  const zeroScore = calculateHealthWithBreakdown(healthyAssets, []);
  assert.equal(zeroScore.score, 100, 'Zero complaints & healthy assets = 100%');

  const oneMinor = calculateHealthWithBreakdown(healthyAssets, [
    { id: '1', status: 'OPEN', priority: 'LOW', createdAt: new Date(), assetId: healthyAssets[0].id },
  ]);
  assert.ok(oneMinor.score >= 98 && oneMinor.score <= 99, `1 minor complaint should be 98-99%, got ${oneMinor.score}%`);

  const oneCritical = calculateHealthWithBreakdown(healthyAssets, [
    { id: '2', status: 'OPEN', priority: 'CRITICAL', createdAt: new Date(), assetId: healthyAssets[0].id },
  ]);
  assert.ok(oneCritical.score < oneMinor.score && oneCritical.score >= 93, `1 critical complaint should be lower than minor (~95-96%), got ${oneCritical.score}%`);

  const resolvedRecover = calculateHealthWithBreakdown(healthyAssets, [
    { id: '2', status: 'RESOLVED', priority: 'CRITICAL', createdAt: new Date(), assetId: healthyAssets[0].id },
  ]);
  assert.equal(resolvedRecover.score, 100, 'Resolving complaint restores health score to 100%');

  const agedCritical = calculateHealthWithBreakdown(healthyAssets, [
    {
      id: '3',
      status: 'OPEN',
      priority: 'CRITICAL',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96),
      assetId: healthyAssets[0].id,
    },
  ]);
  assert.ok(agedCritical.methodology.durationMultiplierAvg > 1, 'Aged unresolved complaint increases duration multiplier');

  console.log('3. Testing Hidden Problem Discovery...');
  const hidden = discoverHiddenProblems(mockDb.store.asset, mockDb.store.complaint, mockDb.store.location);
  assert.ok(Array.isArray(hidden), 'Hidden problem discovery returns findings array');

  console.log('4. Testing JWT Auth & RBAC Middleware & HTTP Endpoints...');
  const tokenAdmin = signAuthToken({ id: adminUser.id, role: 'ADMIN', name: 'admin' });
  const tokenStudent = signAuthToken({ id: stuUser.id, role: 'STUDENT', name: stuUser.name });

  let statusCalled = 0;
  const mockRes: any = {
    status(code: number) {
      statusCalled = code;
      return this;
    },
    json() {
      return this;
    },
  };
  let nextCalled = false;
  authenticateJWT({ headers: {} } as any, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(statusCalled, 401, 'Missing token returns 401');
  assert.equal(nextCalled, false);

  const reqAdmin: any = { headers: { authorization: `Bearer ${tokenAdmin}` } };
  authenticateJWT(reqAdmin, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true, 'Valid JWT passes authenticateJWT');
  assert.equal(reqAdmin.user.role, 'ADMIN');

  statusCalled = 0;
  nextCalled = false;
  authorizeRoles('ADMIN')({ user: { id: stuUser.id, role: 'STUDENT' } } as any, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(statusCalled, 403, 'Student accessing ADMIN route gets 403');
  assert.equal(nextCalled, false);

  // Verify Express app root endpoint responds cleanly
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address() as any;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const rootRes = await fetch(`${baseUrl}/`);
  assert.equal(rootRes.status, 200);
  const rootJson = await rootRes.json();
  assert.equal(rootJson.status, 'OK');

  const unauthComplaints = await fetch(`${baseUrl}/api/complaints`);
  assert.equal(unauthComplaints.status, 401, 'Unauthenticated /api/complaints blocked with 401');

  const prevDbUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'mongodb+srv://test:test@localhost/test';
  const badLogin = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(badLogin.status, 400, 'Empty login body returns 400');

  delete process.env.DATABASE_URL;
  const unconfiguredLogin = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  assert.equal(unconfiguredLogin.status, 503, 'Missing DATABASE_URL returns clear 503 instead of 500');
  if (prevDbUrl) process.env.DATABASE_URL = prevDbUrl;

  // Verify student token rejected on PUT /api/complaints/:id
  const putForbidden = await fetch(`${baseUrl}/api/complaints/f60000000000000000000001`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenStudent}`,
    },
    body: JSON.stringify({ status: 'RESOLVED', resolutionNote: 'test' }),
  });
  assert.equal(putForbidden.status, 403, 'Student cannot resolve complaints');

  await new Promise<void>((resolve) => server.close(() => resolve()));
  console.log('ALL VERIFICATION TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
