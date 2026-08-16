import { useState } from 'react';
import { PROVIDERS, DEFAULT_PROVIDER } from '../services/musicApi';
import type { AppSettings } from '../platform/types';

interface Props {
  settings: Partial<AppSettings>;
  albumCount: number;
  onSave: (patch: Partial<AppSettings>) => Promise<void>;
}

export function SettingsScreen({ settings, albumCount, onSave }: Props) {
  const [name, setName] = useState(settings.displayName ?? '');
  const [provider, setProvider] = useState(settings.provider ?? DEFAULT_PROVIDER);
  const [apiKey, setApiKey] = useState(settings.apiKey ?? '');
  const [apiKeySecret, setApiKeySecret] = useState(settings.apiKeySecret ?? '');
  const [saved, setSaved] = useState(false);

  const meta = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  const save = async () => {
    await onSave({
      displayName: name.trim() || 'Listener',
      provider,
      apiKey: apiKey.trim(),
      apiKeySecret: apiKeySecret.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="screen">
      <div className="screen-title">Settings</div>
      <div className="screen-sub">
        {albumCount} {albumCount === 1 ? 'album' : 'albums'} stored locally on this machine
      </div>

      <div className="field">
        <label className="label" htmlFor="name">
          Display name
        </label>
        <input
          id="name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
        />
      </div>

      <div className="field">
        <label className="label" htmlFor="provider">
          Album data source
        </label>
        <select
          id="provider"
          className="select"
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
        >
          {PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
              {p.requiresKey ? ' — needs key' : ' — no key needed'}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <div className="card-title">
          {meta.label}
          {meta.requiresKey ? (
            <span className="badge">Key required</span>
          ) : (
            <span className="badge badge--ok">No key</span>
          )}
        </div>
        <p className="card-blurb">{meta.blurb}</p>
        {meta.signupUrl && (
          <p className="card-blurb" style={{ marginTop: 8 }}>
            Get one at{' '}
            <a className="link" href={meta.signupUrl} target="_blank" rel="noreferrer">
              {new URL(meta.signupUrl).host}
            </a>
          </p>
        )}
      </div>

      {/* Key fields appear only for providers that actually need them. */}
      {meta.requiresKey && (
        <>
          <div className="field">
            <label className="label" htmlFor="apikey">
              {meta.keyLabel ?? 'API key'}
            </label>
            <input
              id="apikey"
              className="input"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your key here"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>

          {meta.secretLabel && (
            <div className="field">
              <label className="label" htmlFor="apisecret">
                {meta.secretLabel}
              </label>
              <input
                id="apisecret"
                className="input"
                type="password"
                value={apiKeySecret}
                onChange={(e) => setApiKeySecret(e.target.value)}
                placeholder="Paste your secret here"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>
          )}

          <p className="hint" style={{ marginTop: -6, marginBottom: 18 }}>
            Stored in the local database on this machine and only ever sent to{' '}
            {meta.label}. Search for these providers is not implemented yet — iTunes and
            MusicBrainz both work today with no key.
          </p>
        </>
      )}

      <button className="btn btn--primary" onClick={save}>
        {saved ? 'Saved ✓' : 'Save settings'}
      </button>

      <p className="hint" style={{ textAlign: 'center', marginTop: 22 }}>
        radioboxd 0.1.0 · local-only MVP
      </p>
    </div>
  );
}
