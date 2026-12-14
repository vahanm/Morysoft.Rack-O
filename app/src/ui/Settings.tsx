import { useRef, useState } from 'preact/hooks';
import { signOut } from 'firebase/auth';
import { api, ApiError } from '../core/api';
import { auth } from '../core/firebase';
import { lang, LANGUAGES, setLang, t } from '../core/messages';
import { canVibrate, prefs, setDev, setPref, type Prefs } from '../core/prefs';
import { back, closeSheet, go, openSheet, replace, sheet } from '../core/router';
import { profile, user } from '../core/session';
import { applyUpdate, updatedTo, updateReady, updateState } from '../core/update';
import { ErrorBox, Icon, Sheet } from './common';

function Toggle({ k, label, hint }: { k: keyof Prefs; label: string; hint?: string }) {
  return (
    <label class="check menu-row">
      <span class="two-line">{label}{hint && <span class="note">{hint}</span>}</span>
      <input type="checkbox" role="switch" checked={prefs.value[k]} onChange={(e) => setPref(k, e.currentTarget.checked)} />
    </label>
  );
}

/** Settings (Interface canvas): profile and account when signed in, the game's own settings always. */
export function Settings() {
  const signedIn = !!user.value;
  const [name, setName] = useState(profile.value?.name ?? '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (e: Event) => {
    e.preventDefault();
    setError(null);
    try { profile.value = await api.profile({ name: name.trim() }); setSaved(true); setTimeout(() => setSaved(false), 1500); }
    catch (err) { setError(err instanceof ApiError ? err.reason : 'generic'); }
  };
  const current = LANGUAGES.find((l) => l.code === lang.value)!;
  const subject = encodeURIComponent(`Rungly ${__APP_VERSION__}: `);
  return (
    <main class="screen">
      <header class="bar">
        <button type="button" class="icon-btn" aria-label={t('back')} onClick={back}><Icon name="back" /></button>
        <div class="title"><h1>{t('settings')}</h1></div>
      </header>
      {signedIn && (
        <form class="list" onSubmit={save}>
          <div class="field">
            <label for="name">{t('name')}</label>
            <div class="row inline">
              <input id="name" class="input" maxLength={40} value={name || profile.value?.name || ''} onInput={(e) => setName(e.currentTarget.value)} />
              <button type="submit" class="btn">{saved ? t('saved') : t('save')}</button>
            </div>
          </div>
          <ErrorBox reason={error} />
        </form>
      )}
      <h2>{t('game')}</h2>
      <div class="group">
        <Toggle k="sound" label={t('sound')} />
        {canVibrate && <Toggle k="vibration" label={t('vibration')} />}
        <Toggle k="tapTwice" label={t('tapTwice')} hint={t('tapTwiceHint')} />
        <button type="button" class="menu-row split" onClick={() => openSheet('language')}>
          <span>{t('language')}</span>
          <span class="muted with-chevron">{current.name}<Icon name="next" /></span>
        </button>
      </div>
      <h2>{t('helpPrivacy')}</h2>
      <div class="group">
        <button type="button" class="menu-row" onClick={() => go('#/rules')}>{t('howToPlay')}</button>
        <a class="menu-row" href="./privacy.html" target="_blank" rel="noopener">{t('privacy')}</a>
        <a class="menu-row" href={`mailto:support@mory-soft.com?subject=${subject}`}>{t('support')}</a>
        <button type="button" class="menu-row split" onClick={() => go('#/about')}><span>{t('about')}</span><Icon name="next" /></button>
      </div>
      <h2>{t('account')}</h2>
      <div class="group">
        {signedIn ? (
          <>
            <span class="menu-row muted">{user.value?.email}</span>
            <button type="button" class="menu-row" onClick={() => { void signOut(auth); replace('#/'); }}>{t('signOut')}</button>
            <button type="button" class="menu-row" style={{ color: 'var(--coral)' }} onClick={() => openSheet('delete')}>{t('deleteAccount')}</button>
          </>
        ) : <button type="button" class="menu-row" onClick={() => replace('#/')}>{t('signInOnline')}</button>}
      </div>
      {updateReady.value !== null && <UpdateRow />}
      <span class="spacer" />
      <VersionTaps />
      {prefs.value.dev && <DeveloperSection />}
      {sheet.value === 'delete' && <DeleteSheet />}
      {sheet.value === 'language' && <LanguageSheet />}
    </main>
  );
}

