import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import multer from 'multer';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.use('/uploads', express.static(uploadDir));

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/[^a-zA-Z0-9.]/g, ''));
  }
});

const fileFilter = (req: any, file: any, cb: any) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPG, JPEG, PNG, and WEBP are allowed.'), false);
  }
};

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter
});

const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.get('/', (req, res) => {
  res.send('Campus Intelligence API is running successfully!');
});

// Users
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany();
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: username },
          { email: `${username}@campus.com` },
          { registerNumber: username },
          { name: username }
        ]
      }
    });

    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Assets & Locations
app.get('/api/locations', async (req, res) => {
  const locs = await prisma.location.findMany({ include: { assets: true } });
  res.json(locs);
});

app.get('/api/assets', async (req, res) => {
  const assets = await prisma.asset.findMany({ include: { location: true } });
  res.json(assets);
});

// Complaints
app.get('/api/complaints', async (req, res) => {
  const userReq = (req as any).user;
  const whereClause = userReq?.role === 'STUDENT' ? { userId: userReq.id } : {};

  const complaints = await prisma.complaint.findMany({
    where: whereClause,
    include: { user: { select: { id: true, role: true, department: true, registerNumber: true, year: true, name: true } }, asset: { include: { location: true } }, cluster: true },
    orderBy: { createdAt: 'desc' }
  });
  res.json(complaints);
});

app.get('/api/complaints/:id', async (req, res) => {
  const complaint = await prisma.complaint.findUnique({
    where: { id: req.params.id },
    include: { user: { select: { id: true, role: true, department: true, registerNumber: true, year: true, name: true } }, asset: { include: { location: true, dependentOn: { include: { dependentOnAsset: true } } } }, cluster: true },
  });
  res.json(complaint);
});

app.post('/api/complaints/analyze', async (req, res) => {
  const { text } = req.body;
  if (!text) return res.json({ assets: [], category: null, similar: [] });
  
  const t = text.toLowerCase();
  let category = 'INFRASTRUCTURE';
  if (t.includes('wifi') || t.includes('network') || t.includes('internet') || t.includes('printer') || t.includes('biometric')) category = 'NETWORK';
  if (t.includes('power') || t.includes('electricity') || t.includes('fan') || t.includes('generator')) category = 'ELECTRICAL';
  if (t.includes('water') || t.includes('cooler') || t.includes('purifier')) category = 'WATER_SUPPLY';
  if (t.includes('leak') || t.includes('pipe') || t.includes('washroom') || t.includes('flush')) category = 'PLUMBING';
  if (t.includes('projector') || t.includes('board') || t.includes('audio')) category = 'AUDIO_VISUAL';
  if (t.includes('cctv') || t.includes('camera') || t.includes('access')) category = 'SECURITY';
  if (t.includes('computer') || t.includes('lab eq')) category = 'LABORATORY';

  // Find assets
  const assets = await prisma.asset.findMany({ include: { dependentOn: { include: { dependentOnAsset: true } } } });
  const matchedAssets = assets.filter(a => t.includes(a.type.toLowerCase()) || t.includes(a.name.toLowerCase())).slice(0, 3);

  // Similar complaints
  const similar = await prisma.complaint.findMany({
    where: { category },
    take: 3
  });

  let potentialRootCause = null;
  if (matchedAssets.length > 0) {
    const rootDep = matchedAssets[0].dependentOn?.[0]?.dependentOnAsset;
    if (rootDep) {
      potentialRootCause = `${rootDep.name} Failure`;
    } else {
      potentialRootCause = `${matchedAssets[0].name} Maintenance Required`;
    }
  }

  res.json({
    category,
    assets: matchedAssets,
    similar,
    potentialRootCause
  });
});

