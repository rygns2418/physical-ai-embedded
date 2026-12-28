total = 64
reserved = 8 + 4 + 6
for file_kib in (40, 44, 45, 48):
    used = (file_kib + 3) // 4 * 4
    left = total - reserved - used
    print(file_kib, used, left, 'fit' if left >= 0 else 'overflow')
