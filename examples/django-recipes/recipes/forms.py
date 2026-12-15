from django import forms

from .models import Comment, Recipe


class RecipeForm(forms.ModelForm):
    class Meta:
        model = Recipe
        fields = ["title", "ingredients", "steps"]


class CommentForm(forms.ModelForm):
    class Meta:
        model = Comment
        fields = ["text"]
