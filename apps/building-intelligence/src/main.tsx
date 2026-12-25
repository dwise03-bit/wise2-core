import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import BuildingMVP from './building/BuildingMVP';
createRoot(document.getElementById('root')!).render(<StrictMode><BuildingMVP/></StrictMode>);
