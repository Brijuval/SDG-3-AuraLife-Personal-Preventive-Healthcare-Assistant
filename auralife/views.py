"""
AuraLife View Handlers.
Renders dashboard page, Zen Zone, First Aid guide, and exposes JSON APIs for metrics and journals.
"""

import json
from datetime import datetime, time
from django.shortcuts import render
from django.http import JsonResponse, HttpRequest, HttpResponse
from django.db.models import Avg, Sum
from django.views.decorators.csrf import csrf_exempt

from .models import MetricLog, JournalEntry
from .services.aura_score import calculate_aura_score
from .services.risk_assessment import assess_preventive_risk
from .services.insights_engine import generate_insights
from .services.analytics import get_weekly_analytics

def _get_today_metrics() -> dict:
    """Helper to fetch today's aggregated metrics."""
    today_start = datetime.combine(datetime.now().date(), time.min)
    today_end = datetime.combine(datetime.now().date(), time.max)
    
    # Query database for today's logs
    today_logs = MetricLog.objects.filter(timestamp__range=(today_start, today_end))
    
    # Calculate aggregates
    # Sleep: Average
    sleep = today_logs.filter(metric_type='sleep').aggregate(Avg('value'))['value__avg'] or 0.0
    # Water: Sum (cumulative hydration)
    water = today_logs.filter(metric_type='water').aggregate(Sum('value'))['value__sum'] or 0.0
    # Mood: Average
    mood = today_logs.filter(metric_type='mood').aggregate(Avg('value'))['value__avg'] or 0.0
    # Activity: Sum (cumulative physical movement)
    activity = today_logs.filter(metric_type='activity').aggregate(Sum('value'))['value__sum'] or 0.0
    
    return {
        "sleep": round(sleep, 1),
        "water": round(water, 0),
        "mood": round(mood, 1),
        "activity": round(activity, 0)
    }

def dashboard(request: HttpRequest) -> HttpResponse:
    """
    Renders the central preventive health dashboard.
    Retrieves current metrics, Aura Score, Risk Level, Weekly trends, and Insights.
    """
    # 1. Fetch today's aggregates
    today_vals = _get_today_metrics()
    
    # 2. If no data has been logged today, we pass a special flag or neutral values for initial score
    # to avoid showing 0 score on first start
    has_logs_today = MetricLog.objects.filter(
        timestamp__date=datetime.now().date()
    ).exists()
    
    if not has_logs_today:
        # Default starter values for demonstration before logging
        score = 80
        risk = {
            "level": "Low Risk",
            "color": "green",
            "reasons": ["AuraLife initialized. Start logging your day to get custom insights!"],
            "disclaimer": "This rating is a wellness indicator for habit tracking and progress optimization. It is not a medical diagnosis. If you are experiencing symptoms or health concerns, please consult a qualified healthcare professional."
        }
    else:
        score = calculate_aura_score(
            sleep=today_vals['sleep'] or 7.0,
            water=today_vals['water'] or 1500.0,
            mood=today_vals['mood'] or 7.0,
            activity=today_vals['activity'] or 20.0
        )
        risk = assess_preventive_risk(
            sleep=today_vals['sleep'],
            water=today_vals['water'],
            mood=today_vals['mood'],
            activity=today_vals['activity']
        )
        
    # 3. Fetch analytics and insights
    analytics = get_weekly_analytics()
    insights = generate_insights()
    
    # 4. Fetch latest journal entries
    journals = JournalEntry.objects.all().order_by('-timestamp')[:5]

    context = {
        "today_metrics": today_vals,
        "aura_score": score,
        "risk": risk,
        "analytics": analytics,
        "insights": insights,
        "journals": journals,
        "has_logs_today": has_logs_today
    }
    return render(request, 'auralife/dashboard.html', context)

