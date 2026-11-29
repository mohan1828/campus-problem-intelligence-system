import './env';
import { validateEnvironment } from './env';
import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import {
  AuthenticatedRequest,
  authenticateJWT,
  authorizeRoles,
  findUserForLogin,
  signAuthToken,
} from './auth';
import {
  analyzeAssetDependencyImpact,
  calculateHealthWithBreakdown,
  discoverHiddenProblems,
} from './intelligence';
import { runSeed } from './seedCore';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const isValidObjectId = (id?: string | null): id is string =>
  Boolean(id && OBJECT_ID_REGEX.test(id));

const app = express();

const allowedOrigins = new Set(
  [
    'http://localhost:5173',
    'http://localhost:4173',
    'http://localhost:3000',
    'https://campus-problem-intelligence-system.vercel.app',
    ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',').map((s) => s.trim()) : []),
  ].filter(Boolean)
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-user-role'],
  })
);
app.use(express.json({ limit: '10mb' }));

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/[^a-zA-Z0-9.]/g, ''));
  },
});

const fileFilter = (_req: any, file: any, cb: any) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPG, JPEG, PNG, and WEBP are allowed.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

async function bootstrapDatabaseIfEmpty(client: PrismaClient = prisma) {
  try {
    const [userCount, locationCount] = await Promise.all([
      client.user.count(),
      client.location.count(),
    ]);
    if (userCount === 0 || locationCount === 0) {
      console.log('Empty database detected on startup. Running initial idempotent seed...');
      await runSeed(client, { reset: false });
    }
  } catch (err) {
    console.error('Database bootstrap check failed:', err);
  }
}

// Health check & root
app.get('/', (_req, res) => {
  res.json({
    service: 'Campus Problem Intelligence API',
    status: 'OK',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', async (_req, res) => {
  if (!process.env.DATABASE_URL?.trim()) {
    return res.status(503).json({
      status: 'DEGRADED',
      database: 'NOT_CONFIGURED',
      error: 'DATABASE_URL environment variable is not configured.',
    });
  }
  try {
    await prisma.location.count();
    res.json({ status: 'OK', database: 'CONNECTED', timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('Health check DB error:', error);
    res.status(503).json({ status: 'DEGRADED', database: 'DISCONNECTED' });
  }
});

// Authentication
app.post('/api/login', async (req, res) => {
  try {
    if (!process.env.DATABASE_URL?.trim()) {
      return res.status(503).json({
        error: 'Database is not configured on the server (missing DATABASE_URL).',
      });
    }

    const { username, password } = req.body || {};
    if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const user = await findUserForLogin(prisma, username);
    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const { password: _, ...userWithoutPassword } = user;
    const token = signAuthToken(userWithoutPassword);

    res.json({
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Authentication service failed. Please try again.' });
  }
});

app.get('/api/auth/me', authenticateJWT, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user?.id || !isValidObjectId(req.user.id)) {
      return res.status(401).json({ error: 'Invalid session.' });
    }
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        registerNumber: true,
        year: true,
        role: true,
        department: true,
      },
    });
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Auth me error:', error);
    res.status(500).json({ error: 'Failed to verify session.' });
  }
});

