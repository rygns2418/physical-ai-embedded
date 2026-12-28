set -eu
dtc -@ -I dts -O dtb -o board.dtb board.dts
dtc -@ -I dts -O dtb -o change.dtbo change.dts
fdtoverlay -i board.dtb -o final.dtb change.dtbo
for f in board.dtb final.dtb; do
    fdtget "$f" /counter@1000 status
    fdtget -tx "$f" /counter@1000 reg
done
