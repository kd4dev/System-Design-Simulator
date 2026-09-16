import asyncio

import redis

from sqlalchemy.pool import NullPool
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.core.config import get_settings
from app.models.simulation import SimulationStatus
from app.models.simulation_result import SimulationResult as SimulationResultModel
from app.repositories.simulation import SimulationRepository
from app.simulation.engine import SimulationEngine
from app.workers.celery_app import celery_app


async def _run_sim(sim_id: str):
    settings = get_settings()
    redis_client = redis.Redis.from_url(settings.REDIS_URL)
    task_engine = create_async_engine(settings.DATABASE_URL, poolclass=NullPool)
    task_session = async_sessionmaker(task_engine, class_=AsyncSession, expire_on_commit=False)

    try:
        async with task_session() as db:
            repo = SimulationRepository(db)
            sim = await repo.get_by_id(sim_id)
            if not sim:
                return

            try:
                await repo.update_status(sim, SimulationStatus.running)

                architecture = sim.architecture_snapshot
                # Merge simulation config into architecture settings
                if sim.config:
                    if 'settings' not in architecture:
                        architecture['settings'] = {}
                    arch_settings = architecture.get('settings', {})
                    if 'trafficPattern' not in arch_settings:
                        arch_settings['trafficPattern'] = {
                            'type': sim.config.get('trafficType', 'constant'),
                            'rate': sim.config.get('rate', 1000),
                        }
                    arch_settings['duration'] = sim.config.get('duration', 60)
                    arch_settings['seed'] = sim.config.get('seed', 42)
                    architecture['settings'] = arch_settings

                engine = SimulationEngine(
                    architecture,
                    redis_client=redis_client,
                    simulation_id=str(sim.id)
                )
                result_data = engine.run()

                sim_res = SimulationResultModel(
                    simulation_id=sim.id,
                    summary_metrics=result_data['summary_metrics'],
                    time_series=result_data['time_series'],
                    node_metrics=result_data['node_metrics'],
                    bottlenecks=result_data['bottlenecks'],
                )
                await repo.save_results(sim_res)
                await repo.update_status(sim, SimulationStatus.completed)

            except Exception:
                await repo.update_status(sim, SimulationStatus.failed)
                raise
    finally:
        redis_client.close()
        await task_engine.dispose()


@celery_app.task(bind=True, max_retries=1)
def run_simulation_task(self, sim_id: str):
    try:
        asyncio.run(_run_sim(sim_id))
    except Exception as exc:
        raise self.retry(exc=exc, countdown=5)
