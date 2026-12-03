// Seed data and the bundled art library. Everything here can be changed later in /admin.

export type LibraryItem = { id: string; photo: string; character: string | null; costume: string };

// One entry per reference photo that was sent. `character` is the costume portrait made from
// that photo; null means it has not been made yet (the site then shows the real photo in a
// costume frame). Which photo belongs to which member is matched by an organizer in /admin.
export const LIBRARY: LibraryItem[] = [
  { id: "s01", photo: "/art/photos/p01.jpg", character: "/art/characters/c01.jpg", costume: "พ่อมด" },
  { id: "s02", photo: "/art/photos/p02.jpg", character: "/art/characters/c02.jpg", costume: "พิธีกรเกมโชว์" },
  { id: "s03", photo: "/art/photos/p03.jpg", character: "/art/characters/c03.jpg", costume: "พ่อครัว" },
  { id: "s04", photo: "/art/photos/p04.jpg", character: "/art/characters/c04.jpg", costume: "พ่อค้าตลาดน้ำ" },
  { id: "s05", photo: "/art/photos/p05.jpg", character: "/art/characters/c05.jpg", costume: "พยาบาล" },
  { id: "s06", photo: "/art/photos/p06.jpg", character: "/art/characters/c06.jpg", costume: "พระเอกลิเก" },
  { id: "s07", photo: "/art/photos/p07.jpg", character: "/art/characters/c07.jpg", costume: "พนักงานดับเพลิง" },
  { id: "s08", photo: "/art/photos/p08.jpg", character: "/art/characters/c08.jpg", costume: "พรรณไม้" },
  { id: "s09", photo: "/art/photos/p09.jpg", character: "/art/characters/c09.jpg", costume: "พ่อบ้าน" },
  { id: "s10", photo: "/art/photos/p10.jpg", character: "/art/characters/c10.jpg", costume: "พนักงานต้อนรับบนเครื่องบิน" },
  { id: "s11", photo: "/art/photos/p11.jpg", character: "/art/characters/c11.jpg", costume: "พรานป่า" },
  { id: "s12", photo: "/art/photos/p12.jpg", character: "/art/characters/c12.jpg", costume: "พญานาค" },
  { id: "s13", photo: "/art/photos/p13.jpg", character: "/art/characters/c13.jpg", costume: "พิซซ่า" },
  { id: "s14", photo: "/art/photos/p14.jpg", character: "/art/characters/c14.jpg", costume: "พริก" },
  { id: "s15", photo: "/art/photos/p15.jpg", character: "/art/characters/c15.jpg", costume: "พนักงานพร้อมพัก" },
  { id: "s16", photo: "/art/photos/p16.jpg", character: "/art/characters/c16.jpg", costume: "พนักงานส่งพัสดุ" },
  { id: "s17", photo: "/art/photos/p17.jpg", character: "/art/characters/c17.jpg", costume: "พ่อค้าแพะ" },
  { id: "s18", photo: "/art/photos/p18.jpg", character: "/art/characters/c18.jpg", costume: "แพนด้า" },
];

export const SEED_MEMBERS: { nickname: string; character: string }[] = [
  { nickname: "เก๋", character: "พ่อเก๋" },
  { nickname: "เติ้ล", character: "พลังเติ้ล" },
  { nickname: "แตง", character: "พริกแตง" },
  { nickname: "ทวน", character: "พ่อมดทวน" },
  { nickname: "ไต้ฝุ่น", character: "พายุไต้ฝุ่น" },
  { nickname: "พฤกษ์", character: "พรานพฤกษ์" },
  { nickname: "ปลา", character: "พญาปลา" },
  { nickname: "ตัง", character: "พ่อเลี้ยงตัง" },
  { nickname: "เมษ์", character: "พิธีกรเมษ์" },
  { nickname: "แนน", character: "พยาบาลแนน" },
  { nickname: "อุ่น", character: "พายอุ่น" },
  { nickname: "อลัน", character: "พระเอกอลัน" },
  { nickname: "วัลย์", character: "พวงวัลย์" },
  { nickname: "ปั้น", character: "พระปั้น" },
  { nickname: "พัตเตอร์", character: "พลังพัตเตอร์" },
  { nickname: "อ้อน", character: "พุดดิ้งอ้อน" },
  { nickname: "ฟ้า", character: "พระพายฟ้า" },
];

