"use client";

import { useState } from "react";

import { useTranslation } from "@/components/ui-provider";

import {
  getNasSettingsStatus,
  removeNasSettings,
  saveNasSettings,
  testNasConnection,
} from "./settings-action";

type FormState = {
  credential: string;
  host: string;
  port: string;
  rootPath: string;
  share: string;
  username: string;
};

const EMPTY_FORM: FormState = {
  credential: "",
  host: "",
  port: "445",
  rootPath: "/nas-archive",
  share: "",
  username: "",
};

/**
 * NAS connection settings section (client component).
 *
 * The login credential is submitted once, encrypted at rest, and is
 * never echoed back to the client.
 */
export function NasSettingsSection() {
  const t = useTranslation();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [host, setHost] = useState<string | null>(null);
  const [port, setPort] = useState<number | null>(null);
  const [share, setShare] = useState<string | null>(null);
  const [rootPath, setRootPath] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  async function loadStatus() {
    const status = await getNasSettingsStatus();
    setConfigured(status.configured);
    setHost(status.host);
    setPort(status.port);
    setShare(status.share);
    setRootPath(status.rootPath);
    setUsername(status.username);
  }

  function update(field: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    const result = await saveNasSettings({
      credential: form.credential,
      host: form.host,
      port: Number(form.port),
      rootPath: form.rootPath,
      share: form.share,
      username: form.username,
    });
    setSaving(false);
    if (result.ok) {
      setMessage(t("settings.nas.saved"));
      setShowForm(false);
      setForm(EMPTY_FORM);
      await loadStatus();
    } else {
      setMessage(result.message || t("settings.nas.errors.generic"));
    }
  }

  async function handleRemove() {
    setSaving(true);
    setMessage(null);
    const result = await removeNasSettings();
    setSaving(false);
    if (result.ok) {
      setConfigured(false);
      setMessage(t("settings.nas.removed"));
    } else {
      setMessage(t("settings.nas.errors.generic"));
    }
  }

  async function handleTest() {
    setSaving(true);
    setMessage(null);
    const result = await testNasConnection();
    setSaving(false);
    setMessage(
      result.ok
        ? t("settings.nas.test.ok")
        : t("settings.nas.errors.generic"),
    );
  }

  return (
    <section aria-labelledby="nas-settings">
      <h2 id="nas-settings">
        {t("settings.nas.title")}
      </h2>
      <p>{t("settings.nas.description")}</p>

      {configured === null ? (
        <button type="button" onClick={() => void loadStatus()} disabled={saving}>
          {t("common.loading")}
        </button>
      ) : configured ? (
        <div>
          <dl>
            <div>
              <dt>{t("settings.nas.host")}</dt>
              <dd>{host}</dd>
            </div>
            <div>
              <dt>{t("settings.nas.port")}</dt>
              <dd>{String(port)}</dd>
            </div>
            <div>
              <dt>{t("settings.nas.share")}</dt>
              <dd>{share}</dd>
            </div>
            <div>
              <dt>{t("settings.nas.rootPath")}</dt>
              <dd>{rootPath}</dd>
            </div>
            <div>
              <dt>{t("settings.nas.username")}</dt>
              <dd>{username}</dd>
            </div>
          </dl>
          <div className="settings-actions">
            <button type="button" onClick={() => setShowForm((s) => !s)} disabled={saving}>
              {t("settings.nas.edit")}
            </button>
            <button type="button" onClick={() => void handleRemove()} disabled={saving}>
              {t("settings.nas.remove")}
            </button>
          </div>
        </div>
      ) : (
        <div>
          {showForm ? (
            <form onSubmit={(e) => void handleSave(e)}>
              <label>
                {t("settings.nas.host")}
                <input type="text" value={form.host} onChange={(e) => update("host", e.target.value)} required />
              </label>
              <label>
                {t("settings.nas.port")}
                <input type="number" value={form.port} onChange={(e) => update("port", e.target.value)} required />
              </label>
              <label>
                {t("settings.nas.share")}
                <input type="text" value={form.share} onChange={(e) => update("share", e.target.value)} required />
              </label>
              <label>
                {t("settings.nas.rootPath")}
                <input type="text" value={form.rootPath} onChange={(e) => update("rootPath", e.target.value)} required />
              </label>
              <label>
                {t("settings.nas.username")}
                <input type="text" value={form.username} onChange={(e) => update("username", e.target.value)} required />
              </label>
              <label>
                {t("settings.nas.credential")}
                <input type="password" value={form.credential} onChange={(e) => update("credential", e.target.value)} required autoComplete="new-password" />
              </label>
              <div className="settings-actions">
                <button type="submit" disabled={saving}>{t("settings.nas.save")}</button>
                <button type="button" onClick={() => void handleTest()} disabled={saving}>{t("settings.nas.test")}</button>
                <button type="button" onClick={() => setShowForm(false)} disabled={saving}>{t("common.cancel")}</button>
              </div>
            </form>
          ) : (
            <button type="button" onClick={() => setShowForm(true)} disabled={saving}>
              {t("settings.nas.configure")}
            </button>
          )}
        </div>
      )}

      {message && <p role="status">{message}</p>}
    </section>
  );
}
