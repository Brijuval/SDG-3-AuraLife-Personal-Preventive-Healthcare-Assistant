"""
AuraLife Analytics Service.
Compiles weekly health metrics, averages, and plots coordinates for custom SVG dashboard widgets.
"""

from datetime import datetime, timedelta
from typing import Dict, List, Any
from django.db.models import Avg
from ..models import MetricLog

def get_weekly_analytics() -> Dict[str, Any]:
    """
    Retrieves logged data from the past 7 days, processes averages, and generates coordinates 
    for responsive SVG-based charts.

    Returns:
        Dict[str, Any]: Analytics report containing weekly logs, averages, and SVG line/bar dimensions.
    """
    # 1. Determine the past 7 days (including today)
    today = datetime.now().date()
    days = [today - timedelta(days=i) for i in range(6, -1, -1)]
    day_labels = [day.strftime('%a') for day in days]  # e.g., ['Mon', 'Tue', ...]

    # Fetch logs for the past 7 days
    start_date = datetime.combine(days[0], datetime.min.time())
    logs = MetricLog.objects.filter(timestamp__gte=start_date)

    # Group values by day and metric type
    data_by_day = {day: {t: [] for t, _ in MetricLog.METRIC_CHOICES} for day in days}
    for log in logs:
        log_date = log.timestamp.date()
        if log_date in data_by_day:
            data_by_day[log_date][log.metric_type].append(log.value)

    # Compute daily averages
    weekly_trends = {t: [] for t, _ in MetricLog.METRIC_CHOICES}
    for day in days:
        day_metrics = data_by_day[day]
        for mt in weekly_trends.keys():
            vals = day_metrics[mt]
            avg_val = sum(vals) / len(vals) if vals else 0.0
            weekly_trends[mt].append(round(avg_val, 1))

    # Calculate overall weekly averages (excluding zero/unlogged days from the average to be accurate)
    averages = {}
    for mt in weekly_trends.keys():
        non_zero_vals = [v for v in weekly_trends[mt] if v > 0]
        averages[mt] = round(sum(non_zero_vals) / len(non_zero_vals), 1) if non_zero_vals else 0.0

    # 2. Build SVG Plot Coordinates
    # Line chart coordinates for Mood (values 1 to 10)
    # Viewport size: width = 600, height = 200
    # X spacing = 600 / 6 = 100 per day.
    # Y scale = 200 - (mood_value * 18)  --> mood 10 is near Y=20, mood 0 near Y=200
    mood_points = []
    for idx, val in enumerate(weekly_trends['mood']):
        x = idx * 100
        # If val is 0, render it at Y=180 (base mood level) or baseline
        mood_val = val if val > 0 else 5.0  # default middle if unlogged
        y = int(200 - (mood_val * 18))
        mood_points.append(f"{x},{y}")
    mood_svg_path = "M " + " L ".join(mood_points) if mood_points else ""

    # Bar chart coordinates for Water (ml, target 2500)
    # Viewport size: width = 600, height = 150
    # X spacing: 7 bars. Bar width = 40. Gap = 45. X offset = 30 + i*80
    # Y scale: height = 150. Max value = 3000 ml. Bar height = (val / 3000) * 130
    water_svg_bars = []
    for idx, val in enumerate(weekly_trends['water']):
        x = 35 + idx * 80
        bar_height = int((min(3000.0, val) / 3000.0) * 120)
        # Prevent height 0 causing rendering issues
        bar_height = max(5, bar_height)
        y = 150 - bar_height
        water_svg_bars.append({
            "x": x,
            "y": y,
            "height": bar_height,
            "value": val,
            "label": day_labels[idx]
        })

    # Sleep SVG coordinates (hours, target 8. Max = 12)
    # Viewport size: width = 600, height = 150
    sleep_svg_bars = []
    for idx, val in enumerate(weekly_trends['sleep']):
        x = 35 + idx * 80
        bar_height = int((min(12.0, val) / 12.0) * 120)
        bar_height = max(5, bar_height)
        y = 150 - bar_height
        sleep_svg_bars.append({
            "x": x,
            "y": y,
            "height": bar_height,
            "value": val,
            "label": day_labels[idx]
        })

    # Activity SVG coordinates (minutes, target 60. Max = 120)
    # Viewport size: width = 600, height = 150
    activity_svg_bars = []
    for idx, val in enumerate(weekly_trends['activity']):
        x = 35 + idx * 80
        bar_height = int((min(120.0, val) / 120.0) * 120)
        bar_height = max(5, bar_height)
        y = 150 - bar_height
        activity_svg_bars.append({
            "x": x,
            "y": y,
            "height": bar_height,
            "value": val,
            "label": day_labels[idx]
        })

    return {
        "labels": day_labels,
        "trends": weekly_trends,
        "averages": averages,
        "mood_svg_path": mood_svg_path,
        "mood_points": [{"x": i * 100, "y": int(200 - ((weekly_trends['mood'][i] or 5.0) * 18)), "val": weekly_trends['mood'][i]} for i in range(7)],
        "water_bars": water_svg_bars,
        "sleep_bars": sleep_svg_bars,
        "activity_bars": activity_svg_bars
    }
