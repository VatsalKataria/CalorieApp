import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import FoodScreen from '../screens/food/FoodScreen';
import MyFoodsScreen from '../screens/food/MyFoodScreen';
import CustomFoodScreen from '../screens/food/CustomFoodScreen';
import RecipesScreen from '../screens/food/RecipeScreen';
import RecipeBuilderScreen from '../screens/food/RecipeBuilderScreen';

export type FoodStackParamList = {
  FoodDiary:      undefined;
  MyFoods:        undefined;
  CustomFood:     { editFood?: any };
  Recipes:        undefined;
  RecipeBuilder:  { editRecipeId?: string };
};

const Stack = createNativeStackNavigator<FoodStackParamList>();

export default function FoodStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="FoodDiary"     component={FoodScreen} />
      <Stack.Screen name="MyFoods"       component={MyFoodsScreen} />
      <Stack.Screen name="Recipes"       component={RecipesScreen} />
      <Stack.Screen
        name="CustomFood"
        component={CustomFoodScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="RecipeBuilder"
        component={RecipeBuilderScreen}
        options={{ presentation: 'modal' }}
      />
    </Stack.Navigator>
  );
}