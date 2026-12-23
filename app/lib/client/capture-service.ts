import ApiClient from "./api-client";

export interface CaptureStatus {
  hasKey: boolean;
  lastCaptureAt: string | null;
  lastBankEmailAt: string | null;
}

export interface StoreToReview {
  key: string;
  name: string;
  categoryId: number | null;
  purchases: { id: number; description: string; amount: number; date: string }[];
}

export interface BankEntryToReview {
  id: number;
  description: string;
  amount: number;
  isIncoming: boolean;
  isUnlisted: boolean;
  date: string;
  categoryId: number | null;
}

class CaptureService extends ApiClient {
  getStatus() {
    return this.get<CaptureStatus>("/api/capture/key");
  }

  createKey() {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    return this.post<{ key: string }>("/api/capture/key", { timeZone });
  }

  removeKey() {
    return this.delete("/api/capture/key");
  }

  getStoresToReview() {
    return this.get<StoreToReview[]>("/api/stores");
  }

  confirmStore(key: string, categoryId: number) {
    return this.post<{ updated: number }>("/api/stores", { key, categoryId });
  }

  getBankEntries() {
    return this.get<BankEntryToReview[]>("/api/bank-entries");
  }

  /** Without a category, the movement is closed and not added. */
  resolveBankEntry(id: number, categoryId: number | null) {
    return this.post<{ id: number }>("/api/bank-entries", { id, categoryId });
  }
}

export const captureService = new CaptureService();
