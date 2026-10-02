import { CLOUDINARY_ASSETS } from '../utils/cloudinary';

export const INITIAL_PRODUCTS = [
  // SECTION 1: UNIVERSITY PRACTICAL FILES & LAB MANUALS
  {
    id: "cu-file-hardbound-gold",
    name: "Practical File",
    category: "practical-files",
    department: "All Departments",
    price: 40,
    originalPrice: 60,
    rating: 4.9,
    reviewsCount: 428,
    stock: 85,
    tag: "Official CU File",
    badgeColor: "emerald",
    aspectRatio: "3:4",
    image: CLOUDINARY_ASSETS.practicalFile,
    description: "Authentic Chandigarh University official practical notebook with signature red & white cover, university emblem, experiment index, and 80 GSM bleed-resistant bond sheets with official margins.",
    features: [
      "Official Chandigarh University Emblem & Discover. Learn. Empower motto",
      "120 Pages 80 GSM bleed-resistant paper",
      "One-side ruled with index & experiment log table",
      "Reinforced spine with standard 25mm margin"
    ]
  },

  // SECTION 2: BLANK A4 SHEETS (5 PACK SIZES: 12, 50, 100, 250, 500)
  {
    id: "cu-paper-10",
    name: "Blank A4 Sheets (12 Sheets)",
    category: "a4-paper",
    sheetCount: 12,
    department: "All Departments",
    price: 10,
    originalPrice: 15,
    rating: 4.8,
    reviewsCount: 142,
    stock: 350,
    tag: "12 Sheets Pack",
    badgeColor: "blue",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper12,
    description: "Quick 12-sheet emergency pack of blank A4 copier paper (75 GSM). Ideal for single lab reports, sudden printouts, or instant viva submission.",
    features: [
      "12 Loose Sheets of 75 GSM paper",
      "High brightness & smooth texture",
      "Delivered in 30-40 mins to your hostel"
    ]
  },
  {
    id: "cu-paper-50",
    name: "Blank A4 Sheets (50 Sheets)",
    category: "a4-paper",
    sheetCount: 50,
    department: "All Departments",
    price: 45,
    originalPrice: 60,
    rating: 4.8,
    reviewsCount: 285,
    stock: 220,
    tag: "50 Sheets Pack",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper50,
    description: "Standard pack of 50 high-opacity blank A4 sheets. Perfect for mid-term assignments, weekly lab practicals, and workshop technology records.",
    features: [
      "50 Blank A4 Sheets (75 GSM)",
      "Smudge-free bond paper for ball & gel pens",
      "Approved for all CU lab submissions"
    ]
  },
  {
    id: "cu-paper-100",
    name: "Blank A4 Sheets (100 Sheets)",
    category: "a4-paper",
    sheetCount: 100,
    department: "All Departments",
    price: 80,
    originalPrice: 110,
    rating: 4.9,
    reviewsCount: 520,
    stock: 180,
    tag: "100 Sheets Pack",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper100,
    description: "Most popular 100-sheet blank A4 pack. Perfect thickness for standard semester practical file binding and project documentation.",
    features: [
      "100 Sheets premium 75 GSM paper",
      "High opacity, zero ink bleed-through",
      "Standard size for lace folder filing"
    ]
  },
  {
    id: "cu-paper-250",
    name: "Blank A4 Sheets (250 Sheets - Half Ream)",
    category: "a4-paper",
    sheetCount: 250,
    department: "All Departments",
    price: 175,
    originalPrice: 220,
    rating: 4.9,
    reviewsCount: 430,
    stock: 110,
    tag: "250 Sheets (Half Ream)",
    badgeColor: "purple",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper250,
    description: "Roommate split half-ream containing 250 sheets of genuine JK Copier A4 paper. Waterproof packed with edge protectors.",
    features: [
      "Exact 250 Sheets count",
      "Original JK Copier 75 GSM paper",
      "Waterproof shrink-wrapped packaging"
    ]
  },
  {
    id: "cu-paper-500",
    name: "Blank A4 Sheets (500 Sheets - Full Ream)",
    category: "a4-paper",
    sheetCount: 500,
    department: "All Departments",
    price: 329,
    originalPrice: 390,
    rating: 5.0,
    reviewsCount: 890,
    stock: 95,
    tag: "500 Sheets (Full Ream)",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper500,
    description: "Full 500 sheets factory sealed ream of authentic JK Copier A4 paper (75 GSM). ColorLok technology for crisp black text and high contrast.",
    features: [
      "Full 500 Sheets factory sealed ream",
      "75 GSM high-opacity paper (no bleed-through)",
      "Zero printer jams guaranteed"
    ]
  },

  // SECTION 3: HOSTEL ESSENTIALS & PENS
  {
    id: "cu-pen-hauser-xo",
    name: "Hauser XO Ball Pen",
    category: "essentials",
    department: "Stationery",
    price: 10,
    originalPrice: 10,
    rating: 4.9,
    reviewsCount: 340,
    stock: 250,
    tag: "₹10 Exam Pen",
    badgeColor: "blue",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.hauserXO,
    description: "Smooth German fluid ink ball pen with comfortable matte grip for fast, fatigue-free exam writing. Available in Blue, Black, and Red.",
    options: [
      {
        name: "Color",
        values: ["Blue", "Black", "Red"]
      }
    ],
    features: [
      "Ultra-smooth German fluid ink technology",
      "Choice of Blue, Black, and Red ink",
      "Soft-touch matte grip for long exams",
      "Approved for all university exam answer sheets"
    ]
  },
  {
    id: "cu-pen-elkos-10",
    name: "Elkos 10 Blue Pen",
    category: "essentials",
    department: "Stationery",
    price: 10,
    originalPrice: 10,
    rating: 4.8,
    reviewsCount: 215,
    stock: 300,
    tag: "₹10 Blue Pen",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.elkos10,
    description: "Classic smooth-flow Elkos 10 ball pen with fine 0.7mm tip and waterproof blue ink. Reliable everyday campus pen.",
    options: [
      {
        name: "Color",
        values: ["Blue"]
      }
    ],
    features: [
      "Fine 0.7mm Swiss ball tip",
      "Waterproof smudge-free blue ink",
      "Long-lasting high-capacity refill",
      "Delivered to your hostel in 35 mins"
    ]
  }
];

export const INITIAL_ORDERS = [];

