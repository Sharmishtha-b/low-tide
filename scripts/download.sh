#!/usr/bin/env bash
# Fetches the raw public data into data/raw (not kept in the repo). Safe to run again: finished files are skipped.
cd "$(dirname "$0")/../data/raw" || exit 1
get() { [ -s "$1" ] && return; curl -sSfL --retry 4 --retry-delay 3 -o "$1.part" "$2" && mv "$1.part" "$1" || echo "FAILED $1"; }
NOAA=https://www.star.nesdis.noaa.gov/pub/socd/mecb/crw/data/5km/v3.1_op/nc/v1.0/annual
JRC=https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata
get algae/haedat.zip "https://ipt.iobis.org/hab/archive.do?r=haedat"
for y in $(seq 1986 2025); do get heat/dhw-$y.nc $NOAA/ct5km_dhw-max_v3.1_$y.nc; done
# 1 km population tiles around the Florida Keys, the Gulf of Aqaba, Manila Bay, Cairns, the Galápagos, Louisiana and the Sundarbans
for y in $(seq 1985 5 2025); do for t in R6_C11 R7_C11 R6_C22 R8_C30 R11_C33 R12_C33 R9_C9 R9_C10 R10_C9 R10_C10 R6_C10 R7_C27; do n=GHS_POP_E${y}_GLOBE_R2023A_54009_1000; get people/$y-$t.zip $JRC/GHSL/GHS_POP_GLOBE_R2023A/$n/V1-0/tiles/${n}_V1_0_$t.zip; done; done
get shore/shoreline.nc $JRC/LISCOAST/globalShorelineChange/LATEST/globalCoastalMorphodynamicsDb.nc
# Poly Haven root scan (CC0), for the bark on the mangrove roots
for m in root_cluster_01; do mkdir -p $m/textures; curl -sSfL https://api.polyhaven.com/files/$m | python -c "
import json,sys
g=json.load(sys.stdin)['gltf']['2k']['gltf']; print('$m.gltf', g['url'])
for k,v in g['include'].items(): print(k, v['url'])" | tr -d '\r' | while read -r f u; do get $m/$f $u; done; done
echo done; du -sh .
