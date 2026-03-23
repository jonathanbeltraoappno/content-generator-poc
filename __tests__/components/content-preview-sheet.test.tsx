import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ContentPreviewSheet } from "@/components/content-preview-sheet";

describe("ContentPreviewSheet", () => {
  const mockOnOpenChange = jest.fn();
  const mockOnReviewSubmit = jest.fn();
  const mockOnRegenerate = jest.fn();

  const defaultProps = {
    open: true,
    onOpenChange: mockOnOpenChange,
    text: "Sample content text",
    channel: "email",
    audience: "hcp",
    tone: "professional",
    sourceTitle: "Test Content",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render content preview with metadata", () => {
    render(<ContentPreviewSheet {...defaultProps} />);

    expect(screen.getByText("Test Content")).toBeInTheDocument();
    expect(screen.getByText("email · hcp · professional")).toBeInTheDocument();
    expect(screen.getByText("Sample content text")).toBeInTheDocument();
  });

  it("should render review form when status is pending and onReviewSubmit is provided", () => {
    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="pending"
        onReviewSubmit={mockOnReviewSubmit}
      />
    );

    expect(screen.getByText("Review Content")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Provide feedback for this content variant...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /approve/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reject/i })).toBeInTheDocument();
  });

  it("should not render review form when status is not pending", () => {
    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="approved"
        onReviewSubmit={mockOnReviewSubmit}
      />
    );

    expect(screen.queryByText("Review Content")).not.toBeInTheDocument();
  });

  it("should call onReviewSubmit with correct parameters when approving", async () => {
    mockOnReviewSubmit.mockResolvedValue(undefined);

    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="pending"
        onReviewSubmit={mockOnReviewSubmit}
      />
    );

    const feedbackInput = screen.getByPlaceholderText("Provide feedback for this content variant...");
    fireEvent.change(feedbackInput, { target: { value: "Looks good!" } });

    const approveButton = screen.getByRole("button", { name: /approve/i });
    fireEvent.click(approveButton);

    await waitFor(() => {
      expect(mockOnReviewSubmit).toHaveBeenCalledWith("approved", "Looks good!", 3);
    });
  });

  it("should call onReviewSubmit with correct parameters when rejecting", async () => {
    mockOnReviewSubmit.mockResolvedValue(undefined);

    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="pending"
        onReviewSubmit={mockOnReviewSubmit}
      />
    );

    const feedbackInput = screen.getByPlaceholderText("Provide feedback for this content variant...");
    fireEvent.change(feedbackInput, { target: { value: "Needs work" } });

    const rejectButton = screen.getByRole("button", { name: /reject/i });
    fireEvent.click(rejectButton);

    await waitFor(() => {
      expect(mockOnReviewSubmit).toHaveBeenCalledWith("rejected", "Needs work", 3);
    });
  });

  it("should render regeneration section when status is rejected and onRegenerate is provided", () => {
    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="rejected"
        lastFeedback="Previous feedback"
        onRegenerate={mockOnRegenerate}
      />
    );

    expect(screen.getByText("Regenerate Content")).toBeInTheDocument();
    expect(screen.getByText("Previous Feedback:")).toBeInTheDocument();
    expect(screen.getByText("Previous feedback")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /regenerate content/i })).toBeInTheDocument();
  });

  it("should call onRegenerate with feedback when regenerate button is clicked", async () => {
    mockOnRegenerate.mockResolvedValue(undefined);

    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="rejected"
        lastFeedback="Previous feedback"
        onRegenerate={mockOnRegenerate}
      />
    );

    const feedbackInput = screen.getByPlaceholderText("Add more feedback to guide regeneration...");
    fireEvent.change(feedbackInput, { target: { value: "Make it shorter" } });

    const regenerateButton = screen.getByRole("button", { name: /regenerate content/i });
    fireEvent.click(regenerateButton);

    await waitFor(() => {
      expect(mockOnRegenerate).toHaveBeenCalledWith("Make it shorter");
    });
  });

  it("should render review history when provided", () => {
    const reviewHistory = [
      {
        action: "approved",
        feedback: "First approval",
        score: 5,
        created_at: "2026-02-18T12:00:00Z",
        reviewer_id: "user-1",
      },
      {
        action: "rejected",
        feedback: "Needs revision",
        score: 2,
        created_at: "2026-02-17T10:00:00Z",
        reviewer_id: "user-2",
      },
      {
        action: "regenerated",
        feedback: "Regenerated with feedback",
        score: null,
        created_at: "2026-02-16T08:00:00Z",
        reviewer_id: "user-1",
      },
    ];

    render(
      <ContentPreviewSheet
        {...defaultProps}
        reviewHistory={reviewHistory}
      />
    );

    expect(screen.getByText("Review History")).toBeInTheDocument();
    expect(screen.getByText("First approval")).toBeInTheDocument();
    expect(screen.getByText("Needs revision")).toBeInTheDocument();
    expect(screen.getByText("Regenerated with feedback")).toBeInTheDocument();
    expect(screen.getByText("Score: 5/5")).toBeInTheDocument();
    expect(screen.getByText("Score: 2/5")).toBeInTheDocument();
  });

  it("should disable buttons while submitting", async () => {
    mockOnReviewSubmit.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="pending"
        onReviewSubmit={mockOnReviewSubmit}
      />
    );

    const approveButton = screen.getByRole("button", { name: /approve/i });
    fireEvent.click(approveButton);

    expect(approveButton).toBeDisabled();
    expect(screen.getByRole("button", { name: /reject/i })).toBeDisabled();

    await waitFor(() => {
      expect(mockOnReviewSubmit).toHaveBeenCalled();
    });
  });

  it("should clear feedback after successful review", async () => {
    mockOnReviewSubmit.mockResolvedValue(undefined);

    render(
      <ContentPreviewSheet
        {...defaultProps}
        status="pending"
        onReviewSubmit={mockOnReviewSubmit}
      />
    );

    const feedbackInput = screen.getByPlaceholderText("Provide feedback for this content variant...") as HTMLTextAreaElement;
    fireEvent.change(feedbackInput, { target: { value: "Test feedback" } });

    expect(feedbackInput.value).toBe("Test feedback");

    const approveButton = screen.getByRole("button", { name: /approve/i });
    fireEvent.click(approveButton);

    await waitFor(() => {
      expect(feedbackInput.value).toBe("");
    });
  });

  it("should render empty state when no text provided", () => {
    render(<ContentPreviewSheet {...defaultProps} text="" />);

    expect(screen.getByText("No content.")).toBeInTheDocument();
  });

  it("should not render metadata when not provided", () => {
    render(
      <ContentPreviewSheet
        open={true}
        onOpenChange={mockOnOpenChange}
        text="Sample text"
      />
    );

    expect(screen.queryByText(/·/)).not.toBeInTheDocument();
  });
});
