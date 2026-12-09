-- ============================================================================
-- PillowWorld E-Commerce Database Schema
-- Target: MySQL 8.0+ / MariaDB 10.4+ (XAMPP / phpMyAdmin compatible)
-- Safety: Uses IF NOT EXISTS and INSERT IGNORE; never drops or truncates data.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `shopsphere_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `shopsphere_db`;

-- ----------------------------------------------------------------------------
-- 1. users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'customer') NOT NULL DEFAULT 'customer',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role_created` (`role`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 1b. password_reset_tokens
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT(20) UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_password_reset_hash` (`token_hash`),
  KEY `idx_password_reset_user` (`user_id`),
  KEY `idx_password_reset_expiry` (`expires_at`),
  CONSTRAINT `fk_password_reset_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(80) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `description` VARCHAR(500) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_name` (`name`),
  UNIQUE KEY `uq_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. products
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `products` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` BIGINT(20) UNSIGNED NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `description` TEXT NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `discount_price` DECIMAL(10, 2) DEFAULT NULL,
  `images` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`images`)),
  `stock_quantity` INT(10) UNSIGNED NOT NULL DEFAULT 0,
  `rating` DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
  `rating_count` INT(10) UNSIGNED NOT NULL DEFAULT 0,
  `sales_count` INT(10) UNSIGNED NOT NULL DEFAULT 0,
  `featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_products_category_active` (`category_id`, `is_active`),
  KEY `idx_products_price` (`price`),
  KEY `idx_products_featured` (`featured`, `is_active`),
  FULLTEXT KEY `ft_products_search` (`name`, `description`),
  CONSTRAINT `fk_products_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON UPDATE CASCADE,
  CONSTRAINT `chk_products_price` CHECK (`price` > 0),
  CONSTRAINT `chk_products_discount` CHECK (`discount_price` IS NULL OR (`discount_price` > 0 AND `discount_price` < `price`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. cart_items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cart_items` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT(20) UNSIGNED NOT NULL,
  `product_id` BIGINT(20) UNSIGNED NOT NULL,
  `quantity` INT(10) UNSIGNED NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_user_product` (`user_id`, `product_id`),
  KEY `idx_cart_product` (`product_id`),
  CONSTRAINT `fk_cart_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_cart_quantity` CHECK (`quantity` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. addresses
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `addresses` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT(20) UNSIGNED NOT NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `address_line1` VARCHAR(255) NOT NULL,
  `address_line2` VARCHAR(255) NOT NULL DEFAULT '',
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL,
  `postal_code` VARCHAR(20) NOT NULL,
  `country` VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_addresses_user` (`user_id`),
  CONSTRAINT `fk_addresses_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. orders
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `orders` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT(20) UNSIGNED NOT NULL,
  `address_id` BIGINT(20) UNSIGNED NOT NULL,
  `subtotal` DECIMAL(10, 2) NOT NULL,
  `shipping_fee` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(10, 2) NOT NULL,
  `status` ENUM('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_orders_user_created` (`user_id`, `created_at`),
  KEY `idx_orders_status_created` (`status`, `created_at`),
  KEY `fk_orders_address` (`address_id`),
  CONSTRAINT `fk_orders_address`
    FOREIGN KEY (`address_id`) REFERENCES `addresses` (`id`)
    ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. order_items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT(20) UNSIGNED NOT NULL,
  `product_id` BIGINT(20) UNSIGNED DEFAULT NULL,
  `product_name` VARCHAR(180) NOT NULL,
  `quantity` INT(10) UNSIGNED NOT NULL,
  `unit_price` DECIMAL(10, 2) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `idx_order_items_product` (`product_id`),
  CONSTRAINT `fk_order_items_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_order_items_quantity` CHECK (`quantity` > 0),
  CONSTRAINT `chk_order_items_price` CHECK (`unit_price` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. payments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT(20) UNSIGNED NOT NULL,
  `method` ENUM('COD') NOT NULL DEFAULT 'COD',
  `status` ENUM('pending', 'paid', 'cancelled', 'failed') NOT NULL DEFAULT 'pending',
  `amount` DECIMAL(10, 2) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_order` (`order_id`),
  CONSTRAINT `fk_payments_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Initial Seed Data (Idempotent via INSERT IGNORE)
-- Note: Admin user is NEVER hardcoded here; provision via `npm run seed:admin`
-- ============================================================================

INSERT IGNORE INTO `categories` (`id`, `name`, `slug`, `description`) VALUES
  (1, 'Memory Foam Pillows', 'memory-foam-pillows', 'Ergonomic slow-rebound memory foam pillows crafted for deep cervical support.'),
  (2, 'Orthopedic & Cervical', 'orthopedic-cervical', 'Contoured orthopedic pillows engineered for neck, spine, and hip alignment.'),
  (3, 'Throw & Decor Cushions', 'throw-decor-cushions', 'Modern geometric, floral, and printed throw cushions for living spaces.'),
  (4, 'Travel & Nap Pillows', 'travel-nap-pillows', 'Compact airplane, car, and office nap pillows for comfort on the go.');

INSERT IGNORE INTO `products` (
  `id`, `category_id`, `name`, `description`, `price`, `discount_price`, `images`,
  `stock_quantity`, `rating`, `rating_count`, `sales_count`, `featured`, `is_active`
) VALUES
  (1, 1, 'Printed Memory Foam Brief Modern Throw Pillow Case',
   'Designed with high-density slow-rebound memory foam and a minimalist woven outer cover. Adapts effortlessly to head and shoulder contours while keeping airflow cool through the night.',
   42.00, 34.00, '["/img/single_product_1.png","/img/product_details/prodect_details_1.png","/img/product_details/prodect_details_2.png"]',
   28, 4.85, 142, 180, 1, 1),
  (2, 3, 'Geometric Striped Flower Home Classy Decor Cushion',
   'Elevate your sofa or reading nook with our Geometric Striped Flower cushion. Stuffed with plush hypoallergenic microfiber and wrapped in a durable textured cotton-linen blend.',
   35.00, 28.00, '["/img/single_product_2.png","/img/product/product_list_2.png","/img/product_details/prodect_details_3.png"]',
   24, 4.75, 96, 130, 1, 1),
  (3, 1, 'Foam Filling Cotton Slow Rebound Sleep Pillow',
   'Combines the airy loft of brushed cotton with pressure-relieving slow-rebound memory foam. Ideal for side and back sleepers seeking balanced softness and firm neck alignment.',
   56.00, 46.00, '["/img/single_product_3.png","/img/product/single_product.png","/img/product_details/prodect_details_4.png"]',
   19, 4.90, 210, 220, 1, 1),
  (4, 4, 'Cervical Pillow for Airplane, Car & Office Nap',
   'Engineered for long-haul flights, road trips, and midday office naps. Contoured side wings prevent head tilt while the breathable jersey cover zips off for effortless washing.',
   30.00, 24.00, '["/img/tranding_item/tranding_item_1.png","/img/product/product_list_1.png"]',
   36, 4.70, 128, 165, 0, 1),
  (5, 1, 'Velvet Lavender Contour Memory Foam Cushion',
   'Tailored for deep restorative sleep with dual cervical loft heights. The cooling inner core dissipates heat while the plush removable cover adds understated luxury.',
   65.00, 52.00, '["/img/tranding_item/tranding_item_2.png","/img/product/product_list_3.png"]',
   15, 4.80, 84, 112, 0, 1),
  (6, 2, 'Orthopedic Sciatica & Back Joint Pain Relief Bolster',
   'Recommended for lower-back comfort and side-sleeper knee alignment. Dense orthopedic foam holds its shape overnight to reduce pressure across joints.',
   49.00, 39.00, '["/img/tranding_item/tranding_item_3.png","/img/product/product_list_6.png"]',
   12, 4.88, 174, 148, 0, 1),
  (7, 4, 'Compact Plush Lumbar & Desk Nap Cushion',
   'Lightweight and supportive enough for daily desk ergonomics yet soft enough for quick afternoon rest. Features hidden zipper closure and reinforced double-stitched seams.',
   28.00, 22.00, '["/img/tranding_item/tranding_item_4.png","/img/product/product_list_4.png"]',
   4, 4.60, 62, 95, 0, 1),
  (8, 3, 'Nordic Minimalist Woven Linen Accent Pillow',
   'Woven from pre-washed European flax linen for effortless texture and year-round comfort. Brings quiet warmth to beds, lounge chairs, and sunlit window benches.',
   38.00, 32.00, '["/img/tranding_item/tranding_item_5.png","/img/product/product_list_9.png"]',
   22, 4.72, 79, 88, 0, 1),
  (9, 2, 'Dual-Zone Cervical Alignment Orthopaedic Pillow',
   'Built with an ergonomic central cradle and supportive side bolsters so both back and side sleepers maintain neutral spinal posture from dusk until morning.',
   72.00, 58.00, '["/img/tranding_item/tranding_item_6.png","/img/product/product_list_8.png"]',
   14, 4.92, 195, 205, 0, 1),
  (10, 3, 'Botanical Embroidered Velvet Lounge Cushion',
   'Crafted to anchor living room palettes with tactile softness and refined stitchwork. Includes plush feather-free insert for enduring loft.',
   44.00, 36.00, '["/img/product/product_list_10.png","/img/product/product_list_5.png"]',
   18, 4.68, 53, 64, 0, 1),
  (11, 1, 'Bamboo Charcoal Breathable Memory Foam Pillow',
   'Micro-perforated bamboo charcoal foam promotes continuous air circulation and moisture control, paired with an ultra-soft hypoallergenic outer zip cover.',
   60.00, 49.00, '["/img/product/product_list_7.png","/img/product_details/prodect_details_4.png"]',
   3, 4.81, 112, 121, 0, 1),
  (12, 2, 'Posture Wedge Elevation & Reading Support Pillow',
   'Offers gentle 30-degree upper-body elevation to ease back strain while reading or relaxing in bed. Finished with a carry handle and washable quilted cover.',
   78.00, 64.00, '["/img/product/product_list_5.png","/img/product_details/prodect_details_2.png"]',
   9, 4.78, 67, 73, 0, 1);