app.post('/api/logout', (_req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

// Users (Admin only, never expose password hashes)
app.get('/api/users', authenticateJWT, authorizeRoles('ADMIN'), async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        registerNumber: true,
        year: true,
        role: true,
        department: true,
      },
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Locations & Assets
app.get('/api/locations', authenticateJWT, async (_req, res) => {
  try {
    const locs = await prisma.location.findMany({
      include: { assets: true },
      orderBy: { name: 'asc' },
    });
    res.json(locs);
  } catch (error) {
    console.error('Error fetching locations:', error);
    res.status(500).json({ error: 'Failed to fetch locations' });
  }
});

app.get('/api/assets', authenticateJWT, async (req, res) => {
  try {
    const { locationId, category } = req.query;
    const where: any = {};
    if (typeof locationId === 'string' && isValidObjectId(locationId)) {
      where.locationId = locationId;
    }
    if (typeof category === 'string' && category.trim()) {
      where.type = category.trim().toUpperCase();
    }

    const assets = await prisma.asset.findMany({
      where,
      include: { location: true },
      orderBy: { name: 'asc' },
    });
    res.json(assets);
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({ error: 'Failed to fetch assets' });
  }
});

// Complaints
app.get('/api/complaints', authenticateJWT, async (req: AuthenticatedRequest, res) => {
  try {
    const userReq = req.user;
    const whereClause = userReq?.role === 'STUDENT' ? { userId: userReq.id } : {};

    const complaints = await prisma.complaint.findMany({
      where: whereClause,
      include: {
        user: { select: { id: true, role: true, department: true, registerNumber: true, year: true, name: true } },
        location: true,
        asset: { include: { location: true } },
        cluster: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(complaints);
  } catch (error) {
    console.error('Error fetching complaints:', error);
    res.status(500).json({ error: 'Failed to fetch complaints' });
  }
});

app.get('/api/complaints/:id', authenticateJWT, async (req: AuthenticatedRequest, res) => {
  try {
    const id = String(req.params.id || '');
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, role: true, department: true, registerNumber: true, year: true, name: true } },
        location: true,
        asset: { include: { location: true, dependentOn: { include: { dependentOnAsset: true } } } },
        cluster: true,
      },
    });
    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    if (req.user?.role === 'STUDENT' && complaint.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    res.json(complaint);
  } catch (error) {
    console.error('Error fetching complaint:', error);
    res.status(500).json({ error: 'Failed to fetch complaint' });
  }
});

app.post('/api/complaints/analyze', authenticateJWT, async (req, res) => {
  try {
    const { text, locationId } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.json({ assets: [], category: null, similar: [], potentialRootCause: null });
    }

    const t = text.toLowerCase();
    let category = 'INFRASTRUCTURE';
    if (t.includes('wifi') || t.includes('wi-fi') || t.includes('network') || t.includes('internet') || t.includes('printer') || t.includes('router') || t.includes('switch')) {
      category = 'NETWORK';
    } else if (t.includes('power') || t.includes('electricity') || t.includes('fan') || t.includes('light') || t.includes('ups') || t.includes('generator')) {
      category = 'ELECTRICAL';
    } else if (t.includes('water') || t.includes('cooler') || t.includes('purifier') || t.includes('drinking')) {
      category = 'WATER_SUPPLY';
    } else if (t.includes('leak') || t.includes('pipe') || t.includes('washroom') || t.includes('flush') || t.includes('tap') || t.includes('basin') || t.includes('drain')) {
      category = 'PLUMBING';
    } else if (t.includes('projector') || t.includes('board') || t.includes('audio') || t.includes('speaker') || t.includes('hdmi')) {
      category = 'AUDIO_VISUAL';
    } else if (t.includes('cctv') || t.includes('camera') || t.includes('biometric') || t.includes('access') || t.includes('gate')) {
      category = 'SECURITY';
    } else if (t.includes('computer') || t.includes('lab') || t.includes('oscilloscope') || t.includes('cnc') || t.includes('workstation')) {
      category = 'LABORATORY';
    }

    const assetWhere: any = {};
    if (typeof locationId === 'string' && isValidObjectId(locationId)) {
      assetWhere.locationId = locationId;
    }

    const assets = await prisma.asset.findMany({
      where: assetWhere,
      include: { location: true, dependentOn: { include: { dependentOnAsset: true } } },
    });

    const scoredAssets = assets
      .map((a) => {
        let score = 0;
        if (a.type === category) score += 3;
        const words = a.name.toLowerCase().split(/\s+/);
        for (const w of words) {
          if (w.length > 2 && t.includes(w)) score += 4;
        }
        return { asset: a, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.asset);

    const similar = await prisma.complaint.findMany({
      where: { category },
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: { asset: { include: { location: true } } },
    });

    let potentialRootCause: string | null = null;
    if (scoredAssets.length > 0) {
      const rootDep = scoredAssets[0].dependentOn?.[0]?.dependentOnAsset;
      potentialRootCause = rootDep
        ? `Upstream ${rootDep.name} (${scoredAssets[0].location?.name || 'Campus'})`
        : `${scoredAssets[0].name} maintenance inspection`;
    }

    res.json({
      category,
      assets: scoredAssets,
      similar,
      potentialRootCause,
    });
  } catch (error) {
    console.error('Analyze error:', error);
    res.status(500).json({ error: 'Failed to analyze complaint text' });
  }
});

app.post('/api/complaints', authenticateJWT, (req: AuthenticatedRequest, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: err.message });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }

    try {
      const { title, description, category, priority, assetId, locationId } = req.body || {};
      const userId = req.user?.id || req.body?.userId;

      if (!title?.trim() || !description?.trim() || !category?.trim() || !priority?.trim()) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ error: 'Title, description, category, and priority are required.' });
      }
      if (!isValidObjectId(userId)) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ error: 'Valid user session is required.' });
      }

      let resolvedAssetId: string | null = null;
      let resolvedLocationId: string | null = isValidObjectId(locationId) ? locationId : null;

      if (assetId) {
        if (!isValidObjectId(assetId)) {
          if (req.file) fs.unlink(req.file.path, () => {});
          return res.status(400).json({ error: 'Invalid asset ID.' });
        }
        const assetRecord = await prisma.asset.findUnique({ where: { id: assetId } });
        if (!assetRecord) {
          if (req.file) fs.unlink(req.file.path, () => {});
          return res.status(404).json({ error: 'Selected asset not found.' });
        }
        resolvedAssetId = assetRecord.id;
        resolvedLocationId = resolvedLocationId || assetRecord.locationId;
      }

      const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

      const complaint = await prisma.complaint.create({
        data: {
          title: title.trim(),
          description: description.trim(),
          category: category.trim().toUpperCase(),
          priority: priority.trim().toUpperCase(),
          imageUrl,
          status: 'OPEN',
          userId,
          locationId: resolvedLocationId,
          assetId: resolvedAssetId,
        },
      });

      if (resolvedAssetId) {
        await prisma.asset.update({
          where: { id: resolvedAssetId },
          data: {
            status: priority === 'CRITICAL' || priority === 'HIGH' ? 'CRITICAL' : 'WARNING',
            failureCount: { increment: 1 },
            lastFailureDate: new Date(),
          },
        });

        const impact = await analyzeAssetDependencyImpact(
          prisma,
          resolvedAssetId,
          complaint.priority,
          complaint.category
        );

        let cluster = await prisma.problemCluster.findFirst({
          where: { rootCauseId: impact.rootAssetId, status: 'ACTIVE' },
        });

        if (!cluster) {
          cluster = await prisma.problemCluster.create({
            data: {
              rootCauseId: impact.rootAssetId,
              confidence: impact.confidence,
              status: 'ACTIVE',
              affectedStudentsCount: impact.affectedStudentsCount,
              affectedLocationsCount: impact.affectedLocationsCount,
              affectedServicesCount: impact.affectedServicesCount,
              impactSeverityScore: impact.impactSeverityScore,
              estimatedDisruptionLevel: impact.estimatedDisruptionLevel,
            },
          });
        } else {
          const clusterComplaintCount = await prisma.complaint.count({
            where: { clusterId: cluster.id, status: { not: 'RESOLVED' } },
          });
          const updatedConfidence = Math.min(98, cluster.confidence + Math.min(4, clusterComplaintCount));
          const updatedSeverity = Math.min(10, Math.max(cluster.impactSeverityScore, impact.impactSeverityScore) + 0.2);

          await prisma.problemCluster.update({
            where: { id: cluster.id },
            data: {
              confidence: updatedConfidence,
              affectedStudentsCount: Math.max(cluster.affectedStudentsCount, impact.affectedStudentsCount),
              affectedLocationsCount: Math.max(cluster.affectedLocationsCount, impact.affectedLocationsCount),
              affectedServicesCount: Math.max(cluster.affectedServicesCount, impact.affectedServicesCount),
              impactSeverityScore: Number(updatedSeverity.toFixed(1)),
              estimatedDisruptionLevel:
                updatedSeverity >= 8.5 ? 'CRITICAL' : updatedSeverity >= 6.8 ? 'HIGH' : updatedSeverity >= 4.5 ? 'MEDIUM' : 'LOW',
            },
          });
        }

        await prisma.complaint.update({
          where: { id: complaint.id },
          data: { clusterId: cluster.id },
        });
      }

      const fullComplaint = await prisma.complaint.findUnique({
        where: { id: complaint.id },
        include: {
          user: { select: { id: true, role: true, department: true, registerNumber: true, year: true, name: true } },
          location: true,
          asset: { include: { location: true } },
          cluster: true,
        },
      });

      res.status(201).json(fullComplaint);
    } catch (dbError) {
      console.error('Failed to create complaint:', dbError);
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      res.status(500).json({ error: 'Failed to create complaint' });
    }
  });
});

