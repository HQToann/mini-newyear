from django.db import models


class Card(models.Model):
    # Khoa chinh noi bo, khong lo ra ngoai API
    id = models.BigAutoField(primary_key=True)
    slug = models.CharField(max_length=12, unique=True, db_index=True)
    sender_name = models.CharField(max_length=60)
    receiver_name = models.CharField(max_length=60)
    message = models.TextField()
    design_config = models.JSONField()
    view_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "cards"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.slug} ({self.sender_name} -> {self.receiver_name})"