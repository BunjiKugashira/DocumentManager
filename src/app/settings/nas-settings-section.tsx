"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";

import { useTranslation } from "@/components/ui-provider";
import type { NasStatusResult } from "@/lib/settings-response";

import {
  getNasSettingsStatus,
  removeNasSettings,
  saveNasSettings,
  testNasConnection
} from "./settings-action";

type FormField = "credential" | "host" | "port" | "rootPath" | "share" | "username";
type FormState = Record<FormField, string>;

const EMPTY_FORM: FormState = {
  credential: "",
  host: "",
  port: "445",
  rootPath: "/nas-archive",
  share: "",
  username: ""
};

const INPUT_CLASS =
  "mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none";
const PRIMARY_BUTTON =
  "rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
const SECONDARY_BUTTON =
  "rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-border disabled:cursor-not-allowed disabled:opacity-60";
const DANGEROUS_BUTTON =
  "rounded-md border border-error-border px-4 py-2 text-sm font-medium text-error-fg hover:bg-error-bg disabled:cursor-not-allowed disabled:opacity-60";

type FieldDef = {
  field: FormField;
  labelKey: string;
  placeholder?: string;
  type: "text" | "number" | "password";
};

const CONNECTION_FIELDS: FieldDef[] = [
  { field: "host", labelKey: "settings.nas.host", type: "text", placeholder: "nas.example.com" },
  { field: "port", labelKey: "settings.nas.port", type: "number" },
  { field: "share", labelKey: "settings.nas.share", type: "text", placeholder: "documents" },
  { field: "rootPath", labelKey: "settings.nas.rootPath", type: "text", placeholder: "/nas-archive" }
];

const CREDENTIAL_FIELDS: FieldDef[] = [
  { field: "username", labelKey: "settings.nas.username", type: "text", placeholder: "docuser" },
  { field: "credential", labelKey: "settings.nas.credential", type: "password" }
];

function update(field: FormField, value: string) {
  return (previous: FormState) => ({ ...previous, [field]: value });
}

function buildForm(status: NasStatusResult | null): FormState {
  if (!status) {
    return EMPTY_FORM;
  }
  return {
    credential: "",
    host: status.host ?? "",
    port: String(status.port ?? EMPTY_FORM.port),
    rootPath: status.rootPath ?? EMPTY_FORM.rootPath,
    share: status.share ?? "",
    username: status.username ?? ""
  };
}

