// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UIProvider } from "@/components/ui-provider";

import { checkDatabase } from "./database-action";
import Home from "./page";

vi.mock("./database-action", () => ({
  checkDatabase: vi.fn(),
}));

function renderWithProvider(ui: React.ReactElement) {
  return render(<UIProvider>{ui}</UIProvider>);
}

describe("dashboard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    document.cookie = "dm.consent=; max-age=0; path=/";
    document.cookie = "dm.locale=; max-age=0; path=/";
    document.cookie = "dm.theme=; max-age=0; path=/";
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the translated dashboard heading", async () => {
    renderWithProvider(<Home />);
    expect(await screen.findByRole("heading", { name: "Dashboard", level: 1 })).toBeTruthy();
  });

  it("renders the four subsystem status cards", async () => {
    renderWithProvider(<Home />);
    expect(await screen.findByText("Scanner")).toBeTruthy();
    expect(screen.getByText("DocumentReading")).toBeTruthy();
    expect(screen.getByText("DocumentClassification")).toBeTruthy();
    expect(screen.getByText("Storage")).toBeTruthy();
  });

  it("renders the cookie consent banner", async () => {
    renderWithProvider(<Home />);
    expect(await screen.findByRole("region", { name: "Cookie information" })).toBeTruthy();
  });

  it("shows the translated database success message", async () => {
    vi.mocked(checkDatabase).mockResolvedValue({ status: "ok" });
    renderWithProvider(<Home />);

    const button = await screen.findByRole("button", { name: "Check database" });
    fireEvent.click(button);

    expect(await screen.findByText("Database is available.")).toBeTruthy();
    expect(checkDatabase).toHaveBeenCalledOnce();
  });

  it("shows the translated database failure message when unavailable", async () => {
    vi.mocked(checkDatabase).mockResolvedValue({ status: "unavailable" });
    renderWithProvider(<Home />);

    const button = await screen.findByRole("button", { name: "Check database" });
    fireEvent.click(button);

    expect(await screen.findByText("Database check failed.")).toBeTruthy();
    expect(checkDatabase).toHaveBeenCalledOnce();
  });

  it("shows the translated failure message when the server function rejects", async () => {
    vi.mocked(checkDatabase).mockRejectedValue(new Error("network error"));
    renderWithProvider(<Home />);

    const button = await screen.findByRole("button", { name: "Check database" });
    fireEvent.click(button);

    expect(await screen.findByText("Database check failed.")).toBeTruthy();
    expect(checkDatabase).toHaveBeenCalledOnce();
  });
});
