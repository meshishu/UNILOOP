const db = require("./db");

const userPublic = (u) => u && ({
  id: u.id, name: u.name, photoURL: u.photo_url || undefined,
  university: u.university_name || undefined, campus: u.campus || undefined,
  verified: !!u.verified, rating: u.rating, ratingCount: u.rating_count, createdAt: u.created_at,
});
const userSelf = (u) => ({
  ...userPublic(u), email: u.email, phone: u.phone || undefined, role: u.role,
  verificationStatus: u.verification_status, universityId: u.university_id || undefined,
  sellerProUntil: u.seller_pro_until || undefined,
});

const PRODUCT_SELECT = `
  SELECT p.*, u.name AS seller_name, u.verified AS seller_verified, u.banned AS seller_banned, u.rating AS seller_rating,
         un.name AS university_name
  FROM products p
  JOIN users u ON u.id = p.seller_id
  LEFT JOIN universities un ON un.id = p.university_id`;

function attachImages(rows) {
  if (!rows.length) return [];
  const ids = rows.map(r => r.id);
  const imgs = db.all(
    `SELECT product_id, url FROM product_images WHERE product_id IN (${ids.map(() => "?").join(",")})
     ORDER BY position`, ...ids);
  const map = {};
  for (const i of imgs) (map[i.product_id] ||= []).push(i.url);
  return rows.map(r => ({
    id: r.id, sellerId: r.seller_id, title: r.title, description: r.description,
    category: r.category, subcategory: r.subcategory || undefined,
    price: r.price, originalPrice: r.original_price ?? undefined, condition: r.condition,
    brand: r.brand || undefined, images: map[r.id] || [], location: r.location,
    university: r.university_name || undefined, universityId: r.university_id || undefined, status: r.status,
    moderationStatus: r.moderation_status, featured: !!r.featured, boost: !!r.boost,
    negotiable: !!r.negotiable, views: r.views, createdAt: r.created_at, updatedAt: r.updated_at,
    seller: { id: r.seller_id, name: r.seller_name, verified: !!r.seller_verified, rating: r.seller_rating },
  }));
}

module.exports = { userPublic, userSelf, PRODUCT_SELECT, attachImages };
