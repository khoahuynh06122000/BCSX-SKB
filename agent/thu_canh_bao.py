"""Thử phép tính của bot canh báo (không gọi mạng): python agent/thu_canh_bao.py"""
import datetime as dt

from canh_bao import cong_so_google, khop_bai_hoc, muc_han_muc

CA = [
    ('21/12: 2 tiếng đầu ngày hạn mức, ngày trước thấp', (5178, 120, 12249), (None, None)),
    ('ngày trước đã chạm 80%', (5178, 120, 41000), ('S2', None)),
    ('mới 2 tiếng mà đã chạm 80%', (40000, 120, 9000), ('S2', None)),
    ('vượt hẳn hạn mức', (50000, 120, 9000), ('S1', None)),
    ('đủ 6 tiếng, dự báo vượt', (13000, 360, 9000), ('S2', 52000)),
    ('đủ 6 tiếng, dự báo không vượt', (5000, 360, 9000), (None, 20000)),
    ('đúng nửa đêm, chưa đọc gì', (0, 0, 0), (None, None)),
]
ST = [
    dict(_id='hd', loai='huong_dan', khoaNhanDien='permission-denied|insufficient permissions'),
    dict(_id='chung', loai='bai_hoc', khoaNhanDien='so_phieu'),
    dict(_id='sat', loai='bai_hoc', khoaNhanDien='abc|get so_phieu: missing or insufficient permissions'),
    dict(_id='ma', loai='bai_hoc', khoaNhanDien='han_muc'),
]
KHOP = [
    ('mục hướng dẫn không phải tái phát', ('get slips: Missing or insufficient permissions.', ''), None),
    ('lấy bài học khớp sát nhất', ('get so_phieu: Missing or insufficient permissions.', ''), 'sat'),
    ('khớp theo mã sự cố', ('', 'han_muc'), 'ma'),
    ('chuỗi dưới 4 ký tự bỏ qua', ('abc', ''), None),
]
sai = [f'{ten}: được {muc_han_muc(*vao)}, mong {mong}' for ten, vao, mong in CA if muc_han_muc(*vao) != mong]
sai += [f'{ten}: được {r}, mong {mong}' for ten, vao, mong in KHOP if (r := (khop_bai_hoc(*vao, ST) or {}).get('_id')) != mong]
GIO = lambda s: dt.datetime.fromisoformat(s + '+00:00')
gg = cong_so_google([
    ('doc', {'m': 'Listen'}, [(GIO('2026-12-24T07:00:00'), 100), (GIO('2026-12-24T08:00:00'), 40)]),
    ('doc', {'m': 'Query'}, [(GIO('2026-12-24T10:00:00'), 228)]),
    ('doc', {'m': 'RunQuery'}, [(GIO('2026-12-24T10:00:00'), 228)]),
    ('ghi', {'m': 'Write'}, [(GIO('2026-12-24T10:00:00'), 7)]),
])
mong_gg = {'2026-12-23': {'doc': 100, 'capNhat': 0, 'ghi': 0}, '2026-12-24': {'doc': 268, 'capNhat': 0, 'ghi': 7}}
if gg != mong_gg:
    sai.append(f'cộng số Google: được {gg}')
if muc_han_muc(33000, 120, 0, 40_000)[0] != 'S2':
    sai.append('hạn mức ghi 40.000: 33.000 phải báo')
print('\n'.join(sai) or f'{len(CA) + len(KHOP) + 2} ca đúng')
raise SystemExit(1 if sai else 0)
