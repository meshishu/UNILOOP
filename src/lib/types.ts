// Types mirror the JSON returned by the UNI LOOP REST API (backend/).

export type Condition = "new" | "like-new" | "good" | "fair" | "used";
export type ListingStatus = "draft" | "active" | "reserved" | "sold" | "removed";
export type OfferStatus = "pending" | "accepted" | "rejected" | "countered" | "expired";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export interface Me {
  id: string; name: string; email: string; phone?: string; photoURL?: string;
  university?: string; universityId?: string; campus?: string;
  verified: boolean; verificationStatus: VerificationStatus; role: "user" | "admin";
  rating: number; ratingCount: number; createdAt: string; sellerProUntil?: string;
}
export interface PublicUser {
  id: string; name: string; photoURL?: string; university?: string; campus?: string;
  verified: boolean; rating: number; ratingCount: number; createdAt: string;
}
export interface University { id: string; name: string; city: string; state: string }
export interface Category { slug: string; name: string; icon: string }

export interface Product {
  id: string; sellerId: string; title: string; description: string;
  category: string; subcategory?: string; price: number; originalPrice?: number;
  condition: Condition; brand?: string; images: string[]; location: string;
  university?: string; universityId?: string; status: ListingStatus; moderationStatus?: string;
  featured: boolean; boost: boolean; negotiable: boolean; views: number;
  createdAt: string; updatedAt: string;
  seller?: { id: string; name: string; verified: boolean; rating: number };
  priceAtAdd?: number; priceDropped?: boolean; unavailable?: boolean;
}
export interface ProductPage { total: number; page: number; limit: number; items: Product[] }

export interface ConversationSummary {
  id: string; productId?: string; productTitle?: string; lastMessage?: string; lastMessageAt?: string;
  otherId: string; otherName: string; otherPhoto?: string; otherVerified: number; unread: number;
}
export interface ChatMessage { id: string; senderId: string; message: string; read: number; createdAt: string }

export interface OfferRow {
  id: string; productId: string; buyerId: string; sellerId: string; amount: number; counterAmount?: number;
  status: OfferStatus; createdAt: string; productTitle: string; listedPrice: number; productImage?: string;
  buyerName: string; sellerName: string;
}
export interface TxRow {
  id: string; productId: string; amount: number; status: "pending" | "completed" | "cancelled";
  paymentStatus: string; createdAt: string; productTitle?: string; productImage?: string;
  counterpartName: string; counterpartId: string; reviewed: number;
}
export interface AppNotification {
  id: string; type: string; title: string; message: string; read: boolean; link?: string; createdAt: string;
}
export interface ReviewRow { id: string; rating: number; comment: string; createdAt: string; reviewerName: string }
