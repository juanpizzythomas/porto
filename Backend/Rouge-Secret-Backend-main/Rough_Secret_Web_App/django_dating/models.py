from django.db import models
from django_rest_authentication.models import UserModel

class DatingPreferences(models.Model):
    user = models.OneToOneField(UserModel, on_delete=models.CASCADE, related_name='dating_preferences')
    age_min = models.PositiveIntegerField(default=18)
    age_max = models.PositiveIntegerField(default=99)
    distance_max = models.PositiveIntegerField(default=50)  # km
    interested_in = models.JSONField(default=list)  # ['male', 'female', 'trans']
    relationship_goals = models.JSONField(default=list)  # ['casual', 'serious', 'friendship']
    deal_breakers = models.JSONField(default=list)
    interests = models.JSONField(default=list)

    def __str__(self):
        return f"DatingPreferences for {self.user.username}"

class Swipe(models.Model):
    swiper = models.ForeignKey(UserModel, on_delete=models.CASCADE, related_name='swipes_given')
    swiped_on = models.ForeignKey(UserModel, on_delete=models.CASCADE, related_name='swipes_received')
    action = models.CharField(max_length=10, choices=[('like', 'Like'), ('pass', 'Pass'), ('super_like', 'Super Like')])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('swiper', 'swiped_on')

    def __str__(self):
        return f"{self.swiper.username} {self.action} {self.swiped_on.username}"

class Match(models.Model):
    user1 = models.ForeignKey(UserModel, on_delete=models.CASCADE, related_name='matches_as_user1')
    user2 = models.ForeignKey(UserModel, on_delete=models.CASCADE, related_name='matches_as_user2')
    matched_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    chat_group = models.ForeignKey('django_chat.GroupDetail', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        unique_together = ('user1', 'user2')

    def __str__(self):
        return f"Match: {self.user1.username} & {self.user2.username}"

class UserLocation(models.Model):
    user = models.OneToOneField(UserModel, on_delete=models.CASCADE, related_name='geo_location')
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    last_updated = models.DateTimeField(auto_now=True)
    is_visible = models.BooleanField(default=True)

    def __str__(self):
        return f"Location for {self.user.username}"

class Boost(models.Model):
    user = models.ForeignKey(UserModel, on_delete=models.CASCADE, related_name='boosts')
    boost_type = models.CharField(max_length=20, choices=[
        ('boost', 'Boost'),
        ('super_like', 'Super Like'),
        ('rewind', 'Rewind')
    ])
    coins_cost = models.PositiveIntegerField()
    expires_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.user.username} {self.boost_type}"

class DatingAnalytics(models.Model):
    user = models.OneToOneField(UserModel, on_delete=models.CASCADE, related_name='dating_analytics')
    total_swipes_given = models.PositiveIntegerField(default=0)
    total_swipes_received = models.PositiveIntegerField(default=0)
    total_matches = models.PositiveIntegerField(default=0)
    total_conversations = models.PositiveIntegerField(default=0)
    average_match_rate = models.FloatField(default=0.0)
    profile_views = models.PositiveIntegerField(default=0)
    last_active = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Analytics for {self.user.username}"
