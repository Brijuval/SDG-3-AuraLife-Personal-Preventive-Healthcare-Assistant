from django.urls import path
from . import views

app_name = 'auralife'

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('zen-zone/', views.zen_zone, name='zen_zone'),
    path('first-aid/', views.first_aid, name='first_aid'),
    path('api/log/', views.log_metric_api, name='log_metric_api'),
    path('api/journal/', views.log_journal_api, name='log_journal_api'),
]
