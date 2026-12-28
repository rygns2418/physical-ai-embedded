# Pinned Alpine Linux 3.21 AArch64 packages. Nothing is installed on the host.
from urllib.request import urlopen
import gzip, hashlib, io, tarfile
from pathlib import Path
base = "https://dl-cdn.alpinelinux.org/alpine/v3.21/main/aarch64/"
files = [
    ("linux-virt-6.12.120-r0.apk", "boot/vmlinuz-virt",
     "6765e153d29e3e4a9083fada92b3b84eeaaa772dfa4d06fdbf022ad897e86b6c"),
    ("busybox-static-1.37.0-r15.apk", "bin/busybox.static",
     "47e3f057ab7742f95245a61d9bd0908f67bcb5660777b9dbab03de1c8eb51b76"),
]
for package, name, digest in files:
    data = urlopen(base + package, timeout=90).read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(package)
    with tarfile.open(fileobj=io.BytesIO(gzip.decompress(data)),
                      mode="r:", ignore_zeros=True) as archive:
        item = archive.getmember(name)
        if not item.isfile():
            raise ValueError(name)
        Path(name.split("/")[-1]).write_bytes(archive.extractfile(item).read())
        print(name, item.size)
