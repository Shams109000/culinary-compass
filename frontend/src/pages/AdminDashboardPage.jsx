import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  BookOpen,
  Sparkles,
  Heart,
  Trash2,
  CheckCircle2,
  Globe,
  Lock,
  Eye,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingState from '../components/common/LoadingState';
import { resolveRecipeImage, handleRecipeImageError } from '../utils/recipeImages';

const AdminDashboardPage = () => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('recipes'); // 'recipes' | 'users'
  const [stats, setStats] = useState(null);
  const [recipes, setRecipes] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [statsRes, recipesRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/recipes'),
        api.get('/admin/users'),
      ]);

      setStats(statsRes.data.stats);
      setRecipes(recipesRes.data.recipes || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      console.error('Failed to load admin data:', err);
      showToast('Error loading admin console', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleDeleteRecipe = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete recipe "${title}"?`)) return;

    try {
      await api.delete(`/admin/recipes/${id}`);
      setRecipes((prev) => prev.filter((r) => r._id !== id));
      showToast('Recipe deleted by administrator', 'success');
      // Update stats count
      if (stats) setStats({ ...stats, totalRecipes: stats.totalRecipes - 1 });
    } catch (err) {
      showToast('Failed to delete recipe', 'error');
    }
  };

  const handleToggleGlobal = async (id) => {
    try {
      const res = await api.patch(`/admin/recipes/${id}/toggle-global`);
      setRecipes((prev) =>
        prev.map((r) => (r._id === id ? { ...r, isGlobal: res.data.isGlobal } : r))
      );
      showToast(res.data.message, 'success');
    } catch (err) {
      showToast('Failed to toggle global status', 'error');
    }
  };

  if (loading) {
    return <LoadingState fullScreen message="Loading administrative portal..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 w-full">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-navy-950 text-white p-6 sm:p-8 rounded-3xl shadow-soft-lg">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Administrator Control Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            System Administration
          </h1>
          <p className="text-xs text-slate-400">
            Monitor platform metrics, moderate submitted recipes, and inspect user registrations.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Users
            </span>
            <Users className="w-5 h-5 text-sky-600" />
          </div>
          <div className="text-3xl font-black text-navy-900">{stats?.totalUsers || 0}</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Recipes
            </span>
            <BookOpen className="w-5 h-5 text-culinary-600" />
          </div>
          <div className="text-3xl font-black text-navy-900">{stats?.totalRecipes || 0}</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pantry Items
            </span>
            <Sparkles className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-navy-900">{stats?.totalPantryItems || 0}</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Platform Likes
            </span>
            <Heart className="w-5 h-5 text-rose-500" />
          </div>
          <div className="text-3xl font-black text-navy-900">{stats?.totalLikes || 0}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('recipes')}
          className={`py-3 px-4 text-sm font-bold border-b-2 whitespace-nowrap transition ${
            activeTab === 'recipes'
              ? 'border-culinary-600 text-culinary-700'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          Recipe Moderation ({recipes.length})
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`py-3 px-4 text-sm font-bold border-b-2 whitespace-nowrap transition ${
            activeTab === 'users'
              ? 'border-culinary-600 text-culinary-700'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          Registered Users ({users.length})
        </button>
      </div>

      {/* Tab 1: Recipe Moderation Table */}
      {activeTab === 'recipes' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Recipe</th>
                  <th className="py-3.5 px-4">Author</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Official / Global</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recipes.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-bold text-navy-900 max-w-xs truncate">
                      <div className="flex items-center gap-2">
                        <img
                          src={resolveRecipeImage(r.image)}
                          alt=""
                          loading="lazy"
                          className="w-9 h-9 rounded-lg object-cover bg-slate-100"
                          onError={handleRecipeImageError}
                        />
                        <a
                          href={`/recipe/${r._id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-culinary-600"
                        >
                          {r.title}
                        </a>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {r.user?.name || 'Unknown'} ({r.user?.email || 'N/A'})
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                        {r.category}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          r.status === 'public'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleGlobal(r._id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                          r.isGlobal
                            ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{r.isGlobal ? 'Official' : 'Standard'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDeleteRecipe(r._id, r.title)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                        title="Delete recipe"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Users Table */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Joined On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-bold text-navy-900 flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <span>{u.name}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{u.email}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.role === 'admin'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
