// Seeds realistic DEMO data (universities, students, listings, chats, offers,
// completed sales + reviews, reports, verification requests, ads).
// Usage: node seed.js [--reset]
// All seeded accounts use the DEMO password below. Change/delete before production.
const db = require("./lib/db");
const { hashPassword } = require("./lib/security");

const DEMO_PASSWORD = "Password@123";
const ADMIN_PASSWORD = "Admin@12345";

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20260922);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const daysAgo = (d, jitterH = 0) => new Date(Date.now() - d * 864e5 - Math.floor(rnd() * jitterH) * 36e5).toISOString();
const iso = (ms) => new Date(ms).toISOString();

const UNIS = [
  ["uni_lpu", "Lovely Professional University", "lpu.in", "Phagwara", "Punjab", "LPU"],
  ["uni_cu", "Chandigarh University", "cumail.in", "Mohali", "Punjab", "CU"],
  ["uni_pu", "Panjab University", "pu.ac.in", "Chandigarh", "Chandigarh", "PU"],
  ["uni_gndu", "Guru Nanak Dev University", "gndu.ac.in", "Amritsar", "Punjab", "GN"],
  ["uni_thapar", "Thapar Institute of Engineering and Technology", "thapar.edu", "Patiala", "Punjab", "TH"],
  ["uni_iitrpr", "IIT Ropar", "iitrpr.ac.in", "Rupnagar", "Punjab", "IR"],
  ["uni_nitj", "NIT Jalandhar", "nitj.ac.in", "Jalandhar", "Punjab", "NJ"],
  ["uni_pbi", "Punjabi University", "pbi.ac.in", "Patiala", "Punjab", "PB"],
];
const CATEGORIES = [
  ["books", "Books", "BookOpen"], ["electronics", "Electronics", "Cpu"], ["laptops", "Laptops", "Laptop"],
  ["mobiles", "Mobiles", "Smartphone"], ["hostel-items", "Hostel Items", "Home"], ["furniture", "Furniture", "Sofa"],
  ["study-materials", "Study Materials", "Notebook"], ["sports", "Sports", "Dumbbell"], ["clothing", "Clothing", "Shirt"],
  ["shoes", "Shoes", "Footprints"], ["accessories", "Accessories", "Watch"], ["bicycles", "Bicycles", "Bike"],
  ["vehicles", "Vehicles", "Car"], ["gaming", "Gaming", "Gamepad2"], ["services", "Services", "Wrench"], ["other", "Other", "Package"],
];
const FIRST = ["Aarav","Vivaan","Aditya","Arjun","Karan","Rohit","Harpreet","Gurpreet","Jaspreet","Manpreet","Ishaan","Kabir","Dev","Neel","Yash","Ananya","Priya","Simran","Kavya","Meera","Ishita","Diya","Tanvi","Riya","Sneha","Navjot","Amrit","Pooja","Nisha","Sanya","Aman","Rahul","Vikram","Sahil","Tushar","Mehak","Jasleen","Kiran","Bhavya","Aisha"];
const LAST = ["Sharma","Singh","Kaur","Verma","Gill","Mehta","Bedi","Nair","Khanna","Sandhu","Bansal","Chopra","Arora","Malhotra","Joshi","Reddy","Iyer","Kapoor","Dhillon","Grewal","Bajwa","Saini","Thakur","Gupta","Mittal"];
const PROGRAMS = [
  ["Computer Science & Engineering", "B.Tech CSE", 4], ["Electronics & Communication", "B.Tech ECE", 4], ["Mechanical Engineering", "B.Tech ME", 4],
  ["Civil Engineering", "B.Tech CE", 4], ["Business Administration", "BBA", 3], ["Business Administration", "MBA", 2],
  ["Computer Applications", "BCA", 3], ["Computer Applications", "MCA", 2], ["Biotechnology", "B.Sc Biotechnology", 3],
  ["Law", "BA LLB", 5], ["Design", "B.Des", 4], ["Pharmacy", "B.Pharm", 4],
];
const HOSTELS = ["Boys Hostel 1", "Boys Hostel 4", "Girls Hostel 2", "Girls Hostel 5", "Block A", "Block C", "Day Scholar"];