def zen_zone(request: HttpRequest) -> HttpResponse:
    """Renders the Zen Zone page featuring guided breathing and Web Audio synthesizer."""
    return render(request, 'auralife/zen_zone.html')

def first_aid(request: HttpRequest) -> HttpResponse:
    """Renders the emergency first-aid wizard decision tree assistant."""
    return render(request, 'auralife/first_aid.html')

@csrf_exempt
def log_metric_api(request: HttpRequest) -> JsonResponse:
    """
    POST API to log a health metric dynamically.
    Payload (JSON): { 'metric_type': str, 'value': float }
    """
    if request.method != 'POST':
        return JsonResponse({"error": "Only POST requests allowed"}, status=405)
        
    try:
        data = json.loads(request.body)
        metric_type = data.get('metric_type')
        value = float(data.get('value', 0))
        
        # Validation
        valid_types = [t[0] for t in MetricLog.METRIC_CHOICES]
        if metric_type not in valid_types:
            return JsonResponse({"error": f"Invalid metric type '{metric_type}'"}, status=400)
            
        if metric_type == 'mood' and (value < 1 or value > 10):
            return JsonResponse({"error": "Mood must be between 1 and 10"}, status=400)
            
        # Log to database
        MetricLog.objects.create(metric_type=metric_type, value=value)
        
        # Re-calculate parameters
        today_vals = _get_today_metrics()
        score = calculate_aura_score(
            sleep=today_vals['sleep'] or 7.0,
            water=today_vals['water'] or 1500.0,
            mood=today_vals['mood'] or 7.0,
            activity=today_vals['activity'] or 20.0
        )
        risk = assess_preventive_risk(
            sleep=today_vals['sleep'],
            water=today_vals['water'],
            mood=today_vals['mood'],
            activity=today_vals['activity']
        )
        analytics = get_weekly_analytics()
        insights = generate_insights()
        
        return JsonResponse({
            "status": "success",
            "logged": {"type": metric_type, "value": value},
            "today_metrics": today_vals,
            "aura_score": score,
            "risk": risk,
            "analytics": analytics,
            "insights": insights
        })
    except (ValueError, json.JSONDecodeError) as e:
        return JsonResponse({"error": "Malformed JSON payload or invalid float value"}, status=400)

@csrf_exempt
def log_journal_api(request: HttpRequest) -> JsonResponse:
    """
    POST API to record a journal entry and trigger rule-based sentiment mapping.
    Payload (JSON): { 'content': str }
    """
    if request.method != 'POST':
        return JsonResponse({"error": "Only POST requests allowed"}, status=405)
        
    try:
        data = json.loads(request.body)
        content = data.get('content', '').strip()
        
        if not content:
            return JsonResponse({"error": "Journal content cannot be empty"}, status=400)
            
        # Basic rule-based sentiment scanning
        pos_words = {'happy', 'great', 'good', 'calm', 'joy', 'excited', 'peace', 'wonderful', 'blessed', 'productive', 'relaxed'}
        neg_words = {'sad', 'tired', 'stressed', 'bad', 'angry', 'pain', 'anxious', 'frustrated', 'exhausted', 'worry', 'depressed'}
        
        content_lower = content.lower()
        pos_count = sum(1 for w in pos_words if w in content_lower)
        neg_count = sum(1 for w in neg_words if w in content_lower)
        
        if pos_count > neg_count:
            sentiment = 'positive'
        elif neg_count > pos_count:
            sentiment = 'negative'
        else:
            sentiment = 'neutral'
            
        # Save journal
        entry = JournalEntry.objects.create(content=content, sentiment_label=sentiment)
        
        return JsonResponse({
            "status": "success",
            "journal": {
                "content": entry.content,
                "sentiment": entry.sentiment_label,
                "timestamp": entry.timestamp.strftime('%Y-%m-%d %H:%M')
            }
        })
    except json.JSONDecodeError:
        return JsonResponse({"error": "Malformed JSON payload"}, status=400)
