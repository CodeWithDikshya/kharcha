import '@fontsource-variable/anek-devanagari/standard.css';
import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';

createRoot(document.getElementById('app')).render(
    <BrowserRouter>
        <App />
    </BrowserRouter>,
);
