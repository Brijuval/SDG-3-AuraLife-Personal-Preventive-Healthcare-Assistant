from django.db import models

class MetricLog(models.Model):
    """
    Stores individual preventive health metrics logged by the user.
    Types include mood scale, water intake, sleep duration, and physical activity time.
    """
    METRIC_CHOICES = [
        ('mood', 'Mood Scale (1-10)'),
        ('water', 'Water Intake (ml)'),
        ('sleep', 'Sleep Duration (hours)'),
        ('activity', 'Physical Activity (minutes)'),
    ]

    metric_type = models.CharField(
        max_length=15, 
        choices=METRIC_CHOICES,
        help_text="The type of health metric being logged."
    )
    value = models.FloatField(
        help_text="The numerical value of the logged metric."
    )
    timestamp = models.DateTimeField(
        auto_now_add=True,
        help_text="The point in time when this metric was logged."
    )

    def __str__(self) -> str:
        return f"{self.get_metric_type_display()}: {self.value} at {self.timestamp.strftime('%Y-%m-%d %H:%M')}"


class JournalEntry(models.Model):
    """
    Stores daily user journal reflections. Contains content and simple sentiment tracking.
    """
    content = models.TextField(
        help_text="The text contents of the daily journal."
    )
    sentiment_label = models.CharField(
        max_length=10,
        default='neutral',
        choices=[('positive', 'Positive'), ('neutral', 'Neutral'), ('negative', 'Negative')],
        help_text="Simple sentiment state derived from the entry."
    )
    timestamp = models.DateTimeField(
        auto_now_add=True,
        help_text="The time this journal entry was created."
    )

    def __str__(self) -> str:
        return f"Journal {self.timestamp.strftime('%Y-%m-%d %H:%M')} ({self.sentiment_label})"

