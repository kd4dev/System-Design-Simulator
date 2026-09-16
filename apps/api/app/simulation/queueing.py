import math


def mm1_metrics(arrival_rate: float, service_rate: float):
    if service_rate <= 0:
        return 1.0, float('inf'), float('inf')
    utilization = arrival_rate / service_rate
    if utilization >= 1:
        return 1.0, float('inf'), float('inf')
    avg_queue = (utilization ** 2) / (1 - utilization)
    avg_wait = avg_queue / arrival_rate if arrival_rate > 0 else 0
    return utilization, avg_queue, avg_wait

def erlang_c(servers: int, traffic_intensity: float) -> float:
    if traffic_intensity >= servers:
        return 1.0
    u = traffic_intensity / servers
    
    sum_terms = 0.0
    for k in range(servers):
        sum_terms += (traffic_intensity ** k) / math.factorial(k)
        
    p0_inv = sum_terms + ((traffic_intensity ** servers) / (math.factorial(servers) * (1 - u)))
    p0 = 1.0 / p0_inv
    
    prob_wait = ((traffic_intensity ** servers) * p0) / (math.factorial(servers) * (1 - u))
    return min(1.0, max(0.0, prob_wait))

def mmc_metrics(arrival_rate: float, service_rate: float, servers: int):
    if service_rate <= 0 or servers <= 0:
        return 1.0, float('inf'), float('inf')
        
    traffic_intensity = arrival_rate / service_rate
    utilization = traffic_intensity / servers
    
    if utilization >= 1:
        return 1.0, float('inf'), float('inf')
        
    prob_wait = erlang_c(servers, traffic_intensity)
    avg_queue = prob_wait * (utilization / (1 - utilization))
    avg_wait = avg_queue / arrival_rate if arrival_rate > 0 else 0
    
    return utilization, avg_queue, avg_wait

def littles_law(arrival_rate: float, avg_time: float) -> float:
    return arrival_rate * avg_time
