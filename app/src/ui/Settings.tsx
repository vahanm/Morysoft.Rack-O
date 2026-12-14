import { useState } from 'preact/hooks';
import { signOut } from 'firebase/auth';
import { api, ApiError } from '../core/api';
import { auth } from '../core/firebase';
import { t } from '../core/messages';
import { closeSheet, go, openSheet, replace, sheet } from '../core/router';
import { profile, user } from '../core/session';
import { ErrorBox, Icon, Sheet } from './common';

export function Settings() {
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
        <button type="button" class="icon-btn" aria-label={t('back')} onClick={() => go('#/')}><Icon name="back" /></button>
        <div class="title"><h1>{t('settings')}</h1></div>
      </header>
      <h2>{t('profile')}</h2>
      <form class="list" onSubmit={save}>
        <div class="field">
          <label for="name">{t('name')}</label>
          <input id="name" class="input" maxLength={40} value={name || profile.value?.name || ''} onInput={(e) => setName(e.currentTarget.value)} />
        </div>
        <ErrorBox reason={error} />
        <button type="submit" class="btn">{saved ? t('saved') : t('save')}</button>
      </form>
      <h2>{t('account')}</h2>
      <div class="group">
        <span class="menu-row muted">{user.value?.email}</span>
        <a class="menu-row" href="mailto:support@mory-soft.com?subject=Rack-O%20(test)">{t('support')}</a>
        <button type="button" class="menu-row" onClick={() => { void signOut(auth); replace('#/'); }}>{t('signOut')}</button>
        <button type="button" class="menu-row" style={{ color: 'var(--coral)' }} onClick={() => openSheet('delete')}>{t('deleteAccount')}</button>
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