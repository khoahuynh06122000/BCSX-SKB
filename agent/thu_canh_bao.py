"""Thử phép tính báo động lượt đọc của bot (không gọi mạng): python agent/thu_canh_bao.py"""
from canh_bao import muc_han_muc

CA = [
    ('21/12: 2 tiếng đầu ngày hạn mức, ngày trước thấp', (5178, 120, 12249), (None, None)),
    ('ngày trước đã chạm 80%', (5178, 120, 41000), ('S2', None)),
    ('mới 2 tiếng mà đã chạm 80%', (40000, 120, 9000), ('S2', None)),
    ('vượt hẳn hạn mức', (50000, 120, 9000), ('S1', None)),
    ('đủ 6 tiếng, dự báo vượt', (13000, 360, 9000), ('S2', 52000)),
    ('đủ 6 tiếng, dự báo không vượt', (5000, 360, 9000), (None, 20000)),
    ('đúng nửa đêm, chưa đọc gì', (0, 0, 0), (None, None)),
]
sai = [f'{ten}: được {muc_han_muc(*vao)}, mong {mong}' for ten, vao, mong in CA if muc_han_muc(*vao) != mong]
print('\n'.join(sai) or f'{len(CA)}/{len(CA)} ca đúng')
raise SystemExit(1 if sai else 0)
