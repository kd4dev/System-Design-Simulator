def mm1_metrics(arrival_rate: float, service_rate: float) -> tuple[float, float, float]:
    if service_rate <= 0:
        return 1.0, float("inf"), float("inf")
    utilization = arrival_rate / service_rate
    if utilization >= 1:
        return 1.0, float("inf"), float("inf")
    avg_queue = (utilization**2) / (1 - utilization)
    avg_wait = avg_queue / arrival_rate if arrival_rate > 0 else 0.0
    return utilization, avg_queue, avg_wait


def erlang_c(servers: int, traffic_intensity: float) -> float:
    """Compute Erlang-C waiting probability without factorial overflow.

    Uses the iterative Erlang-B recurrence B(k, A) = (A * B(k-1, A)) / (k + A * B(k-1, A))
    and transforms to Erlang-C: C(c, A) = c * B(c, A) / (c - A * (1 - B(c, A))).
    """
    if servers <= 0 or traffic_intensity >= servers:
        return 1.0
    if traffic_intensity <= 0:
        return 0.0

    erlang_b = 1.0
    for k in range(1, servers + 1):
        numerator = traffic_intensity * erlang_b
        erlang_b = numerator / (k + numerator)

    denom = servers - traffic_intensity * (1.0 - erlang_b)
    if denom <= 0:
        return 1.0
    prob_wait = (servers * erlang_b) / denom
    return min(1.0, max(0.0, prob_wait))


def mmc_metrics(arrival_rate: float, service_rate: float, servers: int) -> tuple[float, float, float]:
    if service_rate <= 0 or servers <= 0:
        return 1.0, float("inf"), float("inf")

    traffic_intensity = arrival_rate / service_rate
    utilization = traffic_intensity / servers

    if utilization >= 1:
        return 1.0, float("inf"), float("inf")

    prob_wait = erlang_c(servers, traffic_intensity)
    avg_queue = prob_wait * (utilization / (1 - utilization))
    avg_wait = avg_queue / arrival_rate if arrival_rate > 0 else 0.0

    return utilization, avg_queue, avg_wait


def littles_law(arrival_rate: float, avg_time: float) -> float:
    return arrival_rate * avg_time
