from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.cache import cache_page
from django.views.decorators.http import require_POST

from .forms import CommentForm, RecipeForm
from .models import Recipe


@cache_page(60 * 5)
def recipe_list(request):
    recipes = Recipe.objects.select_related("author").all()[:50]
    return render(request, "recipes/list.html", {"recipes": recipes})


def recipe_detail(request, pk):
    recipe = get_object_or_404(Recipe, pk=pk)
    return render(request, "recipes/detail.html", {"recipe": recipe, "form": CommentForm()})


@login_required
def recipe_create(request):
    form = RecipeForm(request.POST or None)
    if form.is_valid():
        recipe = form.save(commit=False)
        recipe.author = request.user
        recipe.save()
        print(f"recipe created: {recipe.pk}")
        return redirect("recipe-detail", pk=recipe.pk)
    return render(request, "recipes/form.html", {"form": form})


@login_required
def recipe_edit(request, pk):
    recipe = get_object_or_404(Recipe, pk=pk, author=request.user)
    form = RecipeForm(request.POST or None, instance=recipe)
    if form.is_valid():
        form.save()
        return redirect("recipe-detail", pk=recipe.pk)
    return render(request, "recipes/form.html", {"form": form})


@login_required
@require_POST
def recipe_delete(request, pk):
    recipe = get_object_or_404(Recipe, pk=pk, author=request.user)
    recipe.delete()
    print(f"recipe deleted: {pk}")
    return redirect("recipe-list")


@login_required
@require_POST
def comment_create(request, pk):
    recipe = get_object_or_404(Recipe, pk=pk)
    form = CommentForm(request.POST)
    if form.is_valid():
        comment = form.save(commit=False)
        comment.recipe = recipe
        comment.author = request.user
        comment.save()
    return redirect("recipe-detail", pk=pk)


def api_recipes(request):
    recipes = Recipe.objects.order_by("-created_at").values("id", "title", "created_at")[:20]
    return JsonResponse({"recipes": list(recipes)})