export type ScheduleItem = { time: string; title: string; scene: "meeting" | "break" | "opening" | "dinner" | "party" };
export type Activity = { key: "costume" | "lucky" | "games" | "gift"; title: string; body: string; items?: string[] };

export type EventSettings = {
  dateText: string;
  venue: string;
  announcement: string;
  schedule: ScheduleItem[];
  activities: Activity[];
  rules: string[];
  minGift: number;
  giftExamples: string[];
  closeAtText: string;
  images: Record<string, string>; // optional overrides for page illustrations (asset urls)
};

export const DEFAULT_EVENT: EventSettings = {
  dateText: "18 ธันวาคม 2569 (รอยืนยัน)",
  venue: "Coming Soon",
  announcement: "ปีนี้แพะพาเฮ! แต่งตัวธีม พ. มาให้สุด เตรียมของขวัญ พ. ไว้แลก แล้วมาลุ้นรางวัลด้วยกัน",
  schedule: [
    { time: "15.00–16.30 น.", title: "ประชุมฝ่าย บขย.", scene: "meeting" },
    { time: "16.30–17.00 น.", title: "พักเบรก", scene: "break" },
    { time: "17.00 น.", title: "Opening โดยพ่อเก๋", scene: "opening" },
    { time: "หลัง Opening", title: "รับประทานอาหารร่วมกัน", scene: "dinner" },
    { time: "18.00 น. เป็นต้นไป", title: "กิจกรรมปีใหม่และสังสรรค์", scene: "party" },
  ],
  activities: [
    {
      key: "costume",
      title: "Best Costume",
      body: "ประกวดชุดแต่งกายธีม พ. แต่งเป็นอะไรก็ได้ที่ขึ้นต้นด้วย พ. ยิ่งสร้างสรรค์ ยิ่งมีลุ้นรางวัล",
      items: ["พ่อค้า", "พญานาค", "พิซซ่า", "พัดลม", "พริก", "พะโล้", "พยาบาล", "พนักงานพร้อมพัก"],
    },
    { key: "lucky", title: "Lucky Draw", body: "ลุ้นรางวัลที่ทุกคนอยากได้ กล่องปริศนา ทองคำ เงินสด และของรางวัลพรีเมียม รางวัลจริงเปิดในงานเท่านั้น!" },
    {
      key: "games",
      title: "เกมสานสามัคคี",
      body: "4 ส่วนงานแข่งกันแบบไม่มีใครยอมใคร",
      items: ["Horse Racing — เกมแข่งม้า", "Doraemon Card Game — เกมการ์ดโดราเอมอน", "SPARK Racing Challenge — เกมขับรถ"],
    },
    { key: "gift", title: "Gift Exchange", body: "จับฉลากแลกของขวัญธีม พ. ทุกคนจะได้ชื่อผู้รับของขวัญของตัวเองแบบลับเฉพาะ" },
  ],
  rules: [
    "ของขวัญมูลค่าไม่ต่ำกว่า {min} บาท",
    "ของขวัญต้องขึ้นต้นด้วย พ.",
    "ตีความได้อย่างสร้างสรรค์",
    "จับไม่ได้ชื่อตัวเอง",
    "ผู้รับของขวัญไม่ซ้ำกัน",
    "จับได้ครั้งเดียว",
    "เก็บชื่อผู้รับเป็นความลับจนถึงวันงาน",
  ],
  minGift: 500,
  giftExamples: ["พัดลม", "พาวเวอร์แบงก์", "พรม", "พันธุ์ไม้", "พิซซ่า", "พวงกุญแจ", "พระเครื่อง", "พาไปพักผ่อน (Travel Voucher)"],
  closeAtText: "ปิดรับสมัคร 12 ธันวาคม 2569",
  images: {},
};

export const SEED_BUDGET = [
  { kind: "income", label: "ผจ.บขย.", amount: 15000 },
  { kind: "income", label: "ผจก.ส่วน 4 ท่าน × 5,000", amount: 20000 },
  { kind: "plan", label: "สถานที่และอาหาร", amount: 15000 },
  { kind: "plan", label: "Lucky Draw", amount: 15000 },
  { kind: "plan", label: "Best Costume", amount: 3000 },
  { kind: "plan", label: "เกมสานสามัคคี", amount: 2000 },
] as const;
