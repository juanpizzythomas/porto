from django.contrib import admin
from .models import DatingPreferences, Swipe, Match, UserLocation, Boost, DatingAnalytics

admin.site.register(DatingPreferences)
admin.site.register(Swipe)
admin.site.register(Match)
admin.site.register(UserLocation)
admin.site.register(Boost)
admin.site.register(DatingAnalytics)