const IMG = {
  books: "photo-1544716278-ca5e3f4abd8c", electronics: "photo-1505740420928-5e560c06d30e", laptops: "photo-1517336714731-489689fd1ca8",
  mobiles: "photo-1632661674596-df8be070a5c5", furniture: "photo-1518455027359-f3f8164ba6bd", "hostel-items": "photo-1571175443880-49e1d25b2bc5",
  "study-materials": "photo-1456513080510-7bf3a84b82f8", sports: "photo-1521587760476-6c12a4b040da", clothing: "photo-1489987707025-afc232f7ea0f",
  shoes: "photo-1542291026-7eec264c27ff", accessories: "photo-1523275335684-37898b6baf30", bicycles: "photo-1485965120184-e220f721d03e",
  vehicles: "photo-1558981806-ec527fa84c39", gaming: "photo-1606813907291-d86efa9b94db", services: "photo-1521737604893-d14cc237f11d", other: "photo-1513519245088-0e12902e5a38",
};
const img = (cat, w = 800) => `https://images.unsplash.com/${IMG[cat]}?w=${w}`;

// title, category, subcategory, price, originalPrice, condition, brand, description
const TEMPLATES = [
  ["Engineering Mathematics Vol. 2 — B.S. Grewal", "books", "Engineering", 350, 900, "good", null, "Standard 2nd-year maths text. Some pencil notes in margins, no torn pages."],
  ["Operating System Concepts — Silberschatz (9th Ed.)", "books", "Engineering", 500, 1400, "good", null, "Dinosaur book for the OS course. Clean copy, light highlighting on 3 chapters."],
  ["Casio fx-991EX Scientific Calculator", "electronics", "Calculators", 650, 1300, "like-new", "Casio", "Used for one semester. Works perfectly, cover included."],
  ["Sony WH-CH510 Wireless Headphones", "electronics", "Audio", 1400, 3000, "good", "Sony", "35h battery, comfortable for long study sessions. Minor wear on ear pads."],
  ["Dell Inspiron 15 — i5 11th Gen, 8GB/512GB SSD", "laptops", "Windows", 31000, 52000, "good", "Dell", "Solid for coding and assignments. Battery lasts ~4 hrs. Charger included."],
  ["HP Pavilion 14 — Ryzen 5, 16GB RAM", "laptops", "Windows", 36500, 58000, "like-new", "HP", "Bought last year, barely used. Comes with sleeve and mouse."],
  ["Samsung Galaxy M31 (6GB/128GB)", "mobiles", "Android", 8500, 17000, "good", "Samsung", "Works great, small scratch on back. Box and charger available."],
  ["OnePlus Nord CE 3 Lite", "mobiles", "Android", 12500, 19999, "like-new", "OnePlus", "8 months old, always with tempered glass. 67W charger included."],
  ["Hostel Bucket + Mug + Clothes Hanger Set", "hostel-items", "Essentials", 250, 600, "good", null, "Complete starter set, selling because I'm graduating."],
  ["Electric Kettle 1.5L", "hostel-items", "Kitchen", 400, 899, "good", "Prestige", "Works perfectly. Great for Maggi and tea in the hostel."],
  ["Single Bed Mattress (Orthopedic)", "furniture", "Hostel", 1800, 4500, "good", null, "6 months used with a mattress protector. Pickup from hostel gate."],
  ["Ergonomic Study Chair", "furniture", "Chairs", 2200, 5500, "like-new", null, "Adjustable height, lumbar support. Saves your back during exams."],
  ["CSE Semester 3–4 Handwritten Notes (Topper)", "study-materials", "Notes", 300, null, "good", null, "Neat handwritten notes for DSA, DBMS, OS and CN. Scanned copies also included."],
  ["GATE 2026 CSE Test Series + Previous Papers", "study-materials", "Exam prep", 600, 2500, "like-new", null, "Complete printed material, unused after I switched plans."],
  ["Cosco Football — Size 5", "sports", "Football", 350, 800, "good", "Cosco", "Played with a few times, holds air well."],
  ["Yonex Badminton Racket (Astrox)", "sports", "Badminton", 1800, 4200, "good", "Yonex", "Great control. Strings replaced recently. Cover included."],
  ["University Hoodie — Navy (M)", "clothing", "Hoodies", 450, 1200, "like-new", null, "Worn twice. Warm fleece lining, perfect for Punjab winters."],
  ["Formal Blazer — Black (40)", "clothing", "Formals", 900, 3500, "good", "Raymond", "Used for two placement events. Dry cleaned."],
  ["Nike Revolution Running Shoes (UK 9)", "shoes", "Sports", 1700, 3995, "good", "Nike", "Comfortable daily trainers, still plenty of tread."],
  ["Fossil Analog Watch — Brown Leather", "accessories", "Watches", 2400, 7500, "like-new", "Fossil", "Gifted but rarely worn. Box included."],
  ["Laptop Backpack 30L (Waterproof)", "accessories", "Bags", 550, 1500, "good", "Wildcraft", "Plenty of compartments, padded laptop sleeve."],
  ["Hero Sprint Gear Cycle", "bicycles", "Gear cycles", 4200, 9500, "good", "Hero", "Perfect for campus commutes. New tyres fitted last month."],
  ["Honda Activa 5G (2018)", "vehicles", "Scooters", 38000, null, "fair", "Honda", "Single owner, 31,000 km. Papers clear. Selling after graduation."],
  ["PS4 Slim 500GB + 2 Games", "gaming", "Consoles", 14500, 28000, "good", "Sony", "Includes one controller, HDMI cable, FIFA 23 and GTA V."],
  ["Mechanical Keyboard (Blue Switch, RGB)", "gaming", "Peripherals", 1500, 3200, "like-new", "Redragon", "Clicky and satisfying. All keys work, includes keycap puller."],
  ["Python & DSA Tutoring (per hour)", "services", "Tutoring", 300, null, "new", null, "Final-year CSE student offering weekend sessions. Beginner friendly."],
  ["Portable Whiteboard + Markers", "other", "Study", 500, 1100, "good", null, "Great for group study and problem solving."],
];

