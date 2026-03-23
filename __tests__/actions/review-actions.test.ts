/**
 * @jest-environment node
 */

import { updateVariantStatusAction, updateVariantStatusBulkAction } from "@/app/(dashboard)/review/actions";
import { redirect } from "next/navigation";

// Mock dependencies
jest.mock("@/lib/supabase/server", () => ({
  createClient: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
}));

const mockCreateClient = require("@/lib/supabase/server").createClient;

describe("Review Actions", () => {
  const mockUserId = "test-user-789";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("updateVariantStatusAction", () => {
    it("should update variant status to approved and log review event", async () => {
      const mockUpdate = jest.fn().mockResolvedValue({
        data: { id: "variant-1", status: "approved" },
        error: null,
      });

      const mockInsert = jest.fn().mockResolvedValue({
        data: { id: "event-1" },
        error: null,
      });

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
              update: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue(mockUpdate),
              }),
            };
          }
          if (table === "variant_review_events") {
            return {
              insert: mockInsert,
            };
          }
        }),
      });

      const formData = new FormData();
      formData.append("variantId", "variant-1");
      formData.append("status", "approved");
      formData.append("feedback", "Great work!");
      formData.append("score", "5");

      await updateVariantStatusAction(formData);

      expect(mockInsert).toHaveBeenCalledWith({
        variant_id: "variant-1",
        reviewer_id: mockUserId,
        action: "approved",
        feedback: "Great work!",
        score: 5,
      });

      expect(redirect).toHaveBeenCalledWith("/review");
    });

    it("should update variant status to rejected and log review event", async () => {
      const mockUpdate = jest.fn().mockResolvedValue({
        data: { id: "variant-2", status: "rejected" },
        error: null,
      });

      const mockInsert = jest.fn().mockResolvedValue({
        data: { id: "event-2" },
        error: null,
      });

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
              update: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue(mockUpdate),
              }),
            };
          }
          if (table === "variant_review_events") {
            return {
              insert: mockInsert,
            };
          }
        }),
      });

      const formData = new FormData();
      formData.append("variantId", "variant-2");
      formData.append("status", "rejected");
      formData.append("feedback", "Needs improvement");
      formData.append("score", "2");

      await updateVariantStatusAction(formData);

      expect(mockInsert).toHaveBeenCalledWith({
        variant_id: "variant-2",
        reviewer_id: mockUserId,
        action: "rejected",
        feedback: "Needs improvement",
        score: 2,
      });

      expect(redirect).toHaveBeenCalledWith("/review");
    });

    it("should update status without logging event for non-review status changes", async () => {
      const mockUpdate = jest.fn().mockResolvedValue({
        data: { id: "variant-3", status: "in_review" },
        error: null,
      });

      const mockInsert = jest.fn();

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
              update: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue(mockUpdate),
              }),
            };
          }
          if (table === "variant_review_events") {
            return {
              insert: mockInsert,
            };
          }
        }),
      });

      const formData = new FormData();
      formData.append("variantId", "variant-3");
      formData.append("status", "in_review");

      await updateVariantStatusAction(formData);

      expect(mockInsert).not.toHaveBeenCalled();
      expect(redirect).toHaveBeenCalledWith("/review");
    });

    it("should handle missing variantId gracefully", async () => {
      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: mockUserId } },
            error: null,
          }),
        },
      });

      const formData = new FormData();
      formData.append("status", "approved");

      await updateVariantStatusAction(formData);

      expect(redirect).toHaveBeenCalledWith("/review");
    });
  });

  describe("updateVariantStatusBulkAction", () => {
    it("should update multiple variants status", async () => {
      const mockUpdate = jest.fn().mockResolvedValue({
        data: [
          { id: "variant-1", status: "approved" },
          { id: "variant-2", status: "approved" },
        ],
        error: null,
      });

      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: mockUserId } },
            error: null,
          }),
        },
        from: jest.fn(() => ({
          update: jest.fn().mockReturnValue({
            in: jest.fn().mockReturnValue(mockUpdate),
          }),
        })),
      });

      const formData = new FormData();
      formData.append("variantIds", JSON.stringify(["variant-1", "variant-2"]));
      formData.append("status", "approved");

      await updateVariantStatusBulkAction(formData);

      expect(redirect).toHaveBeenCalledWith("/review");
    });

    it("should handle empty variantIds array", async () => {
      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: mockUserId } },
            error: null,
          }),
        },
      });

      const formData = new FormData();
      formData.append("variantIds", JSON.stringify([]));
      formData.append("status", "approved");

      await updateVariantStatusBulkAction(formData);

      expect(redirect).toHaveBeenCalledWith("/review");
    });

    it("should handle invalid JSON in variantIds", async () => {
      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: mockUserId } },
            error: null,
          }),
        },
      });

      const formData = new FormData();
      formData.append("variantIds", "not-valid-json");
      formData.append("status", "approved");

      await expect(updateVariantStatusBulkAction(formData)).rejects.toThrow();
    });
  });
});
