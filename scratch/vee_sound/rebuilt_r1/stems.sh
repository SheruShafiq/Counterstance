# the Rebuilt mix and its two stems, replayed from the Rebuilt run's log (audio only): bash stems.sh <tag>
cd "$(dirname "$0")"; T=${1:-r}
VS=rebuilt REPLAY=_reb node capture.mjs rush _${T} > _${T}.log 2>&1
VS=rebuilt REPLAY=_reb SOLO='^(wind|rushHum|rushBreak|rushGear|rushTear)$' PATCH="[[\"const RB_STEM = '';\",\"const RB_STEM = 'bed';\"]]" node capture.mjs rush _${T}bed > _${T}bed.log 2>&1
VS=rebuilt REPLAY=_reb SOLO='^(?!wind$)' PATCH="[[\"const RB_STEM = '';\",\"const RB_STEM = 'events';\"]]" node capture.mjs rush _${T}evt > _${T}evt.log 2>&1
grep -h "Errors" _${T}.log _${T}bed.log _${T}evt.log
python meas.py _${T} _${T}bed _${T}evt
