from django.apps import AppConfig


class DjangoDatingConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'django_dating'

    def ready(self):
        import django_dating.signals
