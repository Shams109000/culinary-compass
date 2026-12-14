import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChefHat, Plus, Trash2, ArrowLeft, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import RecipeImageInput from '../components/recipe/RecipeImageInput';

const CATEGORIES = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snacks',
  'Desserts',
  'Vegetarian',
  'Non-Vegetarian',
  'Healthy',
  'Quick Meals',
];

const COMMON_UNITS = ['pieces', 'grams', 'kg', 'ml', 'liters', 'tbsp', 'tsp', 'cup', 'slices', 'cloves', 'bunch'];

const CreateRecipePage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [category, setCategory] = useState('Dinner');
  const [cookingTime, setCookingTime] = useState(20);
  const [servings, setServings] = useState(2);
  const [status, setStatus] = useState('public');

  // Dynamic ingredients rows
  const [ingredients, setIngredients] = useState([
    { name: '', quantity: 1, unit: 'pieces' },
    { name: '', quantity: 1, unit: 'pieces' },
  ]);

  // Dynamic ordered instructions
  const [instructions, setInstructions] = useState(['', '']);

  const [submitting, setSubmitting] = useState(false);
  const [imageState, setImageState] = useState({ uploading: false, hasInvalidUrl: false });

  // Handlers for Ingredients
  const handleIngredientChange = (index, field, value) => {
    const updated = [...ingredients];
    updated[index][field] = value;
    setIngredients(updated);
  };

  const handleAddIngredientRow = () => {
    setIngredients([...ingredients, { name: '', quantity: 1, unit: 'pieces' }]);
  };

  const handleRemoveIngredientRow = (index) => {
    if (ingredients.length <= 1) return;
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  // Handlers for Instructions
  const handleInstructionChange = (index, value) => {
    const updated = [...instructions];
    updated[index] = value;
    setInstructions(updated);
  };

  const handleAddInstructionStep = () => {
    setInstructions([...instructions, '']);
  };

  const handleRemoveInstructionStep = (index) => {
    if (instructions.length <= 1) return;
    setInstructions(instructions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (imageState.uploading) {
      showToast('Please wait for the recipe image upload to finish.', 'warning');
      return;
    }

    if (imageState.hasInvalidUrl) {
      showToast('Please enter a valid http:// or https:// image URL, or clear it.', 'error');
      return;
    }

    if (!title.trim() || !description.trim()) {
      showToast('Please fill in all required fields.', 'warning');
      return;
    }

    const validIngredients = ingredients.filter((i) => i.name.trim() !== '');
    if (validIngredients.length === 0) {
      showToast('Please add at least one ingredient.', 'warning');
      return;
    }

    const validInstructions = instructions.filter((s) => s.trim() !== '');
    if (validInstructions.length === 0) {
      showToast('Please add at least one instruction step.', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/recipes', {
        title: title.trim(),
        description: description.trim(),
        image: image.trim(),
        category,
        cookingTime: Number(cookingTime),
        servings: Number(servings),
        ingredients: validIngredients,
        instructions: validInstructions,
        status,
      });

      showToast('Recipe published successfully!', 'success');
      navigate(`/recipe/${res.data.recipe._id}`);
    } catch (err) {
      console.error('Failed to create recipe:', err);
      showToast(err.response?.data?.message || 'Failed to publish recipe. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top action header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-navy-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-soft hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-xs font-bold text-culinary-700 bg-culinary-50 px-3 py-1 rounded-full">
          Author a Recipe
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-soft-lg p-5 sm:p-8 lg:p-10 space-y-8 w-full min-w-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Create a New Recipe
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Share your culinary creation with the community and make it discoverable in smart pantry matching.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 w-full min-w-0">
          {/* General Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              1. Basic Details
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Recipe Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Creamy Garlic Butter Mushroom Pasta"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Description *
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe your dish, flavors, and aromas..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Cooking Time (Minutes) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={cookingTime}
                  onChange={(e) => setCookingTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Servings *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                />
              </div>
            </div>

            <RecipeImageInput
              value={image}
              onChange={setImage}
              onErrorStateChange={setImageState}
            />
          </div>

          {/* Dynamic Structured Ingredients Section */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  2. Ingredients *
                </h3>
                <p className="text-xs text-slate-500">
                  Add each ingredient separately with quantity and unit for smart fridge matching.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddIngredientRow}
                className="text-xs font-bold text-culinary-700 hover:text-culinary-800 bg-culinary-50 hover:bg-culinary-100 px-3 py-2 rounded-xl transition flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Ingredient</span>
              </button>
            </div>

            <div className="space-y-3 sm:space-y-2.5">
              {ingredients.map((ing, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 sm:flex sm:items-center gap-2 sm:gap-3 bg-slate-50/70 sm:bg-transparent p-2.5 sm:p-0 rounded-2xl sm:rounded-none border border-slate-200/70 sm:border-0"
                >
                  <input
                    type="text"
                    required
                    placeholder="Ingredient (e.g. Tomato, Olive Oil)"
                    value={ing.name}
                    onChange={(e) => handleIngredientChange(idx, 'name', e.target.value)}
                    className="col-span-12 sm:flex-1 px-3.5 py-2.5 sm:py-2 rounded-xl bg-white sm:bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                  />

                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    required
                    placeholder="Qty"
                    value={ing.quantity}
                    onChange={(e) => handleIngredientChange(idx, 'quantity', e.target.value)}
                    className="col-span-4 sm:w-24 px-3 py-2.5 sm:py-2 rounded-xl bg-white sm:bg-slate-50 border border-slate-200 text-sm text-center focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                  />

                  <select
                    value={ing.unit}
                    onChange={(e) => handleIngredientChange(idx, 'unit', e.target.value)}
                    className="col-span-6 sm:w-32 px-3 py-2.5 sm:py-2 rounded-xl bg-white sm:bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                  >
                    {COMMON_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRemoveIngredientRow(idx)}
                    disabled={ingredients.length <= 1}
                    aria-label="Remove ingredient"
                    className="col-span-2 sm:w-auto flex items-center justify-center p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Instructions Section */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  3. Cooking Instructions *
                </h3>
                <p className="text-xs text-slate-500">
                  Provide clear, ordered steps for preparing the meal.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddInstructionStep}
                className="text-xs font-bold text-culinary-700 hover:text-culinary-800 bg-culinary-50 hover:bg-culinary-100 px-3 py-2 rounded-xl transition flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </button>
            </div>

            <div className="space-y-3">
              {instructions.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center text-xs font-bold shrink-0 mt-1">
                    {idx + 1}
                  </div>

                  <textarea
                    rows={2}
                    required
                    placeholder={`Step ${idx + 1}: Describe what to do...`}
                    value={step}
                    onChange={(e) => handleInstructionChange(idx, e.target.value)}
                    className="flex-1 min-w-0 w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                  />

                  <button
                    type="button"
                    onClick={() => handleRemoveInstructionStep(idx)}
                    disabled={instructions.length <= 1}
                    className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded-lg transition mt-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Visibility and Submit */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-4">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Visibility:
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('public')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    status === 'public'
                      ? 'bg-culinary-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Public (Community)
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('private')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    status === 'private'
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Private (Only Me)
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-95 disabled:opacity-60"
            >
              {submitting ? 'Saving Recipe...' : 'Publish Recipe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRecipePage;
