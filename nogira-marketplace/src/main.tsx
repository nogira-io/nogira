import React from 'react';
import { createRoot } from 'react-dom/client';

function App() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
      <h1>NoGira Marketplace (MVP seed)</h1>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);


