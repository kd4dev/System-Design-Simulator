from app.simulation.queueing import littles_law, mm1_metrics


def test_mm1():
    util, avg_q, avg_w = mm1_metrics(50, 100)
    assert util == 0.5
    assert avg_q == 0.5
    
def test_littles_law():
    res = littles_law(10, 2)
    assert res == 20
