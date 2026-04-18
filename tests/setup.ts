import { vi } from "vitest";

// ─── Chrome API 전역 mock ────────────────────────────────────────────────────
const storageSyncData: Record<string, unknown> = {};

const chromeMock = {
  runtime: {
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
    },
  },
  storage: {
    sync: {
      get: vi.fn((key: string, cb: (result: Record<string, unknown>) => void) => {
        cb({ [key]: storageSyncData[key] });
      }),
      set: vi.fn((data: Record<string, unknown>, cb?: () => void) => {
        Object.assign(storageSyncData, data);
        cb?.();
      }),
    },
    onChanged: {
      addListener: vi.fn(),
    },
  },
};

vi.stubGlobal("chrome", chromeMock);

// 테스트마다 storage 초기화
beforeEach(() => {
  Object.keys(storageSyncData).forEach((k) => delete storageSyncData[k]);
  vi.clearAllMocks();

  // 기본 mock 동작 재등록 (clearAllMocks 후 복구)
  chromeMock.storage.sync.get.mockImplementation(
    (key: string, cb: (result: Record<string, unknown>) => void) => {
      cb({ [key]: storageSyncData[key] });
    }
  );
  chromeMock.storage.sync.set.mockImplementation(
    (data: Record<string, unknown>, cb?: () => void) => {
      Object.assign(storageSyncData, data);
      cb?.();
    }
  );
});
