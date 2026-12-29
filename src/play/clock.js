// The time step of one picture. A picture always stays on screen for a whole number of screen ticks, while the times the
// browser hands out jitter; so find the length of a tick, move by whole ticks, and pay the small difference back unseen.
export function clock() {
  const last = new Float64Array(15), s = new Float64Array(15); let P = 1 / 60, debt = 0, odd = 0, i = 0;
  return raw => {
    raw = Math.min(.05, raw); last[i = (i + 1) % 15] = raw; const n = Math.max(1, Math.round(raw / P)), e = raw - n * P;
    if (odd < 14 && n < 5 && Math.abs(e) < P * .3) { odd = Math.max(0, odd - 1); P += (e / n) * (Math.abs(e) < P * .12 ? .03 : .008); }
    else if ((odd += 2) > 14) { s.set(last); s.sort(); P = Math.max(1 / 360, s[7]); odd = 0; debt = 0; return raw; } // another screen, or a battery saver
    else return raw;
    const dt = n * P; debt += raw - dt; if (Math.abs(debt) > P * .9) { odd = 14; debt = 0; } /* the tick is wrong: measure again */ const pay = Math.max(-dt * .03, Math.min(dt * .03, debt * .08)); debt -= pay; return dt + pay;
  };
}
