# the Rebuilt mix and its stems, replayed from this round's Rebuilt log (audio only): bash stems.sh <tag>
# bed: the bed bus alone (+ the shared synth wind it replaces under 19.5 m/s); events: everything but the bed and that wind;
# foot: her heel calls alone with the stop's hush (the carve, skid and plant silenced)
cd "$(dirname "$0")"; T=${1:-r}
NOWIND='["rb = rbOn() ? 1 - clamp01((hs - 13.5) / 6) * (1 - old) : 1;","rb = 0;"]'
EVT="[\"const RB_STEM = '';\",\"const RB_STEM = 'events';\"]"
VS=rebuilt REPLAY=_reb node capture.mjs rush _${T} > _${T}.log 2>&1
VS=rebuilt REPLAY=_reb SOLO='^(wind|rushHum|rushBreak|rushGear|rushTear|rushStop)$' PATCH="[[\"const RB_STEM = '';\",\"const RB_STEM = 'bed';\"]]" node capture.mjs rush _${T}bed > _${T}bed.log 2>&1
VS=rebuilt REPLAY=_reb PATCH="[$EVT,$NOWIND]" node capture.mjs rush _${T}evt > _${T}evt.log 2>&1
VS=rebuilt REPLAY=_reb SOLO='^(stepHeelSprint|stepHeelRun|stepHeel|wind|rushStop)$' PATCH="[$EVT,$NOWIND,[\"carve: 1.2, shear: 0.04, skid: 2.5,\",\"carve: 0, shear: 0, skid: 0,\"],[\"ref: () => 0.05, rb: true },\",\"ref: () => 0, rb: true },\"]]" node capture.mjs rush _${T}foot > _${T}foot.log 2>&1
VS=rebuilt REPLAY=_reb SOLO='^(wind|rushStop)$' PATCH="[$EVT,$NOWIND,[\"ref: () => 0.05, rb: true },\",\"ref: () => 0, rb: true },\"]]" node capture.mjs rush _${T}mot > _${T}mot.log 2>&1
VS=rebuilt REPLAY=_reb SOLO='^rushPass$' PATCH="[$EVT,$NOWIND]" node capture.mjs rush _${T}pass > _${T}pass.log 2>&1
grep -h "Errors\|Error:" _${T}.log _${T}bed.log _${T}evt.log _${T}foot.log _${T}mot.log _${T}pass.log | cut -c1-200
python meas.py _${T} _${T}bed _${T}evt _${T}foot
