import { useState } from 'preact/hooks';
import { signOut } from 'firebase/auth';
import { api, ApiError } from '../core/api';
import { auth } from '../core/firebase';
import { t } from '../core/messages';
import { canVibrate, prefs, setPref, type Prefs } from '../core/prefs';
import { back, closeSheet, go, openSheet, replace, sheet } from '../core/router';
import { profile, user } from '../core/session';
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
        <div class="menu-row split"><span>{t('language')}</span><span class="muted">{t('languageName')}</span></div>
      </div>
      <p class="note" style={{ marginTop: '-8px' }}>{t('languagesSoon')}</p>
      <h2>{t('helpPrivacy')}</h2>
      <div class="group">
        <button type="button" class="menu-row" onClick={() => go('#/rules')}>{t('howToPlay')}</button>
        <a class="menu-row" href="./privacy.html" target="_blank" rel="noopener">{t('privacy')}</a>
        <a class="menu-row" href="mailto:support@mory-soft.com?subject=Rack-O%20(test)">{t('support')}</a>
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
      <span class="spacer" />
      <p class="small" style={{ textAlign: 'center' }}>{t('version', { v: __APP_VERSION__ })} · Morysoft</p>
      {sheet.value === 'delete' && <DeleteSheet />}
    </main>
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