app.put(
  '/api/complaints/:id',
  authenticateJWT,
  authorizeRoles('STAFF', 'ADMIN'),
  async (req, res) => {
    try {
      const id = String(req.params.id || '');
      if (!isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid complaint ID.' });
      }

      const existing = await prisma.complaint.findUnique({ where: { id } });
      if (!existing) {
        return res.status(404).json({ error: 'Complaint not found.' });
      }

      const { status, resolutionNote, resolutionImageUrl, checklist, sopNotes } = req.body || {};

      if (status === 'RESOLVED') {
        if (!resolutionNote || typeof resolutionNote !== 'string' || !resolutionNote.trim()) {
          return res.status(400).json({ error: 'Final Resolution Notes are required before resolving.' });
        }

        const checklistRaw = checklist ?? existing.checklist;
        if (checklistRaw) {
          try {
            const parsed = JSON.parse(checklistRaw);
            if (Array.isArray(parsed) && parsed.some((item: any) => !item.done)) {
              return res.status(400).json({ error: 'All SOP checklist steps must be completed before resolving.' });
            }
          } catch {
            // ignore malformed legacy checklist
          }
        }
      }

      const data: any = {};
      if (status) data.status = status;
      if (checklist !== undefined) data.checklist = checklist;
      if (sopNotes !== undefined) data.sopNotes = sopNotes;
      if (resolutionNote !== undefined) data.resolutionNote = resolutionNote;

      if (status === 'RESOLVED') {
        data.resolvedAt = new Date();
        data.resolutionNote = resolutionNote.trim();
        if (resolutionImageUrl) data.resolutionImageUrl = resolutionImageUrl;
      }

      const complaint = await prisma.complaint.update({
        where: { id },
        data,
        include: {
          user: { select: { id: true, role: true, department: true, registerNumber: true, year: true, name: true } },
          location: true,
          asset: { include: { location: true } },
          cluster: { include: { complaints: true } },
        },
      });

      if (status === 'RESOLVED' && complaint.assetId) {
        const openComplaints = await prisma.complaint.count({
          where: { assetId: complaint.assetId, status: { not: 'RESOLVED' } },
        });

        if (openComplaints === 0) {
          const asset = await prisma.asset.findUnique({ where: { id: complaint.assetId } });
          await prisma.asset.update({
            where: { id: complaint.assetId },
            data: { status: asset && asset.reliabilityScore < 60 ? 'WARNING' : 'HEALTHY' },
          });
        }

        await prisma.maintenanceLog.create({
          data: {
            assetId: complaint.assetId,
            action: 'REPAIRED',
            notes: data.resolutionNote || 'Resolved via maintenance portal',
            date: new Date(),
          },
        });

        if (complaint.clusterId) {
          const openClusterComplaints = await prisma.complaint.count({
            where: { clusterId: complaint.clusterId, status: { not: 'RESOLVED' } },
          });
          if (openClusterComplaints === 0) {
            await prisma.problemCluster.update({
              where: { id: complaint.clusterId },
              data: { status: 'RESOLVED', resolvedAt: new Date() },
            });
          }
        }
      }

      res.json(complaint);
    } catch (error) {
      console.error('Error updating complaint:', error);
      res.status(500).json({ error: 'Failed to update complaint' });
    }
  }
);

