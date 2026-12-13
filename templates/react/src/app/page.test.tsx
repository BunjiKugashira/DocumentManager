// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { checkDatabase } from "./database-action";
import Home from "./page";

vi.mock("./database-action", () => ({
  checkDatabase: vi.fn(),
}));

describe("database health check", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("uses the server function and shows success for a healthy database", async () => {
    vi.mocked(checkDatabase).mockResolvedValue({ status: "ok" });
    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: "Check database" }));

    expect(await screen.findByText("Database is available.")).toBeTruthy();
    expect(checkDatabase).toHaveBeenCalledOnce();
  });

  it("shows a failure when the database is unavailable", async () => {
    vi.mocked(checkDatabase).mockResolvedValue({ status: "unavailable" });
    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: "Check database" }));

    expect(await screen.findByText("Database check failed.")).toBeTruthy();
    expect(checkDatabase).toHaveBeenCalledOnce();
  });

  it("shows a failure when the server function cannot be reached", async () => {
    vi.mocked(checkDatabase).mockRejectedValue(new Error("network error"));
    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: "Check database" }));

    expect(await screen.findByText("Database check failed.")).toBeTruthy();
    expect(checkDatabase).toHaveBeenCalledOnce();
  });
});
