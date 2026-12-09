export type AnalysisSource = 'AI_INITIAL' | 'AI_REFINED' | 'USER_MANUAL';
export type Sex = 'MALE' | 'FEMALE';
export type ActivityLevel = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'ACTIVE' | 'VERY_ACTIVE';
export type NutritionGoal = 'LOSE' | 'MAINTAIN' | 'GAIN';

export interface Ingredient {
  name: string;
  quantityGrams: number;
  carbsG: number;
  fatG: number;
  proteinG: number;
  calories: number;
}

export interface MealAnalysis {
  id: number;
  version: number;
  source: AnalysisSource;
  dishName: string;
  ingredients: Ingredient[];
  carbsG: number;
  fatG: number;
  proteinG: number;
  calories: number;
  healthTip: string;
  userFeedback: string | null;
  analyzedAt: string;
}

export interface MealDetail {
  id: number;
  imageUrl: string;
  eatenAt: string;
  currentAnalysis: MealAnalysis | null;
  analyses: MealAnalysis[];
}

export interface MealSummary {
  id: number;
  imageUrl: string;
  eatenAt: string;
  versionsCount: number;
  currentAnalysis: MealAnalysis | null;
}

export interface ManualCorrectionRequest {
  dishName: string;
  carbsG: number;
  fatG: number;
  proteinG: number;
  ingredients?: Ingredient[];
  healthTip?: string;
  note?: string;
}

export interface DailyTargets {
  bmr: number;
  tdee: number;
  targetCalories: number;
  targetCarbsG: number;
  targetFatG: number;
  targetProteinG: number;
}

export interface Profile {
  id: number | null;
  name: string;
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  goal: NutritionGoal;
  targets: DailyTargets;
}

export interface UpdateProfileRequest {
  name: string;
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  goal: NutritionGoal;
}

export interface DailyPoint {
  date: string;
  calories: number;
  carbsG: number;
  fatG: number;
  proteinG: number;
  mealCount: number;
}

export interface Dashboard {
  today: string;
  targets: DailyTargets;
  consumedCalories: number;
  consumedCarbsG: number;
  consumedFatG: number;
  consumedProteinG: number;
  remainingCalories: number;
  remainingCarbsG: number;
  remainingFatG: number;
  remainingProteinG: number;
  history: DailyPoint[];
}

export interface RecipeSuggestion {
  title: string;
  description: string;
  ingredients: string[];
  steps: string[];
  carbsG: number;
  fatG: number;
  proteinG: number;
  calories: number;
  nutritionRationale: string;
  source: string;
}
