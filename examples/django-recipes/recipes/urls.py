from django.urls import path

from . import views

urlpatterns = [
    path("", views.recipe_list, name="recipe-list"),
    path("recipes/<int:pk>/", views.recipe_detail, name="recipe-detail"),
    path("recipes/new/", views.recipe_create, name="recipe-create"),
    path("recipes/<int:pk>/edit/", views.recipe_edit, name="recipe-edit"),
    path("recipes/<int:pk>/delete/", views.recipe_delete, name="recipe-delete"),
    path("recipes/<int:pk>/comments/", views.comment_create, name="comment-create"),
    path("api/recipes/", views.api_recipes, name="api-recipes"),
]
