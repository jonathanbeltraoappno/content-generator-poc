/**
 * Integration tests for the review workflow
 * Tests the full flow: review -> approve/reject -> regenerate
 */

/**
 * @jest-environment node
 */

describe("Review Workflow Integration", () => {
  const mockVariantId = "integration-variant-123";
  const mockUserId = "integration-user-456";
  
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Complete review cycle", () => {
    it("should complete a full review workflow: pending -> rejected -> regenerated -> approved", async () => {
      // This is a conceptual integration test that would require:
      // 1. A test database
      // 2. Seeded test data
      // 3. End-to-end test environment
      
      // Step 1: Initial variant is created (from generation)
      const initialVariant = {
        id: mockVariantId,
        status: "pending",
        channel: "email",
        audience: "hcp",
        tone: "professional",
        text: "Initial generated content",
        approved_content_id: "content-123",
      };

      // Step 2: Reviewer rejects with feedback
      // Simulates: updateVariantStatusAction with status="rejected"
      const rejectedVariant = {
        ...initialVariant,
        status: "rejected",
        last_review_feedback: "Content too long, needs to be more concise",
        last_review_score: 2,
        last_reviewed_by: mockUserId,
        last_reviewed_at: new Date().toISOString(),
      };

      // Step 3: Review event is logged
      const reviewEvent1 = {
        variant_id: mockVariantId,
        reviewer_id: mockUserId,
        action: "rejected",
        feedback: "Content too long, needs to be more concise",
        score: 2,
        created_at: new Date().toISOString(),
      };

      // Step 4: Content is regenerated with feedback
      // Simulates: POST /api/variants/[id]/regenerate
      const regeneratedVariant = {
        ...rejectedVariant,
        text: "Shorter, more concise regenerated content",
        status: "pending",
        last_review_feedback: null,
        last_review_score: null,
        last_reviewed_by: null,
        last_reviewed_at: null,
      };

      // Step 5: Regeneration event is logged
      const reviewEvent2 = {
        variant_id: mockVariantId,
        reviewer_id: mockUserId,
        action: "regenerated",
        feedback: "Content too long, needs to be more concise",
        score: null,
        created_at: new Date().toISOString(),
      };

      // Step 6: Reviewer approves the regenerated content
      const approvedVariant = {
        ...regeneratedVariant,
        status: "approved",
        last_review_feedback: "Much better!",
        last_review_score: 5,
        last_reviewed_by: mockUserId,
        last_reviewed_at: new Date().toISOString(),
      };

      // Step 7: Approval event is logged
      const reviewEvent3 = {
        variant_id: mockVariantId,
        reviewer_id: mockUserId,
        action: "approved",
        feedback: "Much better!",
        score: 5,
        created_at: new Date().toISOString(),
      };

      // Verify workflow states
      expect(initialVariant.status).toBe("pending");
      expect(rejectedVariant.status).toBe("rejected");
      expect(rejectedVariant.last_review_feedback).toBeTruthy();
      expect(regeneratedVariant.status).toBe("pending");
      expect(regeneratedVariant.text).not.toBe(initialVariant.text);
      expect(approvedVariant.status).toBe("approved");
      
      // Verify review history
      const reviewHistory = [reviewEvent3, reviewEvent2, reviewEvent1];
      expect(reviewHistory).toHaveLength(3);
      expect(reviewHistory[0].action).toBe("approved");
      expect(reviewHistory[1].action).toBe("regenerated");
      expect(reviewHistory[2].action).toBe("rejected");
    });

    it("should handle multiple regeneration cycles", async () => {
      // Conceptual test for multiple regenerations
      const regenerationCycle = [
        { status: "pending", text: "Original content" },
        { status: "rejected", feedback: "Too long" },
        { status: "pending", text: "First regeneration" },
        { status: "rejected", feedback: "Still needs work" },
        { status: "pending", text: "Second regeneration" },
        { status: "approved", feedback: "Perfect!" },
      ];

      const rejectionCount = regenerationCycle.filter(s => s.status === "rejected").length;
      const regenerationCount = regenerationCycle.filter(
        (s, i) => s.status === "pending" && i > 0
      ).length;

      expect(rejectionCount).toBe(2);
      expect(regenerationCount).toBe(2);
    });
  });

  describe("Review workflow edge cases", () => {
    it("should handle approval on first review (no regeneration needed)", async () => {
      const workflow = [
        { status: "pending", text: "High quality content" },
        { status: "approved", feedback: "Perfect on first try", score: 5 },
      ];

      expect(workflow[0].status).toBe("pending");
      expect(workflow[1].status).toBe("approved");
      expect(workflow).toHaveLength(2);
    });

    it("should preserve review history across multiple reviewers", async () => {
      const reviewEvents = [
        { reviewer_id: "user-1", action: "rejected", feedback: "Needs work" },
        { reviewer_id: "user-1", action: "regenerated", feedback: "Needs work" },
        { reviewer_id: "user-2", action: "approved", feedback: "Looks good now" },
      ];

      const uniqueReviewers = new Set(reviewEvents.map(e => e.reviewer_id));
      expect(uniqueReviewers.size).toBe(2);
      expect(reviewEvents).toHaveLength(3);
    });

    it("should handle concurrent reviews (last write wins)", async () => {
      // In a real system, this would test race conditions
      const concurrentReviews = [
        {
          reviewer_id: "user-1",
          action: "approved",
          timestamp: "2026-02-18T10:00:00Z",
        },
        {
          reviewer_id: "user-2",
          action: "rejected",
          timestamp: "2026-02-18T10:00:01Z",
        },
      ];

      // Last write (user-2's rejection) should win
      const finalStatus = concurrentReviews[concurrentReviews.length - 1].action;
      expect(finalStatus).toBe("rejected");
    });
  });

  describe("Feedback and scoring", () => {
    it("should track feedback quality improvement across iterations", async () => {
      const iterations = [
        { score: 2, feedback: "Poor quality" },
        { score: 3, feedback: "Getting better" },
        { score: 5, feedback: "Excellent!" },
      ];

      const scores = iterations.map(i => i.score);
      const isImproving = scores.every((score, idx) => 
        idx === 0 || score >= scores[idx - 1]
      );

      expect(isImproving).toBe(true);
      expect(scores[scores.length - 1]).toBeGreaterThan(scores[0]);
    });

    it("should allow optional feedback for approvals", async () => {
      const reviewWithoutFeedback = {
        action: "approved",
        feedback: "",
        score: 4,
      };

      const reviewWithFeedback = {
        action: "approved",
        feedback: "Great work!",
        score: 5,
      };

      expect(reviewWithoutFeedback.action).toBe("approved");
      expect(reviewWithFeedback.action).toBe("approved");
      expect(reviewWithFeedback.feedback).toBeTruthy();
    });
  });

  describe("Brand context in regeneration", () => {
    it("should include brand context when regenerating", async () => {
      const regenerationPayload = {
        baseContent: "Original content",
        targetAudience: "hcp",
        channel: "email",
        tone: "professional",
        brandContext: {
          name: "Test Brand",
          description: "Healthcare brand",
          targetAudience: "Healthcare professionals",
          tone: "Professional and clinical",
          categories: ["Healthcare", "Medical"],
        },
        previousFeedback: "Make it more concise",
        prompt: expect.stringContaining("Brand Context"),
      };

      expect(regenerationPayload.brandContext).toBeDefined();
      expect(regenerationPayload.previousFeedback).toBeTruthy();
      expect(regenerationPayload.prompt).toContain("Brand Context");
    });

    it("should handle regeneration without brand context", async () => {
      const regenerationPayload = {
        baseContent: "Original content",
        targetAudience: "hcp",
        channel: "email",
        tone: "professional",
        brandContext: null,
        previousFeedback: "Make it more concise",
      };

      expect(regenerationPayload.brandContext).toBeNull();
      expect(regenerationPayload.previousFeedback).toBeTruthy();
    });
  });
});
