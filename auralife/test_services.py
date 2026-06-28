"""
Unit tests for AuraLife service layer.
Validates Aura Score calculations, Risk Assessor thresholds, and rule recommendations.
"""

from django.test import TestCase
from auralife.services.aura_score import calculate_aura_score
from auralife.services.risk_assessment import assess_preventive_risk
from auralife.services.insights_engine import generate_insights
from auralife.models import MetricLog

class ServicesTestCase(TestCase):
    """Verifies internal business logic for scores, risk assessments, and recommendation insights."""

    def test_calculate_aura_score_perfect(self) -> None:
        """Verifies overall score calculation returns 100 when targets are fully achieved."""
        score = calculate_aura_score(sleep=8.0, water=2500.0, mood=10.0, activity=60.0)
        self.assertEqual(score, 100)

    def test_calculate_aura_score_moderate(self) -> None:
        """Verifies overall score normalization when habits are below targets."""
        score = calculate_aura_score(sleep=4.0, water=1250.0, mood=5.0, activity=30.0)
        self.assertEqual(score, 50)

    def test_assess_preventive_risk_low(self) -> None:
        """Verifies Low Risk output for optimal metric states."""
        assessment = assess_preventive_risk(sleep=8.0, water=2500.0, mood=9.0, activity=45.0)
        self.assertEqual(assessment['level'], "Low Risk")
        self.assertEqual(assessment['color'], "green")
        self.assertIn("disclaimer", assessment)

    def test_assess_preventive_risk_high(self) -> None:
        """Verifies High Risk output for sleep deprivation and severe dehydration."""
        assessment = assess_preventive_risk(sleep=4.0, water=500.0, mood=3.0, activity=0.0)
        self.assertEqual(assessment['level'], "High Risk")
        self.assertEqual(assessment['color'], "red")
        self.assertTrue(len(assessment['reasons']) > 0)

    def test_generate_insights_starter_mode(self) -> None:
        """Verifies that starter guidelines are returned when database logs are sparse."""
        insights = generate_insights()
        self.assertEqual(len(insights), 3)
        self.assertEqual(insights[0]['category'], "general")
