import { doc, onSnapshot, setDoc, type Unsubscribe } from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
import { formatINR, PRODUCT } from "@/lib/product";

export const SITE_CONTENT_COLLECTION = "siteContent";
export const FAQ_DOC = "faq";

export const MAX_FAQ_ITEMS = 30;
export const FAQ_QUESTION_MIN = 2;
export const FAQ_QUESTION_MAX = 180;
export const FAQ_ANSWER_MIN = 2;
export const FAQ_ANSWER_MAX = 1200;

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type FaqSource = "default" | "saved";

export type FaqSnapshot = {
  items: FaqItem[];
  source: FaqSource;
};

const packPrice = formatINR(PRODUCT.unitPricePaise);
const deliveryPrice = formatINR(PRODUCT.deliveryPaisePerUnit);

/** Shown until an admin saves `siteContent/faq`. */
export const DEFAULT_FAQS: readonly FaqItem[] = [
  {
    id: "what",
    question: "What is a Seat Safe Tab?",
    answer:
      "A small tab you stick on the edge of a toilet seat. You lift the seat with the tab, so your hand stays off the seat.",
  },
  {
    id: "pack",
    question: "What comes in the pack?",
    answer:
      "2 lifters, 2 alcohol wipes, 2 pieces of 3M adhesive, and 1 pair of gloves.",
  },
  {
    id: "use",
    question: "How do I put it on?",
    answer:
      "Wipe the seat edge, peel the adhesive backing, stick the tab on the edge, then lift with the tab instead of the seat.",
  },
  {
    id: "fit",
    question: "Will it fit my seat?",
    answer:
      "It sticks on the edge of a standard home toilet seat. The pack is made for home use.",
  },
  {
    id: "price",
    question: "How much is it, and how do I pay?",
    answer: `Each pack is ${packPrice}, and that price includes GST. Delivery is ${deliveryPrice} per pack and is added at checkout. You can pay online with UPI, card, or netbanking, or choose cash on delivery.`,
  },
  {
    id: "cancel",
    question: "Can I cancel or get a refund?",
    answer:
      "Email contact@ickdeath.com with your order ID before the order ships. Once it has shipped, it cannot be cancelled and we do not refund it.",
  },
  {
    id: "track",
    question: "How do I track an order?",
    answer:
      "Open Track order and look it up with your order ID or the mobile number you used at checkout.",
  },
];

function copyFaqs(items: readonly FaqItem[]): FaqItem[] {
  return items.map((item) => ({ ...item }));
}

const FAQ_ID = /^[\w-]{2,40}$/;

export function createFaqId(): string {
  const token = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  return `faq-${token}`;
}

export function parseFaqItems(value: unknown): FaqItem[] {
  if (!Array.isArray(value)) return [];
  const items: FaqItem[] = [];
  const seen = new Set<string>();

  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const id = typeof row.id === "string" ? row.id.trim() : "";
    const question = typeof row.question === "string" ? row.question.trim() : "";
    const answer = typeof row.answer === "string" ? row.answer.trim() : "";
    if (!FAQ_ID.test(id) || seen.has(id)) continue;
    if (
      question.length < FAQ_QUESTION_MIN ||
      question.length > FAQ_QUESTION_MAX ||
      answer.length < FAQ_ANSWER_MIN ||
      answer.length > FAQ_ANSWER_MAX
    ) {
      continue;
    }
    seen.add(id);
    items.push({ id, question, answer });
    if (items.length >= MAX_FAQ_ITEMS) break;
  }

  return items;
}

export function prepareFaqItems(items: readonly FaqItem[]): FaqItem[] {
  if (items.length > MAX_FAQ_ITEMS) {
    throw new Error(`Keep the list to ${MAX_FAQ_ITEMS} questions`);
  }

  const seen = new Set<string>();
  return items.map((item, index) => {
    const id = item.id.trim();
    const question = item.question.trim();
    const answer = item.answer.trim();
    const label = `Question ${index + 1}`;

    if (!FAQ_ID.test(id) || seen.has(id)) {
      throw new Error(`${label} needs a unique id`);
    }
    if (question.length < FAQ_QUESTION_MIN || question.length > FAQ_QUESTION_MAX) {
      throw new Error(
        `${label} must be ${FAQ_QUESTION_MIN}–${FAQ_QUESTION_MAX} characters`,
      );
    }
    if (answer.length < FAQ_ANSWER_MIN || answer.length > FAQ_ANSWER_MAX) {
      throw new Error(
        `Answer ${index + 1} must be ${FAQ_ANSWER_MIN}–${FAQ_ANSWER_MAX} characters`,
      );
    }
    seen.add(id);
    return { id, question, answer };
  });
}

export function subscribeFaqs(
  onData: (snapshot: FaqSnapshot) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!isFirebaseConfigured()) {
    onData({ items: copyFaqs(DEFAULT_FAQS), source: "default" });
    return () => {};
  }

  return onSnapshot(
    doc(getFirebaseDb(), SITE_CONTENT_COLLECTION, FAQ_DOC),
    (snap) => {
      if (!snap.exists()) {
        onData({ items: copyFaqs(DEFAULT_FAQS), source: "default" });
        return;
      }
      onData({
        items: parseFaqItems(snap.data()?.items),
        source: "saved",
      });
    },
    (err) => onError?.(err),
  );
}

export async function saveFaqs(items: readonly FaqItem[]): Promise<void> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured");
  }

  const next = prepareFaqItems(items);
  await setDoc(doc(getFirebaseDb(), SITE_CONTENT_COLLECTION, FAQ_DOC), {
    items: next,
    updatedAt: new Date().toISOString(),
  });
}
