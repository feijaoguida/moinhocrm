import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPut, mockGet, mockDel, MockBlobNotFoundError, MockBlobAccessError } = vi.hoisted(() => {
  class HoistedBlobNotFoundError extends Error {
    constructor() {
      super("Blob not found");
      this.name = "BlobNotFoundError";
    }
  }
  class HoistedBlobAccessError extends Error {
    constructor(message = "Access denied") {
      super(message);
      this.name = "BlobAccessError";
    }
  }

  return {
    mockPut: vi.fn(),
    mockGet: vi.fn(),
    mockDel: vi.fn(),
    MockBlobNotFoundError: HoistedBlobNotFoundError,
    MockBlobAccessError: HoistedBlobAccessError,
  };
});

vi.mock("@vercel/blob", () => ({
  put: mockPut,
  get: mockGet,
  del: mockDel,
  BlobNotFoundError: MockBlobNotFoundError,
  BlobAccessError: MockBlobAccessError,
}));

import { VercelBlobStorageAdapter } from "@/lib/storage/vercel-blob";

function makeStream(bytes: Uint8Array): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

describe("VercelBlobStorageAdapter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uploads with addRandomSuffix: false, allowOverwrite: true, contentType, token, and default private access", async () => {
    mockPut.mockResolvedValue({ url: "https://blob.vercel-storage.com/t1/a.png" });
    const adapter = new VercelBlobStorageAdapter({ token: "vercel_blob_rw_123" });
    const payload = Buffer.from("png-bytes");

    await adapter.put("/t1/a.png", payload, "image/png");

    expect(mockPut).toHaveBeenCalledTimes(1);
    expect(mockPut).toHaveBeenCalledWith("t1/a.png", payload, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "image/png",
      token: "vercel_blob_rw_123",
    });
  });

  it("auto-switches from private to public on store visibility mismatch and remembers resolved mode", async () => {
    mockPut
      .mockRejectedValueOnce(new Error("Cannot use private access on a public store"))
      .mockResolvedValueOnce({ url: "https://blob.vercel-storage.com/t1/a.png" })
      .mockResolvedValueOnce({ url: "https://blob.vercel-storage.com/t1/b.png" });

    const adapter = new VercelBlobStorageAdapter({ token: "vercel_blob_rw_123" });

    await adapter.put("t1/a.png", Buffer.from("a"), "image/png");
    await adapter.put("t1/b.png", Buffer.from("b"), "image/png");

    expect(mockPut).toHaveBeenCalledTimes(3);
    expect(mockPut.mock.calls[0][2].access).toBe("private");
    expect(mockPut.mock.calls[1][2].access).toBe("public");
    expect(mockPut.mock.calls[2][2].access).toBe("public");
  });

  it("does not auto-switch or mask errors when access is explicitly configured or on auth failure", async () => {
    mockPut.mockRejectedValueOnce(new Error("Cannot use private access on a public store"));
    const strictAdapter = new VercelBlobStorageAdapter({
      token: "vercel_blob_rw_123",
      access: "private",
    });
    await expect(strictAdapter.put("t1/a.png", Buffer.from("a"))).rejects.toThrow(
      "Cannot use private access on a public store",
    );
    expect(mockPut).toHaveBeenCalledTimes(1);

    mockPut.mockRejectedValueOnce(new MockBlobAccessError("Access denied"));
    const autoAdapter = new VercelBlobStorageAdapter({ token: "bad-token" });
    await expect(autoAdapter.put("t1/a.png", Buffer.from("a"))).rejects.toThrow("Access denied");
    expect(mockPut).toHaveBeenCalledTimes(2);
  });

  it("reads ReadableStream into Buffer on get and returns null when missing", async () => {
    const bytes = Buffer.from("hello-blob");
    mockGet.mockResolvedValueOnce({
      statusCode: 200,
      stream: makeStream(bytes),
    });

    const adapter = new VercelBlobStorageAdapter({ token: "vercel_blob_rw_123" });
    const fetched = await adapter.get("t1/file.webp");
    expect(fetched?.equals(bytes)).toBe(true);

    mockGet.mockResolvedValueOnce(null);
    expect(await adapter.get("t1/missing-1.webp")).toBeNull();

    mockGet.mockRejectedValueOnce(new MockBlobNotFoundError());
    expect(await adapter.get("t1/missing-2.webp")).toBeNull();
  });

  it("auto-switches on get mismatch and returns null if retried blob is not found", async () => {
    mockGet
      .mockRejectedValueOnce(new Error("Cannot use private access on a public store"))
      .mockRejectedValueOnce(new MockBlobNotFoundError());

    const adapter = new VercelBlobStorageAdapter({ token: "vercel_blob_rw_123" });
    expect(await adapter.get("t1/missing.png")).toBeNull();
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(mockGet.mock.calls[0][1].access).toBe("private");
    expect(mockGet.mock.calls[1][1].access).toBe("public");
  });

  it("deletes blobs idempotently ignoring BlobNotFoundError", async () => {
    mockDel.mockResolvedValueOnce(undefined);
    mockDel.mockRejectedValueOnce(new MockBlobNotFoundError());

    const adapter = new VercelBlobStorageAdapter({ token: "vercel_blob_rw_123" });
    await adapter.delete("/t1/a.png");
    await expect(adapter.delete("t1/missing.png")).resolves.toBeUndefined();

    expect(mockDel).toHaveBeenNthCalledWith(1, "t1/a.png", { token: "vercel_blob_rw_123" });
    expect(mockDel).toHaveBeenNthCalledWith(2, "t1/missing.png", { token: "vercel_blob_rw_123" });
  });

  it("rejects empty or path-traversal storage keys", async () => {
    const adapter = new VercelBlobStorageAdapter({ token: "vercel_blob_rw_123" });

    await expect(adapter.put("", Buffer.from("x"))).rejects.toThrow("Invalid storage key.");
    await expect(adapter.put("../escape.png", Buffer.from("x"))).rejects.toThrow(
      "Invalid storage key.",
    );
    await expect(adapter.get("t1/../secret.png")).rejects.toThrow("Invalid storage key.");
    await expect(adapter.delete("t1/\0bad.png")).rejects.toThrow("Invalid storage key.");
    expect(mockPut).not.toHaveBeenCalled();
    expect(mockGet).not.toHaveBeenCalled();
    expect(mockDel).not.toHaveBeenCalled();
  });

  it("forwards storeId for OIDC auth when only storeId is provided", async () => {
    const bytes = Buffer.from("oidc-blob");
    mockPut.mockResolvedValueOnce({ url: "https://blob.vercel-storage.com/t1/oidc.png" });
    mockGet.mockResolvedValueOnce({
      statusCode: 200,
      stream: makeStream(bytes),
    });
    mockDel.mockResolvedValueOnce(undefined);

    const adapter = new VercelBlobStorageAdapter({ storeId: "store_abc123" });
    await adapter.put("t1/oidc.png", bytes, "image/png");
    const fetched = await adapter.get("t1/oidc.png");
    await adapter.delete("t1/oidc.png");

    expect(fetched?.equals(bytes)).toBe(true);
    expect(mockPut).toHaveBeenCalledWith("t1/oidc.png", bytes, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "image/png",
      storeId: "store_abc123",
    });
    expect(mockGet).toHaveBeenCalledWith("t1/oidc.png", {
      access: "private",
      storeId: "store_abc123",
    });
    expect(mockDel).toHaveBeenCalledWith("t1/oidc.png", { storeId: "store_abc123" });
  });
});
