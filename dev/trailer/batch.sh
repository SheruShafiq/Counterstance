# Dev-only: record shots one after another (never in parallel), at the lowest CPU priority, a line of result each: bash batch.sh log shot1 ...
# capture.mjs holds a lock (one recording at a time), closes its browser on any exit, and stops itself after MAXMIN minutes (20)
cd "$(dirname "$0")"; source env.sh; LOG=$1; shift
for s in "$@"; do nice -n 19 node capture.mjs shots/$s.js > $S/$s.log 2>&1; grep -E "^$s " $S/$s.log | cut -c1-400 >> $LOG || echo "$s FAILED $(tail -c 300 $S/$s.log)" >> $LOG; done; echo DONE >> $LOG