function UpdateRow() {
  const v = updateReady.value;
  const state = updateState.value;
  return (
    <div class="group update-row">
      <div class="menu-row split">
        <span class="two-line">
          {v ? t('updateReadyV', { v }) : t('updateReady')}
          <span class="note">{state === 'failed' ? t('updateFailed') : t('updateRestart')}</span>
        </span>
        <button type="button" class="btn primary small" disabled={state === 'updating'} onClick={applyUpdate}>
          {state === 'updating' ? t('updating') : t('update')}
        </button>
      </div>
    </div>
  );
}

/** The version line; 7 quick taps turn developer mode on (docs/developer-mode.md). */
function VersionTaps() {
  const taps = useRef<{ n: number; at: number }>({ n: 0, at: 0 });
  const [hint, setHint] = useState<string | null>(null);
  const tap = () => {
    if (prefs.value.dev) return;
    const now = Date.now();
    const n = now - taps.current.at < 1000 ? taps.current.n + 1 : 1;
    taps.current = { n, at: now };
    if (n >= 7) { setDev(true); taps.current = { n: 0, at: 0 }; setHint('Developer mode on'); }
    else if (n >= 4) setHint(`${7 - n} more ${7 - n === 1 ? 'tap' : 'taps'}`);
    else return;
    setTimeout(() => setHint(null), 1500);
  };
  return (
    <>
      <button type="button" class="version-row" onClick={tap}>{t('version', { v: __APP_VERSION__ })} · Morysoft</button>
      {hint && <div class="toast" role="status">{hint}</div>}
    </>
  );
}

/** Developer options, English only (Morysoft.Studio docs/developer-mode.md). Only bot games are touched. */
function DeveloperSection() {
  return (
    <>
      <h2>Developer</h2>
      <div class="group dev-group">
        <label class="check menu-row">
          <span class="two-line">Developer mode<span class="note">Off hides this section; 7 taps on Version bring it back.</span></span>
          <input type="checkbox" role="switch" checked={prefs.value.dev} onChange={(e) => setDev(e.currentTarget.checked)} />
        </label>
        <Toggle k="devRacks" label="Show bots' racks" hint="In bot games, every rack is open." />
        <Toggle k="devSorted" label="Deal nearly sorted racks" hint="Bot games: rounds end in a few turns." />
      </div>
    </>
  );
}

function LanguageSheet() {
  return (
    <Sheet title={t('language')}>
      <div class="group" role="radiogroup" aria-label={t('language')}>
        {LANGUAGES.map((l) => (
          <button type="button" key={l.code} role="radio" aria-checked={lang.value === l.code} lang={l.code}
            class={'menu-row split' + (lang.value === l.code ? ' chosen' : '')} onClick={() => { setLang(l.code); closeSheet(); }}>
            <span class="two-line">{l.name}<span class="note" lang="en">{l.english}</span></span>
            {lang.value === l.code && <Icon name="tick" />}
          </button>
        ))}
      </div>
      <p class="note">{t('languageNote')}</p>
    </Sheet>
  );
}

function DeleteSheet() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true); setError(null);
    try { await api.deleteAccount(); await signOut(auth); closeSheet(); setTimeout(() => replace('#/'), 0); }
    catch (e) { setError(e instanceof ApiError ? e.reason : 'generic'); }
    finally { setBusy(false); }
  };
  return (
    <Sheet title={t('deleteAsk')}>
      <p class="muted">{t('deleteInfo')}</p>
      <ErrorBox reason={error} />
      <button type="button" class="btn danger" disabled={busy} onClick={remove}>{t('deleteConfirm')}</button>
      <button type="button" class="btn ghost" onClick={closeSheet}>{t('cancel')}</button>
    </Sheet>
  );
}

/** "Updated to {version}" once, after an update reloads the app. */
export function UpdatedToast() {
  return updatedTo.value ? <div class="toast" role="status">{t('updated', { v: updatedTo.value })}</div> : null;
}
