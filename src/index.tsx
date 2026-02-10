import React from 'react';
import ReactDOM from 'react-dom/client';
// import AppLocal from './App.local';
import App from './App';

const root = ReactDOM.createRoot(
    document.getElementById('root') as HTMLElement
);

root.render(
    <React.StrictMode>
        <App />
        {/* <AppLocal /> */}
    </React.StrictMode>
);
