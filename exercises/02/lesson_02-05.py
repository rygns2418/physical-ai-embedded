pages = {3: (9, 'r'), 4: (2, 'rw')}
for addr, op in [(0x312A,'r'), (0x312A,'w'), (0x4001,'w'), (0x5000,'r')]:
    vpn, offset = divmod(addr, 4096)
    if vpn not in pages:
        print('unmapped')
    elif op not in pages[vpn][1]:
        print('permission')
    else:
        print(hex(pages[vpn][0] * 4096 + offset))
