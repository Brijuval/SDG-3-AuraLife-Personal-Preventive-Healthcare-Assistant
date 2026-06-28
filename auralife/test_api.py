"""
Unit tests for views and AJAX endpoints.
Verifies response codes, JSON payloads, and validation constraints.
"""

import json
from django.test import TestCase, Client
from django.urls import reverse
from auralife.models import MetricLog, JournalEntry

class ApiTestCase(TestCase):
    """Verifies that the web views load successfully and API endpoints parse logs and analyze journals."""

    def setUp(self) -> None:
        self.client = Client()

    def test_pages_render_status(self) -> None:
        """Verifies that pages load with 200 OK status codes."""
        res = self.client.get(reverse('auralife:dashboard'))
        self.assertEqual(res.status_code, 200)

        res = self.client.get(reverse('auralife:zen_zone'))
        self.assertEqual(res.status_code, 200)

        res = self.client.get(reverse('auralife:first_aid'))
        self.assertEqual(res.status_code, 200)

    def test_log_metric_api_success(self) -> None:
        """Verifies that posting valid metrics to log endpoint succeeds and returns calculated updates."""
        payload = {
            "metric_type": "water",
            "value": 250.0
        }
        res = self.client.post(
            reverse('auralife:log_metric_api'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['status'], 'success')
        self.assertEqual(data['logged']['type'], 'water')
        self.assertEqual(data['logged']['value'], 250.0)
        self.assertTrue('aura_score' in data)
        self.assertTrue('risk' in data)

    def test_log_metric_api_validation(self) -> None:
        """Verifies that the metric API handles invalid metric types or boundary issues."""
        payload = {"metric_type": "calories", "value": 2000.0}
        res = self.client.post(
            reverse('auralife:log_metric_api'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 400)
        
        payload = {"metric_type": "mood", "value": 15.0}
        res = self.client.post(
            reverse('auralife:log_metric_api'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 400)

    def test_log_journal_api_sentiment(self) -> None:
        """Verifies that positive/negative words map to correct sentiment labels in journals."""
        payload = {"content": "I had a very great and productive day, feeling calm and happy!"}
        res = self.client.post(
            reverse('auralife:log_journal_api'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['status'], 'success')
        self.assertEqual(data['journal']['sentiment'], 'positive')

        payload = {"content": "I am feeling so tired, stressed, and sad today."}
        res = self.client.post(
            reverse('auralife:log_journal_api'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['journal']['sentiment'], 'negative')
