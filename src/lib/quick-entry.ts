// Chat-style quick entry: understands short ledger notes in English,
// Romanized Nepali and Devanagari, e.g.
//   "ram lai 500 udharo"      -> Udhar Rs 500 to Ram
//   "sita le 1,200 tiryo"     -> Jama Rs 1,200 from Sita
//   "राम लाई ५०० उधारो"        -> Udhar Rs 500 to राम
//   "hari 2k jama cash"       -> Jama Rs 2,000 from Hari, cash
// Runs on the client, so the shopkeeper sees the preview before saving.

import { devanagariToLatin } from "./format";

export type QuickParty = { id: number; name: string; type: "customer" | "supplier"; phone: string | null };

export type QuickParse = {
  kind: "credit" | "payment" | null;
  amount: number | null; // paisa
  method: string | null;
  nameGuess: string;
  matches: QuickParty[];
  note: string;
  words: string[]; // everything that wasn't an amount, a kind or a method, in order
};

const CREDIT_WORDS = [
  "udhar", "udhaar", "udharo", "udhaaro", "credit", "baaki", "baki", "lagyo", "lageko", "liyo", "lagyo", "saman", "samaan", "maal",
  "उधार", "उधारो", "बाँकी", "बाकी", "लग्यो", "लगेको", "लियो", "सामान", "माल",
];
const PAYMENT_WORDS = [
  "jama", "jamma", "tiryo", "tiro", "tireko", "tire", "tirya", "bujhayo", "bujhaayo", "paid", "payment", "pay", "received", "aayo", "ayo", "firta",
  "जम्मा", "जमा", "तिर्यो", "तिरे", "तिरेको", "बुझायो", "बुझाए", "भुक्तानी", "आयो", "फिर्ता",
];
const PARTICLES = [
  "lai", "laai", "le", "ko", "ka", "ki", "bata", "baata", "to", "from", "for", "rs", "rs.", "npr", "rupees", "rupaiya", "rupiya", "ru", "ne", "ji", "dai", "didi", "bhai", "bahini", "sir",
  "diyo", "diye", "dinu", "gave", "given", "give", "got", "garyo", "gare", "garin", "garnu", "bhayo", "ho", "cha", "chha",
  "लाई", "ले", "को", "का", "की", "बाट", "रु", "रु.", "रू", "रुपैयाँ", "रूपैयाँ", "जी", "दाइ", "दिदी", "भाइ", "बहिनी", "दियो", "दिए", "गर्यो", "गरे", "गरिन्", "गरिन", "भयो", "हो", "छ",
];
const METHODS: Record<string, string> = {
  cash: "cash", nagad: "cash", "नगद": "cash", "क्यास": "cash",
  upi: "upi", qr: "upi", fonepay: "upi", "फोनपे": "upi",
  esewa: "wallet", khalti: "wallet", ime: "wallet", wallet: "wallet", "इसेवा": "wallet", "खल्ती": "wallet",
  bank: "bank", transfer: "bank", "बैंक": "bank",
  card: "card", "कार्ड": "card",
};

// "2 kg chini 300": the 2 is a quantity, not the money.
const UNITS = [
  "kg", "kilo", "gram", "gm", "g", "litre", "liter", "ltr", "l", "ml", "packet", "pkt", "pcs", "pc", "piece", "pieces", "dozen", "darjan", "bora", "sack", "bottle", "carton", "crate", "box", "metre", "meter", "m",
  "किलो", "केजी", "ग्राम", "लिटर", "प्याकेट", "थान", "दर्जन", "बोरा", "बोतल", "कार्टुन",
];

const VOWEL_SIGNS: Record<string, string> = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ृ": "ri", "ं": "n", "ँ": "n", "ः": "h" };
const VOWELS: Record<string, string> = { "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऋ": "ri" };
const CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "b", "श": "sh",
  "ष": "sh", "स": "s", "ह": "h",
};

/** Rough Devanagari -> Latin, good enough to match "राम" with "Ram" or "सीता" with "Sita". */
export function romanize(s: string) {
  let out = "";
  const chars = [...s];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (CONS[c]) {
      out += CONS[c];
      const next = chars[i + 1];
      if (next === "्") { i++; continue; }
      if (next && VOWEL_SIGNS[next]) continue;
      // inherent 'a' except at word end
      if (next && /[ऀ-ॿ]/.test(next)) out += "a";
      else if (!next || /\s/.test(next)) out += chars.length > 2 ? "" : "a";
    } else if (VOWEL_SIGNS[c]) out += VOWEL_SIGNS[c];
    else if (VOWELS[c]) out += VOWELS[c];
    else if (c === "्") continue;
    else out += c;
  }
  return out.toLowerCase();
}

