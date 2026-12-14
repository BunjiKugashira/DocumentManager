// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CookieBanner } from "./cookie-banner";
import { UIProvider } from "./ui-provider";

function renderWithProvider(ui: React.ReactElement) {
  return render(<UIProvider>{ui}</UIProvider>);
}

describe("cookie banner", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    document.cookie = "dm.consent=; max-age=0; path=/";
    document.cookie = "dm.locale=; max-age=0; path=/";
    document.cookie = "dm.theme=; max-age=0; path=/";
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the banner when consent is unset", async () => {
    renderWithProvider(<CookieBanner />);
    expect(await screen.findByRole("region", { name: "Cookie information" })).toBeTruthy();
  });

  it("shows the allow and decline buttons", async () => {
    renderWithProvider(<CookieBanner />);
    expect(await screen.findByRole("button", { name: "Allow cookies" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue without cookies" })).toBeTruthy();
  });

  it("shows the help toggle button", async () => {
    renderWithProvider(<CookieBanner />);
    expect(await screen.findByRole("button", { name: "Browser instructions" })).toBeTruthy();
  });

  it("hides the banner after declining", async () => {
    renderWithProvider(<CookieBanner />);
    const declineBtn = await screen.findByRole("button", { name: "Continue without cookies" });
    fireEvent.click(declineBtn);
    expect(screen.queryByRole("region", { name: "Cookie information" })).toBeNull();
  });

  it("toggles the browser instructions panel", async () => {
    renderWithProvider(<CookieBanner />);
    const helpBtn = await screen.findByRole("button", { name: "Browser instructions" });
    fireEvent.click(helpBtn);
    expect(await screen.findByText(/Firefox/)).toBeTruthy();
    // Re-query the button after re-render
    const helpBtn2 = screen.getByRole("button", { name: "Browser instructions" });
    fireEvent.click(helpBtn2);
    expect(screen.queryByText(/Firefox/)).toBeNull();
  });

  it("does not render when consent is already granted", async () => {
    document.cookie = "dm.consent=granted; path=/; max-age=3600";
    renderWithProvider(<CookieBanner />);
    // Banner should not appear after initialization
    await vi.waitFor(() => {
      // Give the provider time to initialize
    });
    expect(screen.queryByRole("region", { name: "Cookie information" })).toBeNull();
  });
});
