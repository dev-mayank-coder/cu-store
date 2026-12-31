export const CU_HOSTELS = [
  {
    category: "Zakir Blocks (Boys Hostels)",
    items: ["Zakir A", "Zakir B", "Zakir C", "Zakir D"]
  },
  {
    category: "NC Blocks (Boys Hostels)",
    items: [
      "NC 1", "NC 2", "NC 3", "NC 4", "NC 5", 
      "NC 6", "NC 7", "NC 8", "NC 9", "NC 10", "NC 11"
    ]
  }
];

export const DELIVERY_SLOTS = [
  { id: "express", label: "⚡ Super Express (Delivered in 30-40 mins)", price: 19, badge: "Most Popular" },
  { id: "evening", label: "🌙 Evening Hostel Round (7:00 PM - 9:00 PM)", price: 0, badge: "Free" },
  { id: "night", label: "🦉 Night Crammer Slot (10:30 PM - 12:30 AM)", price: 0, badge: "Free for Deadlines" },
  { id: "morning", label: "☀️ Morning Lecture Drop (8:15 AM - 9:00 AM)", price: 0, badge: "Free" }
];

export const CU_DEPARTMENTS = [
  "All Departments",
  "Computer Science & IT (CSE/AIT)",
  "Mechanical & Mechatronics",
  "Electrical & Electronics (ECE/EE)",
  "Civil & Environmental",
  "Applied Health Sciences (Pharmacy/Physio)",
  "Biotechnology & Sciences",
  "Chandigarh Law School (CLS)",
  "Management & Commerce (MBA/BBA)"
];

export const PRODUCT_CATEGORIES = [
  { id: "all", label: "All Items", icon: "Grid" },
  { id: "practical-files", label: "Practical & Lab Files", icon: "BookOpen" },
  { id: "a4-paper", label: "Blank A4 Papers & Reams", icon: "Files" },
  { id: "combo-packs", label: "Hostel Combo Kits", icon: "Package" },
  { id: "stationery", label: "Lab Stationary & Tools", icon: "PenTool" },
  { id: "print-service", label: "Custom Document Print", icon: "Printer" }
];

// Student Help & Community Links (configure via environment variables)
export const HELPLINE_NUMBERS = [
  {
    phone: import.meta.env?.VITE_HELPLINE_PRIMARY || "0000000001",
    label: "Helpline 1",
    display: import.meta.env?.VITE_HELPLINE_PRIMARY_DISPLAY || "+91 00000 00001",
    name: "Store Support"
  },
  {
    phone: import.meta.env?.VITE_RUNNER_ZAKIR_PHONE || "0000000002",
    label: "Runner (Zakir)",
    display: import.meta.env?.VITE_RUNNER_ZAKIR_DISPLAY || "+91 00000 00002",
    name: "Zakir Runner"
  },
  {
    phone: import.meta.env?.VITE_RUNNER_NC_PHONE || "0000000003",
    label: "Runner (NC)",
    display: import.meta.env?.VITE_RUNNER_NC_DISPLAY || "+91 00000 00003",
    name: "NC Runner"
  }
];

export const WHATSAPP_COMMUNITY_LINK =
  import.meta.env?.VITE_WHATSAPP_COMMUNITY_LINK || "https://chat.whatsapp.com/your-community-invite";

