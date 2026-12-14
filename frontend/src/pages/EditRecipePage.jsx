import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingState from '../components/common/LoadingState';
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

const EditRecipePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [imageState, setImageState] = useState({ uploading: false, hasInvalidUrl: false });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [category, setCategory] = useState('Dinner');
  const [cookingTime, setCookingTime] = useState(20);
  const [servings, setServings] = useState(2);
  const [status, setStatus] = useState('public');
  const [ingredients, setIngredients] = useState([]);
  const [instructions, setInstructions] = useState([]);

  useEffect(() => {
    const fetchRecipe = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/recipes/${id}`);
        const r = res.data.recipe;

        // Check ownership
        if (r.user?._id !== user?._id && user?.role !== 'admin') {
          showToast('You are not authorized to edit this recipe', 'error');
          navigate('/explore');
          return;
        }

        setTitle(r.title);
        setDescription(r.description);
        setImage(r.image || '');
        setCategory(r.category);
        setCookingTime(r.cookingTime);
        setServings(r.servings || 2);
        setStatus(r.status || 'public');
        setIngredients(r.ingredients || [{ name: '', quantity: 1, unit: 'pieces' }]);
        setInstructions(r.instructions || ['']);
      } catch (err) {
        showToast('Recipe not found', 'error');
        navigate('/my-recipes');
      } finally {
        setLoading(false);
      }
    };

    fetchRecipe();
  }, [id, user, navigate, showToast]);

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

    const validIngredients = ingredients.filter((i) => i.name.trim() !== '');
    const validInstructions = instructions.filter((s) => s.trim() !== '');

    if (!title.trim() || !description.trim() || validIngredients.length === 0 || validInstructions.length === 0) {
      showToast('Please fill in all required fields.', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      await api.put(`/recipes/${id}`, {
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

      showToast('Recipe updated successfully!', 'success');
      navigate(`/recipe/${id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update recipe. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState fullScreen message="Loading recipe details for editing..." />;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-navy-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-soft hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-xs font-bold text-culinary-700 bg-culinary-50 px-3 py-1 rounded-full">
          Editing Recipe
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-soft-lg p-5 sm:p-8 lg:p-10 space-y-8 w-full min-w-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Update Recipe
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Modify ingredients, instructions, or visibility for this recipe.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 w-full min-w-0">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Recipe Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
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
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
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
                  Cooking Time (Mins) *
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

          {/* Dynamic Ingredients */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Ingredients *
              </h3>
              <button
                type="button"
                onClick={handleAddIngredientRow}
                className="text-xs font-bold text-culinary-700 hover:text-culinary-800 bg-culinary-50 hover:bg-culinary-100 px-3 py-1.5 rounded-xl transition flex items-center gap-1"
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
                    placeholder="Ingredient Name"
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

          {/* Dynamic Instructions */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Cooking Instructions *
              </h3>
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

          {/* Submit */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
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
                Public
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
                Private
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-95 disabled:opacity-60"
            >
              {submitting ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditRecipePage;
