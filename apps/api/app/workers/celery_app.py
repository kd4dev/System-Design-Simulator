from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "sysdesign",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.workers.simulation_task"]
)
celery_app.conf.task_default_queue = "celery"
