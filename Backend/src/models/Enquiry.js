const { getStatus, getPrisma } = require('../config/db');

// Fallback in-memory store if MySQL is offline
const memoryStore = [];

function mapRowToEnquiry(row) {
  if (!row) return null;
  const enquiry = {
    _id: row.uid || String(row.id),
    id: row.id,
    name: row.name,
    companyName: row.companyName,
    email: row.email,
    country: row.country,
    service: row.service,
    projectType: row.projectType,
    estimatedVolume: row.estimatedVolume,
    description: row.description,
    phone: row.phone || '',
    status: row.status,
    adminNotes: row.adminNotes || '',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };

  if (row.file_originalName) {
    enquiry.file = {
      originalName: row.file_originalName,
      storedName: row.file_storedName,
      mimeType: row.file_mimeType,
      size: row.file_size,
      path: row.file_path
    };
  }

  return enquiry;
}

function buildIdFilter(id) {
  const numericId = /^\d+$/.test(String(id)) ? Number(id) : null;
  if (numericId !== null) {
    return {
      OR: [{ uid: String(id) }, { id: numericId }]
    };
  }
  return { uid: String(id) };
}

const Enquiry = {
  create: async (data) => {
    const uid = data._id || `lead-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const prisma = getPrisma();

    if (getStatus() && prisma) {
      const file = data.file || {};
      const created = await prisma.enquiry.create({
        data: {
          uid,
          name: data.name,
          companyName: data.companyName,
          email: data.email,
          country: data.country,
          service: data.service,
          projectType: data.projectType || 'One-time Project',
          estimatedVolume: data.estimatedVolume || 'Not specified',
          description: data.description,
          phone: data.phone || '',
          status: data.status || 'New Lead',
          adminNotes: data.adminNotes || null,
          file_originalName: file.originalName || null,
          file_storedName: file.storedName || null,
          file_mimeType: file.mimeType || null,
          file_size: file.size || null,
          file_path: file.path || null
        }
      });
      return mapRowToEnquiry(created);
    }

    const record = {
      _id: uid,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
      status: data.status || 'New Lead'
    };
    memoryStore.unshift(record);
    return record;
  },

  find: (query = {}) => {
    const executeQuery = async () => {
      const prisma = getPrisma();
      if (getStatus() && prisma) {
        const where = {};

        if (query.status && query.status !== 'all') {
          where.status = query.status;
        }
        if (query._search && String(query._search).trim()) {
          const searchVal = String(query._search).trim();
          where.OR = [
            { name: { contains: searchVal } },
            { companyName: { contains: searchVal } },
            { email: { contains: searchVal } },
            { service: { contains: searchVal } }
          ];
        }

        const rows = await prisma.enquiry.findMany({
          where,
          orderBy: { createdAt: 'desc' }
        });
        return rows.map(mapRowToEnquiry);
      }

      return memoryStore;
    };

    return {
      sort: () => ({
        lean: executeQuery
      }),
      lean: executeQuery,
      then: (resolve, reject) => executeQuery().then(resolve, reject)
    };
  },

  findByIdAndUpdate: async (id, updateData) => {
    const prisma = getPrisma();
    if (getStatus() && prisma) {
      const existing = await prisma.enquiry.findFirst({
        where: buildIdFilter(id)
      });
      if (!existing) return null;

      const data = {};
      if (updateData.status !== undefined) data.status = updateData.status;
      if (updateData.adminNotes !== undefined) data.adminNotes = updateData.adminNotes;

      if (Object.keys(data).length === 0) {
        return mapRowToEnquiry(existing);
      }

      const updated = await prisma.enquiry.update({
        where: { id: existing.id },
        data
      });
      return mapRowToEnquiry(updated);
    }

    const idx = memoryStore.findIndex(
      (item) => String(item._id) === String(id) || String(item.id) === String(id)
    );
    if (idx !== -1) {
      if (updateData.status) memoryStore[idx].status = updateData.status;
      if (updateData.adminNotes !== undefined) memoryStore[idx].adminNotes = updateData.adminNotes;
      memoryStore[idx].updatedAt = new Date();
      return memoryStore[idx];
    }

    return null;
  },

  findByIdAndDelete: async (id) => {
    const prisma = getPrisma();
    if (getStatus() && prisma) {
      const result = await prisma.enquiry.deleteMany({
        where: buildIdFilter(id)
      });
      return result.count > 0;
    }

    const idx = memoryStore.findIndex(
      (item) => String(item._id) === String(id) || String(item.id) === String(id)
    );
    if (idx !== -1) {
      memoryStore.splice(idx, 1);
      return true;
    }

    return false;
  },

  countDocuments: async () => {
    const prisma = getPrisma();
    if (getStatus() && prisma) {
      return prisma.enquiry.count();
    }
    return memoryStore.length;
  }
};

module.exports = {
  Enquiry,
  memoryStore
};
