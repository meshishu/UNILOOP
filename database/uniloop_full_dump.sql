-- UNI LOOP full database dump (schema + demo seed data). SQLite dialect.
-- Demo password for seeded users: Password@123 | admin@uniloop.app: Admin@12345 (CHANGE/DELETE before production)
BEGIN TRANSACTION;
CREATE TABLE advertisements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  destination TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL
);
INSERT INTO "advertisements" VALUES('ad1','Sell your old textbooks','https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=1200','/sell',1,'2026-11-20T16:34:15.567Z','2027-01-21T16:34:15.567Z');
INSERT INTO "advertisements" VALUES('ad2','Hostel essentials under ₹999','https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=1200','/category/hostel-items',1,'2026-11-20T16:34:15.567Z','2027-01-21T16:34:15.567Z');
INSERT INTO "advertisements" VALUES('ad3','Get your Verified Student badge','https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200','/profile',1,'2026-11-20T16:34:15.567Z','2027-01-21T16:34:15.567Z');
CREATE TABLE blocks (
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);
CREATE TABLE categories (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
INSERT INTO "categories" VALUES('books','Books','BookOpen',1);
INSERT INTO "categories" VALUES('electronics','Electronics','Cpu',1);
INSERT INTO "categories" VALUES('laptops','Laptops','Laptop',1);
INSERT INTO "categories" VALUES('mobiles','Mobiles','Smartphone',1);
INSERT INTO "categories" VALUES('hostel-items','Hostel Items','Home',1);
INSERT INTO "categories" VALUES('furniture','Furniture','Sofa',1);
INSERT INTO "categories" VALUES('study-materials','Study Materials','Notebook',1);
INSERT INTO "categories" VALUES('sports','Sports','Dumbbell',1);
INSERT INTO "categories" VALUES('clothing','Clothing','Shirt',1);
INSERT INTO "categories" VALUES('shoes','Shoes','Footprints',1);
INSERT INTO "categories" VALUES('accessories','Accessories','Watch',1);
INSERT INTO "categories" VALUES('bicycles','Bicycles','Bike',1);
INSERT INTO "categories" VALUES('vehicles','Vehicles','Car',1);
INSERT INTO "categories" VALUES('gaming','Gaming','Gamepad2',1);
INSERT INTO "categories" VALUES('services','Services','Wrench',1);
INSERT INTO "categories" VALUES('other','Other','Package',1);
CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  last_message TEXT,
  last_message_at TEXT,
  UNIQUE (buyer_id, seller_id, product_id)
);
INSERT INTO "conversations" VALUES('c1','s18','u1','p1','Sure, sending them now. Everything works fine.','2026-11-22T09:44:15.566Z');
INSERT INTO "conversations" VALUES('c2','s47','u1','p4','Where can we meet?','2026-11-22T02:54:15.566Z');
INSERT INTO "conversations" VALUES('c3','s47','u2','p8','Yes it is! Are you on campus?','2026-11-21T19:44:15.566Z');
INSERT INTO "conversations" VALUES('c4','s18','u2','p2','Where can we meet?','2026-11-21T12:54:15.566Z');
INSERT INTO "conversations" VALUES('c5','s26','u2','p5','I can come down a bit if you pick it up today.','2026-11-21T05:44:15.566Z');
INSERT INTO "conversations" VALUES('c6','s24','s41','p9','Where can we meet?','2026-11-20T22:54:15.566Z');
INSERT INTO "conversations" VALUES('c7','s44','s34','p10','Yes it is! Are you on campus?','2026-11-20T15:44:15.566Z');
INSERT INTO "conversations" VALUES('c8','s34','s43','p11','Where can we meet?','2026-11-20T08:54:15.566Z');
INSERT INTO "conversations" VALUES('c9','s38','s34','p12','I can come down a bit if you pick it up today.','2026-11-20T01:44:15.566Z');
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
INSERT INTO "messages" VALUES('mc1_0','c1','s18','Can you share more photos?',1,'2026-11-22T09:34:15.566Z');
INSERT INTO "messages" VALUES('mc1_1','c1','u1','Sure, sending them now. Everything works fine.',0,'2026-11-22T09:44:15.566Z');
INSERT INTO "messages" VALUES('mc2_0','c2','s47','Would you take a little less?',1,'2026-11-22T02:34:15.566Z');
INSERT INTO "messages" VALUES('mc2_1','c2','u1','I can come down a bit if you pick it up today.',1,'2026-11-22T02:44:15.566Z');
INSERT INTO "messages" VALUES('mc2_2','c2','s47','Where can we meet?',0,'2026-11-22T02:54:15.566Z');
INSERT INTO "messages" VALUES('mc3_0','c3','s47','Hi! Is this still available?',1,'2026-11-21T19:34:15.566Z');
INSERT INTO "messages" VALUES('mc3_1','c3','u2','Yes it is! Are you on campus?',0,'2026-11-21T19:44:15.566Z');
INSERT INTO "messages" VALUES('mc4_0','c4','s18','Hi! Is this still available?',1,'2026-11-21T12:34:15.566Z');
INSERT INTO "messages" VALUES('mc4_1','c4','u2','Yes it is! Are you on campus?',1,'2026-11-21T12:44:15.566Z');
INSERT INTO "messages" VALUES('mc4_2','c4','s18','Where can we meet?',0,'2026-11-21T12:54:15.566Z');
INSERT INTO "messages" VALUES('mc5_0','c5','s26','Would you take a little less?',1,'2026-11-21T05:34:15.566Z');
INSERT INTO "messages" VALUES('mc5_1','c5','u2','I can come down a bit if you pick it up today.',0,'2026-11-21T05:44:15.566Z');
INSERT INTO "messages" VALUES('mc6_0','c6','s24','Can you share more photos?',1,'2026-11-20T22:34:15.566Z');
INSERT INTO "messages" VALUES('mc6_1','c6','s41','Sure, sending them now. Everything works fine.',1,'2026-11-20T22:44:15.566Z');
INSERT INTO "messages" VALUES('mc6_2','c6','s24','Where can we meet?',0,'2026-11-20T22:54:15.566Z');
INSERT INTO "messages" VALUES('mc7_0','c7','s44','Hi! Is this still available?',1,'2026-11-20T15:34:15.566Z');
INSERT INTO "messages" VALUES('mc7_1','c7','s34','Yes it is! Are you on campus?',0,'2026-11-20T15:44:15.566Z');
INSERT INTO "messages" VALUES('mc8_0','c8','s34','Would you take a little less?',1,'2026-11-20T08:34:15.566Z');
INSERT INTO "messages" VALUES('mc8_1','c8','s43','I can come down a bit if you pick it up today.',1,'2026-11-20T08:44:15.566Z');
INSERT INTO "messages" VALUES('mc8_2','c8','s34','Where can we meet?',0,'2026-11-20T08:54:15.566Z');
INSERT INTO "messages" VALUES('mc9_0','c9','s38','Would you take a little less?',1,'2026-11-20T01:34:15.566Z');
INSERT INTO "messages" VALUES('mc9_1','c9','s34','I can come down a bit if you pick it up today.',0,'2026-11-20T01:44:15.566Z');
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  link TEXT,
  created_at TEXT NOT NULL
);
INSERT INTO "notifications" VALUES('n1','u1','offer_received','New offer received','A buyer offered ₹44,000 on your MacBook Air M1.',0,'/offers','2026-11-22T11:46:15.567Z');
INSERT INTO "notifications" VALUES('n2','u1','message','New message','You have a new message about your iPhone 13.',0,'/messages','2026-11-22T14:10:15.567Z');
INSERT INTO "notifications" VALUES('n3','u1','product_sold','Item sold','Your Arduino Starter Kit was marked as sold.',1,'/sales','2026-11-02T16:34:15.567Z');
INSERT INTO "notifications" VALUES('n4','u1','verification_approved','You''re verified!','Your Verified Student badge is now live.',1,'/profile','2026-07-25T16:34:15.567Z');
INSERT INTO "notifications" VALUES('n5','u2','offer_countered','Counter offer','You countered an offer on the PS5 Digital Edition.',0,'/offers','2026-11-22T04:34:15.567Z');
INSERT INTO "notifications" VALUES('n6','u3','welcome','Welcome to UNI LOOP','Verify your university identity to get the Verified Student badge.',1,'/profile','2026-09-23T16:34:15.567Z');
CREATE TABLE offers (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount REAL NOT NULL CHECK (amount > 0),
  counter_amount REAL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','rejected','countered','expired')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT INTO "offers" VALUES('o1','p1','s11','u1',44000.0,NULL,'pending','2026-11-22T11:34:15.566Z','2026-11-22T11:34:15.566Z');
INSERT INTO "offers" VALUES('o2','p8','s1','u2',29000.0,31000.0,'countered','2026-11-22T06:34:15.566Z','2026-11-22T06:34:15.566Z');
INSERT INTO "offers" VALUES('o3','p5','s34','u2',2800.0,NULL,'pending','2026-11-22T01:34:15.566Z','2026-11-22T01:34:15.566Z');
INSERT INTO "offers" VALUES('o4','p2','s35','u2',350.0,NULL,'accepted','2026-11-21T20:34:15.566Z','2026-11-21T20:34:15.566Z');
INSERT INTO "offers" VALUES('o5','p7','u2','u1',3000.0,NULL,'rejected','2026-11-21T15:34:15.566Z','2026-11-21T15:34:15.566Z');
INSERT INTO "offers" VALUES('o6','p4','s5','u1',31000.0,NULL,'pending','2026-11-21T10:34:15.566Z','2026-11-21T10:34:15.566Z');
CREATE TABLE password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "product_images" VALUES(1,'p1','https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800',0);
INSERT INTO "product_images" VALUES(2,'p1','https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800',1);
INSERT INTO "product_images" VALUES(3,'p2','https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800',0);
INSERT INTO "product_images" VALUES(4,'p3','https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800',0);
INSERT INTO "product_images" VALUES(5,'p4','https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=800',0);
INSERT INTO "product_images" VALUES(6,'p5','https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800',0);
INSERT INTO "product_images" VALUES(7,'p6','https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800',0);
INSERT INTO "product_images" VALUES(8,'p7','https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=800',0);
INSERT INTO "product_images" VALUES(9,'p8','https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800',0);
INSERT INTO "product_images" VALUES(10,'p9','https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800',0);
INSERT INTO "product_images" VALUES(11,'p10','https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800',0);
INSERT INTO "product_images" VALUES(12,'p11','https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',0);
INSERT INTO "product_images" VALUES(13,'p12','https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',0);
INSERT INTO "product_images" VALUES(14,'p13','https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800',0);
INSERT INTO "product_images" VALUES(15,'p14','https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800',0);
INSERT INTO "product_images" VALUES(16,'p15','https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=800',0);
INSERT INTO "product_images" VALUES(17,'p16','https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=800',0);
INSERT INTO "product_images" VALUES(18,'p17','https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=800',0);
INSERT INTO "product_images" VALUES(19,'p18','https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=800',0);
INSERT INTO "product_images" VALUES(20,'p19','https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800',0);
INSERT INTO "product_images" VALUES(21,'p20','https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800',0);
INSERT INTO "product_images" VALUES(22,'p21','https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800',0);
INSERT INTO "product_images" VALUES(23,'p22','https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800',0);
INSERT INTO "product_images" VALUES(24,'p23','https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800',0);
INSERT INTO "product_images" VALUES(25,'p24','https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800',0);
INSERT INTO "product_images" VALUES(26,'p25','https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=800',0);
INSERT INTO "product_images" VALUES(27,'p26','https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=800',0);
INSERT INTO "product_images" VALUES(28,'p27','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',0);
INSERT INTO "product_images" VALUES(29,'p28','https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',0);
INSERT INTO "product_images" VALUES(30,'p29','https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',0);
INSERT INTO "product_images" VALUES(31,'p30','https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800',0);
INSERT INTO "product_images" VALUES(32,'p31','https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800',0);
INSERT INTO "product_images" VALUES(33,'p32','https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800',0);
INSERT INTO "product_images" VALUES(34,'p33','https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800',0);
INSERT INTO "product_images" VALUES(35,'p34','https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800',0);
INSERT INTO "product_images" VALUES(36,'p35','https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800',0);
INSERT INTO "product_images" VALUES(37,'p36','https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',0);
INSERT INTO "product_images" VALUES(38,'p37','https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800',0);
INSERT INTO "product_images" VALUES(39,'p38','https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800',0);
INSERT INTO "product_images" VALUES(40,'p39','https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',0);
INSERT INTO "product_images" VALUES(41,'p40','https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800',0);
INSERT INTO "product_images" VALUES(42,'p41','https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800',0);
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL REFERENCES categories(slug),
  subcategory TEXT,
  price REAL NOT NULL CHECK (price >= 0),
  original_price REAL CHECK (original_price IS NULL OR original_price >= 0),
  condition TEXT NOT NULL CHECK (condition IN ('new','like-new','good','fair','used')),
  brand TEXT,
  location TEXT NOT NULL,
  university_id TEXT REFERENCES universities(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','reserved','sold','removed')),
  moderation_status TEXT NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('pending','approved','rejected')),
  featured INTEGER NOT NULL DEFAULT 0,
  featured_until TEXT,
  boost INTEGER NOT NULL DEFAULT 0,
  boost_expires_at TEXT,
  negotiable INTEGER NOT NULL DEFAULT 1,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT INTO "products" VALUES('p1','u1','MacBook Air M1 (2020) — 8GB/256GB','Barely used, mostly for notes and browsing. Battery health 92%. Comes with original charger and box. No scratches on screen.','laptops',NULL,48000.0,62000.0,'like-new','Apple','Phagwara, Punjab','uni_lpu','active','approved',1,NULL,0,NULL,1,106,'2026-11-17T07:34:15.564Z','2026-11-17T07:34:15.564Z');
INSERT INTO "products" VALUES('p2','u2','Data Structures & Algorithms — Cormen (3rd Ed.)','Course textbook for 2nd year CSE. Minor highlighting in first 3 chapters, otherwise clean.','books',NULL,450.0,1200.0,'good',NULL,'Phagwara, Punjab','uni_lpu','active','approved',0,NULL,0,NULL,1,5,'2026-11-10T15:34:15.564Z','2026-11-10T15:34:15.564Z');
INSERT INTO "products" VALUES('p3','u3','Study Table with Chair','Compact wooden study table, perfect for hostel rooms. Chair included. Pickup only.','furniture',NULL,1500.0,NULL,'good',NULL,'Jalandhar, Punjab',NULL,'active','approved',0,NULL,0,NULL,1,85,'2026-11-02T09:34:15.564Z','2026-11-02T09:34:15.564Z');
INSERT INTO "products" VALUES('p4','u1','iPhone 13 (128GB) — Midnight','Excellent condition, always used with case + screen guard. Battery health 88%.','mobiles',NULL,34000.0,54000.0,'like-new','Apple','Phagwara, Punjab','uni_lpu','active','approved',1,NULL,0,NULL,0,57,'2026-11-13T12:34:15.564Z','2026-11-13T12:34:15.564Z');
INSERT INTO "products" VALUES('p5','u2','Mountain Bicycle — 21 Speed','Great for campus commute. Recently serviced, new brake pads.','bicycles',NULL,3200.0,6500.0,'good',NULL,'Phagwara, Punjab','uni_lpu','active','approved',0,NULL,0,NULL,1,25,'2026-11-08T16:34:15.564Z','2026-11-08T16:34:15.564Z');
INSERT INTO "products" VALUES('p6','u3','Badminton Racket Set (2 rackets + shuttlecocks)','Yonex rackets, used for one semester. Great grip, no cracks.','sports',NULL,800.0,2200.0,'good','Yonex','Jalandhar, Punjab',NULL,'active','approved',0,NULL,0,NULL,1,127,'2026-11-04T14:34:15.564Z','2026-11-04T14:34:15.564Z');
INSERT INTO "products" VALUES('p7','u1','Mini Fridge — 45L (Hostel Size)','Perfect for hostel rooms. Works perfectly, selling because I''m graduating.','hostel-items',NULL,3800.0,6000.0,'good',NULL,'Phagwara, Punjab','uni_lpu','active','approved',1,NULL,0,NULL,1,45,'2026-11-15T10:34:15.564Z','2026-11-15T10:34:15.564Z');
INSERT INTO "products" VALUES('p8','u2','PS5 Digital Edition + 2 Controllers','Barely used, includes FIFA 24 and Spider-Man 2 digital copies.','gaming',NULL,32000.0,44000.0,'like-new','Sony','Phagwara, Punjab','uni_lpu','active','approved',1,NULL,0,NULL,1,203,'2026-11-19T12:34:15.564Z','2026-11-19T12:34:15.564Z');
INSERT INTO "products" VALUES('p9','s41','Engineering Mathematics Vol. 2 — B.S. Grewal','Standard 2nd-year maths text. Some pencil notes in margins, no torn pages.','books','Engineering',350.0,900.0,'good',NULL,'Chandigarh, Chandigarh','uni_pu','active','approved',0,NULL,0,NULL,1,181,'2026-11-01T08:34:15.564Z','2026-11-01T08:34:15.564Z');
INSERT INTO "products" VALUES('p10','s34','Operating System Concepts — Silberschatz (9th Ed.)','Dinosaur book for the OS course. Clean copy, light highlighting on 3 chapters.','books','Engineering',500.0,1400.0,'good',NULL,'Jalandhar, Punjab','uni_nitj','active','approved',0,NULL,0,NULL,1,77,'2026-10-19T11:34:15.564Z','2026-10-19T11:34:15.564Z');
INSERT INTO "products" VALUES('p11','s43','Casio fx-991EX Scientific Calculator','Used for one semester. Works perfectly, cover included.','electronics','Calculators',650.0,1300.0,'like-new','Casio','Patiala, Punjab','uni_pbi','reserved','approved',0,NULL,0,NULL,1,164,'2026-10-10T16:34:15.564Z','2026-10-10T16:34:15.564Z');
INSERT INTO "products" VALUES('p12','s34','Sony WH-CH510 Wireless Headphones','35h battery, comfortable for long study sessions. Minor wear on ear pads.','electronics','Audio',1400.0,3000.0,'good','Sony','Jalandhar, Punjab','uni_nitj','active','approved',0,NULL,0,NULL,1,160,'2026-11-18T05:34:15.564Z','2026-11-18T05:34:15.564Z');
INSERT INTO "products" VALUES('p13','u3','Dell Inspiron 15 — i5 11th Gen, 8GB/512GB SSD','Solid for coding and assignments. Battery lasts ~4 hrs. Charger included.','laptops','Windows',31000.0,52000.0,'good','Dell','Jalandhar, Punjab',NULL,'active','approved',0,NULL,0,NULL,1,13,'2026-10-02T21:34:15.564Z','2026-10-02T21:34:15.564Z');
INSERT INTO "products" VALUES('p14','s23','HP Pavilion 14 — Ryzen 5, 16GB RAM','Bought last year, barely used. Comes with sleeve and mouse.','laptops','Windows',36500.0,58000.0,'like-new','HP','Amritsar, Punjab','uni_gndu','active','approved',0,NULL,0,NULL,1,255,'2026-10-07T22:34:15.564Z','2026-10-07T22:34:15.564Z');
INSERT INTO "products" VALUES('p15','u2','Samsung Galaxy M31 (6GB/128GB)','Works great, small scratch on back. Box and charger available.','mobiles','Android',8500.0,17000.0,'good','Samsung','Phagwara, Punjab','uni_lpu','active','approved',0,NULL,0,NULL,1,98,'2026-10-02T06:34:15.564Z','2026-10-02T06:34:15.564Z');
INSERT INTO "products" VALUES('p16','s17','OnePlus Nord CE 3 Lite','8 months old, always with tempered glass. 67W charger included.','mobiles','Android',12500.0,19999.0,'like-new','OnePlus','Patiala, Punjab','uni_pbi','active','approved',0,NULL,0,NULL,1,54,'2026-10-03T08:34:15.564Z','2026-10-03T08:34:15.564Z');
INSERT INTO "products" VALUES('p17','s10','Hostel Bucket + Mug + Clothes Hanger Set','Complete starter set, selling because I''m graduating.','hostel-items','Essentials',250.0,600.0,'good',NULL,'Amritsar, Punjab','uni_gndu','active','approved',0,NULL,0,NULL,1,228,'2026-10-03T12:34:15.564Z','2026-10-03T12:34:15.564Z');
INSERT INTO "products" VALUES('p18','s1','Electric Kettle 1.5L','Works perfectly. Great for Maggi and tea in the hostel.','hostel-items','Kitchen',400.0,899.0,'good','Prestige','Chandigarh, Chandigarh','uni_pu','active','approved',0,NULL,0,NULL,1,23,'2026-11-07T12:34:15.564Z','2026-11-07T12:34:15.564Z');
INSERT INTO "products" VALUES('p19','s26','Single Bed Mattress (Orthopedic)','6 months used with a mattress protector. Pickup from hostel gate.','furniture','Hostel',1800.0,4500.0,'good',NULL,'Patiala, Punjab','uni_thapar','active','approved',0,NULL,0,NULL,1,64,'2026-11-06T13:34:15.564Z','2026-11-06T13:34:15.564Z');
INSERT INTO "products" VALUES('p20','s40','Ergonomic Study Chair','Adjustable height, lumbar support. Saves your back during exams.','furniture','Chairs',2200.0,5500.0,'like-new',NULL,'Phagwara, Punjab','uni_lpu','active','approved',1,NULL,0,NULL,1,30,'2026-10-21T06:34:15.564Z','2026-10-21T06:34:15.564Z');
INSERT INTO "products" VALUES('p21','s12','CSE Semester 3–4 Handwritten Notes (Topper)','Neat handwritten notes for DSA, DBMS, OS and CN. Scanned copies also included.','study-materials','Notes',300.0,NULL,'good',NULL,'Patiala, Punjab','uni_thapar','active','approved',0,NULL,0,NULL,1,33,'2026-11-22T09:34:15.564Z','2026-11-22T09:34:15.564Z');
INSERT INTO "products" VALUES('p22','s18','GATE 2026 CSE Test Series + Previous Papers','Complete printed material, unused after I switched plans.','study-materials','Exam prep',600.0,2500.0,'like-new',NULL,'Jalandhar, Punjab','uni_nitj','active','approved',0,NULL,0,NULL,1,194,'2026-11-22T12:34:15.564Z','2026-11-22T12:34:15.564Z');
INSERT INTO "products" VALUES('p23','s33','Cosco Football — Size 5','Played with a few times, holds air well.','sports','Football',350.0,800.0,'good','Cosco','Phagwara, Punjab','uni_lpu','active','approved',0,NULL,0,NULL,1,77,'2026-10-16T22:34:15.565Z','2026-10-16T22:34:15.565Z');
INSERT INTO "products" VALUES('p24','s24','Yonex Badminton Racket (Astrox)','Great control. Strings replaced recently. Cover included.','sports','Badminton',1800.0,4200.0,'good','Yonex','Patiala, Punjab','uni_thapar','active','approved',0,NULL,0,NULL,1,62,'2026-10-12T07:34:15.565Z','2026-10-12T07:34:15.565Z');
INSERT INTO "products" VALUES('p25','s32','University Hoodie — Navy (M)','Worn twice. Warm fleece lining, perfect for Punjab winters.','clothing','Hoodies',450.0,1200.0,'like-new',NULL,'Rupnagar, Punjab','uni_iitrpr','active','approved',0,NULL,0,NULL,1,213,'2026-10-24T02:34:15.565Z','2026-10-24T02:34:15.565Z');
INSERT INTO "products" VALUES('p26','s38','Formal Blazer — Black (40)','Used for two placement events. Dry cleaned.','clothing','Formals',900.0,3500.0,'good','Raymond','Amritsar, Punjab','uni_gndu','active','approved',0,NULL,0,NULL,1,38,'2026-11-17T07:34:15.565Z','2026-11-17T07:34:15.565Z');
INSERT INTO "products" VALUES('p27','s44','Nike Revolution Running Shoes (UK 9)','Comfortable daily trainers, still plenty of tread.','shoes','Sports',1700.0,3995.0,'good','Nike','Chandigarh, Chandigarh','uni_pu','active','approved',1,NULL,0,NULL,1,45,'2026-11-07T05:34:15.565Z','2026-11-07T05:34:15.565Z');
INSERT INTO "products" VALUES('p28','s24','Fossil Analog Watch — Brown Leather','Gifted but rarely worn. Box included.','accessories','Watches',2400.0,7500.0,'like-new','Fossil','Patiala, Punjab','uni_thapar','active','approved',0,NULL,0,NULL,1,145,'2026-10-18T15:34:15.565Z','2026-10-18T15:34:15.565Z');
INSERT INTO "products" VALUES('p29','s40','Laptop Backpack 30L (Waterproof)','Plenty of compartments, padded laptop sleeve.','accessories','Bags',550.0,1500.0,'good','Wildcraft','Phagwara, Punjab','uni_lpu','active','approved',0,NULL,0,NULL,1,189,'2026-10-20T22:34:15.565Z','2026-10-20T22:34:15.565Z');
INSERT INTO "products" VALUES('p30','s36','Hero Sprint Gear Cycle','Perfect for campus commutes. New tyres fitted last month.','bicycles','Gear cycles',4200.0,9500.0,'good','Hero','Patiala, Punjab','uni_thapar','active','approved',0,NULL,0,NULL,1,203,'2026-11-18T16:34:15.565Z','2026-11-18T16:34:15.565Z');
INSERT INTO "products" VALUES('p31','s5','Honda Activa 5G (2018)','Single owner, 31,000 km. Papers clear. Selling after graduation.','vehicles','Scooters',38000.0,NULL,'fair','Honda','Patiala, Punjab','uni_thapar','active','approved',0,NULL,0,NULL,1,9,'2026-11-12T13:34:15.565Z','2026-11-12T13:34:15.565Z');
INSERT INTO "products" VALUES('p32','s21','PS4 Slim 500GB + 2 Games','Includes one controller, HDMI cable, FIFA 23 and GTA V.','gaming','Consoles',14500.0,28000.0,'good','Sony','Chandigarh, Chandigarh','uni_pu','active','approved',0,NULL,0,NULL,1,207,'2026-11-18T23:34:15.565Z','2026-11-18T23:34:15.565Z');
INSERT INTO "products" VALUES('p33','s12','Mechanical Keyboard (Blue Switch, RGB)','Clicky and satisfying. All keys work, includes keycap puller.','gaming','Peripherals',1500.0,3200.0,'like-new','Redragon','Patiala, Punjab','uni_thapar','active','approved',0,NULL,0,NULL,1,161,'2026-10-23T00:34:15.565Z','2026-10-23T00:34:15.565Z');
INSERT INTO "products" VALUES('p34','s29','Python & DSA Tutoring (per hour)','Final-year CSE student offering weekend sessions. Beginner friendly.','services','Tutoring',300.0,NULL,'new',NULL,'Jalandhar, Punjab','uni_nitj','active','approved',1,NULL,0,NULL,1,71,'2026-10-10T23:34:15.565Z','2026-10-10T23:34:15.565Z');
INSERT INTO "products" VALUES('p35','s6','Portable Whiteboard + Markers','Great for group study and problem solving.','other','Study',500.0,1100.0,'good',NULL,'Rupnagar, Punjab','uni_iitrpr','active','approved',0,NULL,0,NULL,1,100,'2026-10-04T03:34:15.565Z','2026-10-04T03:34:15.565Z');
INSERT INTO "products" VALUES('p36','u1','Arduino Starter Kit','Arduino Starter Kit — sold on UNI LOOP.','electronics',NULL,1000.0,NULL,'good',NULL,'Phagwara, Punjab','uni_lpu','sold','approved',0,NULL,0,NULL,1,88,'2026-10-13T16:34:15.565Z','2026-10-13T16:34:15.565Z');
INSERT INTO "products" VALUES('p37','u1','Lab Coat (M) + Goggles','Lab Coat (M) + Goggles — sold on UNI LOOP.','other',NULL,450.0,NULL,'good',NULL,'Phagwara, Punjab','uni_lpu','sold','approved',0,NULL,0,NULL,1,68,'2026-09-20T16:34:15.565Z','2026-09-20T16:34:15.565Z');
INSERT INTO "products" VALUES('p38','u1','Drafter + Engineering Drawing Kit','Drafter + Engineering Drawing Kit — sold on UNI LOOP.','study-materials',NULL,550.0,NULL,'good',NULL,'Phagwara, Punjab','uni_lpu','sold','approved',0,NULL,0,NULL,1,183,'2026-11-01T16:34:15.565Z','2026-11-01T16:34:15.565Z');
INSERT INTO "products" VALUES('p39','u2','Boat Rockerz 255 Neckband','Boat Rockerz 255 Neckband — sold on UNI LOOP.','electronics',NULL,900.0,NULL,'good',NULL,'Phagwara, Punjab','uni_lpu','sold','approved',0,NULL,0,NULL,1,121,'2026-09-04T16:34:15.565Z','2026-09-04T16:34:15.565Z');
INSERT INTO "products" VALUES('p40','u2','Intro to Algorithms Notes Bundle','Intro to Algorithms Notes Bundle — sold on UNI LOOP.','study-materials',NULL,350.0,NULL,'good',NULL,'Phagwara, Punjab','uni_lpu','sold','approved',0,NULL,0,NULL,1,194,'2026-11-03T16:34:15.565Z','2026-11-03T16:34:15.565Z');
INSERT INTO "products" VALUES('p41','s25','Cricket Bat — English Willow','Cricket Bat — English Willow — sold on UNI LOOP.','sports',NULL,2300.0,NULL,'good',NULL,'Rupnagar, Punjab','uni_iitrpr','sold','approved',0,NULL,0,NULL,1,104,'2026-10-18T16:34:15.565Z','2026-10-18T16:34:15.565Z');
CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('listing','user')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('fraud','fake-product','spam','harassment','prohibited-item','wrong-info','other')),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','resolved','dismissed')),
  created_at TEXT NOT NULL
);
INSERT INTO "reports" VALUES('rp1','s36','listing','p3','spam','This listing looks like a duplicate post from last week.','open','2026-11-21T16:34:15.567Z');
INSERT INTO "reports" VALUES('rp2','s6','listing','p14','wrong-info','The description says brand new but the photos show visible wear.','open','2026-11-22T16:34:15.567Z');
INSERT INTO "reports" VALUES('rp3','u1','user','u3','other','User asked me to pay outside the app before meeting.','open','2026-11-18T16:34:15.567Z');
INSERT INTO "reports" VALUES('rp4','s25','listing','p18','fake-product','Price seems too good to be true — suspected counterfeit.','reviewing','2026-11-17T16:34:15.567Z');
CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewed_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (transaction_id, reviewer_id)
);
INSERT INTO "reviews" VALUES('r0a','t1','s34','u1',5,'Great seller, met on time.','2026-11-14T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r0b','t1','u1','s34',4,'Polite buyer, quick pickup.','2026-11-15T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r1a','t2','s1','u1',5,'Good communication, would buy again.','2026-11-15T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r2a','t3','s41','u1',4,'Good communication, would buy again.','2026-11-19T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r2b','t3','u1','s41',4,'Polite buyer, quick pickup.','2026-11-21T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r3a','t4','s23','u2',5,'Good communication, would buy again.','2026-11-15T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r4a','t5','s9','u2',5,'Great seller, met on time.','2026-11-15T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r4b','t5','u2','s9',5,'Paid promptly and was easy to coordinate with.','2026-11-15T16:34:15.565Z');
INSERT INTO "reviews" VALUES('r5a','t6','s37','s25',5,'Good communication, would buy again.','2026-11-19T16:34:15.565Z');
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,          -- sha256 of the random session token
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE students (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  student_id_number TEXT NOT NULL,
  department TEXT NOT NULL,
  course TEXT NOT NULL,
  year_of_study INTEGER NOT NULL CHECK (year_of_study BETWEEN 1 AND 6),
  graduation_year INTEGER NOT NULL,
  hostel TEXT,
  UNIQUE (student_id_number)
);
INSERT INTO "students" VALUES('s1','PU2543090665','Computer Applications','MCA',2,2027,'Block A');
INSERT INTO "students" VALUES('s2','NJ2441124950','Biotechnology','B.Sc Biotechnology',2,2028,'Girls Hostel 5');
INSERT INTO "students" VALUES('s3','GN2508867684','Computer Applications','MCA',2,2027,'Boys Hostel 1');
INSERT INTO "students" VALUES('s4','PU2412944111','Mechanical Engineering','B.Tech ME',4,2027,'Boys Hostel 4');
INSERT INTO "students" VALUES('s5','TH2362791030','Civil Engineering','B.Tech CE',3,2028,'Day Scholar');
INSERT INTO "students" VALUES('s6','IR2528231688','Pharmacy','B.Pharm',2,2029,'Girls Hostel 5');
INSERT INTO "students" VALUES('s7','IR2443471802','Design','B.Des',1,2030,'Boys Hostel 1');
INSERT INTO "students" VALUES('s8','IR2500609711','Electronics & Communication','B.Tech ECE',3,2028,'Girls Hostel 2');
INSERT INTO "students" VALUES('s9','NJ2360651751','Computer Science & Engineering','B.Tech CSE',2,2029,'Block C');
INSERT INTO "students" VALUES('s10','GN2609543783','Computer Science & Engineering','B.Tech CSE',4,2027,'Girls Hostel 5');
INSERT INTO "students" VALUES('s11','PU2312687717','Mechanical Engineering','B.Tech ME',4,2027,'Boys Hostel 4');
INSERT INTO "students" VALUES('s12','TH2404430948','Pharmacy','B.Pharm',2,2029,'Block A');
INSERT INTO "students" VALUES('s13','LPU2683970651','Biotechnology','B.Sc Biotechnology',2,2028,'Day Scholar');
INSERT INTO "students" VALUES('s14','NJ2483479827','Computer Applications','BCA',3,2027,'Boys Hostel 4');
INSERT INTO "students" VALUES('s15','GN2645156338','Business Administration','BBA',1,2029,'Boys Hostel 1');
INSERT INTO "students" VALUES('s16','PB2419128129','Pharmacy','B.Pharm',3,2028,'Block A');
INSERT INTO "students" VALUES('s17','PB2483873093','Computer Applications','BCA',1,2029,'Girls Hostel 2');
INSERT INTO "students" VALUES('s18','NJ2204878195','Civil Engineering','B.Tech CE',1,2030,'Girls Hostel 2');
INSERT INTO "students" VALUES('s19','PU2600703001','Computer Science & Engineering','B.Tech CSE',3,2028,'Girls Hostel 5');
INSERT INTO "students" VALUES('s20','GN2610634552','Biotechnology','B.Sc Biotechnology',1,2029,'Block A');
INSERT INTO "students" VALUES('s21','PU2537333671','Design','B.Des',4,2027,'Day Scholar');
INSERT INTO "students" VALUES('s22','PB2665827393','Computer Applications','MCA',2,2027,'Girls Hostel 2');
INSERT INTO "students" VALUES('s23','GN2565105904','Pharmacy','B.Pharm',4,2027,'Boys Hostel 4');
INSERT INTO "students" VALUES('s24','TH2572902464','Business Administration','MBA',2,2027,'Boys Hostel 4');
INSERT INTO "students" VALUES('s25','IR2458385098','Law','BA LLB',2,2030,'Girls Hostel 5');
INSERT INTO "students" VALUES('s26','TH2385216791','Biotechnology','B.Sc Biotechnology',1,2029,'Day Scholar');
INSERT INTO "students" VALUES('s27','GN2634116108','Design','B.Des',1,2030,'Boys Hostel 4');
INSERT INTO "students" VALUES('s28','CU2229623564','Law','BA LLB',3,2029,'Day Scholar');
INSERT INTO "students" VALUES('s29','NJ2576695530','Civil Engineering','B.Tech CE',4,2027,'Block A');
INSERT INTO "students" VALUES('s30','PB2522645233','Mechanical Engineering','B.Tech ME',4,2027,'Boys Hostel 1');
INSERT INTO "students" VALUES('s31','LPU2686283467','Computer Applications','BCA',1,2029,'Day Scholar');
INSERT INTO "students" VALUES('s32','IR2546088431','Computer Applications','MCA',2,2027,'Girls Hostel 2');
INSERT INTO "students" VALUES('s33','LPU2269124201','Pharmacy','B.Pharm',1,2030,'Girls Hostel 5');
INSERT INTO "students" VALUES('s34','NJ2207968208','Computer Applications','MCA',2,2027,'Boys Hostel 1');
INSERT INTO "students" VALUES('s35','NJ2552569552','Electronics & Communication','B.Tech ECE',3,2028,'Girls Hostel 5');
INSERT INTO "students" VALUES('s36','TH2288711747','Biotechnology','B.Sc Biotechnology',2,2028,'Block A');
INSERT INTO "students" VALUES('s37','CU2438566690','Computer Applications','MCA',1,2028,'Boys Hostel 1');
INSERT INTO "students" VALUES('s38','GN2593312508','Business Administration','MBA',2,2027,'Boys Hostel 1');
INSERT INTO "students" VALUES('s39','PU2337503859','Design','B.Des',1,2030,'Block A');
INSERT INTO "students" VALUES('s40','LPU2468723835','Business Administration','MBA',2,2027,'Boys Hostel 1');
INSERT INTO "students" VALUES('s41','PU2234243558','Computer Applications','BCA',3,2027,'Girls Hostel 5');
INSERT INTO "students" VALUES('s42','PU2499153721','Computer Science & Engineering','B.Tech CSE',1,2030,'Boys Hostel 4');
INSERT INTO "students" VALUES('s43','PB2625414123','Business Administration','MBA',2,2027,'Boys Hostel 1');
INSERT INTO "students" VALUES('s44','PU2315944145','Civil Engineering','B.Tech CE',4,2027,'Block C');
INSERT INTO "students" VALUES('s45','NJ2220887685','Computer Applications','BCA',1,2029,'Block C');
INSERT INTO "students" VALUES('s46','GN2338499057','Computer Applications','BCA',3,2027,'Day Scholar');
INSERT INTO "students" VALUES('s47','GN2371855018','Computer Applications','BCA',3,2027,'Day Scholar');
INSERT INTO "students" VALUES('s48','GN2227323673','Design','B.Des',2,2029,'Boys Hostel 4');
INSERT INTO "students" VALUES('u1','LPU2211002345','Computer Science & Engineering','B.Tech CSE',3,2027,'Girls Hostel 2');
INSERT INTO "students" VALUES('u2','LPU2211007788','Mechanical Engineering','B.Tech ME',3,2027,'Boys Hostel 4');
CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'sale' CHECK (kind IN ('sale','boost','featured','seller_pro')),
  buyer_id TEXT NOT NULL REFERENCES users(id),
  seller_id TEXT REFERENCES users(id),
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','refunded')),
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT,
  created_at TEXT NOT NULL,
  completed_at TEXT
);
INSERT INTO "transactions" VALUES('t1','sale','s34','u1','p36',900.0,'completed','unpaid',NULL,NULL,'2026-10-13T16:34:15.565Z','2026-10-13T16:34:15.565Z');
INSERT INTO "transactions" VALUES('t2','sale','s1','u1','p37',350.0,'completed','unpaid',NULL,NULL,'2026-09-20T16:34:15.565Z','2026-09-20T16:34:15.565Z');
INSERT INTO "transactions" VALUES('t3','sale','s41','u1','p38',450.0,'completed','unpaid',NULL,NULL,'2026-11-01T16:34:15.565Z','2026-11-01T16:34:15.565Z');
INSERT INTO "transactions" VALUES('t4','sale','s23','u2','p39',800.0,'completed','unpaid',NULL,NULL,'2026-09-04T16:34:15.565Z','2026-09-04T16:34:15.565Z');
INSERT INTO "transactions" VALUES('t5','sale','s9','u2','p40',250.0,'completed','unpaid',NULL,NULL,'2026-11-03T16:34:15.565Z','2026-11-03T16:34:15.565Z');
INSERT INTO "transactions" VALUES('t6','sale','s37','s25','p41',2200.0,'completed','unpaid',NULL,NULL,'2026-10-18T16:34:15.565Z','2026-10-18T16:34:15.565Z');
INSERT INTO "transactions" VALUES('t_pending','sale','s44','s43','p11',650.0,'pending','unpaid',NULL,NULL,'2026-11-21T16:34:15.565Z',NULL);
CREATE TABLE universities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  email_domain TEXT NOT NULL,          -- used to sanity-check university emails
  city TEXT NOT NULL,
  state TEXT NOT NULL
);
INSERT INTO "universities" VALUES('uni_lpu','Lovely Professional University','lpu.in','Phagwara','Punjab');
INSERT INTO "universities" VALUES('uni_cu','Chandigarh University','cumail.in','Mohali','Punjab');
INSERT INTO "universities" VALUES('uni_pu','Panjab University','pu.ac.in','Chandigarh','Chandigarh');
INSERT INTO "universities" VALUES('uni_gndu','Guru Nanak Dev University','gndu.ac.in','Amritsar','Punjab');
INSERT INTO "universities" VALUES('uni_thapar','Thapar Institute of Engineering and Technology','thapar.edu','Patiala','Punjab');
INSERT INTO "universities" VALUES('uni_iitrpr','IIT Ropar','iitrpr.ac.in','Rupnagar','Punjab');
INSERT INTO "universities" VALUES('uni_nitj','NIT Jalandhar','nitj.ac.in','Jalandhar','Punjab');
INSERT INTO "universities" VALUES('uni_pbi','Punjabi University','pbi.ac.in','Patiala','Punjab');
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,          -- scrypt: salt:hash (hex)
  phone TEXT,
  photo_url TEXT,
  university_id TEXT REFERENCES universities(id),
  campus TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  verified INTEGER NOT NULL DEFAULT 0,
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified','pending','verified','rejected')),
  rating REAL NOT NULL DEFAULT 0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  seller_pro_until TEXT,
  banned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
