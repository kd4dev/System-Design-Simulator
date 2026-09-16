from app.simulation.queueing import mmc_metrics


def test_mmc_metrics():
    util, avg_q, avg_w = mmc_metrics(50, 100, 1)
    assert util == 0.5
