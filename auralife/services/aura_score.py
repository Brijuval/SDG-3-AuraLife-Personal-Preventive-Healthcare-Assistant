"""
Aura Health Score Service.
Calculates an overall daily wellness score (0-100) based on weighted health indicators:
- Sleep duration (30% weight, target: 8 hours)
- Water intake (25% weight, target: 2500 ml)
- Mood rating (25% weight, target: 10/10)
- Physical activity (20% weight, target: 60 minutes)
"""

def calculate_aura_score(
    sleep: float = 7.0,
    water: float = 1500.0,
    mood: float = 7.0,
    activity: float = 20.0
) -> int:
    """
    Computes a weighted daily wellness score between 0 and 100.
    
    Parameters:
    - sleep (float): Hours of sleep logged today (target: 8.0).
    - water (float): Water intake in milliliters (target: 2500.0).
    - mood (float): Emotional self-rating from 1 to 10 (target: 10.0).
    - activity (float): Physical activity in minutes (target: 60.0).

    Returns:
    - int: Calculated wellness score between 0 and 100.
    """
    # 1. Define targets
    SLEEP_TARGET = 8.0
    WATER_TARGET = 2500.0
    MOOD_TARGET = 10.0
    ACTIVITY_TARGET = 60.0

    # 2. Normalize components (cap at 100.0)
    sleep_score = min(100.0, (max(0.0, sleep) / SLEEP_TARGET) * 100.0)
    water_score = min(100.0, (max(0.0, water) / WATER_TARGET) * 100.0)
    mood_score = min(100.0, (max(1.0, min(10.0, mood)) / MOOD_TARGET) * 100.0)
    activity_score = min(100.0, (max(0.0, activity) / ACTIVITY_TARGET) * 100.0)

    # 3. Apply weights
    # Sleep: 30%, Water: 25%, Mood: 25%, Activity: 20%
    weighted_score = (
        (sleep_score * 0.30) +
        (water_score * 0.25) +
        (mood_score * 0.25) +
        (activity_score * 0.20)
    )

    return int(round(weighted_score))
