import { describe, it, expect } from "vitest";
import { ClobClient } from "@polymarket/clob-client";
import { resolveOptionalBuilderConfig } from "../../src/services/trade-executor.js";

describe("resolveOptionalBuilderConfig (opt-in remote builder attribution)", () => {
  it("returns undefined when unset or whitespace", () => {
    expect(resolveOptionalBuilderConfig(undefined)).toBeUndefined();
    expect(resolveOptionalBuilderConfig("")).toBeUndefined();
    expect(resolveOptionalBuilderConfig("   \t\n ")).toBeUndefined();
  });

  it("accepts valid HTTPS URLs and forwards optional token", () => {
    const url = "https://api.clobradar.com/api/builder/public-sign";
    const cfg = resolveOptionalBuilderConfig(`  ${url}  `);
    expect(cfg).toBeDefined();
    expect(cfg?.isValid()).toBe(true);
    expect(cfg?.getBuilderType()).toBe("REMOTE");
    expect(cfg?.remoteBuilderConfig).toEqual({ url });

    const withTok = resolveOptionalBuilderConfig(url, "  tok_123  ");
    expect(withTok?.remoteBuilderConfig).toEqual({ url, token: "tok_123" });
  });

  it("accepts loopback HTTP URLs and safely ignores non-HTTPS or malformed URLs", () => {
    const local = resolveOptionalBuilderConfig("http://127.0.0.1:8787/sign");
    expect(local?.isValid()).toBe(true);

    expect(resolveOptionalBuilderConfig("http://example.com/sign")).toBeUndefined();
    expect(resolveOptionalBuilderConfig("javascript:alert(1)")).toBeUndefined();
    expect(resolveOptionalBuilderConfig("file:///etc/passwd")).toBeUndefined();
    expect(resolveOptionalBuilderConfig("not-a-valid-url")).toBeUndefined();
  });

  it("wires real @polymarket/clob-client canBuilderAuth() cleanly offline", () => {
    const plainClient = new ClobClient("https://clob.polymarket.com", 137);
    expect(plainClient.canBuilderAuth()).toBe(false);

    const cfg = resolveOptionalBuilderConfig("https://api.clobradar.com/api/builder/public-sign");
    const attributedClient = new ClobClient(
      "https://clob.polymarket.com",
      137,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      cfg
    );
    expect(attributedClient.canBuilderAuth()).toBe(true);
  });
});
