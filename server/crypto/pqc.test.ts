import { describe, expect, it } from "vitest";
import {
  generateKyberKeyPair,
  generateDilithiumKeyPair,
  pqEncrypt,
  pqDecrypt,
  pqSign,
  pqVerify,
  generateWebhookToken,
  generateVerificationCode,
  hashDeviceFingerprint,
  encryptForStorage,
  decryptFromStorage,
} from "./pqc";

describe("Kyber Key Exchange (Simulated)", () => {
  it("generates a valid key pair", () => {
    const keyPair = generateKyberKeyPair();

    expect(keyPair.publicKey).toBeDefined();
    expect(keyPair.secretKey).toBeDefined();
    expect(keyPair.publicKey.length).toBeGreaterThan(0);
    expect(keyPair.secretKey.length).toBeGreaterThan(0);
  });

  it("encrypts and decrypts data correctly", () => {
    const keyPair = generateKyberKeyPair();
    const plaintext = "sensitive-api-key-12345";

    const encrypted = pqEncrypt(plaintext, keyPair.publicKey);
    const decrypted = pqDecrypt(encrypted, keyPair.secretKey);

    expect(decrypted).toBe(plaintext);
  });

  it("produces different ciphertext for same plaintext", () => {
    const keyPair = generateKyberKeyPair();
    const plaintext = "test-data";

    const encrypted1 = pqEncrypt(plaintext, keyPair.publicKey);
    const encrypted2 = pqEncrypt(plaintext, keyPair.publicKey);

    // Due to random nonce, ciphertext should differ
    expect(encrypted1.ciphertext).not.toBe(encrypted2.ciphertext);
  });

  it("fails to decrypt with wrong key", () => {
    const keyPair1 = generateKyberKeyPair();
    const keyPair2 = generateKyberKeyPair();
    const plaintext = "secret-data";

    const encrypted = pqEncrypt(plaintext, keyPair1.publicKey);

    // With different keys, decryption should fail due to authentication tag mismatch
    try {
      const result = pqDecrypt(encrypted, keyPair2.secretKey);
      // If it doesn't throw, the result should be garbage (not the original plaintext)
      expect(result).not.toBe(plaintext);
    } catch (e) {
      // Expected - decryption should fail with wrong key
      expect(e).toBeDefined();
    }
  });
});

describe("Dilithium Signatures (Simulated)", () => {
  it("generates a valid key pair", () => {
    const keyPair = generateDilithiumKeyPair();

    expect(keyPair.publicKey).toBeDefined();
    expect(keyPair.secretKey).toBeDefined();
  });

  it("signs and verifies messages correctly", () => {
    const keyPair = generateDilithiumKeyPair();
    const message = "webhook-payload-to-sign";

    const signature = pqSign(message, keyPair.secretKey);
    const isValid = pqVerify(message, signature, keyPair.publicKey);

    expect(isValid).toBe(true);
  });

  it("rejects tampered messages", () => {
    const keyPair = generateDilithiumKeyPair();
    const message = "original-message";

    const signature = pqSign(message, keyPair.secretKey);
    // Tampered message should fail verification because the data hash won't match
    const isValid = pqVerify("tampered-message", signature, keyPair.publicKey);

    expect(isValid).toBe(false);
  });

  it("verifies correct signatures", () => {
    const keyPair = generateDilithiumKeyPair();
    const message = "test-message";

    const signature = pqSign(message, keyPair.secretKey);
    const isValid = pqVerify(message, signature, keyPair.publicKey);

    // Same message should verify correctly
    expect(isValid).toBe(true);
  });
});

describe("generateWebhookToken", () => {
  it("generates a token of expected length", () => {
    const token = generateWebhookToken();

    // Should be 32 bytes in hex = 64 characters
    expect(token.length).toBe(64);
  });

  it("generates unique tokens", () => {
    const token1 = generateWebhookToken();
    const token2 = generateWebhookToken();

    expect(token1).not.toBe(token2);
  });

  it("generates hex-only tokens", () => {
    const token = generateWebhookToken();

    expect(/^[a-f0-9]+$/.test(token)).toBe(true);
  });
});

describe("generateVerificationCode", () => {
  it("generates a 6-digit code by default", () => {
    const code = generateVerificationCode();

    expect(code.length).toBe(6);
    expect(/^\d+$/.test(code)).toBe(true);
  });

  it("generates code of specified length", () => {
    const code = generateVerificationCode(8);

    expect(code.length).toBe(8);
  });

  it("generates numeric-only codes", () => {
    const code = generateVerificationCode();

    expect(/^\d+$/.test(code)).toBe(true);
  });
});

describe("hashDeviceFingerprint", () => {
  it("produces consistent hash for same input", () => {
    const fingerprint = "browser-fingerprint-data";

    const hash1 = hashDeviceFingerprint(fingerprint);
    const hash2 = hashDeviceFingerprint(fingerprint);

    expect(hash1).toBe(hash2);
  });

  it("produces different hash for different input", () => {
    const hash1 = hashDeviceFingerprint("fingerprint-1");
    const hash2 = hashDeviceFingerprint("fingerprint-2");

    expect(hash1).not.toBe(hash2);
  });

  it("produces hex string", () => {
    const hash = hashDeviceFingerprint("test");

    expect(/^[a-f0-9]+$/.test(hash)).toBe(true);
  });
});

describe("Storage Encryption", () => {
  it("encrypts and decrypts data correctly", () => {
    const data = "secret-to-store";
    const key = "storage-encryption-key";

    const encrypted = encryptForStorage(data, key);
    const decrypted = decryptFromStorage(encrypted, key);

    expect(decrypted).toBe(data);
  });

  it("produces different ciphertext for same data", () => {
    const data = "test-data";
    const key = "encryption-key";

    const encrypted1 = encryptForStorage(data, key);
    const encrypted2 = encryptForStorage(data, key);

    // Due to random IV, ciphertext should differ
    expect(encrypted1).not.toBe(encrypted2);
  });

  it("fails with wrong key", () => {
    const data = "secret-data";
    const encrypted = encryptForStorage(data, "correct-key");

    expect(() => decryptFromStorage(encrypted, "wrong-key")).toThrow();
  });
});
