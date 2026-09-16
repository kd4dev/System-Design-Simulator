import asyncio
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["websocket"])

@router.websocket("/ws/simulation/{simulation_id}")
async def websocket_endpoint(websocket: WebSocket, simulation_id: str):
    await websocket.accept()
    try:
        # Mocking progress streaming
        for i in range(10):
            await asyncio.sleep(1)
            await websocket.send_text(json.dumps({"progress": (i+1)*10, "status": "running"}))
        await websocket.send_text(json.dumps({"progress": 100, "status": "completed"}))
    except WebSocketDisconnect:
        print(f"Client disconnected from simulation {simulation_id}")
