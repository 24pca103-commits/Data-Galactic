-- DataGalactic Hostinger MySQL / phpMyAdmin Setup & Seed Script
-- Generated from Backend/prisma/schema.prisma and Backend/prisma/seed.js

-- 1. Create enquiries table if it does not exist
CREATE TABLE IF NOT EXISTS `enquiries` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `_id` VARCHAR(64) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `companyName` VARCHAR(120) NOT NULL,
    `email` VARCHAR(120) NOT NULL,
    `country` VARCHAR(80) NOT NULL,
    `service` VARCHAR(100) NOT NULL,
    `projectType` VARCHAR(80) NOT NULL DEFAULT 'One-time Project',
    `estimatedVolume` VARCHAR(100) NOT NULL DEFAULT 'Not specified',
    `description` TEXT NOT NULL,
    `phone` VARCHAR(30) NOT NULL DEFAULT '',
    `status` VARCHAR(50) NOT NULL DEFAULT 'New Lead',
    `adminNotes` TEXT NULL,
    `file_originalName` VARCHAR(255) NULL,
    `file_storedName` VARCHAR(255) NULL,
    `file_mimeType` VARCHAR(100) NULL,
    `file_size` INTEGER NULL,
    `file_path` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `enquiries__id_key`(`_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 2. Create feedbacks table if it does not exist
CREATE TABLE IF NOT EXISTS `feedbacks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `_id` VARCHAR(64) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `clientType` VARCHAR(120) NOT NULL DEFAULT 'Corporate Client',
    `region` VARCHAR(80) NOT NULL DEFAULT 'Global',
    `serviceType` VARCHAR(120) NOT NULL DEFAULT 'Data Support Services',
    `rating` INTEGER NOT NULL DEFAULT 5,
    `quote` TEXT NOT NULL,
    `email` VARCHAR(120) NOT NULL DEFAULT '',
    `company` VARCHAR(120) NOT NULL DEFAULT '',
    `isPublished` BOOLEAN NOT NULL DEFAULT false,
    `status` VARCHAR(50) NOT NULL DEFAULT 'pending',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `feedbacks__id_key`(`_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 3. Upsert published client testimonials
INSERT INTO `feedbacks` (`_id`, `name`, `clientType`, `region`, `serviceType`, `rating`, `quote`, `email`, `company`, `isPublished`, `status`, `createdAt`, `updatedAt`)
VALUES
  ('fb-seed-1', 'Sarah Jenkins', 'International E-commerce Brand', 'United States', 'Catalog Management & SKU Data Entry', 5, 'DataGalactic simplified our monthly catalog updating cycle. The turnaround was prompt, and the double-key verification caught discrepancies our internal team previously missed.', 'sarah.jenkins@example.com', 'NorthStar Retail Group', 1, 'published', NOW(3), NOW(3)),
  ('fb-seed-2', 'David Reynolds', 'Logistics & Supply Chain Firm', 'United Kingdom', 'Invoice Processing & Document Conversion', 5, 'Handling thousands of monthly invoice extractions became seamless once we outsourced to DataGalactic. Clean spreadsheets delivered on schedule without supervision overhead.', 'd.reynolds@example.co.uk', 'Thames Freight Logistics', 1, 'published', NOW(3), NOW(3)),
  ('fb-seed-3', 'Elena Rostova', 'Commercial Real Estate Agency', 'Europe', 'Property Records & Lead Research', 5, 'The team adhered strictly to our data security SOPs and confidentiality guidelines. A reliable and responsive back-office partner for ongoing data maintenance.', 'elena.rostova@example.eu', 'EuroSpace Commercial', 1, 'published', NOW(3), NOW(3))
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `clientType` = VALUES(`clientType`),
  `region` = VALUES(`region`),
  `serviceType` = VALUES(`serviceType`),
  `rating` = VALUES(`rating`),
  `quote` = VALUES(`quote`),
  `email` = VALUES(`email`),
  `company` = VALUES(`company`),
  `isPublished` = VALUES(`isPublished`),
  `status` = VALUES(`status`),
  `updatedAt` = NOW(3);

-- 4. Insert sample demo enquiries (skips duplicates safely)
INSERT IGNORE INTO `enquiries` (`_id`, `name`, `companyName`, `email`, `country`, `service`, `projectType`, `estimatedVolume`, `description`, `phone`, `status`, `createdAt`, `updatedAt`)
VALUES
  ('lead-seed-1', 'Marcus Vance', 'Apex Commerce Partners', 'marcus.vance@example.com', 'United States', 'Data Cleaning & Formatting', 'Monthly Retainer', '10,000 - 25,000 records/month', 'Looking to standardize our vendor product feeds and remove duplicate SKUs across three Shopify storefronts.', '+1 415 555 0192', 'New Lead', NOW(3), NOW(3)),
  ('lead-seed-2', 'Claire Beaumont', 'Meridian Financial Advisory', 'c.beaumont@example.co.uk', 'United Kingdom', 'PDF & Document Conversion', 'One-time Project', '5,000 scanned PDF pages', 'Require structured Excel extraction from quarterly archival statements with double-key QA validation.', '+44 20 7946 0921', 'Under Review', NOW(3), NOW(3));
