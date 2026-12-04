const { getStatus, getPrisma } = require('../config/db');

// Fallback in-memory store initialized with default published testimonials
const feedbackMemoryStore = [
  {
    _id: 'fb-seed-1',
    name: 'Sarah Jenkins',
    clientType: 'International E-commerce Brand',
    region: 'United States',
    serviceType: 'Catalog Management & SKU Data Entry',
    rating: 5,
    quote:
      'DataGalactic simplified our monthly catalog updating cycle. The turnaround was prompt, and the double-key verification caught discrepancies our internal team previously missed.',
    isPublished: true,
    status: 'published',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  },
  {
    _id: 'fb-seed-2',
    name: 'David Reynolds',
    clientType: 'Logistics & Supply Chain Firm',
    region: 'United Kingdom',
    serviceType: 'Invoice Processing & Document Conversion',
    rating: 5,
    quote:
      'Handling thousands of monthly invoice extractions became seamless once we outsourced to DataGalactic. Clean spreadsheets delivered on schedule without supervision overhead.',
    isPublished: true,
    status: 'published',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
  },
  {
    _id: 'fb-seed-3',
    name: 'Elena Rostova',
    clientType: 'Commercial Real Estate Agency',
    region: 'Europe',
    serviceType: 'Property Records & Lead Research',
    rating: 5,
    quote:
      'The team adhered strictly to our data security SOPs and confidentiality guidelines. A reliable and responsive back-office partner for ongoing data maintenance.',
    isPublished: true,
    status: 'published',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  }
];

function mapRowToFeedback(row) {
  if (!row) return null;
  return {
    _id: row.uid || String(row.id),
    id: row.id,
    name: row.name,
    clientType: row.clientType,
    region: row.region,
    serviceType: row.serviceType,
    rating: row.rating,
    quote: row.quote,
    email: row.email || '',
    company: row.company || '',
    isPublished: Boolean(row.isPublished),
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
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

const Feedback = {
  create: async (data) => {
    const uid = data._id || `fb-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const prisma = getPrisma();

    if (getStatus() && prisma) {
      const created = await prisma.feedback.create({
        data: {
          uid,
          name: data.name,
          clientType: data.clientType || 'Corporate Client',
          region: data.region || 'Global',
          serviceType: data.serviceType || 'Data Support Services',
          rating: data.rating || 5,
          quote: data.quote,
          email: data.email || '',
          company: data.company || '',
          isPublished: Boolean(data.isPublished),
          status: data.status || 'pending'
        }
      });
      return mapRowToFeedback(created);
    }

    const record = {
      _id: uid,
      ...data,
      isPublished: Boolean(data.isPublished),
      status: data.status || 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    feedbackMemoryStore.unshift(record);
    return record;
  },

  find: (query = {}) => {
    const executeQuery = async () => {
      const prisma = getPrisma();
      if (getStatus() && prisma) {
        const where = {};

        if (query.isPublished !== undefined) {
          where.isPublished = Boolean(query.isPublished);
        }
        if (query.status && query.status !== 'all') {
          where.status = query.status;
        }
        if (query._search && String(query._search).trim()) {
          const searchVal = String(query._search).trim();
          where.OR = [
            { name: { contains: searchVal } },
            { company: { contains: searchVal } },
            { quote: { contains: searchVal } },
            { clientType: { contains: searchVal } }
          ];
        }

        const rows = await prisma.feedback.findMany({
          where,
          orderBy: { createdAt: 'desc' }
        });
        return rows.map(mapRowToFeedback);
      }

      let list = [...feedbackMemoryStore];
      if (query.isPublished !== undefined) {
        list = list.filter((item) => item.isPublished === query.isPublished);
      }
      if (query.status && query.status !== 'all') {
        list = list.filter((item) => item.status === query.status);
      }
      return list;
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
      const existing = await prisma.feedback.findFirst({
        where: buildIdFilter(id)
      });
      if (!existing) return null;

      const data = {};
      if (updateData.isPublished !== undefined) data.isPublished = Boolean(updateData.isPublished);
      if (updateData.status !== undefined) data.status = updateData.status;

      if (Object.keys(data).length === 0) {
        return mapRowToFeedback(existing);
      }

      const updated = await prisma.feedback.update({
        where: { id: existing.id },
        data
      });
      return mapRowToFeedback(updated);
    }

    const idx = feedbackMemoryStore.findIndex(
      (item) => String(item._id) === String(id) || String(item.id) === String(id)
    );
    if (idx !== -1) {
      if (updateData.isPublished !== undefined) feedbackMemoryStore[idx].isPublished = updateData.isPublished;
      if (updateData.status !== undefined) feedbackMemoryStore[idx].status = updateData.status;
      feedbackMemoryStore[idx].updatedAt = new Date();
      return feedbackMemoryStore[idx];
    }

    return null;
  },

  findByIdAndDelete: async (id) => {
    const prisma = getPrisma();
    if (getStatus() && prisma) {
      const result = await prisma.feedback.deleteMany({
        where: buildIdFilter(id)
      });
      return result.count > 0;
    }

    const idx = feedbackMemoryStore.findIndex(
      (item) => String(item._id) === String(id) || String(item.id) === String(id)
    );
    if (idx !== -1) {
      feedbackMemoryStore.splice(idx, 1);
      return true;
    }

    return false;
  },

  countDocuments: async () => {
    const prisma = getPrisma();
    if (getStatus() && prisma) {
      return prisma.feedback.count();
    }
    return feedbackMemoryStore.length;
  }
};

module.exports = {
  Feedback,
  feedbackMemoryStore
};