const MSGS = [
  ["Hi! Is this still available?", "Yes it is! Are you on campus?"],
  ["Can you share more photos?", "Sure, sending them now. Everything works fine."],
  ["Would you take a little less?", "I can come down a bit if you pick it up today."],
  ["Where can we meet?", "Near the main library gate works for me."],
];

function reset() {
  for (const t of ["reviews","reports","blocks","notifications","verification_requests","advertisements","wishlists","offers","transactions","messages","conversations","product_images","products","password_resets","sessions","students","users","categories","universities"])
    db.raw.exec(`DELETE FROM ${t}`);
}

function seed() {
  const adminHash = hashPassword(ADMIN_PASSWORD);
  db.tx(() => {
    for (const [id, name, domain, city, state] of UNIS) db.run("INSERT INTO universities VALUES (?,?,?,?,?)", id, name, domain, city, state);
    for (const [slug, name, icon] of CATEGORIES) db.run("INSERT INTO categories (slug,name,icon,active) VALUES (?,?,?,1)", slug, name, icon);

    // ---- users ----
    const users = []; // {id, uniId, verified}
    const addUser = (u) => {
      db.run(`INSERT INTO users (id,name,email,password_hash,phone,photo_url,university_id,campus,role,verified,verification_status,rating,rating_count,banned,created_at)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,0,0,0,?)`,
        u.id, u.name, u.email, u.hash, u.phone ?? null, u.photo ?? null, u.uniId ?? null, u.campus ?? null, u.role ?? "user", u.verified ? 1 : 0, u.vs ?? "unverified", u.createdAt);
    };
    addUser({ id: "admin1", name: "UNI LOOP Admin", email: "admin@uniloop.app", hash: adminHash, role: "admin", verified: true, vs: "verified", createdAt: daysAgo(400) });
    const demoHash = hashPassword(DEMO_PASSWORD);
    const named = [
      { id: "u1", name: "Ananya Sharma", email: "ananya@lpu.in", uniId: "uni_lpu", campus: "Phagwara", verified: true, photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200" },
      { id: "u2", name: "Rohan Mehta", email: "rohan@lpu.in", uniId: "uni_lpu", campus: "Phagwara", verified: true, photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200" },
      { id: "u3", name: "Simran Kaur", email: "simran@gmail.com", uniId: null, campus: "Jalandhar", verified: false, photo: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200" },
    ];
    for (const n of named) { addUser({ ...n, hash: demoHash, vs: n.verified ? "verified" : "unverified", createdAt: daysAgo(between(150, 300)) }); users.push(n); }

    // ---- students (48) with academic profiles ----
    const usedEmails = new Set(named.map(n => n.email)), usedIds = new Set();
    const uniCode = Object.fromEntries(UNIS.map(u => [u[0], u[5]]));
    for (let i = 0; i < 48; i++) {
      const uni = pick(UNIS), first = pick(FIRST), last = pick(LAST);
      let email = `${first}.${last}${between(1, 99)}@${uni[2]}`.toLowerCase();
      while (usedEmails.has(email)) email = `${first}.${last}${between(100, 999)}@${uni[2]}`.toLowerCase();
      usedEmails.add(email);
      const [dept, course, dur] = pick(PROGRAMS);
      const year = between(1, dur), gradYear = 2026 + (dur - year) + (new Date().getMonth() > 5 ? 1 : 0);
      let sid; do { sid = `${uniCode[uni[0]]}${between(22, 26)}${String(between(0, 99999999)).padStart(8, "0")}`; } while (usedIds.has(sid)); usedIds.add(sid);
      const roll = rnd();
      const vs = roll < 0.72 ? "verified" : roll < 0.86 ? "pending" : roll < 0.93 ? "rejected" : "unverified";
      const id = `s${i + 1}`;
      addUser({ id, name: `${first} ${last}`, email, hash: demoHash, phone: `9${between(100000000, 999999999)}`, uniId: uni[0], campus: uni[3],
        verified: vs === "verified", vs, createdAt: daysAgo(between(5, 330)) });
      db.run("INSERT INTO students VALUES (?,?,?,?,?,?,?)", id, sid, dept, course, year, gradYear, pick(HOSTELS));
      users.push({ id, uniId: uni[0], verified: vs === "verified", vs, email, sid, city: uni[3] });
      if (vs === "pending" || vs === "rejected") {
        db.run(`INSERT INTO verification_requests (id,user_id,university_id,student_id_number,university_email,email_domain_match,document_path,status,admin_comment,created_at,reviewed_at)
                VALUES (?,?,?,?,?,1,NULL,?,?,?,?)`, `vr_${id}`, id, uni[0], sid, email, vs, vs === "rejected" ? "Student ID could not be matched to the university email." : null,
          daysAgo(between(1, 12)), vs === "rejected" ? daysAgo(0.5) : null);
      }
    }
    // students table rows for the two named LPU students
    db.run("INSERT INTO students VALUES (?,?,?,?,?,?,?)", "u1", "LPU2211002345", "Computer Science & Engineering", "B.Tech CSE", 3, 2027, "Girls Hostel 2");
    db.run("INSERT INTO students VALUES (?,?,?,?,?,?,?)", "u2", "LPU2211007788", "Mechanical Engineering", "B.Tech ME", 3, 2027, "Boys Hostel 4");

    const students = users.filter(u => u.uniId);
    const sellerPool = users.filter(u => u.id !== "admin1");

    // ---- products ----
    let pid = 0;
    const addProduct = (p) => {
      db.run(`INSERT INTO products (id,seller_id,title,description,category,subcategory,price,original_price,condition,brand,location,university_id,status,moderation_status,featured,boost,negotiable,views,created_at,updated_at)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'approved',?,0,?,?,?,?)`,
        p.id, p.sellerId, p.title, p.desc, p.category, p.sub ?? null, p.price, p.orig ?? null, p.cond, p.brand ?? null, p.location, p.uniId ?? null,
        p.status ?? "active", p.featured ? 1 : 0, p.negotiable === false ? 0 : 1, p.views ?? between(5, 260), p.createdAt, p.createdAt);
      (p.images ?? [img(p.category)]).forEach((u, i) => db.run("INSERT INTO product_images (product_id,url,position) VALUES (?,?,?)", p.id, u, i));
    };
    const uniById = Object.fromEntries(UNIS.map(u => [u[0], u]));
    const locOf = (u) => (u.uniId ? `${uniById[u.uniId][3]}, ${uniById[u.uniId][4]}` : "Jalandhar, Punjab");

    // hand-written flagship listings (same ids as the frontend's original mock data)
    const flag = [
      ["p1","u1","MacBook Air M1 (2020) — 8GB/256GB","Barely used, mostly for notes and browsing. Battery health 92%. Comes with original charger and box. No scratches on screen.","laptops","Apple",48000,62000,"like-new",true,5,[img("laptops"),"https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800"]],
      ["p2","u2","Data Structures & Algorithms — Cormen (3rd Ed.)","Course textbook for 2nd year CSE. Minor highlighting in first 3 chapters, otherwise clean.","books",null,450,1200,"good",false,12],
      ["p3","u3","Study Table with Chair","Compact wooden study table, perfect for hostel rooms. Chair included. Pickup only.","furniture",null,1500,null,"good",false,20],
      ["p4","u1","iPhone 13 (128GB) — Midnight","Excellent condition, always used with case + screen guard. Battery health 88%.","mobiles","Apple",34000,54000,"like-new",true,9],
      ["p5","u2","Mountain Bicycle — 21 Speed","Great for campus commute. Recently serviced, new brake pads.","bicycles",null,3200,6500,"good",false,14],
      ["p6","u3","Badminton Racket Set (2 rackets + shuttlecocks)","Yonex rackets, used for one semester. Great grip, no cracks.","sports","Yonex",800,2200,"good",false,18],
      ["p7","u1","Mini Fridge — 45L (Hostel Size)","Perfect for hostel rooms. Works perfectly, selling because I'm graduating.","hostel-items",null,3800,6000,"good",true,7],
      ["p8","u2","PS5 Digital Edition + 2 Controllers","Barely used, includes FIFA 24 and Spider-Man 2 digital copies.","gaming","Sony",32000,44000,"like-new",true,3],
    ];
    for (const [id, sellerId, title, desc, category, brand, price, orig, cond, featured, d, images] of flag) {
      const s = users.find(u => u.id === sellerId);
      addProduct({ id, sellerId, title, desc, category, brand, price, orig, cond, featured, createdAt: daysAgo(d, 10), location: locOf(s), uniId: s.uniId, images, negotiable: id !== "p4" });
    }
    // generated listings by random sellers
    const generated = [];
    for (const t of TEMPLATES) {
      const seller = pick(sellerPool.filter(u => u.id !== "admin1"));
      const [title, category, sub, price, orig, cond, brand, desc] = t;
      const id = `p${9 + pid++}`;
      addProduct({ id, sellerId: seller.id, title, desc, category, sub, price, orig, cond, brand, createdAt: daysAgo(between(0, 55), 20), location: locOf(seller), uniId: seller.uniId, featured: rnd() < 0.15 });
      generated.push({ id, sellerId: seller.id, price, title, category });
    }
    // sold items (each backed by a real completed transaction below)
    const soldDefs = [
      ["Arduino Starter Kit", "electronics", 900], ["Lab Coat (M) + Goggles", "other", 350], ["Drafter + Engineering Drawing Kit", "study-materials", 450],
      ["Boat Rockerz 255 Neckband", "electronics", 800], ["Intro to Algorithms Notes Bundle", "study-materials", 250], ["Cricket Bat — English Willow", "sports", 2200],
    ];
    const soldSellers = ["u1", "u1", "u1", "u2", "u2", ...[pick(students).id]];
    const sales = [];
    soldDefs.forEach(([title, category, price], i) => {
      const sellerId = soldSellers[i] ?? "u1";
      const buyer = pick(students.filter(s => s.id !== sellerId));
      const s = users.find(u => u.id === sellerId);
      const id = `p${9 + pid++}`;
      const when = daysAgo(between(10, 80));
      addProduct({ id, sellerId, title, desc: `${title} — sold on UNI LOOP.`, category, price: price + 100, cond: "good", status: "sold", createdAt: when, location: locOf(s), uniId: s.uniId, views: between(30, 200) });
      const tid = `t${i + 1}`;
      db.run(`INSERT INTO transactions (id,kind,buyer_id,seller_id,product_id,amount,status,payment_status,created_at,completed_at)
              VALUES (?,'sale',?,?,?,?,'completed','unpaid',?,?)`, tid, buyer.id, sellerId, id, price, when, when);
      sales.push({ tid, buyerId: buyer.id, sellerId });
    });
    const COMMENTS_S = ["Smooth transaction, item exactly as described!", "Great seller, met on time.", "Good communication, would buy again.", "Item was in better condition than expected."];
    const COMMENTS_B = ["Paid promptly and was easy to coordinate with.", "Polite buyer, quick pickup.", "Great experience, thank you!"];
    sales.forEach((s, i) => {
      db.run("INSERT INTO reviews VALUES (?,?,?,?,?,?,?)", `r${i}a`, s.tid, s.buyerId, s.sellerId, i === 2 ? 4 : 5, pick(COMMENTS_S), daysAgo(between(1, 9)));
      if (i % 2 === 0) db.run("INSERT INTO reviews VALUES (?,?,?,?,?,?,?)", `r${i}b`, s.tid, s.sellerId, s.buyerId, between(4, 5), pick(COMMENTS_B), daysAgo(between(1, 9)));
    });
    // one pending (in-progress) sale: reserved item
    const rid = generated[2];
    db.run("UPDATE products SET status='reserved' WHERE id=?", rid.id);
    db.run(`INSERT INTO transactions (id,kind,buyer_id,seller_id,product_id,amount,status,payment_status,created_at) VALUES ('t_pending',?,?,?,?,?,'pending','unpaid',?)`,
      "sale", pick(students.filter(s => s.id !== rid.sellerId)).id, rid.sellerId, rid.id, rid.price, daysAgo(1));

    // recompute ratings from real review rows
    db.run(`UPDATE users SET rating = COALESCE((SELECT ROUND(AVG(rating),1) FROM reviews WHERE reviewed_user_id=users.id),0),
            rating_count = (SELECT COUNT(*) FROM reviews WHERE reviewed_user_id=users.id)`);

    // ---- conversations & messages ----
    const convTargets = ["p1", "p4", "p8", "p2", "p5", ...generated.slice(0, 4).map(g => g.id)];
    convTargets.forEach((productId, i) => {
      const p = db.get("SELECT id,seller_id,title FROM products WHERE id=?", productId);
      const buyer = pick(students.filter(s => s.id !== p.seller_id));
      const cid = `c${i + 1}`;
      const exchange = pick([MSGS[0], MSGS[1], MSGS[2]]).concat(i % 2 ? [MSGS[3][0]] : []);
      const base = Date.now() - (i + 1) * 36e5 * 7;
      const last = exchange[exchange.length - 1];
      db.run("INSERT INTO conversations VALUES (?,?,?,?,?,?)", cid, buyer.id, p.seller_id, productId, last, iso(base + (exchange.length - 1) * 6e5));
      exchange.forEach((text, j) => {
        const senderId = j % 2 === 0 ? buyer.id : p.seller_id;
        db.run("INSERT INTO messages VALUES (?,?,?,?,?,?)", `m${cid}_${j}`, cid, senderId, text, j < exchange.length - 1 ? 1 : 0, iso(base + j * 6e5));
      });
    });

    // ---- offers ----
    const offerDefs = [["p1", 44000, "pending"], ["p8", 29000, "countered"], ["p5", 2800, "pending"], ["p2", 350, "accepted"], ["p7", 3000, "rejected"], ["p4", 31000, "pending"]];
    offerDefs.forEach(([productId, amount, status], i) => {
      const p = db.get("SELECT seller_id,negotiable FROM products WHERE id=?", productId);
      const buyer = pick(students.filter(s => s.id !== p.seller_id));
      const t = iso(Date.now() - (i + 1) * 5 * 36e5);
      db.run("INSERT INTO offers VALUES (?,?,?,?,?,?,?,?,?)", `o${i + 1}`, productId, buyer.id, p.seller_id, amount, status === "countered" ? 31000 : null, status, t, t);
    });

    // ---- wishlists ----
    for (const s of ["u1", "u2", "u3"]) for (const pidw of ["p1", "p4", "p5", "p8"].slice(0, 3)) {
      const p = db.get("SELECT seller_id,price FROM products WHERE id=?", pidw);
      if (p.seller_id !== s) db.run("INSERT OR IGNORE INTO wishlists VALUES (?,?,?,?)", s, pidw, p.price + (pidw === "p5" ? 300 : 0), daysAgo(between(1, 10)));
    }

    // ---- notifications ----
    const N = [
      ["u1", "offer_received", "New offer received", "A buyer offered ₹44,000 on your MacBook Air M1.", "/offers", 0.2, 0],
      ["u1", "message", "New message", "You have a new message about your iPhone 13.", "/messages", 0.1, 0],
      ["u1", "product_sold", "Item sold", "Your Arduino Starter Kit was marked as sold.", "/sales", 20, 1],
      ["u1", "verification_approved", "You're verified!", "Your Verified Student badge is now live.", "/profile", 120, 1],
      ["u2", "offer_countered", "Counter offer", "You countered an offer on the PS5 Digital Edition.", "/offers", 0.5, 0],
      ["u3", "welcome", "Welcome to UNI LOOP", "Verify your university identity to get the Verified Student badge.", "/profile", 60, 1],
    ];
    N.forEach(([uid, type, title, msg, link, d, read], i) => db.run("INSERT INTO notifications VALUES (?,?,?,?,?,?,?,?)", `n${i + 1}`, uid, type, title, msg, read, link, daysAgo(d)));

    // ---- reports ----
    const rep = [
      [pick(students).id, "listing", "p3", "spam", "This listing looks like a duplicate post from last week."],
      [pick(students).id, "listing", generated[5].id, "wrong-info", "The description says brand new but the photos show visible wear."],
      [pick(students).id, "user", "u3", "other", "User asked me to pay outside the app before meeting."],
      [pick(students).id, "listing", generated[9].id, "fake-product", "Price seems too good to be true — suspected counterfeit."],
    ];
    rep.forEach(([rid2, tt, tid, reason, d], i) => db.run("INSERT INTO reports VALUES (?,?,?,?,?,?,?,?)", `rp${i + 1}`, rid2, tt, tid, reason, d, i === 3 ? "reviewing" : "open", daysAgo(between(0, 6))));

    // ---- ads ----
    const startD = daysAgo(2), endD = new Date(Date.now() + 60 * 864e5).toISOString();
    [["Sell your old textbooks", "books", "/sell"], ["Hostel essentials under ₹999", "hostel-items", "/category/hostel-items"], ["Get your Verified Student badge", "accessories", "/profile"]]
      .forEach(([title, cat, dest], i) => db.run("INSERT INTO advertisements VALUES (?,?,?,?,1,?,?)", `ad${i + 1}`, title, img(cat, 1200), dest, startD, endD));
  });
}

if (require.main === module) {
  const has = db.get("SELECT COUNT(*) c FROM users").c;
  if (has && !process.argv.includes("--reset")) { console.log("Database already has data. Use --reset to wipe and re-seed."); process.exit(0); }
  if (has) reset();
  seed();
  const c = (t) => db.get(`SELECT COUNT(*) c FROM ${t}`).c;
  console.log(`Seeded: ${c("universities")} universities, ${c("users")} users (${c("students")} students), ${c("products")} listings, ${c("conversations")} chats, ${c("offers")} offers, ${c("transactions")} transactions, ${c("reviews")} reviews`);
  console.log(`Demo logins -> admin@uniloop.app / ${ADMIN_PASSWORD}   |   ananya@lpu.in / ${DEMO_PASSWORD}`);
}
module.exports = { seed, reset, DEMO_PASSWORD, ADMIN_PASSWORD };
