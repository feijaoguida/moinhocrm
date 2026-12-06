import { describe, expect, it } from "vitest";
import { signAccessToken, verifyAccessToken } from "@/lib/security/jwt";

const TEST_SECRET = "test-secret-key-with-at-least-32-characters";
const OTHER_SECRET = "another-secret-key-with-at-least-32-chars";

describe("jwt helpers", () => {
  it("signs and verifies a valid access token", async () => {
    const token = await signAccessToken(
      { userId: "user-123", sessionId: "session-456" },
      TEST_SECRET,
    );

    const payload = await verifyAccessToken(token, TEST_SECRET);
    expect(payload).toEqual({ userId: "user-123", sessionId: "session-456" });
  });

  it("rejects tokens signed with a different secret or tampered", async () => {
    const token = await signAccessToken(
      { userId: "user-123", sessionId: "session-456" },
      TEST_SECRET,
    );

    await expect(verifyAccessToken(token, OTHER_SECRET)).resolves.toBeNull();
    await expect(verifyAccessToken(`${token}tampered`, TEST_SECRET)).resolves.toBeNull();
    await expect(verifyAccessToken("", TEST_SECRET)).resolves.toBeNull();
  });
});
