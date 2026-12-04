const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const seedFeedbacks = [
  {
    uid: 'fb-seed-1',
    name: 'Sarah Jenkins',
    clientType: 'International E-commerce Brand',
    region: 'United States',
    serviceType: 'Catalog Management & SKU Data Entry',
    rating: 5,
    quote:
      'DataGalactic simplified our monthly catalog updating cycle. The turnaround was prompt, and the double-key verification caught discrepancies our internal team previously missed.',
    email: 'sarah.jenkins@example.com',
    company: 'NorthStar Retail Group',
    isPublished: true,
    status: 'published'
  },
  {
    uid: 'fb-seed-2',
    name: 'David Reynolds',
    clientType: 'Logistics & Supply Chain Firm',
    region: 'United Kingdom',
    serviceType: 'Invoice Processing & Document Conversion',
    rating: 5,
    quote:
      'Handling thousands of monthly invoice extractions became seamless once we outsourced to DataGalactic. Clean spreadsheets delivered on schedule without supervision overhead.',
    email: 'd.reynolds@example.co.uk',
    company: 'Thames Freight Logistics',
    isPublished: true,
    status: 'published'
  },
  {
    uid: 'fb-seed-3',
    name: 'Elena Rostova',
    clientType: 'Commercial Real Estate Agency',
    region: 'Europe',
    serviceType: 'Property Records & Lead Research',
    rating: 5,
    quote:
      'The team adhered strictly to our data security SOPs and confidentiality guidelines. A reliable and responsive back-office partner for ongoing data maintenance.',
    email: 'elena.rostova@example.eu',
    company: 'EuroSpace Commercial',
    isPublished: true,
    status: 'published'
  }
];

const seedEnquiries = [
  {
    uid: 'lead-seed-1',
    name: 'Marcus Vance',
    companyName: 'Apex Commerce Partners',
    email: 'marcus.vance@example.com',
    country: 'United States',
    service: 'Data Cleaning & Formatting',
    projectType: 'Monthly Retainer',
    estimatedVolume: '10,000 - 25,000 records/month',
    description:
      'Looking to standardize our vendor product feeds and remove duplicate SKUs across three Shopify storefronts.',
    phone: '+1 415 555 0192',
    status: 'New Lead'
  },
  {
    uid: 'lead-seed-2',
    name: 'Claire Beaumont',
    companyName: 'Meridian Financial Advisory',
    email: 'c.beaumont@example.co.uk',
    country: 'United Kingdom',
    service: 'PDF & Document Conversion',
    projectType: 'One-time Project',
    estimatedVolume: '5,000 scanned PDF pages',
    description:
      'Require structured Excel extraction from quarterly archival statements with double-key QA validation.',
    phone: '+44 20 7946 0921',
    status: 'Under Review'
  }
];

async function main() {
  if (!process.env.MYSQL_URL) {
    throw new Error('MYSQL_URL is missing. Set MYSQL_URL in Backend/.env before running Prisma seed.');
  }

  console.log('[Prisma Seed] Seeding published client testimonials...');
  for (const fb of seedFeedbacks) {
    await prisma.feedback.upsert({
      where: { uid: fb.uid },
      update: {
        name: fb.name,
        clientType: fb.clientType,
        region: fb.region,
        serviceType: fb.serviceType,
        rating: fb.rating,
        quote: fb.quote,
        email: fb.email,
        company: fb.company,
        isPublished: fb.isPublished,
        status: fb.status
      },
      create: fb
    });
  }

  const existingEnquiryCount = await prisma.enquiry.count();
  if (existingEnquiryCount === 0) {
    console.log('[Prisma Seed] Enquiries table is empty. Seeding sample demo enquiries...');
    for (const eq of seedEnquiries) {
      await prisma.enquiry.upsert({
        where: { uid: eq.uid },
        update: {},
        create: eq
      });
    }
  } else {
    console.log(`[Prisma Seed] Skipping demo enquiries (${existingEnquiryCount} existing record(s) found).`);
  }

  console.log('[Prisma Seed] Seeding completed successfully!');
}

main()
  .catch((err) => {
    console.error('[Prisma Seed Error]:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
