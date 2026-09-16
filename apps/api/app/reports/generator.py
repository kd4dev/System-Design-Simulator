import io

from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas


class ReportGenerator:
    def generate(self, simulation_result: dict) -> bytes:
        buffer = io.BytesIO()
        c = canvas.Canvas(buffer, pagesize=letter)
        c.drawString(100, 750, "Simulation Report")
        c.drawString(100, 730, f"Total Snapshots: {simulation_result.get('summary_metrics', {}).get('total_snapshots', 0)}")
        
        y = 700
        c.drawString(100, y, "Bottlenecks:")
        y -= 20
        for b in simulation_result.get('bottlenecks', []):
            c.drawString(120, y, f"- {b.get('node_label')}: {b.get('reason')}")
            y -= 20
            
        c.save()
        return buffer.getvalue()
