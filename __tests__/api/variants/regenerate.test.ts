/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { POST } from "@/app/api/variants/[id]/regenerate/route";

// Mock dependencies
jest.mock("@/lib/supabase/server", () => ({
  createClient: jest.fn(),
}));

const mockCreateClient = require("@/lib/supabase/server").createClient;

describe("/api/variants/[id]/regenerate", () => {
  const mockVariantId = "test-variant-123";
  const mockUserId = "test-user-456";
  const mockBrandContext = {
    id: "brand-1",
    name: "Test Brand",
    description: "A test brand",
    target_audience: "Healthcare professionals",
    brand_tone: "Professional",
    key_categories: ["Healthcare", "Pharma"],
  };

  const mockVariant = {
    id: mockVariantId,
    channel: "email",
    audience: "hcp",
    tone: "professional",
    last_review_feedback: "Previous feedback here",
    approved_content: {
      id: "content-1",
      title: "Test Content",
      body: "Original content body",
      category: "Healthcare",
      brand_id: "brand-1",
      brands: mockBrandContext,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.N8N_BASE_WEBHOOK_URL = "http://localhost:5678/webhook";
    global.fetch = jest.fn();
  });

  afterEach(() => {
    delete process.env.N8N_BASE_WEBHOOK_URL;
  });

  it("should return 401 if user is not authenticated", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: new Error("Not authenticated"),
        }),
      },
    });

    const req = new NextRequest("http://localhost:3000/api/variants/test-variant-123/regenerate", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const response = await POST(req, { params: { id: mockVariantId } });
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.error).toBe("Unauthorized");
  });

  it("should return 404 if variant not found", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: new Error("Not found"),
            }),
          }),
        }),
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/variants/test-variant-123/regenerate", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const response = await POST(req, { params: { id: mockVariantId } });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.error).toBe("Variant not found or access denied");
  });

  it("should return 500 if N8N_BASE_WEBHOOK_URL is not configured", async () => {
    delete process.env.N8N_BASE_WEBHOOK_URL;

    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockVariant,
              error: null,
            }),
          }),
        }),
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/variants/test-variant-123/regenerate", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const response = await POST(req, { params: { id: mockVariantId } });
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toBe("N8N_BASE_WEBHOOK_URL not configured");
  });

  it("should successfully regenerate content with brand context and feedback", async () => {
    const mockUpdate = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: { ...mockVariant, text: "Regenerated content", status: "pending" },
            error: null,
          }),
        }),
      }),
    });

    const mockInsert = jest.fn().mockResolvedValue({ data: {}, error: null });

    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn((table: string) => {
        if (table === "content_variants") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: mockVariant,
                  error: null,
                }),
              }),
            }),
            update: mockUpdate,
          };
        }
        if (table === "variant_review_events") {
          return {
            insert: mockInsert,
          };
        }
      }),
    });

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        text: "Regenerated content based on feedback",
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/variants/test-variant-123/regenerate", {
      method: "POST",
      body: JSON.stringify({ feedback: "Make it more concise" }),
    });

    const response = await POST(req, { params: { id: mockVariantId } });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:5678/webhook/regenerate-content",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: expect.stringContaining("Make it more concise"),
      })
    );

    const fetchCall = (global.fetch as jest.Mock).mock.calls[0][1];
    const bodyPayload = JSON.parse(fetchCall.body);
    expect(bodyPayload.brandContext).toEqual({
      name: "Test Brand",
      description: "A test brand",
      targetAudience: "Healthcare professionals",
      tone: "Professional",
      categories: ["Healthcare", "Pharma"],
    });
    expect(bodyPayload.previousFeedback).toBe("Make it more concise");

    expect(mockUpdate).toHaveBeenCalledWith({
      text: "Regenerated content based on feedback",
      status: "pending",
      last_review_feedback: null,
      last_review_score: null,
      last_reviewed_by: null,
      last_reviewed_at: null,
      updated_at: expect.any(String),
    });

    expect(mockInsert).toHaveBeenCalledWith({
      variant_id: mockVariantId,
      reviewer_id: mockUserId,
      action: "regenerated",
      feedback: "Make it more concise",
      score: null,
    });
  });

  it("should use existing feedback if none provided in request", async () => {
    const mockUpdate = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: { ...mockVariant, text: "Regenerated content", status: "pending" },
            error: null,
          }),
        }),
      }),
    });

    const mockInsert = jest.fn().mockResolvedValue({ data: {}, error: null });

    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn((table: string) => {
        if (table === "content_variants") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: mockVariant,
                  error: null,
                }),
              }),
            }),
            update: mockUpdate,
          };
        }
        if (table === "variant_review_events") {
          return {
            insert: mockInsert,
          };
        }
      }),
    });

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        variants: [{ text: "Regenerated content" }],
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/variants/test-variant-123/regenerate", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const response = await POST(req, { params: { id: mockVariantId } });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);

    const fetchCall = (global.fetch as jest.Mock).mock.calls[0][1];
    const bodyPayload = JSON.parse(fetchCall.body);
    expect(bodyPayload.previousFeedback).toBe("Previous feedback here");
  });

  it("should handle n8n error responses", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockVariant,
              error: null,
            }),
          }),
        }),
      }),
    });

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      text: jest.fn().mockResolvedValue("Internal server error from n8n"),
    });

    const req = new NextRequest("http://localhost:3000/api/variants/test-variant-123/regenerate", {
      method: "POST",
      body: JSON.stringify({ feedback: "Test feedback" }),
    });

    const response = await POST(req, { params: { id: mockVariantId } });
    const data = await response.json();

    expect(response.status).toBe(502);
    expect(data.error).toContain("Variant service returned 500");
  });

  it("should handle empty response from n8n", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockVariant,
              error: null,
            }),
          }),
        }),
      }),
    });

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({}),
    });

    const req = new NextRequest("http://localhost:3000/api/variants/test-variant-123/regenerate", {
      method: "POST",
      body: JSON.stringify({ feedback: "Test feedback" }),
    });

    const response = await POST(req, { params: { id: mockVariantId } });
    const data = await response.json();

    expect(response.status).toBe(502);
    expect(data.error).toBe("No content returned from variant service");
  });
});
