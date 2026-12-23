/**
 * __tests__/geminiCalls.test.js — How getKaiaReply spends Gemini calls, and
 * how it cleans markdown from replies.
 *
 * The free tier allows 5 requests per minute and 20 per day, so one visitor
 * message must never turn into a long run of calls. The SDK is mocked; model
 * names are fake so each call can be attributed.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

const { getGenerativeModel } = vi.hoisted(() => {
  // Read at module load by lib/gemini.js, so set before it is imported.
  process.env.AI_MODEL = "m-main";
  process.env.AI_FALLBACK_MODELS = "m-fallback,m-third";
  process.env.AI_MAX_RETRIES = "3";
  process.env.AI_RETRY_BASE_MS = "0";
  process.env.AI_MAX_RETRY_DELAY_MS = "0";
  return { getGenerativeModel: vi.fn() };
});

vi.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel(...args) {
      return getGenerativeModel(...args);
    }
  },
  HarmCategory: {},
  HarmBlockThreshold: {},
}));
vi.mock("@/lib/prisma", () => ({ default: { portfolioContent: { findUnique: vi.fn().mockResolvedValue(null) } } }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));

process.env.GOOGLE_AI_STUDIO_KEY = "test-key"; // gitleaks:allow (test fixture)
process.env.KAIA_SYSTEM_PROMPT = "Kamu adalah Kaia.";

import { getKaiaReply } from "../lib/gemini.js";

/** Calls made, as the model name of each sendMessage. */
let calls;

/** behave(model) returns the reply text or throws. */
function modelsBehave(behave) {
  getGenerativeModel.mockImplementation(({ model }) => ({
    startChat: () => ({
      sendMessage: async () => {
        calls.push(model);
        return { response: { text: () => behave(model) } };
      },
    }),
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  calls = [];
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("getKaiaReply markdown cleanup", () => {
  it("keeps underscores inside URLs, emails and identifiers", async () => {
    const text = "Repo: github.com/amiraar/portfolio_nara_v2, email first_last_name@example.com, snake_case";
    modelsBehave(() => text);

    await expect(getKaiaReply([], "hi")).resolves.toBe(text);
  });

  it("still removes _italic_ emphasis around words", async () => {
    modelsBehave(() => "This is _really_ helpful");

    await expect(getKaiaReply([], "hi")).resolves.toBe("This is really helpful");
  });
});

describe("getKaiaReply call budget", () => {
  it("moves to the next model on a quota error instead of retrying the same model", async () => {
    modelsBehave((model) => {
      if (model === "m-main") throw new Error("[429 Too Many Requests] Resource has been exhausted (e.g. check quota).");
      return "Halo!";
    });

    await expect(getKaiaReply([], "hi")).resolves.toBe("Halo!");
    expect(calls).toEqual(["m-main", "m-fallback"]);
  });

  it("caps the total number of calls across all models", async () => {
    modelsBehave(() => {
      throw new Error("[503 Service Unavailable] The model is overloaded.");
    });

    await expect(getKaiaReply([], "hi")).rejects.toThrow();
    // 3 models x (1 + 3 retries) would be 12 calls without a cap.
    expect(calls).toHaveLength(6);
  });

  it("does not fall back to retired models that are not configured", async () => {
    modelsBehave(() => {
      throw new Error("[400 Bad Request] invalid argument");
    });

    await expect(getKaiaReply([], "hi")).rejects.toThrow();
    expect(calls).toEqual(["m-main", "m-fallback", "m-third"]);
  });
});