const sentence = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const norm = (s: string) =>
  romanize(s.toLowerCase())
    .replace(/aa/g, "a").replace(/ee/g, "i").replace(/oo/g, "u").replace(/w/g, "b").replace(/v/g, "b")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();

function scoreName(query: string, name: string) {
  const q = norm(query);
  const n = norm(name);
  if (!q || !n) return 0;
  if (n === q) return 100;
  const first = n.split(" ")[0];
  if (first === q) return 80;
  if (n.startsWith(q)) return 60;
  if (n.split(" ").some((w) => w === q)) return 50;
  if (q.length >= 3 && n.includes(q)) return 30;
  return 0;
}

export function parseQuickEntry(text: string, parties: QuickParty[]): QuickParse {
  const raw = text.trim();
  const tokens = raw.replace(/(\d),(?=\d)/g, "$1").split(/[\s,]+/).filter(Boolean);
  let kind: QuickParse["kind"] = null;
  let amount: number | null = null;
  let method: string | null = null;
  const nameTokens: string[] = [];
  let sawLe = false;
  let sawDiyo = false;

  const clean = (s?: string) => (s ?? "").toLowerCase().replace(/[।.!?]+$/, "");

  for (const [i, tokRaw] of tokens.entries()) {
    const tok = clean(tokRaw);
    const latin = devanagariToLatin(tok);
    const num = latin.replace(/^(rs\.?|npr|रु\.?|रू\.?)/, "").match(/^(\d+(?:\.\d{1,2})?)(k|हजार|hajar|hazar)?$/);
    if (num && amount === null && !(UNITS.includes(clean(tokens[i + 1])) && tokens.length > 2)) {
      amount = Math.round(parseFloat(num[1]) * (num[2] ? 1000 : 1) * 100);
      continue;
    }
    if (["hajar", "hazar", "हजार", "k"].includes(tok) && amount !== null) { amount *= 1000; continue; }
    if (tok === "le" || tok === "ले") sawLe = true;
    if (["diyo", "diye", "दियो", "दिए", "gave"].includes(tok)) sawDiyo = true;
    if (METHODS[tok]) { method = METHODS[tok]; continue; }
    if (CREDIT_WORDS.includes(tok)) { kind = kind ?? "credit"; continue; }
    if (PAYMENT_WORDS.includes(tok)) { kind = "payment"; continue; }
    if (PARTICLES.includes(tok)) continue;
    nameTokens.push(tokRaw);
  }
  // "Ram le 500 diyo" = Ram gave us money. "Ram lai 500 diyo" = we gave Ram (credit).
  if (!kind && sawDiyo) kind = sawLe ? "payment" : "credit";
  if (method && !kind) kind = "payment";

  // Try the longest run of name tokens that matches a party.
  let best: { score: number; party: QuickParty }[] = [];
  let nameGuess = nameTokens.join(" ");
  for (let len = Math.min(3, nameTokens.length); len >= 1 && best.length === 0; len--) {
    for (let start = 0; start + len <= nameTokens.length; start++) {
      const q = nameTokens.slice(start, start + len).join(" ");
      if (/[\d०-९]/.test(q)) continue; // a quantity, not part of a name
      const scored = parties.map((p) => ({ score: scoreName(q, p.name), party: p })).filter((x) => x.score > 0);
      if (scored.length) {
        best = scored.sort((a, b) => b.score - a.score);
        nameGuess = q;
        break;
      }
    }
  }
  if (!best.length && nameTokens.length) nameGuess = nameTokens[0];
  const top = best.length ? best[0].score : 0;
  const matches = best.filter((b) => b.score === top).map((b) => b.party).slice(0, 5);
  const note = sentence(nameTokens.filter((t) => !nameGuess.split(" ").includes(t)).join(" "));
  return { kind, amount, method, nameGuess, matches, note, words: nameTokens };
}

/** The same reading for someone whose khata is already open: "500 chini" or "1000 jama esewa". */
export function parseEntryLine(text: string) {
  const p = parseQuickEntry(text, []);
  return { kind: p.kind, amount: p.amount, method: p.method, note: sentence(p.words.join(" ")) };
}
