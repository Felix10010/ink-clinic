// An already queued animation frame may predate an async loading completion.
export function frameDelta(now,last){if(!Number.isFinite(now)||!Number.isFinite(last))return 0;return Math.max(0,Math.min(.04,(now-last)/1000));}