app.post('/api/complaints', (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: err.message });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }

    try {
      const { title, description, category, priority, assetId, userId } = req.body;
      const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
      
      const complaint = await prisma.complaint.create({
        data: {
          title, description, category, priority, imageUrl,
          status: 'OPEN',
          userId: userId,
          assetId: assetId || null
        }
      });

      if (assetId) {
        await prisma.asset.update({
          where: { id: assetId },
          data: { status: priority === 'CRITICAL' || priority === 'HIGH' ? 'CRITICAL' : 'WARNING', failureCount: { increment: 1 }, lastFailureDate: new Date() }
        });

        let currentAssetId = assetId;
        let rootAssetId = assetId;
        let maxDepth = 0;
        const visited = new Set<string>();

        while (currentAssetId && !visited.has(currentAssetId)) {
          visited.add(currentAssetId);
          const asset = await prisma.asset.findUnique({ where: { id: currentAssetId }, include: { dependentOn: true } });
          if (asset && asset.dependentOn.length > 0) {
            currentAssetId = asset.dependentOn[0].dependentOnId;
            rootAssetId = currentAssetId;
            maxDepth++;
          } else {
            break;
          }
        }

        let cluster = await prisma.problemCluster.findFirst({
          where: { rootCauseId: rootAssetId, status: 'ACTIVE' }
        });

        let affectedCount = 0;
        const getAffected = async (id: string) => {
          affectedCount++;
          const deps = await prisma.assetDependency.findMany({ where: { dependentOnId: id } });
          for (const dep of deps) {
            if (!visited.has(dep.assetId)) {
              visited.add(dep.assetId);
              await getAffected(dep.assetId);
            }
          }
        };
        visited.clear();
        await getAffected(rootAssetId);

        const affectedStudentsCount = affectedCount * (category === 'WATER_SUPPLY' || category === 'ELECTRICAL' ? 300 : category === 'NETWORK' ? 150 : 50);
        const affectedLocationsCount = Math.max(1, Math.floor(affectedCount / 2));
        const affectedServicesCount = affectedCount;

        let impactSeverityScore = priority === 'CRITICAL' ? 9.5 : priority === 'HIGH' ? 8.0 : priority === 'MEDIUM' ? 6.0 : 4.0;
        if (affectedCount > 3) impactSeverityScore = Math.min(10, impactSeverityScore + (affectedCount * 0.2));
        
        const estimatedDisruptionLevel = impactSeverityScore >= 9 ? 'CRITICAL' : impactSeverityScore >= 7.5 ? 'HIGH' : impactSeverityScore >= 5 ? 'MEDIUM' : 'LOW';

        if (!cluster) {
          cluster = await prisma.problemCluster.create({
            data: {
              rootCauseId: rootAssetId, confidence: 92.5 + Math.min(5, maxDepth), status: 'ACTIVE',
              affectedStudentsCount, affectedLocationsCount, affectedServicesCount,
              impactSeverityScore, estimatedDisruptionLevel
            }
          });
        } else {
          await prisma.problemCluster.update({
            where: { id: cluster.id },
            data: {
              affectedStudentsCount: cluster.affectedStudentsCount + Math.floor(affectedStudentsCount * 0.1),
              impactSeverityScore: Math.min(10, cluster.impactSeverityScore + 0.1)
            }
          });
        }

        await prisma.complaint.update({
          where: { id: complaint.id },
          data: { clusterId: cluster.id }
        });
      }

      res.json(complaint);
    } catch (dbError) {
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      res.status(500).json({ error: 'Failed to create complaint' });
    }
  });
});

app.put('/api/complaints/:id', async (req, res) => {
  const { status, resolutionNote, resolutionImageUrl, checklist } = req.body;
  
  const data: any = {};
  if (status) data.status = status;
  if (checklist) data.checklist = checklist;
  if (status === 'RESOLVED') {
    data.resolvedAt = new Date();
    data.resolutionNote = resolutionNote;
    if (resolutionImageUrl) data.resolutionImageUrl = resolutionImageUrl;
  }

  const complaint = await prisma.complaint.update({
    where: { id: req.params.id },
    data,
    include: { asset: true, cluster: { include: { complaints: true } } }
  });

  if (status === 'RESOLVED' && complaint.assetId) {
    const openComplaints = await prisma.complaint.count({
      where: { assetId: complaint.assetId, status: { not: 'RESOLVED' } }
    });

    if (openComplaints === 0) {
      await prisma.asset.update({
        where: { id: complaint.assetId },
        data: { status: 'HEALTHY' }
      });
    }

    await prisma.maintenanceLog.create({
      data: {
        assetId: complaint.assetId,
        action: 'REPAIRED',
        notes: resolutionNote || 'Resolved via complaint portal',
        date: new Date()
      }
    });

    if (complaint.clusterId) {
      const openClusterComplaints = await prisma.complaint.count({
        where: { clusterId: complaint.clusterId, status: { not: 'RESOLVED' } }
      });
      if (openClusterComplaints === 0) {
        await prisma.problemCluster.update({
          where: { id: complaint.clusterId },
          data: { status: 'RESOLVED', resolvedAt: new Date() }
        });
      }
    }
  }

  res.json(complaint);
});

// Get Digital Twin map data
app.get('/api/campus-map', async (req, res) => {
  const locations = await prisma.location.findMany({ include: { assets: true } });
  res.json(locations);
});

// Clusters
app.get('/api/clusters', async (req, res) => {
  const clusters = await prisma.problemCluster.findMany({
    include: { complaints: { include: { asset: { include: { location: true } } } } },
    orderBy: { impactSeverityScore: 'desc' }
  });
  res.json(clusters);
});

