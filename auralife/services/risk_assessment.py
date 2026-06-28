"""
Preventive Risk Level Assessment Service.
Computes a wellness risk indicator (Low, Moderate, High) based on health metrics.
Includes detailed justifications and strict medical disclaimers.
"""

def assess_preventive_risk(
    sleep: float,
    water: float,
    mood: float,
    activity: float
) -> dict:
    """
    Assesses preventive wellness risk levels based on daily metrics.
    
    Parameters:
    - sleep (float): Sleep logged in hours.
    - water (float): Hydration logged in ml.
    - mood (float): Mood logged (1-10).
    - activity (float): Activity logged in minutes.

    Returns:
    - dict: A dictionary containing:
        - 'level': 'Low Risk', 'Moderate Risk', 'High Risk'
        - 'color': 'green', 'yellow', 'red'
        - 'reasons': List of strings explaining why this level was assigned
        - 'disclaimer': General wellness assessment disclaimer
    """
    reasons = []
    deficiencies = 0
    severe_deficiencies = 0

    # Sleep check
    if sleep < 5.0:
        reasons.append("Critical sleep deprivation (less than 5 hours logged).")
        severe_deficiencies += 1
    elif sleep < 6.5:
        reasons.append("Mild sleep debt (less than 6.5 hours logged).")
        deficiencies += 1

    # Hydration check
    if water < 1000.0:
        reasons.append("Dehydration indicator (less than 1000 ml water logged).")
        severe_deficiencies += 1
    elif water < 1800.0:
        reasons.append("Sub-optimal hydration (less than 1800 ml water logged).")
        deficiencies += 1

    # Mood check
    if mood < 4.0:
        reasons.append("Significantly low emotional wellness rating (mood under 4).")
        severe_deficiencies += 1
    elif mood < 6.0:
        reasons.append("Mild stress or low mood logged (mood under 6).")
        deficiencies += 1

    # Activity check
    if activity < 10.0:
        reasons.append("Minimal physical activity (less than 10 minutes logged).")
        severe_deficiencies += 1
    elif activity < 30.0:
        reasons.append("Low physical activity (less than 30 minutes logged).")
        deficiencies += 1

    # Determine risk level
    if severe_deficiencies >= 1 or deficiencies >= 3:
        level = "High Risk"
        color = "red"
        if not reasons:
            reasons.append("Multiple metrics are below recommended thresholds.")
    elif deficiencies >= 1 or severe_deficiencies == 0 and (sleep < 7.0 or water < 2000.0 or mood < 7.0 or activity < 40.0):
        level = "Moderate Risk"
        color = "yellow"
        if not reasons:
            reasons.append("Some habits are slightly below optimal wellness goals.")
    else:
        level = "Low Risk"
        color = "green"
        reasons.append("All primary habits meet recommended wellness thresholds.")

    return {
        "level": level,
        "color": color,
        "reasons": reasons,
        "disclaimer": "This rating is a wellness indicator for habit tracking and progress optimization. It is not a medical diagnosis. If you are experiencing symptoms or health concerns, please consult a qualified healthcare professional."
    }
