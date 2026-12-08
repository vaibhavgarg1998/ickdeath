import {
  doc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";

export const SITE_STATS_COLLECTION = "siteStats";
export const SHIPPED_PACKAGES_DOC = "packagesShipped";

const MAX_SHIPPED_PACKAGES = 10_000_000;

export function formatShippedCount(count: number): string {
  const formatted = Math.max(0, Math.floor(count)).toLocaleString("en-IN");
  return `${formatted} +`;
}

function readCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(MAX_SHIPPED_PACKAGES, Math.floor(value)));
}

export function subscribeShippedPackages(
  onData: (count: number) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!isFirebaseConfigured()) {
    onData(0);
    return () => {};
  }

  return onSnapshot(
    doc(getFirebaseDb(), SITE_STATS_COLLECTION, SHIPPED_PACKAGES_DOC),
    (snap) => {
      onData(readCount(snap.data()?.count));
    },
    (err) => onError?.(err),
  );
}

export async function setShippedPackages(count: number): Promise<void> {
  if (!Number.isInteger(count) || count < 0 || count > MAX_SHIPPED_PACKAGES) {
    throw new Error("Enter a whole number from 0 to 1,00,00,000");
  }
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured");
  }

  await setDoc(
    doc(getFirebaseDb(), SITE_STATS_COLLECTION, SHIPPED_PACKAGES_DOC),
    {
      count,
      updatedAt: new Date().toISOString(),
    },
  );
}
