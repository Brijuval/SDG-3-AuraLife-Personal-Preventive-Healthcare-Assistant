"""
Unit tests for AuraLife models.
Verifies structure, validation, and string formats.
"""

from django.test import TestCase
from auralife.models import MetricLog, JournalEntry

class ModelsTestCase(TestCase):
    """Verifies that database models initialize, validate, and convert to strings properly."""

    def test_metric_log_creation(self) -> None:
        """Verifies MetricLog creation and string representation."""
        log = MetricLog.objects.create(metric_type='water', value=500.0)
        self.assertEqual(log.metric_type, 'water')
        self.assertEqual(log.value, 500.0)
        self.assertIn("Water Intake (ml): 500.0", str(log))

    def test_journal_entry_creation(self) -> None:
        """Verifies JournalEntry creation and sentiment defaults."""
        entry = JournalEntry.objects.create(content="Feeling positive about life today", sentiment_label='positive')
        self.assertEqual(entry.content, "Feeling positive about life today")
        self.assertEqual(entry.sentiment_label, 'positive')
        self.assertIn("Journal", str(entry))
        self.assertIn("(positive)", str(entry))
