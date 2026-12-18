// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { UIProvider } from "@/components/ui-provider";

import SettingsPage from "./page";

function renderWithProvider(ui: React.ReactElement) {
  return render(<UIProvider>{ui}</UIProvider>);
}

describe("settings page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    document.cookie = "dm.consent=; max-age=0; path=/";
    document.cookie = "dm.locale=; max-age=0; path=/";
    document.cookie = "dm.theme=; max-age=0; path=/";
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the settings heading", async () => {
    renderWithProvider(<SettingsPage />);
    expect(await screen.findByRole("heading", { name: "Settings", level: 1 })).toBeTruthy();
  });

  it("shows the language options", async () => {
    renderWithProvider(<SettingsPage />);
    expect(await screen.findByRole("radio", { name: "Deutsch" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "English" })).toBeTruthy();
  });

  it("shows the theme options", async () => {
    renderWithProvider(<SettingsPage />);
    expect(await screen.findByRole("radio", { name: "System (default)" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Light" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeTruthy();
  });

  it("shows the consent status as unset by default", async () => {
    renderWithProvider(<SettingsPage />);
    // The status span reads "Status: Not set". Use a regex so the
    // partial match works, and scope to main to avoid any banner overlap.
    const m = await screen.findByRole("heading", { name: "Settings", level: 1 });
    const mainEl = m.closest("main")!;
    expect(await within(mainEl).findByText(/Not set/)).toBeTruthy();
  });

  it("shows the grant button in the consent section", async () => {
    renderWithProvider(<SettingsPage />);
    // "Allow cookies" appears in both the consent section and the banner.
    // Scope to the main content to disambiguate.
    const m = await screen.findByRole("heading", { name: "Settings", level: 1 });
    const mainEl = m.closest("main")!;
    const grantButtons = within(mainEl).getAllByRole("button", { name: "Allow cookies" });
    expect(grantButtons.length).toBeGreaterThanOrEqual(1);
  });

  it("shows the revoke button after granting consent", async () => {
    renderWithProvider(<SettingsPage />);
    const m = await screen.findByRole("heading", { name: "Settings", level: 1 });
    const mainEl = m.closest("main")!;
    const grantBtn = within(mainEl).getByRole("button", { name: "Allow cookies" });
    fireEvent.click(grantBtn);
    expect(await within(mainEl).findByRole("button", { name: "Revoke consent" })).toBeTruthy();
  });

  it("changes locale to German", async () => {
    renderWithProvider(<SettingsPage />);
    const deBtn = await screen.findByRole("radio", { name: "Deutsch" });
    fireEvent.click(deBtn);
    expect(await screen.findByRole("heading", { name: "Einstellungen", level: 1 })).toBeTruthy();
  });

  it("shows browser instructions section", async () => {
    renderWithProvider(<SettingsPage />);
    expect(await screen.findByText("Browser instructions (voluntary)")).toBeTruthy();
  });
});
