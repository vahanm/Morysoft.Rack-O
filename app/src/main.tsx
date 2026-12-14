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
import { App } from './ui/App';

startRouter();
startSession();
render(<App />, document.getElementById('app')!);