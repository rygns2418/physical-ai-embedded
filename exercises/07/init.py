# newc initramfs writer. No root privileges or host device nodes required.
from pathlib import Path
import gzip
out = bytearray()
def entry(name, mode, body=b'', major=0, minor=0):
    pathname = name.encode() + b'\0'
    fields = [len(out)+1,mode,0,0,1,0,len(body),0,0,major,minor,len(pathname),0]
    out.extend(b'070701' + ''.join(f'{v:08x}' for v in fields).encode() + pathname)
    out.extend(bytes(-len(out) % 4))
    out.extend(body)
    out.extend(bytes(-len(out) % 4))
for d in ['bin','dev','proc']:
    entry(d, 0o040755)
entry('dev/console',0o020600,major=5,minor=1)
entry('bin/busybox',0o100755,Path('busybox.static').read_bytes())
entry('bin/sh',0o120777,b'busybox')
entry('init',0o100755,b'''#!/bin/sh
/bin/busybox mount -t proc proc /proc
echo "FIRST pid=$$"
/bin/busybox uname -m
/bin/busybox cat /proc/cmdline
/bin/busybox poweroff -f
''')
entry('TRAILER!!!',0)
Path('root.gz').write_bytes(gzip.compress(out, mtime=0))