// Digital Twin map data
app.get('/api/campus-map', authenticateJWT, async (_req, res) => {
  try {
    const [locations, complaints] = await Promise.all([
      prisma.location.findMany({ include: { assets: true }, orderBy: { name: 'asc' } }),
      prisma.complaint.findMany({
        where: { status: { not: 'RESOLVED' } },
        include: { asset: true },
      }),
    ]);

    const enriched = locations.map((loc) => {
      const locComplaints = complaints.filter(
        (c) => c.locationId === loc.id || c.asset?.locationId === loc.id
      );
      const { score, status } = calculateHealthWithBreakdown(loc.assets, locComplaints);
      return {
        ...loc,
        healthScore: score,
        healthStatus: status,
        activeComplaintCount: locComplaints.length,
      };
    });

    res.json(enriched);
  } catch (error) {
    console.error('Error fetching campus map:', error);
    res.status(500).json({ error: 'Failed to fetch campus map' });
  }
});

// Problem Clusters with resolved root-cause asset & dependency details
app.get('/api/clusters', authenticateJWT, async (_req, res) => {
  try {
    const [clusters, allAssets, allDeps] = await Promise.all([
      prisma.problemCluster.findMany({
        include: {
          complaints: {
            include: {
              location: true,
              asset: {
                include: {
                  location: true,
                  dependentOn: { include: { dependentOnAsset: { include: { location: true } } } },
                },
              },
            },
          },
        },
        orderBy: { impactSeverityScore: 'desc' },
      }),
      prisma.asset.findMany({ include: { location: true } }),
      prisma.assetDependency.findMany(),
    ]);

    const assetMap = new Map(allAssets.map((a) => [a.id, a]));

    const enriched = clusters.map((cluster) => {
      const rootCauseAsset = cluster.rootCauseId ? assetMap.get(cluster.rootCauseId) || null : null;

      // Build real downstream affected services & locations from AssetDependency graph
      const visited = new Set<string>();
      const queue: string[] = rootCauseAsset ? [rootCauseAsset.id] : [];
      const downstreamAssets: any[] = [];

      while (queue.length > 0) {
        const curr = queue.shift()!;
        if (visited.has(curr)) continue;
        visited.add(curr);
        const assetObj = assetMap.get(curr);
        if (assetObj) downstreamAssets.push(assetObj);
        for (const d of allDeps) {
          if (d.dependentOnId === curr && !visited.has(d.assetId)) {
            queue.push(d.assetId);
          }
        }
      }

      const affectedServices = Array.from(new Set(downstreamAssets.map((a) => a.type)));
      const affectedLocationNames = Array.from(
        new Set(downstreamAssets.map((a) => a.location?.name).filter(Boolean))
      );

      const explanation = rootCauseAsset
        ? `Dependency trace links ${cluster.complaints.length} complaint(s) to ${rootCauseAsset.name} (${rootCauseAsset.location?.name || 'Campus'}), impacting ${downstreamAssets.length} connected asset(s) across ${Math.max(1, affectedLocationNames.length)} location(s).`
        : `Correlated from ${cluster.complaints.length} reported complaint(s).`;

      return {
        ...cluster,
        rootCauseAsset,
        affectedServices,
        affectedLocationNames,
        downstreamCount: downstreamAssets.length,
        explanation,
      };
    });

    res.json(enriched);
  } catch (error) {
    console.error('Error fetching clusters:', error);
    res.status(500).json({ error: 'Failed to fetch problem clusters' });
  }
});

