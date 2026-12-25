import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  initializeFirestore,
  terminate,
  waitForPendingWrites,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  setDoc as fsSetDoc,
  deleteField,
  arrayUnion,
  increment,
  serverTimestamp,
  query,
  where,
  limit,
  orderBy,
} from 'firebase/firestore';
import { BO_DEM, docMay, ghiMay, KHO_DO_LUONG, khoaNguoi, ngayHanMuc, SO_NGHE, type SoLuot } from './lib/doLuong';
// Các hàm Firestore ĐÃ BỌC BỘ ĐẾM — xem src/lib/firestoreDem.ts.
import {
  deleteDoc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
} from './lib/firestoreDem';

// Cau hinh Firebase doc tu bien moi truong (file .env.local khi chay tai may,
// hoac Environment Variables tren Vercel khi deploy).
// Luu y: cac gia tri nay von duoc thiet ke de cong khai o phia trinh duyet;
// viec bao ve du lieu dua vao Firestore Security Rules (xem firestore.rules).
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firestoreDatabaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)';

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error(
    'Thieu cau hinh Firebase. Hay dien cac bien VITE_FIREBASE_* trong file .env.local ' +
      '(hoac trong Environment Variables tren Vercel). Xem huong dan o README.md.',
  );
}

const app = initializeApp(firebaseConfig);

// Using initializeFirestore with experimentalForceLongPolling to bypass potential WebSocket blocks
//
// BỘ NHỚ ĐỆM TRÊN MÁY (26/11/2026, chống hết hạn mức lượt đọc): app mở 15
// onSnapshot cả bảng. Không có bộ đệm thì mỗi lần F5 tải lại TOÀN BỘ các bảng
// = tính tiền lại từng tài liệu. Có bộ đệm (IndexedDB) thì lần sau dữ liệu
// hiện ngay từ máy, và nếu nghe lại trong vòng 30 phút Firestore chỉ tính
// những tài liệu ĐÃ ĐỔI. Nhiều tab dùng chung một bộ đệm. Trình duyệt không
// cho IndexedDB (ẩn danh cũ…) thì SDK tự về bộ nhớ tạm như trước.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
}, firestoreDatabaseId);

/** Mọi lệnh ghi đã lên máy chủ chưa (chờ tối đa 3 giây). Gọi TRƯỚC khi đăng xuất. */
export function daGhiHet(): Promise<boolean> {
  return Promise.race([
    waitForPendingWrites(db).then(() => true, () => false),
    new Promise<boolean>((r) => setTimeout(() => r(false), 3000)),
  ]);
}

/**
 * Xoá bộ đệm dữ liệu trên máy lúc đăng xuất — để lại thì người dùng máy sau đọc
 * được mà không cần PIN. Gọi xong PHẢI tải lại trang: `db` đã tắt. Thẻ khác còn
 * mở app thì trình duyệt không cho xoá, bỏ qua.
 */
export async function xoaBoDemMay(): Promise<void> {
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch (e) {
    console.warn('Chua xoa duoc bo dem tren may:', e);
  }
}

export const firebaseProjectId = firebaseConfig.projectId as string;

export const auth = getAuth(app);

/**
 * Đăng nhập Google — LUÔN HỎI CHỌN TÀI KHOẢN.
 *
 * Mặc định, khi trình duyệt chỉ đang đăng nhập một tài khoản Google thì
 * `signInWithPopup` KHÔNG hỏi gì cả: cửa sổ bật lên rồi tự đóng, đăng nhập
 * thẳng vào đúng tài khoản đó. Người dùng bấm Đăng xuất rồi bấm Đăng nhập lại
 * vẫn quay về tài khoản cũ, không có cách nào đổi sang tài khoản khác —
 * đúng chuyện đã gặp.
 *
 * Chú ý: `signOut` của app chỉ kết thúc phiên CỦA APP. Phiên Google trong
 * trình duyệt là của Google, app không đụng tới được — nên phải hỏi ở chỗ này
 * chứ không sửa được ở chỗ đăng xuất.
 *
 * `prompt: "select_account"` bắt Google bày màn hình chọn tài khoản mỗi lần,
 * kể cả khi chỉ có một tài khoản. Mất thêm một cú bấm, đổi lấy việc máy dùng
 * chung luôn đổi được người.
 */
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

/**
 * GỬI BỘ ĐO LÊN MỖI 5 PHÚT, và khi trang bị ẩn / đóng.
 *
 * 5 phút chứ không phải từng lượt: mỗi lần gửi tự nó cũng là một lượt ghi.
 * Năm người dùng cả ngày làm việc thì khoảng 500 lượt ghi — vài phần trăm hạn
 * mức, đổi lấy việc thấy được con số thật. Lượt gửi ấy cũng được cộng vào ô
 * "ghi" của chính nó, để bộ đo không giấu phần chi phí của mình.
 *
 * Gửi hỏng thì trả số lại bộ đếm, lần sau gửi tiếp. Mất mạng thì lệnh gửi TREO
 * chứ không hỏng: phần đếm thêm trong lúc treo được cất ở máy khi trang ẩn / đóng,
 * lần mở sau cộng lại — không mất.
 * Trả về hàm dừng, để gọi khi đăng xuất.
 */
const CHU_KY_GUI = 5 * 60 * 1000;
const KHOA_CHO_GUI = 'skb-do-luong-cho';

export function batDauGuiDoLuong(email: string): () => void {
  const khoa = khoaNguoi(email);
  let dangGui = false;
  const conLai = docMay<SoLuot>(KHOA_CHO_GUI);
  if (conLai) {
    BO_DEM.traLai(conLai);
    ghiMay(KHOA_CHO_GUI, null);
  }
  const gui = async () => {
    if (dangGui) {
      ghiMay(KHOA_CHO_GUI, BO_DEM.chuaGui);
      return;
    }
    const so = BO_DEM.layVaXoa();
    ghiMay(KHOA_CHO_GUI, null);
    if (!so.doc && !so.ghi && !so.xoa) return;
    dangGui = true;
    const ghi = so.ghi + 1; // + chính lượt gửi này
    try {
      await fsSetDoc(
        doc(db, KHO_DO_LUONG, ngayHanMuc()),
        {
          doc: increment(so.doc),
          ghi: increment(ghi),
          xoa: increment(so.xoa),
          capNhat: new Date().toISOString(),
          nguoi: {
            [khoa]: {
              doc: increment(so.doc),
              ghi: increment(ghi),
              xoa: increment(so.xoa),
            },
          },
        },
        { merge: true },
      );
    } catch (e) {
      BO_DEM.traLai(so);
      console.warn('Chua gui duoc bo do luot goi:', e);
    } finally {
      dangGui = false;
    }
  };
  const hen = setInterval(gui, CHU_KY_GUI);
  SO_NGHE.nhip(Date.now());
  const henNhip = setInterval(() => SO_NGHE.nhip(Date.now()), 60_000);
  const khiAn = () => {
    if (document.visibilityState === 'hidden') void gui();
  };
  document.addEventListener('visibilitychange', khiAn);
  window.addEventListener('pagehide', gui);
  return () => {
    clearInterval(hen);
    clearInterval(henNhip);
    document.removeEventListener('visibilitychange', khiAn);
    window.removeEventListener('pagehide', gui);
    void gui();
  };
}

export {
  collection,
  doc,
  getDocs,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  arrayUnion,
  increment,
  serverTimestamp,
  query,
  where,
  onSnapshot,
  limit,
  orderBy,
  runTransaction,
  writeBatch,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
};
