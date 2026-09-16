from app.schemas.architecture import TrafficPattern


def get_traffic_rate(pattern: TrafficPattern, t: float, duration: float) -> float:
    ptype = pattern.type
    if ptype == "constant":
        return pattern.rate or 100.0
    elif ptype == "ramp":
        start = pattern.start_rate or 10.0
        end = pattern.end_rate or 1000.0
        progress = min(1.0, max(0.0, t / duration))
        return start + progress * (end - start)
    elif ptype == "burst":
        base = pattern.base_rate or 50.0
        burst = pattern.burst_rate or 500.0
        burst_dur = pattern.burst_duration or 10.0
        burst_int = pattern.burst_interval or 30.0
        cycle_time = t % burst_int
        if cycle_time < burst_dur:
            return burst
        return base
    elif ptype == "spike":
        base = pattern.base_rate or 50.0
        spike = pattern.spike_rate or 1000.0
        spike_at = pattern.spike_at or duration / 2
        # simple triangle spike over 5 seconds
        if abs(t - spike_at) < 2.5:
            return spike
        return base
    elif ptype == "custom":
        if not pattern.segments:
            return 0.0
        for seg in pattern.segments:
            if seg.startTime <= t <= seg.endTime:
                return seg.rate
        return 0.0
    return 100.0
