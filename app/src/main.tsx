import './core/storage-keys';
import { render } from 'preact';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import './styles/index.css';
import { startRouter } from './core/router';
import { startSession } from './core/session';
import { startUpdates } from './core/update';
import { App } from './ui/App';
import { UpdatedToast } from './ui/Settings';

startRouter();
startSession();
startUpdates();
render(<><App /><UpdatedToast /></>, document.getElementById('app')!);