function StatusBadge({ configured }: { configured: boolean }) {
  const t = useTranslation();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        configured ? "bg-ok-bg text-ok-fg" : "bg-warn-bg text-warn-fg"
      }`}
    >
      <span className="size-2 rounded-full bg-current" aria-hidden />
      {configured ? t("settings.nas.configured") : t("settings.nas.not_configured")}
    </span>
  );
}

function Field({
  def,
  onChange,
  value
}: {
  def: FieldDef;
  onChange: (value: string) => void;
  value: string;
}) {
  const t = useTranslation();
  const inputId = `nas-${def.field}`;
  const placeholder =
    def.placeholder ??
    (def.field === "credential" ? t("settings.nas.credential.placeholder") : undefined);
  return (
    <div>
      <label className="block text-sm font-medium" htmlFor={inputId}>
        {t(def.labelKey)}
      </label>
      <input
        id={inputId}
        name={def.field}
        type={def.type}
        required
        autoComplete={def.type === "password" ? "new-password" : "off"}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASS}
      />
    </div>
  );
}

function FormSection({
  fields,
  form,
  setForm,
  title
}: {
  fields: FieldDef[];
  form: FormState;
  setForm: (updater: (previous: FormState) => FormState) => void;
  title: string;
}) {
  return (
    <fieldset className="rounded-lg border border-border bg-background p-4">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((def) => (
          <Field
            key={def.field}
            def={def}
            value={form[def.field]}
            onChange={(value) => setForm(update(def.field, value))}
          />
        ))}
      </div>
    </fieldset>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{value || "—"}</dd>
    </div>
  );
}

/**
 * NAS connection settings section (client component).
 *
 * The login credential is submitted once, encrypted at rest, and is
 * never echoed back to the client.
 */
export function NasSettingsSection() {
  const t = useTranslation();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [host, setHost] = useState("");
  const [port, setPort] = useState("");
  const [share, setShare] = useState("");
  const [rootPath, setRootPath] = useState("");
  const [username, setUsername] = useState("");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);

  function applyStatus(status: NasStatusResult) {
    setConfigured(status.configured);
    setHost(status.host ?? "");
    setPort(String(status.port ?? ""));
    setShare(status.share ?? "");
    setRootPath(status.rootPath ?? "");
    setUsername(status.username ?? "");
    setForm(buildForm(status));
    setMessage(status.message);
    if (status.configured) {
      setShowForm(false);
    }
  }

  async function loadStatus() {
    applyStatus(await getNasSettingsStatus());
  }

  useEffect(() => {
    let active = true;
    void getNasSettingsStatus().then((status) => {
      if (active) {
        applyStatus(status);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = useCallback(() => {
    setForm({
      ...buildForm({
        configured: configured ?? false,
        host,
        message: "",
        port: Number(port) || 445,
        rootPath,
        share,
        username
      }),
      credential: ""
    });
  }, [configured, host, port, rootPath, share, username]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const result = await saveNasSettings({
        ...form,
        port: Number(form.port)
      });
      setForm((previous) => ({ ...previous, credential: "" }));
      if (result.ok) {
        setShowForm(false);
      }
      await loadStatus();
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    setMessage("");
    try {
      await removeNasSettings();
      setShowForm(false);
      resetForm();
      await loadStatus();
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setSaving(true);
    const result = await testNasConnection();
    setSaving(false);
    setMessage(result.message);
  };

  if (configured === null) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-muted">
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
        {t("common.loading")}
      </div>
    );
  }

  const openForm = () => {
    resetForm();
    setShowForm(true);
  };

  const showSummary = configured && !showForm;

  return (
    <div className="rounded-xl border border-border bg-surface/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{t("settings.nas.description")}</p>
        <StatusBadge configured={configured} />
      </div>

      {message ? (
        <p
          role="status"
          className={`mt-4 rounded-md border px-3 py-2 text-sm ${
            configured
              ? "border-ok-border bg-ok-bg text-ok-fg"
              : "border-warn-border bg-warn-bg text-warn-fg"
          }`}
        >
          {message}
        </p>
      ) : null}

      <div className="mt-4">
        {showSummary ? (
          <div className="space-y-4">
            <dl className="divide-y divide-border rounded-lg border border-border bg-background px-4">
              <SummaryRow label={t("settings.nas.host")} value={host} />
              <SummaryRow label={t("settings.nas.port")} value={port} />
              <SummaryRow label={t("settings.nas.share")} value={share} />
              <SummaryRow label={t("settings.nas.rootPath")} value={rootPath} />
              <SummaryRow label={t("settings.nas.username")} value={username} />
            </dl>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={openForm} className={SECONDARY_BUTTON}>
                {t("settings.nas.edit")}
              </button>
              <button
                type="button"
                onClick={() => void handleTest()}
                disabled={saving}
                className={SECONDARY_BUTTON}
              >
                {t("settings.nas.test")}
              </button>
              <button
                type="button"
                onClick={() => void handleRemove()}
                disabled={saving}
                className={DANGEROUS_BUTTON}
              >
                {t("settings.nas.remove")}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(event) => void handleSave(event)} className="space-y-4">
            <FormSection
              title={t("settings.nas.group.connection")}
              fields={CONNECTION_FIELDS}
              form={form}
              setForm={setForm}
            />
            <FormSection
              title={t("settings.nas.group.credentials")}
              fields={CREDENTIAL_FIELDS}
              form={form}
              setForm={setForm}
            />
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={saving} className={PRIMARY_BUTTON}>
                {t("settings.nas.save")}
              </button>
              <button
                type="button"
                onClick={() => void handleTest()}
                disabled={saving}
                className={SECONDARY_BUTTON}
              >
                {t("settings.nas.test")}
              </button>
              {configured ? (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  disabled={saving}
                  className={SECONDARY_BUTTON}
                >
                  {t("common.cancel")}
                </button>
              ) : null}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