// Asset DNA
app.get('/api/assets/:id/dna', authenticateJWT, async (req, res) => {
  try {
    const id = String(req.params.id || '');
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid asset ID.' });
    }

    const asset = await prisma.asset.findUnique({
      where: { id },
      include: {
        maintenanceLogs: { orderBy: { date: 'desc' } },
        complaints: { orderBy: { createdAt: 'desc' } },
        // dependencies = records where dependentOnId == this asset (downstream assets relying on this one)
        dependencies: { include: { asset: { include: { location: true } } } },
        // dependentOn = records where assetId == this asset (upstream assets this one relies on)
        dependentOn: { include: { dependentOnAsset: { include: { location: true } } } },
        location: true,
      },
    });
    if (!asset) return res.status(404).json({ error: 'Asset not found' });
    res.json(asset);
  } catch (error) {
    console.error('Error fetching asset DNA:', error);
    res.status(500).json({ error: 'Failed to fetch asset DNA' });
  }
});

// Analytics & Intelligence Engine
app.get('/api/analytics', authenticateJWT, async (_req, res) => {
  try {
    const [assets, locations, complaints, activeClustersCount] = await Promise.all([
      prisma.asset.findMany({ include: { location: true } }),
      prisma.location.findMany({ include: { assets: true } }),
      prisma.complaint.findMany({
        include: {
          user: { select: { id: true, role: true, department: true, registerNumber: true, year: true, name: true } },
          location: true,
          asset: { include: { location: true } },
          cluster: true,
        },
      }),
      prisma.problemCluster.count({ where: { status: 'ACTIVE' } }),
    ]);

    const criticalAssetsCount = assets.filter(
      (a) => a.status === 'CRITICAL' || a.reliabilityScore < 60
    ).length;
    const activeComplaintsCount = complaints.filter(
      (c) => c.status === 'OPEN' || c.status === 'IN_PROGRESS'
    ).length;
    const escalatedCount = complaints.filter(
      (c) => c.escalationLevel !== 'NONE' && c.status !== 'RESOLVED'
    ).length;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const resolvedTodayCount = complaints.filter(
      (c) => c.status === 'RESOLVED' && c.resolvedAt && new Date(c.resolvedAt) >= startOfDay
    ).length;

    // Overall Health Score + Methodology
    const overallResult = calculateHealthWithBreakdown(assets, complaints);

    // Category-wise Health Scores
    const allCategories = Array.from(new Set(assets.map((a) => a.type)));
    const categoryHealth: Record<string, number> = {};
    allCategories.forEach((cat) => {
      const catAssets = assets.filter((a) => a.type === cat);
      const catComplaints = complaints.filter((c) => c.category === cat);
      categoryHealth[cat.toLowerCase()] = calculateHealthWithBreakdown(catAssets, catComplaints).score;
    });

    // Location-wise Health Scores
    const locationHealth = locations.map((loc) => {
      const locComplaints = complaints.filter(
        (c) => c.locationId === loc.id || c.asset?.locationId === loc.id
      );
      const calc = calculateHealthWithBreakdown(loc.assets, locComplaints);
      return {
        id: loc.id,
        name: loc.name,
        type: loc.type,
        score: calc.score,
        status: calc.status,
        assetCount: loc.assets.length,
        openComplaints: calc.methodology.openComplaintsCount,
      };
    });

    // Distributions from real complaints
    const byCategory = complaints.reduce((acc: Record<string, number>, c) => {
      acc[c.category] = (acc[c.category] || 0) + 1;
      return acc;
    }, {});

    const byDepartment = complaints.reduce((acc: Record<string, number>, c) => {
      const dept = c.user?.department || 'Unknown';
      acc[dept] = (acc[dept] || 0) + 1;
      return acc;
    }, {});

    const byStatus = complaints.reduce((acc: Record<string, number>, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1;
      return acc;
    }, {});

    // Real Average Resolution Time by Category (in hours)
    const resolvedWithTimes = complaints.filter((c) => c.status === 'RESOLVED' && c.resolvedAt);
    const resolutionStatsMap = new Map<string, { totalHours: number; count: number }>();
    for (const c of resolvedWithTimes) {
      const hours = Math.max(
        0.1,
        (new Date(c.resolvedAt!).getTime() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60)
      );
      const curr = resolutionStatsMap.get(c.category) || { totalHours: 0, count: 0 };
      curr.totalHours += hours;
      curr.count++;
      resolutionStatsMap.set(c.category, curr);
    }
    const resolutionTimes = Array.from(resolutionStatsMap.entries()).map(([name, v]) => ({
      name,
      hours: Number((v.totalHours / v.count).toFixed(1)),
      count: v.count,
    }));

    // Real Complaint Volume Timeline (last 7 days from actual complaints)
    const dailyMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-US', { weekday: 'short' });
      dailyMap.set(key, 0);
    }
    for (const c of complaints) {
      const diffDays = (Date.now() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays <= 7) {
        const key = new Date(c.createdAt).toLocaleDateString('en-US', { weekday: 'short' });
        if (dailyMap.has(key)) {
          dailyMap.set(key, (dailyMap.get(key) || 0) + 1);
        }
      }
    }
    const complaintTrend = Array.from(dailyMap.entries()).map(([time, vol]) => ({ time, vol }));

    // Hidden Problem Discovery
    const hiddenProblems = discoverHiddenProblems(assets, complaints, locations);

    res.json({
      health: {
        overall: overallResult.score,
        ...categoryHealth,
      },
      healthMethodology: overallResult.methodology,
      locationHealth,
      metrics: {
        activeClusters: activeClustersCount,
        criticalAssets: criticalAssetsCount,
        activeComplaints: activeComplaintsCount,
        resolvedToday: resolvedTodayCount,
        escalated: escalatedCount,
        totalComplaints: complaints.length,
        totalAssets: assets.length,
        totalLocations: locations.length,
      },
      byCategory: Object.keys(byCategory).map((k) => ({ name: k, value: byCategory[k] })),
      byDepartment: Object.keys(byDepartment).map((k) => ({ name: k, value: byDepartment[k] })),
      byStatus: Object.keys(byStatus).map((k) => ({ name: k, value: byStatus[k] })),
      resolutionTimes,
      complaintTrend,
      hiddenProblems,
    });
  } catch (error) {
    console.error('Analytics Error:', error);
    res.status(500).json({ error: 'Failed to calculate analytics' });
  }
});

// Start server after validating environment and checking DB connectivity + bootstrap
async function startServer() {
  const envStatus = validateEnvironment();
  if (envStatus.databaseConfigured) {
    try {
      await prisma.$connect();
      console.log('[db] Connected to MongoDB Atlas via Prisma.');
      await bootstrapDatabaseIfEmpty(prisma);
    } catch (err) {
      console.error(
        '[db] Failed to connect to MongoDB Atlas:',
        err instanceof Error ? err.message : err
      );
    }
  } else {
    console.error('[startup] Skipping DB connection & bootstrap because DATABASE_URL is missing.');
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

export { app, prisma, bootstrapDatabaseIfEmpty };
