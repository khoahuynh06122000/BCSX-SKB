import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import TrangMaPin from './components/TrangMaPin.tsx';
import {maTuDiaChi} from './lib/maPin.ts';
import {chanLanChuotDoiSo} from './lib/chanLanChuot.ts';
import './index.css';

// Lăn chuột trên ô số lượng không được làm đổi con số. Xem `chanLanChuot.ts`.
chanLanChuotDoiSo();

// Liên kết trong thư đặt lại PIN: chỉ hiện mã, không mở app.
const maPin = maTuDiaChi(location.search);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {maPin ? <TrangMaPin ma={maPin} /> : <App />}
  </StrictMode>,
);
