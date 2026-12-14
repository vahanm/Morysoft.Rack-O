import { t } from '../core/messages';
import { route } from '../core/router';
import { user } from '../core/session';
import { Room } from './Room';
import { JoinLink, Rooms } from './Rooms';
import { Settings } from './Settings';
import { SignIn, SignInForm } from './SignIn';

export function App() {
  const hash = route.value;
  const join = /^#\/join\/([A-Za-z0-9 -]+)$/.exec(decodeURIComponent(hash));
  if (user.value === undefined) return <main class="screen center"><p class="muted">{t('loading')}</p></main>;
  if (user.value === null) {
    if (join) {
      return (
        <main class="screen">
          <div class="result" style={{ paddingTop: '24px' }}>
            <img src="./icon.svg" width="56" height="56" alt="" />
            <span class="muted">{t('invitedTo')}</span>
          </div>
          <p class="note" style={{ textAlign: 'center' }}>{t('inviteSignIn')}</p>
          <SignInForm />
        </main>
      );
    }
    return <SignIn />;
  }
  if (join) return <JoinLink code={join[1]!} />;
  const room = /^#\/room\/([A-Z0-9]{12})$/.exec(hash);
  if (room) return <Room code={room[1]!} />;
  if (hash === '#/settings') return <Settings />;
  return <Rooms />;
}