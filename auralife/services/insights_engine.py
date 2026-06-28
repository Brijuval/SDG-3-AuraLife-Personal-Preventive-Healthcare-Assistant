"""
Smart Wellness Insights Engine.
Analyzes user logs over time to identify correlations and generate rule-based health recommendations.
"""

from collections import defaultdict
from datetime import datetime, timedelta
from typing import List, Dict, Any
from django.db.models import QuerySet
from ..models import MetricLog

def generate_insights() -> List[Dict[str, Any]]:
    """
    Scans the last 14 days of MetricLog data to identify habit correlations and formulate recommendations.
    
    Returns:
        List[Dict[str, Any]]: A list of insights. Each insight is a dict with keys:
            - 'title': Headline summary of the insight
            - 'description': Detailed analysis of the correlation
            - 'category': 'sleep', 'water', 'mood', 'activity', or 'general'
            - 'impact': 'positive' (good trend) or 'advisory' (needs improvement)
    """
    insights = []
    
    # 1. Fetch metrics from the database (past 14 days)
    cutoff_date = datetime.now() - timedelta(days=14)
    logs = MetricLog.objects.filter(timestamp__gte=cutoff_date).order_code = None
    # Wait, Django models don't have order_code, use order_by
    logs = MetricLog.objects.filter(timestamp__gte=cutoff_date).order_by('timestamp')

    # If we have very little data (less than 4 logs), provide intelligent starter insights
    if logs.count() < 4:
        return [
            {
                "title": "Welcome to AuraLife Insights",
                "description": "Once you log habits for a few days, this engine will automatically cross-reference sleep, hydration, and exercise to find your personal energy and mood triggers.",
                "category": "general",
                "impact": "positive"
            },
            {
                "title": "Hydration and Focus Connection",
                "description": "Studies show that mild dehydration (under 1.5L) can drop reported cognitive focus and mood by 15%. Log your water intake to trace this trend.",
                "category": "water",
                "impact": "advisory"
            },
            {
                "title": "Zen Relaxation Recommendation",
                "description": "When mood ratings fall below 6, taking a 5-minute breathing cycle in the Zen Zone is shown to help stabilize heart rate variability.",
                "category": "mood",
                "impact": "advisory"
            }
        ]

    # 2. Group logs by date and metric_type
    # Format: day_map[date_str][metric_type] = value
    day_map = defaultdict(dict)
    for log in logs:
        date_str = log.timestamp.strftime('%Y-%m-%d')
        day_map[date_str][log.metric_type] = log.value

    # Extract lists of values for correlations
    sleep_mood_pairs = []
    water_mood_pairs = []
    activity_sleep_pairs = []
    
    for date_str, metrics in day_map.items():
        if 'sleep' in metrics and 'mood' in metrics:
            sleep_mood_pairs.append((metrics['sleep'], metrics['mood']))
        if 'water' in metrics and 'mood' in metrics:
            water_mood_pairs.append((metrics['water'], metrics['mood']))
        if 'activity' in metrics and 'sleep' in metrics:
            activity_sleep_pairs.append((metrics['activity'], metrics['sleep']))

    # 3. Analyze Sleep & Mood correlation
    if len(sleep_mood_pairs) >= 2:
        low_sleep_moods = [mood for sleep, mood in sleep_mood_pairs if sleep < 6.5]
        high_sleep_moods = [mood for sleep, mood in sleep_mood_pairs if sleep >= 6.5]
        
        if low_sleep_moods and high_sleep_moods:
            avg_low = sum(low_sleep_moods) / len(low_sleep_moods)
            avg_high = sum(high_sleep_moods) / len(high_sleep_moods)
            diff = avg_high - avg_low
            if diff > 0.5:
                insights.append({
                    "title": "Sleep Boosts Your Mood",
                    "description": f"On average, your mood rating is {diff:.1f} points higher on days you sleep 6.5 hours or more. Prioritize early sleep tonight.",
                    "category": "sleep",
                    "impact": "positive"
                })
            elif diff < -0.5:
                insights.append({
                    "title": "Oversleeping Advisory",
                    "description": f"Interestingly, your mood scores are slightly lower on long-sleep days. Sticking to a consistent 7.5-hour sleep cycle is recommended.",
                    "category": "sleep",
                    "impact": "advisory"
                })

    # 4. Analyze Hydration & Mood correlation
    if len(water_mood_pairs) >= 2:
        low_water_moods = [mood for water, mood in water_mood_pairs if water < 1800]
        high_water_moods = [mood for water, mood in water_mood_pairs if water >= 1800]
        
        if low_water_moods and high_water_moods:
            avg_low = sum(low_water_moods) / len(low_water_moods)
            avg_high = sum(high_water_moods) / len(high_water_moods)
            diff = avg_high - avg_low
            if diff > 0.5:
                insights.append({
                    "title": "Hydration Improves Mood",
                    "description": f"Your recorded mood averages {diff:.1f} points higher when meeting your 1.8L hydration targets. Keep water close at hand!",
                    "category": "water",
                    "impact": "positive"
                })

    # 5. Analyze Activity & Sleep correlation
    if len(activity_sleep_pairs) >= 2:
        active_sleep = [sleep for act, sleep in activity_sleep_pairs if act >= 30]
        inactive_sleep = [sleep for act, sleep in activity_sleep_pairs if act < 30]
        
        if active_sleep and inactive_sleep:
            avg_active = sum(active_sleep) / len(active_sleep)
            avg_inactive = sum(inactive_sleep) / len(inactive_sleep)
            diff = avg_active - avg_inactive
            if diff > 0.5:
                insights.append({
                    "title": "Exercise Enhances Rest",
                    "description": f"You sleep about {diff:.1f} hours longer on days you engage in 30+ minutes of physical activity.",
                    "category": "activity",
                    "impact": "positive"
                })

    # 6. Fallback standard rule-based recommendations if no correlations triggered yet
    if not insights:
        # Check current day's logs for direct feedback
        today_str = datetime.now().strftime('%Y-%m-%d')
        today_metrics = day_map.get(today_str, {})
        
        if today_metrics.get('water', 2000) < 1500:
            insights.append({
                "title": "Hydration Target Advisory",
                "description": "Your water intake is low today. Drinking 250ml right now can boost mental alertness and prevent fatigue.",
                "category": "water",
                "impact": "advisory"
            })
        if today_metrics.get('sleep', 8) < 6:
            insights.append({
                "title": "Sleep Deficit Warning",
                "description": "Short sleep logged today. Avoid heavy caffeine late in the day and try a relaxing breathing flow in our Zen Zone.",
                "category": "sleep",
                "impact": "advisory"
            })
        if today_metrics.get('activity', 30) < 15:
            insights.append({
                "title": "Sedentary State",
                "description": "Little physical activity recorded today. A quick 10-minute stretch or walk will boost blood circulation and release endorphins.",
                "category": "activity",
                "impact": "advisory"
            })
            
        # Add general tip
        insights.append({
            "title": "Consistency is Key",
            "description": "Keep logging your metrics. The insights engine requires several days of overlapping data to chart correlation maps.",
            "category": "general",
            "impact": "positive"
        })

    return insights
