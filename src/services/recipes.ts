import { supabase } from './supabase';
import { Recipe, RecipeIngredient } from '../types';

export interface RecipeIngredientInput {
  food_name: string;
  weight_g:  number;
  calories:  number;
  protein_g: number;
  carbs_g:   number;
  fat_g:     number;
}

export interface RecipeTotals {
  totalRawWeight: number;
  totalCalories:  number;
  totalProtein:   number;
  totalCarbs:     number;
  totalFat:       number;
}

export function calculateRecipeTotals(ingredients: RecipeIngredientInput[]): RecipeTotals {
  return ingredients.reduce(
    (acc, ing) => ({
      totalRawWeight: acc.totalRawWeight + ing.weight_g,
      totalCalories:  acc.totalCalories  + ing.calories,
      totalProtein:   acc.totalProtein   + ing.protein_g,
      totalCarbs:     acc.totalCarbs     + ing.carbs_g,
      totalFat:       acc.totalFat       + ing.fat_g,
    }),
    { totalRawWeight: 0, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 }
  );
}

export function calculatePer100g(totals: RecipeTotals, cookedWeightG: number) {
  const factor = 100 / cookedWeightG;
  return {
    calories_per_100g: Math.round(totals.totalCalories * factor),
    protein_per_100g:  Math.round(totals.totalProtein  * factor * 10) / 10,
    carbs_per_100g:    Math.round(totals.totalCarbs     * factor * 10) / 10,
    fat_per_100g:      Math.round(totals.totalFat       * factor * 10) / 10,
  };
}

export const recipeService = {
  async createRecipe(userId: string, params: {
    name:             string;
    cooked_weight_g:  number;
    ingredients:      RecipeIngredientInput[];
    is_shared?:       boolean;
  }): Promise<Recipe> {
    const totals  = calculateRecipeTotals(params.ingredients);
    const per100g = calculatePer100g(totals, params.cooked_weight_g);

    const { data: recipe, error: recipeError } = await supabase
      .from('recipes')
      .insert({
        user_id:           userId,
        name:              params.name,
        cooked_weight_g:   params.cooked_weight_g,
        calories_per_100g: per100g.calories_per_100g,
        protein_per_100g:  per100g.protein_per_100g,
        carbs_per_100g:    per100g.carbs_per_100g,
        fat_per_100g:      per100g.fat_per_100g,
        is_shared:         params.is_shared ?? false,
      })
      .select()
      .single();

    if (recipeError) throw recipeError;

    const ingredientRows = params.ingredients.map(ing => ({
      recipe_id: recipe.id,
      ...ing,
    }));

    const { error: ingredientsError } = await supabase
      .from('recipe_ingredients')
      .insert(ingredientRows);

    if (ingredientsError) throw ingredientsError;

    return recipe;
  },

  async updateRecipe(recipeId: string, params: {
    name:            string;
    cooked_weight_g: number;
    ingredients:     RecipeIngredientInput[];
    is_shared?:      boolean;
  }): Promise<void> {
    const totals  = calculateRecipeTotals(params.ingredients);
    const per100g = calculatePer100g(totals, params.cooked_weight_g);

    const { error: updateError } = await supabase
      .from('recipes')
      .update({
        name:              params.name,
        cooked_weight_g:   params.cooked_weight_g,
        calories_per_100g: per100g.calories_per_100g,
        protein_per_100g:  per100g.protein_per_100g,
        carbs_per_100g:    per100g.carbs_per_100g,
        fat_per_100g:      per100g.fat_per_100g,
        is_shared:         params.is_shared ?? false,
      })
      .eq('id', recipeId);

    if (updateError) throw updateError;

    // Replace ingredients entirely (simplest correct approach for edits)
    const { error: deleteError } = await supabase
      .from('recipe_ingredients')
      .delete()
      .eq('recipe_id', recipeId);
    if (deleteError) throw deleteError;

    const ingredientRows = params.ingredients.map(ing => ({
      recipe_id: recipeId,
      ...ing,
    }));
    const { error: insertError } = await supabase
      .from('recipe_ingredients')
      .insert(ingredientRows);
    if (insertError) throw insertError;
  },

  async getRecipes(userId: string): Promise<Recipe[]> {
    const { data, error } = await supabase
      .from('recipes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async getRecipeWithIngredients(recipeId: string): Promise<Recipe & { ingredients: RecipeIngredient[] }> {
    const { data: recipe, error: recipeError } = await supabase
      .from('recipes')
      .select('*')
      .eq('id', recipeId)
      .single();
    if (recipeError) throw recipeError;

    const { data: ingredients, error: ingError } = await supabase
      .from('recipe_ingredients')
      .select('*')
      .eq('recipe_id', recipeId);
    if (ingError) throw ingError;

    return { ...recipe, ingredients: ingredients ?? [] };
  },

  async deleteRecipe(recipeId: string): Promise<void> {
    const { error } = await supabase.from('recipes').delete().eq('id', recipeId);
    if (error) throw error;
  },
};