// Asset DNA
app.get('/api/assets/:id/dna', async (req, res) => {
  const asset = await prisma.asset.findUnique({
    where: { id: req.params.id },
    include: {
      maintenanceLogs: { orderBy: { date: 'desc' } },
      complaints: { orderBy: { createdAt: 'desc' } },
      dependencies: { include: { dependentOnAsset: true } },
      dependentOn: { include: { asset: true } },
      location: true
    }
  });
  if (!asset) return res.status(404).json({ error: 'Not found' });
  res.json(asset);
});

// Analytics
app.get('/api/analytics', async (req, res) => {
  try {
    const assets = await prisma.asset.findMany();
    const complaints = await prisma.complaint.findMany({ include: { user: true, asset: { include: { location: true } }, cluster: true } });
    
    // Number of unique Problem Groups with ACTIVE status
    const activeClustersCount = await prisma.problemCluster.count({
      where: { status: 'ACTIVE' }
    });

    // Critical Assets = Status == CRITICAL OR Reliability Score < 60
    const criticalAssetsCount = assets.filter(a => a.status === 'CRITICAL' || a.reliabilityScore < 60).length;

    const activeComplaintsCount = complaints.filter(c => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length;

    const escalatedCount = complaints.filter(c => c.escalationLevel !== 'NONE' && c.status !== 'RESOLVED').length;
    
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const resolvedTodayCount = complaints.filter(c => c.status === 'RESOLVED' && c.resolvedAt && new Date(c.resolvedAt) >= startOfDay).length;

    // Dynamic Health Calculation
    const calculateHealth = (assetList: any[], relevantComplaints: any[]) => {
      const openComps = relevantComplaints.filter(c => c.status === 'OPEN' || c.status === 'IN_PROGRESS');
      const criticalAssets = assetList.filter(a => a.status === 'CRITICAL');
      const poorRelAssets = assetList.filter(a => a.reliabilityScore < 60);

      if (openComps.length === 0 && criticalAssets.length === 0 && poorRelAssets.length === 0) {
        return 100;
      }

      let penalty = 0;

      // Penalize for active complaints based on priority and ripple impact
      openComps.forEach(c => {
        if (c.priority === 'CRITICAL') penalty += 7.5;
        else if (c.priority === 'HIGH') penalty += 3.5;
        else if (c.priority === 'MEDIUM') penalty += 1.5;
        else penalty += 0.5; // LOW

        if (c.cluster && c.cluster.impactSeverityScore) {
          penalty += (c.cluster.impactSeverityScore * 0.2);
        }
      });

      // Penalize for critical or poor reliability assets
      penalty += (criticalAssets.length * 2.0);
      penalty += (poorRelAssets.length * 1.0);

      // Dampen the penalty for very high complaint volumes so it reduces gradually
      let finalPenalty = penalty;
      if (penalty > 20) {
        finalPenalty = 20 + (penalty - 20) * 0.5; // Slower reduction after 20%
      }

      let score = 100 - finalPenalty;
      return Math.max(0, Math.min(100, Math.round(score)));
    };

    // Extract all unique categories dynamically
    const allCategories = Array.from(new Set(assets.map(a => a.type)));
    
    const categoryHealth: Record<string, number> = {};
    allCategories.forEach(cat => {
      const catAssets = assets.filter(a => a.type === cat);
      const catComplaints = complaints.filter(c => c.category === cat);
      categoryHealth[cat.toLowerCase()] = calculateHealth(catAssets, catComplaints);
    });

    const overallHealth = calculateHealth(assets, complaints);

    const byCategory = complaints.reduce((acc: any, c) => {
      acc[c.category] = (acc[c.category] || 0) + 1;
      return acc;
    }, {});

    const byDepartment = complaints.reduce((acc: any, c) => {
      const dept = c.user?.department || 'Unknown';
      acc[dept] = (acc[dept] || 0) + 1;
      return acc;
    }, {});

    const byStatus = complaints.reduce((acc: any, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1;
      return acc;
    }, {});

    res.json({
      health: {
        overall: overallHealth,
        ...categoryHealth
      },
      metrics: {
        activeClusters: activeClustersCount,
        criticalAssets: criticalAssetsCount,
        activeComplaints: activeComplaintsCount,
        resolvedToday: resolvedTodayCount,
        escalated: escalatedCount
      },
      byCategory: Object.keys(byCategory).map(k => ({ name: k, value: byCategory[k] })),
      byDepartment: Object.keys(byDepartment).map(k => ({ name: k, value: byDepartment[k] })),
      byStatus: Object.keys(byStatus).map(k => ({ name: k, value: byStatus[k] }))
    });
  } catch (error) {
    console.error('Analytics Error:', error);
    res.status(500).json({ error: 'Failed to calculate analytics' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