INSERT INTO "users" VALUES('admin1','UNI LOOP Admin','admin@uniloop.app','1382c421382adf998fc3b4529599d129:a4866b6b6d653affd5dae975cd1688cf057d51058730bf08e001d61b2fdc1221250428fae040481e15d6f0d1f31de4b23062b2fff4eeff680b3a9ec75edeaf66',NULL,NULL,NULL,NULL,'admin',1,'verified',0.0,0,NULL,0,'2025-10-18T16:34:15.508Z');
INSERT INTO "users" VALUES('u1','Ananya Sharma','ananya@lpu.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f',NULL,'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200','uni_lpu','Phagwara','user',1,'verified',4.7,3,NULL,0,'2026-04-02T16:34:15.560Z');
INSERT INTO "users" VALUES('u2','Rohan Mehta','rohan@lpu.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f',NULL,'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200','uni_lpu','Phagwara','user',1,'verified',5.0,2,NULL,0,'2026-04-28T16:34:15.560Z');
INSERT INTO "users" VALUES('u3','Simran Kaur','simran@gmail.com','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f',NULL,'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200',NULL,'Jalandhar','user',0,'unverified',0.0,0,NULL,0,'2026-03-16T16:34:15.561Z');
INSERT INTO "users" VALUES('s1','Yash Nair','yash.nair60@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9278047115',NULL,'uni_pu','Chandigarh','user',0,'unverified',0.0,0,NULL,0,'2026-01-31T16:34:15.561Z');
INSERT INTO "users" VALUES('s2','Tushar Kaur','tushar.kaur25@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9296478865',NULL,'uni_nitj','Jalandhar','user',0,'rejected',0.0,0,NULL,0,'2026-03-11T16:34:15.561Z');
INSERT INTO "users" VALUES('s3','Kabir Grewal','kabir.grewal12@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9556155151',NULL,'uni_gndu','Amritsar','user',0,'pending',0.0,0,NULL,0,'2026-03-13T16:34:15.561Z');
INSERT INTO "users" VALUES('s4','Rohit Bansal','rohit.bansal70@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9826973807',NULL,'uni_pu','Chandigarh','user',1,'verified',0.0,0,NULL,0,'2026-09-23T16:34:15.561Z');
INSERT INTO "users" VALUES('s5','Meera Singh','meera.singh94@thapar.edu','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9405339846',NULL,'uni_thapar','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-07-17T16:34:15.561Z');
INSERT INTO "users" VALUES('s6','Jaspreet Mehta','jaspreet.mehta58@iitrpr.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9471750350',NULL,'uni_iitrpr','Rupnagar','user',1,'verified',0.0,0,NULL,0,'2026-05-01T16:34:15.561Z');
INSERT INTO "users" VALUES('s7','Nisha Bajwa','nisha.bajwa28@iitrpr.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9201361113',NULL,'uni_iitrpr','Rupnagar','user',1,'verified',0.0,0,NULL,0,'2026-03-11T16:34:15.561Z');
INSERT INTO "users" VALUES('s8','Mehak Grewal','mehak.grewal59@iitrpr.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9602152451',NULL,'uni_iitrpr','Rupnagar','user',1,'verified',0.0,0,NULL,0,'2026-01-01T16:34:15.561Z');
INSERT INTO "users" VALUES('s9','Karan Bajwa','karan.bajwa27@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9373999658',NULL,'uni_nitj','Jalandhar','user',1,'verified',5.0,1,NULL,0,'2026-11-01T16:34:15.561Z');
INSERT INTO "users" VALUES('s10','Diya Thakur','diya.thakur49@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9216347792',NULL,'uni_gndu','Amritsar','user',1,'verified',0.0,0,NULL,0,'2026-10-25T16:34:15.561Z');
INSERT INTO "users" VALUES('s11','Jaspreet Gupta','jaspreet.gupta5@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9756621554',NULL,'uni_pu','Chandigarh','user',1,'verified',0.0,0,NULL,0,'2026-01-13T16:34:15.562Z');
INSERT INTO "users" VALUES('s12','Neel Gill','neel.gill80@thapar.edu','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9454688018',NULL,'uni_thapar','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-04-27T16:34:15.562Z');
INSERT INTO "users" VALUES('s13','Mehak Thakur','mehak.thakur37@lpu.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9633628538',NULL,'uni_lpu','Phagwara','user',1,'verified',0.0,0,NULL,0,'2026-06-08T16:34:15.562Z');
INSERT INTO "users" VALUES('s14','Ishita Thakur','ishita.thakur78@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9486312073',NULL,'uni_nitj','Jalandhar','user',1,'verified',0.0,0,NULL,0,'2026-07-14T16:34:15.562Z');
INSERT INTO "users" VALUES('s15','Diya Gill','diya.gill96@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9126756355',NULL,'uni_gndu','Amritsar','user',1,'verified',0.0,0,NULL,0,'2026-01-30T16:34:15.562Z');
INSERT INTO "users" VALUES('s16','Sneha Iyer','sneha.iyer29@pbi.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9385934658',NULL,'uni_pbi','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-07-21T16:34:15.562Z');
INSERT INTO "users" VALUES('s17','Amrit Kapoor','amrit.kapoor78@pbi.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9157255267',NULL,'uni_pbi','Patiala','user',0,'pending',0.0,0,NULL,0,'2026-01-05T16:34:15.562Z');
INSERT INTO "users" VALUES('s18','Gurpreet Gupta','gurpreet.gupta19@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9919039001',NULL,'uni_nitj','Jalandhar','user',1,'verified',0.0,0,NULL,0,'2026-03-19T16:34:15.562Z');
INSERT INTO "users" VALUES('s19','Yash Joshi','yash.joshi72@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9102515585',NULL,'uni_pu','Chandigarh','user',0,'pending',0.0,0,NULL,0,'2026-08-23T16:34:15.562Z');
INSERT INTO "users" VALUES('s20','Diya Iyer','diya.iyer19@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9147527248',NULL,'uni_gndu','Amritsar','user',1,'verified',0.0,0,NULL,0,'2026-09-20T16:34:15.562Z');
INSERT INTO "users" VALUES('s21','Tushar Singh','tushar.singh26@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9157046114',NULL,'uni_pu','Chandigarh','user',0,'pending',0.0,0,NULL,0,'2026-07-02T16:34:15.562Z');
INSERT INTO "users" VALUES('s22','Amrit Chopra','amrit.chopra17@pbi.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9673266081',NULL,'uni_pbi','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-04-27T16:34:15.562Z');
INSERT INTO "users" VALUES('s23','Tanvi Singh','tanvi.singh19@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9503814421',NULL,'uni_gndu','Amritsar','user',1,'verified',0.0,0,NULL,0,'2026-05-20T16:34:15.562Z');
INSERT INTO "users" VALUES('s24','Simran Verma','simran.verma22@thapar.edu','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9476715917',NULL,'uni_thapar','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-10-12T16:34:15.562Z');
INSERT INTO "users" VALUES('s25','Mehak Gill','mehak.gill83@iitrpr.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9979133687',NULL,'uni_iitrpr','Rupnagar','user',1,'verified',5.0,1,NULL,0,'2026-03-31T16:34:15.562Z');
INSERT INTO "users" VALUES('s26','Riya Kaur','riya.kaur71@thapar.edu','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9867569473',NULL,'uni_thapar','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-01-03T16:34:15.562Z');
INSERT INTO "users" VALUES('s27','Kabir Grewal','kabir.grewal476@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9379435516',NULL,'uni_gndu','Amritsar','user',1,'verified',0.0,0,NULL,0,'2026-07-10T16:34:15.562Z');
INSERT INTO "users" VALUES('s28','Aisha Verma','aisha.verma32@cumail.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9836444551',NULL,'uni_cu','Mohali','user',0,'unverified',0.0,0,NULL,0,'2026-08-18T16:34:15.562Z');
INSERT INTO "users" VALUES('s29','Rohit Gill','rohit.gill52@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9705545182',NULL,'uni_nitj','Jalandhar','user',0,'unverified',0.0,0,NULL,0,'2026-06-24T16:34:15.562Z');
INSERT INTO "users" VALUES('s30','Meera Bajwa','meera.bajwa7@pbi.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9269598031',NULL,'uni_pbi','Patiala','user',0,'pending',0.0,0,NULL,0,'2026-09-23T16:34:15.562Z');
INSERT INTO "users" VALUES('s31','Aditya Verma','aditya.verma45@lpu.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9897283023',NULL,'uni_lpu','Phagwara','user',1,'verified',0.0,0,NULL,0,'2026-03-28T16:34:15.562Z');
INSERT INTO "users" VALUES('s32','Aarav Sharma','aarav.sharma25@iitrpr.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9549279446',NULL,'uni_iitrpr','Rupnagar','user',1,'verified',0.0,0,NULL,0,'2026-05-23T16:34:15.562Z');
INSERT INTO "users" VALUES('s33','Aarav Dhillon','aarav.dhillon8@lpu.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9651689027',NULL,'uni_lpu','Phagwara','user',0,'unverified',0.0,0,NULL,0,'2026-05-27T16:34:15.562Z');
INSERT INTO "users" VALUES('s34','Karan Dhillon','karan.dhillon93@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9208491249',NULL,'uni_nitj','Jalandhar','user',1,'verified',4.0,1,NULL,0,'2026-02-15T16:34:15.562Z');
INSERT INTO "users" VALUES('s35','Manpreet Iyer','manpreet.iyer79@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9724451860',NULL,'uni_nitj','Jalandhar','user',1,'verified',0.0,0,NULL,0,'2026-10-06T16:34:15.562Z');
INSERT INTO "users" VALUES('s36','Pooja Sandhu','pooja.sandhu31@thapar.edu','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9380652217',NULL,'uni_thapar','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-04-19T16:34:15.562Z');
INSERT INTO "users" VALUES('s37','Diya Gill','diya.gill39@cumail.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9821992848',NULL,'uni_cu','Mohali','user',0,'unverified',0.0,0,NULL,0,'2026-05-20T16:34:15.563Z');
INSERT INTO "users" VALUES('s38','Dev Joshi','dev.joshi80@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9559098898',NULL,'uni_gndu','Amritsar','user',1,'verified',0.0,0,NULL,0,'2026-01-19T16:34:15.563Z');
INSERT INTO "users" VALUES('s39','Vivaan Gill','vivaan.gill35@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9939449155',NULL,'uni_pu','Chandigarh','user',1,'verified',0.0,0,NULL,0,'2026-08-06T16:34:15.563Z');
INSERT INTO "users" VALUES('s40','Nisha Thakur','nisha.thakur89@lpu.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9750887857',NULL,'uni_lpu','Phagwara','user',1,'verified',0.0,0,NULL,0,'2026-07-03T16:34:15.563Z');
INSERT INTO "users" VALUES('s41','Pooja Grewal','pooja.grewal87@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9429259934',NULL,'uni_pu','Chandigarh','user',1,'verified',4.0,1,NULL,0,'2026-01-30T16:34:15.563Z');
INSERT INTO "users" VALUES('s42','Aditya Reddy','aditya.reddy89@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9923137856',NULL,'uni_pu','Chandigarh','user',1,'verified',0.0,0,NULL,0,'2026-10-10T16:34:15.563Z');
INSERT INTO "users" VALUES('s43','Diya Singh','diya.singh24@pbi.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9627361666',NULL,'uni_pbi','Patiala','user',1,'verified',0.0,0,NULL,0,'2026-05-25T16:34:15.563Z');
INSERT INTO "users" VALUES('s44','Ananya Sandhu','ananya.sandhu83@pu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9907159719',NULL,'uni_pu','Chandigarh','user',1,'verified',0.0,0,NULL,0,'2026-06-29T16:34:15.563Z');
INSERT INTO "users" VALUES('s45','Yash Kapoor','yash.kapoor71@nitj.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9927318398',NULL,'uni_nitj','Jalandhar','user',1,'verified',0.0,0,NULL,0,'2026-05-15T16:34:15.563Z');
INSERT INTO "users" VALUES('s46','Arjun Kapoor','arjun.kapoor74@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9779646554',NULL,'uni_gndu','Amritsar','user',0,'pending',0.0,0,NULL,0,'2026-03-27T16:34:15.563Z');
INSERT INTO "users" VALUES('s47','Arjun Reddy','arjun.reddy52@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9172295677',NULL,'uni_gndu','Amritsar','user',1,'verified',0.0,0,NULL,0,'2026-07-24T16:34:15.563Z');
INSERT INTO "users" VALUES('s48','Amrit Gupta','amrit.gupta25@gndu.ac.in','92e9f4a2d876a2a85eb64a621ed42de8:71239852dffd555f225a0161d79667eebf132a7f5592cb2109f85ebf68bbec3d0ffedfd29cf5680d9e48d11c9a5477b587dd7e47afb7c93269ac223478bacf4f','9571352745',NULL,'uni_gndu','Amritsar','user',0,'rejected',0.0,0,NULL,0,'2026-07-24T16:34:15.563Z');
CREATE TABLE verification_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  university_id TEXT NOT NULL REFERENCES universities(id),
  student_id_number TEXT NOT NULL,
  university_email TEXT NOT NULL,
  email_domain_match INTEGER NOT NULL DEFAULT 0,
  document_path TEXT,                   -- private file, never served publicly
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  admin_comment TEXT,
  created_at TEXT NOT NULL,
  reviewed_at TEXT
);
INSERT INTO "verification_requests" VALUES('vr_s2','s2','uni_nitj','NJ2441124950','tushar.kaur25@nitj.ac.in',1,NULL,'rejected','Student ID could not be matched to the university email.','2026-11-17T16:34:15.561Z','2026-11-22T04:34:15.561Z');
INSERT INTO "verification_requests" VALUES('vr_s3','s3','uni_gndu','GN2508867684','kabir.grewal12@gndu.ac.in',1,NULL,'pending',NULL,'2026-11-12T16:34:15.561Z',NULL);
INSERT INTO "verification_requests" VALUES('vr_s17','s17','uni_pbi','PB2483873093','amrit.kapoor78@pbi.ac.in',1,NULL,'pending',NULL,'2026-11-15T16:34:15.562Z',NULL);
INSERT INTO "verification_requests" VALUES('vr_s19','s19','uni_pu','PU2600703001','yash.joshi72@pu.ac.in',1,NULL,'pending',NULL,'2026-11-19T16:34:15.562Z',NULL);
INSERT INTO "verification_requests" VALUES('vr_s21','s21','uni_pu','PU2537333671','tushar.singh26@pu.ac.in',1,NULL,'pending',NULL,'2026-11-11T16:34:15.562Z',NULL);
INSERT INTO "verification_requests" VALUES('vr_s30','s30','uni_pbi','PB2522645233','meera.bajwa7@pbi.ac.in',1,NULL,'pending',NULL,'2026-11-20T16:34:15.562Z',NULL);
INSERT INTO "verification_requests" VALUES('vr_s46','s46','uni_gndu','GN2338499057','arjun.kapoor74@gndu.ac.in',1,NULL,'pending',NULL,'2026-11-17T16:34:15.563Z',NULL);
INSERT INTO "verification_requests" VALUES('vr_s48','s48','uni_gndu','GN2227323673','amrit.gupta25@gndu.ac.in',1,NULL,'rejected','Student ID could not be matched to the university email.','2026-11-18T16:34:15.563Z','2026-11-22T04:34:15.563Z');
CREATE TABLE wishlists (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  price_at_add REAL NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, product_id)
);
INSERT INTO "wishlists" VALUES('u1','p5',3500.0,'2026-11-21T16:34:15.566Z');
INSERT INTO "wishlists" VALUES('u2','p1',48000.0,'2026-11-15T16:34:15.566Z');
INSERT INTO "wishlists" VALUES('u2','p4',34000.0,'2026-11-15T16:34:15.566Z');
INSERT INTO "wishlists" VALUES('u3','p1',48000.0,'2026-11-12T16:34:15.566Z');
INSERT INTO "wishlists" VALUES('u3','p4',34000.0,'2026-11-17T16:34:15.566Z');
INSERT INTO "wishlists" VALUES('u3','p5',3500.0,'2026-11-14T16:34:15.566Z');
CREATE INDEX idx_products_status ON products(status, moderation_status, created_at);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_messages_conv ON messages(conversation_id, created_at);
CREATE INDEX idx_notifications_user ON notifications(user_id, created_at);
COMMIT;
