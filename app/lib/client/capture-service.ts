import ApiClient from "./api-client";

export interface CaptureStatus {
  hasKey: boolean;
  lastCaptureAt: string | null;
}

export interface StoreToReview {
  key: string;
  name: string;
  categoryId: number | null;
  purchases: { id: number; description: string; amount: number; date: string }[];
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
}

export const captureService = new CaptureService();
